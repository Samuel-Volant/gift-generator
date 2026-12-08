import { describe, expect, it } from "vitest";
import { loadEnvConfig } from "@next/env";
import { DEFAULT_PROFILE } from "@/lib/default-profile";
import { POST } from "@/app/api/generate-gifts/route";
import { GiftGenerationRequestSchema } from "@/lib/schemas/profile";
import { GiftIdeaStorageSchema, normalizeGiftText } from "@/lib/validate-gifts";
import type { GiftGenerationRequest } from "@/lib/schemas/profile";
import type { GiftIdea, UserProfile } from "@/types";

const PROFILES: Array<{ name: string; profile: UserProfile }> = [
  {
    name: "petit budget",
    profile: {
      age: 22, genre: "femme", relation: "ami",
      pragmatiqueSentimental: 2, routineOriginalite: 3, calmeEnergie: 3, serieuxFun: 4, objetExperience: 3,
      interets: [{ id: "1", label: "Cinéma", level: "casual" }],
      momentDeVie: [], roleGroupe: [], marquesTotem: [],
      profilAcheteur: "econome", projets: [], plaintes: [],
      blacklist: [], budget: "petit", budgetMax: 15, intention: "fun",
    },
  },
  {
    name: "blacklist alcool",
    profile: {
      age: 35, genre: "homme", relation: "collegue",
      pragmatiqueSentimental: 3, routineOriginalite: 3, calmeEnergie: 3, serieuxFun: 3, objetExperience: 3,
      interets: [{ id: "1", label: "Cuisine", level: "expert" }],
      momentDeVie: [], roleGroupe: [], marquesTotem: [],
      profilAcheteur: "reflechi", projets: [], plaintes: [],
      blacklist: [{ id: "b1", label: "Alcool" }, { id: "b2", label: "Vin" }],
      budget: "moyen", intention: "utile",
    },
  },
  {
    name: "expert cuisine",
    profile: {
      age: 42, genre: "homme", relation: "partenaire",
      pragmatiqueSentimental: 2, routineOriginalite: 4, calmeEnergie: 3, serieuxFun: 2, objetExperience: 4,
      interets: [{ id: "1", label: "Cuisine", level: "expert" }, { id: "2", label: "Oenologie", level: "expert" }],
      momentDeVie: [{ id: "v1", label: "Achats" }],
      roleGroupe: [], marquesTotem: [{ id: "m1", label: "Le Creuset" }],
      profilAcheteur: "reflechi", projets: [], plaintes: [],
      blacklist: [], budget: "eleve", intention: "wow",
    },
  },
  {
    name: "senior familiale",
    profile: {
      age: 65, genre: "femme", relation: "famille",
      pragmatiqueSentimental: 4, routineOriginalite: 2, calmeEnergie: 2, serieuxFun: 3, objetExperience: 3,
      interets: [{ id: "1", label: "Jardinage", level: "expert" }],
      momentDeVie: [{ id: "v1", label: "Retraite" }],
      roleGroupe: [], marquesTotem: [],
      profilAcheteur: "reflechi", projets: [{ id: "p1", label: "Jardin" }],
      plaintes: [], blacklist: [], budget: "moyen", intention: "emouvoir",
    },
  },
  {
    name: "ado geek",
    profile: {
      age: 15, genre: "non-binaire", relation: "ami",
      pragmatiqueSentimental: 2, routineOriginalite: 5, calmeEnergie: 4, serieuxFun: 5, objetExperience: 2,
      interets: [{ id: "1", label: "Jeux vidéo", level: "expert" }, { id: "2", label: "Manga", level: "casual" }],
      momentDeVie: [], roleGroupe: [], marquesTotem: [{ id: "m1", label: "Nintendo" }],
      profilAcheteur: "impulsif", projets: [], plaintes: [],
      blacklist: [{ id: "b1", label: "Livres scolaires" }],
      budget: "petit", intention: "fun",
    },
  },
  {
    name: "premium experience",
    profile: {
      age: 38, genre: "homme", relation: "partenaire",
      pragmatiqueSentimental: 4, routineOriginalite: 4, calmeEnergie: 3, serieuxFun: 3, objetExperience: 5,
      interets: [{ id: "1", label: "Voyage", level: "expert" }, { id: "2", label: "Gastronomie", level: "casual" }],
      momentDeVie: [{ id: "v1", label: "Évolution pro" }],
      roleGroupe: [], marquesTotem: [],
      profilAcheteur: "early-adopter", projets: [], plaintes: [],
      blacklist: [], budget: "premium", intention: "wow",
    },
  },
  {
    name: "minimaliste zen",
    profile: {
      age: 30, genre: "femme", relation: "ami",
      pragmatiqueSentimental: 5, routineOriginalite: 2, calmeEnergie: 1, serieuxFun: 2, objetExperience: 4,
      interets: [{ id: "1", label: "Yoga", level: "expert" }, { id: "2", label: "Méditation", level: "expert" }],
      momentDeVie: [], roleGroupe: [], marquesTotem: [],
      profilAcheteur: "econome", projets: [], plaintes: [],
      blacklist: [{ id: "b1", label: "Bruit" }, { id: "b2", label: "Stress" }],
      budget: "moyen", intention: "apprendre",
    },
  },
  {
    name: "famille nombreuse",
    profile: {
      age: 40, genre: "homme", relation: "famille",
      pragmatiqueSentimental: 3, routineOriginalite: 3, calmeEnergie: 4, serieuxFun: 3, objetExperience: 3,
      interets: [{ id: "1", label: "Sport", level: "casual" }, { id: "2", label: "Bricolage", level: "expert" }],
      momentDeVie: [{ id: "v1", label: "Parentalité" }],
      roleGroupe: [], marquesTotem: [],
      profilAcheteur: "econome", projets: [{ id: "p1", label: "Rénovation" }],
      plaintes: [], blacklist: [], budget: "moyen", intention: "utile",
    },
  },
  {
    name: "artistique créatif",
    profile: {
      age: 28, genre: "non-binaire", relation: "ami",
      pragmatiqueSentimental: 3, routineOriginalite: 5, calmeEnergie: 3, serieuxFun: 3, objetExperience: 4,
      interets: [{ id: "1", label: "Peinture", level: "expert" }, { id: "2", label: "Photographie", level: "casual" }],
      momentDeVie: [], roleGroupe: [], marquesTotem: [],
      profilAcheteur: "early-adopter", projets: [{ id: "p1", label: "Expo" }],
      plaintes: [], blacklist: [{ id: "b1", label: "Artificialisation" }],
      budget: "eleve", intention: "emouvoir",
    },
  },
  {
    name: "connaissance distante",
    profile: {
      age: 50, genre: "femme", relation: "connaissance",
      pragmatiqueSentimental: 3, routineOriginalite: 3, calmeEnergie: 3, serieuxFun: 3, objetExperience: 3,
      interets: [],
      momentDeVie: [], roleGroupe: [], marquesTotem: [],
      profilAcheteur: "ne-se-prononce-pas", projets: [], plaintes: [],
      blacklist: [], budget: "ne-se-prononce-pas", intention: "ne-se-prononce-pas",
    },
  },
];

