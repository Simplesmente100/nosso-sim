import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { PRESET_GIFT_LISTS } from "../data/presetGifts";
import { getThemePreset } from "../data/themes";
import type {
  ContributionStatus,
  GiftContribution,
  GiftItem,
  GuestMessage,
  MessageStatus,
  Photo,
  RsvpResponse,
  UserProfile,
  Wedding,
  WeddingEvent
} from "../types/wedding";
import { slugify } from "../utils/format";
import type {
  CreateWeddingInput,
  DataService,
  SubmitContributionInput,
  SubmitMessageInput,
  SubmitRsvpInput
} from "./dataService";

export class SupabaseDataService implements DataService {
  private client: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey);
  }

  private pendingCompletion: Promise<void> | null = null;

  // Retoma o casamento informado no cadastro depois que o casal confirma o e-mail.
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
          // O casal pode criar o site novamente pelo painel se o endereço já estiver ocupado.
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

    const profile: UserProfile = {
      id: data.user.id,
      email: data.user.email ?? email,
      nome: nome.trim() || "Casal"
    };
    if (!data.session) return { ...profile, confirmacao_pendente: true };

    const { error: profileError } = await this.client.from("perfis").upsert({
      id: data.user.id,
      nome: profile.nome
    });
    if (profileError) throw new Error(profileError.message);
    return profile;
  }

  async signIn(email: string, password: string): Promise<UserProfile> {
    const { data, error } = await this.client.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error || !data.user) {
      if (error?.code === "email_not_confirmed") {
        throw new Error("Confirme seu e-mail pelo link que enviamos antes de entrar.");
      }
      throw new Error(error?.message ?? "Não foi possível entrar.");
    }
    return (await this.getCurrentUser()) ?? {
      id: data.user.id,
      email: data.user.email ?? email,
      nome: (data.user.user_metadata?.nome as string) ?? "Casal"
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
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Wedding[];
  }

  async getWeddingBySlug(slug: string): Promise<Wedding | null> {
    const { data, error } = await this.client
      .from("casamentos")
      .select("*")
      .eq("slug", slug.trim().toLowerCase())
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Wedding) ?? null;
  }

  async getMyWeddings(userId: string): Promise<Wedding[]> {
    const { data, error } = await this.client
      .from("casamentos")
      .select("*")
      .eq("owner_id", userId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Wedding[];
  }

  async isSlugAvailable(slug: string, excludeWeddingId?: string): Promise<boolean> {
    const clean = slugify(slug);
    if (!clean) return false;
    let query = this.client.from("casamentos").select("id").eq("slug", clean);
    if (excludeWeddingId) {
      query = query.neq("id", excludeWeddingId);
    }
    const { data } = await query.maybeSingle();
    return !data;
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
        nome_recebedor_pix:
          input.nome_recebedor_pix?.trim() || `${input.nome_1.trim()} e ${input.nome_2.trim()}`,
        cidade_pix: input.cidade_pix?.trim() || "Brasil",
        capa_url:
          "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=80",
        mensagem_boas_vindas:
          "Estamos muito felizes em compartilhar esse momento tão especial com vocês!",
        historia_titulo: "Nossa História",
        historia_texto: "Conte aqui a história de vocês.",
        dress_code_titulo: "Esporte Fino",
        dress_code_texto: "Sugerimos roupas elegantes e confortáveis.",
        dicas_texto: "",
        hospedagem_texto: ""
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    const wedding = data as Wedding;

    const { error: memberError } = await this.client.from("membros").insert({
      casamento_id: wedding.id,
      perfil_id: userId,
      papel: "casal"
    });

    if (memberError) console.warn("Não foi possível registrar o membro do casamento.", memberError.message);

    const { error: eventError } = await this.client.from("eventos").insert({
      casamento_id: wedding.id,
      tipo: "cerimonia",
      nome: "Cerimônia",
      data: wedding.data,
      hora: wedding.hora,
      local: "Local da Cerimônia",
      endereco: "Informe o endereço completo no painel",
      mapa_url: "",
      dress_code: "Esporte Fino"
    });
    if (eventError) throw new Error(eventError.message);

    return wedding;
  }

  async updateWedding(weddingId: string, patch: Partial<Wedding>): Promise<Wedding> {
    const cleanPatch = patch.slug ? { ...patch, slug: slugify(patch.slug) } : patch;
    const { data, error } = await this.client
      .from("casamentos")
      .update(cleanPatch)
      .eq("id", weddingId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Wedding;
  }

  async getEvents(weddingId: string): Promise<WeddingEvent[]> {
    const { data, error } = await this.client
      .from("eventos")
      .select("*")
      .eq("casamento_id", weddingId);
    if (error) throw new Error(error.message);
    return (data ?? []) as WeddingEvent[];
  }

  async saveEvent(event: Omit<WeddingEvent, "id"> & { id?: string }): Promise<WeddingEvent> {
    if (event.id) {
      const { data, error } = await this.client
        .from("eventos")
        .update(event)
        .eq("id", event.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as WeddingEvent;
    }
    const { data, error } = await this.client.from("eventos").insert(event).select().single();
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

  async addPhoto(weddingId: string, input: { url: string; legenda: string }): Promise<Photo> {
    const existing = await this.getPhotos(weddingId);
    const { data, error } = await this.client
      .from("fotos")
      .insert({
        casamento_id: weddingId,
        url: input.url,
        legenda: input.legenda.trim(),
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

  // Convidados enviam dados, mas não leem confirmações, contribuições ou recados pendentes.
  // Por isso estes envios não solicitam o retorno da linha inserida.
  async submitMessage(weddingId: string, input: SubmitMessageInput): Promise<GuestMessage> {
    const message: GuestMessage = {
      id: crypto.randomUUID(),
      casamento_id: weddingId,
      nome: input.nome.trim(),
      mensagem: input.mensagem.trim(),
      status: "pendente",
      criado_em: new Date().toISOString()
    };
    const { error } = await this.client.from("recados").insert({ ...message, resposta: null });
    if (error) throw new Error(error.message);
    return message;
  }

  async moderateMessage(
    messageId: string,
    status: MessageStatus,
    resposta?: string
  ): Promise<GuestMessage> {
    const patch: Record<string, unknown> = { status };
    if (resposta !== undefined) patch.resposta = resposta.trim();
    const { data, error } = await this.client
      .from("recados")
      .update(patch)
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

  async submitRsvp(weddingId: string, input: SubmitRsvpInput): Promise<RsvpResponse> {
    const rsvp: RsvpResponse = {
      id: crypto.randomUUID(),
      casamento_id: weddingId,
      nome: input.nome.trim(),
      vai_comparecer: input.vai_comparecer,
      adultos: input.vai_comparecer ? Math.max(1, input.adultos) : 0,
      criancas: input.vai_comparecer ? Math.max(0, input.criancas) : 0,
      contato: input.contato.trim(),
      observacoes: input.observacoes.trim(),
      criado_em: new Date().toISOString()
    };
    const { error } = await this.client.from("confirmacoes").insert(rsvp);
    if (error) throw new Error(error.message);
    return rsvp;
  }

  async getRsvps(weddingId: string): Promise<RsvpResponse[]> {
    const { data, error } = await this.client
      .from("confirmacoes")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as RsvpResponse[];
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
    gift: Omit<GiftItem, "id" | "cotas_vendidas" | "ordem"> & {
      id?: string;
      cotas_vendidas?: number;
      ordem?: number;
    }
  ): Promise<GiftItem> {
    if (gift.id) {
      const { data, error } = await this.client
        .from("presentes")
        .update(gift)
        .eq("id", gift.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as GiftItem;
    }
    const existing = await this.getGifts(gift.casamento_id);
    const { data, error } = await this.client
      .from("presentes")
      .insert({
        ...gift,
        cotas_vendidas: gift.cotas_vendidas ?? 0,
        ordem: gift.ordem ?? existing.length + 1
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GiftItem;
  }

  async addPresetGifts(weddingId: string, presetKey: string): Promise<GiftItem[]> {
    const preset = PRESET_GIFT_LISTS.find((p) => p.key === presetKey);
    if (!preset) return [];
    const existing = await this.getGifts(weddingId);
    const existingNames = new Set(existing.map((g) => g.nome.toLowerCase()));
    let order = existing.length;
    const rows = preset.itens
      .filter((i) => !existingNames.has(i.nome.toLowerCase()))
      .map((item) => {
        order += 1;
        return {
          casamento_id: weddingId,
          lista: item.lista,
          nome: item.nome,
          descricao: item.descricao,
          imagem: item.imagem,
          valor: item.valor,
          cotas_total: item.cotas_total,
          cotas_vendidas: 0,
          ordem: order
        };
      });
    if (rows.length === 0) return [];
    const { data, error } = await this.client.from("presentes").insert(rows).select();
    if (error) throw new Error(error.message);
    return (data ?? []) as GiftItem[];
  }

  async deleteGift(giftId: string): Promise<void> {
    const { error } = await this.client.from("presentes").delete().eq("id", giftId);
    if (error) throw new Error(error.message);
  }

  async submitContribution(input: SubmitContributionInput): Promise<GiftContribution> {
    const contribution: GiftContribution = {
      id: crypto.randomUUID(),
      casamento_id: input.casamento_id,
      presente_id: input.presente_id,
      nome_presente: input.nome_presente,
      nome_convidado: input.nome_convidado.trim(),
      valor: input.valor,
      cotas: Math.max(1, input.cotas),
      mensagem: input.mensagem.trim(),
      status: "informado",
      criado_em: new Date().toISOString()
    };
    const { error } = await this.client.from("contribuicoes").insert(contribution);
    if (error) throw new Error(error.message);
    return contribution;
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

  async updateContributionStatus(
    contributionId: string,
    status: ContributionStatus
  ): Promise<GiftContribution> {
    const { data, error } = await this.client
      .from("contribuicoes")
      .update({ status })
      .eq("id", contributionId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GiftContribution;
  }
}
