import { describe, expect, it } from "vitest";
import { buildWhatsAppShareUrl, formatShortDate, slugify } from "./format";

describe("format utilities", () => {
  it("slugifies Portuguese couple names cleanly", () => {
    expect(slugify("Ana Cláudia & João Pedro")).toBe("ana-claudia-joao-pedro");
    expect(slugify("  Maria e José  ")).toBe("maria-e-jose");
  });

  it("formats ISO dates to DD/MM/YYYY", () => {
    expect(formatShortDate("2027-06-19")).toBe("19/06/2027");
  });

  it("builds WhatsApp share link with encoded text", () => {
    const url = buildWhatsAppShareUrl("Venha celebrar conosco!");
    expect(url).toBe("https://wa.me/?text=Venha%20celebrar%20conosco!");
  });
});
