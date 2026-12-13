import { z } from "zod";
export const Currency = z.enum(["INR", "USD", "EUR", "GBP"]);
export const ExchangeQuote = z.strictObject({ rate: z.string().regex(/^\d{1,5}(?:\.\d{1,10})?$/).refine((value) => Number(value) > 0), date: z.iso.date() });
export const ForeignBudget = z.strictObject({ currency: z.enum(["USD", "EUR", "GBP"]), amountMinorUnits: z.number().int().positive().max(100_000_000_000), quote: ExchangeQuote });
export type ExchangeQuote = z.infer<typeof ExchangeQuote>;
export function parseForeignMinor(input: string) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(input.trim())) return Number.NaN;
  const [whole, fraction = ""] = input.trim().split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(amount) && amount > 0 && amount <= 100_000_000_000 ? amount : Number.NaN;
}
function fraction(rate: string) {
  const [whole, decimals = ""] = rate.split(".");
  return { numerator: BigInt(whole + decimals), denominator: BigInt(10) ** BigInt(decimals.length) };
}
export function foreignBudgetINR(cents: number, rate: string) {
  const { numerator, denominator } = fraction(rate);
  return Number((BigInt(cents) * numerator) / (BigInt(100) * denominator));
}
export function inrToForeignMinor(inr: number, rate: string) {
  const { numerator, denominator } = fraction(rate);
  if (numerator === BigInt(0)) return Number.NaN;
  const scaled = BigInt(inr) * BigInt(100) * denominator;
  return Number((scaled + numerator / BigInt(2)) / numerator);
}
export function formatForeign(amountMinor: number, currency: "USD" | "EUR" | "GBP") { return new Intl.NumberFormat("en", { style: "currency", currency }).format(amountMinor / 100); }
