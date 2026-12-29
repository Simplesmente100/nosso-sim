import { useEffect, useRef } from "react";
import { captchaConfig } from "../utils/fase5";

const cfg = captchaConfig(import.meta.env as unknown as { VITE_CAPTCHA_ENABLED?: string; VITE_TURNSTILE_SITE_KEY?: string });

export const captchaEnabled = cfg.enabled;

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
  }
}

interface TurnstileWidgetProps {
  onToken: (token: string) => void;
}

/**
 * CAPTCHA opcional Cloudflare Turnstile (gratuito), atrás da flag
 * VITE_CAPTCHA_ENABLED=true + VITE_TURNSTILE_SITE_KEY. Desligado por padrão: não renderiza nada.
 * A validação do token no servidor exige ativar a proteção CAPTCHA no Supabase Auth
 * (cadastro/login/recuperação) — ver docs/seguranca.md.
 */
export function TurnstileWidget({ onToken }: TurnstileWidgetProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cfg.enabled || !ref.current) return;
    const render = () => {
      if (ref.current && window.turnstile) {
        ref.current.innerHTML = "";
        window.turnstile.render(ref.current, {
          sitekey: cfg.siteKey,
          language: "pt-BR",
          callback: (token: string) => onToken(token),
          "expired-callback": () => onToken("")
        });
      }
    };
    if (window.turnstile) {
      render();
      return;
    }
    const id = "cf-turnstile-script";
    let script = document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = id;
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", render);
    return () => script?.removeEventListener("load", render);
  }, [onToken]);

  if (!cfg.enabled) return null;
  return <div ref={ref} className="flex justify-center" />;
}
