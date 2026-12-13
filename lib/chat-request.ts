import { z } from "zod";
import { validateUIMessages } from "ai";
import { TripRequest } from "@/lib/trip-request";
import { Itinerary } from "@/lib/itinerary";
import { PlanningError } from "@/lib/planning-error";

import { CHAT_BODY_LIMIT, CHAT_TEXT_LIMIT, CHAT_MESSAGE_LIMIT } from "@/lib/chat-limits";
export { CHAT_BODY_LIMIT, CHAT_TEXT_LIMIT, CHAT_MESSAGE_LIMIT } from "@/lib/chat-limits";

const TextMessage = z.strictObject({
  id: z.string().min(1).max(100),
  role: z.enum(["user", "assistant"]),
  parts: z.array(z.strictObject({
    type: z.literal("text"), text: z.string(),
    state: z.enum(["streaming", "done"]).optional(),
  })).min(1).max(20),
}).refine((message) => {
  const text = message.parts.map((part) => part.text).join("");
  return text.trim().length > 0 && text.length <= CHAT_TEXT_LIMIT;
}, "Each message must contain 1-2,000 characters of text.");

export const ChatRequest = z.strictObject({
  messages: z.array(TextMessage).min(1).max(CHAT_MESSAGE_LIMIT),
  tripRequest: TripRequest,
  itinerary: Itinerary,
}).refine(({ messages }) => messages.at(-1)?.role === "user", "End with a question from the traveler.")
  .refine(({ messages }) => new Set(messages.map((message) => message.id)).size === messages.length, "Message IDs must be unique.");

export async function parseChatRequest(raw: unknown) {
  const parsed = ChatRequest.safeParse(raw);
  if (!parsed.success) throw new PlanningError(400, "INVALID_CHAT", "Please send a text question of at most 2,000 characters with a valid trip and at most 20 messages.");
  // Narrow first so unsupported parts and metadata never reach SDK conversion.
  const messages = await validateUIMessages({ messages: parsed.data.messages });
  return { ...parsed.data, messages };
}

export async function readChatBody(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > CHAT_BODY_LIMIT) {
    throw new PlanningError(413, "CHAT_TOO_LARGE", "This conversation is too large. Please start a new trip conversation.");
  }
  const reader = request.body?.getReader();
  if (!reader) throw new PlanningError(400, "INVALID_JSON", "Please send a question and your trip details.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > CHAT_BODY_LIMIT) {
        await reader.cancel();
        throw new PlanningError(413, "CHAT_TOO_LARGE", "This conversation is too large. Please start a new trip conversation.");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
  catch { throw new PlanningError(400, "INVALID_JSON", "We couldn't read your question. Please try again."); }
}
