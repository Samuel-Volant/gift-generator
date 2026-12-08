"use client";

import { useState } from "react";
import { Gift, Loader2, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { GiftCard } from "@/components/gift-card";
import { GiftCardSkeleton } from "@/components/gifts/gift-card-skeleton";
import { GiftFilters, isInSelectedRange } from "@/components/gifts/gift-filters";
import { SuggestedHistory } from "@/components/gifts/suggested-history";
import { DeletedGiftsDialog } from "@/components/gifts/deleted-gifts-dialog";
import type { DeletedGift, GiftIdea, GiftRejectionFeedback, RefinementMode } from "@/types";

interface GiftResultsProps {
  gifts: GiftIdea[];
  favorites: string[];
  alreadySuggestedTitles: string[];
  deletedGifts: DeletedGift[];
  isLoading: boolean;
  canGenerate: boolean;
  formError?: string | null;
  hasPortrait: boolean;
  error?: string;
  onRetry?: () => void;
  onGenerate: () => void;
  onRefine: (gift: GiftIdea, mode: RefinementMode) => void;
  onToggleFavorite: (id: string) => void;
  onDismiss: (id: string, feedback: GiftRejectionFeedback) => void;
  onDismissNonFavorites: () => void;
  onRemoveSuggestedTitle: (title: string) => void;
  onRestoreDeletedGift: (id: string) => void;
}

function toggle(items: string[], value: string) {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

export function GiftResults({
  gifts, favorites, alreadySuggestedTitles, deletedGifts, isLoading, canGenerate, formError, hasPortrait,
  error, onRetry, onGenerate, onRefine, onToggleFavorite, onDismiss, onDismissNonFavorites,
  onRemoveSuggestedTitle, onRestoreDeletedGift,
}: GiftResultsProps) {
  const [types, setTypes] = useState<string[]>([]);
  const [ranges, setRanges] = useState<string[]>([]);
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const activeTypes = types.filter((type) => gifts.some(({ archetype }) => archetype === type));
  const activeRanges = ranges.filter((range) => gifts.some(({ price }) => isInSelectedRange(price, [range])));
  const filtered = gifts.filter((gift) =>
    (!favoritesOnly || favorites.includes(gift.id)) &&
    (activeTypes.length === 0 || activeTypes.includes(gift.archetype)) &&
    isInSelectedRange(gift.price, activeRanges));

  function refine(gift: GiftIdea, mode: RefinementMode) {
    setFavoritesOnly(false);
    setTypes([]);
    setRanges([]);
    onRefine(gift, mode);
  }

  return (
    <section aria-labelledby="gift-results-heading" className="space-y-5">
      <Card>
        <CardContent className="flex flex-col gap-4 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 id="gift-results-heading" className="flex items-center gap-2 text-xl font-semibold">
                <Gift className="h-5 w-5" /> Des pistes à partir de votre portrait
              </h2>
              {!hasPortrait && <p className="text-sm text-muted-foreground">Ajoutez un intérêt, un projet ou un exemple de cadeau qui a plu.</p>}
            </div>
            <Button onClick={onGenerate} disabled={!canGenerate || isLoading}>
              {isLoading ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {isLoading ? "Recherche d’idées…" : alreadySuggestedTitles.length ? "Explorer d’autres idées" : "Explorer des idées"}
            </Button>
          </div>
          {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
          {error && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
              <p>{error}</p>
              {onRetry && <Button variant="outline" size="sm" disabled={!canGenerate || isLoading} onClick={onRetry}>Réessayer</Button>}
            </div>
          )}
          {(alreadySuggestedTitles.length > 0 || deletedGifts.length > 0) && (
            <div className="flex flex-wrap items-center gap-2">
              <SuggestedHistory titles={alreadySuggestedTitles} onRemoveTitle={onRemoveSuggestedTitle} />
              <DeletedGiftsDialog gifts={deletedGifts} onRestore={onRestoreDeletedGift} />
              {gifts.some(({ id }) => !favorites.includes(id)) && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button disabled={isLoading} variant="ghost" size="sm"><Trash2 /> Écarter les non-favoris</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Écarter les idées non favorites ?</DialogTitle>
                      <DialogDescription>Vous pourrez les retrouver dans les idées écartées.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <DialogClose asChild><Button variant="outline">Annuler</Button></DialogClose>
                      <DialogClose asChild><Button onClick={onDismissNonFavorites}>Écarter</Button></DialogClose>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {gifts.length > 0 && (
        <GiftFilters gifts={gifts} selectedArchetypes={activeTypes} selectedPriceRanges={activeRanges}
          onArchetypeToggle={(type) => setTypes(toggle(activeTypes, type))}
          onPriceRangeToggle={(range) => setRanges(toggle(activeRanges, range))}
          favoritesOnly={favoritesOnly} onFavoritesToggle={() => setFavoritesOnly(!favoritesOnly)} />
      )}
      {!isLoading && gifts.length > 0 && filtered.length === 0 && (
        <p className="text-sm text-muted-foreground">Aucune idée ne correspond aux filtres sélectionnés.</p>
      )}
      <div aria-busy={isLoading} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((gift) => (
          <GiftCard key={gift.id} gift={gift} isFavorite={favorites.includes(gift.id)} onToggleFavorite={onToggleFavorite}
            onDismiss={onDismiss} onRefine={refine} canGenerate={canGenerate && !isLoading} />
        ))}
        {isLoading && [0, 1, 2].map((index) => <GiftCardSkeleton key={index} />)}
      </div>
    </section>
  );
}
