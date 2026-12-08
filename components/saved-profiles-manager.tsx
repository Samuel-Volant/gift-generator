"use client";

import { useState } from "react";
import { Bookmark, BookmarkCheck, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSavedProfiles } from "@/hooks/use-saved-profiles";
import { UserProfileSchema } from "@/lib/schemas/profile";
import { MAX_SAVED_PROFILES } from "@/lib/saved-profiles";
import type { SavedProfile, UserProfile } from "@/types";

interface SavedProfilesManagerProps {
  currentProfile: UserProfile;
  recipientId: string;
  onLoadProfile: (profile: SavedProfile) => void;
  onSaveProfile: (id: string, name: string) => void;
  onDeleteProfile: (id: string) => void;
}

export function SavedProfilesManager({ currentProfile, recipientId, onLoadProfile, onSaveProfile, onDeleteProfile }: SavedProfilesManagerProps) {
  const { savedProfiles, saveProfile, deleteProfile, updateProfile, isNameTaken } = useSavedProfiles();
  const activeProfile = savedProfiles.find(({ id }) => id === recipientId);
  const [selectedId, setSelectedId] = useState<string>("");
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [saveError, setSaveError] = useState("");
  const selectedProfile = savedProfiles.find(({ id }) => id === selectedId);

  const handleSave = () => {
    const validated = UserProfileSchema.safeParse(currentProfile);
    if (!validated.success) {
      setSaveError("Corrigez les valeurs du portrait avant de l’enregistrer.");
      return;
    }
    if (activeProfile) {
      updateProfile(activeProfile.id, validated.data);
      setIsSaveDialogOpen(false);
      return;
    }
    const name = profileName.trim();
    if (!name) {
      setSaveError("Le nom ne peut pas être vide");
      return;
    }
    if (isNameTaken(name)) {
      setSaveError("Ce nom est déjà utilisé");
      return;
    }
    if (savedProfiles.length >= MAX_SAVED_PROFILES) {
      setSaveError(`Vous pouvez enregistrer jusqu’à ${MAX_SAVED_PROFILES} portraits.`);
      return;
    }
    const result = saveProfile(name, validated.data);
    if (result !== null) {
      onSaveProfile(result, name);
      setSelectedId(result);
      setIsSaveDialogOpen(false);
      setProfileName("");
      setSaveError("");
    }
  };

  const handleLoad = () => {
    if (selectedProfile) onLoadProfile(selectedProfile);
  };

  const handleDelete = () => {
    if (!selectedId) return;
    deleteProfile(selectedId);
    onDeleteProfile(selectedId);
    setSelectedId("");
  };

  return (
    <div className="flex items-center gap-1">
      <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5 bg-transparent" aria-label="Sauvegarder le profil">
            <Save className="h-4 w-4" />
            <span className="hidden sm:inline">Enregistrer</span>
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{activeProfile ? `Mettre à jour le portrait de ${activeProfile.name}` : "Enregistrer le portrait"}</DialogTitle>
            <DialogDescription>
              {activeProfile ? "Les recherches et favoris associés resteront accessibles." : "Donnez un nom au portrait pour le retrouver plus tard."}
            </DialogDescription>
          </DialogHeader>
          {!activeProfile && <div className="space-y-2">
            <Label htmlFor="profile-name">Nom du profil</Label>
            <Input
              id="profile-name"
              value={profileName}
              onChange={(e) => {
                setProfileName(e.target.value);
                setSaveError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSave();
              }}
              maxLength={60}
              placeholder="Ex. Camille"
              autoFocus
            />
          </div>}
          {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSaveDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleSave}>Sauvegarder</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {savedProfiles.length > 0 && (
        <>
          <Select value={selectedId} onValueChange={setSelectedId}>
            <SelectTrigger className="w-[180px] h-9" aria-label=" Profils sauvegardés">
              <Bookmark className="h-4 w-4 mr-1 shrink-0" />
              <SelectValue placeholder="Profil sauvegardé" />
            </SelectTrigger>
            <SelectContent>
              {savedProfiles.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 bg-transparent"
            disabled={!selectedId}
            onClick={handleLoad}
            aria-label="Charger le profil sélectionné"
          >
            <BookmarkCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Charger</span>
          </Button>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="text-destructive" disabled={!selectedProfile}
                aria-label="Supprimer le portrait sélectionné">
                <Trash2 className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Supprimer le portrait de {selectedProfile?.name} ?</DialogTitle>
                <DialogDescription>Le portrait, ses recherches et les favoris associés seront supprimés de ce navigateur.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">Annuler</Button></DialogClose>
                <DialogClose asChild><Button variant="destructive" onClick={handleDelete}>Supprimer</Button></DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
