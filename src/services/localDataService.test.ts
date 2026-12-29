import { describe, expect, it } from "vitest";
import { DEMO_WEDDING_ID, DEMO_WEDDING_SLUG } from "./demoSeed";
import { LocalDataService } from "./localDataService";

describe("LocalDataService (demo mode)", () => {
  it("loads the pre-seeded demo couple Ana Clara & Bruno", async () => {
    const svc = new LocalDataService();
    const wedding = await svc.getWeddingBySlug(DEMO_WEDDING_SLUG);
    expect(wedding).not.toBeNull();
    expect(wedding?.nome_1).toBe("Ana Clara");
    expect(wedding?.nome_2).toBe("Bruno");

    const [events, photos, gifts, approvedMsgs, rsvps] = await Promise.all([
      svc.getEvents(DEMO_WEDDING_ID),
      svc.getPhotos(DEMO_WEDDING_ID),
      svc.getGifts(DEMO_WEDDING_ID),
      svc.getApprovedMessages(DEMO_WEDDING_ID),
      svc.getRsvps(DEMO_WEDDING_ID)
    ]);

    expect(events.length).toBeGreaterThanOrEqual(2);
    expect(photos.length).toBeGreaterThanOrEqual(4);
    expect(gifts.length).toBeGreaterThanOrEqual(5);
    expect(approvedMsgs.length).toBeGreaterThanOrEqual(2);
    expect(rsvps.length).toBeGreaterThanOrEqual(3);
  });
});
