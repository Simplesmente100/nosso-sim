import { describe, expect, it } from "vitest";
import { normalizeSiteLanguage, tCouple, translateBuiltInPageLabel } from "./coupleI18n";
import { buildContributionsCsv, buildKeepsakeHtml, buildMessagesCsv, serializeFullExportJson } from "./exportData";
import { computeScaledDimensions, formatFileSize, validateGuestImageFile } from "./imageCompress";
import { buildMonogramSvg, deriveMonogramInitials } from "./monogram";
import { createInitialDemoState } from "../services/demoSeed";

describe("Fase 4 — Utilitários", () => {
  it("gera iniciais e SVG de monograma em todos os estilos com escape seguro", () => {
    expect(deriveMonogramInitials("Ana Clara", "Bruno")).toBe("A & B");
    expect(deriveMonogramInitials("Ana", "Bruno", "L & M")).toBe("L & M");

    const svg = buildMonogramSvg({
      initials: "A & B",
      style: "floral",
      primaryColor: "#B08D57",
      dateLabel: "19.06.2027",
    });
    expect(svg).toContain("<svg");
    expect(svg).toContain("A &amp; B");
    expect(svg).toContain("19.06.2027");
  });

  it("valida tipo e tamanho de imagens para o álbum colaborativo e calcula escala", () => {
    expect(validateGuestImageFile({ type: "image/jpeg", size: 200_000 })).toBeNull();
    expect(validateGuestImageFile({ type: "application/pdf", size: 200_000 })).toContain("Formato inválido");
    expect(validateGuestImageFile({ type: "image/png", size: 15 * 1024 * 1024 })).toContain("muito grande");

    expect(computeScaledDimensions(2560, 1280, 1280)).toEqual({ width: 1280, height: 640 });
    expect(computeScaledDimensions(800, 600, 1280)).toEqual({ width: 800, height: 600 });
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(150 * 1024)).toBe("150 KB");
  });

  it("traduz rótulos do site do casal em pt-BR, en e es", () => {
    expect(normalizeSiteLanguage("en")).toBe("en");
    expect(normalizeSiteLanguage("fr")).toBe("pt-BR");
    expect(tCouple("en", "nav_album")).toBe("Guest Album");
    expect(tCouple("es", "nav_gravata")).toBe("Corbata Digital");
    expect(translateBuiltInPageLabel("en", "confirmar", "Confirmar Presença")).toBe("RSVP");
    expect(translateBuiltInPageLabel("pt-BR", "confirmar", "Meu RSVP")).toBe("Meu RSVP");
  });

  it("gera exportações CSV, JSON e HTML imprimível de recordação", () => {
    const state = createInitialDemoState();
    const w = state.weddings[0];
    const exportPayload = {
      versao: "1.0",
      exportado_em: new Date().toISOString(),
      casamento: w,
      eventos: state.events,
      linha_tempo: state.timelineItems,
      fotos: state.photos,
      fotos_convidados: state.guestPhotos,
      padrinhos: state.padrinhos,
      paginas_extras: state.extraPages,
      convidados: state.guests,
      confirmacoes: state.rsvps,
      presentes: state.gifts,
      contribuicoes: state.contributions,
      gravata_contribuicoes: state.gravataContributions,
      lojas_externas: state.externalStores,
      recados: state.messages,
      checklist: state.checklist,
      orcamento: state.budgetItems,
      enquetes: state.polls,
      enquete_votos: state.pollVotes,
    };

    const json = serializeFullExportJson(exportPayload);
    expect(JSON.parse(json).casamento.slug).toBe(w.slug);

    const html = buildKeepsakeHtml(exportPayload);
    expect(html).toContain("Livro de Recados");
    expect(html).toContain("Cronograma do Grande Dia");
    expect(html).toContain("window.print()");

    const msgCsv = buildMessagesCsv(state.messages);
    expect(msgCsv).toContain("Autor");

    const contribCsv = buildContributionsCsv(state.contributions, state.gravataContributions);
    expect(contribCsv).toContain("Gravata Digital");
  });
});
