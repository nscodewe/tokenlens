export const providers = ["openai", "anthropic", "google", "mistral", "deepseek", "together"] as const;
export type Provider = typeof providers[number];

export const snapshot = {
  checked: "2026-12-17",
  effectiveAsOf: "2026-12-17",
  currency: "USD",
  unitTokens: 1_000_000,
} as const;

// Decimal USD per million text tokens. Null means never apply that rate.
export type Rates = {
  input: string;
  output: string;
  read: string | null;
  write: string | null;
};

export type Tariff = Rates & {
  extendedWrite: string | null;
  batch: Rates | null;
};

type CachePolicy =
  | { mode: "breakpoint"; minimum: number; ttlMinutes: number; extendedMinutes: number }
  | { mode: "implicit" | "blocks"; minimum: number }
  | { mode: "storage"; minimum: number; storagePerHour: string }
  | { mode: "persisted" | "unverified"; minimum: null };

export type Model = {
  provider: Provider;
  id: string;
  name: string;
  context: number;
  maxInput?: number;
  maxOutput: number | null;
  separateInputLimit?: boolean;
  source: string;
  cacheSource: string | null;
  batchSource: string | null;
  cache: CachePolicy;
  rates: Tariff;
  long?: { above: number; rates: Tariff };
  offPeak?: Tariff;
};

const openai = {
  provider: "openai",
  source: "https://developers.openai.com/api/docs/pricing",
  cacheSource: "https://developers.openai.com/api/docs/guides/prompt-caching",
  batchSource: "https://developers.openai.com/api/docs/pricing",
  cache: { mode: "breakpoint", minimum: 1024, ttlMinutes: 30, extendedMinutes: 720 },
} as const;

const anthropic = {
  provider: "anthropic",
  source: "https://platform.claude.com/docs/en/about-claude/pricing.md",
  cacheSource: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
  batchSource: "https://platform.claude.com/docs/en/about-claude/pricing.md",
  cache: { mode: "breakpoint", minimum: 512, ttlMinutes: 5, extendedMinutes: 60 },
} as const;

const google = {
  provider: "google",
  source: "https://ai.google.dev/gemini-api/docs/pricing",
  cacheSource: "https://ai.google.dev/gemini-api/docs/caching?generate-content=true",
  batchSource: "https://ai.google.dev/gemini-api/docs/pricing",
  cache: { mode: "implicit", minimum: 4096 },
} as const;

const mistral = {
  provider: "mistral",
  source: "https://docs.mistral.ai/inference/pricing",
  cacheSource: "https://docs.mistral.ai/inference/conversations/advanced/prompt-caching",
  batchSource: "https://docs.mistral.ai/inference/batch-processing",
  cache: { mode: "blocks", minimum: 64 },
} as const;

const deepseek = {
  provider: "deepseek",
  source: "https://api-docs.deepseek.com/quick_start/pricing/",
  cacheSource: "https://api-docs.deepseek.com/guides/kv_cache/",
  batchSource: null,
  cache: { mode: "persisted", minimum: null },
} as const;

const together = {
  provider: "together",
  source: "https://docs.together.ai/docs/serverless/models",
  cacheSource: null,
  batchSource: "https://docs.together.ai/docs/inference/batch/overview",
  cache: { mode: "unverified", minimum: null },
} as const;

