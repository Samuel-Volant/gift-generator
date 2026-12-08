"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UserProfile } from "@/types";

type PortraitDetails = Pick<UserProfile, "occasion" | "city" | "giftDate" | "personalDetail" | "alreadyOwns">;

export function PortraitDetailsCard({ profile, savedOccasions, onChange }: {
  profile: UserProfile;
  savedOccasions: string[];
  onChange: (patch: PortraitDetails) => void;
}) {
  return (
    <Card className="md:col-span-2 lg:col-span-3">
      <CardHeader>
        <CardTitle className="text-lg">Ce que vous savez de cette personne</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="personal-detail">Un détail qui ferait la différence</Label>
          <textarea
            id="personal-detail"
            className="min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus-visible:outline-ring"
            maxLength={600}
            value={profile.personalDetail ?? ""}
            onChange={(event) => onChange({ personalDetail: event.target.value })}
            placeholder="Une habitude, un souvenir partagé, une envie qu’elle a mentionnée…"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="occasion">Occasion</Label>
            <Input id="occasion" list="saved-occasions" maxLength={80} value={profile.occasion ?? ""} placeholder="Anniversaire, remerciement…"
              onChange={(event) => onChange({ occasion: event.target.value })} />
            <datalist id="saved-occasions">
              {savedOccasions.map((occasion) => <option key={occasion} value={occasion} />)}
            </datalist>
          </div>
          <div className="space-y-2">
            <Label htmlFor="gift-date">Date du cadeau</Label>
            <Input id="gift-date" type="date" value={profile.giftDate ?? ""}
              onChange={(event) => onChange({ giftDate: event.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gift-city">Ville pour une activité</Label>
            <Input id="gift-city" maxLength={80} value={profile.city ?? ""} placeholder="Lyon, Paris…"
              onChange={(event) => onChange({ city: event.target.value })} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="already-owns">Ce qu’elle a déjà</Label>
          <Input id="already-owns" maxLength={400} value={profile.alreadyOwns ?? ""} placeholder="Une bonne machine à café, des cours de céramique…"
            onChange={(event) => onChange({ alreadyOwns: event.target.value })} />
        </div>
      </CardContent>
    </Card>
  );
}
