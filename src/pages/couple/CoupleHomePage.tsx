import { ArrowRight, CalendarCheck2, ChevronLeft, ChevronRight, Gift, MapPin, MessageSquareHeart, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Radio } from "lucide-react";
import { Countdown } from "../../components/Countdown";
import { PollsSection } from "../../components/PollsSection";
import { WeatherWidget } from "../../components/WeatherWidget";
import { formatWeddingDate } from "../../utils/format";
import { parseVideoEmbed } from "../../utils/media";
import { useCouple } from "./CoupleLayout";
import { canShowWeather, resolveWeatherCity } from "../../utils/eventLocation";

export function CoupleHomePage() {
  const { wedding, bundle, sitePassword, reloadWedding } = useCouple();
  const liveEmbed = wedding.transmissao_ativa ? parseVideoEmbed(wedding.transmissao_url) : null;
  const cerimonia = bundle.eventos.find((e) => e.tipo === "cerimonia") ?? bundle.eventos[0];
  const weatherCity = resolveWeatherCity(wedding, cerimonia);
  const showWeather = canShowWeather(wedding, cerimonia);
  const base = `/casal/${wedding.slug}`;

  const slides = bundle.fotos.length > 0 ? bundle.fotos.map((f) => f.url) : [wedding.capa_url];
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideshowPlaying, setSlideshowPlaying] = useState(true);

  useEffect(() => {
    if (!wedding.slideshow_ativo || slides.length <= 1 || !slideshowPlaying) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [wedding.slideshow_ativo, slides.length, slideshowPlaying]);

  const parsedCoverVideo = wedding.capa_tipo === "video" ? parseVideoEmbed(wedding.capa_video_url) : null;
  const activeCoverImage = wedding.slideshow_ativo ? slides[slideIndex % slides.length] : wedding.capa_url;

  const quickLinks = [
    {
      to: `${base}/confirmar`,
      icon: CalendarCheck2,
      title: "Confirmar Presença",
      desc: wedding.rsvp_fechado
        ? "Confirmação exclusiva para convidados da lista."
        : "Avise se você vai celebrar esse dia conosco."
    },
    {
      to: `${base}/presentes`,
      icon: Gift,
      title: "Lista de Presentes",
      desc: "Presenteie os noivos via PIX direto ou lojas parceiras."
    },
    {
      to: `${base}/evento`,
      icon: MapPin,
      title: "Eventos & Local",
      desc: "Endereços, mapa, eventos pré-casamento e dress code."
    },
    {
      to: `${base}/recados`,
      icon: MessageSquareHeart,
      title: "Mural de Recados",
      desc: "Deixe uma mensagem de carinho para o casal."
    }
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative min-h-[72vh] flex items-center justify-center text-white overflow-hidden">
        {parsedCoverVideo?.kind === "direct-video" ? (
          <video
            src={parsedCoverVideo.embedUrl}
            autoPlay
            muted
            loop
            playsInline
            poster={wedding.capa_url}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : parsedCoverVideo && (parsedCoverVideo.kind === "youtube" || parsedCoverVideo.kind === "vimeo") ? (
          <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
            <img fetchPriority="high" decoding="async"
              src={wedding.capa_url}
              alt={`${wedding.nome_1} e ${wedding.nome_2}`}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <img fetchPriority="high" decoding="async"
            src={activeCoverImage}
            alt={`${wedding.nome_1} e ${wedding.nome_2}`}
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/35 to-black/70" />

        {wedding.slideshow_ativo && slides.length > 1 && (
          <div className="absolute bottom-4 right-4 z-20 flex items-center gap-1.5 bg-black/50 backdrop-blur px-2.5 py-1.5 rounded-full text-xs">
            <button
              type="button"
              onClick={() => setSlideIndex((i) => (i - 1 + slides.length) % slides.length)}
              className="p-1 hover:bg-white/20 rounded-full"
              aria-label="Foto anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSlideshowPlaying((v) => !v)}
              className="p-1 hover:bg-white/20 rounded-full"
              aria-label={slideshowPlaying ? "Pausar slideshow" : "Iniciar slideshow"}
            >
              {slideshowPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setSlideIndex((i) => (i + 1) % slides.length)}
              className="p-1 hover:bg-white/20 rounded-full"
              aria-label="Próxima foto"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="relative z-10 max-w-3xl mx-auto px-4 py-16 text-center space-y-6">
          <p className="text-xs sm:text-sm uppercase tracking-[0.28em] text-white/85">
            Nosso Casamento
          </p>
          <h1 className="wedding-heading text-5xl sm:text-7xl font-semibold leading-tight drop-shadow-xs">
            {wedding.nome_1}{" "}
            <span className="italic font-normal" style={{ color: wedding.cores.primaria }}>
              &amp;
            </span>{" "}
            {wedding.nome_2}
          </h1>
          <p className="text-base sm:text-lg text-white/90">
            {formatWeddingDate(wedding.data)}
            {wedding.hora ? ` • ${wedding.hora}` : ""}
          </p>

          <div className="pt-2 flex justify-center">
            <Countdown date={wedding.data} time={wedding.hora} accentColor={wedding.cores.primaria} />
          </div>

          <div className="pt-4 flex flex-wrap justify-center gap-3">
            <Link
              to={`${base}/confirmar`}
              className="px-6 py-3 rounded-full text-white text-sm font-semibold shadow-md hover:opacity-95 transition"
              style={{ backgroundColor: wedding.cores.primaria }}
            >
              Confirmar Presença
            </Link>
            <Link
              to={`${base}/presentes`}
              className="px-6 py-3 rounded-full bg-white/95 text-stone-900 text-sm font-semibold hover:bg-white transition"
            >
              Ver Lista de Presentes
            </Link>
          </div>
        </div>
      </section>

      {/* Embedded Cover Video (when YouTube/Vimeo is chosen as cover video) */}
      {parsedCoverVideo && (parsedCoverVideo.kind === "youtube" || parsedCoverVideo.kind === "vimeo") && (
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-12">
          <div className="rounded-3xl overflow-hidden shadow-md border border-stone-200 bg-black aspect-video">
            <iframe
              src={parsedCoverVideo.embedUrl}
              title="Vídeo de capa do casamento"
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </section>
      )}

      {/* Mensagem de boas-vindas */}
      {wedding.mensagem_boas_vindas && (
        <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
          <p
            className="text-xs uppercase tracking-[0.24em] font-semibold"
            style={{ color: wedding.cores.primaria }}
          >
            Sejam Bem-Vindos
          </p>
          <h2 className="wedding-heading text-3xl sm:text-4xl font-semibold">
            Um dia inesquecível espera por nós
          </h2>
          <p className="text-base leading-relaxed opacity-85 whitespace-pre-line">
            {wedding.mensagem_boas_vindas}
          </p>
        </section>
      )}

      {/* Transmissão ao vivo */}
      {wedding.transmissao_ativa && wedding.transmissao_url && (
        <section className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 p-6 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold">
                  <Radio className="w-3.5 h-3.5" />
                  Ao Vivo
                </span>
                <h2 className="wedding-heading text-xl sm:text-2xl font-semibold">
                  {wedding.transmissao_titulo || "Transmissão ao vivo da cerimônia"}
                </h2>
              </div>
              <a
                href={wedding.transmissao_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold underline"
                style={{ color: wedding.cores.primaria }}
              >
                Abrir em nova aba
              </a>
            </div>
            {liveEmbed?.embedUrl && (
              <div className="aspect-video rounded-2xl overflow-hidden bg-black">
                <iframe
                  src={liveEmbed.embedUrl}
                  title={wedding.transmissao_titulo || "Transmissão ao vivo"}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Previsão do tempo */}
      {showWeather && (
        <section className="max-w-4xl mx-auto px-4 sm:px-6">
          <WeatherWidget
            city={weatherCity}
            lat={cerimonia?.lat}
            lng={cerimonia?.lng}
            date={wedding.data}
            accentColor={wedding.cores.primaria}
          />
        </section>
      )}

      {/* Enquetes */}
      {bundle.enquetes && bundle.enquetes.length > 0 && (
        <PollsSection
          wedding={wedding}
          polls={bundle.enquetes}
          votes={bundle.enquete_votos ?? []}
          sitePassword={sitePassword}
          onVoted={reloadWedding}
        />
      )}

      {/* Atalhos */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {quickLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-3xl bg-white/95 text-stone-900 border border-stone-200/80 p-6 hover:shadow-md transition flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white"
                  style={{ backgroundColor: wedding.cores.primaria }}
                >
                  <item.icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-base">{item.title}</h3>
                <p className="text-xs opacity-75 leading-relaxed">{item.desc}</p>
              </div>
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold"
                style={{ color: wedding.cores.primaria }}
              >
                Acessar
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
