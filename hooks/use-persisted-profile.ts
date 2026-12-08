"use client";

import { z } from "zod";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { DEFAULT_PROFILE } from "@/lib/default-profile";
import { DeletedGiftStorageSchema, MAX_SUGGESTED_TITLES, UserProfileDraftSchema } from "@/lib/schemas/profile";
import { GiftIdeaStorageSchema, normalizeGiftText } from "@/lib/validate-gifts";
import { dedupeAndLimitTitles } from "@/lib/storage";
import { mergeGiftResults } from "@/lib/gift-ordering";
import type { DeletedGift, GiftIdea, GiftRejectionFeedback, SavedProfile, UserProfile } from "@/types";

const SearchSchema = z.object({
  occasionLabel: z.string().optional(),
  gifts: z.array(GiftIdeaStorageSchema),
  suggested: z.array(z.string()),
  rejected: z.array(DeletedGiftStorageSchema),
  favorites: z.array(z.string()),
  firstLot: z.array(z.string()).max(5),
  firstLotKept: z.boolean(),
});
const WorkspaceSchema = z.object({
  recipient: z.string(),
  recipientName: z.string().optional(),
  profile: UserProfileDraftSchema,
  searches: z.record(z.string(), SearchSchema),
});

type Search = z.infer<typeof SearchSchema>;
const emptySearch: Search = { gifts: [], suggested: [], rejected: [], favorites: [], firstLot: [], firstLotKept: false };
const initialWorkspace: z.infer<typeof WorkspaceSchema> = {
  recipient: "draft", profile: DEFAULT_PROFILE, searches: {},
};

function searchKey(recipient: string, occasion?: string) {
  return `${recipient}/${normalizeGiftText(occasion ?? "")}`;
}

function reportFirstLot(event: "first_lot_shown" | "first_lot_kept") {
  if (process.env.NEXT_PUBLIC_GIFT_METRICS_ENABLED !== "1") return;
  void fetch("/api/gift-events", { method: "POST", headers: { "x-gift-event": event }, keepalive: true }).catch(() => {});
}

export function usePersistedProfile() {
  const [workspace, setWorkspace, isHydrated] = useLocalStorage("giftgen:workspace", initialWorkspace, {
    validator: WorkspaceSchema,
  });
  const scope = searchKey(workspace.recipient, workspace.profile.occasion);
  const search = workspace.searches[scope] ?? emptySearch;
  const savedOccasions = Object.entries(workspace.searches)
    .filter(([key]) => key.startsWith(`${workspace.recipient}/`))
    .flatMap(([, value]) => value.occasionLabel ? [value.occasionLabel] : []);

  function updateSearch(key: string, update: (value: Search) => Search) {
    setWorkspace((prev) => ({
      ...prev, searches: { ...prev.searches, [key]: update(prev.searches[key] ?? emptySearch) },
    }));
  }

  function setProfile(update: (profile: UserProfile) => UserProfile) {
    setWorkspace((prev) => ({ ...prev, profile: update(prev.profile) }));
  }

  function loadProfile(saved: SavedProfile) {
    setWorkspace((prev) => ({ ...prev, recipient: saved.id, recipientName: saved.name, profile: saved.profile }));
  }

  function attachProfile(id: string, name: string) {
    setWorkspace((prev) => {
      const searches = { ...prev.searches };
      const prefix = `${prev.recipient}/`;
      for (const [key, value] of Object.entries(prev.searches)) {
        if (prev.recipientName || !key.startsWith(prefix)) continue;
        searches[`${id}/${key.slice(prefix.length)}`] = value;
        delete searches[key];
      }
      return { ...prev, recipient: id, recipientName: name, searches };
    });
  }

  function newPortrait() {
    const recipient = crypto.randomUUID();
    setWorkspace((prev) => {
      const searches = Object.fromEntries(Object.entries(prev.searches).filter(([key]) =>
        prev.recipientName || !key.startsWith(`${prev.recipient}/`)));
      return { recipient, profile: DEFAULT_PROFILE, searches };
    });
  }

  function forgetProfile(id: string) {
    const newRecipient = crypto.randomUUID();
    setWorkspace((prev) => ({
      ...prev, searches: Object.fromEntries(Object.entries(prev.searches).filter(([key]) =>
        !key.startsWith(`${id}/`))),
      ...(prev.recipient === id ? { recipient: newRecipient, recipientName: undefined, profile: DEFAULT_PROFILE } : {}),
    }));
  }

  function appendGifts(key: string, newGifts: GiftIdea[]) {
    if (key === scope && !search.firstLot.length) reportFirstLot("first_lot_shown");
    updateSearch(key, (prev) => ({
      ...prev, gifts: mergeGiftResults(prev.gifts, newGifts),
      occasionLabel: workspace.profile.occasion?.trim() || prev.occasionLabel,
      firstLot: prev.firstLot.length ? prev.firstLot : newGifts.map(({ id }) => id),
      suggested: dedupeAndLimitTitles([...prev.suggested, ...newGifts.map(({ title }) => title)], MAX_SUGGESTED_TITLES),
    }));
  }

  function dismissGifts(ids: string[], feedback?: GiftRejectionFeedback) {
    const dismissedAt = Date.now();
    updateSearch(scope, (prev) => {
      const rejected: DeletedGift[] = prev.gifts.filter(({ id }) => ids.includes(id))
        .map((gift) => ({ ...gift, dismissedAt, ...feedback }));
      return {
        ...prev,
        gifts: prev.gifts.filter(({ id }) => !ids.includes(id)),
        rejected: [...rejected, ...prev.rejected.filter(({ id }) => !ids.includes(id))],
      };
    });
  }

  function restoreGift(id: string) {
    updateSearch(scope, (prev) => {
      const archived = prev.rejected.find((gift) => gift.id === id);
      if (!archived) return prev;
      const gift = GiftIdeaStorageSchema.parse(archived);
      return { ...prev, gifts: [gift, ...prev.gifts], rejected: prev.rejected.filter((g) => g.id !== id) };
    });
  }

  function toggleFavorite(id: string) {
    if (!search.firstLotKept && search.firstLot.includes(id)) reportFirstLot("first_lot_kept");
    updateSearch(scope, (prev) => ({
      ...prev,
      firstLotKept: prev.firstLotKept || prev.firstLot.includes(id),
      favorites: prev.favorites.includes(id) ? prev.favorites.filter((favorite) => favorite !== id) : [...prev.favorites, id],
    }));
  }

  function removeSuggestedTitle(title: string) {
    updateSearch(scope, (prev) => ({ ...prev, suggested: prev.suggested.filter((value) => value !== title) }));
  }

  return {
    isHydrated, scope, profile: workspace.profile, recipientName: workspace.recipientName,
    recipientId: workspace.recipient, savedOccasions, search, setProfile, loadProfile,
    attachProfile, newPortrait, forgetProfile, appendGifts, dismissGifts, restoreGift, toggleFavorite, removeSuggestedTitle,
  };
}
