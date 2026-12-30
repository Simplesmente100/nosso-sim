export interface UserProfile {
  id: string;
  email: string;
  nome: string;
  criado_em?: string;
  confirmacao_pendente?: boolean;
}

export type ThemeId =
  | "classico"
  | "botanico"
  | "romantico"
  | "minimalista"
  | "praia"
  | "terracota"
  | "lavanda"
  | "noturno"
  | "tropical"
  | "marsala"
  | "celeste"
  | "vintage";

export type FontPairId =
  | "playfair-lato"
  | "cormorant-montserrat"
  | "playfair-inter"
  | "cormorant-inter";

export interface WeddingColors {
  primaria: string;
  fundo: string;
  texto: string;
}

export interface WeddingFonts {
  par: FontPairId;
  titulo: string;
  corpo: string;
}

export interface WeddingVideo {
  id: string;
  titulo: string;
  url: string;
  descricao: string;
}

export type BuiltInPageKey =
  | "inicio"
  | "historia"
  | "evento"
  | "padrinhos"
  | "fotos"
  | "presentes"
  | "confirmar"
  | "recados";

export interface PageNavConfig {
  key: BuiltInPageKey;
  label: string;
  visivel: boolean;
  ordem: number;
}

export type RsvpCustomFieldType = "texto" | "selecao" | "sim_nao";

export interface RsvpCustomField {
  id: string;
  label: string;
  tipo: RsvpCustomFieldType;
  obrigatorio: boolean;
  opcoes?: string[];
}

export interface Wedding {
  id: string;
  owner_id: string;
  slug: string;
  nome_1: string;
  nome_2: string;
  data: string; // YYYY-MM-DD
  hora: string; // HH:mm
  tema: ThemeId;
  cores: WeddingColors;
  fontes: WeddingFonts;
  publicado: boolean;
  chave_pix: string;
  nome_recebedor_pix: string;
  cidade_pix: string;
  capa_url: string;
  capa_tipo: "foto" | "video";
  capa_video_url: string;
  slideshow_ativo: boolean;
  musica_url: string;
  musica_titulo: string;
  videos: WeddingVideo[];
  paginas_config: PageNavConfig[];
  protegido_senha: boolean;
  rsvp_fechado: boolean;
  rsvp_campos_personalizados: RsvpCustomField[];
  mensagem_boas_vindas: string;
  historia_titulo: string;
  historia_texto: string;
  dress_code_titulo: string;
  dress_code_texto: string;
  dicas_texto: string;
  hospedagem_texto: string;
  transmissao_url: string;
  transmissao_titulo: string;
  transmissao_ativa: boolean;
  clima_cidade: string;
  clima_ativo: boolean;
  notificacoes_email: string;
  notificacoes_lidas_em?: string | null;
  orcamento_meta: number;
  orcamento_reserva_pct: number;
  monograma_ativo?: boolean;
  monograma_iniciais?: string;
  monograma_estilo?: MonogramStyle;
  intro_animada_ativa?: boolean;
  intro_estilo?: IntroStyle;
  idioma_padrao?: SiteLanguage;
  idiomas_ativos?: SiteLanguage[];
  gravata_ativa?: boolean;
  gravata_titulo?: string;
  gravata_descricao?: string;
  gravata_meta?: number;
  gravata_valores_sugeridos?: number[];
  album_colaborativo_ativo?: boolean;
  telao_ativo?: boolean;
  criado_em: string;
  /** Site exemplo (vitrine somente leitura) da plataforma (M01). */
  eh_exemplo?: boolean;
  /** Progresso do assistente de primeiros passos (Fase 6). */
  onboarding?: OnboardingState;
}

export interface PublicWeddingSummary {
  id: string;
  slug: string;
  nome_1: string;
  nome_2: string;
  data: string;
  tema: ThemeId;
  cores: WeddingColors;
  capa_url: string;
  protegido_senha: boolean;
  eh_exemplo?: boolean;
}

export interface WeddingAccessStatus {
  existe: boolean;
  protegido_senha: boolean;
  nome_1?: string;
  nome_2?: string;
  tema?: ThemeId;
  cores?: WeddingColors;
}

export type EventType =
  | "cerimonia"
  | "festa"
  | "cha_panela"
  | "cha_bar"
  | "cha_lingerie"
  | "despedida"
  | "jantar"
  | "outro";

