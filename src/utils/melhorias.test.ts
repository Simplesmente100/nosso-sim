import { describe, expect, it } from "vitest";
import { canShowWeather, hasEventLocation, publicEventLocal, resolveWeatherCity } from "./eventLocation";
import { LocalDataService } from "../services/localDataService";

describe("M04: clima só com local real", () => {
  it("não usa a cidade padrão do PIX 'Brasil' (que virava Brasília)", () => {
    const wedding = { clima_cidade: "", clima_ativo: true };
    const evento = { local: "Local a definir", endereco: "" };
    expect(resolveWeatherCity(wedding, evento)).toBe("");
    expect(canShowWeather(wedding, evento)).toBe(false);
    expect(canShowWeather(wedding, null)).toBe(false);
  });

  it("usa a cidade do clima ou o endereço do evento quando informados", () => {
    expect(resolveWeatherCity({ clima_cidade: "Fortaleza" }, null)).toBe("Fortaleza");
    expect(resolveWeatherCity({ clima_cidade: "" }, { local: "Local a definir", endereco: "Rua A, Recife" })).toBe("Rua A, Recife");
    expect(resolveWeatherCity({ clima_cidade: "" }, { local: "Igreja Matriz", endereco: "" })).toBe("Igreja Matriz");
    expect(canShowWeather({ clima_cidade: "", clima_ativo: true }, { local: "", endereco: "", lat: -3.7, lng: -38.5 })).toBe(true);
    expect(canShowWeather({ clima_cidade: "Fortaleza", clima_ativo: false }, null)).toBe(false);
  });
});

describe("M05: local a definir", () => {
  it("esconde o placeholder e os mapas sem endereço", () => {
    expect(publicEventLocal({ local: "Local a definir" })).toBe("");
    expect(hasEventLocation({ local: "Local a definir", endereco: "", mapa_url: "" })).toBe(false);
    expect(hasEventLocation({ local: "Local a definir", endereco: "Rua B", mapa_url: "" })).toBe(true);
    expect(hasEventLocation({ local: "Espaço Villa", endereco: "", mapa_url: "" })).toBe(true);
  });
});

describe("M03: site novo nasce como rascunho", () => {
  it("cria o casamento despublicado no modo demonstração", async () => {
    const svc = new LocalDataService();
    const user = await svc.signUp("rascunho-teste@exemplo.com", "senha123", "Rascunho Teste");
    const wedding = await svc.createWedding(user.id, {
      slug: "rascunho-teste",
      nome_1: "Lia",
      nome_2: "Caio",
      data: "2027-10-10"
    });
    expect(wedding.publicado).toBe(false);
  });
});