const catalog = [
  {
    ...openai, id: "gpt-6.3-astra", name: "GPT-6.3 Astra",
    context: 1050000, maxInput: 922000, maxOutput: 128000,
    rates: {
      input: "8", output: "40", read: "0.4", write: "10",
      extendedWrite: "20", batch: {input: "4", output: "20", read: "0.2", write: "5"},
    },
    long: { above: 272000, rates: {
      input: "16", output: "60", read: "0.8", write: "20",
      extendedWrite: "40", batch: {input: "8", output: "30", read: "0.4", write: "10"},
    } },
  },
  {
    ...openai, id: "gpt-6.2-sol", name: "GPT-6.2 Sol",
    context: 1050000, maxInput: 922000, maxOutput: 128000,
    rates: {
      input: "2", output: "10", read: "0.1", write: "2.5",
      extendedWrite: "5", batch: {input: "1", output: "5", read: "0.05", write: "1.25"},
    },
    long: { above: 272000, rates: {
      input: "4", output: "15", read: "0.2", write: "5",
      extendedWrite: "10", batch: {input: "2", output: "7.5", read: "0.1", write: "2.5"},
    } },
  },
  {
    ...openai, id: "gpt-6-luna", name: "GPT-6 Luna",
    context: 1050000, maxOutput: 128000,
    rates: {
      input: "0.1", output: "0.5", read: "0.01", write: "0.125",
      extendedWrite: "0.25", batch: {input: "0.05", output: "0.25", read: "0.005", write: "0.0625"},
    },
    long: { above: 272000, rates: {
      input: "0.2", output: "0.75", read: "0.02", write: "0.25",
      extendedWrite: "0.5", batch: {input: "0.1", output: "0.375", read: "0.01", write: "0.125"},
    } },
  },
  {
    ...anthropic, id: "claude-fable-5-2", name: "Claude Fable 5.2",
    context: 1000000, maxOutput: 128000,
    rates: {
      input: "8", output: "40", read: "0.2", write: "10",
      extendedWrite: "16", batch: {input: "4", output: "20", read: "0.1", write: "5"},
    },
  },
  {
    ...anthropic, id: "claude-opus-5-5", name: "Claude Opus 5.5",
    context: 1000000, maxOutput: 128000,
    rates: {
      input: "4", output: "20", read: "0.2", write: "5",
      extendedWrite: "8", batch: {input: "2", output: "10", read: "0.1", write: "2.5"},
    },
  },
  {
    ...anthropic, id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5",
    context: 1000000, maxOutput: 128000,
    rates: {
      input: "2", output: "10", read: "0.1", write: "2.5",
      extendedWrite: "4", batch: {input: "1", output: "5", read: "0.05", write: "1.25"},
    },
  },
  {
    ...anthropic, id: "claude-haiku-5-5", name: "Claude Haiku 5.5",
    context: 1000000, maxOutput: 128000,
    rates: {
      input: "0.1", output: "0.5", read: "0.01", write: "0.125",
      extendedWrite: "0.20", batch: {input: "0.05", output: "0.25", read: "0.005", write: "0.0625"},
    },
    long: { above: 100000, rates: {
      input: "0.5", output: "2.5", read: "0.05", write: "0.625",
      extendedWrite: "1", batch: {input: "0.25", output: "1.25", read: "0.025", write: "0.3125"},
    } },
  },
  {
    ...google, id: "gemini-4-carbon", name: "Gemini 4 Carbon",
    context: 1048576, maxOutput: 65536,
    rates: {
      input: "4", output: "20", read: "0.20", write: "4",
      extendedWrite: null, batch: {input: "2", output: "10", read: "0.1", write: "2"},
    },
  },
  {
    ...google, id: "gemini-4-neon", name: "Gemini 4 Neon",
    context: 1048576, maxOutput: 65536,
    rates: {
      input: "3", output: "15", read: "0.15", write: "3",
      extendedWrite: null, batch: {input: "1.5", output: "7.5", read: "0.075", write: "1.5"},
    },
  },
  {
    ...google, id: "gemini-4-hydrogen", name: "Gemini 4 Hydrogen",
    context: 1048576, maxOutput: 65536,
    rates: {
      input: "1.5", output: "7.5", read: "0.075", write: "1.5",
      extendedWrite: null, batch: {input: "0.75", output: "3.75", read: "0.0375", write: "0.75"},
    },
  },
  {
    ...google, id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite",
    context: 1048576, maxOutput: 65536,
    separateInputLimit: true,
    cache: { mode: "storage", minimum: 4096, storagePerHour: "1.00" },
    rates: {
      input: "0.30", output: "2.50", read: "0.03", write: "0.30",
      extendedWrite: null, batch: {input: "0.15", output: "1.25", read: null, write: null},
    },
  },
  {
    ...mistral, id: "mistral-large-4-0", name: "Mistral Large 4",
    context: 1000000, maxOutput: null,
    rates: {
      input: "0.7", output: "2.1", read: "0.07", write: "0.7",
      extendedWrite: null, batch: {input: "0.35", output: "1.05", read: null, write: null},
    },
  },
  {
    ...mistral, id: "mistral-small-4-0-26-03", name: "Mistral Small 4",
    context: 256000, maxOutput: null,
    cache: { mode: "unverified", minimum: null },
    rates: {
      input: "0.15", output: "0.6", read: null, write: null,
      extendedWrite: null, batch: {input: "0.075", output: "0.3", read: null, write: null},
    },
  },
  {
    ...mistral, id: "ministral-3-3b-25-12", name: "Ministral 3 3B",
    context: 256000, maxOutput: null,
    cache: { mode: "unverified", minimum: null },
    rates: {
      input: "0.1", output: "0.1", read: null, write: null,
      extendedWrite: null, batch: {input: "0.05", output: "0.05", read: null, write: null},
    },
  },
  {
    ...deepseek, id: "deepseek-v4-pro", name: "DeepSeek V4 Pro",
    context: 1000000, maxOutput: 384000,
    rates: {
      input: "1.32", output: "3.96", read: "0.044", write: "1.32",
      extendedWrite: null, batch: null,
    },
    offPeak: {
      input: "0.66", output: "1.98", read: "0.022", write: "0.66",
      extendedWrite: null, batch: null,
    },
  },
  {
    ...deepseek, id: "deepseek-flash", name: "DeepSeek V4.1 Flash",
    context: 1000000, maxOutput: 384000,
    rates: {
      input: "0.3", output: "1.2", read: "0.006", write: "0.3",
      extendedWrite: null, batch: null,
    },
    offPeak: {
      input: "0.15", output: "0.6", read: "0.003", write: "0.15",
      extendedWrite: null, batch: null,
    },
  },
  {
    ...together, id: "zai-org/GLM-5.3", name: "GLM-5.3",
    context: 1048575, maxOutput: null,
    rates: {
      input: "1.26", output: "3.96", read: "0.234", write: null,
      extendedWrite: null, batch: null,
    },
  },
  {
    ...together, id: "deepseek-ai/DeepSeek-V4.1-Flash", name: "DeepSeek V4.1 Flash (Together)",
    context: 1000000, maxOutput: null,
    rates: {
      input: "0.30", output: "1.20", read: "0.006", write: null,
      extendedWrite: null, batch: null,
    },
  },
  {
    ...together, id: "Qwen/Qwen3.5-9B", name: "Qwen3.5 9B",
    context: 262144, maxOutput: null,
    rates: {
      input: "0.17", output: "0.25", read: null, write: null,
      extendedWrite: null, batch: null,
    },
  },
] as const satisfies readonly Model[];

export type ModelId = typeof catalog[number]["id"];
export type CatalogModel = Model & { id: ModelId; snapshot: typeof snapshot };
export const models: readonly CatalogModel[] = catalog.map(model => ({ ...model, snapshot }));

export function findModel(provider: Provider, id: string) {
  return models.find(model => model.provider === provider && model.id === id);
}

export function fits(model: Model, input: number, output: number) {
  return input <= (model.maxInput ?? model.context) &&
    (model.maxOutput === null || output <= model.maxOutput) &&
    (model.separateInputLimit || output <= model.context - input);
}
