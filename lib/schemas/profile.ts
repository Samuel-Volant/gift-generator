import { z } from "zod";
import { DISMISS_REASONS, REFINEMENT_MODES, SLIDER_MAX, SLIDER_MIN } from "@/types";
import { GiftIdeaStorageSchema } from "@/lib/validate-gifts";

export const BudgetSchema = z.enum(["ne-se-prononce-pas", "petit", "moyen", "eleve", "premium"]);

export const BudgetMinSchema = z.number().min(0).max(5000).optional();
export const BudgetMaxSchema = z.number().min(0).max(5000).optional();

// Schéma partiel pour la partie budget — réutilisable dans le full UserProfileSchema (issue #20)
export const BudgetFieldsSchema = z
  .object({
    budget: BudgetSchema,
    budgetMin: BudgetMinSchema,
    budgetMax: BudgetMaxSchema,
  })
  .superRefine((data, ctx) => {
    const hasMin = typeof data.budgetMin === "number";
    const hasMax = typeof data.budgetMax === "number";
    if (hasMin && hasMax && data.budgetMax! <= data.budgetMin!) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Le maximum doit être supérieur au minimum",
        path: ["budgetMax"],
      });
    }
  });

export type BudgetFields = z.infer<typeof BudgetFieldsSchema>;

const TagSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(50),
});

const InterestSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(50),
  level: z.enum(["casual", "expert"]),
});

export const BuyerProfileSchema = z.enum([
  "ne-se-prononce-pas",
  "impulsif",
  "collectionneur",
  "econome",
  "reflechi",
  "early-adopter",
]);

export const GenreSchema = z.enum(["homme", "femme", "non-binaire", "autre"]);
export const RelationSchema = z.enum(["ami", "famille", "collegue", "partenaire", "connaissance"]);

const profileFields = z
  .object({
    userId: z.string().optional(),
    age: z.number().int().min(0).max(120).optional(),
    genre: GenreSchema.optional(),
    relation: RelationSchema.optional(),
    occasion: z.string().trim().max(80).optional(),
    city: z.string().trim().max(80).optional(),
    giftDate: z.union([z.literal(""), z.iso.date()]).optional(),
    personalDetail: z.string().trim().max(600).optional(),
    alreadyOwns: z.string().trim().max(400).optional(),
    pragmatiqueSentimental: z.number().min(SLIDER_MIN).max(SLIDER_MAX).int(),
    routineOriginalite: z.number().min(SLIDER_MIN).max(SLIDER_MAX).int(),
    calmeEnergie: z.number().min(SLIDER_MIN).max(SLIDER_MAX).int(),
    serieuxFun: z.number().min(SLIDER_MIN).max(SLIDER_MAX).int(),
    objetExperience: z.number().min(SLIDER_MIN).max(SLIDER_MAX).int(),
    interets: z.array(InterestSchema).max(20),
    momentDeVie: z.array(TagSchema).max(20),
    roleGroupe: z.array(TagSchema).max(20),
    marquesTotem: z.array(TagSchema).max(20),
    profilAcheteur: BuyerProfileSchema,
    projets: z.array(TagSchema).max(20),
    plaintes: z.array(TagSchema).max(20),
    blacklist: z.array(TagSchema).max(20),
    budget: BudgetSchema,
    budgetMin: BudgetMinSchema,
    budgetMax: BudgetMaxSchema,
    intention: z.enum(["ne-se-prononce-pas", "wow", "utile", "fun", "apprendre", "emouvoir"]),
  });

export const UserProfileDraftSchema = profileFields.extend({
  age: z.number().optional(),
  giftDate: z.string().optional(),
  budgetMin: z.number().optional(),
  budgetMax: z.number().optional(),
});

export const UserProfileSchema = profileFields
  .superRefine((data, ctx) => {
    const hasMin = typeof data.budgetMin === "number";
    const hasMax = typeof data.budgetMax === "number";
    if (hasMin && hasMax && data.budgetMax! <= data.budgetMin!) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Le maximum doit être supérieur au minimum",
        path: ["budgetMax"],
      });
    }
  });

export type UserProfileValidated = z.infer<typeof UserProfileSchema>;

export const DeletedGiftStorageSchema = GiftIdeaStorageSchema.extend({
  dismissedAt: z.number(),
  reason: z.enum(DISMISS_REASONS).optional(),
});

export const MAX_SUGGESTED_TITLES = 50;
export const MAX_REJECTIONS_SENT = 30;
const GiftTitleSchema = z.string().trim().min(1).max(100);
export const GiftRejectionSchema = z.object({
  title: GiftTitleSchema,
  reason: z.enum(DISMISS_REASONS).optional(),
});
export const GiftGenerationRequestSchema = z.object({
  profile: UserProfileSchema,
  alreadySuggestedGiftTitles: z.array(GiftTitleSchema).max(MAX_SUGGESTED_TITLES).default([]),
  rejectedGifts: z.array(GiftRejectionSchema).max(MAX_REJECTIONS_SENT).default([]),
  favoriteTitles: z.array(GiftTitleSchema).max(5).default([]),
  preferredProvider: z.enum(["google", "groq"]).optional(),
  refinement: z.object({
    mode: z.enum(REFINEMENT_MODES),
    title: GiftTitleSchema,
    priceMin: z.number().min(0).multipleOf(0.01),
  }).optional(),
});
export type GiftGenerationRequest = z.infer<typeof GiftGenerationRequestSchema>;
