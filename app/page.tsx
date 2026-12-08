"use client";

import { useState } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { IdentityCard } from "@/components/profile/identity-card";
import { PsychologyCard } from "@/components/profile/psychology-card";
import { InterestsCard } from "@/components/profile/interests-card";
import { SociologyCard } from "@/components/profile/sociology-card";
import { ContextCard } from "@/components/profile/context-card";
import { BlacklistCard } from "@/components/profile/blacklist-card";
import { GiftFrameCard } from "@/components/profile/gift-frame-card";
import { PortraitDetailsCard } from "@/components/profile/portrait-details-card";
import { GiftResults } from "@/components/gifts/gift-results";
import { PromptPreview } from "@/components/gifts/prompt-preview";
import { useAvailableModels } from "@/hooks/use-available-models";
import { useGiftGeneration } from "@/hooks/use-gift-generation";
import { matchesGiftConstraints } from "@/lib/validate-gifts";
import type { Provider } from "@/types";

export default function GiftGeniusPage() {
  const { availableModels, preferredProvider, setPreferredProvider } = useAvailableModels();
  const generation = useGiftGeneration(preferredProvider);
  const { profile, setProfile, search, scope, isLoading, budgetError, formError, hasPortrait } = generation;
  const { gifts, favorites, suggested, rejected } = search;
  const visibleGifts = gifts.filter((gift) => matchesGiftConstraints(gift, profile, profile.budgetMax));
  const canGenerate = generation.isHydrated && !formError && hasPortrait;
  const [showAdvanced, setShowAdvanced] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      <AppHeader
        currentProfile={profile}
        recipientId={generation.recipientId}
        recipientName={generation.recipientName}
        onLoadProfile={(saved) => { generation.cancelGeneration(); generation.loadProfile(saved); }}
        onSaveProfile={(id, name) => { generation.cancelGeneration(); generation.attachProfile(id, name); }}
        onDeleteProfile={(id) => { generation.cancelGeneration(); generation.forgetProfile(id); }}
        onNewPortrait={() => { generation.cancelGeneration(); generation.newPortrait(); }}
      />
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold">Dressez son portrait</h2>
            <p className="text-muted-foreground">Vous connaissez la personne. Décrivez ses goûts, ses habitudes et les détails qui comptent pour elle. GiftGenius s’appuie sur vos observations pour vous aider à choisir.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-auto">
            <PortraitDetailsCard key={generation.recipientId} profile={profile} savedOccasions={generation.savedOccasions}
              onChange={(fields) => setProfile((previous) => ({ ...previous, ...fields }))} />
            <IdentityCard
              age={profile.age}
              genre={profile.genre}
              relation={profile.relation}
              onAgeChange={(age) => setProfile((p) => ({ ...p, age }))}
              onGenreChange={(genre) => setProfile((p) => ({ ...p, genre }))}
              onRelationChange={(relation) => setProfile((p) => ({ ...p, relation }))}
            />
            <PsychologyCard
              pragmatiqueSentimental={profile.pragmatiqueSentimental}
              routineOriginalite={profile.routineOriginalite}
              calmeEnergie={profile.calmeEnergie}
              serieuxFun={profile.serieuxFun}
              objetExperience={profile.objetExperience}
              onPragmatiqueSentimentalChange={(v) => setProfile((p) => ({ ...p, pragmatiqueSentimental: v }))}
              onRoutineOriginaliteChange={(v) => setProfile((p) => ({ ...p, routineOriginalite: v }))}
              onCalmeEnergieChange={(v) => setProfile((p) => ({ ...p, calmeEnergie: v }))}
              onSerieuxFunChange={(v) => setProfile((p) => ({ ...p, serieuxFun: v }))}
              onObjetExperienceChange={(v) => setProfile((p) => ({ ...p, objetExperience: v }))}
            />
            <InterestsCard
              key={scope}
              interests={profile.interets}
              onInterestsChange={(interests) => setProfile((p) => ({ ...p, interets: interests }))}
              sliders={{
                pragmatiqueSentimental: profile.pragmatiqueSentimental,
                routineOriginalite: profile.routineOriginalite,
                calmeEnergie: profile.calmeEnergie,
                serieuxFun: profile.serieuxFun,
                objetExperience: profile.objetExperience,
              }}
              preferredProvider={preferredProvider}
            />
            <SociologyCard
              momentDeVie={profile.momentDeVie}
              roleGroupe={profile.roleGroupe}
              marquesTotem={profile.marquesTotem}
              onMomentDeVieChange={(tags) => setProfile((p) => ({ ...p, momentDeVie: tags }))}
              onRoleGroupeChange={(tags) => setProfile((p) => ({ ...p, roleGroupe: tags }))}
              onMarquesTotemChange={(tags) => setProfile((p) => ({ ...p, marquesTotem: tags }))}
            />
            <ContextCard
              profilAcheteur={profile.profilAcheteur}
              projets={profile.projets}
              plaintes={profile.plaintes}
              onProfilAcheteurChange={(profilAcheteur) => setProfile((p) => ({ ...p, profilAcheteur }))}
              onProjetsChange={(tags) => setProfile((p) => ({ ...p, projets: tags }))}
              onPlaintesChange={(tags) => setProfile((p) => ({ ...p, plaintes: tags }))}
            />
            <BlacklistCard blacklist={profile.blacklist} onBlacklistChange={(tags) => setProfile((p) => ({ ...p, blacklist: tags }))} />
            <GiftFrameCard
              budget={profile.budget}
              budgetMin={profile.budgetMin}
              budgetMax={profile.budgetMax}
              intention={profile.intention}
              budgetError={budgetError}
              giftDate={profile.giftDate}
              city={profile.city}
              onBudgetChange={(budget) => setProfile((p) => ({ ...p, budget }))}
              onBudgetMinChange={(budgetMin) => setProfile((p) => ({ ...p, budgetMin }))}
              onBudgetMaxChange={(budgetMax) => setProfile((p) => ({ ...p, budgetMax }))}
              onIntentionChange={(intention) => setProfile((p) => ({ ...p, intention }))}
              onGiftDateChange={(giftDate) => setProfile((p) => ({ ...p, giftDate }))}
              onCityChange={(city) => setProfile((p) => ({ ...p, city }))}
            />
          </div>
          <GiftResults
            key={scope}
            gifts={visibleGifts}
            isLoading={isLoading}
            canGenerate={canGenerate}
            hasPortrait={hasPortrait}
            formError={formError}
            favorites={favorites}
            onToggleFavorite={generation.toggleFavorite}
            onGenerate={() => generation.generate()}
            onRefine={(gift, mode) => generation.generate({ gift, mode })}
            error={generation.error}
            onRetry={generation.retry}
            onDismiss={(id, feedback) => generation.dismissGifts([id], feedback)}
            onDismissNonFavorites={() => generation.dismissGifts(visibleGifts.filter(({ id }) => !favorites.includes(id)).map(({ id }) => id))}
            onRemoveSuggestedTitle={generation.removeSuggestedTitle}
            onRestoreDeletedGift={generation.restoreGift}
            alreadySuggestedTitles={suggested}
            deletedGifts={rejected}
          />
          <details onToggle={(event) => setShowAdvanced(event.currentTarget.open)} className="text-sm text-muted-foreground">
            <summary className="cursor-pointer">Options avancées</summary>
            {showAdvanced && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label htmlFor="generation-provider">Fournisseur préféré</label>
                <select id="generation-provider" value={preferredProvider ?? ""} onChange={(event) =>
                  setPreferredProvider(event.target.value ? event.target.value as Provider : undefined)}
                className="rounded-md border bg-background px-2 py-1 text-foreground">
                  <option value="">Automatique</option>
                  {availableModels.map(({ provider, model }) => <option key={provider} value={provider}>{provider} · {model}</option>)}
                </select>
                <PromptPreview profile={profile} alreadySuggestedTitles={suggested} deletedGifts={rejected}
                  favoriteTitles={gifts.filter(({ id }) => favorites.includes(id)).slice(0, 5).map(({ title }) => title)} />
              </div>
            )}
          </details>
        </div>
      </main>
    </div>
  );
}
