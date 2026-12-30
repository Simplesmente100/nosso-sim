import type { WeddingUsage, WeddingUsageAdminRow } from "../utils/quotas";
import type { LiveWallUpdates } from "../types/wedding";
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
  ThemeId,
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
import type { ParsedGuestRow } from "../utils/guestCsv";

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
  convidado_id?: string | null;
  respostas_extras?: Record<string, string>;
}

export interface SubmitMessageInput {
  nome: string;
  mensagem: string;
}

export interface SubmitContributionInput {
  casamento_id: string;
  presente_id: string | null;
  nome_presente: string;
  nome_convidado: string;
  valor: number;
  valor_extra?: number;
  cotas: number;
  mensagem: string;
  contato_convidado?: string;
}

export interface ManualContributionInput extends SubmitContributionInput {
  status: ContributionStatus;
}

export interface SignUpOptions {
  termosAceitos?: boolean;
  captchaToken?: string;
}

export interface DataService extends Fase5Service, Fase6Service {
  // Auth
  getCurrentUser(): Promise<UserProfile | null>;
  signUp(
    email: string,
    password: string,
    nome: string,
    pendingWedding?: CreateWeddingInput,
    options?: SignUpOptions
  ): Promise<UserProfile>;
  signIn(email: string, password: string): Promise<UserProfile>;
  signOut(): Promise<void>;

  // Weddings & Password Gate
  listPublishedWeddings(): Promise<Wedding[]>;
  searchPublishedWeddings(query?: string): Promise<PublicWeddingSummary[]>;
  getWeddingBySlug(slug: string): Promise<Wedding | null>;
  getWeddingAccessStatus(slug: string): Promise<WeddingAccessStatus>;
  unlockWedding(slug: string, password: string): Promise<UnlockedWeddingBundle | null>;
  setWeddingPassword(weddingId: string, password: string | null): Promise<boolean>;
  getMyWeddings(userId: string): Promise<Wedding[]>;
  isSlugAvailable(slug: string, excludeWeddingId?: string): Promise<boolean>;
  createWedding(userId: string, input: CreateWeddingInput): Promise<Wedding>;
  updateWedding(weddingId: string, patch: Partial<Wedding>): Promise<Wedding>;

  // Events
  getEvents(weddingId: string): Promise<WeddingEvent[]>;
  saveEvent(weddingId: string, event: Omit<WeddingEvent, "id" | "casamento_id"> & { id?: string }): Promise<WeddingEvent>;
  deleteEvent(eventId: string): Promise<void>;

  // Photos
  getPhotos(weddingId: string): Promise<Photo[]>;
  addPhoto(weddingId: string, photo: { url: string; legenda: string }): Promise<Photo>;
  deletePhoto(photoId: string): Promise<void>;

  // Padrinhos & Homenagens
  getPadrinhos(weddingId: string): Promise<Padrinho[]>;
  savePadrinho(weddingId: string, item: Omit<Padrinho, "id" | "casamento_id"> & { id?: string }): Promise<Padrinho>;
  deletePadrinho(id: string): Promise<void>;

  // Extra custom pages
  getExtraPages(weddingId: string, onlyVisible?: boolean): Promise<ExtraPage[]>;
  saveExtraPage(weddingId: string, page: Omit<ExtraPage, "id" | "casamento_id"> & { id?: string }): Promise<ExtraPage>;
  deleteExtraPage(id: string): Promise<void>;

  // Messages
  getApprovedMessages(weddingId: string): Promise<GuestMessage[]>;
  getAllMessages(weddingId: string): Promise<GuestMessage[]>;
  submitMessage(weddingId: string, input: SubmitMessageInput, sitePassword?: string): Promise<GuestMessage>;
  moderateMessage(messageId: string, status: MessageStatus, resposta?: string): Promise<GuestMessage>;
  deleteMessage(messageId: string): Promise<void>;

