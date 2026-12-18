import { z } from "zod";
import { models } from "../data/pricing";
import { workloadLineSchema } from "./workload";

export const descriptionLimit = 2000;
export const intakeRequest = z.strictObject({
  description: z.string().max(descriptionLimit).trim().min(1),
});

const fields = z.enum([...workloadLineSchema.keyof().options, "name"] as const);
const extractedLine = workloadLineSchema.safeExtend({
  name: z.string().max(80),
  modelId: z.enum(models.map(model => model.id)),
  inferred: z.array(fields).max(10).refine(keys => new Set(keys).size === keys.length),
});

export const extraction = z.strictObject({
  lines: z.array(extractedLine).max(6).refine(lines => lines.length > 0),
});
export type Extraction = z.infer<typeof extraction>;

export const failureCodes = z.enum(["invalid", "unavailable", "limited", "budget", "timeout", "failed"]);
