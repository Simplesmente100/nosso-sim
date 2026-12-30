import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { createSampleAssetFetch } from "../utils/sampleAssets";
import { PRESET_TIMELINE_ITEMS } from "../data/demoVendors";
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
  BudgetItem,
  ChecklistTask,
  MemberInvite,
  MemberRole,
  Poll,
  PollVote,
  SiteVisit,
  WeddingEvent,
  WeddingMember,
  TimelineItem,
  GuestPhoto,
  GuestPhotoStatus,
  GravataContribution,
  Vendor,
  VendorReview,
  WeddingFullExport
} from "../types/wedding";
import { buildDefaultChecklistTasks } from "../utils/planning";
import { slugify } from "../utils/format";
import { isDataUrl, parseStoragePublicUrl, translateStorageError, type WeddingUsage, type WeddingUsageAdminRow } from "../utils/quotas";
import type { LiveWallUpdates } from "../types/wedding";
import type { ParsedGuestRow } from "../utils/guestCsv";
import { DEFAULT_PAGES_CONFIG } from "../utils/pagesConfig";
import { createSupabaseFase5, TERMS_VERSION } from "./supabaseFase5";
import type { ModerationContentType } from "../types/wedding";
import type { ReportInput } from "../utils/fase5";
import { normalizeOnboarding } from "../utils/onboarding";
import { createSupabaseFase6 } from "./supabaseFase6";
import type { BetaFeedbackInput, BetaFeedbackStatus, ClientErrorInput } from "../types/wedding";
import type {
  CreateWeddingInput,
  DataService,
  Fase5Service,
  Fase6Service,
  SignUpOptions,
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
    rsvp_campos_personalizados: Array.isArray(w.rsvp_campos_personalizados) ? w.rsvp_campos_personalizados : [],
    onboarding: normalizeOnboarding(w.onboarding),
    transmissao_url: w.transmissao_url ?? "",
    transmissao_titulo: w.transmissao_titulo ?? "",
    transmissao_ativa: Boolean(w.transmissao_ativa),
    clima_cidade: w.clima_cidade ?? "",
    clima_ativo: w.clima_ativo ?? true,
    notificacoes_email: w.notificacoes_email ?? "",
    notificacoes_lidas_em: w.notificacoes_lidas_em ?? null,
    orcamento_meta: Number(w.orcamento_meta) || 0,
    orcamento_reserva_pct: typeof w.orcamento_reserva_pct === "number" ? w.orcamento_reserva_pct : 10
  };
}

export class SupabaseDataService implements DataService {
  private client: SupabaseClient;
  private fase5: Fase5Service;
  private fase6: Fase6Service;

  constructor(url: string, anonKey: string) {
    const base = import.meta.env?.BASE_URL ?? "/";
    this.client = base !== "/"
      ? createClient(url, anonKey, { global: { fetch: createSampleAssetFetch(base) } })
      : createClient(url, anonKey);
    this.fase5 = createSupabaseFase5(this.client, url, anonKey);
    this.fase6 = createSupabaseFase6(this.client);
  }

  // Fase 5 — recuperação de senha, exclusão de conta, denúncias, moderação e uso
  requestPasswordReset(email: string, captchaToken?: string) { return this.fase5.requestPasswordReset(email, captchaToken); }
  hasRecoverySession() { return this.fase5.hasRecoverySession(); }
  updatePassword(newPassword: string) { return this.fase5.updatePassword(newPassword); }
  onPasswordRecovery(callback: () => void) { return this.fase5.onPasswordRecovery(callback); }
  deleteMyAccount(confirmation: string) { return this.fase5.deleteMyAccount(confirmation); }
  submitReport(input: ReportInput) { return this.fase5.submitReport(input); }
  isPlatformAdmin() { return this.fase5.isPlatformAdmin(); }
  getModerationPanel() { return this.fase5.getModerationPanel(); }
  moderatePlatformContent(tipo: ModerationContentType, alvoId: string, ocultar: boolean, denunciaId?: string, nota?: string) {
    return this.fase5.moderatePlatformContent(tipo, alvoId, ocultar, denunciaId, nota);
  }
  resolveReport(denunciaId: string, status: "resolvida" | "descartada" | "pendente", nota?: string) { return this.fase5.resolveReport(denunciaId, status, nota); }
  getPlatformUsage() { return this.fase5.getPlatformUsage(); }
  checkBackendHealth() { return this.fase5.checkBackendHealth(); }

