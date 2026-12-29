import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

declare const process: { env: Record<string, string | undefined>; cwd(): string };

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const configuredBase = (process.env.VITE_BASE || env.VITE_BASE || "").trim();
  const defaultBase = process.env.NETLIFY === "true" ? "/" : "/nosso-sim/";
  let base = configuredBase || defaultBase;
  if (!base.endsWith("/")) base += "/";

  return {
    base,
    plugins: [react(), tailwindcss()],
    test: {
      environment: "node",
      include: ["src/**/*.test.ts"]
    }
  };
});
