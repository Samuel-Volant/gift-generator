import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE } from "@/lib/default-profile";
import { GiftGenerationRequestSchema } from "@/lib/schemas/profile";
import { buildGiftUserMessage } from "./gift-generation";

describe("Portrait transmis aux modèles", () => {
  it("transmet le contexte concret et les retours du destinataire", () => {
    const input = GiftGenerationRequestSchema.parse({
      profile: {
        ...DEFAULT_PROFILE, personalDetail: "Aime les <pique-niques>", city: "Tours",
        occasion: "Anniversaire", giftDate: "2026-12-09", alreadyOwns: "Un thermos",
        interets: [{ id: "r", label: "Randonnée", level: "expert" }],
        budget: "premium", budgetMax: 25, blacklist: [{ id: "a", label: "Alcool" }],
      },
      rejectedGifts: [{ title: "Dégustation", reason: "too_expensive" }],
      favoriteTitles: ["Mélanges d'épices"],
    });
    const message = buildGiftUserMessage(input);
    expect(message).toContain("Aime les &lt;pique-niques&gt;");
    expect(message).toContain('<interet niveau="expert">Randonnée');
    expect(message).toContain("2026-12-09");
    expect(message).toContain("Un thermos");
    expect(message).toContain("Dégustation — Trop cher");
    expect(message).toContain("Mélanges d&apos;épices");
    expect(message).toContain("25 €");
    expect(message).toContain("<exclusions>Alcool</exclusions>");
    expect(message).not.toContain("300");
  });

  it("omet les détails et préférences inconnus", () => {
    const message = buildGiftUserMessage(GiftGenerationRequestSchema.parse({ profile: DEFAULT_PROFILE }));
    expect(message).not.toMatch(/<(age|genre|relation|preferences)>/);
  });
});
