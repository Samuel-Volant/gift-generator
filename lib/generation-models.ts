import type { Provider } from "@/types";

export function configuredModels(preferred?: Provider) {
  const models = [
    { provider: "google" as const, model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite", key: process.env.GEMINI_API_KEY?.trim() },
    { provider: "groq" as const, model: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b", key: process.env.GROQ_API_KEY?.trim() },
  ].flatMap(({ key, ...model }) => key ? [{ ...model, key }] : []);
  const first = preferred ?? process.env.GIFT_PRIMARY_PROVIDER;
  return models.sort((a, b) => Number(b.provider === first) - Number(a.provider === first));
}

type GenerationModel = ReturnType<typeof configuredModels>[number];

export class ProviderResponseError extends Error {
  constructor(public readonly status: number) {
    super(`Le fournisseur a renvoyé le statut ${status}`);
  }
}

export async function requestModelJson(
  { provider, model, key }: GenerationModel,
  { system, message, schema }: { system: string; message: string; schema: object },
  signal: AbortSignal,
) {
  const isGoogle = provider === "google";
  const url = isGoogle
    ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
    : "https://api.groq.com/openai/v1/chat/completions";
  const instructions = `${system}\nSchéma JSON : ${JSON.stringify(schema)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(isGoogle ? { "x-goog-api-key": key } : { Authorization: `Bearer ${key}` }),
    },
    body: JSON.stringify(isGoogle ? {
      systemInstruction: { parts: [{ text: instructions }] },
      contents: [{ role: "user", parts: [{ text: message }] }],
      generationConfig: { responseMimeType: "application/json", maxOutputTokens: 4096 },
    } : {
      model,
      messages: [{ role: "system", content: instructions }, { role: "user", content: message }],
      response_format: { type: "json_object" },
      max_completion_tokens: 4096,
    }),
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw new ProviderResponseError(response.status);

  const data = await response.json() as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    choices?: { message?: { content?: string } }[];
  };
  return isGoogle
    ? data.candidates?.[0]?.content?.parts?.filter((part) => !part.thought).map((part) => part.text ?? "").join("")
    : data.choices?.[0]?.message?.content;
}
