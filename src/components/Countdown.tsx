import { useEffect, useState } from "react";

interface CountdownProps {
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  accentColor: string;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function computeTimeLeft(dateStr: string, timeStr = "16:00"): TimeLeft {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = (timeStr || "16:00").split(":").map(Number);
  if (!y || !m || !d) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false };
  }
  const target = new Date(y, m - 1, d, hh || 16, mm || 0, 0).getTime();
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isPast: false };
}

export function Countdown({ date, time, accentColor }: CountdownProps) {
  const [left, setLeft] = useState<TimeLeft>(() => computeTimeLeft(date, time));

  useEffect(() => {
    setLeft(computeTimeLeft(date, time));
    const id = window.setInterval(() => {
      setLeft(computeTimeLeft(date, time));
    }, 1000);
    return () => window.clearInterval(id);
  }, [date, time]);

  if (left.isPast) {
    return (
      <div className="text-center py-4">
        <p className="wedding-heading text-2xl italic" style={{ color: accentColor }}>
          O grande dia chegou!
        </p>
      </div>
    );
  }

  const blocks = [
    { label: "Dias", value: left.days },
    { label: "Horas", value: left.hours },
    { label: "Minutos", value: left.minutes },
    { label: "Segundos", value: left.seconds }
  ];

  return (
    <div className="grid grid-cols-4 gap-3 sm:gap-5 max-w-md mx-auto" aria-label="Contagem regressiva">
      {blocks.map((b) => (
        <div
          key={b.label}
          className="rounded-2xl bg-white/90 backdrop-blur border border-stone-200/80 py-3 px-2 sm:py-4 text-center shadow-sm"
        >
          <div
            className="wedding-heading text-2xl sm:text-4xl font-semibold tabular-nums"
            style={{ color: accentColor }}
          >
            {String(b.value).padStart(2, "0")}
          </div>
          <div className="text-[11px] sm:text-xs uppercase tracking-widest text-stone-500 mt-1">
            {b.label}
          </div>
        </div>
      ))}
    </div>
  );
}