export interface WeddingEvent {
  id: string;
  casamento_id: string;
  tipo: EventType;
  nome: string;
  data: string;
  hora: string;
  local: string;
  endereco: string;
  mapa_url: string;
  lat?: number;
  lng?: number;
  dress_code: string;
}

export interface Photo {
  id: string;
  casamento_id: string;
  url: string;
  legenda: string;
  ordem: number;
}

export type PadrinhoRole = "padrinho" | "madrinha" | "daminha" | "pajem" | "homenagem";
export type PadrinhoSide = "noiva" | "noivo" | "ambos";

export interface Padrinho {
  id: string;
  casamento_id: string;
  nome: string;
  papel: PadrinhoRole;
  lado: PadrinhoSide;
  foto_url: string;
  mensagem: string;
  ordem: number;
}

export interface ExtraPage {
  id: string;
  casamento_id: string;
  slug: string;
  titulo: string;
  conteudo: string;
  imagem_url: string;
  visivel: boolean;
  ordem: number;
}

export type GuestStatus = "pendente" | "confirmado" | "recusado";

export interface Guest {
  id: string;
  casamento_id: string;
  nome: string;
  familia_grupo: string;
  telefone: string;
  email: string;
  max_pessoas: number;
  codigo: string;
  status: GuestStatus;
  confirmacao_id?: string | null;
  criado_em: string;
}

export interface GuestLookupMatch {
  id: string;
  nome: string;
  familia_grupo: string;
  max_pessoas: number;
  status: GuestStatus;
}

export interface ExternalStore {
  id: string;
  casamento_id: string;
  nome_loja: string;
  url: string;
  descricao: string;
  ordem: number;
}

export type MessageStatus = "pendente" | "aprovado" | "oculto";

export interface GuestMessage {
  id: string;
  casamento_id: string;
  nome: string;
  mensagem: string;
  status: MessageStatus;
  resposta?: string;
  criado_em: string;
}

export interface RsvpResponse {
  id: string;
  casamento_id: string;
  nome: string;
  vai_comparecer: boolean;
  adultos: number;
  criancas: number;
  contato: string;
  observacoes: string;
  convidado_id?: string | null;
  respostas_extras: Record<string, string>;
  criado_em: string;
}

export type GiftType = "padrao" | "livre" | "doacao";

export interface GiftItem {
  id: string;
  casamento_id: string;
  lista: string;
  nome: string;
  descricao: string;
  imagem: string;
  valor: number;
  cotas_total: number;
  cotas_vendidas: number;
  ordem: number;
  tipo_presente?: GiftType;
  permite_valor_extra?: boolean;
}

export type ContributionStatus = "informado" | "confirmado";

export interface GiftContribution {
  id: string;
  casamento_id: string;
  presente_id: string | null;
  nome_presente: string;
  nome_convidado: string;
  valor: number;
  valor_extra?: number;
  cotas: number;
  mensagem: string;
  contato_convidado: string;
  agradecido_em?: string | null;
  status: ContributionStatus;
  criado_em: string;
}

export interface UnlockedWeddingBundle {
  casamento: Wedding;
  eventos: WeddingEvent[];
  fotos: Photo[];
  presentes: GiftItem[];
  recados: GuestMessage[];
  padrinhos: Padrinho[];
  paginas_extras: ExtraPage[];
  lojas_externas: ExternalStore[];
  enquetes: Poll[];
  enquete_votos: PollVote[];
  linha_tempo: TimelineItem[];
  fotos_convidados: GuestPhoto[];
  gravata_contribuicoes: GravataContribution[];
}

export type ChecklistStatus = "pendente" | "em_andamento" | "concluida";

export interface ChecklistTask {
  id: string;
  casamento_id: string;
  titulo: string;
  categoria: string;
  meses_antes: number;
  prazo: string | null;
  responsavel: string;
  status: ChecklistStatus;
  notas: string;
  ordem: number;
  criado_em: string;
}

export type BudgetStatus = "orcando" | "contratado" | "parcial" | "pago";

export interface BudgetItem {
  id: string;
  casamento_id: string;
  categoria: string;
  descricao: string;
  fornecedor: string;
  valor_previsto: number;
  valor_contratado: number;
  valor_pago: number;
  vencimento: string | null;
  status: BudgetStatus;
  notas: string;
  criado_em: string;
}

