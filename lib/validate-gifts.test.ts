import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE } from "@/lib/default-profile";
import { selectGiftIdeas } from "./validate-gifts";

const gift = {
  emoji: "🥾", category: "Randonnée", title: "Sac à collation pliable",
  reasoning: ["Pratique pour ses pique-niques de randonnée."],
  price: { min: 12, max: 20 }, tags_used: ["Randonnée"], archetype: "objet",
  nextStep: "Cherchez un format lavable.", searchQuery: "sac à collation pliable lavable",
};
const profile = {
  ...DEFAULT_PROFILE,
  interets: [{ id: "1", label: "Randonnée", level: "casual" as const }],
  blacklist: [{ id: "2", label: "Alcool" }],
  budgetMax: 25,
};

describe("Sélection des idées de cadeau", () => {
  it("conserve une idée valide parmi des prix incohérents, des exclusions ou des tags inventés", () => {
    const result = selectGiftIdeas({ gift_ideas: [
      { ...gift, title: "Boîte isotherme", price: { min: 20, max: 26 } },
      { ...gift, title: "Sac étanche", price: { min: 20, max: 10 } },
      { ...gift, title: "Coffret apéritif", nextStep: "Vérifiez la teneur en alcóol." },
      { ...gift, title: "Thermos", tags_used: ["Café"] },
      gift,
      { ...gift, title: "Un sac à collation pliable !" },
    ] }, profile, []);
    expect(result).toEqual([gift]);
  });

  it("écarte les titres déjà vus malgré la ponctuation et la casse", () => {
    expect(selectGiftIdeas({ gift_ideas: [gift] }, profile, ["SAC A COLLATION PLIABLE!"])).toEqual([]);
  });

  it("accepte un portrait sans aucun tag saisi", () => {
    const candidate = { ...gift, tags_used: [] };
    expect(selectGiftIdeas({ gift_ideas: [candidate] }, DEFAULT_PROFILE, [])).toEqual([candidate]);
  });

  it("vérifie la limite affinée et le type réservable", () => {
    expect(selectGiftIdeas({ gift_ideas: [gift] }, profile, [], 18)).toEqual([]);
    expect(selectGiftIdeas({ gift_ideas: [gift] }, profile, [], 25, "bookable")).toEqual([]);
  });
});
