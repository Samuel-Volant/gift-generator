"use client";

import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_APPRECIATED_GIFTS, MAX_APPRECIATION_NOTE, MAX_GIFT_TITLE } from "@/lib/schemas/profile";
import { normalizeGiftText } from "@/lib/validate-gifts";
import type { UserProfile } from "@/types";

type PortraitDetails = Pick<UserProfile, "occasion" | "appreciatedGifts">;

export function PortraitDetailsCard({ profile, savedOccasions, onChange }: {
  profile: UserProfile;
  savedOccasions: string[];
  onChange: (patch: PortraitDetails) => void;
}) {
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const gifts = profile.appreciatedGifts ?? [];
  const normalizedTitle = normalizeGiftText(title);
  const duplicate = Boolean(normalizedTitle && gifts.some((gift) => normalizeGiftText(gift.title) === normalizedTitle));
  const canAdd = Boolean(normalizedTitle && !duplicate && gifts.length < MAX_APPRECIATED_GIFTS);

  function addGift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canAdd) return;
    onChange({ appreciatedGifts: [...gifts, { title: title.trim(), why: why.trim() || undefined }] });
    setTitle("");
    setWhy("");
  }

  return (
    <Card className="md:col-span-2 lg:col-span-3">
      <CardHeader>
        <CardTitle className="text-lg">L’occasion et les cadeaux qui ont plu</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="occasion">Occasion</Label>
          <Input id="occasion" className="max-w-sm" list="saved-occasions" maxLength={80} value={profile.occasion ?? ""}
            placeholder="Anniversaire, remerciement…" onChange={(event) => onChange({ occasion: event.target.value })} />
          <datalist id="saved-occasions">
            {savedOccasions.map((occasion) => <option key={occasion} value={occasion} />)}
          </datalist>
        </div>
        {gifts.length > 0 && (
          <ul aria-label="Cadeaux déjà appréciés" className="space-y-2">
            {gifts.map((gift) => (
              <li key={gift.title} className="flex items-start justify-between gap-3 rounded-md border px-3 py-2">
                <div className="min-w-0 break-words text-sm">
                  <p className="font-medium">{gift.title}</p>
                  {gift.why && <p className="text-muted-foreground">{gift.why}</p>}
                </div>
                <Button type="button" variant="ghost" size="icon" aria-label={`Retirer ${gift.title}`}
                  onClick={() => onChange({ appreciatedGifts: gifts.filter((entry) => entry !== gift) })}>
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {gifts.length < MAX_APPRECIATED_GIFTS ? (
          <form className="flex flex-wrap items-end gap-3" onSubmit={addGift}>
            <div className="min-w-48 flex-1 space-y-2">
              <Label htmlFor="appreciated-gift">Un cadeau déjà offert qui a plu</Label>
              <Input id="appreciated-gift" maxLength={MAX_GIFT_TITLE} value={title}
                placeholder="Un atelier de poterie" onChange={(event) => setTitle(event.target.value)} />
              {duplicate && <p className="text-xs text-muted-foreground">Ce cadeau figure déjà dans la liste.</p>}
            </div>
            <div className="min-w-48 flex-1 space-y-2">
              <Label htmlFor="appreciated-gift-why">Ce qui a plu (facultatif)</Label>
              <Input id="appreciated-gift-why" maxLength={MAX_APPRECIATION_NOTE} value={why}
                placeholder="Elle aimait surtout le faire avec sa sœur" onChange={(event) => setWhy(event.target.value)} />
            </div>
            <Button type="submit" variant="outline" disabled={!canAdd}><Plus /> Ajouter le cadeau</Button>
          </form>
        ) : <p className="text-sm text-muted-foreground">Vous avez renseigné {MAX_APPRECIATED_GIFTS} exemples.</p>}
      </CardContent>
    </Card>
  );
}
