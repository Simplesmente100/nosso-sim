import { ChevronDown } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

export interface CoupleNavItem {
  to: string;
  label: string;
  end: boolean;
}

interface Props {
  items: CoupleNavItem[];
  primaryColor: string;
  className?: string;
}

const GAP = 16; // gap-4

/**
 * M06: menu do site do casal no computador. Mostra os itens que cabem e coloca o
 * restante em um menu "Mais", sem rolagem horizontal escondida e sem cortar os nomes.
 */
export function CoupleDesktopNav({ items, primaryColor, className = "" }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(items.length);
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();

  useLayoutEffect(() => {
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure) return;

    const compute = () => {
      const available = container.clientWidth;
      const widths = Array.from(measure.querySelectorAll<HTMLElement>("[data-measure-item]")).map(
        (el) => el.getBoundingClientRect().width
      );
      const moreWidth = measure.querySelector<HTMLElement>("[data-measure-more]")?.getBoundingClientRect().width ?? 70;
      const total = widths.reduce((sum, w) => sum + w, 0) + GAP * Math.max(0, widths.length - 1);
      if (total <= available) {
        setVisibleCount(widths.length);
        return;
      }
      let used = moreWidth;
      let count = 0;
      for (const w of widths) {
        const next = used + GAP + w;
        if (next > available) break;
        used = next;
        count += 1;
      }
      setVisibleCount(count);
    };

    compute();
    const observer = new ResizeObserver(compute);
    observer.observe(container);
    document.fonts?.ready.then(compute).catch(() => undefined);
    return () => observer.disconnect();
  }, [items]);

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  const visible = items.slice(0, visibleCount);
  const overflow = items.slice(visibleCount);
  const overflowActive = overflow.some((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  const linkClass = (isActive: boolean) =>
    `py-1 whitespace-nowrap transition border-b-2 ${
      isActive ? "font-semibold" : "border-transparent opacity-75 hover:opacity-100"
    }`;

  return (
    <div ref={containerRef} className={`relative flex-1 min-w-0 ${className}`}>
      {/* Medidor invisível com todos os itens, usado só para calcular o que cabe. */}
      <div
        ref={measureRef}
        aria-hidden="true"
        className="absolute left-0 top-0 flex gap-4 text-sm invisible pointer-events-none whitespace-nowrap"
        style={{ width: "max-content" }}
      >
        {items.map((item) => (
          <span key={item.to} data-measure-item className="py-1 border-b-2 border-transparent">
            {item.label}
          </span>
        ))}
        <span data-measure-more className="py-1 inline-flex items-center gap-1">
          Mais <ChevronDown className="w-3.5 h-3.5" />
        </span>
      </div>

      <nav className="flex items-center justify-end gap-4 text-sm" aria-label="Navegação do casamento">
        {visible.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => linkClass(isActive)}
            style={({ isActive }) => (isActive ? { borderColor: primaryColor, color: primaryColor } : undefined)}
          >
            {item.label}
          </NavLink>
        ))}
        {overflow.length > 0 && (
          <div ref={moreRef} className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              aria-haspopup="true"
              className={`py-1 inline-flex items-center gap-1 whitespace-nowrap border-b-2 cursor-pointer ${
                overflowActive ? "font-semibold" : "border-transparent opacity-75 hover:opacity-100"
              }`}
              style={overflowActive ? { borderColor: primaryColor, color: primaryColor } : undefined}
            >
              Mais
              <ChevronDown className={`w-3.5 h-3.5 transition ${moreOpen ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            {moreOpen && (
              <div className="absolute right-0 top-full mt-2 min-w-48 rounded-2xl border border-stone-200 bg-white shadow-lg py-2 z-40 flex flex-col">
                {overflow.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) =>
                      `px-4 py-2 whitespace-nowrap hover:bg-stone-50 ${isActive ? "font-semibold" : "opacity-80"}`
                    }
                    style={({ isActive }) => (isActive ? { color: primaryColor } : undefined)}
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        )}
      </nav>
    </div>
  );
}
