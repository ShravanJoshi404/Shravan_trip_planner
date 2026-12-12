import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { MISSING_KEY_MESSAGE, describeGeminiError, hasGeminiKey } from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";
import { quotes, quoteSelectionSchema } from "@/lib/quotes";

export async function POST() {
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  try {
    const { output } = await generateText({
      model: google(GEMINI_MODEL),
      output: Output.object({ schema: quoteSelectionSchema }),
      system: "Select one quote ID from the supplied collection. Return the structured selection.",
      prompt: "Choose a famous personality's quote. Variety seed: " + crypto.randomUUID() + ". Collection: " + JSON.stringify(quotes),
      maxOutputTokens: 120,
      abortSignal: AbortSignal.timeout(20_000),
    });
    const { id } = quoteSelectionSchema.parse(output);
    return Response.json({ ...quotes[id], model: GEMINI_MODEL });
  } catch (error) {
    return Response.json({ error: describeGeminiError(error) }, { status: 502 });
  }
}