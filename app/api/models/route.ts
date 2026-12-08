import { NextResponse } from "next/server";
import { configuredModels } from "@/lib/generation-models";

export const dynamic = "force-dynamic";

export function GET() {
  const models = configuredModels().map(({ provider, model }) => ({ provider, model }));
  return NextResponse.json({ models });
}