  // Guest list & RSVP
  getGuests(weddingId: string): Promise<Guest[]>;
  saveGuest(
    weddingId: string,
    guest: Omit<Guest, "id" | "casamento_id" | "criado_em" | "status"> & { id?: string; status?: GuestStatus }
  ): Promise<Guest>;
  importGuests(weddingId: string, rows: ParsedGuestRow[]): Promise<Guest[]>;
  deleteGuest(id: string): Promise<void>;
  lookupGuestForRsvp(weddingId: string, query: string, sitePassword?: string): Promise<GuestLookupMatch[]>;
  getRsvps(weddingId: string): Promise<RsvpResponse[]>;
  submitRsvp(weddingId: string, input: SubmitRsvpInput, sitePassword?: string): Promise<RsvpResponse>;
  deleteRsvp(rsvpId: string): Promise<void>;

  // Gifts, Contributions & External Stores
  getGifts(weddingId: string): Promise<GiftItem[]>;
  saveGift(weddingId: string, gift: Omit<GiftItem, "id" | "casamento_id"> & { id?: string }): Promise<GiftItem>;
  deleteGift(giftId: string): Promise<void>;
  addPresetGifts(weddingId: string, presetKey: string): Promise<GiftItem[]>;
  getContributions(weddingId: string): Promise<GiftContribution[]>;
  submitContribution(input: SubmitContributionInput, sitePassword?: string): Promise<GiftContribution>;
  addManualContribution(input: ManualContributionInput): Promise<GiftContribution>;
  updateContributionStatus(contributionId: string, status: ContributionStatus): Promise<GiftContribution>;
  markContributionThanked(contributionId: string, thanked: boolean): Promise<GiftContribution>;
  getExternalStores(weddingId: string): Promise<ExternalStore[]>;
  saveExternalStore(weddingId: string, store: Omit<ExternalStore, "id" | "casamento_id"> & { id?: string }): Promise<ExternalStore>;
  deleteExternalStore(id: string): Promise<void>;

