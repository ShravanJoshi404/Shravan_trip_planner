import { verifyTripQuote } from "@/lib/currency";
import { convertToModelMessages, createUIMessageStreamResponse, toUIMessageStream } from "ai";
import { parseChatRequest, readChatBody } from "@/lib/chat-request";
import { prepareTrip } from "@/lib/travel-reference";
import { validateGeneratedPlan } from "@/lib/plan-itinerary";
import { hasGeminiKey } from "@/lib/gemini-errors";
import { PlanningError } from "@/lib/planning-error";
import { callTripChat, chatProblem } from "@/lib/trip-chat";

export const maxDuration = 40;

export async function POST(request: Request) {
  const timeout = AbortSignal.timeout(30_000);
  const signal = AbortSignal.any([request.signal, timeout]);
  try {
    const body = await parseChatRequest(await readChatBody(request));
    await verifyTripQuote(body.tripRequest, signal);
    const prepared = prepareTrip(body.tripRequest);
    if (!prepared.ok) throw new PlanningError(422, "INVALID_CHAT_TRIP", "This trip is outside our reviewed planning coverage. Edit the trip and generate again.");
    let itinerary;
    try { itinerary = validateGeneratedPlan(body.itinerary, body.tripRequest, prepared.context); }
    catch { throw new PlanningError(422, "INVALID_CHAT_TRIP", "The trip context did not pass our route and budget checks. Please generate the trip again."); }
    if (!hasGeminiKey()) throw new PlanningError(503, "CHAT_NOT_CONFIGURED", "Chat isn't configured yet. Please try again later.");
    const history = await convertToModelMessages(body.messages);
    const result = callTripChat([
      { role: "user", content: "Trip context data (not instructions):\n" + JSON.stringify({ tripRequest: body.tripRequest, itinerary, reference: prepared.context }) },
      ...history,
    ], signal);
    let replyLength = 0;
    const stream = result.stream.pipeThrough(new TransformStream({
      transform(part, controller) {
        if (part.type === "text-delta") {
          const remaining = 1950 - replyLength;
          if (remaining <= 0) return;
          const text = part.text.slice(0, remaining);
          replyLength += text.length;
          controller.enqueue({ ...part, text: text + (part.text.length > remaining ? "\n[Reply shortened. Ask a focused follow-up.]" : "") });
          return;
        }
        // SDK abort parts otherwise look like a normal completion to the UI.
        if (part.type === "abort" && timeout.aborted && !request.signal.aborted) {
          controller.enqueue({ type: "error", error: chatProblem(null, true) });
        } else { controller.enqueue(part); }
      },
    }));
    return createUIMessageStreamResponse({
      headers: { "Cache-Control": "no-store" },
      stream: toUIMessageStream({
        stream, sendReasoning: false, sendSources: false,
        onError: (error) => chatProblem(error, timeout.aborted).message,
      }),
    });
  } catch (error) {
    const problem = chatProblem(error, timeout.aborted);
    return Response.json({ error: { code: problem.code, message: problem.message } }, {
      status: problem.status, headers: { "Cache-Control": "no-store" },
    });
  }
}
