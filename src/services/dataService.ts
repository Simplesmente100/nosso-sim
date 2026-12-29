import type {
  ContributionStatus,
  GiftContribution,
  GiftItem,
  GuestMessage,
  MessageStatus,
  Photo,
  RsvpResponse,
  ThemeId,
  UserProfile,
  Wedding,
  WeddingEvent
} from "../types/wedding";

export interface CreateWeddingInput {
  nome_1: string;
  nome_2: string;
  slug: string;
  data: string;
  hora?: string;
  tema?: ThemeId;
  chave_pix?: string;
  nome_recebedor_pix?: string;
  cidade_pix?: string;
}

export interface SubmitRsvpInput {
  nome: string;
  vai_comparecer: boolean;
  adultos: number;
  criancas: number;
  contato: string;
  observacoes: string;
}

export interface SubmitMessageInput {
  nome: string;
  mensagem: string;
}

export interface SubmitContributionInput {
  casamento_id: string;
  presente_id: string;
  nome_presente: string;
  nome_convidado: string;
  valor: number;
  cotas: number;
  mensagem: string;
}

export interface DataService {
  // Auth
  getCurrentUser(): Promise<UserProfile | null>;
  signUp(email: string, password: string, nome: string, pendingWedding?: CreateWeddingInput): Promise<UserProfile>;
  signIn(email: string, password: string): Promise<UserProfile>;
  signOut(): Promise<void>;

  // Weddings
  listPublishedWeddings(): Promise<Wedding[]>;
  getWeddingBySlug(slug: string): Promise<Wedding | null>;
  getMyWeddings(userId: string): Promise<Wedding[]>;
  isSlugAvailable(slug: string, excludeWeddingId?: string): Promise<boolean>;
  createWedding(userId: string, input: CreateWeddingInput): Promise<Wedding>;
  updateWedding(weddingId: string, patch: Partial<Wedding>): Promise<Wedding>;

  // Events
  getEvents(weddingId: string): Promise<WeddingEvent[]>;
  saveEvent(event: Omit<WeddingEvent, "id"> & { id?: string }): Promise<WeddingEvent>;
  deleteEvent(eventId: string): Promise<void>;

  // Photos
  getPhotos(weddingId: string): Promise<Photo[]>;
  addPhoto(weddingId: string, input: { url: string; legenda: string }): Promise<Photo>;
  deletePhoto(photoId: string): Promise<void>;

  // Messages
  getApprovedMessages(weddingId: string): Promise<GuestMessage[]>;
  getAllMessages(weddingId: string): Promise<GuestMessage[]>;
  submitMessage(weddingId: string, input: SubmitMessageInput): Promise<GuestMessage>;
  moderateMessage(messageId: string, status: MessageStatus, resposta?: string): Promise<GuestMessage>;
  deleteMessage(messageId: string): Promise<void>;

  // RSVP
  submitRsvp(weddingId: string, input: SubmitRsvpInput): Promise<RsvpResponse>;
  getRsvps(weddingId: string): Promise<RsvpResponse[]>;
  deleteRsvp(rsvpId: string): Promise<void>;

  // Gifts & Contributions
  getGifts(weddingId: string): Promise<GiftItem[]>;
  saveGift(gift: Omit<GiftItem, "id" | "cotas_vendidas" | "ordem"> & { id?: string; cotas_vendidas?: number; ordem?: number }): Promise<GiftItem>;
  addPresetGifts(weddingId: string, presetKey: string): Promise<GiftItem[]>;
  deleteGift(giftId: string): Promise<void>;
  submitContribution(input: SubmitContributionInput): Promise<GiftContribution>;
  getContributions(weddingId: string): Promise<GiftContribution[]>;
  updateContributionStatus(contributionId: string, status: ContributionStatus): Promise<GiftContribution>;
}
