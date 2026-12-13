import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { Itinerary, checkItineraryRequest, totalCost } from "@/lib/itinerary";
import type { TripRequest } from "@/lib/trip-request";
import type { PlanningContext } from "@/lib/travel-reference";
import { resolveCity } from "@/lib/travel-reference";
import { PlanningError } from "@/lib/planning-error";
import { GEMINI_MODEL } from "@/lib/model";
import { TRAVEL_PLANNER_SYSTEM_PROMPT, STRUCTURED_PLANNING_RULES } from "@/lib/prompts";

export function validateGeneratedPlan(raw: unknown, request: TripRequest, context: PlanningContext): Itinerary {
  const parsed = Itinerary.safeParse(raw);
  if (!parsed.success) throw new PlanningError(502, "INVALID_ITINERARY", "The draft was incomplete. Your details are saved; please try again.");
  const canonical = (value: string) => resolveCity(value)?.name ?? value;
  const itinerary = {
    ...parsed.data,
    days: parsed.data.days.map((day) => ({
      ...day, city: canonical(day.city),
      travel: { ...day.travel, from: canonical(day.travel.from), to: canonical(day.travel.to) },
    })),
  };
  if (totalCost(itinerary) > request.budgetINR) {
    throw new PlanningError(422, "BUDGET_TOO_LOW", "This draft exceeds your maximum budget. Reduce the trip length or scope, or revise your budget and generate again.",
      { budgetINR: "The draft's estimated total is above your maximum budget. Simplify the trip or revise this limit." });
  }
  const requestProblem = checkItineraryRequest(itinerary, { ...request, startingCity: context.start.name });
  if (requestProblem) throw new PlanningError(502, "INVALID_ITINERARY", "The draft didn't pass our travel checks. Please try again.");
  const visited = new Set<string>();
  for (const day of itinerary.days) {
    const city = context.cities.find((city) => city.name === day.city);
    if (!city) throw new PlanningError(502, "UNGROUNDED_ROUTE", "The draft used an unreviewed destination. Please try again.");
    visited.add(city.id);
    if (day.travel.mode !== "none") {
      const from = resolveCity(day.travel.from);
      const edge = context.edges.find((edge) => edge.from === from?.id && edge.to === city.id && edge.mode === day.travel.mode);
      if (!edge || Math.abs(edge.hours.max - day.travel.hours) > 0.01 || day.travel.hours > context.travelCeiling) {
        throw new PlanningError(502, "UNGROUNDED_ROUTE", "The draft used an unreviewed travel estimate. Please try again.");
      }
    }
  }
  if (!context.groups.every((group) => group.cityIds.some((id) => visited.has(id)))) {
    throw new PlanningError(502, "MISSING_DESTINATION", "The draft missed a requested destination. Please try again.");
  }
  const seasonalNotes = [...new Set(context.seasons.filter((season) =>
    itinerary.days.some((day) => day.city === season.city)).flatMap((season) => season.notes))];
  const fixedTips = [
    "All INR costs are predicted estimates for the whole group, not live quotes or guaranteed prices. The predicted total fits your maximum budget; actual prices may vary. Confirm prices before booking.",
    "The trip ends in the final planned city; return travel and international airfare are not included.",
  ];
  itinerary.tips = [...new Set([...itinerary.tips.slice(0, 4), ...seasonalNotes.slice(0, 4), ...fixedTips])].slice(0, 10);
  return Itinerary.parse(itinerary);
}

export async function callPlanner(request: TripRequest, context: PlanningContext, signal: AbortSignal) {
  const { output } = await generateText({
    model: google(GEMINI_MODEL),
    system: TRAVEL_PLANNER_SYSTEM_PROMPT + "\n" + STRUCTURED_PLANNING_RULES,
    prompt: JSON.stringify({
      request: { ...request, startingCity: context.start.name },
      reference: {
        cities: context.cities.map(({ id, name }) => ({ id, name })),
        requestedGroups: context.groups,
        suggestedRoute: context.suggestedRoute,
        permittedEdges: context.edges,
        seasons: context.seasons,
        maximumIntercityHoursPerDay: context.travelCeiling,
      },
    }),
    output: Output.object({ schema: Itinerary }),
    maxOutputTokens: 5000,
    maxRetries: 0,
    abortSignal: signal,
  });
  return validateGeneratedPlan(output, request, context);
}