import { verifyTripQuote } from "@/lib/currency";
import { readChatBody } from "@/lib/chat-request";
import { EditRequest, callTripEdit } from "@/lib/trip-edit";
import { prepareTrip } from "@/lib/travel-reference";
import { validateGeneratedPlan } from "@/lib/plan-itinerary";
import { hasGeminiKey } from "@/lib/gemini-errors";
import { PlanningError, providerProblem } from "@/lib/planning-error";

export const maxDuration = 40;
export async function POST(request: Request) {
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]);
  try {
    const body = EditRequest.safeParse(await readChatBody(request));
    if (!body.success) throw new PlanningError(400, "INVALID_EDIT", "Enter a change of up to 2,000 characters and try again.");
    await verifyTripQuote(body.data.tripRequest, signal);
    const prepared = prepareTrip(body.data.tripRequest);
    if (!prepared.ok) throw new PlanningError(422, "INVALID_TRIP", "The original trip is outside current planning coverage. Return to the form to update it.");
    try { validateGeneratedPlan(body.data.itinerary, body.data.tripRequest, prepared.context); }
    catch { throw new PlanningError(422, "INVALID_TRIP", "The original itinerary no longer passes our route and budget checks. Return to the form to generate it again."); }
    if (!hasGeminiKey()) throw new PlanningError(503, "PLANNER_NOT_CONFIGURED", "Trip editing isn't configured yet. Please try again later.");
    const result = await callTripEdit(body.data, prepared.context, signal);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const problem = providerProblem(error, signal.aborted);
    return Response.json({ error: { code: problem.code, message: problem.message } }, { status: problem.status, headers: { "Cache-Control": "no-store" } });
  }
}
