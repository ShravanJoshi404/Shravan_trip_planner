import { z } from "zod";

export const INTERESTS = ["History & architecture", "Food", "Nature", "Wildlife", "Beaches", "Culture", "Other"] as const;
export const MAX_TRAVELERS = 15;
export const TRAVELER_GROUPS = [
  { key: "children", label: "Children (under 17)", singular: "child", plural: "children" },
  { key: "adults", label: "Adults (17–65)", singular: "adult", plural: "adults" },
  { key: "elders", label: "Elders (over 65)", singular: "elder", plural: "elders" },
] as const;

const travelerCountField = z.number({ error: "Choose a traveller count." }).int().min(0).max(MAX_TRAVELERS);
export const TravelerCounts = z.strictObject({
  children: travelerCountField,
  adults: travelerCountField,
  elders: travelerCountField,
}).refine((counts) => travelerCount(counts) >= 1 && travelerCount(counts) <= MAX_TRAVELERS,
  { message: "Choose a total of 1–15 travellers." });

export function travelerCount(counts: { children: number; adults: number; elders: number }): number {
  return counts.children + counts.adults + counts.elders;
}

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const TripRequest = z.strictObject({
  regionOrCities: z.string().trim().min(2, "Enter a region or cities.").max(200),
  month: z.number({ error: "Choose a travel month." }).int().min(1).max(12),
  days: z.number({ error: "Choose a trip length." }).int().min(1, "Choose 1–4 days.").max(4, "Choose 1–4 days."),
  startingCity: z.string().trim().min(2, "Enter your starting city in India.").max(100),
  travelers: TravelerCounts,
  mobility: z.string({ error: "Enter mobility needs, or None." }).trim().min(1, "Enter mobility needs, or None.").max(500, "Keep mobility needs to 500 characters."),
  budgetINR: z.number({ error: "Enter a total budget in INR." }).int().positive("Enter a budget greater than zero.").max(1_000_000_000),
  interests: z.array(z.enum(INTERESTS)).min(1, "Choose at least one interest.").max(INTERESTS.length),
  otherInterests: z.string().trim().max(200).optional(),
}).superRefine((request, ctx) => {
  if (request.interests.includes("Other") && !request.otherInterests) {
    ctx.addIssue({ code: "custom", path: ["otherInterests"], message: "Tell us about your other interests." });
  }
});

export type TripRequest = z.infer<typeof TripRequest>;
export type FieldErrors = Record<string, string>;

export function fieldErrorsFrom(issues: z.core.$ZodIssue[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function parseBudget(value: string): number {
  const plain = value.trim().replace(/^₹\s*/, "");
  if (!/^\d+$/.test(plain) && !/^\d{1,3}(,\d{3})+$/.test(plain) &&
      !/^\d{1,2}(,\d{2})*,\d{3}$/.test(plain)) return Number.NaN;
  return Number(plain.replaceAll(",", ""));
}