export interface PollOption {
  id: string;
  texto: string;
}

export interface Poll {
  id: string;
  casamento_id: string;
  pergunta: string;
  opcoes: PollOption[];
  ativa: boolean;
  ordem: number;
  criado_em: string;
}

export interface PollVote {
  id: string;
  enquete_id: string;
  casamento_id: string;
  opcao_id: string;
  nome_convidado: string;
  criado_em: string;
}

export interface SiteVisit {
  id: string;
  casamento_id: string;
  pagina: string;
  data: string;
  visitas: number;
}

export type MemberRole = "casal" | "parceiro" | "assessoria" | "editor";

export interface WeddingMember {
  casamento_id: string;
  perfil_id: string;
  papel: MemberRole;
  email: string;
  nome: string;
  criado_em: string;
}

export type MemberInviteStatus = "pendente" | "aceito" | "revogado";

export interface MemberInvite {
  id: string;
  casamento_id: string;
  email: string;
  nome: string;
  papel: Exclude<MemberRole, "casal">;
  convidado_por: string;
  status: MemberInviteStatus;
  criado_em: string;
}

export interface DashboardNotification {
  id: string;
  tipo: "rsvp" | "recado" | "presente" | "enquete";
  titulo: string;
  descricao: string;
  criado_em: string;
  lida: boolean;
  link: string;
}


// === Fase 4: Recursos avançados ===

export type MonogramStyle = "classico" | "floral" | "minimalista" | "brasao" | "moderno";
export type IntroStyle = "envelope" | "cortina" | "fade";
export type SiteLanguage = "pt-BR" | "en" | "es";

export type TimelineIcon =
  | "sparkles"
  | "heart"
  | "camera"
  | "utensils"
  | "music"
  | "cake"
  | "wine"
  | "clock";

export interface TimelineItem {
  id: string;
  casamento_id: string;
  hora: string;
  titulo: string;
  descricao: string;
  local: string;
  icone: TimelineIcon;
  ordem: number;
  criado_em: string;
}

export type GuestPhotoStatus = "pendente" | "aprovado" | "rejeitado";

export interface GuestPhoto {
  id: string;
  casamento_id: string;
  nome_convidado: string;
  legenda: string;
  url: string;
  storage_path: string;
  tamanho_bytes: number;
  status: GuestPhotoStatus;
  criado_em: string;
}

export interface GravataContribution {
  id: string;
  casamento_id: string;
  nome_convidado: string;
  valor: number;
  mensagem: string;
  contato_convidado: string;
  status: ContributionStatus;
  criado_em: string;
}

export type VendorCategory =
  | "assessoria"
  | "fotografia"
  | "buffet"
  | "espaco"
  | "decoracao"
  | "musica"
  | "vestido"
  | "doces"
  | "outro";

export type VendorPriceTier = "$" | "$$" | "$$$" | "$$$$";

export interface Vendor {
  id: string;
  nome: string;
  categoria: VendorCategory;
  cidade: string;
  estado: string;
  faixa_preco: VendorPriceTier;
  descricao: string;
  site_url: string;
  whatsapp: string;
  instagram: string;
  foto_url: string;
  eh_exemplo: boolean;
  criado_por?: string | null;
  criado_em: string;
}

export interface VendorReview {
  id: string;
  fornecedor_id: string;
  autor_nome: string;
  nota: number;
  comentario: string;
  criado_por?: string | null;
  criado_em: string;
}

export interface WeddingFullExport {
  versao: string;
  exportado_em: string;
  casamento: Wedding;
  eventos: WeddingEvent[];
  linha_tempo: TimelineItem[];
  fotos: Photo[];
  fotos_convidados: GuestPhoto[];
  padrinhos: Padrinho[];
  paginas_extras: ExtraPage[];
  convidados: Guest[];
  confirmacoes: RsvpResponse[];
  presentes: GiftItem[];
  contribuicoes: GiftContribution[];
  gravata_contribuicoes: GravataContribution[];
  lojas_externas: ExternalStore[];
  recados: GuestMessage[];
  checklist: ChecklistTask[];
  orcamento: BudgetItem[];
  enquetes: Poll[];
  enquete_votos: PollVote[];
}

