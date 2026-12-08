import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE } from "@/lib/default-profile";
import { GiftGenerationRequestSchema } from "@/lib/schemas/profile";
import { buildGiftUserMessage } from "./gift-generation";

describe("Portrait transmis aux modèles", () => {
  it("transmet le contexte concret et les retours du destinataire", () => {
    const input = GiftGenerationRequestSchema.parse({
      profile: {
        ...DEFAULT_PROFILE, city: "Tours",
        occasion: "Anniversaire", giftDate: "2026-12-09",
        appreciatedGifts: [{ title: "Sac de pique-nique", why: "Aimait le format <pliable>" }],
        interets: [{ id: "r", label: "Randonnée", level: "expert" }],
        budget: "premium", budgetMax: 25, blacklist: [{ id: "a", label: "Alcool" }],
      },
      rejectedGifts: [{ title: "Dégustation", reason: "too_expensive", comment: "Préférerait une activité à deux & en plein air." }],
      favoriteTitles: ["Mélanges d'épices"],
    });
    const message = buildGiftUserMessage(input);
    expect(message).toContain("<cadeauxDejaApprecies>");
    expect(message).toContain("<ceQuiAPlu>Aimait le format &lt;pliable&gt;</ceQuiAPlu>");
    expect(message).toContain('<interet niveau="expert">Randonnée');
    expect(message).toContain("2026-12-09");
    expect(message).toContain("<titre>Dégustation</titre><motif>Trop cher</motif>");
    expect(message).toContain("<precision>Préférerait une activité à deux &amp; en plein air.</precision>");
    expect(message).toContain("Mélanges d&apos;épices");
    expect(message).toContain("25 €");
    expect(message).toContain("<exclusions>Alcool</exclusions>");
    expect(message).not.toContain("300");
  });

  it("transmet une précision même sans motif prédéfini", () => {
    const message = buildGiftUserMessage(GiftGenerationRequestSchema.parse({
      profile: DEFAULT_PROFILE,
      rejectedGifts: [{ title: "Cours de poterie", comment: "Elle préfère offrir ses week-ends à sa famille." }],
    }));
    expect(message).toContain("<ideeRejetee><titre>Cours de poterie</titre><precision>Elle préfère offrir ses week-ends à sa famille.</precision>");
  });

  it("omet les détails et préférences inconnus", () => {
    const message = buildGiftUserMessage(GiftGenerationRequestSchema.parse({ profile: DEFAULT_PROFILE }));
    expect(message).not.toMatch(/<(age|genre|relation|preferences)>/);
  });
});
