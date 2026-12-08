import { getClientIp, rateLimit } from "@/lib/rate-limit";

export function POST(request: Request) {
  const event = request.headers.get("x-gift-event");
  if (event !== "first_lot_shown" && event !== "first_lot_kept") return new Response(null, { status: 400 });
  if (request.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403 });
  if (process.env.GIFT_METRICS_ENABLED === "1" && rateLimit(`metrics:${getClientIp(request)}`, 15, 60_000).allowed) {
    console.info("[gift-metrics]", { event });
  }
  return new Response(null, { status: 204 });
}
