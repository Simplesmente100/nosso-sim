import { describe, expect, it } from "vitest";
import { rebaseSampleAssets } from "./sampleAssets";

describe("imagens do site exemplo", () => {
  const data = JSON.stringify({
    capa_url: "/exemplo/capa.svg",
    fotos: [{ url: "/exemplo/galeria-1.svg" }],
    externas: ["https://example.com/exemplo/capa.svg", "https://example.com/foto.jpg"],
    mensagem: "Veja /exemplo/capa.svg"
  });

  it("usa o subcaminho do GitHub Pages", () => {
    const result = JSON.parse(rebaseSampleAssets(data, "/nosso-sim/"));
    expect(result.capa_url).toBe("/nosso-sim/exemplo/capa.svg");
    expect(result.fotos[0].url).toBe("/nosso-sim/exemplo/galeria-1.svg");
    expect(result.externas).toEqual(JSON.parse(data).externas);
    expect(result.mensagem).toBe("Veja /exemplo/capa.svg");
  });

  it("mantém os caminhos quando o site está na raiz", () => {
    expect(rebaseSampleAssets(data, "/")).toBe(data);
  });
});
