import { readBoundedJson } from "@/lib/http-json";
import { tool } from "ai";
import { z } from "zod";
import { Currency, ExchangeQuote } from "@/lib/currency-contract";
import type { TripRequest } from "@/lib/trip-request";
import { PlanningError } from "@/lib/planning-error";

const Input = z.strictObject({ amount: z.number().finite().positive().max(1_000_000_000), base: Currency, symbols: Currency });
const Provider = z.object({ amount: z.number().positive(), base: Currency, date: z.iso.date(), rates: z.record(z.string(), z.number().finite().positive()) });
export async function convertCurrencyAmount(input: z.infer<typeof Input>, signal?: AbortSignal) {
  const { amount, base, symbols } = Input.parse(input);
  if (base === symbols) return { amount, base, symbols, convertedAmount: amount, date: null, estimate: true as const };
  const params = new URLSearchParams({ amount: String(amount), base, symbols });
  const response = await fetch("https://api.frankfurter.dev/v1/latest?" + params, { cache: "no-store", signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(6000)]) : AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error("Exchange rate unavailable");
  const parsed = Provider.parse(await readBoundedJson(response));
  if (parsed.amount !== amount || parsed.base !== base || !parsed.rates[symbols]) throw new Error("Invalid exchange rate");
  return { amount, base, symbols, convertedAmount: Math.round((parsed.rates[symbols] + Number.EPSILON) * 100) / 100, date: parsed.date, estimate: true as const };
}
export const convertCurrency = tool({ description: "Convert an amount using Frankfurter reference rates; the result is an estimate.", inputSchema: Input, execute: async (input, options) => convertCurrencyAmount(input, options.abortSignal) });

export async function getCurrencyQuote(currency: "USD" | "EUR" | "GBP", signal?: AbortSignal, date?: string) {
  if (date && !z.iso.date().safeParse(date).success) throw new Error("Invalid quote date");
  const params = new URLSearchParams({ amount: "1", base: currency, symbols: "INR" });
  const response = await fetch("https://api.frankfurter.dev/v1/" + (date ?? "latest") + "?" + params, { cache: "no-store", signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(6000)]) : AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error("Exchange rate unavailable");
  const data = Provider.parse(await readBoundedJson(response));
  if (data.base !== currency || data.amount !== 1 || !data.rates.INR || (date && data.date !== date)) throw new Error("Exchange rate unavailable");
  const quote = ExchangeQuote.parse({ rate: String(data.rates.INR), date: data.date });
  if (Number(quote.rate) <= 0) throw new Error("Exchange rate unavailable");
  return quote;
}
export async function verifyTripQuote(request: TripRequest, signal?: AbortSignal, latest = false) {
  if (!request.foreignBudget) return;
  let quote;
  try { quote = await getCurrencyQuote(request.foreignBudget.currency, signal, latest ? undefined : request.foreignBudget.quote.date); }
  catch { throw new PlanningError(503, "RATE_UNAVAILABLE", "The exchange rate could not be verified. Please retry or use an INR budget."); }
  if (quote.date !== request.foreignBudget.quote.date || Number(quote.rate) !== Number(request.foreignBudget.quote.rate)) {
    throw new PlanningError(409, "RATE_CHANGED", "The exchange rate has changed. Return to the form to review the latest estimate.", { budgetINR: "Review the updated exchange rate before generating." });
  }
}
