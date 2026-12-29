import { describe, expect, it } from "vitest";
import { exportGuestsCsv, exportRsvpsCsv, matchGuestQuery, parseGuestsCsv } from "../utils/guestCsv";
import { parseMusicEmbed, parseVideoEmbed } from "../utils/media";
import { getNormalizedPagesConfig, movePageInConfig } from "../utils/pagesConfig";
import type { Guest } from "../types/wedding";

describe("guestCsv", () => {
  it("importa CSV com ponto-e-vírgula, BOM UTF-8 e cabeçalhos em português", () => {
    const csv =
      "\uFEFFNome;Família;Telefone;E-mail;Máx_Pessoas;Código\n" +
      "Família Silva;Família da Noiva;(85) 99999-0001;silva@ex.com;4;SILVA01\n" +
      '"João, Maria";Amigos;(85) 99999-0002;;2;AMIGO2\n' +
      ";;;;;\n";
    const { guests, skipped } = parseGuestsCsv(csv);
    expect(guests).toHaveLength(2);
    expect(skipped).toBe(1);
    expect(guests[0]).toEqual({
      nome: "Família Silva",
      familia_grupo: "Família da Noiva",
      telefone: "(85) 99999-0001",
      email: "silva@ex.com",
      max_pessoas: 4,
      codigo: "SILVA01"
    });
    expect(guests[1].nome).toBe("João, Maria");
    expect(guests[1].max_pessoas).toBe(2);
  });

  it("importa CSV com vírgula e sem cabeçalho", () => {
    const csv = "Ana Paula,Trabalho,85988887777,ana@ex.com,3,ANA3";
    const { guests } = parseGuestsCsv(csv);
    expect(guests).toHaveLength(1);
    expect(guests[0].nome).toBe("Ana Paula");
    expect(guests[0].max_pessoas).toBe(3);
  });

  it("faz busca de convidado sem sensibilidade a acentos e exige 3+ caracteres", () => {
    const guests: Guest[] = [
      {
        id: "g1",
        casamento_id: "w1",
        nome: "José Araújo",
        familia_grupo: "Família do Noivo",
        telefone: "",
        email: "",
        max_pessoas: 3,
        codigo: "JOSE99",
        status: "pendente",
        criado_em: ""
      }
    ];
    expect(matchGuestQuery(guests, "jo")).toHaveLength(0);
    expect(matchGuestQuery(guests, "araujo")).toHaveLength(1);
    expect(matchGuestQuery(guests, "jose99")).toHaveLength(1);
  });

  it("exporta CSV de convidados e confirmações com campos extras", () => {
    const csvG = exportGuestsCsv([
      {
        id: "g1",
        casamento_id: "w1",
        nome: "Ana",
        familia_grupo: "Amigos",
        telefone: "85999",
        email: "a@b.com",
        max_pessoas: 2,
        codigo: "A1",
        status: "confirmado",
        criado_em: ""
      }
    ]);
    expect(csvG).toContain('"Família/Grupo"');
    expect(csvG).toContain('"confirmado"');

    const csvR = exportRsvpsCsv(
      [
        {
          id: "r1",
          casamento_id: "w1",
          nome: "Ana",
          vai_comparecer: true,
          adultos: 2,
          criancas: 0,
          contato: "85999",
          observacoes: "",
          respostas_extras: { dieta: "Vegana" },
          criado_em: ""
        }
      ],
      [{ id: "dieta", label: "Dieta", tipo: "texto", obrigatorio: false }]
    );
    expect(csvR).toContain('"Dieta"');
    expect(csvR).toContain('"Vegana"');
  });
});

describe("media embeds", () => {
  it("reconhece YouTube, youtu.be, Vimeo e MP4", () => {
    expect(parseVideoEmbed("https://www.youtube.com/watch?v=abc123")?.embedUrl).toBe(
      "https://www.youtube.com/embed/abc123?rel=0"
    );
    expect(parseVideoEmbed("https://youtu.be/xyz987")?.kind).toBe("youtube");
    expect(parseVideoEmbed("https://vimeo.com/123456789")?.embedUrl).toBe(
      "https://player.vimeo.com/video/123456789"
    );
    expect(parseVideoEmbed("https://cdn.exemplo.com/capa.mp4")?.kind).toBe("direct-video");
  });

  it("reconhece Spotify e áudio MP3", () => {
    expect(parseMusicEmbed("https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT")?.kind).toBe("spotify");
    expect(parseMusicEmbed("https://cdn.exemplo.com/musica.mp3")?.kind).toBe("direct-audio");
  });
});

describe("pagesConfig", () => {
  it("normaliza, mantém Início sempre visível e reordena páginas", () => {
    const normalized = getNormalizedPagesConfig([
      { key: "inicio", label: "Home", visivel: false, ordem: 5 }
    ]);
    const inicio = normalized.find((p) => p.key === "inicio");
    expect(inicio?.visivel).toBe(true);
    expect(inicio?.label).toBe("Home");

    const moved = movePageInConfig(normalized, "historia", "up");
    expect(moved[0].key).toBe("historia");
  });
});
