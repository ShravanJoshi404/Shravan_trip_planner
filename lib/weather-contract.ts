import { z } from "zod";
export const WeatherDay = z.strictObject({
  day: z.number().int().min(1).max(4), date: z.iso.date(), city: z.string().min(1).max(100),
  status: z.enum(["available", "partial", "future", "past", "unavailable"]),
  maxTemperatureC: z.number().finite().nullable(), maxPrecipitationProbabilityPercent: z.number().min(0).max(100).nullable(),
  fetchedAt: z.iso.datetime().nullable(),
});
export const WeatherResponse = z.strictObject({ days: z.array(WeatherDay).min(1).max(4) });
export type WeatherDay = z.infer<typeof WeatherDay>;
