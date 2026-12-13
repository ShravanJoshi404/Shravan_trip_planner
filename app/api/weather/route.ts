import { verifyTripQuote } from "@/lib/currency";
import { z } from "zod";
import { readChatBody } from "@/lib/chat-request";
import { TripRequest } from "@/lib/trip-request";
import { Itinerary } from "@/lib/itinerary";
import { prepareTrip } from "@/lib/travel-reference";
import { validateGeneratedPlan } from "@/lib/plan-itinerary";
import { weatherForTrip } from "@/lib/weather";

const Body = z.strictObject({ tripRequest: TripRequest, itinerary: Itinerary });
export async function POST(request: Request) {
  try {
    const parsed = Body.safeParse(await readChatBody(request));
    if (!parsed.success) throw new Error("Invalid trip");
    await verifyTripQuote(parsed.data.tripRequest, request.signal);
    const prepared = prepareTrip(parsed.data.tripRequest);
    if (!prepared.ok) throw new Error("Invalid trip");
    const itinerary = validateGeneratedPlan(parsed.data.itinerary, parsed.data.tripRequest, prepared.context);
    const weather = await weatherForTrip(parsed.data.tripRequest, itinerary, request.signal);
    return Response.json(weather, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Forecast unavailable for this trip." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
}
