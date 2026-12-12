import { z } from "zod";

export const quoteSelectionSchema = z.object({
  id: z.enum(["roosevelt", "lincoln", "shakespeare", "descartes"]),
});

// Established texts: Gemini selects an ID rather than inventing attribution.
export const quotes = {
  roosevelt: {
    quote: "The only thing we have to fear is fear itself.",
    author: "Franklin D. Roosevelt",
    source: "First inaugural address (1933)",
  },
  lincoln: {
    quote: "Government of the people, by the people, for the people, shall not perish from the earth.",
    author: "Abraham Lincoln",
    source: "Gettysburg Address (1863)",
  },
  shakespeare: {
    quote: "All the world's a stage.",
    author: "William Shakespeare",
    source: "As You Like It, Act II, Scene VII",
  },
  descartes: {
    quote: "I think, therefore I am.",
    author: "René Descartes",
    source: "Discourse on the Method (1637), English translation",
  },
} as const;

export const quoteResponseSchema = z.object({
  quote: z.string().trim().min(1),
  author: z.string().trim().min(1),
  source: z.string().trim().min(1),
  model: z.string().trim().min(1),
});