  // Fase 3: Checklist
  getChecklist(weddingId: string): Promise<ChecklistTask[]>;
  saveChecklistTask(
    weddingId: string,
    task: Omit<ChecklistTask, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<ChecklistTask>;
  seedDefaultChecklist(weddingId: string, weddingDate: string): Promise<ChecklistTask[]>;
  deleteChecklistTask(id: string): Promise<void>;

  // Fase 3: Orçamento
  getBudgetItems(weddingId: string): Promise<BudgetItem[]>;
  saveBudgetItem(
    weddingId: string,
    item: Omit<BudgetItem, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<BudgetItem>;
  addBudgetItemsBatch(
    weddingId: string,
    items: Array<Omit<BudgetItem, "id" | "casamento_id" | "criado_em">>
  ): Promise<BudgetItem[]>;
  deleteBudgetItem(id: string): Promise<void>;

  // Fase 3: Enquetes
  getPolls(weddingId: string): Promise<Poll[]>;
  getPollVotes(weddingId: string): Promise<PollVote[]>;
  savePoll(
    weddingId: string,
    poll: Omit<Poll, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<Poll>;
  deletePoll(id: string): Promise<void>;
  votePoll(
    weddingId: string,
    pollId: string,
    optionId: string,
    guestName: string,
    sitePassword?: string
  ): Promise<PollVote>;

  // Fase 3: Visitas & Estatísticas
  recordVisit(weddingId: string, page?: string): Promise<number>;
  getVisits(weddingId: string): Promise<SiteVisit[]>;

  // Fase 3: Múltiplos administradores / equipe
  getMembers(weddingId: string): Promise<WeddingMember[]>;
  getMemberInvites(weddingId: string): Promise<MemberInvite[]>;
  getMyPendingInvites(): Promise<MemberInvite[]>;
  inviteMember(
    weddingId: string,
    input: { email: string; nome: string; papel: Exclude<MemberRole, "casal"> }
  ): Promise<MemberInvite>;
  revokeMemberInvite(inviteId: string): Promise<void>;
  acceptMemberInvite(inviteId: string): Promise<string>;
  updateMemberRole(weddingId: string, userId: string, papel: MemberRole): Promise<void>;
  removeMember(weddingId: string, userId: string): Promise<void>;

  // Fase 4 — Linha do tempo, Álbum colaborativo, Gravata digital, Fornecedores, Exportação
  getTimelineItems(weddingId: string): Promise<TimelineItem[]>;
  saveTimelineItem(
    weddingId: string,
    item: Omit<TimelineItem, "id" | "casamento_id" | "criado_em"> & { id?: string }
  ): Promise<TimelineItem>;
  deleteTimelineItem(id: string): Promise<void>;
  applyPresetTimeline(weddingId: string): Promise<TimelineItem[]>;

  getGuestPhotos(weddingId: string, includeAll?: boolean): Promise<GuestPhoto[]>;
  submitGuestPhoto(
    weddingId: string,
    input: { nome_convidado: string; legenda?: string; file?: Blob; dataUrl?: string; sizeBytes?: number },
    sitePassword?: string
  ): Promise<GuestPhoto>;
  updateGuestPhotoStatus(id: string, status: GuestPhotoStatus): Promise<GuestPhoto>;
  deleteGuestPhoto(photo: GuestPhoto): Promise<void>;

  getGravataContributions(weddingId: string): Promise<GravataContribution[]>;
  submitGravataContribution(
    weddingId: string,
    input: { nome_convidado: string; valor: number; mensagem?: string; contato_convidado?: string },
    sitePassword?: string
  ): Promise<GravataContribution>;
  updateGravataStatus(id: string, status: ContributionStatus): Promise<GravataContribution>;
  deleteGravataContribution(id: string): Promise<void>;

  getVendors(): Promise<Vendor[]>;
  getVendorReviews(vendorId?: string): Promise<VendorReview[]>;
  addVendor(input: Omit<Vendor, "id" | "eh_exemplo" | "criado_por" | "criado_em">): Promise<Vendor>;
  addVendorReview(
    vendorId: string,
    input: { autor_nome: string; nota: number; comentario: string }
  ): Promise<VendorReview>;

  buildFullWeddingExport(weddingId: string): Promise<WeddingFullExport>;

  // Otimização de armazenamento e consultas
  getWeddingUsage(weddingId: string): Promise<WeddingUsage>;
  adminUsageByWedding(): Promise<WeddingUsageAdminRow[]>;
  migrateLegacyImages(weddingId: string): Promise<number>;
  getLiveWallUpdates(slug: string, password?: string, since?: string | null): Promise<LiveWallUpdates | null>;
}

import type { ModerationContentType, ModerationPanelData, PlatformUsage } from "../types/wedding";
import type { ReportInput } from "../utils/fase5";

export interface Fase5Service {
  // 5.3 Recuperação de senha
  requestPasswordReset(email: string, captchaToken?: string): Promise<void>;
  hasRecoverySession(): Promise<boolean>;
  updatePassword(newPassword: string): Promise<void>;
  onPasswordRecovery(callback: () => void): () => void;

  // 5.5 Exclusão de conta (LGPD)
  deleteMyAccount(confirmation: string): Promise<void>;

  // 5.10 Denúncias e moderação da plataforma
  submitReport(input: ReportInput): Promise<void>;
  isPlatformAdmin(): Promise<boolean>;
  getModerationPanel(): Promise<ModerationPanelData>;
  moderatePlatformContent(tipo: ModerationContentType, alvoId: string, ocultar: boolean, denunciaId?: string, nota?: string): Promise<void>;
  resolveReport(denunciaId: string, status: "resolvida" | "descartada" | "pendente", nota?: string): Promise<void>;

  // 5.9 Uso do plano e disponibilidade
  getPlatformUsage(): Promise<PlatformUsage>;
  checkBackendHealth(): Promise<boolean>;
}

import type {
  BetaFeedback,
  BetaFeedbackInput,
  BetaFeedbackStatus,
  ClientErrorInput,
  ClientErrorLog
} from "../types/wedding";

export interface Fase6Service {
  // 6.6 Registro de erros
  logClientError(input: ClientErrorInput): Promise<void>;
  adminListClientErrors(): Promise<ClientErrorLog[]>;
  adminUpdateClientError(id: string, resolvido: boolean, excluir?: boolean): Promise<void>;

  // 6.7 Feedback do beta
  submitBetaFeedback(input: BetaFeedbackInput): Promise<void>;
  adminListBetaFeedback(): Promise<BetaFeedback[]>;
  adminUpdateBetaFeedback(id: string, status: BetaFeedbackStatus, excluir?: boolean): Promise<void>;
}
