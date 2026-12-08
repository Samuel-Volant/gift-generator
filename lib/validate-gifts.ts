import { z } from "zod";
import type { UserProfile } from "@/types";

export const GIFT_TYPES = ["objet", "experience", "consommable", "savoir", "service"] as const;
export const GIFT_TYPE_LABELS: Record<(typeof GIFT_TYPES)[number], string> = {
  objet: "Objet",
  experience: "Expérience",
  consommable: "Consommable",
  savoir: "Savoir",
  service: "Service",
};

const estimatedPriceSchema = z.object({
  min: z.number().min(0).multipleOf(0.01),
  max: z.number().min(0).multipleOf(0.01),
}).refine(({ min, max }) => min <= max, { message: "Prix incohérent" });

export const GiftIdeaSchema = z.object({
  emoji: z.string().trim().min(1).max(16),
  category: z.string().trim().min(1).max(40),
  title: z.string().trim().min(1).max(100),
  reasoning: z.array(z.string().trim().min(1).max(200)).min(1).max(2),
  price: estimatedPriceSchema,
  tags_used: z.array(z.string().trim().min(1).max(50)).max(2),
  archetype: z.enum(GIFT_TYPES),
  nextStep: z.string().trim().min(1).max(180),
  searchQuery: z.string().trim().min(1).max(140),
});

export type GiftCandidate = z.infer<typeof GiftIdeaSchema>;

export function normalizeGiftText(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function normalizedTitle(title: string) {
  return normalizeGiftText(title).replace(/^(?:l|le|la|les|un|une|des) /, "");
}

export function matchesGiftConstraints(
  gift: GiftCandidate,
  { blacklist }: Pick<UserProfile, "blacklist">,
  ceiling: number | undefined,
) {
  if (ceiling !== undefined && gift.price.max > ceiling) return false;
  const excludedTerms = blacklist.map(({ label }) => normalizeGiftText(label)).filter(Boolean);
  return ![gift.title, gift.category, ...gift.reasoning, gift.nextStep, gift.searchQuery]
    .map((field) => ` ${normalizeGiftText(field)} `)
    .some((field) => excludedTerms.some((term) => field.includes(` ${term} `)));
}

export function selectGiftIdeas(
  raw: unknown,
  profile: UserProfile,
  excludedTitles: string[],
  ceiling = profile.budgetMax,
  mode?: import("@/types").RefinementMode,
): GiftCandidate[] {
  const response = z.object({ gift_ideas: z.array(z.unknown()).max(12) }).safeParse(raw);
  if (!response.success) return [];

  const seen = new Set(excludedTitles.map(normalizedTitle));
  const suppliedTags = new Set([
    ...profile.interets, ...profile.momentDeVie, ...profile.roleGroupe, ...profile.marquesTotem,
    ...profile.projets, ...profile.plaintes,
  ].map(({ label }) => normalizeGiftText(label)));
  const candidates: GiftCandidate[] = [];
  let hasKnowledgeGift = false;

  for (const rawGift of response.data.gift_ideas) {
    const parsed = GiftIdeaSchema.safeParse(rawGift);
    if (!parsed.success) continue;
    const gift = parsed.data;
    const title = normalizedTitle(gift.title);
    if (!title || seen.has(title) || !matchesGiftConstraints(gift, profile, ceiling)) continue;
    if (mode === "bookable" && gift.archetype !== "experience" && gift.archetype !== "service") continue;
    if (gift.archetype === "savoir" && hasKnowledgeGift) continue;

    const tags = gift.tags_used.map(normalizeGiftText);
    if (tags.some((tag) => !suppliedTags.has(tag)) || new Set(tags).size !== tags.length) {
      continue;
    }

    seen.add(title);
    hasKnowledgeGift ||= gift.archetype === "savoir";
    candidates.push(gift);
  }

  return candidates.slice(0, 5);
}

export const GiftIdeaStorageSchema = GiftIdeaSchema.extend({ id: z.string() });
