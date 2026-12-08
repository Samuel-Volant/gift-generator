"use client";

import { useState } from "react";
import { Eye, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { buildGiftUserMessage, GIFT_SYSTEM_PROMPT } from "@/lib/prompts/gift-generation";
import { MAX_REJECTIONS_SENT } from "@/lib/schemas/profile";
import type { UserProfile, DeletedGift } from "@/types";

interface PromptPreviewProps {
  profile: UserProfile;
  alreadySuggestedTitles: string[];
  deletedGifts?: DeletedGift[];
  favoriteTitles: string[];
}

export function PromptPreview({ profile, alreadySuggestedTitles, deletedGifts = [], favoriteTitles }: PromptPreviewProps) {
  const [copied, setCopied] = useState(false);

  const systemPrompt = GIFT_SYSTEM_PROMPT;
  const userMessage = buildGiftUserMessage({
    profile, alreadySuggestedGiftTitles: alreadySuggestedTitles, favoriteTitles,
    rejectedGifts: deletedGifts.slice(0, MAX_REJECTIONS_SENT).map(({ title, reason }) => ({ title, reason })),
  });

  const fullPrompt = `=== SYSTEM ===\n${systemPrompt}\n\n=== USER ===\n${userMessage}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(fullPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
          <Eye className="h-3.5 w-3.5" />
          Voir le prompt
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Prompt envoyé au LLM</DialogTitle>
          <DialogDescription>
            Aperçu du prompt qui sera envoyé si vous cliquez sur Générer.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto space-y-4">
          <section>
            <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">System</h4>
            <pre className="text-xs bg-muted rounded-md p-3 whitespace-pre-wrap break-words font-mono overflow-auto max-h-48">
              {systemPrompt}
            </pre>
          </section>
          <section>
            <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">User</h4>
            <pre className="text-xs bg-muted rounded-md p-3 whitespace-pre-wrap break-words font-mono overflow-auto max-h-64">
              {userMessage}
            </pre>
          </section>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copié !" : "Copier"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
