# TokenLens pricing sources

USD per million billable text tokens on the standard direct API, or serverless for Together. These are list prices observed on 2026-12-17, not a promise of future rates. Each cache entry belongs to the model immediately above. Write means the total prefix rate on a miss, including ordinary input when there is no extra write charge. Storage uses token-hours. The engine uses the short write lifetime. Unlisted combinations are excluded.

## OpenAI

- gpt-6.3-astra: input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching: write $10 / read $0.4 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching (12h): write $20 / read $0.4 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch: input $4 / output $20 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch prompt caching: write $5 / read $0.2 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- gpt-6.3-astra (above 272000 input tokens): input $16 / output $60 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching: write $20 / read $0.8 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching (12h): write $40 / read $0.8 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch: input $8 / output $30 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch prompt caching: write $10 / read $0.4 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17

- gpt-6.2-sol: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching: write $2.5 / read $0.1 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching (12h): write $5 / read $0.1 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch prompt caching: write $1.25 / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- gpt-6.2-sol (above 272000 input tokens): input $4 / output $15 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching: write $5 / read $0.2 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching (12h): write $10 / read $0.2 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch: input $2 / output $7.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch prompt caching: write $2.5 / read $0.1 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17

- gpt-6-luna: input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching (12h): write $0.25 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch: input $0.05 / output $0.25 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch prompt caching: write $0.0625 / read $0.005 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- gpt-6-luna (above 272000 input tokens): input $0.2 / output $0.75 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching: write $0.25 / read $0.02 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Prompt caching (12h): write $0.5 / read $0.02 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch: input $0.1 / output $0.375 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- Batch prompt caching: write $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-17

[OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) requires a 1,024-token prefix. We assume explicit breakpoints and no incidental writes outside that prefix. The default write lasts 30 minutes. Above 272,000 input tokens, including cached tokens, the entire request changes band. Model pages in MODEL_TIERS.md document the input and output caps. Astra and Sol cap input at 922,000.

## Anthropic

- claude-fable-5-2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Prompt caching: write $10 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Prompt caching (1h): write $16 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Batch: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Batch prompt caching: write $5 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17

- claude-opus-5-5: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Prompt caching: write $5 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Prompt caching (1h): write $8 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Batch: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Batch prompt caching: write $2.5 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17

- claude-sonnet-5-5: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Prompt caching: write $2.5 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Prompt caching (1h): write $4 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Batch: input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Batch prompt caching: write $1.25 / read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17

- claude-haiku-5-5: input $0.1 / output $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Prompt caching (1h): write $0.20 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Batch: input $0.05 / output $0.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Batch prompt caching: write $0.0625 / read $0.005 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- claude-haiku-5-5 (above 100000 input tokens): input $0.5 / output $2.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Prompt caching: write $0.625 / read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Prompt caching (1h): write $1 / read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Batch: input $0.25 / output $1.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17
- Batch prompt caching: write $0.3125 / read $0.025 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing.md — checked 2026-12-17

[Claude model limits](https://platform.claude.com/docs/en/models/overview) and [cache rules](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) apply to the global Claude API. The selected models use a 512-token minimum and a five-minute default write. Batch stacks with cache modifiers. Haiku counts the entire prompt including cache reads and writes toward its 100,000-token threshold. Excludes restricted access variants.

## Google Gemini

- gemini-4-carbon: input $4 / output $20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Prompt caching: write $4 / read $0.20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch: input $2 / output $10 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch prompt caching: write $2 / read $0.1 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17

- gemini-4-neon: input $3 / output $15 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Prompt caching: write $3 / read $0.15 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch: input $1.5 / output $7.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch prompt caching: write $1.5 / read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17

- gemini-4-hydrogen: input $1.5 / output $7.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Prompt caching: write $1.5 / read $0.075 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch: input $0.75 / output $3.75 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch prompt caching: write $0.75 / read $0.0375 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17

- gemini-3.5-flash-lite: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Prompt caching: write $0.30 / read $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Explicit cache storage: $1.00 per 1M tokens per hour — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch: input $0.15 / output $1.25 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17

[Gemini caching](https://ai.google.dev/gemini-api/docs/caching?generate-content=true) and [minimums](https://docs.cloud.google.com/gemini/platform/models/capabilities/context-caching) inform the 4,096-token eligibility check. Gemini 4 uses implicit caching, including batch, without separate storage fees at this snapshot. Recheck before 2027-01-12 due to announced write billing changes. Only ordinary synchronous output limits are modeled. Flash-Lite uses separate input and output caps. Its explicit scenario assumes one persistent prefix, discounted reads on each use and prorated storage. No simultaneous implicit savings or explicit batch cache is projected.

## Mistral

- mistral-large-4-0: input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Prompt caching: write $0.7 / read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Batch: input $0.35 / output $1.05 per 1M tokens — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-17

- mistral-small-4-0-26-03: input $0.15 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Batch: input $0.075 / output $0.3 per 1M tokens — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-17

- ministral-3-3b-25-12: input $0.1 / output $0.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Batch: input $0.05 / output $0.05 per 1M tokens — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-17

[Mistral batch](https://docs.mistral.ai/inference/batch-processing) halves token rates. The current price table shows no cached rate for Small 4 or Ministral 3 3B. This takes precedence over older listings and general discount language. For Large 4, [prefix blocks](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) are 64 tokens. Batch plus cache is unverified. The [completion limit](https://docs.mistral.ai/api/endpoint/chat) shares the context budget. No separate output cap is assumed.

## DeepSeek

- deepseek-v4-pro: input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-17
- Prompt caching: write $1.32 / read $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-17
- deepseek-v4-pro (off-peak): input $0.66 / output $1.98 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-17
- Prompt caching: write $0.66 / read $0.022 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-17

- deepseek-flash: input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-17
- Prompt caching: write $0.3 / read $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-17
- deepseek-flash (off-peak): input $0.15 / output $0.6 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-17
- Prompt caching: write $0.15 / read $0.003 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-17

Two distinct direct endpoints are listed. Legacy aliases do not create a third tier. Default peak is a high-spend scenario, 01:00–04:00 and 06:00–10:00 UTC on weekdays outside Chinese public holidays. Select offPeak for other hours. There is no verified batch discount. [Persistence rules](https://api-docs.deepseek.com/guides/kv_cache/) require a complete stored prefix unit. No numerical minimum was published. We assume one warm-up for identical prompts and two for differing suffixes.

## Together AI

- zai-org/GLM-5.3: input $1.26 / output $3.96 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-17
- Prompt caching: write unverified / read $0.234 per 1M tokens (excluded) — https://docs.together.ai/docs/serverless/models — checked 2026-12-17

- deepseek-ai/DeepSeek-V4.1-Flash: input $0.30 / output $1.20 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-17
- Prompt caching: write unverified / read $0.006 per 1M tokens (excluded) — https://docs.together.ai/docs/serverless/models — checked 2026-12-17

- Qwen/Qwen3.5-9B: input $0.17 / output $0.25 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-17

Open weights served through Together. The [batch table](https://docs.together.ai/docs/inference/batch/overview) gives no discount to these text IDs. The quoted cached read prices alone cannot establish minimums and write behavior, so caching is excluded. The [chat API](https://docs.together.ai/reference/chat-completions) enforces the context limit. A separate output cap is unverified.

## Assignment assumption

Meterline is fictional. Page 3 of the Credex brief specifies 20% off list. TokenLens quotes that incremental scenario on remaining optimized list charges, separately from provider savings. It is neither a provider rate nor a verified offer.
