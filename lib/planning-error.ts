import type { FieldErrors } from "@/lib/trip-request";

export class PlanningError extends Error {
  constructor(public status: number, public code: string, message: string, public fieldErrors?: FieldErrors) {
    super(message);
  }
}

export function providerProblem(error: unknown, aborted = false): PlanningError {
  if (error instanceof PlanningError) return error;
  const name = error instanceof Error ? error.name : "";
  if (aborted || name === "AbortError" || name === "TimeoutError") {
    return new PlanningError(504, "PLANNING_TIMEOUT", "Planning took too long. Your details are saved; please try again.");
  }
  const status = typeof error === "object" && error !== null && "statusCode" in error
    ? Number((error as { statusCode: unknown }).statusCode) : undefined;
  if (status === 429) return new PlanningError(429, "QUOTA_EXCEEDED", "The planner has reached its request limit. Please try again later.");
  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return new PlanningError(503, "PLANNER_UNAVAILABLE", "The planning service is currently unavailable. Please try again later.");
  }
  return new PlanningError(502, "GENERATION_FAILED", "We couldn't finish a usable itinerary. Your details are saved; please try again.");
}