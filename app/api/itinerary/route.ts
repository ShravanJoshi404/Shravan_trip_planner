import { verifyTripQuote } from "@/lib/currency";
import { TripRequest, fieldErrorsFrom } from "@/lib/trip-request";
import { prepareTrip } from "@/lib/travel-reference";
import { hasGeminiKey } from "@/lib/gemini-errors";
import { PlanningError, providerProblem } from "@/lib/planning-error";
import { callPlanner } from "@/lib/plan-itinerary";

export const maxDuration = 40;

const respond = (body: unknown, status = 200) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store" },
});

export async function POST(request: Request) {
  let raw: unknown;
  try {
    const text = await request.text();
    if (text.length > 12_000) return respond({ error: {
      code: "INVALID_REQUEST", message: "The trip request is too large.",
    } }, 400);
    raw = JSON.parse(text);
  } catch {
    return respond({ error: { code: "INVALID_JSON", message: "We couldn't read your trip details. Please review and try again." } }, 400);
  }
  const parsed = TripRequest.safeParse(raw);
  if (!parsed.success) return respond({ error: {
    code: "INVALID_REQUEST", message: "Please answer the highlighted questions.",
    fieldErrors: fieldErrorsFrom(parsed.error.issues),
  } }, 400);

  const prepared = prepareTrip(parsed.data);
  if (!prepared.ok) return respond({ error: {
    code: "UNSUPPORTED_ROUTE", message: prepared.message, fieldErrors: prepared.fieldErrors,
  } }, 422);
  if (!hasGeminiKey()) return respond({ error: {
    code: "PLANNER_NOT_CONFIGURED", message: "Trip planning isn't configured yet. Please try again later.",
  } }, 503);

  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]);
  try {
    await verifyTripQuote(parsed.data, signal, true);
    const itinerary = await callPlanner(parsed.data, prepared.context, signal);
    return respond({ itinerary });
  } catch (error) {
    const problem = error instanceof PlanningError ? error : providerProblem(error, signal.aborted);
    return respond({ error: {
      code: problem.code, message: problem.message,
      ...(problem.fieldErrors ? { fieldErrors: problem.fieldErrors } : {}),
    } }, problem.status);
  }
}