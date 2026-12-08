// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePersistedProfile } from "./use-persisted-profile";
import { DEFAULT_PROFILE } from "@/lib/default-profile";
import { getRecentGiftRejections } from "@/lib/schemas/profile";
import type { GiftIdea } from "@/types";

const gift: GiftIdea = {
  id: "g1", emoji: "🎁", category: "Loisirs", title: "Pochette de voyage lavable",
  reasoning: ["Se glisse dans un petit sac."], price: { min: 10, max: 15 }, tags_used: [],
  archetype: "objet", nextStep: "Vérifier la taille.", searchQuery: "pochette de voyage lavable",
};

describe("Recherches par destinataire et occasion", () => {
  beforeEach(() => localStorage.clear());

  it("retrouve le brouillon enregistré, sans propager ses favoris à une autre personne ou occasion", () => {
    const { result, unmount } = renderHook(() => usePersistedProfile());
    act(() => result.current.setProfile((profile) => ({ ...profile, occasion: "Anniversaire" })));
    act(() => result.current.appendGifts(result.current.scope, [gift]));
    act(() => result.current.toggleFavorite(gift.id));
    act(() => result.current.attachProfile("camille", "Camille"));
    expect(result.current.search.favorites).toEqual(["g1"]);

    act(() => result.current.setProfile((profile) => ({ ...profile, occasion: "Noël" })));
    expect(result.current.search.gifts).toEqual([]);
    act(() => result.current.setProfile((profile) => ({ ...profile, occasion: "ANNIVERSAIRE" })));
    expect(result.current.search.gifts).toEqual([gift]);

    act(() => result.current.loadProfile({ id: "sacha", name: "Sacha", profile: { ...DEFAULT_PROFILE, occasion: "Anniversaire" }, createdAt: 0 }));
    expect(result.current.search.suggested).toEqual([]);
    act(() => result.current.loadProfile({ id: "camille", name: "Camille", profile: { ...DEFAULT_PROFILE, occasion: "Anniversaire" }, createdAt: 0 }));
    expect(result.current.search.favorites).toEqual(["g1"]);
    unmount();
    expect(renderHook(() => usePersistedProfile()).result.current.search.favorites).toEqual(["g1"]);
  });

  it("archive et restaure une carte avec son motif et son favori", () => {
    const { result, unmount } = renderHook(() => usePersistedProfile());
    act(() => result.current.appendGifts(result.current.scope, [gift]));
    act(() => result.current.toggleFavorite(gift.id));
    act(() => result.current.dismissGifts([gift.id], { reason: "too_generic", comment: "Elle voyage sans bagage en soute." }));
    expect(result.current.search.gifts).toEqual([]);
    unmount();

    const reopened = renderHook(() => usePersistedProfile()).result;
    expect(getRecentGiftRejections(reopened.current.search.rejected)).toEqual([
      { title: gift.title, reason: "too_generic", comment: "Elle voyage sans bagage en soute." },
    ]);
    act(() => reopened.current.restoreGift(gift.id));
    expect(reopened.current.search.rejected).toEqual([]);
    expect(reopened.current.search.gifts).toEqual([gift]);
    expect(reopened.current.search.favorites).toEqual([gift.id]);
  });

  it("retrouve les recherches d’un destinataire après avoir rechargé un autre portrait au budget invalide", () => {
    const saved = { id: "sacha", name: "Sacha", profile: DEFAULT_PROFILE, createdAt: 0 };
    const { result, unmount } = renderHook(() => usePersistedProfile());
    act(() => result.current.loadProfile(saved));
    act(() => result.current.appendGifts(result.current.scope, [gift]));
    act(() => result.current.newPortrait());
    act(() => result.current.setProfile((profile) => ({ ...profile, budgetMin: 50, budgetMax: 25 })));
    unmount();

    const reopened = renderHook(() => usePersistedProfile()).result;
    expect(reopened.current.profile.budgetMin).toBe(50);
    act(() => reopened.current.loadProfile(saved));
    expect(reopened.current.search.gifts).toEqual([gift]);
  });
});
