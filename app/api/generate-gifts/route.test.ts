import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PROFILE } from "@/lib/default-profile";
import { POST } from "./route";

const candidate = {
  title: "Sac à collation lavable", emoji: "🥾", category: "Randonnée", archetype: "objet",
  reasoning: ["Il simplifie la préparation de ses pique-niques."], tags_used: ["Randonnée"],
  nextStep: "Vérifier que le tissu est lavable.", searchQuery: "sac à collation randonnée lavable",
  price: { min: 12, max: 20 },
};
const profile = {
  ...DEFAULT_PROFILE,
  interets: [{ id: "1", label: "Randonnée", level: "casual" }],
  budgetMax: 25,
};
let requestNumber = 0;
function post(body: unknown) {
  return POST(new Request("http://localhost/api/generate-gifts", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `test-${requestNumber++}` },
    body: JSON.stringify(body),
  }));
}

function groq(gift_ideas: unknown[]) {
  return Response.json({ choices: [{ message: { content: JSON.stringify({ gift_ideas }) } }] });
}

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "synthetic-google-key");
  vi.stubEnv("GROQ_API_KEY", "synthetic-groq-key");
  vi.stubEnv("GIFT_PRIMARY_PROVIDER", "google");
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("POST /api/generate-gifts", () => {
  it.each([429, 503])("bascule sur le second fournisseur après une erreur %i", async (status) => {
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({}, { status })).mockResolvedValueOnce(groq([candidate]));
    vi.stubGlobal("fetch", fetch);

    const response = await post({ profile });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ gift_ideas: [candidate] });
    expect(fetch.mock.calls.map(([url]) => new URL(url).hostname)).toEqual([
      "generativelanguage.googleapis.com", "api.groq.com",
    ]);
  });

  it("récupère une proposition valide et emploie la deuxième tentative pour compléter le lot", async () => {
    const raw = JSON.stringify({ gift_ideas: [candidate, { ...candidate, title: "Tente", price: { min: 80, max: 110 } }] });
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({ candidates: [{ content: { parts: [{ text: raw }] } }] }))
      .mockResolvedValueOnce(groq([candidate, { ...candidate, title: "Serviette compacte" }]));
    vi.stubGlobal("fetch", fetch);
    const response = await post({ profile });
    expect(response.status).toBe(200);
    expect((await response.json()).gift_ideas.map(({ title }: { title: string }) => title))
      .toEqual(["Sac à collation lavable", "Serviette compacte"]);
    expect(fetch.mock.calls[1][1].body).toContain("ideesDejaRetenuesPourCeLot");
  });

  it("applique le retour de rejet et le plafond de la variante moins chère", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const fetch = vi.fn().mockResolvedValueOnce(groq([
      candidate,
      { ...candidate, title: "Ancienne idée", price: { min: 1, max: 3 } },
      { ...candidate, title: "Kit bricolé", price: { min: 2, max: 8 } },
    ])).mockResolvedValueOnce(groq([]));
    vi.stubGlobal("fetch", fetch);
    const response = await post({
      profile,
      rejectedGifts: [{ title: "Ancienne idée", reason: "already_owned", comment: "Elle a déjà un modèle pliable." }],
      refinement: { mode: "cheaper", title: "Grande boîte étanche", priceMin: 10 },
    });
    expect(response.status).toBe(200);
    expect((await response.json()).gift_ideas).toMatchObject([{ title: "Kit bricolé" }]);
    expect(fetch.mock.calls[0][1].body).toContain("Déjà possédé");
    expect(fetch.mock.calls[0][1].body).toContain("Elle a déjà un modèle pliable.");
  });

  it("utilise le détail d’un cadeau apprécié et écarte sa répétition exacte", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const fetch = vi.fn().mockResolvedValueOnce(groq([candidate, { ...candidate, title: "Trousse à épices nomade" }]))
      .mockResolvedValueOnce(groq([]));
    vi.stubGlobal("fetch", fetch);
    const response = await post({
      profile: { ...profile, appreciatedGifts: [{ title: "Un sac à collation lavable", why: "Elle le prend pour les sorties à la journée." }] },
    });
    expect(response.status).toBe(200);
    expect((await response.json()).gift_ideas).toMatchObject([{ title: "Trousse à épices nomade" }]);
    expect(fetch.mock.calls[0][1].body).toContain("Elle le prend pour les sorties à la journée.");
  });

  it("indique une indisponibilité sans renvoyer les détails du fournisseur", async () => {
    const fetch = vi.fn().mockImplementation(() => Promise.resolve(Response.json({ error: "internal_details" }, { status: 503 })));
    vi.stubGlobal("fetch", fetch);
    const response = await post({ profile });
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("internal_details");
  });

  it("différencie un lot hors budget d'une panne du fournisseur", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubGlobal("fetch", vi.fn().mockImplementation(() => Promise.resolve(groq([candidate]))));
    expect((await post({ profile: { ...profile, budgetMax: 10 } })).status).toBe(422);
  });

  it("rejette un portrait invalide avant d’appeler le fournisseur", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await post({ profile: { ...profile, budgetMin: 80 } })).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
});
