import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { PRESET_GIFT_LISTS } from "../data/presetGifts";
import { getThemePreset } from "../data/themes";
import type {
  ContributionStatus,
  ExternalStore,
  ExtraPage,
  GiftContribution,
  GiftItem,
  Guest,
  GuestLookupMatch,
  GuestMessage,
  GuestStatus,
  MessageStatus,
  Padrinho,
  Photo,
  PublicWeddingSummary,
  RsvpResponse,
  UnlockedWeddingBundle,
  UserProfile,
  Wedding,
  WeddingAccessStatus,
  WeddingEvent
} from "../types/wedding";
import { slugify } from "../utils/format";
import type { ParsedGuestRow } from "../utils/guestCsv";
import { DEFAULT_PAGES_CONFIG } from "../utils/pagesConfig";
import type {
  CreateWeddingInput,
  DataService,
  ManualContributionInput,
  SubmitContributionInput,
  SubmitMessageInput,
  SubmitRsvpInput
} from "./dataService";

function normalizeWedding(w: Wedding): Wedding {
  return {
    ...w,
    capa_tipo: w.capa_tipo ?? "foto",
    capa_video_url: w.capa_video_url ?? "",
    slideshow_ativo: Boolean(w.slideshow_ativo),
    musica_url: w.musica_url ?? "",
    musica_titulo: w.musica_titulo ?? "",
    videos: Array.isArray(w.videos) ? w.videos : [],
    paginas_config: Array.isArray(w.paginas_config) && w.paginas_config.length > 0
      ? w.paginas_config
      : DEFAULT_PAGES_CONFIG.map((p) => ({ ...p })),
    protegido_senha: Boolean(w.protegido_senha),
    rsvp_fechado: Boolean(w.rsvp_fechado),
    rsvp_campos_personalizados: Array.isArray(w.rsvp_campos_personalizados) ? w.rsvp_campos_personalizados : []
  };
}

