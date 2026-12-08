import { configuredModels, ProviderResponseError, requestModelJson } from "@/lib/generation-models";
import { parseJsonSafe } from "@/lib/parse-json";
import { buildGiftUserMessage, GIFT_RESPONSE_SCHEMA, GIFT_SYSTEM_PROMPT } from "@/lib/prompts/gift-generation";
import type { GiftGenerationRequest } from "@/lib/schemas/profile";
import { type GiftCandidate, GiftIdeaSchema, selectGiftIdeas } from "@/lib/validate-gifts";

const ATTEMPT_TIMEOUT_MS = 11_000;

type GenerationResult = { kind: "success"; ideas: GiftCandidate[] } | { kind: "no_match" } | { kind: "unavailable" };

export async function generateGiftIdeas(input: GiftGenerationRequest, signal: AbortSignal): Promise<GenerationResult> {
  const models = configuredModels(input.preferredProvider);
  const attempts = models.length === 1 ? [models[0], models[0]] : models;
  const excludedTitles = [
    ...input.alreadySuggestedGiftTitles,
    ...input.rejectedGifts.map(({ title }) => title),
    ...(input.profile.appreciatedGifts ?? []).map(({ title }) => title),
    ...(input.refinement ? [input.refinement.title] : []),
  ];
  const ceiling = input.refinement?.mode === "cheaper"
    ? Math.min(input.profile.budgetMax ?? Infinity, (Math.round(input.refinement.priceMin * 100) - 1) / 100)
    : input.profile.budgetMax;
  if (ceiling !== undefined && ceiling < 0) return { kind: "no_match" };

  let receivedCandidates = false;
  let ideas: GiftCandidate[] = [];
  for (const [index, model] of attempts.entries()) {
    if (signal.aborted) break;
    const started = Date.now();
    const log = (outcome: string, count?: number) => console.info("[gift-generation]", {
      provider: model.provider, model: model.model, attempt: index + 1,
      outcome, count, elapsedMs: Date.now() - started,
    });
    try {
      const keptTitles = ideas.map(({ title }) => title);
      const raw = await requestModelJson(model, {
        system: GIFT_SYSTEM_PROMPT,
        message: buildGiftUserMessage(input, ceiling, keptTitles),
        schema: GIFT_RESPONSE_SCHEMA,
      }, AbortSignal.any([signal, AbortSignal.timeout(ATTEMPT_TIMEOUT_MS)]));
      const parsed = raw ? parseJsonSafe(raw) : null;
      const candidates = parsed && typeof parsed === "object" && "gift_ideas" in parsed ? parsed.gift_ideas : undefined;
      if (!Array.isArray(candidates) || candidates.length > 12) {
        log("invalid_response");
        continue;
      }

      receivedCandidates ||= candidates.length === 0 || candidates.some((candidate) => GiftIdeaSchema.safeParse(candidate).success);
      ideas = selectGiftIdeas({ gift_ideas: [...ideas, ...candidates.slice(0, 12 - ideas.length)] }, input.profile, excludedTitles, ceiling, input.refinement?.mode);
      log(ideas.length ? "valid_ideas" : "no_match", ideas.length);
      if (ideas.length >= 5) break;
    } catch (error) {
      const outcome = error instanceof ProviderResponseError ? `upstream_${error.status}`
        : error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError") ? "timeout" : "request_failed";
      log(outcome);
      if (attempts[index + 1] === model && error instanceof ProviderResponseError && error.status < 500) break;
    }
  }

  if (ideas.length) return { kind: "success", ideas };
  return receivedCandidates ? { kind: "no_match" } : { kind: "unavailable" };
}
