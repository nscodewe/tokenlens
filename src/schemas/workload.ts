import { z } from "zod";
import { findModel, fits, providers } from "../data/pricing";
import { requirements, tasks } from "../data/quality";
import { tokenCountSchema } from "./token-count";

// Do not round tiny exponent-form values down to zero during validation.
const percent = z.number().min(0).max(100).refine(
  value => /^\d+(\.\d{1,2})?$/.test(String(value)),
  "Use at most two decimal places",
);

export const workloadLineSchema = z.strictObject({
  provider: z.enum(providers),
  modelId: z.string().min(1).max(128),
  monthlyRequests: tokenCountSchema,
  avgInputTokens: tokenCountSchema,
  avgOutputTokens: tokenCountSchema,
  task: z.enum(tasks),
  quality: z.enum(requirements),
  repeatedPrefixPercent: percent,
  batchEligiblePercent: percent,
}).superRefine((line, ctx) => {
  const model = findModel(line.provider, line.modelId);
  if (!model) {
    ctx.addIssue({ code: "custom", path: ["modelId"], message: "Unknown model for this provider" });
    return;
  }
  if (!fits(model, line.avgInputTokens, line.avgOutputTokens)) {
    ctx.addIssue({
      code: "custom", path: ["avgOutputTokens"],
      message: "Input, output or combined context exceeds the model limit",
    });
  }
});

export const lineLimit = 100;
export const workloadSchema = z.strictObject({
  lines: z.array(workloadLineSchema).min(1).max(lineLimit),
});

// Estimates only. Apply the same assumptions to every comparison in a run.
export const assumptionsSchema = z.strictObject({
  cacheHitPercent: percent.default(80),
  routePercent: percent.default(25),
  deepSeekPeriod: z.enum(["peak", "offPeak"]).default("peak"),
  storageHours: z.int().min(1).max(744).default(720),
});

export type WorkloadLine = z.infer<typeof workloadLineSchema>;
export type Assumptions = z.infer<typeof assumptionsSchema>;