// Fase 5 — Moderação da plataforma, denúncias e uso do plano
export type ReportType = "casamento" | "recado" | "foto_convidado" | "fornecedor" | "avaliacao";
export type ModerationContentType = ReportType;

export interface Report {
  id: string;
  tipo: ReportType;
  alvo_id: string;
  casamento_id: string | null;
  motivo: string;
  detalhes: string;
  contato_denunciante: string;
  status: "pendente" | "resolvida" | "descartada";
  resolucao: string;
  criado_em: string;
}

export interface ModerationLogEntry {
  id: string;
  admin_id: string | null;
  acao: string;
  tipo: string;
  alvo_id: string | null;
  detalhes: string;
  criado_em: string;
}

export interface ModerationPanelData {
  denuncias: Report[];
  casamentos: Array<{ id: string; slug: string; nome_1: string; nome_2: string; publicado: boolean; oculto_moderacao: boolean; criado_em: string }>;
  recados: Array<{ id: string; casamento_id: string; slug: string; nome: string; mensagem: string; status: string; oculto_plataforma: boolean; criado_em: string }>;
  fotos_convidados: Array<{ id: string; casamento_id: string; slug: string; nome_convidado: string; url: string; status: string; oculto_plataforma: boolean; criado_em: string }>;
  fornecedores: Array<{ id: string; nome: string; categoria: string; cidade: string; descricao: string; eh_exemplo: boolean; oculto_moderacao: boolean; criado_em: string }>;
  avaliacoes: Array<{ id: string; fornecedor_id: string; fornecedor_nome: string; autor_nome: string; nota: number; comentario: string; oculto_moderacao: boolean; criado_em: string }>;
  log: ModerationLogEntry[];
}

export interface PlatformUsage {
  banco_bytes: number;
  banco_limite_bytes: number;
  storage_bytes: number;
  storage_limite_bytes: number;
  storage_arquivos: number;
  usuarios: number;
  casamentos: number;
  casamentos_publicados: number;
  denuncias_pendentes: number;
  fotos_convidados: number;
  medido_em: string;
}

// ---------------------------------------------------------------------------
// Fase 6 — onboarding, registro de erros e feedback do beta
// ---------------------------------------------------------------------------
export type OnboardingStatus = "pendente" | "em_andamento" | "pulado" | "concluido";

export interface OnboardingState {
  status: OnboardingStatus;
  passo: number;
  pulados: string[];
}

export type ClientErrorType = "erro" | "promise" | "react" | "manual";

export interface ClientErrorInput {
  tipo: ClientErrorType;
  mensagem: string;
  pilha?: string;
  rota?: string;
  origem?: string;
  versao?: string;
}

export interface ClientErrorLog {
  id: string;
  tipo: ClientErrorType;
  mensagem: string;
  pilha: string;
  rota: string;
  origem: string;
  versao: string;
  navegador: string;
  ocorrencias: number;
  resolvido: boolean;
  criado_em: string;
  ultima_em: string;
}

export type BetaFeedbackTipo = "problema" | "sugestao" | "elogio" | "outro";
export type BetaFeedbackStatus = "novo" | "em_analise" | "resolvido" | "descartado";

export interface BetaFeedbackInput {
  tipo: BetaFeedbackTipo;
  nota?: number | null;
  mensagem: string;
  pagina?: string;
  contato?: string;
}

export interface BetaFeedback extends Required<Omit<BetaFeedbackInput, "nota">> {
  id: string;
  nota: number | null;
  status: BetaFeedbackStatus;
  criado_em: string;
}

// ---------------------------------------------------------------------------
// Otimização de armazenamento e consultas: telão incremental
// ---------------------------------------------------------------------------
export interface LiveWallUpdates {
  servidor_em: string;
  completo: boolean;
  fotos: Array<Pick<Photo, "id" | "url" | "legenda" | "ordem">>;
  fotos_ids: string[];
  fotos_convidados: Array<Pick<GuestPhoto, "id" | "url" | "legenda" | "nome_convidado">>;
  fotos_convidados_ids: string[];
  recados: Array<Pick<GuestMessage, "id" | "nome" | "mensagem">>;
  recados_ids: string[];
  gravata_contribuicoes: Array<Pick<GravataContribution, "id" | "nome_convidado" | "valor" | "mensagem">>;
  gravata_ids: string[];
}
