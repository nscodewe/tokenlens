import { z } from "zod";
import { assumptionsSchema, workloadSchema } from "./workload";

export const spendBands = ["Under $1k", "$1k–$10k", "$10k–$100k", "$100k+"] as const;
export const saveRequest = z.strictObject({
  workload: workloadSchema,
  policy: assumptionsSchema,
  lead: z.strictObject({
    email: z.string().trim().max(254).pipe(z.email()),
    company: z.string().trim().max(120).optional(),
    role: z.string().trim().max(80).optional(),
    spend: z.enum(["", ...spendBands]).optional(),
    followUp: z.boolean().default(false),
  }).optional(),
});

const usd = z.string().regex(/^\d{1,40}\.\d{2,12}$/);
const amounts = { baseline: usd, optimized: usd, monthly: usd };
const model = z.string().regex(/^[a-zA-Z0-9_./-]{1,128}$/);
const count = z.int().nonnegative();
// Historical IDs remain readable after a catalog update. No free-text fields.
export const publicSnapshot = z.strictObject({
  version: z.literal(1), checked: z.iso.date(), example: z.boolean(),
  ...amounts, annual: usd, commitment: usd, policy: assumptionsSchema,
  lines: z.array(z.strictObject({
    ...amounts, current: model, requests: count, input: count, output: count,
    selected: z.array(z.strictObject({ model, requests: count })).max(2),
    caching: usd, batching: usd,
  })).min(1).max(100),
});
export const savedLink = z.strictObject({
  url: z.url({ protocol: /^https?$/ }), email: z.enum(["accepted","failed","none"]),
});
