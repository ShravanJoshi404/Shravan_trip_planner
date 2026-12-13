import { z } from "zod";
import { readChatBody } from "@/lib/chat-request";
import { TripRequest } from "@/lib/trip-request";
import { Itinerary } from "@/lib/itinerary";
import { prepareTrip } from "@/lib/travel-reference";
import { validateGeneratedPlan } from "@/lib/plan-itinerary";

const Body = z.strictObject({ tripRequest: TripRequest, itinerary: Itinerary });
const response = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  try {
    const parsed = Body.safeParse(await readChatBody(request));
    if (!parsed.success) return response({ error: "Map unavailable for this trip." }, 400);
    const prepared = prepareTrip(parsed.data.tripRequest);
    if (!prepared.ok) return response({ error: "Map unavailable for this trip." }, 400);
    const itinerary = validateGeneratedPlan(parsed.data.itinerary, parsed.data.tripRequest, prepared.context);
    const key = process.env.GOOGLE_MAPS_DEMO_API_KEY?.trim();
    if (!key || key === process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) return response({ error: "Map is not configured." }, 503);
    const entries = itinerary.days.map((day) => {
      const road = day.travel.mode === "road";
      const url = new URL(road ? "https://www.google.com/maps/embed/v1/directions" : "https://www.google.com/maps/embed/v1/place");
      url.searchParams.set("key", key);
      if (road) {
        url.searchParams.set("origin", day.travel.from + ", India");
        url.searchParams.set("destination", day.travel.to + ", India");
        url.searchParams.set("mode", "driving");
      } else url.searchParams.set("q", day.city + ", India");
      return { day: day.day, city: day.city, from: day.travel.from, mode: day.travel.mode, url: url.toString() };
    });
    return response({ entries });
  } catch { return response({ error: "Map unavailable for this trip." }, 400); }
}
