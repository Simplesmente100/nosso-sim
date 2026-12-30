import { normalizeOnboarding } from "../utils/onboarding";
import {
  WEDDING_DATA_QUOTA_BYTES,
  WEDDING_FILE_QUOTA_BYTES,
  dataUrlBytes,
  isDataUrl,
  type WeddingUsage,
  type WeddingUsageAdminRow
} from "../utils/quotas";
import type { LiveWallUpdates } from "../types/wedding";
import { DEMO_WEDDING_SLUG } from "./demoConstants";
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
import { matchGuestQuery, type ParsedGuestRow } from "../utils/guestCsv";
import { DEFAULT_PAGES_CONFIG } from "../utils/pagesConfig";
import type {
  CreateWeddingInput,
  DataService,
  ManualContributionInput,
  SubmitContributionInput,
  SubmitMessageInput,
  SubmitRsvpInput
} from "./dataService";
import { createInitialDemoState, type LocalStoreState } from "./demoSeed";

const STORAGE_KEY = "nosso_sim_demo_v2";

function uid(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function hydrateState(parsed: Partial<LocalStoreState>): LocalStoreState {
  const fallback = createInitialDemoState();
  return {
    users: parsed.users ?? fallback.users,
    sessionUserId: parsed.sessionUserId ?? null,
    weddings: (parsed.weddings ?? fallback.weddings).map((w) => ({
      ...w,
      capa_tipo: w.capa_tipo ?? "foto",
      capa_video_url: w.capa_video_url ?? "",
      slideshow_ativo: w.slideshow_ativo ?? false,
      musica_url: w.musica_url ?? "",
      musica_titulo: w.musica_titulo ?? "",
      videos: w.videos ?? [],
      paginas_config: w.paginas_config?.length ? w.paginas_config : DEFAULT_PAGES_CONFIG.map((p) => ({ ...p })),
      protegido_senha: w.protegido_senha ?? false,
      rsvp_fechado: w.rsvp_fechado ?? false,
      rsvp_campos_personalizados: w.rsvp_campos_personalizados ?? [],
      transmissao_url: w.transmissao_url ?? "",
      transmissao_titulo: w.transmissao_titulo ?? "",
      transmissao_ativa: Boolean(w.transmissao_ativa),
      clima_cidade: w.clima_cidade ?? "",
      clima_ativo: w.clima_ativo ?? true,
      notificacoes_email: w.notificacoes_email ?? "",
      notificacoes_lidas_em: w.notificacoes_lidas_em ?? null,
      orcamento_meta: Number(w.orcamento_meta) || 0,
      orcamento_reserva_pct: typeof w.orcamento_reserva_pct === "number" ? w.orcamento_reserva_pct : 10,
      monograma_ativo: w.monograma_ativo ?? true,
      monograma_iniciais: w.monograma_iniciais ?? "",
      monograma_estilo: w.monograma_estilo ?? "classico",
      intro_animada_ativa: w.intro_animada_ativa ?? false,
      intro_estilo: w.intro_estilo ?? "envelope",
      idioma_padrao: w.idioma_padrao ?? "pt-BR",
      idiomas_ativos: w.idiomas_ativos?.length ? w.idiomas_ativos : ["pt-BR", "en", "es"],
      gravata_ativa: w.gravata_ativa ?? true,
      gravata_titulo: w.gravata_titulo ?? "Operação Lua de Mel — Gravata Digital",
      gravata_descricao: w.gravata_descricao ?? "Participe da tradicional gravata! Escolha um valor, deixe um recado divertido e faça o PIX direto para o casal.",
      gravata_meta: Number(w.gravata_meta) || 0,
      gravata_valores_sugeridos: w.gravata_valores_sugeridos?.length ? w.gravata_valores_sugeridos : [25, 50, 100, 150, 200],
      album_colaborativo_ativo: w.album_colaborativo_ativo ?? true,
      telao_ativo: w.telao_ativo ?? true,
      onboarding: w.onboarding ? normalizeOnboarding(w.onboarding) : { status: "concluido", passo: 6, pulados: [] },
    })),
    weddingPasswords: parsed.weddingPasswords ?? {},
    events: parsed.events ?? fallback.events,
    photos: parsed.photos ?? fallback.photos,
    padrinhos: parsed.padrinhos ?? fallback.padrinhos,
    extraPages: parsed.extraPages ?? fallback.extraPages,
    guests: parsed.guests ?? fallback.guests,
    externalStores: parsed.externalStores ?? fallback.externalStores,
    messages: parsed.messages ?? fallback.messages,
    rsvps: (parsed.rsvps ?? fallback.rsvps).map((r) => ({
      ...r,
      respostas_extras: r.respostas_extras ?? {}
    })),
    gifts: parsed.gifts ?? fallback.gifts,
    contributions: (parsed.contributions ?? fallback.contributions).map((c) => ({
      ...c,
      contato_convidado: c.contato_convidado ?? "",
      valor_extra: Number(c.valor_extra) || 0
    })),
    checklist: parsed.checklist ?? fallback.checklist,
    budgetItems: parsed.budgetItems ?? fallback.budgetItems,
    polls: parsed.polls ?? fallback.polls,
    pollVotes: parsed.pollVotes ?? fallback.pollVotes,
    visits: parsed.visits ?? fallback.visits,
    members: parsed.members ?? fallback.members,
    memberInvites: parsed.memberInvites ?? fallback.memberInvites,
    timelineItems: parsed.timelineItems ?? fallback.timelineItems,
    guestPhotos: parsed.guestPhotos ?? fallback.guestPhotos,
    gravataContributions: parsed.gravataContributions ?? fallback.gravataContributions,
    vendors: parsed.vendors ?? fallback.vendors,
    vendorReviews: parsed.vendorReviews ?? fallback.vendorReviews,
  };
}

function loadState(): LocalStoreState {
  if (typeof window === "undefined" || !window.localStorage) {
    return createInitialDemoState();
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = createInitialDemoState();
    saveState(initial);
    return initial;
  }
  try {
    return hydrateState(JSON.parse(raw) as Partial<LocalStoreState>);
  } catch {
    const initial = createInitialDemoState();
    saveState(initial);
    return initial;
  }
}

function saveState(state: LocalStoreState): void {
  if (typeof window !== "undefined" && window.localStorage) {
    // Cotas por casamento também no modo demonstração (mesmas regras do Supabase).
    assertLocalQuotas(state);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
}

function assertLocalQuotas(next: LocalStoreState): void {
  let prev: LocalStoreState | null = null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    prev = raw ? (JSON.parse(raw) as LocalStoreState) : null;
  } catch {
    prev = null;
  }
  for (const w of next.weddings) {
    if (w.eh_exemplo || w.slug === DEMO_WEDDING_SLUG) continue;
    const after = computeLocalWeddingUsage(next, w.id);
    const before = prev ? computeLocalWeddingUsage(prev, w.id) : null;
    if (
      after.arquivos_bytes > WEDDING_FILE_QUOTA_BYTES &&
      (!before || after.arquivos_bytes > before.arquivos_bytes)
    ) {
      throw new Error(
        "Limite de 30 MB de fotos deste casamento atingido. Apague fotos que não usa mais ou guarde vídeos e álbuns grandes em links externos, como Google Fotos ou YouTube."
      );
    }
    if (after.dados_bytes > WEDDING_DATA_QUOTA_BYTES && (!before || after.dados_bytes > before.dados_bytes)) {
      throw new Error(
        "Este casamento atingiu o limite de 5 MB de dados. Apague conteúdos que não precisa mais (depois de exportar) para continuar adicionando."
      );
    }
  }
}

export function computeLocalWeddingUsage(state: LocalStoreState, weddingId: string): WeddingUsage {
  const wedding = state.weddings.find((w) => w.id === weddingId);
  let arquivos = 0;
  let dados = 0;
  const addImage = (value: string | undefined | null) => {
    if (value && isDataUrl(value)) arquivos += dataUrlBytes(value);
  };
  if (wedding) {
    addImage(wedding.capa_url);
    dados += JSON.stringify({ ...wedding, capa_url: isDataUrl(wedding.capa_url) ? "" : wedding.capa_url }).length;
  }
  for (const p of state.photos.filter((x) => x.casamento_id === weddingId)) {
    addImage(p.url);
    dados += JSON.stringify({ ...p, url: isDataUrl(p.url) ? "" : p.url }).length;
  }
  for (const p of state.padrinhos.filter((x) => x.casamento_id === weddingId)) {
    addImage(p.foto_url);
    dados += JSON.stringify({ ...p, foto_url: isDataUrl(p.foto_url) ? "" : p.foto_url }).length;
  }
  for (const p of state.guestPhotos.filter((x) => x.casamento_id === weddingId)) {
    addImage(p.url);
    dados += JSON.stringify({ ...p, url: isDataUrl(p.url) ? "" : p.url }).length;
  }
  const lists: Array<Array<{ casamento_id?: string | null }>> = [
    state.events, state.extraPages, state.guests, state.externalStores, state.messages, state.rsvps,
    state.gifts, state.contributions, state.checklist, state.budgetItems, state.polls, state.pollVotes,
    state.visits, state.members, state.memberInvites, state.timelineItems, state.gravataContributions
  ];
  for (const list of lists) {
    for (const row of list) {
      if (row.casamento_id === weddingId) dados += JSON.stringify(row).length;
    }
  }
  const arquivosQtd =
    state.photos.filter((x) => x.casamento_id === weddingId && isDataUrl(x.url)).length +
    state.guestPhotos.filter((x) => x.casamento_id === weddingId && isDataUrl(x.url)).length +
    state.padrinhos.filter((x) => x.casamento_id === weddingId && isDataUrl(x.foto_url)).length +
    (wedding && isDataUrl(wedding.capa_url) ? 1 : 0);
  return {
    casamento_id: weddingId,
    isento: Boolean(wedding && (wedding.eh_exemplo || wedding.slug === DEMO_WEDDING_SLUG)),
    arquivos_bytes: arquivos,
    arquivos_limite_bytes: WEDDING_FILE_QUOTA_BYTES,
    arquivos_quantidade: arquivosQtd,
    dados_bytes: dados,
    dados_limite_bytes: WEDDING_DATA_QUOTA_BYTES,
    medido_em: new Date().toISOString()
  };
}

export function resetDemoData(): void {
  const initial = createInitialDemoState();
  saveState(initial);
}

function verifySitePassword(state: LocalStoreState, wedding: Wedding, sitePassword?: string): boolean {
  if (!wedding.protegido_senha) return true;
  if (state.sessionUserId && wedding.owner_id === state.sessionUserId) return true;
  const saved = state.weddingPasswords[wedding.id];
  return Boolean(saved && sitePassword && saved === sitePassword.trim());
}

export class LocalDataService implements DataService {
  async getCurrentUser(): Promise<UserProfile | null> {
    const state = loadState();
    if (!state.sessionUserId) return null;
    const user = state.users.find((u) => u.id === state.sessionUserId);
    if (!user) return null;
    return { id: user.id, email: user.email, nome: user.nome, criado_em: user.criado_em };
  }

  async signUp(email: string, password: string, nome: string): Promise<UserProfile> {
    const state = loadState();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password || password.length < 6) {
      throw new Error("Informe um e-mail válido e uma senha com pelo menos 6 caracteres.");
    }
    if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error("Já existe uma conta cadastrada com este e-mail.");
    }
    const newUser = {
      id: uid("user"),
      email: normalizedEmail,
      nome: nome.trim() || "Casal",
      password,
      criado_em: new Date().toISOString()
    };
    state.users.push(newUser);
    state.sessionUserId = newUser.id;
    saveState(state);
    return { id: newUser.id, email: newUser.email, nome: newUser.nome, criado_em: newUser.criado_em };
  }

  async signIn(email: string, password: string): Promise<UserProfile> {
    const state = loadState();
    const normalizedEmail = email.trim().toLowerCase();
    const user = state.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
    );
    if (!user) {
      throw new Error("E-mail ou senha incorretos.");
    }
    state.sessionUserId = user.id;
    saveState(state);
    return { id: user.id, email: user.email, nome: user.nome, criado_em: user.criado_em };
  }

  async signOut(): Promise<void> {
    const state = loadState();
    state.sessionUserId = null;
    saveState(state);
  }

  async listPublishedWeddings(): Promise<Wedding[]> {
    const state = loadState();
    return state.weddings.filter((w) => w.publicado && !w.protegido_senha);
  }

  async searchPublishedWeddings(query = ""): Promise<PublicWeddingSummary[]> {
    const state = loadState();
    const q = query.trim().toLowerCase();
    return state.weddings
      .filter((w) => w.publicado)
      .filter((w) => {
        if (!q) return true;
        return (
          w.nome_1.toLowerCase().includes(q) ||
          w.nome_2.toLowerCase().includes(q) ||
          w.slug.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          Number(Boolean(b.eh_exemplo)) - Number(Boolean(a.eh_exemplo)) ||
          (b.criado_em ?? "").localeCompare(a.criado_em ?? "")
      )
      .map((w) => ({
        id: w.id,
        slug: w.slug,
        nome_1: w.nome_1,
        nome_2: w.nome_2,
        data: w.data,
        tema: w.tema,
        cores: w.cores,
        capa_url: w.protegido_senha ? "" : w.capa_url,
        protegido_senha: w.protegido_senha,
        eh_exemplo: Boolean(w.eh_exemplo)
      }));
  }

  async getWeddingBySlug(slug: string): Promise<Wedding | null> {
    const state = loadState();
    const normalized = slug.trim().toLowerCase();
    const found = state.weddings.find((w) => w.slug.toLowerCase() === normalized);
    if (!found) return null;
    const isOwner = Boolean(state.sessionUserId && found.owner_id === state.sessionUserId);
    if (!isOwner && (!found.publicado || found.protegido_senha)) return null;
    return found;
  }

  async getWeddingAccessStatus(slug: string): Promise<WeddingAccessStatus> {
    const state = loadState();
    const normalized = slug.trim().toLowerCase();
    const found = state.weddings.find((w) => w.slug.toLowerCase() === normalized);
    if (!found) return { existe: false, protegido_senha: false };
    const isOwner = Boolean(state.sessionUserId && found.owner_id === state.sessionUserId);
    if (!found.publicado && !isOwner) return { existe: false, protegido_senha: false };
    return {
      existe: true,
      protegido_senha: found.protegido_senha && !isOwner,
      nome_1: found.nome_1,
      nome_2: found.nome_2,
      tema: found.tema,
      cores: found.cores
    };
  }

  async unlockWedding(slug: string, password: string): Promise<UnlockedWeddingBundle | null> {
    const state = loadState();
    const normalized = slug.trim().toLowerCase();
    const found = state.weddings.find((w) => w.slug.toLowerCase() === normalized);
    if (!found) return null;
    const isOwner = Boolean(state.sessionUserId && found.owner_id === state.sessionUserId);
    if (!found.publicado && !isOwner) return null;
    if (!verifySitePassword(state, found, password)) return null;

    return {
      casamento: found,
      eventos: state.events.filter((e) => e.casamento_id === found.id),
      fotos: state.photos.filter((p) => p.casamento_id === found.id).sort((a, b) => a.ordem - b.ordem),
      presentes: state.gifts.filter((g) => g.casamento_id === found.id).sort((a, b) => a.ordem - b.ordem),
      recados: state.messages
        .filter((m) => m.casamento_id === found.id && m.status === "aprovado")
        .sort((a, b) => b.criado_em.localeCompare(a.criado_em)),
      padrinhos: state.padrinhos.filter((p) => p.casamento_id === found.id).sort((a, b) => a.ordem - b.ordem),
      paginas_extras: state.extraPages
        .filter((p) => p.casamento_id === found.id && p.visivel)
        .sort((a, b) => a.ordem - b.ordem),
      lojas_externas: state.externalStores
        .filter((s) => s.casamento_id === found.id)
        .sort((a, b) => a.ordem - b.ordem),
      enquetes: state.polls
        .filter((p) => p.casamento_id === found.id)
        .sort((a, b) => a.ordem - b.ordem),
      enquete_votos: state.pollVotes
        .filter((v) => v.casamento_id === found.id)
        .sort((a, b) => b.criado_em.localeCompare(a.criado_em)),
      linha_tempo: state.timelineItems
        .filter((t) => t.casamento_id === found.id)
        .sort((a, b) => a.ordem - b.ordem || a.hora.localeCompare(b.hora)),
      fotos_convidados: state.guestPhotos
        .filter((f) => f.casamento_id === found.id && f.status === "aprovado")
        .sort((a, b) => b.criado_em.localeCompare(a.criado_em)),
      gravata_contribuicoes: state.gravataContributions
        .filter((g) => g.casamento_id === found.id)
        .sort((a, b) => b.criado_em.localeCompare(a.criado_em)),
    };
  }

  async setWeddingPassword(weddingId: string, password: string | null): Promise<boolean> {
    const state = loadState();
    const idx = state.weddings.findIndex((w) => w.id === weddingId);
    if (idx === -1) throw new Error("Casamento não encontrado.");
    const clean = (password ?? "").trim();
    if (!clean) {
      delete state.weddingPasswords[weddingId];
      state.weddings[idx] = { ...state.weddings[idx], protegido_senha: false };
      saveState(state);
      return false;
    }
    if (clean.length < 4) {
      throw new Error("A senha do site deve ter pelo menos 4 caracteres.");
    }
    state.weddingPasswords[weddingId] = clean;
    state.weddings[idx] = { ...state.weddings[idx], protegido_senha: true };
    saveState(state);
    return true;
  }

  async getMyWeddings(userId: string): Promise<Wedding[]> {
    const state = loadState();
    const memberIds = new Set(
      state.members.filter((m) => m.perfil_id === userId).map((m) => m.casamento_id)
    );
    return state.weddings.filter((w) => w.owner_id === userId || memberIds.has(w.id));
  }

  async isSlugAvailable(slug: string, excludeWeddingId?: string): Promise<boolean> {
    const state = loadState();
    const clean = slugify(slug);
    if (!clean) return false;
    return !state.weddings.some((w) => w.slug.toLowerCase() === clean && w.id !== excludeWeddingId);
  }

  async createWedding(userId: string, input: CreateWeddingInput): Promise<Wedding> {
    const state = loadState();
    const cleanSlug = slugify(input.slug || `${input.nome_1}-e-${input.nome_2}`);
    if (!cleanSlug) throw new Error("Informe um endereço válido para o site.");
    if (state.weddings.some((w) => w.slug.toLowerCase() === cleanSlug)) {
      throw new Error("Este endereço já está em uso. Escolha outro.");
    }

    const theme = getThemePreset(input.tema ?? "classico");
    const wedding: Wedding = {
      id: uid("wed"),
      owner_id: userId,
      slug: cleanSlug,
      nome_1: input.nome_1.trim(),
      nome_2: input.nome_2.trim(),
      data: input.data,
      hora: input.hora || "17:00",
      tema: theme.id,
      cores: { ...theme.cores },
      fontes: { ...theme.fontes },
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
      paginas_config: DEFAULT_PAGES_CONFIG.map((p) => ({ ...p })),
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
      transmissao_url: "",
      transmissao_titulo: "",
      transmissao_ativa: false,
      clima_cidade: "",
      clima_ativo: true,
      notificacoes_email: "",
      notificacoes_lidas_em: null,
      orcamento_meta: 0,
      orcamento_reserva_pct: 10,
      criado_em: new Date().toISOString(),
      onboarding: { status: "pendente", passo: 0, pulados: [] }
    };

    state.weddings.push(wedding);
    state.events.push({
      id: uid("evt"),
      casamento_id: wedding.id,
      tipo: "cerimonia",
      nome: "Cerimônia",
      data: wedding.data,
      hora: wedding.hora,
      local: "Local a definir",
      endereco: "",
      mapa_url: "",
      dress_code: wedding.dress_code_titulo
    });
    saveState(state);
    return wedding;
  }

  async updateWedding(weddingId: string, patch: Partial<Wedding>): Promise<Wedding> {
    const state = loadState();
    const idx = state.weddings.findIndex((w) => w.id === weddingId);
    if (idx === -1) throw new Error("Casamento não encontrado.");
    if (patch.slug) {
      const clean = slugify(patch.slug);
      if (!clean) throw new Error("Endereço inválido.");
      if (state.weddings.some((w) => w.slug === clean && w.id !== weddingId)) {
        throw new Error("Este endereço já está sendo usado por outro casal.");
      }
      patch = { ...patch, slug: clean };
    }
    const updated = { ...state.weddings[idx], ...patch };
    state.weddings[idx] = updated;
    saveState(state);
    return updated;
  }

  async getEvents(weddingId: string): Promise<WeddingEvent[]> {
    const state = loadState();
    return state.events.filter((e) => e.casamento_id === weddingId);
  }

  async saveEvent(
    weddingId: string,
    event: Omit<WeddingEvent, "id" | "casamento_id"> & { id?: string }
  ): Promise<WeddingEvent> {
    const state = loadState();
    if (event.id) {
      const idx = state.events.findIndex((e) => e.id === event.id && e.casamento_id === weddingId);
      if (idx !== -1) {
        const updated: WeddingEvent = { ...state.events[idx], ...event, id: event.id, casamento_id: weddingId };
        state.events[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: WeddingEvent = { ...event, id: uid("evt"), casamento_id: weddingId };
    state.events.push(created);
    saveState(state);
    return created;
  }

  async deleteEvent(eventId: string): Promise<void> {
    const state = loadState();
    state.events = state.events.filter((e) => e.id !== eventId);
    saveState(state);
  }

  async getPhotos(weddingId: string): Promise<Photo[]> {
    const state = loadState();
    return state.photos.filter((p) => p.casamento_id === weddingId).sort((a, b) => a.ordem - b.ordem);
  }

  async addPhoto(weddingId: string, photo: { url: string; legenda: string }): Promise<Photo> {
    const { url, legenda } = photo;
    const state = loadState();
    const existing = state.photos.filter((p) => p.casamento_id === weddingId);
    const created: Photo = {
      id: uid("photo"),
      casamento_id: weddingId,
      url,
      legenda: legenda.trim(),
      ordem: existing.length + 1
    };
    state.photos.push(created);
    saveState(state);
    return created;
  }

  async deletePhoto(photoId: string): Promise<void> {
    const state = loadState();
    state.photos = state.photos.filter((p) => p.id !== photoId);
    saveState(state);
  }

  async getPadrinhos(weddingId: string): Promise<Padrinho[]> {
    const state = loadState();
    return state.padrinhos.filter((p) => p.casamento_id === weddingId).sort((a, b) => a.ordem - b.ordem);
  }

  async savePadrinho(
    weddingId: string,
    item: Omit<Padrinho, "id" | "casamento_id"> & { id?: string }
  ): Promise<Padrinho> {
    const state = loadState();
    if (item.id) {
      const idx = state.padrinhos.findIndex((p) => p.id === item.id && p.casamento_id === weddingId);
      if (idx !== -1) {
        const updated: Padrinho = { ...state.padrinhos[idx], ...item, id: item.id, casamento_id: weddingId };
        state.padrinhos[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: Padrinho = { ...item, id: uid("pad"), casamento_id: weddingId };
    state.padrinhos.push(created);
    saveState(state);
    return created;
  }

  async deletePadrinho(id: string): Promise<void> {
    const state = loadState();
    state.padrinhos = state.padrinhos.filter((p) => p.id !== id);
    saveState(state);
  }

  async getExtraPages(weddingId: string, onlyVisible = false): Promise<ExtraPage[]> {
    const state = loadState();
    return state.extraPages
      .filter((p) => p.casamento_id === weddingId && (!onlyVisible || p.visivel))
      .sort((a, b) => a.ordem - b.ordem);
  }

  async saveExtraPage(
    weddingId: string,
    page: Omit<ExtraPage, "id" | "casamento_id"> & { id?: string }
  ): Promise<ExtraPage> {
    const state = loadState();
    const cleanSlug = slugify(page.slug || page.titulo);
    if (!cleanSlug) throw new Error("Informe um título válido para a página.");
    if (state.extraPages.some((p) => p.casamento_id === weddingId && p.slug === cleanSlug && p.id !== page.id)) {
      throw new Error("Já existe uma página extra com este endereço.");
    }
    if (page.id) {
      const idx = state.extraPages.findIndex((p) => p.id === page.id && p.casamento_id === weddingId);
      if (idx !== -1) {
        const updated: ExtraPage = {
          ...state.extraPages[idx],
          ...page,
          slug: cleanSlug,
          id: page.id,
          casamento_id: weddingId
        };
        state.extraPages[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: ExtraPage = { ...page, slug: cleanSlug, id: uid("page"), casamento_id: weddingId };
    state.extraPages.push(created);
    saveState(state);
    return created;
  }

  async deleteExtraPage(id: string): Promise<void> {
    const state = loadState();
    state.extraPages = state.extraPages.filter((p) => p.id !== id);
    saveState(state);
  }

  async getApprovedMessages(weddingId: string): Promise<GuestMessage[]> {
    const state = loadState();
    return state.messages
      .filter((m) => m.casamento_id === weddingId && m.status === "aprovado")
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async getAllMessages(weddingId: string): Promise<GuestMessage[]> {
    const state = loadState();
    return state.messages
      .filter((m) => m.casamento_id === weddingId)
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async submitMessage(
    weddingId: string,
    input: SubmitMessageInput,
    sitePassword?: string
  ): Promise<GuestMessage> {
    const state = loadState();
    const wedding = state.weddings.find((w) => w.id === weddingId);
    if (!wedding) throw new Error("Casamento não encontrado.");
    if (!verifySitePassword(state, wedding, sitePassword)) {
      throw new Error("Senha do site inválida.");
    }
    const created: GuestMessage = {
      id: uid("msg"),
      casamento_id: weddingId,
      nome: input.nome.trim(),
      mensagem: input.mensagem.trim(),
      status: "pendente",
      criado_em: new Date().toISOString()
    };
    state.messages.unshift(created);
    saveState(state);
    return created;
  }

  async moderateMessage(messageId: string, status: MessageStatus, resposta?: string): Promise<GuestMessage> {
    const state = loadState();
    const idx = state.messages.findIndex((m) => m.id === messageId);
    if (idx === -1) throw new Error("Recado não encontrado.");
    const updated: GuestMessage = {
      ...state.messages[idx],
      status,
      resposta: resposta !== undefined ? resposta.trim() : state.messages[idx].resposta
    };
    state.messages[idx] = updated;
    saveState(state);
    return updated;
  }

  async deleteMessage(messageId: string): Promise<void> {
    const state = loadState();
    state.messages = state.messages.filter((m) => m.id !== messageId);
    saveState(state);
  }

  async getGuests(weddingId: string): Promise<Guest[]> {
    const state = loadState();
    return state.guests
      .filter((g) => g.casamento_id === weddingId)
      .sort((a, b) => (a.familia_grupo || "zzz").localeCompare(b.familia_grupo || "zzz") || a.nome.localeCompare(b.nome));
  }

  async saveGuest(
    weddingId: string,
    guest: Omit<Guest, "id" | "casamento_id" | "criado_em" | "status"> & { id?: string; status?: GuestStatus }
  ): Promise<Guest> {
    const state = loadState();
    if (guest.id) {
      const idx = state.guests.findIndex((g) => g.id === guest.id && g.casamento_id === weddingId);
      if (idx !== -1) {
        const updated: Guest = {
          ...state.guests[idx],
          ...guest,
          id: guest.id,
          casamento_id: weddingId,
          status: guest.status ?? state.guests[idx].status
        };
        state.guests[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: Guest = {
      ...guest,
      id: uid("guest"),
      casamento_id: weddingId,
      status: guest.status ?? "pendente",
      criado_em: new Date().toISOString()
    };
    state.guests.push(created);
    saveState(state);
    return created;
  }

  async importGuests(weddingId: string, rows: ParsedGuestRow[]): Promise<Guest[]> {
    const state = loadState();
    const created: Guest[] = rows.map((row) => ({
      id: uid("guest"),
      casamento_id: weddingId,
      nome: row.nome,
      familia_grupo: row.familia_grupo,
      telefone: row.telefone,
      email: row.email,
      max_pessoas: row.max_pessoas,
      codigo: row.codigo,
      status: "pendente",
      confirmacao_id: null,
      criado_em: new Date().toISOString()
    }));
    state.guests.push(...created);
    saveState(state);
    return created;
  }

  async deleteGuest(id: string): Promise<void> {
    const state = loadState();
    state.guests = state.guests.filter((g) => g.id !== id);
    saveState(state);
  }

  async lookupGuestForRsvp(
    weddingId: string,
    query: string,
    sitePassword?: string
  ): Promise<GuestLookupMatch[]> {
    const state = loadState();
    const wedding = state.weddings.find((w) => w.id === weddingId);
    if (!wedding) return [];
    if (!verifySitePassword(state, wedding, sitePassword)) {
      throw new Error("Senha do site inválida.");
    }
    const guests = state.guests.filter((g) => g.casamento_id === weddingId);
    return matchGuestQuery(guests, query);
  }

  async getRsvps(weddingId: string): Promise<RsvpResponse[]> {
    const state = loadState();
    return state.rsvps
      .filter((r) => r.casamento_id === weddingId)
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async submitRsvp(
    weddingId: string,
    input: SubmitRsvpInput,
    sitePassword?: string
  ): Promise<RsvpResponse> {
    const state = loadState();
    const wedding = state.weddings.find((w) => w.id === weddingId);
    if (!wedding) throw new Error("Casamento não encontrado.");
    if (!verifySitePassword(state, wedding, sitePassword)) {
      throw new Error("Senha do site inválida.");
    }

    const adultos = input.vai_comparecer ? Math.max(0, input.adultos) : 0;
    const criancas = input.vai_comparecer ? Math.max(0, input.criancas) : 0;
    let matchedGuest: Guest | undefined;

    if (wedding.rsvp_fechado) {
      if (!input.convidado_id) {
        throw new Error("Este casamento utiliza confirmação fechada. Selecione seu nome na lista de convidados.");
      }
      matchedGuest = state.guests.find((g) => g.id === input.convidado_id && g.casamento_id === weddingId);
      if (!matchedGuest) {
        throw new Error("Convidado não encontrado na lista deste casamento.");
      }
      if (input.vai_comparecer && adultos + criancas > matchedGuest.max_pessoas) {
        throw new Error(`O número de pessoas excede o limite de ${matchedGuest.max_pessoas} para este convite.`);
      }
    } else if (input.convidado_id) {
      matchedGuest = state.guests.find((g) => g.id === input.convidado_id && g.casamento_id === weddingId);
    }

    const created: RsvpResponse = {
      id: uid("rsvp"),
      casamento_id: weddingId,
      nome: input.nome.trim(),
      vai_comparecer: input.vai_comparecer,
      adultos,
      criancas,
      contato: input.contato.trim(),
      observacoes: input.observacoes.trim(),
      convidado_id: matchedGuest?.id ?? null,
      respostas_extras: input.respostas_extras ?? {},
      criado_em: new Date().toISOString()
    };
    state.rsvps.unshift(created);

    if (matchedGuest) {
      matchedGuest.status = input.vai_comparecer ? "confirmado" : "recusado";
      matchedGuest.confirmacao_id = created.id;
    }

    saveState(state);
    return created;
  }

  async deleteRsvp(rsvpId: string): Promise<void> {
    const state = loadState();
    state.rsvps = state.rsvps.filter((r) => r.id !== rsvpId);
    saveState(state);
  }

  async getGifts(weddingId: string): Promise<GiftItem[]> {
    const state = loadState();
    return state.gifts.filter((g) => g.casamento_id === weddingId).sort((a, b) => a.ordem - b.ordem);
  }

  async saveGift(
    weddingId: string,
    gift: Omit<GiftItem, "id" | "casamento_id"> & { id?: string }
  ): Promise<GiftItem> {
    const state = loadState();
    if (gift.id) {
      const idx = state.gifts.findIndex((g) => g.id === gift.id && g.casamento_id === weddingId);
      if (idx !== -1) {
        const updated: GiftItem = { ...state.gifts[idx], ...gift, id: gift.id, casamento_id: weddingId };
        state.gifts[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: GiftItem = { ...gift, id: uid("gift"), casamento_id: weddingId };
    state.gifts.push(created);
    saveState(state);
    return created;
  }

  async deleteGift(giftId: string): Promise<void> {
    const state = loadState();
    state.gifts = state.gifts.filter((g) => g.id !== giftId);
    saveState(state);
  }

  async addPresetGifts(weddingId: string, presetKey: string): Promise<GiftItem[]> {
    const preset = PRESET_GIFT_LISTS.find((p) => p.key === presetKey);
    if (!preset) return [];
    const state = loadState();
    const existing = state.gifts.filter((g) => g.casamento_id === weddingId);
    let order = existing.length + 1;
    const added: GiftItem[] = [];

    for (const item of preset.itens) {
      const already = existing.some((g) => g.nome.toLowerCase() === item.nome.toLowerCase());
      if (already) continue;
      const created: GiftItem = {
        id: uid("gift"),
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
      };
      state.gifts.push(created);
      added.push(created);
    }

    saveState(state);
    return added;
  }

  async getContributions(weddingId: string): Promise<GiftContribution[]> {
    const state = loadState();
    return state.contributions
      .filter((c) => c.casamento_id === weddingId)
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async submitContribution(
    input: SubmitContributionInput,
    sitePassword?: string
  ): Promise<GiftContribution> {
    const state = loadState();
    const wedding = state.weddings.find((w) => w.id === input.casamento_id);
    if (!wedding) throw new Error("Casamento não encontrado.");
    if (!verifySitePassword(state, wedding, sitePassword)) {
      throw new Error("Senha do site inválida.");
    }
    const created: GiftContribution = {
      id: uid("contrib"),
      casamento_id: input.casamento_id,
      presente_id: input.presente_id,
      nome_presente: input.nome_presente,
      nome_convidado: input.nome_convidado.trim(),
      valor: input.valor,
      valor_extra: Math.max(0, Number(input.valor_extra) || 0),
      cotas: input.cotas,
      mensagem: input.mensagem.trim(),
      contato_convidado: (input.contato_convidado ?? "").trim(),
      agradecido_em: null,
      status: "informado",
      criado_em: new Date().toISOString()
    };
    state.contributions.unshift(created);

    if (input.presente_id) {
      const giftIdx = state.gifts.findIndex((g) => g.id === input.presente_id);
      if (giftIdx !== -1) {
        const g = state.gifts[giftIdx];
        state.gifts[giftIdx] = {
          ...g,
          cotas_vendidas: Math.min(g.cotas_total, g.cotas_vendidas + input.cotas)
        };
      }
    }

    saveState(state);
    return created;
  }

  async addManualContribution(input: ManualContributionInput): Promise<GiftContribution> {
    const state = loadState();
    const created: GiftContribution = {
      id: uid("contrib"),
      casamento_id: input.casamento_id,
      presente_id: input.presente_id,
      nome_presente: input.nome_presente.trim() || "Presente em dinheiro",
      nome_convidado: input.nome_convidado.trim(),
      valor: input.valor,
      cotas: Math.max(1, input.cotas),
      mensagem: input.mensagem.trim(),
      contato_convidado: (input.contato_convidado ?? "").trim(),
      agradecido_em: null,
      status: input.status,
      criado_em: new Date().toISOString()
    };
    state.contributions.unshift(created);
    if (input.presente_id) {
      const giftIdx = state.gifts.findIndex((g) => g.id === input.presente_id);
      if (giftIdx !== -1) {
        const g = state.gifts[giftIdx];
        state.gifts[giftIdx] = {
          ...g,
          cotas_vendidas: Math.min(g.cotas_total, g.cotas_vendidas + created.cotas)
        };
      }
    }
    saveState(state);
    return created;
  }

  async updateContributionStatus(contributionId: string, status: ContributionStatus): Promise<GiftContribution> {
    const state = loadState();
    const idx = state.contributions.findIndex((c) => c.id === contributionId);
    if (idx === -1) throw new Error("Contribuição não encontrada.");
    const updated = { ...state.contributions[idx], status };
    state.contributions[idx] = updated;
    saveState(state);
    return updated;
  }

  async markContributionThanked(contributionId: string, thanked: boolean): Promise<GiftContribution> {
    const state = loadState();
    const idx = state.contributions.findIndex((c) => c.id === contributionId);
    if (idx === -1) throw new Error("Contribuição não encontrada.");
    const updated = {
      ...state.contributions[idx],
      agradecido_em: thanked ? new Date().toISOString() : null
    };
    state.contributions[idx] = updated;
    saveState(state);
    return updated;
  }

  async getExternalStores(weddingId: string): Promise<ExternalStore[]> {
    const state = loadState();
    return state.externalStores
      .filter((s) => s.casamento_id === weddingId)
      .sort((a, b) => a.ordem - b.ordem);
  }

  async saveExternalStore(
    weddingId: string,
    store: Omit<ExternalStore, "id" | "casamento_id"> & { id?: string }
  ): Promise<ExternalStore> {
    const state = loadState();
    if (store.id) {
      const idx = state.externalStores.findIndex((s) => s.id === store.id && s.casamento_id === weddingId);
      if (idx !== -1) {
        const updated: ExternalStore = { ...state.externalStores[idx], ...store, id: store.id, casamento_id: weddingId };
        state.externalStores[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: ExternalStore = { ...store, id: uid("store"), casamento_id: weddingId };
    state.externalStores.push(created);
    saveState(state);
    return created;
  }

  async deleteExternalStore(id: string): Promise<void> {
    const state = loadState();
    state.externalStores = state.externalStores.filter((s) => s.id !== id);
    saveState(state);
  }

  // ============================================================================
  // Fase 3: Checklist, Orçamento, Enquetes, Visitas e Equipe (localStorage)
  // ============================================================================

  async getChecklist(weddingId: string): Promise<ChecklistTask[]> {
    const state = loadState();
    return state.checklist
      .filter((t) => t.casamento_id === weddingId)
      .sort((a, b) => b.meses_antes - a.meses_antes || a.ordem - b.ordem);
  }

  async saveChecklistTask(
    weddingId: string,
    task: Omit<ChecklistTask, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<ChecklistTask> {
    const state = loadState();
    if (task.id) {
      const idx = state.checklist.findIndex((t) => t.id === task.id && t.casamento_id === weddingId);
      if (idx !== -1) {
        const updated: ChecklistTask = { ...state.checklist[idx], ...task, id: task.id, casamento_id: weddingId };
        state.checklist[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: ChecklistTask = {
      ...task,
      id: uid("task"),
      casamento_id: weddingId,
      criado_em: new Date().toISOString()
    };
    state.checklist.push(created);
    saveState(state);
    return created;
  }

  async seedDefaultChecklist(weddingId: string, weddingDate: string): Promise<ChecklistTask[]> {
    const state = loadState();
    const existing = state.checklist.filter((t) => t.casamento_id === weddingId);
    const templates = buildDefaultChecklistTasks(weddingDate);
    const added: ChecklistTask[] = [];
    for (const tpl of templates) {
      if (existing.some((e) => e.titulo.toLowerCase() === tpl.titulo.toLowerCase())) continue;
      const created: ChecklistTask = {
        ...tpl,
        id: uid("task"),
        casamento_id: weddingId,
        criado_em: new Date().toISOString()
      };
      state.checklist.push(created);
      added.push(created);
    }
    saveState(state);
    return added;
  }

  async deleteChecklistTask(id: string): Promise<void> {
    const state = loadState();
    state.checklist = state.checklist.filter((t) => t.id !== id);
    saveState(state);
  }

  async getBudgetItems(weddingId: string): Promise<BudgetItem[]> {
    const state = loadState();
    return state.budgetItems
      .filter((i) => i.casamento_id === weddingId)
      .sort((a, b) => a.categoria.localeCompare(b.categoria) || b.criado_em.localeCompare(a.criado_em));
  }

  async saveBudgetItem(
    weddingId: string,
    item: Omit<BudgetItem, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<BudgetItem> {
    const state = loadState();
    if (item.id) {
      const idx = state.budgetItems.findIndex((i) => i.id === item.id && i.casamento_id === weddingId);
      if (idx !== -1) {
        const updated: BudgetItem = { ...state.budgetItems[idx], ...item, id: item.id, casamento_id: weddingId };
        state.budgetItems[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: BudgetItem = {
      ...item,
      id: uid("budget"),
      casamento_id: weddingId,
      criado_em: new Date().toISOString()
    };
    state.budgetItems.push(created);
    saveState(state);
    return created;
  }

  async addBudgetItemsBatch(
    weddingId: string,
    items: Array<Omit<BudgetItem, "id" | "casamento_id" | "criado_em">>
  ): Promise<BudgetItem[]> {
    const state = loadState();
    const added: BudgetItem[] = items.map((item) => ({
      ...item,
      id: uid("budget"),
      casamento_id: weddingId,
      criado_em: new Date().toISOString()
    }));
    state.budgetItems.push(...added);
    saveState(state);
    return added;
  }

  async deleteBudgetItem(id: string): Promise<void> {
    const state = loadState();
    state.budgetItems = state.budgetItems.filter((i) => i.id !== id);
    saveState(state);
  }

  async getPolls(weddingId: string): Promise<Poll[]> {
    const state = loadState();
    return state.polls
      .filter((p) => p.casamento_id === weddingId)
      .sort((a, b) => a.ordem - b.ordem || b.criado_em.localeCompare(a.criado_em));
  }

  async getPollVotes(weddingId: string): Promise<PollVote[]> {
    const state = loadState();
    return state.pollVotes
      .filter((v) => v.casamento_id === weddingId)
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async savePoll(
    weddingId: string,
    poll: Omit<Poll, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<Poll> {
    const state = loadState();
    if (poll.id) {
      const idx = state.polls.findIndex((p) => p.id === poll.id && p.casamento_id === weddingId);
      if (idx !== -1) {
        const updated: Poll = { ...state.polls[idx], ...poll, id: poll.id, casamento_id: weddingId };
        state.polls[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: Poll = {
      ...poll,
      id: uid("poll"),
      casamento_id: weddingId,
      criado_em: new Date().toISOString()
    };
    state.polls.push(created);
    saveState(state);
    return created;
  }

  async deletePoll(id: string): Promise<void> {
    const state = loadState();
    state.polls = state.polls.filter((p) => p.id !== id);
    state.pollVotes = state.pollVotes.filter((v) => v.enquete_id !== id);
    saveState(state);
  }

  async votePoll(
    weddingId: string,
    pollId: string,
    optionId: string,
    guestName: string,
    sitePassword?: string
  ): Promise<PollVote> {
    const state = loadState();
    const wedding = state.weddings.find((w) => w.id === weddingId);
    if (!wedding) throw new Error("Casamento não encontrado.");
    if (!verifySitePassword(state, wedding, sitePassword)) {
      throw new Error("Senha do site inválida.");
    }
    const poll = state.polls.find((p) => p.id === pollId && p.casamento_id === weddingId);
    if (!poll) throw new Error("Enquete não encontrada.");
    if (!poll.ativa) throw new Error("Esta enquete já foi encerrada.");
    if (!poll.opcoes.some((o) => o.id === optionId)) {
      throw new Error("Opção inválida para esta enquete.");
    }
    const vote: PollVote = {
      id: uid("vote"),
      enquete_id: pollId,
      casamento_id: weddingId,
      opcao_id: optionId,
      nome_convidado: guestName.trim().slice(0, 120),
      criado_em: new Date().toISOString()
    };
    state.pollVotes.unshift(vote);
    saveState(state);
    return vote;
  }

  async recordVisit(weddingId: string, page = "inicio"): Promise<number> {
    const state = loadState();
    const wedding = state.weddings.find((w) => w.id === weddingId);
    if (!wedding || !wedding.publicado) return 0;
    const today = new Date().toISOString().slice(0, 10);
    const cleanPage = page.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40) || "inicio";
    const found = state.visits.find(
      (v) => v.casamento_id === weddingId && v.pagina === cleanPage && v.data === today
    );
    if (found) {
      found.visitas += 1;
    } else {
      state.visits.push({
        id: uid("vis"),
        casamento_id: weddingId,
        pagina: cleanPage,
        data: today,
        visitas: 1
      });
    }
    saveState(state);
    return state.visits
      .filter((v) => v.casamento_id === weddingId)
      .reduce((acc, v) => acc + v.visitas, 0);
  }

  async getVisits(weddingId: string): Promise<SiteVisit[]> {
    const state = loadState();
    return state.visits
      .filter((v) => v.casamento_id === weddingId)
      .sort((a, b) => b.data.localeCompare(a.data));
  }

  async getMembers(weddingId: string): Promise<WeddingMember[]> {
    const state = loadState();
    const members = state.members.filter((m) => m.casamento_id === weddingId);
    const wedding = state.weddings.find((w) => w.id === weddingId);
    if (wedding && !members.some((m) => m.perfil_id === wedding.owner_id)) {
      const owner = state.users.find((u) => u.id === wedding.owner_id);
      members.unshift({
        casamento_id: weddingId,
        perfil_id: wedding.owner_id,
        papel: "casal",
        email: owner?.email ?? "",
        nome: owner?.nome ?? `${wedding.nome_1} & ${wedding.nome_2}`,
        criado_em: wedding.criado_em
      });
    }
    return members;
  }

  async getMemberInvites(weddingId: string): Promise<MemberInvite[]> {
    const state = loadState();
    return state.memberInvites
      .filter((i) => i.casamento_id === weddingId)
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async getMyPendingInvites(): Promise<MemberInvite[]> {
    const state = loadState();
    const me = state.users.find((u) => u.id === state.sessionUserId);
    if (!me) return [];
    const email = me.email.trim().toLowerCase();
    return state.memberInvites.filter(
      (i) => i.status === "pendente" && i.email.trim().toLowerCase() === email
    );
  }

  async inviteMember(
    weddingId: string,
    input: { email: string; nome: string; papel: Exclude<MemberRole, "casal"> }
  ): Promise<MemberInvite> {
    const state = loadState();
    const email = input.email.trim().toLowerCase();
    if (!email || !email.includes("@")) throw new Error("Informe um e-mail válido.");
    const existingIdx = state.memberInvites.findIndex(
      (i) => i.casamento_id === weddingId && i.email.toLowerCase() === email
    );
    const invite: MemberInvite = {
      id: existingIdx !== -1 ? state.memberInvites[existingIdx].id : uid("inv"),
      casamento_id: weddingId,
      email,
      nome: input.nome.trim(),
      papel: input.papel,
      convidado_por: state.sessionUserId ?? "demo-user",
      status: "pendente",
      criado_em: new Date().toISOString()
    };
    if (existingIdx !== -1) {
      state.memberInvites[existingIdx] = invite;
    } else {
      state.memberInvites.unshift(invite);
    }
    saveState(state);
    return invite;
  }

  async revokeMemberInvite(inviteId: string): Promise<void> {
    const state = loadState();
    state.memberInvites = state.memberInvites.filter((i) => i.id !== inviteId);
    saveState(state);
  }

  async acceptMemberInvite(inviteId: string): Promise<string> {
    const state = loadState();
    const me = state.users.find((u) => u.id === state.sessionUserId);
    if (!me) throw new Error("Faça login para aceitar o convite.");
    const invite = state.memberInvites.find(
      (i) =>
        i.id === inviteId &&
        i.status === "pendente" &&
        i.email.toLowerCase() === me.email.toLowerCase()
    );
    if (!invite) throw new Error("Convite não encontrado ou não pertence ao seu e-mail.");
    invite.status = "aceito";
    const existingIdx = state.members.findIndex(
      (m) => m.casamento_id === invite.casamento_id && m.perfil_id === me.id
    );
    const member: WeddingMember = {
      casamento_id: invite.casamento_id,
      perfil_id: me.id,
      papel: invite.papel,
      email: me.email,
      nome: me.nome || invite.nome,
      criado_em: new Date().toISOString()
    };
    if (existingIdx !== -1) {
      state.members[existingIdx] = member;
    } else {
      state.members.push(member);
    }
    saveState(state);
    return invite.casamento_id;
  }

  async updateMemberRole(weddingId: string, userId: string, papel: MemberRole): Promise<void> {
    const state = loadState();
    const found = state.members.find((m) => m.casamento_id === weddingId && m.perfil_id === userId);
    if (found) {
      found.papel = papel;
      saveState(state);
    }
  }

  async removeMember(weddingId: string, userId: string): Promise<void> {
    const state = loadState();
    state.members = state.members.filter(
      (m) => !(m.casamento_id === weddingId && m.perfil_id === userId)
    );
    saveState(state);
  }

  async getTimelineItems(weddingId: string): Promise<TimelineItem[]> {
    const state = loadState();
    return state.timelineItems
      .filter((t) => t.casamento_id === weddingId)
      .sort((a, b) => a.ordem - b.ordem || a.hora.localeCompare(b.hora));
  }

  async saveTimelineItem(
    weddingId: string,
    item: Omit<TimelineItem, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<TimelineItem> {
    const state = loadState();
    if (item.id) {
      const idx = state.timelineItems.findIndex((t) => t.id === item.id && t.casamento_id === weddingId);
      if (idx !== -1) {
        const updated: TimelineItem = { ...state.timelineItems[idx], ...item, id: item.id, casamento_id: weddingId };
        state.timelineItems[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: TimelineItem = {
      ...item,
      id: uid("tl"),
      casamento_id: weddingId,
      criado_em: new Date().toISOString(),
    };
    state.timelineItems.push(created);
    saveState(state);
    return created;
  }

  async deleteTimelineItem(id: string): Promise<void> {
    const state = loadState();
    state.timelineItems = state.timelineItems.filter((t) => t.id !== id);
    saveState(state);
  }

  async applyPresetTimeline(weddingId: string): Promise<TimelineItem[]> {
    const state = loadState();
    const existing = state.timelineItems.filter((t) => t.casamento_id === weddingId);
    const baseOrder = existing.length;
    const now = new Date().toISOString();
    const created: TimelineItem[] = PRESET_TIMELINE_ITEMS.map((item, idx) => ({
      ...item,
      id: uid("tl"),
      casamento_id: weddingId,
      ordem: baseOrder + idx + 1,
      criado_em: now,
    }));
    state.timelineItems.push(...created);
    saveState(state);
    return this.getTimelineItems(weddingId);
  }

  async getGuestPhotos(weddingId: string, includeAll = false): Promise<GuestPhoto[]> {
    const state = loadState();
    return state.guestPhotos
      .filter((p) => p.casamento_id === weddingId && (includeAll || p.status === "aprovado"))
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async submitGuestPhoto(
    weddingId: string,
    input: { nome_convidado: string; legenda?: string; file?: Blob; dataUrl?: string; sizeBytes?: number },
    sitePassword?: string
  ): Promise<GuestPhoto> {
    const state = loadState();
    const wedding = state.weddings.find((w) => w.id === weddingId);
    if (!wedding) throw new Error("Casamento não encontrado.");
    if (wedding.album_colaborativo_ativo === false) {
      throw new Error("O álbum colaborativo está desativado para este casamento.");
    }
    if (!verifySitePassword(state, wedding, sitePassword)) {
      throw new Error("Senha do site inválida.");
    }
    if (!input.nome_convidado.trim()) throw new Error("Informe seu nome.");
    const url = input.dataUrl?.trim() || "";
    if (!url) throw new Error("Selecione uma imagem válida.");
    const total = state.guestPhotos.filter((p) => p.casamento_id === weddingId).length;
    if (total >= 150) throw new Error("Limite de fotos do álbum colaborativo atingido.");
    const photo: GuestPhoto = {
      id: uid("gphoto"),
      casamento_id: weddingId,
      nome_convidado: input.nome_convidado.trim().slice(0, 120),
      legenda: (input.legenda ?? "").trim().slice(0, 280),
      url,
      storage_path: "",
      tamanho_bytes: Math.max(0, Number(input.sizeBytes) || url.length),
      status: "pendente",
      criado_em: new Date().toISOString(),
    };
    state.guestPhotos.unshift(photo);
    saveState(state);
    return photo;
  }

  async updateGuestPhotoStatus(id: string, status: GuestPhotoStatus): Promise<GuestPhoto> {
    const state = loadState();
    const idx = state.guestPhotos.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error("Foto não encontrada.");
    state.guestPhotos[idx] = { ...state.guestPhotos[idx], status };
    saveState(state);
    return state.guestPhotos[idx];
  }

  async deleteGuestPhoto(photo: GuestPhoto): Promise<void> {
    const state = loadState();
    state.guestPhotos = state.guestPhotos.filter((p) => p.id !== photo.id);
    saveState(state);
  }

  async getGravataContributions(weddingId: string): Promise<GravataContribution[]> {
    const state = loadState();
    return state.gravataContributions
      .filter((g) => g.casamento_id === weddingId)
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async submitGravataContribution(
    weddingId: string,
    input: { nome_convidado: string; valor: number; mensagem?: string; contato_convidado?: string },
    sitePassword?: string
  ): Promise<GravataContribution> {
    const state = loadState();
    const wedding = state.weddings.find((w) => w.id === weddingId);
    if (!wedding) throw new Error("Casamento não encontrado.");
    if (wedding.gravata_ativa === false) {
      throw new Error("A gravata digital está desativada para este casamento.");
    }
    if (!verifySitePassword(state, wedding, sitePassword)) {
      throw new Error("Senha do site inválida.");
    }
    if (!input.nome_convidado.trim()) throw new Error("Informe seu nome.");
    const val = Number(input.valor);
    if (!Number.isFinite(val) || val <= 0 || val > 50000) {
      throw new Error("Informe um valor válido para a gravata.");
    }
    const row: GravataContribution = {
      id: uid("grav"),
      casamento_id: weddingId,
      nome_convidado: input.nome_convidado.trim().slice(0, 120),
      valor: val,
      mensagem: (input.mensagem ?? "").trim().slice(0, 280),
      contato_convidado: (input.contato_convidado ?? "").trim().slice(0, 120),
      status: "informado",
      criado_em: new Date().toISOString(),
    };
    state.gravataContributions.unshift(row);
    saveState(state);
    return row;
  }

  async updateGravataStatus(id: string, status: ContributionStatus): Promise<GravataContribution> {
    const state = loadState();
    const idx = state.gravataContributions.findIndex((g) => g.id === id);
    if (idx === -1) throw new Error("Contribuição não encontrada.");
    state.gravataContributions[idx] = { ...state.gravataContributions[idx], status };
    saveState(state);
    return state.gravataContributions[idx];
  }

  async deleteGravataContribution(id: string): Promise<void> {
    const state = loadState();
    state.gravataContributions = state.gravataContributions.filter((g) => g.id !== id);
    saveState(state);
  }

  async getVendors(): Promise<Vendor[]> {
    const state = loadState();
    return [...state.vendors].sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async getVendorReviews(vendorId?: string): Promise<VendorReview[]> {
    const state = loadState();
    return state.vendorReviews
      .filter((r) => !vendorId || r.fornecedor_id === vendorId)
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async addVendor(input: Omit<Vendor, "id" | "eh_exemplo" | "criado_por" | "criado_em">): Promise<Vendor> {
    const state = loadState();
    if (!state.sessionUserId) throw new Error("Faça login para cadastrar um fornecedor.");
    const created: Vendor = {
      ...input,
      id: uid("vend"),
      eh_exemplo: false,
      criado_por: state.sessionUserId,
      criado_em: new Date().toISOString(),
    };
    state.vendors.unshift(created);
    saveState(state);
    return created;
  }

  async addVendorReview(
    vendorId: string,
    input: { autor_nome: string; nota: number; comentario: string }
  ): Promise<VendorReview> {
    const state = loadState();
    if (!state.sessionUserId) throw new Error("Faça login para avaliar um fornecedor.");
    const nota = Math.min(5, Math.max(1, Math.round(Number(input.nota) || 5)));
    const created: VendorReview = {
      id: uid("vrev"),
      fornecedor_id: vendorId,
      autor_nome: input.autor_nome.trim().slice(0, 120) || "Casal",
      nota,
      comentario: input.comentario.trim().slice(0, 500),
      criado_por: state.sessionUserId,
      criado_em: new Date().toISOString(),
    };
    state.vendorReviews.unshift(created);
    saveState(state);
    return created;
  }

  async buildFullWeddingExport(weddingId: string): Promise<WeddingFullExport> {
    const state = loadState();
    const casamento = state.weddings.find((w) => w.id === weddingId);
    if (!casamento) throw new Error("Casamento não encontrado.");
    return {
      versao: "1.0",
      exportado_em: new Date().toISOString(),
      casamento,
      eventos: state.events.filter((e) => e.casamento_id === weddingId),
      linha_tempo: state.timelineItems.filter((t) => t.casamento_id === weddingId),
      fotos: state.photos.filter((p) => p.casamento_id === weddingId),
      fotos_convidados: state.guestPhotos.filter((p) => p.casamento_id === weddingId),
      padrinhos: state.padrinhos.filter((p) => p.casamento_id === weddingId),
      paginas_extras: state.extraPages.filter((p) => p.casamento_id === weddingId),
      convidados: state.guests.filter((g) => g.casamento_id === weddingId),
      confirmacoes: state.rsvps.filter((r) => r.casamento_id === weddingId),
      presentes: state.gifts.filter((g) => g.casamento_id === weddingId),
      contribuicoes: state.contributions.filter((c) => c.casamento_id === weddingId),
      gravata_contribuicoes: state.gravataContributions.filter((g) => g.casamento_id === weddingId),
      lojas_externas: state.externalStores.filter((l) => l.casamento_id === weddingId),
      recados: state.messages.filter((m) => m.casamento_id === weddingId),
      checklist: state.checklist.filter((c) => c.casamento_id === weddingId),
      orcamento: state.budgetItems.filter((b) => b.casamento_id === weddingId),
      enquetes: state.polls.filter((p) => p.casamento_id === weddingId),
      enquete_votos: state.pollVotes.filter((v) => v.casamento_id === weddingId),
    };
  }

  // Fase 5 — implementados por installLocalFase5 (modo demonstração)
  declare requestPasswordReset: DataService["requestPasswordReset"];
  declare hasRecoverySession: DataService["hasRecoverySession"];
  declare updatePassword: DataService["updatePassword"];
  declare onPasswordRecovery: DataService["onPasswordRecovery"];
  declare deleteMyAccount: DataService["deleteMyAccount"];
  declare submitReport: DataService["submitReport"];
  declare isPlatformAdmin: DataService["isPlatformAdmin"];
  declare getModerationPanel: DataService["getModerationPanel"];
  declare moderatePlatformContent: DataService["moderatePlatformContent"];
  declare resolveReport: DataService["resolveReport"];
  declare getPlatformUsage: DataService["getPlatformUsage"];
  declare checkBackendHealth: DataService["checkBackendHealth"];
  declare getWeddingUsage: DataService["getWeddingUsage"];
  declare adminUsageByWedding: DataService["adminUsageByWedding"];
  declare migrateLegacyImages: DataService["migrateLegacyImages"];
  declare getLiveWallUpdates: DataService["getLiveWallUpdates"];
  // Fase 6 — implementados por installLocalFase6
  declare logClientError: DataService["logClientError"];
  declare adminListClientErrors: DataService["adminListClientErrors"];
  declare adminUpdateClientError: DataService["adminUpdateClientError"];
  declare submitBetaFeedback: DataService["submitBetaFeedback"];
  declare adminListBetaFeedback: DataService["adminListBetaFeedback"];
  declare adminUpdateBetaFeedback: DataService["adminUpdateBetaFeedback"];
}

// ---------------------------------------------------------------------------
// Fase 5 (modo demonstração): recuperação de senha, exclusão, denúncias e moderação
// ---------------------------------------------------------------------------
import type { ModerationContentType as LModType, ModerationPanelData as LPanel, PlatformUsage as LUsage, Report as LReport, ModerationLogEntry as LLog } from "../types/wedding";
import type { ReportInput as LReportInput } from "../utils/fase5";
import { isDeleteConfirmationValid as lConfirm, isHoneypotFilled as lHoney, validateReport as lValidate } from "../utils/fase5";

interface LocalModerationState {
  reports: LReport[];
  log: LLog[];
  hiddenWeddings: string[];
  hiddenMessages: string[];
  hiddenGuestPhotos: string[];
  hiddenVendors: string[];
  hiddenReviews: string[];
}

const MOD_KEY = "nosso_sim_demo_moderacao_v1";

function loadMod(): LocalModerationState {
  const empty: LocalModerationState = { reports: [], log: [], hiddenWeddings: [], hiddenMessages: [], hiddenGuestPhotos: [], hiddenVendors: [], hiddenReviews: [] };
  try {
    const raw = window.localStorage.getItem(MOD_KEY);
    return raw ? { ...empty, ...(JSON.parse(raw) as Partial<LocalModerationState>) } : empty;
  } catch {
    return empty;
  }
}

function saveMod(m: LocalModerationState) {
  try {
    window.localStorage.setItem(MOD_KEY, JSON.stringify(m));
  } catch {
    // ignore
  }
}

function toggle(list: string[], id: string, on: boolean): string[] {
  const set = new Set(list);
  if (on) set.add(id);
  else set.delete(id);
  return [...set];
}


// ---------------------------------------------------------------------------
// Otimização de armazenamento e consultas (modo demonstração)
// ---------------------------------------------------------------------------
LocalDataService.prototype.getWeddingUsage = async function (weddingId: string): Promise<WeddingUsage> {
  return computeLocalWeddingUsage(loadState(), weddingId);
};

LocalDataService.prototype.adminUsageByWedding = async function (): Promise<WeddingUsageAdminRow[]> {
  const state = loadState();
  return state.weddings
    .map((w) => {
      const u = computeLocalWeddingUsage(state, w.id);
      return {
        casamento_id: w.id,
        slug: w.slug,
        nome: w.nome_1 + " & " + w.nome_2,
        isento: u.isento,
        arquivos_bytes: u.arquivos_bytes,
        arquivos_limite_bytes: u.arquivos_limite_bytes,
        dados_bytes: u.dados_bytes,
        dados_limite_bytes: u.dados_limite_bytes
      };
    })
    .sort((a, b) => b.arquivos_bytes + b.dados_bytes - (a.arquivos_bytes + a.dados_bytes));
};

LocalDataService.prototype.migrateLegacyImages = async function (): Promise<number> {
  // No modo demonstração as imagens ficam no próprio navegador (localStorage); nada a migrar.
  return 0;
};

LocalDataService.prototype.getLiveWallUpdates = async function (
  slug: string,
  password?: string
): Promise<LiveWallUpdates | null> {
  const bundle = await this.unlockWedding(slug, password ?? "");
  if (!bundle) return null;
  const fotos = bundle.fotos ?? [];
  const fotosConvidados = bundle.fotos_convidados ?? [];
  const recados = bundle.recados ?? [];
  const gravata = (bundle.gravata_contribuicoes ?? []).slice(0, 8);
  return {
    servidor_em: new Date().toISOString(),
    completo: true,
    fotos: fotos.map((f) => ({ id: f.id, url: f.url, legenda: f.legenda, ordem: f.ordem })),
    fotos_ids: fotos.map((f) => f.id),
    fotos_convidados: fotosConvidados.map((f) => ({ id: f.id, url: f.url, legenda: f.legenda, nome_convidado: f.nome_convidado })),
    fotos_convidados_ids: fotosConvidados.map((f) => f.id),
    recados: recados.map((r) => ({ id: r.id, nome: r.nome, mensagem: r.mensagem })),
    recados_ids: recados.map((r) => r.id),
    gravata_contribuicoes: gravata.map((g) => ({ id: g.id, nome_convidado: g.nome_convidado, valor: g.valor, mensagem: g.mensagem })),
    gravata_ids: gravata.map((g) => g.id)
  };
};

export function installLocalFase5(cls: typeof LocalDataService) {
  const proto = cls.prototype as unknown as Record<string, unknown>;

  proto.requestPasswordReset = async function () {
    // modo demonstração: nenhum e-mail é enviado
  };
  proto.hasRecoverySession = async function () {
    return false;
  };
  proto.updatePassword = async function () {
    throw new Error("A recuperação de senha por link só funciona com o Supabase conectado.");
  };
  proto.onPasswordRecovery = function () {
    return () => undefined;
  };

  proto.deleteMyAccount = async function (confirmation: string) {
    if (!lConfirm(confirmation)) throw new Error("Digite EXCLUIR para confirmar a exclusão da conta.");
    const state = loadState();
    const uid = state.sessionUserId;
    if (!uid) throw new Error("Faça login para excluir a conta.");
    const owned = new Set(state.weddings.filter((w) => w.owner_id === uid).map((w) => w.id));
    const keep = <T extends { casamento_id: string }>(arr: T[]) => arr.filter((x) => !owned.has(x.casamento_id));
    state.weddings = state.weddings.filter((w) => !owned.has(w.id));
    state.events = keep(state.events);
    state.photos = keep(state.photos);
    state.padrinhos = keep(state.padrinhos);
    state.extraPages = keep(state.extraPages);
    state.guests = keep(state.guests);
    state.externalStores = keep(state.externalStores);
    state.messages = keep(state.messages);
    state.rsvps = keep(state.rsvps);
    state.gifts = keep(state.gifts);
    state.contributions = keep(state.contributions);
    state.checklist = keep(state.checklist);
    state.budgetItems = keep(state.budgetItems);
    state.polls = keep(state.polls);
    state.pollVotes = keep(state.pollVotes);
    state.visits = keep(state.visits);
    state.members = state.members.filter((m) => !owned.has(m.casamento_id) && m.perfil_id !== uid);
    state.memberInvites = keep(state.memberInvites);
    state.timelineItems = keep(state.timelineItems);
    state.guestPhotos = keep(state.guestPhotos);
    state.gravataContributions = keep(state.gravataContributions);
    state.vendorReviews = state.vendorReviews.filter((r) => r.criado_por !== uid);
    state.vendors = state.vendors.filter((v) => v.eh_exemplo || v.criado_por !== uid);
    state.users = state.users.filter((u) => u.id !== uid);
    state.sessionUserId = null;
    saveState(state);
  };

  proto.submitReport = async function (input: LReportInput) {
    if (lHoney(input.website)) return;
    const problem = lValidate(input);
    if (problem) throw new Error(problem);
    const state = loadState();
    let casamentoId = input.casamento_id ?? null;
    if (input.tipo === "casamento") casamentoId = input.alvo_id;
    if (input.tipo === "recado") casamentoId = state.messages.find((m) => m.id === input.alvo_id)?.casamento_id ?? casamentoId;
    if (input.tipo === "foto_convidado") casamentoId = state.guestPhotos.find((m) => m.id === input.alvo_id)?.casamento_id ?? casamentoId;
    const mod = loadMod();
    mod.reports.unshift({
      id: uid("denuncia"),
      tipo: input.tipo,
      alvo_id: input.alvo_id,
      casamento_id: casamentoId,
      motivo: input.motivo,
      detalhes: (input.detalhes ?? "").trim(),
      contato_denunciante: (input.contato ?? "").trim(),
      status: "pendente",
      resolucao: "",
      criado_em: new Date().toISOString()
    });
    saveMod(mod);
  };

  // No modo demonstração, o usuário demo faz o papel de administrador da plataforma.
  proto.isPlatformAdmin = async function () {
    const state = loadState();
    return Boolean(state.sessionUserId);
  };

  proto.getModerationPanel = async function (): Promise<LPanel> {
    if (!(await (this as unknown as LocalDataService).isPlatformAdmin())) throw new Error("Acesso restrito à moderação da plataforma.");
    const state = loadState();
    const mod = loadMod();
    const reported = (tipo: string) => new Set(mod.reports.filter((r) => r.tipo === tipo).map((r) => r.alvo_id));
    const reportedWeddings = new Set(mod.reports.map((r) => r.casamento_id).filter(Boolean) as string[]);
    const slugOf = (id: string) => state.weddings.find((w) => w.id === id)?.slug ?? "";
    const rr = reported("recado");
    const rf = reported("foto_convidado");
    const rv = reported("fornecedor");
    const ra = reported("avaliacao");
    return {
      denuncias: mod.reports,
      casamentos: state.weddings
        .filter((w) => mod.hiddenWeddings.includes(w.id) || reportedWeddings.has(w.id) || reported("casamento").has(w.id))
        .map((w) => ({ id: w.id, slug: w.slug, nome_1: w.nome_1, nome_2: w.nome_2, publicado: w.publicado, oculto_moderacao: mod.hiddenWeddings.includes(w.id), criado_em: "" })),
      recados: state.messages
        .filter((m) => mod.hiddenMessages.includes(m.id) || rr.has(m.id))
        .map((m) => ({ id: m.id, casamento_id: m.casamento_id, slug: slugOf(m.casamento_id), nome: m.nome, mensagem: m.mensagem, status: m.status, oculto_plataforma: mod.hiddenMessages.includes(m.id), criado_em: m.criado_em })),
      fotos_convidados: state.guestPhotos
        .filter((f) => mod.hiddenGuestPhotos.includes(f.id) || rf.has(f.id))
        .map((f) => ({ id: f.id, casamento_id: f.casamento_id, slug: slugOf(f.casamento_id), nome_convidado: f.nome_convidado, url: f.url, status: f.status, oculto_plataforma: mod.hiddenGuestPhotos.includes(f.id), criado_em: f.criado_em })),
      fornecedores: state.vendors
        .filter((v) => mod.hiddenVendors.includes(v.id) || rv.has(v.id) || !v.eh_exemplo)
        .map((v) => ({ id: v.id, nome: v.nome, categoria: v.categoria, cidade: v.cidade, descricao: v.descricao, eh_exemplo: v.eh_exemplo, oculto_moderacao: mod.hiddenVendors.includes(v.id), criado_em: v.criado_em })),
      avaliacoes: state.vendorReviews
        .filter((a) => mod.hiddenReviews.includes(a.id) || ra.has(a.id) || Boolean(a.criado_por))
        .map((a) => ({ id: a.id, fornecedor_id: a.fornecedor_id, fornecedor_nome: state.vendors.find((v) => v.id === a.fornecedor_id)?.nome ?? "", autor_nome: a.autor_nome, nota: a.nota, comentario: a.comentario, oculto_moderacao: mod.hiddenReviews.includes(a.id), criado_em: a.criado_em })),
      log: mod.log
    };
  };

  proto.moderatePlatformContent = async function (tipo: LModType, alvoId: string, ocultar: boolean, denunciaId?: string, nota?: string) {
    if (!(await (this as unknown as LocalDataService).isPlatformAdmin())) throw new Error("Acesso restrito à moderação da plataforma.");
    const state = loadState();
    const mod = loadMod();
    if (tipo === "casamento") {
      mod.hiddenWeddings = toggle(mod.hiddenWeddings, alvoId, ocultar);
      state.weddings = state.weddings.map((w) => (w.id === alvoId && ocultar ? { ...w, publicado: false } : w));
    } else if (tipo === "recado") {
      mod.hiddenMessages = toggle(mod.hiddenMessages, alvoId, ocultar);
      state.messages = state.messages.map((m) => (m.id === alvoId && ocultar ? { ...m, status: "oculto" } : m));
    } else if (tipo === "foto_convidado") {
      mod.hiddenGuestPhotos = toggle(mod.hiddenGuestPhotos, alvoId, ocultar);
      state.guestPhotos = state.guestPhotos.map((f) => (f.id === alvoId && ocultar ? { ...f, status: "rejeitado" } : f));
    } else if (tipo === "fornecedor") {
      mod.hiddenVendors = toggle(mod.hiddenVendors, alvoId, ocultar);
    } else if (tipo === "avaliacao") {
      mod.hiddenReviews = toggle(mod.hiddenReviews, alvoId, ocultar);
    }
    if (denunciaId) {
      mod.reports = mod.reports.map((r) => (r.id === denunciaId ? { ...r, status: "resolvida", resolucao: nota ?? "" } : r));
    }
    mod.log.unshift({ id: uid("log"), admin_id: state.sessionUserId, acao: ocultar ? "ocultar" : "restaurar", tipo, alvo_id: alvoId, detalhes: nota ?? "", criado_em: new Date().toISOString() });
    saveState(state);
    saveMod(mod);
  };

  proto.resolveReport = async function (denunciaId: string, status: "resolvida" | "descartada" | "pendente", nota?: string) {
    if (!(await (this as unknown as LocalDataService).isPlatformAdmin())) throw new Error("Acesso restrito à moderação da plataforma.");
    const mod = loadMod();
    mod.reports = mod.reports.map((r) => (r.id === denunciaId ? { ...r, status, resolucao: nota ?? "" } : r));
    mod.log.unshift({ id: uid("log"), admin_id: null, acao: "denuncia_" + status, tipo: "denuncia", alvo_id: denunciaId, detalhes: nota ?? "", criado_em: new Date().toISOString() });
    saveMod(mod);
  };

  proto.getPlatformUsage = async function (): Promise<LUsage> {
    const state = loadState();
    let bytes = 0;
    try {
      bytes = (window.localStorage.getItem(STORAGE_KEY) ?? "").length * 2;
    } catch {
      bytes = 0;
    }
    return {
      banco_bytes: bytes,
      banco_limite_bytes: 500 * 1024 * 1024,
      storage_bytes: 0,
      storage_limite_bytes: 1024 * 1024 * 1024,
      storage_arquivos: state.photos.length + state.guestPhotos.length,
      usuarios: state.users.length,
      casamentos: state.weddings.length,
      casamentos_publicados: state.weddings.filter((w) => w.publicado).length,
      denuncias_pendentes: loadMod().reports.filter((r) => r.status === "pendente").length,
      fotos_convidados: state.guestPhotos.length,
      medido_em: new Date().toISOString()
    };
  };

  proto.checkBackendHealth = async function () {
    return true;
  };

  // Oculta no modo demonstração o conteúdo moderado pela plataforma nas leituras públicas.
  const wrapFilter = (name: string, hiddenKey: keyof LocalModerationState, idOf: (x: { id: string }) => string = (x) => x.id) => {
    const original = proto[name] as ((...args: unknown[]) => Promise<Array<{ id: string }>>) | undefined;
    if (!original) return;
    proto[name] = async function (...args: unknown[]) {
      const rows = await original.apply(this, args);
      if (name === "getGuestPhotos" && args[1] === true) return rows;
      const hidden = new Set(loadMod()[hiddenKey] as string[]);
      return rows.filter((r) => !hidden.has(idOf(r)));
    };
  };
  wrapFilter("getApprovedMessages", "hiddenMessages");
  wrapFilter("getGuestPhotos", "hiddenGuestPhotos");
  wrapFilter("getVendors", "hiddenVendors");
  wrapFilter("getVendorReviews", "hiddenReviews");

  const originalSlug = proto.getWeddingBySlug as (slug: string) => Promise<{ id: string } | null>;
  proto.getWeddingBySlug = async function (slug: string) {
    const w = await originalSlug.call(this, slug);
    if (w && loadMod().hiddenWeddings.includes(w.id)) return null;
    return w;
  };
}

installLocalFase5(LocalDataService);

// ---------------------------------------------------------------------------
// Fase 6 (modo demonstração): registro de erros e feedback do beta
// ---------------------------------------------------------------------------
import type {
  BetaFeedback as L6Feedback,
  BetaFeedbackInput as L6FeedbackInput,
  BetaFeedbackStatus as L6FeedbackStatus,
  ClientErrorInput as L6ErrorInput,
  ClientErrorLog as L6ErrorLog
} from "../types/wedding";

const F6_ERRORS_KEY = "nosso_sim_demo_erros_v1";
const F6_FEEDBACK_KEY = "nosso_sim_demo_feedback_v1";

function loadF6<T>(key: string): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function saveF6<T>(key: string, list: T[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function installLocalFase6(cls: typeof LocalDataService) {
  const proto = cls.prototype as unknown as Record<string, unknown>;
  const isAdmin = async (self: unknown) => (self as LocalDataService).isPlatformAdmin();

  proto.logClientError = async function (input: L6ErrorInput) {
    const list = loadF6<L6ErrorLog>(F6_ERRORS_KEY);
    const now = new Date().toISOString();
    const existing = list.find((e) => !e.resolvido && e.mensagem === input.mensagem && e.rota === (input.rota ?? ""));
    if (existing) {
      existing.ocorrencias += 1;
      existing.ultima_em = now;
    } else {
      list.unshift({
        id: uid("err"),
        tipo: input.tipo,
        mensagem: input.mensagem.slice(0, 300),
        pilha: (input.pilha ?? "").slice(0, 2000),
        rota: input.rota ?? "",
        origem: input.origem ?? "",
        versao: input.versao ?? "",
        navegador: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 160) : "",
        ocorrencias: 1,
        resolvido: false,
        criado_em: now,
        ultima_em: now
      });
    }
    saveF6(F6_ERRORS_KEY, list.slice(0, 200));
  };

  proto.adminListClientErrors = async function () {
    if (!(await isAdmin(this))) throw new Error("Acesso restrito à administração da plataforma.");
    return loadF6<L6ErrorLog>(F6_ERRORS_KEY);
  };

  proto.adminUpdateClientError = async function (id: string, resolvido: boolean, excluir = false) {
    if (!(await isAdmin(this))) throw new Error("Acesso restrito à administração da plataforma.");
    let list = loadF6<L6ErrorLog>(F6_ERRORS_KEY);
    list = excluir ? list.filter((e) => e.id !== id) : list.map((e) => (e.id === id ? { ...e, resolvido } : e));
    saveF6(F6_ERRORS_KEY, list);
  };

  proto.submitBetaFeedback = async function (input: L6FeedbackInput) {
    const msg = input.mensagem.trim();
    if (msg.length < 3) throw new Error("Escreva pelo menos 3 caracteres.");
    const list = loadF6<L6Feedback>(F6_FEEDBACK_KEY);
    list.unshift({
      id: uid("fb"),
      tipo: input.tipo,
      nota: input.nota ?? null,
      mensagem: msg.slice(0, 2000),
      pagina: input.pagina ?? "",
      contato: (input.contato ?? "").trim().slice(0, 200),
      status: "novo",
      criado_em: new Date().toISOString()
    });
    saveF6(F6_FEEDBACK_KEY, list);
  };

  proto.adminListBetaFeedback = async function () {
    if (!(await isAdmin(this))) throw new Error("Acesso restrito à administração da plataforma.");
    return loadF6<L6Feedback>(F6_FEEDBACK_KEY);
  };

  proto.adminUpdateBetaFeedback = async function (id: string, status: L6FeedbackStatus, excluir = false) {
    if (!(await isAdmin(this))) throw new Error("Acesso restrito à administração da plataforma.");
    let list = loadF6<L6Feedback>(F6_FEEDBACK_KEY);
    list = excluir ? list.filter((f) => f.id !== id) : list.map((f) => (f.id === id ? { ...f, status } : f));
    saveF6(F6_FEEDBACK_KEY, list);
  };
}

installLocalFase6(LocalDataService);