  // Fase 6 — registro de erros e feedback do beta
  logClientError(input: ClientErrorInput) { return this.fase6.logClientError(input); }
  adminListClientErrors() { return this.fase6.adminListClientErrors(); }
  adminUpdateClientError(id: string, resolvido: boolean, excluir = false) { return this.fase6.adminUpdateClientError(id, resolvido, excluir); }
  submitBetaFeedback(input: BetaFeedbackInput) { return this.fase6.submitBetaFeedback(input); }
  adminListBetaFeedback() { return this.fase6.adminListBetaFeedback(); }
  adminUpdateBetaFeedback(id: string, status: BetaFeedbackStatus, excluir = false) { return this.fase6.adminUpdateBetaFeedback(id, status, excluir); }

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
    pendingWedding?: CreateWeddingInput,
    options?: SignUpOptions
  ): Promise<UserProfile> {
    const { data, error } = await this.client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          nome: nome.trim(),
          ...(options?.termosAceitos
            ? { termos_aceitos_em: new Date().toISOString(), termos_versao: TERMS_VERSION }
            : {}),
          ...(pendingWedding ? { casamento_pendente: pendingWedding } : {})
        },
        ...(options?.captchaToken ? { captchaToken: options.captchaToken } : {}),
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
      casamento: normalizeWedding(bundle.casamento),
      enquetes: Array.isArray(bundle.enquetes) ? bundle.enquetes : [],
      enquete_votos: Array.isArray(bundle.enquete_votos) ? bundle.enquete_votos : []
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
    const [ownedRes, memberRes] = await Promise.all([
      this.client
        .from("casamentos")
        .select("*")
        .eq("owner_id", userId)
        .order("criado_em", { ascending: false }),
      this.client.from("membros").select("casamento_id").eq("perfil_id", userId)
    ]);
    if (ownedRes.error) throw new Error(ownedRes.error.message);
    const owned = ((ownedRes.data ?? []) as Wedding[]).map(normalizeWedding);
    const ownedIds = new Set(owned.map((w) => w.id));
    const extraIds = (memberRes.data ?? [])
      .map((m) => (m as { casamento_id: string }).casamento_id)
      .filter((id) => !ownedIds.has(id));
    if (extraIds.length === 0) return owned;
    const { data: sharedData, error: sharedError } = await this.client
      .from("casamentos")
      .select("*")
      .in("id", extraIds)
      .order("criado_em", { ascending: false });
    if (sharedError) throw new Error(sharedError.message);
    return [...owned, ...((sharedData ?? []) as Wedding[]).map(normalizeWedding)];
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
        publicado: false, // M03: site novo nasce como rascunho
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
        hospedagem_texto: "",
        onboarding: { status: "pendente", passo: 0, pulados: [] }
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

    let previousCover: string | null = null;
    let uploadedPath: string | null = null;
    if (typeof patch.capa_url === "string") {
      const { data: prev } = await this.client.from("casamentos").select("capa_url").eq("id", weddingId).maybeSingle();
      previousCover = (prev?.capa_url as string | undefined) ?? null;
      if (isDataUrl(patch.capa_url)) {
        const up = await this.uploadWeddingImage(weddingId, patch.capa_url, "capa");
        payload.capa_url = up.url;
        uploadedPath = up.path;
      }
    }

    const { data, error } = await this.client
      .from("casamentos")
      .update(payload)
      .eq("id", weddingId)
      .select()
      .single();
    if (error) {
      if (uploadedPath) await this.client.storage.from("fotos-casamento").remove([uploadedPath]);
      throw new Error(error.message);
    }
    if (previousCover && typeof payload.capa_url === "string" && previousCover !== payload.capa_url) {
      await this.removeStoredImageIfUnused(weddingId, previousCover);
    }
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
    let finalUrl = url.trim();
    let uploadedPath: string | null = null;
    if (isDataUrl(finalUrl)) {
      // Sem fallback em base64: se o envio falhar, o erro é mostrado ao casal.
      const up = await this.uploadWeddingImage(weddingId, finalUrl, "galeria");
      finalUrl = up.url;
      uploadedPath = up.path;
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
    if (error) {
      if (uploadedPath) await this.client.storage.from("fotos-casamento").remove([uploadedPath]);
      throw new Error(error.message);
    }
    return data as Photo;
  }

  async deletePhoto(photoId: string): Promise<void> {
    const { data: photo } = await this.client.from("fotos").select("id, casamento_id, url").eq("id", photoId).maybeSingle();
    const { error } = await this.client.from("fotos").delete().eq("id", photoId);
    if (error) throw new Error(error.message);
    if (photo) await this.removeStoredImageIfUnused(photo.casamento_id as string, photo.url as string);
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
    const payload: Record<string, unknown> = { ...item, casamento_id: weddingId };
    let previousPhoto: string | null = null;
    let uploadedPath: string | null = null;
    if (item.id) {
      const { data: prev } = await this.client.from("padrinhos").select("foto_url").eq("id", item.id).maybeSingle();
      previousPhoto = (prev?.foto_url as string | undefined) ?? null;
    }
    if (typeof item.foto_url === "string" && isDataUrl(item.foto_url)) {
      const up = await this.uploadWeddingImage(weddingId, item.foto_url, "padrinho");
      payload.foto_url = up.url;
      uploadedPath = up.path;
    }
    let saved: Padrinho;
    if (item.id) {
      const { data, error } = await this.client
        .from("padrinhos")
        .update(payload)
        .eq("id", item.id)
        .select()
        .single();
      if (error) {
        if (uploadedPath) await this.client.storage.from("fotos-casamento").remove([uploadedPath]);
        throw new Error(error.message);
      }
      saved = data as Padrinho;
    } else {
      const { data, error } = await this.client.from("padrinhos").insert(payload).select().single();
      if (error) {
        if (uploadedPath) await this.client.storage.from("fotos-casamento").remove([uploadedPath]);
        throw new Error(error.message);
      }
      saved = data as Padrinho;
    }
    if (previousPhoto && previousPhoto !== saved.foto_url) {
      await this.removeStoredImageIfUnused(weddingId, previousPhoto);
    }
    return saved;
  }

  async deletePadrinho(id: string): Promise<void> {
    const { data: prev } = await this.client.from("padrinhos").select("casamento_id, foto_url").eq("id", id).maybeSingle();
    const { error } = await this.client.from("padrinhos").delete().eq("id", id);
    if (error) throw new Error(error.message);
    if (prev) await this.removeStoredImageIfUnused(prev.casamento_id as string, prev.foto_url as string);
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
        lista: item.lista || preset.titulo,
        nome: item.nome,
        descricao: item.descricao,
        imagem: item.imagem,
        valor: item.valor,
        cotas_total: item.cotas_total,
        cotas_vendidas: 0,
        ordem: order++,
        tipo_presente: item.tipo_presente ?? "padrao",
        permite_valor_extra: true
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
      p_senha: sitePassword ?? null,
      p_valor_extra: Math.max(0, Number(input.valor_extra) || 0)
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

  // ============================================================================
  // Fase 3: Checklist, Orçamento, Enquetes, Visitas e Equipe (Supabase)
  // ============================================================================

  async getChecklist(weddingId: string): Promise<ChecklistTask[]> {
    const { data, error } = await this.client
      .from("tarefas_checklist")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("meses_antes", { ascending: false })
      .order("ordem", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as ChecklistTask[];
  }

  async saveChecklistTask(
    weddingId: string,
    task: Omit<ChecklistTask, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<ChecklistTask> {
    const payload = {
      casamento_id: weddingId,
      titulo: task.titulo.trim(),
      categoria: task.categoria || "Geral",
      meses_antes: task.meses_antes,
      prazo: task.prazo || null,
      responsavel: task.responsavel.trim() || "Casal",
      status: task.status,
      notas: task.notas.trim(),
      ordem: task.ordem
    };
    if (task.id) {
      const { data, error } = await this.client
        .from("tarefas_checklist")
        .update(payload)
        .eq("id", task.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as ChecklistTask;
    }
    const { data, error } = await this.client
      .from("tarefas_checklist")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ChecklistTask;
  }

  async seedDefaultChecklist(weddingId: string, weddingDate: string): Promise<ChecklistTask[]> {
    const existing = await this.getChecklist(weddingId);
    const templates = buildDefaultChecklistTasks(weddingDate);
    const toInsert = templates
      .filter((tpl) => !existing.some((e) => e.titulo.toLowerCase() === tpl.titulo.toLowerCase()))
      .map((tpl) => ({
        casamento_id: weddingId,
        ...tpl
      }));
    if (toInsert.length === 0) return [];
    const { data, error } = await this.client
      .from("tarefas_checklist")
      .insert(toInsert)
      .select();
    if (error) throw new Error(error.message);
    return (data ?? []) as ChecklistTask[];
  }

  async deleteChecklistTask(id: string): Promise<void> {
    const { error } = await this.client.from("tarefas_checklist").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async getBudgetItems(weddingId: string): Promise<BudgetItem[]> {
    const { data, error } = await this.client
      .from("itens_orcamento")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("categoria", { ascending: true })
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as BudgetItem[]).map((i) => ({
      ...i,
      valor_previsto: Number(i.valor_previsto) || 0,
      valor_contratado: Number(i.valor_contratado) || 0,
      valor_pago: Number(i.valor_pago) || 0
    }));
  }

  async saveBudgetItem(
    weddingId: string,
    item: Omit<BudgetItem, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<BudgetItem> {
    const payload = {
      casamento_id: weddingId,
      categoria: item.categoria || "Outros",
      descricao: item.descricao.trim(),
      fornecedor: item.fornecedor.trim(),
      valor_previsto: Math.max(0, Number(item.valor_previsto) || 0),
      valor_contratado: Math.max(0, Number(item.valor_contratado) || 0),
      valor_pago: Math.max(0, Number(item.valor_pago) || 0),
      vencimento: item.vencimento || null,
      status: item.status,
      notas: item.notas.trim()
    };
    if (item.id) {
      const { data, error } = await this.client
        .from("itens_orcamento")
        .update(payload)
        .eq("id", item.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      const row = data as BudgetItem;
      return {
        ...row,
        valor_previsto: Number(row.valor_previsto) || 0,
        valor_contratado: Number(row.valor_contratado) || 0,
        valor_pago: Number(row.valor_pago) || 0
      };
    }
    const { data, error } = await this.client
      .from("itens_orcamento")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    const row = data as BudgetItem;
    return {
      ...row,
      valor_previsto: Number(row.valor_previsto) || 0,
      valor_contratado: Number(row.valor_contratado) || 0,
      valor_pago: Number(row.valor_pago) || 0
    };
  }

  async addBudgetItemsBatch(
    weddingId: string,
    items: Array<Omit<BudgetItem, "id" | "casamento_id" | "criado_em">>
  ): Promise<BudgetItem[]> {
    if (items.length === 0) return [];
    const payload = items.map((item) => ({
      casamento_id: weddingId,
      categoria: item.categoria || "Outros",
      descricao: item.descricao.trim(),
      fornecedor: item.fornecedor.trim(),
      valor_previsto: Math.max(0, Number(item.valor_previsto) || 0),
      valor_contratado: Math.max(0, Number(item.valor_contratado) || 0),
      valor_pago: Math.max(0, Number(item.valor_pago) || 0),
      vencimento: item.vencimento || null,
      status: item.status,
      notas: item.notas.trim()
    }));
    const { data, error } = await this.client.from("itens_orcamento").insert(payload).select();
    if (error) throw new Error(error.message);
    return ((data ?? []) as BudgetItem[]).map((i) => ({
      ...i,
      valor_previsto: Number(i.valor_previsto) || 0,
      valor_contratado: Number(i.valor_contratado) || 0,
      valor_pago: Number(i.valor_pago) || 0
    }));
  }

  async deleteBudgetItem(id: string): Promise<void> {
    const { error } = await this.client.from("itens_orcamento").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async getPolls(weddingId: string): Promise<Poll[]> {
    const { data, error } = await this.client
      .from("enquetes")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("ordem", { ascending: true })
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Poll[];
  }

  async getPollVotes(weddingId: string): Promise<PollVote[]> {
    const { data, error } = await this.client
      .from("enquete_votos")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as PollVote[];
  }

  async savePoll(
    weddingId: string,
    poll: Omit<Poll, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<Poll> {
    const payload = {
      casamento_id: weddingId,
      pergunta: poll.pergunta.trim(),
      opcoes: poll.opcoes,
      ativa: poll.ativa,
      ordem: poll.ordem
    };
    if (poll.id) {
      const { data, error } = await this.client
        .from("enquetes")
        .update(payload)
        .eq("id", poll.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Poll;
    }
    const { data, error } = await this.client
      .from("enquetes")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Poll;
  }

  async deletePoll(id: string): Promise<void> {
    const { error } = await this.client.from("enquetes").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async votePoll(
    weddingId: string,
    pollId: string,
    optionId: string,
    guestName: string,
    sitePassword?: string
  ): Promise<PollVote> {
    const { data, error } = await this.client.rpc("votar_enquete_publica", {
      p_casamento_id: weddingId,
      p_enquete_id: pollId,
      p_opcao_id: optionId,
      p_nome_convidado: guestName.trim(),
      p_senha: sitePassword ?? null
    });
    if (error) throw new Error(error.message);
    return data as PollVote;
  }

  async recordVisit(weddingId: string, page = "inicio"): Promise<number> {
    const { data, error } = await this.client.rpc("registrar_visita_casamento", {
      p_casamento_id: weddingId,
      p_pagina: page
    });
    if (error) return 0;
    return Number(data) || 0;
  }

  async getVisits(weddingId: string): Promise<SiteVisit[]> {
    const { data, error } = await this.client
      .from("visitas_site")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("data", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as SiteVisit[];
  }

  async getMembers(weddingId: string): Promise<WeddingMember[]> {
    const { data, error } = await this.client
      .from("membros")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("criado_em", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as WeddingMember[];
  }

  async getMemberInvites(weddingId: string): Promise<MemberInvite[]> {
    const { data, error } = await this.client
      .from("convites_membros")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as MemberInvite[];
  }

  async getMyPendingInvites(): Promise<MemberInvite[]> {
    const { data: userData } = await this.client.auth.getUser();
    const email = userData.user?.email?.trim().toLowerCase();
    if (!email) return [];
    const { data, error } = await this.client
      .from("convites_membros")
      .select("*")
      .eq("status", "pendente")
      .ilike("email", email)
      .order("criado_em", { ascending: false });
    if (error) return [];
    return (data ?? []) as MemberInvite[];
  }

  async inviteMember(
    weddingId: string,
    input: { email: string; nome: string; papel: Exclude<MemberRole, "casal"> }
  ): Promise<MemberInvite> {
    const { data: userData } = await this.client.auth.getUser();
    if (!userData.user) throw new Error("Sessão expirada. Entre novamente.");
    const email = input.email.trim().toLowerCase();
    if (!email || !email.includes("@")) throw new Error("Informe um e-mail válido.");
    const { data: existing } = await this.client
      .from("convites_membros")
      .select("id")
      .eq("casamento_id", weddingId)
      .ilike("email", email)
      .maybeSingle();

    const payload = {
      casamento_id: weddingId,
      email,
      nome: input.nome.trim(),
      papel: input.papel,
      convidado_por: userData.user.id,
      status: "pendente"
    };

    const { data, error } = existing?.id
      ? await this.client
          .from("convites_membros")
          .update(payload)
          .eq("id", existing.id)
          .select()
          .single()
      : await this.client
          .from("convites_membros")
          .insert(payload)
          .select()
          .single();
    if (error) throw new Error(error.message);
    return data as MemberInvite;
  }

  async revokeMemberInvite(inviteId: string): Promise<void> {
    const { error } = await this.client.from("convites_membros").delete().eq("id", inviteId);
    if (error) throw new Error(error.message);
  }

  async acceptMemberInvite(inviteId: string): Promise<string> {
    const { data, error } = await this.client.rpc("aceitar_convite_membro", {
      p_convite_id: inviteId
    });
    if (error) throw new Error(error.message);
    return String(data);
  }

  async updateMemberRole(weddingId: string, userId: string, papel: MemberRole): Promise<void> {
    const { error } = await this.client
      .from("membros")
      .update({ papel })
      .eq("casamento_id", weddingId)
      .eq("perfil_id", userId);
    if (error) throw new Error(error.message);
  }

  async removeMember(weddingId: string, userId: string): Promise<void> {
    const { error } = await this.client
      .from("membros")
      .delete()
      .eq("casamento_id", weddingId)
      .eq("perfil_id", userId);
    if (error) throw new Error(error.message);
  }

  async getTimelineItems(weddingId: string): Promise<TimelineItem[]> {
    const { data, error } = await this.client
      .from("linha_tempo_itens")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("ordem", { ascending: true })
      .order("hora", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as TimelineItem[];
  }

  async saveTimelineItem(
    weddingId: string,
    item: Omit<TimelineItem, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<TimelineItem> {
    const payload = {
      casamento_id: weddingId,
      hora: item.hora.trim(),
      titulo: item.titulo.trim(),
      descricao: item.descricao.trim(),
      local: item.local.trim(),
      icone: item.icone,
      ordem: item.ordem,
    };
    if (item.id) {
      const { data, error } = await this.client
        .from("linha_tempo_itens")
        .update(payload)
        .eq("id", item.id)
        .eq("casamento_id", weddingId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as TimelineItem;
    }
    const { data, error } = await this.client
      .from("linha_tempo_itens")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as TimelineItem;
  }

  async deleteTimelineItem(id: string): Promise<void> {
    const { error } = await this.client.from("linha_tempo_itens").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async applyPresetTimeline(weddingId: string): Promise<TimelineItem[]> {
    const existing = await this.getTimelineItems(weddingId);
    const baseOrder = existing.length;
    const payload = PRESET_TIMELINE_ITEMS.map((item, idx) => ({
      casamento_id: weddingId,
      hora: item.hora,
      titulo: item.titulo,
      descricao: item.descricao,
      local: item.local,
      icone: item.icone,
      ordem: baseOrder + idx + 1,
    }));
    const { error } = await this.client.from("linha_tempo_itens").insert(payload);
    if (error) throw new Error(error.message);
    return this.getTimelineItems(weddingId);
  }

  async getGuestPhotos(weddingId: string, includeAll = false): Promise<GuestPhoto[]> {
    let query = this.client
      .from("fotos_convidados")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("criado_em", { ascending: false });
    if (!includeAll) query = query.eq("status", "aprovado");
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as GuestPhoto[];
  }

  async submitGuestPhoto(
    weddingId: string,
    input: { nome_convidado: string; legenda?: string; file?: Blob; dataUrl?: string; sizeBytes?: number },
    sitePassword?: string
  ): Promise<GuestPhoto> {
    let publicUrl = input.dataUrl ?? "";
    let storagePath = "";
    let sizeBytes = input.sizeBytes ?? 0;

    if (input.file) {
      sizeBytes = input.file.size;
      const ext = input.file.type === "image/png" ? "png" : input.file.type === "image/webp" ? "webp" : "jpg";
      const rand = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      storagePath = `${weddingId}/${rand}.${ext}`;
      const { error: uploadErr } = await this.client.storage
        .from("album-convidados")
        .upload(storagePath, input.file, {
          contentType: input.file.type || "image/jpeg",
          upsert: false,
        });
      if (uploadErr) throw new Error(await this.explainUploadFailure(weddingId, uploadErr.message));
      const { data: pub } = this.client.storage.from("album-convidados").getPublicUrl(storagePath);
      publicUrl = pub.publicUrl;
    }

    const { data, error } = await this.client.rpc("enviar_foto_convidado_publica", {
      p_casamento_id: weddingId,
      p_nome_convidado: input.nome_convidado.trim(),
      p_url: publicUrl,
      p_legenda: (input.legenda ?? "").trim(),
      p_storage_path: storagePath,
      p_tamanho_bytes: sizeBytes,
      p_senha: sitePassword ?? null,
    });
    if (error) {
      // Não deixa arquivo órfão no Storage quando o registro é recusado (ex.: cota atingida).
      if (storagePath) await this.client.storage.from("album-convidados").remove([storagePath]).catch(() => undefined);
      throw new Error(error.message);
    }
    return data as GuestPhoto;
  }

  async updateGuestPhotoStatus(id: string, status: GuestPhotoStatus): Promise<GuestPhoto> {
    const { data, error } = await this.client
      .from("fotos_convidados")
      .update({ status })
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as GuestPhoto;
  }

  async deleteGuestPhoto(photo: GuestPhoto): Promise<void> {
    if (photo.storage_path) {
      await this.client.storage.from("album-convidados").remove([photo.storage_path]);
    }
    const { error } = await this.client.from("fotos_convidados").delete().eq("id", photo.id);
    if (error) throw new Error(error.message);
  }

  async getGravataContributions(weddingId: string): Promise<GravataContribution[]> {
    const { data, error } = await this.client
      .from("gravata_contribuicoes")
      .select("*")
      .eq("casamento_id", weddingId)
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as GravataContribution[]).map((g) => ({
      ...g,
      valor: Number(g.valor) || 0,
    }));
  }

  async submitGravataContribution(
    weddingId: string,
    input: { nome_convidado: string; valor: number; mensagem?: string; contato_convidado?: string },
    sitePassword?: string
  ): Promise<GravataContribution> {
    const { data, error } = await this.client.rpc("enviar_gravata_publica", {
      p_casamento_id: weddingId,
      p_nome_convidado: input.nome_convidado.trim(),
      p_valor: Number(input.valor),
      p_mensagem: (input.mensagem ?? "").trim(),
      p_contato_convidado: (input.contato_convidado ?? "").trim(),
      p_senha: sitePassword ?? null,
    });
    if (error) throw new Error(error.message);
    const row = data as GravataContribution;
    return { ...row, valor: Number(row.valor) || 0 };
  }

  async updateGravataStatus(id: string, status: ContributionStatus): Promise<GravataContribution> {
    const { data, error } = await this.client
      .from("gravata_contribuicoes")
      .update({ status })
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    const row = data as GravataContribution;
    return { ...row, valor: Number(row.valor) || 0 };
  }

  async deleteGravataContribution(id: string): Promise<void> {
    const { error } = await this.client.from("gravata_contribuicoes").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async getVendors(): Promise<Vendor[]> {
    const { data, error } = await this.client
      .from("fornecedores")
      .select("*")
      .order("eh_exemplo", { ascending: false })
      .order("criado_em", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Vendor[];
  }

  async getVendorReviews(vendorId?: string): Promise<VendorReview[]> {
    let query = this.client
      .from("avaliacoes_fornecedores")
      .select("*")
      .order("criado_em", { ascending: false });
    if (vendorId) query = query.eq("fornecedor_id", vendorId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as VendorReview[];
  }

  async addVendor(input: Omit<Vendor, "id" | "eh_exemplo" | "criado_por" | "criado_em">): Promise<Vendor> {
    const { data: userRes } = await this.client.auth.getUser();
    const uid = userRes.user?.id;
    if (!uid) throw new Error("Faça login para cadastrar um fornecedor.");
    const { data, error } = await this.client
      .from("fornecedores")
      .insert({
        ...input,
        eh_exemplo: false,
        criado_por: uid,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Vendor;
  }

  async addVendorReview(
    vendorId: string,
    input: { autor_nome: string; nota: number; comentario: string }
  ): Promise<VendorReview> {
    const { data: userRes } = await this.client.auth.getUser();
    const uid = userRes.user?.id;
    if (!uid) throw new Error("Faça login para avaliar um fornecedor.");
    const { data, error } = await this.client
      .from("avaliacoes_fornecedores")
      .insert({
        fornecedor_id: vendorId,
        autor_nome: input.autor_nome.trim().slice(0, 120) || "Casal",
        nota: Math.min(5, Math.max(1, Math.round(Number(input.nota) || 5))),
        comentario: input.comentario.trim().slice(0, 500),
        criado_por: uid,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as VendorReview;
  }

  async buildFullWeddingExport(weddingId: string): Promise<WeddingFullExport> {
    const [
      casamentoRes,
      eventos,
      linha_tempo,
      fotos,
      fotos_convidados,
      padrinhos,
      paginas_extras,
      convidados,
      confirmacoes,
      presentes,
      contribuicoes,
      gravata_contribuicoes,
      lojas_externas,
      recados,
      checklist,
      orcamento,
      enquetes,
      enquete_votos,
    ] = await Promise.all([
      this.client.from("casamentos").select("*").eq("id", weddingId).single(),
      this.getEvents(weddingId),
      this.getTimelineItems(weddingId),
      this.getPhotos(weddingId),
      this.getGuestPhotos(weddingId, true),
      this.getPadrinhos(weddingId),
      this.getExtraPages(weddingId, true),
      this.getGuests(weddingId),
      this.getRsvps(weddingId),
      this.getGifts(weddingId),
      this.getContributions(weddingId),
      this.getGravataContributions(weddingId),
      this.getExternalStores(weddingId),
      this.getAllMessages(weddingId),
      this.getChecklist(weddingId),
      this.getBudgetItems(weddingId),
      this.getPolls(weddingId),
      this.getPollVotes(weddingId),
    ]);
    if (casamentoRes.error || !casamentoRes.data) {
      throw new Error("Casamento não encontrado.");
    }
    return {
      versao: "1.0",
      exportado_em: new Date().toISOString(),
      casamento: casamentoRes.data as Wedding,
      eventos,
      linha_tempo,
      fotos,
      fotos_convidados,
      padrinhos,
      paginas_extras,
      convidados,
      confirmacoes,
      presentes,
      contribuicoes,
      gravata_contribuicoes,
      lojas_externas,
      recados,
      checklist,
      orcamento,
      enquetes,
      enquete_votos,
    };
  }

  // -------------------------------------------------------------------------
  // Otimização de armazenamento: imagens no Storage, sem base64 no banco.
  // -------------------------------------------------------------------------
  private async uploadWeddingImage(
    weddingId: string,
    dataUrl: string,
    kind: "capa" | "padrinho" | "galeria"
  ): Promise<{ url: string; path: string }> {
    let blob: Blob;
    try {
      const response = await fetch(dataUrl);
      blob = await response.blob();
    } catch {
      throw new Error("Não foi possível ler a imagem selecionada. Tente outra foto.");
    }
    const type = blob.type || "image/jpeg";
    const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : type.includes("gif") ? "gif" : "jpg";
    const rand = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : (Date.now() + "-" + Math.random().toString(36).slice(2, 8));
    const filePath = weddingId + "/" + kind + "-" + rand + "." + ext;
    const { error: uploadError } = await this.client.storage
      .from("fotos-casamento")
      .upload(filePath, blob, { contentType: type, upsert: false, cacheControl: "31536000" });
    if (uploadError) {
      throw new Error(await this.explainUploadFailure(weddingId, uploadError.message));
    }
    const { data: pub } = this.client.storage.from("fotos-casamento").getPublicUrl(filePath);
    return { url: pub.publicUrl, path: filePath };
  }

  /** Remove o arquivo do Storage se nenhum outro registro do casamento ainda usa o mesmo endereço. */

  /** O Storage devolve só "database error" quando um gatilho recusa; confere a cota para explicar o motivo. */
  private async explainUploadFailure(weddingId: string, message: string): Promise<string> {
    if (/database error|P0001/i.test(message)) {
      try {
        const usage = await this.getWeddingUsage(weddingId);
        if (!usage.isento && Number(usage.arquivos_bytes) >= Number(usage.arquivos_limite_bytes) * 0.9) {
          return "Limite de 30 MB de fotos deste casamento atingido ou muito próximo. Apague fotos que não usa mais ou guarde vídeos e álbuns grandes em links externos, como Google Fotos ou YouTube.";
        }
      } catch {
        // convidados não conseguem consultar o uso; cai na mensagem padrão
      }
      return "O envio foi recusado pelo servidor. Pode ser o limite de espaço do casamento (30 MB de fotos) ou do álbum. Tente uma foto menor ou apague fotos antigas.";
    }
    return translateStorageError(message);
  }

  private async removeStoredImageIfUnused(weddingId: string, url: string | null | undefined): Promise<void> {
    const parsed = parseStoragePublicUrl(url);
    if (!parsed || !url) return;
    if (!parsed.path.startsWith(weddingId + "/")) return;
    try {
      const [w, f, p, e] = await Promise.all([
        this.client.from("casamentos").select("id").eq("id", weddingId).eq("capa_url", url).limit(1),
        this.client.from("fotos").select("id").eq("casamento_id", weddingId).eq("url", url).limit(1),
        this.client.from("padrinhos").select("id").eq("casamento_id", weddingId).eq("foto_url", url).limit(1),
        this.client.from("paginas_extras").select("id").eq("casamento_id", weddingId).eq("imagem_url", url).limit(1)
      ]);
      const stillUsed = [w, f, p, e].some((r) => (r.data ?? []).length > 0);
      if (stillUsed) return;
      await this.client.storage.from(parsed.bucket).remove([parsed.path]);
    } catch {
      // A exclusão do arquivo é melhor esforço; o registro já foi removido.
    }
  }

  /** Move imagens antigas em base64 (capa e padrinhos) para o Storage. */
  async migrateLegacyImages(weddingId: string): Promise<number> {
    let moved = 0;
    const { data: w } = await this.client.from("casamentos").select("capa_url").eq("id", weddingId).maybeSingle();
    if (w && isDataUrl(w.capa_url as string)) {
      const up = await this.uploadWeddingImage(weddingId, w.capa_url as string, "capa");
      const { error } = await this.client.from("casamentos").update({ capa_url: up.url }).eq("id", weddingId);
      if (error) {
        await this.client.storage.from("fotos-casamento").remove([up.path]);
      } else {
        moved += 1;
      }
    }
    const { data: pads } = await this.client.from("padrinhos").select("id, foto_url").eq("casamento_id", weddingId);
    for (const pad of (pads ?? []) as Array<{ id: string; foto_url: string }>) {
      if (!isDataUrl(pad.foto_url)) continue;
      const up = await this.uploadWeddingImage(weddingId, pad.foto_url, "padrinho");
      const { error } = await this.client.from("padrinhos").update({ foto_url: up.url }).eq("id", pad.id);
      if (error) await this.client.storage.from("fotos-casamento").remove([up.path]);
      else moved += 1;
    }
    const { data: fotos } = await this.client.from("fotos").select("id, url").eq("casamento_id", weddingId);
    for (const foto of (fotos ?? []) as Array<{ id: string; url: string }>) {
      if (!isDataUrl(foto.url)) continue;
      const up = await this.uploadWeddingImage(weddingId, foto.url, "galeria");
      const { error } = await this.client.from("fotos").update({ url: up.url }).eq("id", foto.id);
      if (error) await this.client.storage.from("fotos-casamento").remove([up.path]);
      else moved += 1;
    }
    return moved;
  }

  async getWeddingUsage(weddingId: string): Promise<WeddingUsage> {
    const { data, error } = await this.client.rpc("uso_do_casamento", { p_casamento_id: weddingId });
    if (error) throw new Error(error.message);
    return data as WeddingUsage;
  }

  async adminUsageByWedding(): Promise<WeddingUsageAdminRow[]> {
    const { data, error } = await this.client.rpc("admin_uso_por_casamento");
    if (error) throw new Error(error.message);
    return (data ?? []) as WeddingUsageAdminRow[];
  }

  async getLiveWallUpdates(slug: string, password?: string, since?: string | null): Promise<LiveWallUpdates | null> {
    const { data, error } = await this.client.rpc("telao_atualizacoes", {
      p_slug: slug.trim().toLowerCase(),
      p_senha: password ?? null,
      p_desde: since ?? null
    });
    if (error) throw new Error(error.message);
    return (data ?? null) as LiveWallUpdates | null;
  }
}
