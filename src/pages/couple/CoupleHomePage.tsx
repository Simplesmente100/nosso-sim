import { ArrowRight, CalendarCheck2, Gift, MapPin, MessageSquareHeart } from "lucide-react";
import { Link } from "react-router-dom";
import { Countdown } from "../../components/Countdown";
import { formatWeddingDate } from "../../utils/format";
import { useCouple } from "./CoupleLayout";

export function CoupleHomePage() {
  const { wedding } = useCouple();
  const base = `/casal/${wedding.slug}`;

  const quickLinks = [
    {
      to: `${base}/confirmar`,
      icon: CalendarCheck2,
      title: "Confirmar Presença",
      desc: "Avise se você vai celebrar esse dia conosco."
    },
    {
      to: `${base}/presentes`,
      icon: Gift,
      title: "Lista de Presentes",
      desc: "Presenteie os noivos via PIX direto, com recado especial."
    },
    {
      to: `${base}/evento`,
      icon: MapPin,
      title: "Cerimônia & Festa",
      desc: "Endereços, mapa, dress code e dicas de hospedagem."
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
      <section className="relative min-h-[70vh] flex items-center justify-center text-center px-4 py-16 overflow-hidden">
        {wedding.capa_url && (
          <img
            src={wedding.capa_url}
            alt={`${wedding.nome_1} e ${wedding.nome_2}`}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-black/45" />

        <div className="relative z-10 max-w-2xl mx-auto text-white space-y-6">
          <p className="text-xs sm:text-sm uppercase tracking-[0.28em] text-white/90">
            Vamos nos casar
          </p>
          <h1 className="wedding-heading text-5xl sm:text-6xl lg:text-7xl font-semibold leading-tight">
            {wedding.nome_1} &amp; {wedding.nome_2}
          </h1>
          <p className="text-base sm:text-lg tracking-wide text-white/95">
            {formatWeddingDate(wedding.data)} {wedding.hora ? `• às ${wedding.hora}` : ""}
          </p>

          <div className="pt-2">
            <Countdown
              date={wedding.data}
              time={wedding.hora}
              accentColor={wedding.cores.primaria}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <Link
              to={`${base}/confirmar`}
              className="px-6 py-3 rounded-full text-white font-medium text-sm shadow-lg transition hover:opacity-95"
              style={{ backgroundColor: wedding.cores.primaria }}
            >
              Confirmar presença
            </Link>
            <Link
              to={`${base}/presentes`}
              className="px-6 py-3 rounded-full bg-white/95 text-stone-900 font-medium text-sm shadow-lg hover:bg-white transition"
            >
              Ver lista de presentes
            </Link>
          </div>
        </div>
      </section>

      {/* Welcome */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p
          className="text-xs uppercase tracking-[0.24em] font-semibold"
          style={{ color: wedding.cores.primaria }}
        >
          Sejam bem-vindos
        </p>
        <h2 className="wedding-heading text-3xl sm:text-4xl font-semibold">
          Nossa celebração começa aqui
        </h2>
        <p className="text-base sm:text-lg opacity-85 leading-relaxed whitespace-pre-line">
          {wedding.mensagem_boas_vindas}
        </p>
      </section>

      {/* Quick cards */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-3xl bg-white/90 border border-stone-200/80 p-6 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                  style={{ backgroundColor: wedding.cores.primaria }}
                >
                  <item.icon className="w-5 h-5" />
                </div>
                <h3 className="wedding-heading text-xl font-semibold">{item.title}</h3>
                <p className="text-sm opacity-75 leading-relaxed">{item.desc}</p>
              </div>
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider group-hover:translate-x-0.5 transition"
                style={{ color: wedding.cores.primaria }}
              >
                Acessar <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Story preview */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-8">
        <div className="rounded-3xl bg-white/90 border border-stone-200/80 p-8 sm:p-12 text-center space-y-5 shadow-xs">
          <p
            className="text-xs uppercase tracking-[0.24em] font-semibold"
            style={{ color: wedding.cores.primaria }}
          >
            Nossa História
          </p>
          <h2 className="wedding-heading text-3xl sm:text-4xl font-semibold">
            {wedding.historia_titulo}
          </h2>
          <p className="text-sm sm:text-base opacity-85 leading-relaxed whitespace-pre-line max-w-2xl mx-auto">
            {wedding.historia_texto}
          </p>
          <div className="pt-2">
            <Link
              to={`${base}/fotos`}
              className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4"
              style={{ color: wedding.cores.primaria }}
            >
              Ver galeria de fotos <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
