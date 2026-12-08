"use client";

import { Gift, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SavedProfilesManager } from "@/components/saved-profiles-manager";
import type { SavedProfile, UserProfile } from "@/types";

interface AppHeaderProps {
  currentProfile: UserProfile;
  recipientId: string;
  recipientName?: string;
  onLoadProfile: (profile: SavedProfile) => void;
  onSaveProfile: (id: string, name: string) => void;
  onDeleteProfile: (id: string) => void;
  onNewPortrait: () => void;
}

export function AppHeader({ currentProfile, recipientId, recipientName, onLoadProfile, onSaveProfile, onDeleteProfile, onNewPortrait }: AppHeaderProps) {
  return (
    <header className="border-b bg-card">
      <div className="container mx-auto flex flex-wrap items-center justify-between gap-4 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Gift className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">GiftGenius</h1>
            {recipientName && <p className="text-sm text-muted-foreground">Portrait de {recipientName}</p>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SavedProfilesManager currentProfile={currentProfile} recipientId={recipientId} onLoadProfile={onLoadProfile}
            onSaveProfile={onSaveProfile} onDeleteProfile={onDeleteProfile} />
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline"><Plus className="h-4 w-4" /> Nouveau portrait</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Commencer un nouveau portrait ?</DialogTitle>
                <DialogDescription>Les portraits enregistrés restent accessibles. Le brouillon actif sera remplacé.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild><Button onClick={onNewPortrait}>Commencer</Button></DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
