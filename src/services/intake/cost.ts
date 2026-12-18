import { z } from "zod";
import { findModel } from "../../data/pricing";
import { price } from "../../engine/money";

// Global Standard, default 30-minute writes. Checked 2026-12-18.
// https://developers.openai.com/api/docs/models/gpt-6-luna
export const modelId = "gpt-6-luna";
export const maxOutput = 2048;
const model = findModel("openai", modelId)!;
const long = model.long!;

// Reserve even the full context at long write rates. No tokenizer estimate
// or assumed discount can weaken the bound. All ledger values are pico-USD.
export const reservation = price(BigInt(model.context), long.rates.write!)
  + price(BigInt(maxOutput), long.rates.output);
export const dailyLimit = BigInt("5000000000000");

const count = z.int().nonnegative().max(model.context);
const usageSchema = z.object({
  input_tokens: count.positive(),
  output_tokens: count.max(maxOutput),
  total_tokens: count,
  input_tokens_details: z.object({
    cached_tokens: count,
    cache_write_tokens: count.optional(),
  }),
});

export function usageCost(raw: unknown) {
  const usage = usageSchema.safeParse(raw);
  if (!usage.success) return null;
  const { input_tokens: input, output_tokens: output, total_tokens, input_tokens_details } = usage.data;
  const reads = input_tokens_details.cached_tokens;
  // If write telemetry is absent, bill all non-reads as writes.
  const writes = input_tokens_details.cache_write_tokens ?? input - reads;
  if (input + output !== total_tokens || reads + writes > input) return null;
  const rates = input > long.above ? long.rates : model.rates;
  return price(BigInt(input - reads - writes), rates.input)
    + price(BigInt(reads), rates.read!)
    + price(BigInt(writes), rates.write!)
    + price(BigInt(output), rates.output);
}
