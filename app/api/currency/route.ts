import { getCurrencyQuote } from "@/lib/currency";
import { z } from "zod";
const Foreign = z.enum(["USD", "EUR", "GBP"]);
export async function GET(request: Request) {
  try {
    const currency = Foreign.parse(new URL(request.url).searchParams.get("currency"));
    return Response.json(await getCurrencyQuote(currency, request.signal), { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Exchange rate unavailable. Please retry or choose INR." }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
