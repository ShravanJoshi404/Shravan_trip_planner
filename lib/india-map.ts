import { z } from "zod";
import mapData from "@/data/india-map.json";

const point = z.tuple([z.number().finite(), z.number().finite()]);
const regionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(["state", "territory"]),
  path: z.string().startsWith("M"),
  bounds: z.tuple([
    z.number().finite(), z.number().finite(),
    z.number().positive(), z.number().positive(),
  ]),
  center: point,
  label: z.object({
    x: z.number().finite(),
    y: z.number().finite(),
    lines: z.array(z.string().min(1)).min(1),
    anchor: point.nullable(),
  }),
  inset: z.boolean(),
});

export type IndiaRegion = z.infer<typeof regionSchema>;

// Validate bundled data on the server before it reaches the interactive map.
export const indiaRegions = z.array(regionSchema).length(36).superRefine((regions, ctx) => {
  if (new Set(regions.map((region) => region.id)).size !== 36 ||
      regions.filter((region) => region.kind === "state").length !== 28) {
    ctx.addIssue({ code: "custom", message: "Expected 28 unique states and 8 union territories." });
  }
}).parse(mapData);