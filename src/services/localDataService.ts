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
import { createInitialDemoState, type LocalStoreState } from "./demoSeed";

const STORAGE_KEY = "nosso_sim_demo_v1";

function uid(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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
    return JSON.parse(raw) as LocalStoreState;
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
    return state.weddings.filter((w) => w.publicado);
  }

  async getWeddingBySlug(slug: string): Promise<Wedding | null> {
    const state = loadState();
    const target = slug.trim().toLowerCase();
    return state.weddings.find((w) => w.slug.toLowerCase() === target) ?? null;
  }

  async getMyWeddings(userId: string): Promise<Wedding[]> {
    const state = loadState();
    return state.weddings.filter((w) => w.owner_id === userId);
  }

  async isSlugAvailable(slug: string, excludeWeddingId?: string): Promise<boolean> {
    const state = loadState();
    const normalized = slugify(slug);
    if (!normalized) return false;
    return !state.weddings.some(
      (w) => w.slug.toLowerCase() === normalized && w.id !== excludeWeddingId
    );
  }

  async createWedding(userId: string, input: CreateWeddingInput): Promise<Wedding> {
    const state = loadState();
    const cleanSlug = slugify(input.slug || `${input.nome_1}-e-${input.nome_2}`);
    if (!cleanSlug) {
      throw new Error("Escolha um endereço (slug) válido para o site.");
    }
    if (state.weddings.some((w) => w.slug.toLowerCase() === cleanSlug)) {
      throw new Error("Este endereço já está em uso. Escolha outro slug.");
    }
    const theme = getThemePreset(input.tema ?? "classico");
    const wedding: Wedding = {
      id: uid("wedding"),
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
      capa_url: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=80",
      mensagem_boas_vindas:
        "Estamos muito felizes em compartilhar esse momento tão especial com vocês. Confirme sua presença e acompanhe todos os detalhes por aqui!",
      historia_titulo: "Nossa História",
      historia_texto:
        "Conte aqui como vocês se conheceram, os momentos inesquecíveis que viveram juntos e o que esperam desse novo capítulo.",
      dress_code_titulo: "Esporte Fino",
      dress_code_texto: "Sugerimos roupas elegantes e confortáveis para celebrarmos juntos.",
      dicas_texto: "Adicione aqui dicas de estacionamento, clima e horários importantes.",
      hospedagem_texto: "Indique hotéis e pousadas próximos ao local da cerimônia para convidados de fora.",
      criado_em: new Date().toISOString()
    };

    state.weddings.push(wedding);

    // Cria um evento inicial de cerimônia para facilitar a edição
    state.events.push({
      id: uid("evt"),
      casamento_id: wedding.id,
      tipo: "cerimonia",
      nome: "Cerimônia",
      data: wedding.data,
      hora: wedding.hora,
      local: "Local da Cerimônia (edite no painel)",
      endereco: "Informe o endereço completo no painel do casal",
      mapa_url: "",
      dress_code: "Esporte Fino"
    });

    saveState(state);
    return wedding;
  }

  async updateWedding(weddingId: string, patch: Partial<Wedding>): Promise<Wedding> {
    const state = loadState();
    const idx = state.weddings.findIndex((w) => w.id === weddingId);
    if (idx === -1) throw new Error("Casamento não encontrado.");

    if (patch.slug) {
      const normalized = slugify(patch.slug);
      if (!normalized) throw new Error("Endereço (slug) inválido.");
      const conflict = state.weddings.some(
        (w) => w.slug.toLowerCase() === normalized && w.id !== weddingId
      );
      if (conflict) throw new Error("Este endereço já está em uso.");
      patch = { ...patch, slug: normalized };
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

  async saveEvent(event: Omit<WeddingEvent, "id"> & { id?: string }): Promise<WeddingEvent> {
    const state = loadState();
    if (event.id) {
      const idx = state.events.findIndex((e) => e.id === event.id);
      if (idx !== -1) {
        const updated = { ...state.events[idx], ...event, id: event.id };
        state.events[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const created: WeddingEvent = { ...event, id: uid("evt") };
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
    return state.photos
      .filter((p) => p.casamento_id === weddingId)
      .sort((a, b) => a.ordem - b.ordem);
  }

  async addPhoto(weddingId: string, input: { url: string; legenda: string }): Promise<Photo> {
    const state = loadState();
    const existing = state.photos.filter((p) => p.casamento_id === weddingId);
    const created: Photo = {
      id: uid("photo"),
      casamento_id: weddingId,
      url: input.url,
      legenda: input.legenda.trim(),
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

  async submitMessage(weddingId: string, input: SubmitMessageInput): Promise<GuestMessage> {
    const state = loadState();
    const created: GuestMessage = {
      id: uid("msg"),
      casamento_id: weddingId,
      nome: input.nome.trim(),
      mensagem: input.mensagem.trim(),
      status: "pendente",
      criado_em: new Date().toISOString()
    };
    state.messages.push(created);
    saveState(state);
    return created;
  }

  async moderateMessage(
    messageId: string,
    status: MessageStatus,
    resposta?: string
  ): Promise<GuestMessage> {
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

  async submitRsvp(weddingId: string, input: SubmitRsvpInput): Promise<RsvpResponse> {
    const state = loadState();
    const created: RsvpResponse = {
      id: uid("rsvp"),
      casamento_id: weddingId,
      nome: input.nome.trim(),
      vai_comparecer: input.vai_comparecer,
      adultos: input.vai_comparecer ? Math.max(1, input.adultos) : 0,
      criancas: input.vai_comparecer ? Math.max(0, input.criancas) : 0,
      contato: input.contato.trim(),
      observacoes: input.observacoes.trim(),
      criado_em: new Date().toISOString()
    };
    state.rsvps.push(created);
    saveState(state);
    return created;
  }

  async getRsvps(weddingId: string): Promise<RsvpResponse[]> {
    const state = loadState();
    return state.rsvps
      .filter((r) => r.casamento_id === weddingId)
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async deleteRsvp(rsvpId: string): Promise<void> {
    const state = loadState();
    state.rsvps = state.rsvps.filter((r) => r.id !== rsvpId);
    saveState(state);
  }

  async getGifts(weddingId: string): Promise<GiftItem[]> {
    const state = loadState();
    return state.gifts
      .filter((g) => g.casamento_id === weddingId)
      .sort((a, b) => a.ordem - b.ordem);
  }

  async saveGift(
    gift: Omit<GiftItem, "id" | "cotas_vendidas" | "ordem"> & {
      id?: string;
      cotas_vendidas?: number;
      ordem?: number;
    }
  ): Promise<GiftItem> {
    const state = loadState();
    if (gift.id) {
      const idx = state.gifts.findIndex((g) => g.id === gift.id);
      if (idx !== -1) {
        const updated: GiftItem = {
          ...state.gifts[idx],
          ...gift,
          id: gift.id
        };
        state.gifts[idx] = updated;
        saveState(state);
        return updated;
      }
    }
    const count = state.gifts.filter((g) => g.casamento_id === gift.casamento_id).length;
    const created: GiftItem = {
      id: uid("gift"),
      casamento_id: gift.casamento_id,
      lista: gift.lista.trim() || "Personalizada",
      nome: gift.nome.trim(),
      descricao: gift.descricao.trim(),
      imagem: gift.imagem.trim(),
      valor: Number(gift.valor) || 0,
      cotas_total: Math.max(1, Math.floor(Number(gift.cotas_total) || 1)),
      cotas_vendidas: gift.cotas_vendidas ?? 0,
      ordem: gift.ordem ?? count + 1
    };
    state.gifts.push(created);
    saveState(state);
    return created;
  }

  async addPresetGifts(weddingId: string, presetKey: string): Promise<GiftItem[]> {
    const preset = PRESET_GIFT_LISTS.find((p) => p.key === presetKey);
    if (!preset) return [];
    const state = loadState();
    const existingNames = new Set(
      state.gifts
        .filter((g) => g.casamento_id === weddingId)
        .map((g) => g.nome.toLowerCase())
    );
    let order = state.gifts.filter((g) => g.casamento_id === weddingId).length;
    const added: GiftItem[] = [];

    for (const item of preset.itens) {
      if (existingNames.has(item.nome.toLowerCase())) continue;
      order += 1;
      const created: GiftItem = {
        id: uid("gift"),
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
      state.gifts.push(created);
      added.push(created);
    }
    saveState(state);
    return added;
  }

  async deleteGift(giftId: string): Promise<void> {
    const state = loadState();
    state.gifts = state.gifts.filter((g) => g.id !== giftId);
    saveState(state);
  }

  async submitContribution(input: SubmitContributionInput): Promise<GiftContribution> {
    const state = loadState();
    const created: GiftContribution = {
      id: uid("contrib"),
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
    state.contributions.push(created);

    const giftIdx = state.gifts.findIndex((g) => g.id === input.presente_id);
    if (giftIdx !== -1) {
      const g = state.gifts[giftIdx];
      state.gifts[giftIdx] = {
        ...g,
        cotas_vendidas: Math.min(g.cotas_total, g.cotas_vendidas + created.cotas)
      };
    }

    saveState(state);
    return created;
  }

  async getContributions(weddingId: string): Promise<GiftContribution[]> {
    const state = loadState();
    return state.contributions
      .filter((c) => c.casamento_id === weddingId)
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  }

  async updateContributionStatus(
    contributionId: string,
    status: ContributionStatus
  ): Promise<GiftContribution> {
    const state = loadState();
    const idx = state.contributions.findIndex((c) => c.id === contributionId);
    if (idx === -1) throw new Error("Contribuição não encontrada.");
    const updated = { ...state.contributions[idx], status };
    state.contributions[idx] = updated;
    saveState(state);
    return updated;
  }
}
