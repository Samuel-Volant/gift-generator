"use client";

import { useId, useState } from "react";
import { ExternalLink, Heart, X } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DISMISS_LABELS, DISMISS_REASONS, type DismissReason, type GiftIdea, type GiftRejectionFeedback, type RefinementMode } from "@/types";
import { MAX_REJECTION_COMMENT } from "@/lib/schemas/profile";
import { GIFT_TYPE_LABELS } from "@/lib/validate-gifts";

const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2, minimumFractionDigits: 0 });

interface GiftCardProps {
  gift: GiftIdea;
  isFavorite: boolean;
  onToggleFavorite: (giftId: string) => void;
  onDismiss: (giftId: string, feedback: GiftRejectionFeedback) => void;
  onRefine: (gift: GiftIdea, mode: RefinementMode) => void;
  canGenerate: boolean;
}

export function GiftCard({ gift, isFavorite, onToggleFavorite, onDismiss, onRefine, canGenerate }: GiftCardProps) {
  const [selectedReason, setReason] = useState<DismissReason>();
  const [comment, setComment] = useState("");
  const commentId = useId();
  const { min, max } = gift.price;
  const price = min === max ? euros.format(max) : `${euros.format(min)} à ${euros.format(max)}`;

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader className="space-y-3 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-2xl" aria-hidden>{gift.emoji}</span>
          <Badge variant="secondary">{GIFT_TYPE_LABELS[gift.archetype]}</Badge>
          <div className="ml-auto flex items-center gap-1">
            <Button onClick={() => onToggleFavorite(gift.id)} size="icon" variant="ghost"
              aria-pressed={isFavorite} aria-label="Garder cette idée">
              <Heart className={isFavorite ? "fill-primary text-primary" : "text-muted-foreground"} />
            </Button>
            <Dialog onOpenChange={(open) => {
              if (!open) {
                setReason(undefined);
                setComment("");
              }
            }}>
              <DialogTrigger asChild>
                <Button size="icon" variant="ghost" aria-label="Écarter cette idée"><X /></Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Pourquoi écarter cette idée ?</DialogTitle>
                  <DialogDescription>Une précision sur « {gift.title} » peut guider les prochaines idées.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-2 sm:grid-cols-2">
                  {DISMISS_REASONS.map((reason) => (
                    <Button key={reason} variant="outline" aria-pressed={reason === selectedReason}
                      onClick={() => setReason(reason === selectedReason ? undefined : reason)}>
                      {DISMISS_LABELS[reason]}
                    </Button>
                  ))}
                </div>
                <div className="space-y-2">
                  <Label htmlFor={commentId}>Qu’est-ce qui ne collerait pas pour cette personne ? (facultatif)</Label>
                  <textarea id={commentId} className="min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-ring"
                    maxLength={MAX_REJECTION_COMMENT} value={comment} onChange={(event) => setComment(event.target.value)}
                    placeholder="Elle aime les ateliers, mais préfère y aller accompagnée." />
                </div>
                <DialogFooter>
                  <DialogClose asChild><Button variant="outline">Annuler</Button></DialogClose>
                  <DialogClose asChild>
                    <Button onClick={() => onDismiss(gift.id, { reason: selectedReason, comment: comment.trim() || undefined })}>
                      Écarter cette idée
                    </Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        <h3 className="text-lg font-semibold leading-snug">{gift.title}</h3>
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        <ul className="list-disc space-y-1 pl-4 text-sm">
          {gift.reasoning.map((reason, index) => <li key={index}>{reason}</li>)}
        </ul>
        <p className="text-sm text-muted-foreground"><strong>À vérifier</strong> · {gift.nextStep}</p>
      </CardContent>
      <CardFooter className="flex flex-col items-stretch gap-3 border-t pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-primary">{price} estimés</span>
          <Button asChild size="sm" variant="outline">
            <a href={`https://www.google.com/search?q=${encodeURIComponent(gift.searchQuery)}`} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" /> Rechercher
            </a>
          </Button>
        </div>
        {isFavorite && (
          <div className="flex flex-wrap gap-2">
            {min > 0 && <Button size="sm" variant="secondary" disabled={!canGenerate} onClick={() => onRefine(gift, "cheaper")}>Moins cher</Button>}
            <Button size="sm" variant="secondary" disabled={!canGenerate} onClick={() => onRefine(gift, "bookable")}>À réserver</Button>
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
