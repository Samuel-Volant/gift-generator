import { NextResponse } from "next/server";
import { GiftGenerationRequestSchema } from "@/lib/schemas/profile";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { generateGiftIdeas } from "@/lib/generate-gifts";

export const maxDuration = 30;

export async function POST(req: Request) {
  const limit = rateLimit(`gifts:${getClientIp(req)}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Trop de demandes. Réessayez dans un instant." }, {
      status: 429, headers: { "Retry-After": String(Math.ceil((limit.retryAfterMs ?? 60_000) / 1000)) },
    });
  }

  const body = await req.text().catch(() => "");
  if (new TextEncoder().encode(body).length > 50 * 1024) {
    return NextResponse.json({ error: "Le portrait ou son historique est trop volumineux." }, { status: 413 });
  }
  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Le contenu de la demande est illisible." }, { status: 400 });
  }
  const input = GiftGenerationRequestSchema.safeParse(raw);
  if (!input.success) {
    return NextResponse.json({ error: "Une valeur du portrait est invalide. Vérifiez le budget et les champs saisis." }, { status: 400 });
  }

  const started = Date.now();
  const result = await generateGiftIdeas(input.data, req.signal);
  console.info("[gift-request]", {
    outcome: result.kind, elapsedMs: Date.now() - started,
    count: result.kind === "success" ? result.ideas.length : 0,
  });
  if (result.kind === "unavailable") {
    return NextResponse.json({ error: "La génération est momentanément indisponible. Votre portrait est conservé. Réessayez dans un instant." }, { status: 503 });
  }
  if (result.kind === "no_match") {
    return NextResponse.json({ error: "Aucune idée proposée ne respecte vos critères. Vous pouvez préciser le portrait ou ajuster les contraintes." }, { status: 422 });
  }
  const gift_ideas = result.ideas.map((gift) => ({ ...gift, id: crypto.randomUUID() }));
  return NextResponse.json({ gift_ideas });
}
