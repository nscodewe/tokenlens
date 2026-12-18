import { z } from "zod";
import { models, type Provider } from "../../data/pricing";
import { assumptionsSchema, lineLimit, workloadLineSchema, workloadSchema } from "../../schemas/workload";

const defaults = assumptionsSchema.parse({});
const fields = workloadLineSchema.shape;
const text = z.string().max(32);
const draftLine = z.strictObject({
  name: z.string().max(80),
  provider: fields.provider,
  modelId: fields.modelId,
  task: fields.task,
  quality: fields.quality,
  monthlyRequests: text,
  avgInputTokens: text,
  avgOutputTokens: text,
  repeatedPrefixPercent: text,
  batchEligiblePercent: text,
});

const draftSchema = z.strictObject({
  version: z.literal(1),
  lines: z.array(draftLine).max(lineLimit),
  policy: z.strictObject({
    cacheHitPercent: text,
    routePercent: text,
    storageHours: text,
    deepSeekPeriod: assumptionsSchema.shape.deepSeekPeriod.unwrap(),
  }),
});

export type Draft = z.infer<typeof draftSchema>;
export type DraftLine = Draft["lines"][number];
export type Policy = Draft["policy"];

export function providerFields(provider: Provider) {
  return { provider, modelId: models.find(model => model.provider === provider)!.id };
}

export function newLine(): DraftLine {
  return {
    name: "", ...providerFields("openai"), task: "chat", quality: "balanced",
    monthlyRequests: "", avgInputTokens: "", avgOutputTokens: "",
    repeatedPrefixPercent: "0", batchEligiblePercent: "0",
  };
}

export function newDraft(example = false): Draft {
  return {
    version: 1,
    lines: [example ? {
      ...newLine(), name: "Support assistant", provider: "anthropic", modelId: "claude-sonnet-5-5",
      monthlyRequests: "120000", avgInputTokens: "2400", avgOutputTokens: "350",
      repeatedPrefixPercent: "50", batchEligiblePercent: "20",
    } : newLine()],
    policy: {
      cacheHitPercent: String(defaults.cacheHitPercent), routePercent: String(defaults.routePercent),
      storageHours: String(defaults.storageHours), deepSeekPeriod: defaults.deepSeekPeriod,
    },
  };
}

export function appendLine(draft: Draft, from?: DraftLine): Draft {
  if (draft.lines.length >= lineLimit) return draft;
  const line = from
    ? { ...from, name: from.name ? from.name.slice(0, 73) + " (copy)" : "" }
    : newLine();
  return { ...draft, lines: [...draft.lines, line] };
}

const sample = JSON.stringify(draftSchema.parse(newDraft(true)));
export function isExample(draft: Draft) {
  return draft.lines.length === 1 && JSON.stringify(draftSchema.safeParse(draft).data) === sample;
}

// Reject exponent notation and excessive fractional digits before Number can
// silently discard precision. The engine schemas own numeric bounds and limits.
function numeric(raw: string, decimal = false) {
  return (decimal ? /^\d+(\.\d{1,2})?$/ : /^\d+$/).test(raw) ? Number(raw) : NaN;
}

export function validateDraft(draft: Draft) {
  const errors: Record<string, string> = {};
  const lines = draft.lines.map((row, index) => {
    const { name, ...fields } = row;
    if (name.length > 80) errors[`${index}-name`] = "Use up to 80 characters.";
    const parsed = workloadLineSchema.safeParse({
      ...fields,
      monthlyRequests: numeric(row.monthlyRequests),
      avgInputTokens: numeric(row.avgInputTokens),
      avgOutputTokens: numeric(row.avgOutputTokens),
      repeatedPrefixPercent: numeric(row.repeatedPrefixPercent, true),
      batchEligiblePercent: numeric(row.batchEligiblePercent, true),
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        errors[`${index}-${key}`] = issue.code === "custom" ? issue.message
          : key.endsWith("Percent") ? "Use 0–100 with up to two decimal places."
          : "Enter a whole number from 0 to 9,007,199,254,740,991.";
      }
    }
    return parsed.data;
  });
  const policy = assumptionsSchema.safeParse({
    cacheHitPercent: numeric(draft.policy.cacheHitPercent, true),
    routePercent: numeric(draft.policy.routePercent, true),
    storageHours: numeric(draft.policy.storageHours),
    deepSeekPeriod: draft.policy.deepSeekPeriod,
  });
  if (!policy.success) {
    for (const issue of policy.error.issues) {
      const key = String(issue.path[0]);
      errors[key] = key === "storageHours" ? "Enter 1–744 whole hours."
        : "Use 0–100 with up to two decimal places.";
    }
  }
  const workload = workloadSchema.safeParse({ lines });
  if (!lines.length || lines.length > lineLimit) errors.lines = `Add 1–${lineLimit} workloads.`;
  return {
    errors,
    valid: workload.success && policy.success && !Object.keys(errors).length
      ? { workload: workload.data, policy: policy.data } : null,
  };
}

export const storageKey = "tokenlens.workloads";
type StorageAccess = () => Pick<Storage, "getItem" | "setItem" | "removeItem">;
const browserStorage: StorageAccess = () => window.localStorage;

// Blanks are intentional while editing. Validate the remaining fields with
// neutral stand-ins without writing those stand-ins into the saved draft.
export function storable(draft: Draft) {
  if (!draftSchema.safeParse(draft).success) return false;
  const policy = draft.policy;
  const checked = validateDraft({
    ...draft,
    lines: draft.lines.map(line => ({
      ...line, monthlyRequests: line.monthlyRequests || "0",
      avgInputTokens: line.avgInputTokens || "0", avgOutputTokens: line.avgOutputTokens || "0",
      repeatedPrefixPercent: line.repeatedPrefixPercent || "0",
      batchEligiblePercent: line.batchEligiblePercent || "0",
    })),
    policy: {
      ...policy, cacheHitPercent: policy.cacheHitPercent || String(defaults.cacheHitPercent),
      routePercent: policy.routePercent || String(defaults.routePercent),
      storageHours: policy.storageHours || String(defaults.storageHours),
    },
  });
  return Object.keys(checked.errors).every(key => key === "lines");
}

export type DraftStatus = "example" | "saved" | "invalid" | "unavailable" | "unsaved" | "cleared";

export function restoreDraft(access = browserStorage): { draft: Draft; status: DraftStatus } {
  let raw;
  try {
    raw = access().getItem(storageKey);
  } catch {
    return { draft: newDraft(), status: "unavailable" };
  }
  if (raw === null) return { draft: newDraft(true), status: "example" };
  try {
    const draft = draftSchema.parse(JSON.parse(raw));
    if (storable(draft)) return { draft, status: "saved" };
  } catch {
    // Preserve the original until the next edit or explicit clear.
  }
  return { draft: newDraft(), status: "invalid" };
}

export function persistDraft(draft: Draft | null, access = browserStorage): DraftStatus {
  try {
    if (draft === null) {
      access().removeItem(storageKey);
      return "cleared";
    }
    if (!storable(draft)) return "unsaved";
    access().setItem(storageKey, JSON.stringify(draft));
    return "saved";
  } catch {
    return "unavailable";
  }
}
