import { google } from "@ai-sdk/google";
import { streamText } from "ai";
import type { ModelMessage } from "ai";
import { GEMINI_MODEL } from "@/lib/model";
import { TRIP_CHAT_SYSTEM_PROMPT } from "@/lib/prompts";
import { PlanningError, providerProblem } from "@/lib/planning-error";

export function chatProblem(error: unknown, timedOut = false): PlanningError {
  if (error instanceof PlanningError) return error;
  const mapped = providerProblem(error, timedOut);
  if (mapped.status === 504) return new PlanningError(504, "CHAT_TIMEOUT", "The reply took too long. Please retry your question.");
  if (mapped.status === 429) return new PlanningError(429, "CHAT_QUOTA", "Chat has reached its request limit. Please try again later.");
  if (mapped.status === 503) return new PlanningError(503, "CHAT_UNAVAILABLE", "Chat is currently unavailable. Please try again later.");
  return new PlanningError(502, "CHAT_FAILED", "We couldn't finish the reply. Please retry your question.");
}

export function callTripChat(messages: ModelMessage[], signal: AbortSignal) {
  return streamText({
    model: google(GEMINI_MODEL), instructions: TRIP_CHAT_SYSTEM_PROMPT,
    messages, maxOutputTokens: 1500, maxRetries: 0, abortSignal: signal,
    // Errors are mapped into safe stream messages by the route, never logged.
    onError: () => {},
  });
}
