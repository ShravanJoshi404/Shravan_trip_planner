import { z } from "zod";
import { ForeignBudget, foreignBudgetINR } from "@/lib/currency-contract";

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

const DAY_MS = 86_400_000;
const calendarDate = z.iso.date({ error: "Choose a valid date." });
export function tripDays(startDate: string, endDate: string): number {
  if (!calendarDate.safeParse(startDate).success || !calendarDate.safeParse(endDate).success) return Number.NaN;
  return (Date.parse(endDate + "T00:00:00Z") - Date.parse(startDate + "T00:00:00Z")) / DAY_MS + 1;
}
export function dateForDay(startDate: string, day: number): string {
  return new Date(Date.parse(startDate + "T00:00:00Z") + (day - 1) * DAY_MS).toISOString().slice(0, 10);
}
export function latestTripEndDate(startDate: string): string | undefined {
  if (!calendarDate.safeParse(startDate).success) return undefined;
  const last = new Date(Date.parse(startDate + "T00:00:00Z") + 3 * DAY_MS).toISOString();
  return last.startsWith("+") ? "9999-12-31" : last.slice(0, 10);
}
export function formatTripDate(date: string): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(date + "T00:00:00Z"));
}

export const TripRequest = z.strictObject({
  regionOrCities: z.string().trim().min(2, "Enter a region or cities.").max(200),
  startDate: calendarDate,
  endDate: calendarDate,
  days: z.number({ error: "Choose a trip length." }).int().min(1, "Choose 1–4 days.").max(4, "Choose 1–4 days."),
  startingCity: z.string().trim().min(2, "Enter your starting city in India.").max(100),
  travelers: TravelerCounts,
  mobility: z.string().trim().max(500, "Keep mobility needs to 500 characters.").default(""),
  budgetINR: z.number({ error: "Enter a total budget in INR." }).int().positive("Enter a budget greater than zero.").max(1_000_000_000),
  foreignBudget: ForeignBudget.optional(),
  interests: z.array(z.enum(INTERESTS)).min(1, "Choose at least one interest.").max(INTERESTS.length),
  otherInterests: z.string().trim().max(200).optional(),
}).superRefine((request, ctx) => {
  if (request.foreignBudget) {
    const expected = foreignBudgetINR(request.foreignBudget.amountMinorUnits, request.foreignBudget.quote.rate);
    if (expected !== request.budgetINR || expected < 1) ctx.addIssue({ code: "custom", path: ["budgetINR"], message: "The converted budget does not match the rate. Refresh the quote." });
  }
  const calculated = tripDays(request.startDate, request.endDate);
  if (Number.isFinite(calculated) && (calculated < 1 || calculated > 4)) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: calculated < 1 ? "End date must be on or after the start date." : "Choose a trip of 1-4 days, including both dates." });
  } else if (Number.isFinite(calculated) && request.days !== calculated) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "Trip length must match the start and end dates." });
  }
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