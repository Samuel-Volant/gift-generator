"use client";

import { Button } from "@/components/ui/button";
import { GIFT_TYPE_LABELS } from "@/lib/validate-gifts";
import type { GiftIdea } from "@/types";

export const PRICE_RANGES = [
  { label: "Moins de 20 €", min: 0, max: 20 },
  { label: "20 à moins de 50 €", min: 20, max: 50 },
  { label: "50 à moins de 100 €", min: 50, max: 100 },
  { label: "100 € et plus", min: 100, max: Infinity },
];

export function isInSelectedRange(price: GiftIdea["price"], selectedRanges: string[]) {
  return selectedRanges.length === 0 || PRICE_RANGES.some(({ label, min, max }) =>
    selectedRanges.includes(label) && price.min < max && price.max >= min);
}

interface GiftFiltersProps {
  gifts: GiftIdea[];
  selectedArchetypes: string[];
  selectedPriceRanges: string[];
  onArchetypeToggle: (archetype: string) => void;
  onPriceRangeToggle: (range: string) => void;
  favoritesOnly: boolean;
  onFavoritesToggle: () => void;
}

export function GiftFilters({
  gifts, selectedArchetypes, selectedPriceRanges, onArchetypeToggle,
  onPriceRangeToggle, favoritesOnly, onFavoritesToggle,
}: GiftFiltersProps) {
  const types = [...new Set(gifts.map(({ archetype }) => archetype))];
  const ranges = PRICE_RANGES.filter(({ label }) => gifts.some(({ price }) => isInSelectedRange(price, [label])));

  return (
    <div className="flex flex-wrap gap-4">
      <Button size="sm" variant={favoritesOnly ? "default" : "outline"} aria-pressed={favoritesOnly}
        onClick={onFavoritesToggle}>Favoris</Button>
      <div role="group" aria-label="Types de cadeaux" className="flex flex-wrap gap-2">
        {types.map((type) => (
          <Button size="sm" key={type} variant={selectedArchetypes.includes(type) ? "default" : "outline"}
            aria-pressed={selectedArchetypes.includes(type)} onClick={() => onArchetypeToggle(type)}>{GIFT_TYPE_LABELS[type]}</Button>
        ))}
      </div>
      <div role="group" aria-label="Fourchettes de prix" className="flex flex-wrap gap-2">
        {ranges.map(({ label }) => (
          <Button size="sm" key={label} variant={selectedPriceRanges.includes(label) ? "default" : "outline"}
            aria-pressed={selectedPriceRanges.includes(label)} onClick={() => onPriceRangeToggle(label)}>{label}</Button>
        ))}
      </div>
    </div>
  );
}