const deadline = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(Date.now() + 86_400_000);
const smokeProfile: UserProfile = {
  ...DEFAULT_PROFILE,
  relation: "ami", occasion: "Anniversaire", city: "Lyon", budgetMax: 25,
  projets: [{ id: "pique-niques", label: "Préparer des pique-niques de randonnée" }],
  appreciatedGifts: [{ title: "Couverts pliants", why: "Il a apprécié de gagner de la place dans son sac." }],
  interets: [{ id: "cuisine", label: "Cuisine", level: "expert" }, { id: "rando", label: "Randonnée", level: "casual" }],
  blacklist: [{ id: "alcool", label: "Alcool" }],
};
const profiles = [
  { name: "portrait cuisine et randonnée", profile: smokeProfile },
  ...PROFILES,
  { name: "cadeau à offrir demain", profile: { ...smokeProfile, city: "Nantes", giftDate: deadline, budgetMax: 15 } },
];

const url = process.env.GIFT_EVAL_URL;
const enabled = Boolean(url || process.env.GIFT_EVAL_LOCAL === "1");
const smokeOnly = process.env.GIFT_SMOKE_ONLY === "1";
if (enabled && !url) {
  loadEnvConfig(process.cwd(), true);
  if (process.env.GIFT_EVAL_PROVIDER === "google") delete process.env.GROQ_API_KEY;
  if (process.env.GIFT_EVAL_PROVIDER === "groq") delete process.env.GEMINI_API_KEY;
}
let caseNumber = 0;

async function requestGifts(input: GiftGenerationRequest) {
  const started = Date.now();
  const request = new Request(new URL("/api/generate-gifts", url || "http://localhost"), {
    method: "POST",
    headers: { "content-type": "application/json", ...(!url ? { "x-forwarded-for": `eval-${caseNumber++}` } : {}) },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(28_000),
  });
  const response = url ? await fetch(request) : await POST(request);
  const durationMs = Date.now() - started;
  const data = await response.json().catch(() => null);
  expect(response.status, data?.error ?? `HTTP ${response.status} après ${durationMs} ms`).toBe(200);

  const ideas: GiftIdea[] = GiftIdeaStorageSchema.array().min(1).max(5).parse(data.gift_ideas);
  const history = new Set([
    ...input.alreadySuggestedGiftTitles,
    ...input.rejectedGifts.map(({ title }) => title),
  ].map(normalizeGiftText));
  const titles = ideas.map(({ title }) => normalizeGiftText(title));
  expect(new Set(titles).size).toBe(ideas.length);
  for (const title of titles) expect(history.has(title)).toBe(false);

  for (const gift of ideas) {
    if (input.profile.budgetMax !== undefined) expect(gift.price.max).toBeLessThanOrEqual(input.profile.budgetMax);
    const text = normalizeGiftText([gift.title, ...gift.reasoning, gift.searchQuery].join(" "));
    for (const { label } of input.profile.blacklist) {
      expect(` ${text} `).not.toContain(` ${normalizeGiftText(label)} `);
    }
  }

  return { ideas, durationMs, types: new Set(ideas.map(({ archetype }) => archetype)).size };
}

// Le contrôle HTTP est limité à un profil pour respecter le quota public de l'application.
describe.skipIf(!enabled)("Évaluation sur des générations réelles", () => {
  for (const { name, profile } of (smokeOnly || url ? profiles.slice(0, 1) : profiles)) {
    it(name, async () => {
      const result = await requestGifts(GiftGenerationRequestSchema.parse({ profile }));
      console.info(JSON.stringify({ scenario: name, ...result }));
    }, 35_000);
  }

  it.skipIf(smokeOnly || Boolean(url))("relance après un rejet pour cadeau déjà possédé", async () => {
    const first = await requestGifts(GiftGenerationRequestSchema.parse({ profile: smokeProfile }));
    const result = await requestGifts(GiftGenerationRequestSchema.parse({
      profile: smokeProfile,
      alreadySuggestedGiftTitles: first.ideas.map(({ title }) => title),
      rejectedGifts: [{ title: first.ideas[0].title, reason: "already_owned", comment: "Il possède déjà un équipement pour le même usage." }],
    }));
    console.info(JSON.stringify({ scenario: "relance après rejet", ...result }));
  }, 65_000);
});
