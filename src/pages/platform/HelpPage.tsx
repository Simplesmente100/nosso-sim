import { ChevronDown, HelpCircle, Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";

interface FaqItem {
  categoria: string;
  pergunta: string;
  resposta: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    categoria: "Começando",
    pergunta: "O Nosso Sim é realmente 100% gratuito?",
    resposta:
      "Sim! Todo o site do casal, confirmação de presença, mural de recados, galeria, convite digital, QR Code e lista de presentes via PIX funcionam gratuitamente, sem mensalidade e sem comissão sobre os presentes."
  },
  {
    categoria: "Presentes & PIX",
    pergunta: "Como funcionam os presentes por PIX sem taxas?",
    resposta:
      "Você cadastra a sua própria chave PIX no painel em Presentes & PIX. Quando um convidado escolhe um presente ou cota, o site gera o QR Code e o código PIX Copia e Cola no padrão oficial do Banco Central. O dinheiro cai direto na sua conta bancária, sem intermediador. Depois você confere no extrato e marca como confirmado no painel."
  },
  {
    categoria: "Presentes & PIX",
    pergunta: "Posso adicionar listas de lojas externas como Amazon ou Camicado?",
    resposta:
      "Sim! No painel, acesse Presentes & PIX → aba Lojas Externas para cadastrar o nome da loja e o link da sua lista física. Os convidados verão os cartões com acesso direto na página de presentes."
  },
  {
    categoria: "Presentes & PIX",
    pergunta: "Como agradecer os convidados que enviaram presentes?",
    resposta:
      "Na aba Contribuições do painel de Presentes, cada presente recebido tem botões prontos para agradecer pelo WhatsApp ou por e-mail com uma mensagem personalizada, além de um marcador para você controlar quem já recebeu agradecimento."
  },
  {
    categoria: "Convidados & RSVP",
    pergunta: "Qual a diferença entre RSVP aberto e RSVP fechado?",
    resposta:
      "No RSVP aberto, qualquer pessoa com o link pode confirmar presença informando o nome. No RSVP fechado, apenas convidados cadastrados na sua Lista de Convidados podem confirmar, respeitando o limite máximo de pessoas definido para cada convite."
  },
  {
    categoria: "Convidados & RSVP",
    pergunta: "Posso importar minha lista de convidados de uma planilha?",
    resposta:
      "Sim! Exporte sua planilha do Excel ou Google Sheets como CSV (separado por vírgula ou ponto e vírgula) e importe em Confirmações & Convidados → Lista de Convidados. Você também pode baixar um modelo pronto e exportar toda a lista e confirmações a qualquer momento."
  },
  {
    categoria: "Privacidade",
    pergunta: "Como proteger o site do casamento com senha?",
    resposta:
      "Em Site, Temas & Evento → Privacidade & Senha, defina uma senha com pelo menos 4 caracteres. A proteção é aplicada diretamente no banco de dados: quem não digitar a senha correta não consegue acessar fotos, eventos, presentes ou recados."
  },
  {
    categoria: "Personalização",
    pergunta: "Posso ocultar, renomear ou reordenar as páginas do menu?",
    resposta:
      "Sim! Em Site, Temas & Evento → Páginas & Menu, você pode alterar o nome de cada aba, subir ou descer a ordem no menu, ocultar seções que não vai usar e criar páginas extras personalizadas (como Dicas da Cidade ou Lista de Músicas)."
  },
  {
    categoria: "Personalização",
    pergunta: "Como colocar vídeo na capa, slideshow ou música de fundo?",
    resposta:
      "Na aba Aparência & Mídia do painel, você pode escolher entre 12 temas, alternar a capa entre foto ou vídeo (YouTube, Vimeo ou MP4), ativar o slideshow automático com as fotos da galeria e colar um link do Spotify, YouTube ou áudio MP3 como trilha sonora."
  },
  {
    categoria: "Convites & QR Code",
    pergunta: "Como gerar Save the Date, Convite Digital e QR Code?",
    resposta:
      "Acesse Convites & QR Code no menu do painel. Lá você personaliza o Save the Date e o Convite Digital nos formatos Feed ou Stories (com QR Code embutido) e baixa a imagem em alta resolução (PNG) pronta para enviar no WhatsApp."
  }
];

export function HelpPage() {
  const [query, setQuery] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = FAQ_ITEMS.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.pergunta.toLowerCase().includes(q) ||
      item.resposta.toLowerCase().includes(q) ||
      item.categoria.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <PlatformHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B08D57]/15 text-[#8A6C3D] text-xs font-medium">
            <HelpCircle className="w-3.5 h-3.5" />
            Central de Ajuda
          </span>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-semibold text-stone-900">
            Como podemos ajudar?
          </h1>
          <p className="text-sm text-stone-600">
            Tire suas dúvidas sobre o site do casal, presentes via PIX, lista de convidados e convites digitais.
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar dúvida (ex.: PIX, senha, CSV, convite, música)..."
            className="w-full rounded-full bg-white border border-stone-300 pl-11 pr-4 py-3 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-[#B08D57]/40"
          />
        </div>

        <div className="space-y-3">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-stone-500 py-8">
              Nenhuma dúvida encontrada para &ldquo;{query}&rdquo;.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.pergunta}
                  className="rounded-2xl bg-white border border-stone-200 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-stone-50/70 transition"
                    aria-expanded={isOpen}
                  >
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-[#B08D57]">
                        {item.categoria}
                      </span>
                      <p className="font-medium text-stone-900 text-sm sm:text-base mt-0.5">
                        {item.pergunta}
                      </p>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-stone-400 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-stone-600 leading-relaxed border-t border-stone-100 pt-3">
                      {item.resposta}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="rounded-3xl bg-white border border-stone-200 p-6 text-center space-y-3">
          <h2 className="font-serif-display text-2xl font-semibold text-stone-900">
            Pronto para criar o site do seu casamento?
          </h2>
          <p className="text-sm text-stone-600">
            Em menos de 2 minutos seu site fica no ar — 100% gratuito e sem taxas nos presentes.
          </p>
          <Link
            to="/criar"
            className="inline-block px-6 py-2.5 rounded-full bg-[#B08D57] text-white text-sm font-medium hover:bg-[#997845] transition"
          >
            Criar meu site grátis
          </Link>
        </div>
      </main>
    </div>
  );
}
