import { NextResponse } from "next/server";
import { z } from "zod";
import { configuredModels, requestModelJson } from "@/lib/generation-models";
import { parseJsonSafe } from "@/lib/parse-json";
import { TAG_SUGGESTION_JSON_SCHEMA, buildTagSuggestionPrompt } from "@/lib/prompts/tag-suggestion";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const inputSchema = z.object({
  currentTags: z.array(z.union([z.string().max(50), z.object({ label: z.string().max(50) })])).max(20).default([]),
  ignoredTags: z.array(z.string().max(50)).max(20).default([]),
  sliders: z.record(z.string(), z.number().min(1).max(5)).optional(),
  preferredProvider: z.enum(["google", "groq"]).optional(),
});
const resultSchema = z.object({ suggested_tags: z.array(z.string().trim().min(1).max(50)).min(1).max(10) });

export async function POST(req: Request) {
  const limit = rateLimit(`tags:${getClientIp(req)}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Trop de demandes d’inspiration. Réessayez dans un instant." }, { status: 429 });
  }

  const input = inputSchema.safeParse(await req.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Les critères sont invalides." }, { status: 400 });
  const { currentTags, ignoredTags, sliders, preferredProvider } = input.data;
  const message = buildTagSuggestionPrompt({
    tagLabels: currentTags.map((tag) => typeof tag === "string" ? tag : tag.label),
    ignoredLabels: ignoredTags, sliders,
  });

  for (const model of configuredModels(preferredProvider)) {
    if (req.signal.aborted) break;
    try {
      const raw = await requestModelJson(model, {
        system: "Propose des centres d’intérêt en français au format JSON demandé.",
        message, schema: TAG_SUGGESTION_JSON_SCHEMA,
      }, AbortSignal.any([req.signal, AbortSignal.timeout(8_000)]));
      const result = resultSchema.safeParse(raw ? parseJsonSafe(raw) : null);
      if (result.success) return NextResponse.json(result.data);
    } catch {
      console.info("[suggest-tags] Tentative échouée", { provider: model.provider, model: model.model });
    }
  }

  return NextResponse.json({ error: "L’inspiration est momentanément indisponible. Vous pouvez ajouter vos propres centres d’intérêt." }, { status: 503 });
}
