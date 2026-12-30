import {
  ArrowRight,
  CalendarHeart,
  Camera,
  CheckCircle2,
  Gift,
  Heart,
  MapPin,
  MessageSquareHeart,
  Palette,
  QrCode,
  Share2,
  Sparkles
} from "lucide-react";
import { Link } from "react-router-dom";
import { PlatformHeader } from "../../components/PlatformHeader";
import { THEME_PRESETS } from "../../data/themes";
import { DEMO_WEDDING_SLUG } from "../../services/demoConstants";

const FEATURES = [
  {
    icon: Palette,
    title: "Temas personalizáveis",
    desc: "Escolha entre 5 estilos exclusivos de casamento, personalize cores e fontes com visualização imediata."
  },
  {
    icon: CalendarHeart,
    title: "Contagem regressiva e história",
    desc: "Conte como vocês se conheceram e acompanhe os dias, horas e minutos até o grande sim."
  },
  {
    icon: MapPin,
    title: "Cerimônia, festa e mapa",
    desc: "Endereço completo, mapa interativo gratuito, rotas no Google Maps/Waze, dress code e dicas de hospedagem."
  },
  {
    icon: CheckCircle2,
    title: "Confirmação de presença (RSVP)",
    desc: "Seus convidados confirmam presença, adultos, crianças e restrições em segundos, com lista pronta no painel."
  },
  {
    icon: Gift,
    title: "Presentes em dinheiro via PIX",
    desc: "Listas prontas, presentes personalizados e cotas com PIX copia e cola e QR Code direto para a sua conta — taxa zero."
  },
  {
    icon: MessageSquareHeart,
    title: "Mural de recados moderado",
    desc: "Receba mensagens carinhosas dos convidados, aprove antes de publicar e responda cada recado."
  },
  {
    icon: Camera,
    title: "Galeria de fotos",
    desc: "Compartilhe o ensaio pré-wedding e os momentos marcantes do casal em um álbum responsivo."
  },
  {
    icon: Share2,
    title: "Compartilhamento por WhatsApp",
    desc: "Envie o link do site e o convite de confirmação direto no WhatsApp com apenas um toque."
  }
];

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-stone-900">
      <PlatformHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-stone-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#B08D57]/12 text-[#8A6A3B] text-xs sm:text-sm font-medium">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                100% gratuito • Lista de presentes por PIX sem taxa
              </div>

              <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.1] tracking-tight text-stone-900">
                O site do seu casamento, elegante e sem taxas.
              </h1>

              <p className="text-base sm:text-lg text-stone-600 max-w-2xl leading-relaxed">
                Crie um site inesquecível com contagem regressiva, história do casal, mapas, galeria,
                confirmação de presença, mural de recados e lista de presentes recebidos direto na sua
                conta por PIX.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/criar"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#B08D57] hover:bg-[#997845] text-white font-medium text-sm sm:text-base shadow-sm transition"
                >
                  Criar meu site grátis
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to={`/casal/${DEMO_WEDDING_SLUG}`}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 font-medium text-sm sm:text-base transition"
                >
                  Ver site exemplo (Ana &amp; Bruno)
                </Link>
              </div>
            </div>

            {/* Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl overflow-hidden bg-white border border-stone-200/90 shadow-xl">
                <div className="relative h-56 sm:h-64">
                  <img fetchPriority="high" decoding="async"
                    src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80"
                    alt="Casal celebrando o casamento"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent flex flex-col justify-end p-6 text-white">
                    <span className="text-xs uppercase tracking-[0.2em] text-amber-200">
                      Site de demonstração
                    </span>
                    <p className="font-serif-display text-3xl font-semibold mt-1">
                      Ana Clara &amp; Bruno
                    </p>
                    <p className="text-sm text-white/90">19 de junho de 2027 • Fortaleza, CE</p>
                  </div>
                </div>
                <div className="p-5 flex items-center justify-between gap-4 bg-[#FAF7F2]">
                  <div className="text-xs text-stone-600">
                    Explore todas as páginas: história, mapa, galeria, RSVP, mural e presentes via PIX.
                  </div>
                  <Link
                    to={`/casal/${DEMO_WEDDING_SLUG}`}
                    className="shrink-0 px-4 py-2 rounded-full bg-[#B08D57] text-white text-xs font-medium hover:bg-[#997845] transition"
                  >
                    Visitar
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-16 sm:py-20 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57] font-semibold">
              Tudo em um só lugar
            </p>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold mt-2 text-stone-900">
              Feito para emocionar seus convidados e facilitar sua vida
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl bg-white border border-stone-200/80 p-6 shadow-xs hover:shadow-md transition"
              >
                <div className="w-10 h-10 rounded-xl bg-[#B08D57]/12 text-[#9A7843] flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-serif-display text-lg font-semibold text-stone-900 mb-2">
                  {f.title}
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Themes Preview */}
        <section className="py-16 bg-white border-y border-stone-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57] font-semibold">
                  Identidade visual
                </p>
                <h2 className="font-serif-display text-3xl font-semibold mt-1 text-stone-900">
                  {THEME_PRESETS.length} temas elegantes prontos para personalizar
                </h2>
              </div>
              <Link
                to="/criar"
                className="text-sm font-medium text-[#9A7843] hover:text-stone-900 inline-flex items-center gap-1"
              >
                Experimentar grátis <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {THEME_PRESETS.map((theme) => (
                <div
                  key={theme.id}
                  className="rounded-2xl border border-stone-200 overflow-hidden flex flex-col"
                  style={{ backgroundColor: theme.cores.fundo, color: theme.cores.texto }}
                >
                  <div className="h-2.5" style={{ backgroundColor: theme.cores.primaria }} />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p
                        className="text-lg font-semibold"
                        style={{ fontFamily: theme.fontes.titulo }}
                      >
                        {theme.nome}
                      </p>
                      <p className="text-xs opacity-80 mt-1 leading-relaxed">{theme.descricao}</p>
                    </div>
                    <div className="flex items-center gap-1.5 pt-2">
                      <span
                        className="w-4 h-4 rounded-full border border-black/10"
                        style={{ backgroundColor: theme.cores.primaria }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-black/10"
                        style={{ backgroundColor: theme.cores.fundo }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-black/10"
                        style={{ backgroundColor: theme.cores.texto }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* M12: lista de presentes sem taxa */}
        <section className="py-16 bg-[#FAF8F5]" aria-labelledby="taxa-zero-titulo" data-testid="zero-fee-section">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-xs uppercase tracking-[0.2em] text-[#B08D57] font-semibold">Por que o Nosso Sim</p>
              <h2 id="taxa-zero-titulo" className="font-serif-display text-3xl sm:text-4xl font-semibold mt-2 text-stone-900">
                Lista de presentes com taxa zero
              </h2>
              <p className="text-sm sm:text-base text-stone-600 mt-3 leading-relaxed">
                O convidado paga por PIX direto na chave dos noivos. O Nosso Sim não intermedeia o pagamento e não
                desconta nada do valor presenteado.
              </p>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              <div className="rounded-3xl bg-white border-2 border-[#B08D57] p-6 sm:p-8 text-center space-y-2 shadow-sm">
                <p className="text-sm font-medium text-stone-600">No Nosso Sim</p>
                <p className="font-serif-display text-5xl font-semibold text-[#7D6136]">0%</p>
                <p className="text-sm text-stone-600">de taxa sobre os presentes. O valor cai na hora na conta dos noivos.</p>
              </div>
              <div className="rounded-3xl bg-white border border-stone-200 p-6 sm:p-8 text-center space-y-2">
                <p className="text-sm font-medium text-stone-600">Em outras plataformas de site de casamento</p>
                <p className="font-serif-display text-5xl font-semibold text-stone-500">~3,7% a 3,9%</p>
                <p className="text-sm text-stone-600">
                  de taxa por presente, conforme levantamento feito em 29/12/2026. Confira as condições atuais de cada serviço.
                </p>
              </div>
            </div>
            <p className="text-center text-xs text-stone-500 mt-6">
              Como o PIX vai direto para os noivos, a confirmação do presente é informada pelo convidado e conferida pelo casal no painel.
            </p>
          </div>
        </section>

        {/* How PIX works */}
        <section className="py-16 sm:py-20 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-stone-900 text-stone-100 p-8 sm:p-12 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 text-amber-300 text-xs uppercase tracking-widest font-semibold">
                <QrCode className="w-4 h-4" />
                Lista de presentes inteligente
              </div>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-white">
                Receba 100% do valor dos presentes, direto na sua conta.
              </h2>
              <p className="text-stone-300 text-sm sm:text-base leading-relaxed">
                Enquanto outras plataformas cobram quase 4% em cada presente, no Nosso Sim o QR Code
                e o PIX Copia e Cola são gerados no padrão oficial do Banco Central usando a sua
                própria chave PIX. Sem intermediário, sem esperar saque.
              </p>
            </div>
            <div className="lg:col-span-5 space-y-3 text-sm">
              {[
                "1. Cadastre sua chave PIX e monte sua lista (ou importe listas prontas).",
                "2. O convidado escolhe o presente ou cota, paga pelo app do banco e deixa um recado.",
                "3. O dinheiro cai na hora na sua conta e você acompanha tudo no painel."
              ].map((step) => (
                <div
                  key={step}
                  className="rounded-2xl bg-white/8 border border-white/10 px-4 py-3.5 text-stone-100"
                >
                  {step}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white py-8 text-center text-xs sm:text-sm text-stone-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-stone-800 font-medium">
            <Heart className="w-4 h-4 text-[#B08D57] fill-current" />
            Nosso Sim — Plataforma gratuita de casamento
          </div>
          <div className="flex items-center gap-4">
            <Link to={`/casal/${DEMO_WEDDING_SLUG}`} className="hover:text-stone-900">
              Site exemplo
            </Link>
            <Link to="/buscar" className="hover:text-stone-900">
              Buscar casal
            </Link>
            <Link to="/entrar" className="hover:text-stone-900">
              Área dos noivos
            </Link>
            <Link to="/privacidade" className="hover:text-stone-900">
              Privacidade
            </Link>
            <Link to="/termos" className="hover:text-stone-900">
              Termos
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
