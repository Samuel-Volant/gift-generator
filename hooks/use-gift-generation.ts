"use client";

import { useEffect, useRef, useState } from "react";
import { usePersistedProfile } from "@/hooks/use-persisted-profile";
import { validateBudgetRange } from "@/lib/prompts/helpers";
import { MAX_REJECTIONS_SENT } from "@/lib/schemas/profile";
import { useToast } from "@/hooks/use-toast";
import type { GiftIdea, Provider, RefinementMode } from "@/types";

export function useGiftGeneration(preferredProvider?: Provider) {
  const workspace = usePersistedProfile();
  const { profile, scope, search, appendGifts } = workspace;
  const [activeScope, setActiveScope] = useState<string>();
  const [failure, setFailure] = useState<{ scope: string; message: string; refinement?: { gift: GiftIdea; mode: RefinementMode } }>();
  const controller = useRef<AbortController | null>(null);
  const { toast } = useToast();

  useEffect(() => () => controller.current?.abort(), []);
  const budgetError = validateBudgetRange(profile.budgetMin, profile.budgetMax);
  const portraitError = profile.age !== undefined && (!Number.isInteger(profile.age) || profile.age < 0 || profile.age > 120)
    ? "Renseignez un âge entier entre 0 et 120 ans." : null;
  const dateError = profile.giftDate && !/^\d{4}-\d{2}-\d{2}$/.test(profile.giftDate)
    ? "Vérifiez la date du cadeau." : null;
  const formError = budgetError || portraitError || dateError;
  const hasPortrait = Boolean(profile.personalDetail?.trim() || profile.interets.length ||
    profile.projets.length || profile.plaintes.length || profile.momentDeVie.length ||
    profile.roleGroupe.length || profile.marquesTotem.length);

  function cancelGeneration() {
    controller.current?.abort();
    controller.current = null;
    setActiveScope(undefined);
    setFailure(undefined);
  }

  async function generate(refinement?: { gift: GiftIdea; mode: RefinementMode }) {
    if (formError || !hasPortrait || !workspace.isHydrated || controller.current) return;
    const request = new AbortController();
    controller.current = request;
    setActiveScope(scope);
    setFailure(undefined);

    try {
      const response = await fetch("/api/generate-gifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: request.signal,
        body: JSON.stringify({
          profile,
          preferredProvider,
          alreadySuggestedGiftTitles: search.suggested,
          rejectedGifts: search.rejected.slice(0, MAX_REJECTIONS_SENT).map(({ title, reason }) => ({ title, reason })),
          favoriteTitles: search.gifts.filter(({ id }) => search.favorites.includes(id)).slice(0, 5).map(({ title }) => title),
          refinement: refinement && { mode: refinement.mode, title: refinement.gift.title, priceMin: refinement.gift.price.min },
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.gift_ideas?.length) {
        throw new Error(data?.error || "La génération a été interrompue. Réessayez dans un instant.");
      }
      if (request.signal.aborted) return;
      appendGifts(scope, data.gift_ideas);
      toast({
        title: "Idées à découvrir",
        description: data.gift_ideas.length === 1 ? "Une nouvelle piste vous attend." : `${data.gift_ideas.length} nouvelles pistes vous attendent.`,
      });
    } catch (error) {
      if (!request.signal.aborted) {
        setFailure({ scope, refinement, message: error instanceof Error && error.name !== "TypeError"
          ? error.message : "Connexion interrompue. Votre portrait est conservé." });
      }
    } finally {
      if (controller.current === request) {
        controller.current = null;
        setActiveScope(undefined);
      }
    }
  }

  const currentFailure = failure?.scope === scope ? failure : undefined;
  const setProfile: typeof workspace.setProfile = (update) => {
    if (controller.current || currentFailure) cancelGeneration();
    workspace.setProfile(update);
  };
  return {
    ...workspace, setProfile, budgetError, formError, hasPortrait, generate, cancelGeneration, isLoading: activeScope === scope,
    error: currentFailure?.message, retry: currentFailure ? () => generate(currentFailure.refinement) : undefined,
  };
}
