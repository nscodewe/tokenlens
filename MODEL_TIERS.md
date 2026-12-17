# Task-specific quality tiers

Reviewed 2026-12-17. Each model ID links to the provider documentation or author model card used for its row. These are TokenLens screening judgments. The sources describe capabilities and, in some cases, evaluations. They do not certify these tiers or promise equivalent behavior. No workload evaluation was performed.

- **F — frontier** for demanding tasks where the user wants to stay at the highest tier.
- **B — balanced** for general production work with an acceptable error budget. Both B and F qualify.
- **E — economy** for constrained work where the user wants the cheapest candidate to test. All tiers qualify.

## Evidence and judgments

| Model and evidence | Chat | Classification / extraction | Summarization | Code generation | RAG / Q&A | Agentic / multi-step | Judgment and trade-off |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [gpt-6.3-astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | F | F | F | F | F | F | Complex coding, research and persistent reasoning support the high bar. Check task accuracy and reasoning-token use. |
| [gpt-6.2-sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | B | F | B | F | B | F | Everyday coding, tools and subagents support demanding technical use. Evaluate long-document fidelity separately. |
| [gpt-6-luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | E | B | B | E | E | E | Focused high-volume work fits constrained extraction and short summaries better than open-ended reasoning. |
| [claude-fable-5-2](https://platform.claude.com/docs/en/models/overview) | F | F | F | F | F | F | Demanding reasoning and extended agent work justify a high ceiling. Test whether the extra reasoning cost buys accuracy. |
| [claude-opus-5-5](https://platform.claude.com/docs/en/models/overview) | F | F | F | F | F | F | Sustained coding and knowledge work support complex tools and synthesis. Check long-run agent reliability. |
| [claude-sonnet-5-5](https://platform.claude.com/docs/en/models/overview) | B | F | F | B | B | B | A general speed and capability compromise. More confidence in bounded transformation than long autonomous runs. |
| [claude-haiku-5-5](https://platform.claude.com/docs/en/models/overview) | E | B | E | E | E | E | High-volume classification and routing are documented strengths. Test open-ended synthesis carefully. |
| [gemini-4-carbon](https://ai.google.dev/gemini-api/docs/models/gemini-4-carbon) | F | F | F | F | F | F | Advanced software and scientific reasoning support demanding use. Verify evidence attribution on your corpus. |
| [gemini-4-neon](https://ai.google.dev/gemini-api/docs/models/gemini-4-neon) | B | F | F | F | F | B | Fast software engineering and knowledge work support coding and retrieval. Validate long chains of tool calls. |
| [gemini-4-hydrogen](https://ai.google.dev/gemini-api/docs/models/gemini-4-hydrogen) | B | B | B | B | B | B | Everyday coding and agent workflows suggest broad competence. Reserve difficult multi-stage tasks for evaluation. |
| [gemini-3.5-flash-lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) | E | B | E | E | E | E | High-throughput document parsing and simple extraction support bounded labels. Test whole-agent behavior separately. |
| [mistral-large-4-0](https://docs.mistral.ai/models/mistral-large-4-0) | F | F | F | B | F | B | Multilingual instruction following and domain reasoning support reading tasks. Require local tool and coding tests. |
| [mistral-small-4-0-26-03](https://docs.mistral.ai/models/mistral-small-4-0-26-03) | B | B | B | B | B | E | Combined instruction, reasoning and development capabilities support general work. Check long agent trajectories. |
| [ministral-3-3b-25-12](https://docs.mistral.ai/models/ministral-3-3b-25-12) | E | E | E | E | E | E | Compact edge deployment and structured outputs make this a trial candidate for simple work. Check omissions and format errors. |
| [deepseek-v4-pro](https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro) | B | F | F | F | F | B | Published high-effort reasoning and coding evidence informs coding and knowledge tiers. Lower effort or fewer reasoning tokens may change results. |
| [deepseek-flash](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash) | B | B | B | B | B | B | Agent-task training and adjustable reasoning support varied use. Validate the actual effort setting and tool traces. |
| [zai-org/GLM-5.3](https://huggingface.co/zai-org/GLM-5.3) | B | B | B | F | B | F | Coding and long-horizon evaluations support code and agent use. General knowledge transfer is less certain. |
| [deepseek-ai/DeepSeek-V4.1-Flash](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash) | B | B | B | B | B | B | Same family as direct Flash. Exercise the hosted precision and tool API before migrating. |
| [Qwen/Qwen3.5-9B](https://huggingface.co/Qwen/Qwen3.5-9B) | E | B | E | E | E | E | Compact model with published instruction and tool evaluations. Check difficult retrieval and multi-step failures. |

## How to interpret the matrix

Classification rewards instruction following, extraction and output consistency. Chat and summaries require conversational stability and faithful compression. For retrieval, we weight evidence use and knowledge synthesis more heavily than context length alone. Code and agent tiers favor demonstrated programming, tool use and sustained reasoning. Where evidence is indirect, the mapping is an engineering prior, especially for chat, summaries and retrieval. High-effort evaluations may involve additional billable reasoning tokens.

Screen by the requested task and hard token limits first. Rank qualifying options by modeled spend. The routing scenario preserves the same floor on both branches. Lower cost does not establish quality parity. Compare candidates on representative prompts, held-out edge cases, failure costs, latency and tool traces before switching. Hosted variants may differ in quantization, tokenizer, serving configuration and tool support.
