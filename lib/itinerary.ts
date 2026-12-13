import { z } from "zod";
import type { TripRequest } from "@/lib/trip-request";

const brief = z.string().trim().min(1).max(600);

export const Itinerary = z.strictObject({
  tripTitle: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(1).max(800),
  days: z.array(z.strictObject({
    day: z.number().int().min(1).max(4),
    city: z.string().trim().min(1).max(100),
    theme: z.string().trim().min(1).max(100),
    morning: brief,
    afternoon: brief,
    evening: brief,
    travel: z.strictObject({
      mode: z.enum(["none", "road", "rail", "flight", "ferry"]),
      from: z.string().trim().min(1).max(100),
      to: z.string().trim().min(1).max(100),
      hours: z.number().nonnegative().max(24),
    }),
    estCostINR: z.number().int().nonnegative().max(1_000_000_000),
  })).min(1).max(4),
  tips: z.array(z.string().trim().min(1).max(500)).min(1).max(10),
});

export type Itinerary = z.infer<typeof Itinerary>;
export type ItineraryDay = Itinerary["days"][number];
export const ItineraryResponse = z.strictObject({ itinerary: Itinerary });
export const PlannerErrorResponse = z.strictObject({
  error: z.strictObject({
    code: z.string().min(1),
    message: z.string().min(1),
    fieldErrors: z.record(z.string(), z.string()).optional(),
  }),
});

export function totalCost(itinerary: Itinerary) {
  return itinerary.days.reduce((total, day) => total + day.estCostINR, 0);
}

export function checkItineraryRequest(itinerary: Itinerary, request: TripRequest): string | null {
  if (itinerary.days.length !== request.days) return "The plan does not match the requested day count.";
  if (totalCost(itinerary) > request.budgetINR) return "The estimated total exceeds the maximum group budget.";
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  let previous = request.startingCity;
  for (const [index, day] of itinerary.days.entries()) {
    if (day.day !== index + 1) return "The plan's days are not sequential.";
    if (!same(day.travel.from, previous) || !same(day.travel.to, day.city)) {
      return "The plan's travel connections are not continuous.";
    }
    if (day.travel.mode === "none" &&
        (!same(day.travel.from, day.city) || day.travel.hours !== 0)) {
      return "A stay day must have no intercity transfer.";
    }
    if (day.travel.mode !== "none" &&
        (same(day.travel.from, day.travel.to) || day.travel.hours <= 0)) {
      return "An intercity transfer must connect different cities with a travel estimate.";
    }
    previous = day.city;
  }
  return null;
}

export const formatINR = (amount: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(amount);