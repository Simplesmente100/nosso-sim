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
      rsvp_campos_personalizados: w.rsvp_campos_personalizados ?? []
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
      contato_convidado: c.contato_convidado ?? ""
    }))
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
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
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
      .sort((a, b) => a.data.localeCompare(b.data))
      .map((w) => ({
        id: w.id,
        slug: w.slug,
        nome_1: w.nome_1,
        nome_2: w.nome_2,
        data: w.data,
        tema: w.tema,
        cores: w.cores,
        capa_url: w.protegido_senha ? "" : w.capa_url,
        protegido_senha: w.protegido_senha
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
        .sort((a, b) => a.ordem - b.ordem)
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
    return state.weddings.filter((w) => w.owner_id === userId);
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
      criado_em: new Date().toISOString()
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
        lista: preset.titulo,
        nome: item.nome,
        descricao: item.descricao,
        imagem: item.imagem,
        valor: item.valor,
        cotas_total: item.cotas_total,
        cotas_vendidas: 0,
        ordem: order++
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
}