export class SupabaseDataService implements DataService {
  private client: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey);
  }

  private pendingCompletion: Promise<void> | null = null;

  private completePendingWedding(user: User): Promise<void> {
    if (!user.user_metadata?.casamento_pendente) return Promise.resolve();
    if (!this.pendingCompletion) {
      this.pendingCompletion = (async () => {
        try {
          const pending = user.user_metadata.casamento_pendente as CreateWeddingInput;
          const existing = await this.getMyWeddings(user.id);
          if (existing.length === 0) {
            await this.createWedding(user.id, pending);
          }
          await this.client.auth.updateUser({ data: { casamento_pendente: null } });
        } catch (err) {
          console.warn("Não foi possível concluir o cadastro do casamento.", err);
        }
      })().finally(() => {
        this.pendingCompletion = null;
      });
    }
    return this.pendingCompletion;
  }

  async getCurrentUser(): Promise<UserProfile | null> {
    const { data: sessionData } = await this.client.auth.getSession();
    if (!sessionData.session) return null;
    const { data, error } = await this.client.auth.getUser();
    if (error || !data.user) return null;
    await this.completePendingWedding(data.user);
    const { data: profile, error: profileError } = await this.client
      .from("perfis")
      .select("id, nome, criado_em")
      .eq("id", data.user.id)
      .maybeSingle();

    const fallbackName = (data.user.user_metadata?.nome as string) || "Casal";
    if (!profile && !profileError) {
      await this.client.from("perfis").upsert(
        { id: data.user.id, nome: fallbackName },
        { onConflict: "id", ignoreDuplicates: true }
      );
    }

    return {
      id: data.user.id,
      email: data.user.email ?? "",
      nome: profile?.nome ?? fallbackName,
      criado_em: profile?.criado_em
    };
  }

  async signUp(
    email: string,
    password: string,
    nome: string,
    pendingWedding?: CreateWeddingInput
  ): Promise<UserProfile> {
    const { data, error } = await this.client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          nome: nome.trim(),
          ...(pendingWedding ? { casamento_pendente: pendingWedding } : {})
        },
        ...(typeof window !== "undefined"
          ? { emailRedirectTo: window.location.origin + (import.meta.env?.BASE_URL ?? "/nosso-sim/") }
          : {})
      }
    });
    if (error) throw new Error(error.message);
    if (!data.user) {
      throw new Error("Cadastro realizado! Verifique seu e-mail para confirmar a conta.");
    }
    if (data.session) {
      await this.client.from("perfis").upsert(
        { id: data.user.id, nome: nome.trim() || "Casal" },
        { onConflict: "id" }
      );
    }
    return {
      id: data.user.id,
      email: data.user.email ?? email,
      nome: nome.trim() || "Casal",
      confirmacao_pendente: !data.session
    };
  }

  async signIn(email: string, password: string): Promise<UserProfile> {
    const { data, error } = await this.client.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error || !data.user) throw new Error(error?.message ?? "E-mail ou senha incorretos.");
    await this.completePendingWedding(data.user);
    return {
      id: data.user.id,
      email: data.user.email ?? email,
      nome: (data.user.user_metadata?.nome as string) || "Casal"
    };
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut();
  }

  async listPublishedWeddings(): Promise<Wedding[]> {
    const { data, error } = await this.client
      .from("casamentos")
      .select("*")
      .eq("publicado", true)
      .order("data", { ascending: true });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Wedding[]).map(normalizeWedding);
  }

  async searchPublishedWeddings(query = ""): Promise<PublicWeddingSummary[]> {
    const { data, error } = await this.client.rpc("buscar_casamentos_publicos", {
      p_termo: query.trim()
    });
    if (error) throw new Error(error.message);
    return (data ?? []) as PublicWeddingSummary[];
  }

  async getWeddingBySlug(slug: string): Promise<Wedding | null> {
    const { data, error } = await this.client
      .from("casamentos")
      .select("*")
      .eq("slug", slug.trim().toLowerCase())
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? normalizeWedding(data as Wedding) : null;
  }

  async getWeddingAccessStatus(slug: string): Promise<WeddingAccessStatus> {
    const { data, error } = await this.client.rpc("obter_status_casamento", {
      p_slug: slug.trim().toLowerCase()
    });
    if (error) throw new Error(error.message);
    return (data ?? { existe: false, protegido_senha: false }) as WeddingAccessStatus;
  }

  async unlockWedding(slug: string, password: string): Promise<UnlockedWeddingBundle | null> {
    const { data, error } = await this.client.rpc("desbloquear_casamento", {
      p_slug: slug.trim().toLowerCase(),
      p_senha: password
    });
    if (error) throw new Error(error.message);
    if (!data) return null;
    const bundle = data as UnlockedWeddingBundle;
    return {
      ...bundle,
      casamento: normalizeWedding(bundle.casamento)
    };
  }

  async setWeddingPassword(weddingId: string, password: string | null): Promise<boolean> {
    const { data, error } = await this.client.rpc("definir_senha_casamento", {
      p_casamento_id: weddingId,
      p_senha: password ?? ""
    });
    if (error) throw new Error(error.message);
    return Boolean(data);
  }

  async getMyWeddings(userId: string): Promise<Wedding[]> {
    const { data, error } = await this.client
      .from("casamentos")
      .select("*")
      .eq("owner_id", userId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Wedding[]).map(normalizeWedding);
  }

  async isSlugAvailable(slug: string, excludeWeddingId?: string): Promise<boolean> {
    const clean = slugify(slug);
    if (!clean) return false;
    const status = await this.getWeddingAccessStatus(clean);
    if (!status.existe) return true;
    if (!excludeWeddingId) return false;
    const { data } = await this.client
      .from("casamentos")
      .select("id")
      .eq("slug", clean)
      .maybeSingle();
    return data?.id === excludeWeddingId;
  }

  async createWedding(userId: string, input: CreateWeddingInput): Promise<Wedding> {
    const cleanSlug = slugify(input.slug || `${input.nome_1}-e-${input.nome_2}`);
    const theme = getThemePreset(input.tema ?? "classico");

    const { data, error } = await this.client
      .from("casamentos")
      .insert({
        owner_id: userId,
        slug: cleanSlug,
        nome_1: input.nome_1.trim(),
        nome_2: input.nome_2.trim(),
        data: input.data,
        hora: input.hora || "17:00",
        tema: theme.id,
        cores: theme.cores,
        fontes: theme.fontes,
        publicado: true,
        chave_pix: input.chave_pix?.trim() ?? "",
        nome_recebedor_pix: input.nome_recebedor_pix?.trim() || `${input.nome_1.trim()} e ${input.nome_2.trim()}`,
        cidade_pix: input.cidade_pix?.trim() || "Brasil",
        capa_url:
          "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=80",
        capa_tipo: "foto",
        capa_video_url: "",
        slideshow_ativo: false,
        musica_url: "",
        musica_titulo: "",
        videos: [],
        paginas_config: DEFAULT_PAGES_CONFIG,
        protegido_senha: false,
        rsvp_fechado: false,
        rsvp_campos_personalizados: [],
        mensagem_boas_vindas:
          "Sejam bem-vindos ao nosso site de casamento! Preparamos tudo com muito carinho para celebrar este dia com vocês.",
        historia_titulo: "Nossa História",
        historia_texto: "Conte aqui como vocês se conheceram e os momentos mais especiais dessa jornada.",
        dress_code_titulo: "Esporte Fino",
        dress_code_texto: "Escolha um traje confortável e elegante para celebrar conosco.",
        dicas_texto: "",
        hospedagem_texto: ""
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    const created = normalizeWedding(data as Wedding);

    await this.client.from("eventos").insert({
      casamento_id: created.id,
      tipo: "cerimonia",
      nome: "Cerimônia",
      data: created.data,
      hora: created.hora,
      local: "Local a definir",
      endereco: "",
      mapa_url: "",
      dress_code: created.dress_code_titulo
    });

    return created;
  }

  async updateWedding(weddingId: string, patch: Partial<Wedding>): Promise<Wedding> {
    const payload: Record<string, unknown> = { ...patch };
    delete payload.id;
    delete payload.owner_id;
    delete payload.criado_em;
    if (patch.slug) payload.slug = slugify(patch.slug);
    const { data, error } = await this.client
      .from("casamentos")
      .update(payload)
      .eq("id", weddingId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return normalizeWedding(data as Wedding);
  }

  async getEvents(weddingId: string): Promise<WeddingEvent[]> {
    const { data, error } = await this.client
      .from("eventos")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("data", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as WeddingEvent[];
  }

  async saveEvent(
    weddingId: string,
    event: Omit<WeddingEvent, "id" | "casamento_id"> & { id?: string }
  ): Promise<WeddingEvent> {
    const payload = { ...event, casamento_id: weddingId };
    if (event.id) {
      const { data, error } = await this.client
        .from("eventos")
        .update(payload)
        .eq("id", event.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as WeddingEvent;
    }
    const { data, error } = await this.client.from("eventos").insert(payload).select().single();
    if (error) throw new Error(error.message);
    return data as WeddingEvent;
  }

  async deleteEvent(eventId: string): Promise<void> {
    const { error } = await this.client.from("eventos").delete().eq("id", eventId);
    if (error) throw new Error(error.message);
  }

  async getPhotos(weddingId: string): Promise<Photo[]> {
    const { data, error } = await this.client
      .from("fotos")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("ordem", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Photo[];
  }

  async addPhoto(weddingId: string, photo: { url: string; legenda: string }): Promise<Photo> {
    const { url, legenda } = photo;
    let finalUrl = url;
    if (url.startsWith("data:image/")) {
      const response = await fetch(url);
      const blob = await response.blob();
      const ext = blob.type.includes("png") ? "png" : "jpg";
      const filePath = `${weddingId}/${Date.now()}.${ext}`;
      const { error: uploadError } = await this.client.storage
        .from("fotos")
        .upload(filePath, blob, { contentType: blob.type });
      if (!uploadError) {
        const { data: pub } = this.client.storage.from("fotos").getPublicUrl(filePath);
        finalUrl = pub.publicUrl;
      }
    }

    const existing = await this.getPhotos(weddingId);
    const { data, error } = await this.client
      .from("fotos")
      .insert({
        casamento_id: weddingId,
        url: finalUrl,
        legenda: legenda.trim(),
        ordem: existing.length + 1
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Photo;
  }

  async deletePhoto(photoId: string): Promise<void> {
    const { error } = await this.client.from("fotos").delete().eq("id", photoId);
    if (error) throw new Error(error.message);
  }

  async getPadrinhos(weddingId: string): Promise<Padrinho[]> {
    const { data, error } = await this.client
      .from("padrinhos")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("ordem", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Padrinho[];
  }

  async savePadrinho(
    weddingId: string,
    item: Omit<Padrinho, "id" | "casamento_id"> & { id?: string }
  ): Promise<Padrinho> {
    const payload = { ...item, casamento_id: weddingId };
    if (item.id) {
      const { data, error } = await this.client
        .from("padrinhos")
        .update(payload)
        .eq("id", item.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Padrinho;
    }
    const { data, error } = await this.client.from("padrinhos").insert(payload).select().single();
    if (error) throw new Error(error.message);
    return data as Padrinho;
  }

  async deletePadrinho(id: string): Promise<void> {
    const { error } = await this.client.from("padrinhos").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async getExtraPages(weddingId: string, onlyVisible = false): Promise<ExtraPage[]> {
    let q = this.client
      .from("paginas_extras")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("ordem", { ascending: true });
    if (onlyVisible) q = q.eq("visivel", true);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []) as ExtraPage[];
  }

  async saveExtraPage(
    weddingId: string,
    page: Omit<ExtraPage, "id" | "casamento_id"> & { id?: string }
  ): Promise<ExtraPage> {
    const cleanSlug = slugify(page.slug || page.titulo);
    if (!cleanSlug) throw new Error("Informe um título válido para a página.");
    const payload = { ...page, slug: cleanSlug, casamento_id: weddingId };
    if (page.id) {
      const { data, error } = await this.client
        .from("paginas_extras")
        .update(payload)
        .eq("id", page.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as ExtraPage;
    }
    const { data, error } = await this.client.from("paginas_extras").insert(payload).select().single();
    if (error) throw new Error(error.message);
    return data as ExtraPage;
  }

  async deleteExtraPage(id: string): Promise<void> {
    const { error } = await this.client.from("paginas_extras").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async getApprovedMessages(weddingId: string): Promise<GuestMessage[]> {
    const { data, error } = await this.client
      .from("recados")
      .select("*")
      .eq("casamento_id", weddingId)
      .eq("status", "aprovado")
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as GuestMessage[];
  }

  async getAllMessages(weddingId: string): Promise<GuestMessage[]> {
    const { data, error } = await this.client
      .from("recados")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as GuestMessage[];
  }

  async submitMessage(
    weddingId: string,
    input: SubmitMessageInput,
    sitePassword?: string
  ): Promise<GuestMessage> {
    const { data, error } = await this.client.rpc("enviar_recado_publico", {
      p_casamento_id: weddingId,
      p_nome: input.nome.trim(),
      p_mensagem: input.mensagem.trim(),
      p_senha: sitePassword ?? null
    });
    if (error) throw new Error(error.message);
    return data as GuestMessage;
  }

  async moderateMessage(messageId: string, status: MessageStatus, resposta?: string): Promise<GuestMessage> {
    const { data, error } = await this.client
      .from("recados")
      .update({ status, ...(resposta !== undefined ? { resposta: resposta.trim() } : {}) })
      .eq("id", messageId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GuestMessage;
  }

  async deleteMessage(messageId: string): Promise<void> {
    const { error } = await this.client.from("recados").delete().eq("id", messageId);
    if (error) throw new Error(error.message);
  }

  async getGuests(weddingId: string): Promise<Guest[]> {
    const { data, error } = await this.client
      .from("convidados")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("familia_grupo", { ascending: true })
      .order("nome", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Guest[];
  }

  async saveGuest(
    weddingId: string,
    guest: Omit<Guest, "id" | "casamento_id" | "criado_em" | "status"> & { id?: string; status?: GuestStatus }
  ): Promise<Guest> {
    const payload = { ...guest, casamento_id: weddingId };
    if (guest.id) {
      const { data, error } = await this.client
        .from("convidados")
        .update(payload)
        .eq("id", guest.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Guest;
    }
    const { data, error } = await this.client
      .from("convidados")
      .insert({ ...payload, status: guest.status ?? "pendente" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Guest;
  }

  async importGuests(weddingId: string, rows: ParsedGuestRow[]): Promise<Guest[]> {
    if (rows.length === 0) return [];
    const payload = rows.map((r) => ({
      casamento_id: weddingId,
      nome: r.nome,
      familia_grupo: r.familia_grupo,
      telefone: r.telefone,
      email: r.email,
      max_pessoas: r.max_pessoas,
      codigo: r.codigo,
      status: "pendente"
    }));
    const { data, error } = await this.client.from("convidados").insert(payload).select();
    if (error) throw new Error(error.message);
    return (data ?? []) as Guest[];
  }

  async deleteGuest(id: string): Promise<void> {
    const { error } = await this.client.from("convidados").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async lookupGuestForRsvp(
    weddingId: string,
    query: string,
    sitePassword?: string
  ): Promise<GuestLookupMatch[]> {
    const { data, error } = await this.client.rpc("buscar_convidado_rsvp", {
      p_casamento_id: weddingId,
      p_busca: query.trim(),
      p_senha: sitePassword ?? null
    });
    if (error) throw new Error(error.message);
    return (data ?? []) as GuestLookupMatch[];
  }

  async getRsvps(weddingId: string): Promise<RsvpResponse[]> {
    const { data, error } = await this.client
      .from("confirmacoes")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as RsvpResponse[]).map((r) => ({
      ...r,
      respostas_extras: r.respostas_extras ?? {}
    }));
  }

  async submitRsvp(
    weddingId: string,
    input: SubmitRsvpInput,
    sitePassword?: string
  ): Promise<RsvpResponse> {
    const { data, error } = await this.client.rpc("enviar_confirmacao_rsvp", {
      p_casamento_id: weddingId,
      p_nome: input.nome.trim(),
      p_vai_comparecer: input.vai_comparecer,
      p_adultos: input.vai_comparecer ? Math.max(0, input.adultos) : 0,
      p_criancas: input.vai_comparecer ? Math.max(0, input.criancas) : 0,
      p_contato: input.contato.trim(),
      p_observacoes: input.observacoes.trim(),
      p_convidado_id: input.convidado_id ?? null,
      p_respostas_extras: input.respostas_extras ?? {},
      p_senha: sitePassword ?? null
    });
    if (error) throw new Error(error.message);
    return data as RsvpResponse;
  }

  async deleteRsvp(rsvpId: string): Promise<void> {
    const { error } = await this.client.from("confirmacoes").delete().eq("id", rsvpId);
    if (error) throw new Error(error.message);
  }

  async getGifts(weddingId: string): Promise<GiftItem[]> {
    const { data, error } = await this.client
      .from("presentes")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("ordem", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as GiftItem[];
  }

  async saveGift(
    weddingId: string,
    gift: Omit<GiftItem, "id" | "casamento_id"> & { id?: string }
  ): Promise<GiftItem> {
    const payload = { ...gift, casamento_id: weddingId };
    if (gift.id) {
      const { data, error } = await this.client
        .from("presentes")
        .update(payload)
        .eq("id", gift.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as GiftItem;
    }
    const { data, error } = await this.client.from("presentes").insert(payload).select().single();
    if (error) throw new Error(error.message);
    return data as GiftItem;
  }

  async deleteGift(giftId: string): Promise<void> {
    const { error } = await this.client.from("presentes").delete().eq("id", giftId);
    if (error) throw new Error(error.message);
  }

  async addPresetGifts(weddingId: string, presetKey: string): Promise<GiftItem[]> {
    const preset = PRESET_GIFT_LISTS.find((p) => p.key === presetKey);
    if (!preset) return [];
    const existing = await this.getGifts(weddingId);
    let order = existing.length + 1;
    const toInsert = preset.itens
      .filter((item) => !existing.some((g) => g.nome.toLowerCase() === item.nome.toLowerCase()))
      .map((item) => ({
        casamento_id: weddingId,
        lista: preset.titulo,
        nome: item.nome,
        descricao: item.descricao,
        imagem: item.imagem,
        valor: item.valor,
        cotas_total: item.cotas_total,
        cotas_vendidas: 0,
        ordem: order++
      }));
    if (toInsert.length === 0) return [];
    const { data, error } = await this.client.from("presentes").insert(toInsert).select();
    if (error) throw new Error(error.message);
    return (data ?? []) as GiftItem[];
  }

  async getContributions(weddingId: string): Promise<GiftContribution[]> {
    const { data, error } = await this.client
      .from("contribuicoes")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as GiftContribution[];
  }

  async submitContribution(
    input: SubmitContributionInput,
    sitePassword?: string
  ): Promise<GiftContribution> {
    const { data, error } = await this.client.rpc("enviar_contribuicao_publica", {
      p_casamento_id: input.casamento_id,
      p_presente_id: input.presente_id,
      p_nome_presente: input.nome_presente,
      p_nome_convidado: input.nome_convidado.trim(),
      p_valor: input.valor,
      p_cotas: input.cotas,
      p_mensagem: input.mensagem.trim(),
      p_contato_convidado: (input.contato_convidado ?? "").trim(),
      p_senha: sitePassword ?? null
    });
    if (error) throw new Error(error.message);
    return data as GiftContribution;
  }

  async addManualContribution(input: ManualContributionInput): Promise<GiftContribution> {
    const { data, error } = await this.client
      .from("contribuicoes")
      .insert({
        casamento_id: input.casamento_id,
        presente_id: input.presente_id,
        nome_presente: input.nome_presente.trim() || "Presente em dinheiro",
        nome_convidado: input.nome_convidado.trim(),
        valor: input.valor,
        cotas: Math.max(1, input.cotas),
        mensagem: input.mensagem.trim(),
        contato_convidado: (input.contato_convidado ?? "").trim(),
        status: input.status
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GiftContribution;
  }

  async updateContributionStatus(contributionId: string, status: ContributionStatus): Promise<GiftContribution> {
    const { data, error } = await this.client
      .from("contribuicoes")
      .update({ status })
      .eq("id", contributionId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GiftContribution;
  }

  async markContributionThanked(contributionId: string, thanked: boolean): Promise<GiftContribution> {
    const { data, error } = await this.client
      .from("contribuicoes")
      .update({ agradecido_em: thanked ? new Date().toISOString() : null })
      .eq("id", contributionId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GiftContribution;
  }

  async getExternalStores(weddingId: string): Promise<ExternalStore[]> {
    const { data, error } = await this.client
      .from("lojas_externas")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("ordem", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as ExternalStore[];
  }

  async saveExternalStore(
    weddingId: string,
    store: Omit<ExternalStore, "id" | "casamento_id"> & { id?: string }
  ): Promise<ExternalStore> {
    const payload = { ...store, casamento_id: weddingId };
    if (store.id) {
      const { data, error } = await this.client
        .from("lojas_externas")
        .update(payload)
        .eq("id", store.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as ExternalStore;
    }
    const { data, error } = await this.client.from("lojas_externas").insert(payload).select().single();
    if (error) throw new Error(error.message);
    return data as ExternalStore;
  }

  async deleteExternalStore(id: string): Promise<void> {
    const { error } = await this.client.from("lojas_externas").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }
}
