import type { ModelId } from "./pricing";

export const tasks = ["chat", "classification", "summarization", "code", "rag", "agentic"] as const;
export const requirements = ["economy", "balanced", "frontier"] as const;
export type Task = typeof tasks[number];
export type Quality = typeof requirements[number];

type Assessment = {
  // Column order follows tasks above and MODEL_TIERS.md.
  tiers: readonly [Quality, Quality, Quality, Quality, Quality, Quality];
  evidence: string;
  tradeoff: string;
};

export const assessments: Record<ModelId, Assessment> = {
  "gpt-6.3-astra": {
    tiers: ["frontier", "frontier", "frontier", "frontier", "frontier", "frontier"],
    evidence: "https://developers.openai.com/api/docs/models/gpt-6.3-astra",
    tradeoff: "Complex coding, research and persistent reasoning support the high bar. Check task accuracy and reasoning-token use.",
  },
  "gpt-6.2-sol": {
    tiers: ["balanced", "frontier", "balanced", "frontier", "balanced", "frontier"],
    evidence: "https://developers.openai.com/api/docs/models/gpt-6.2-sol",
    tradeoff: "Everyday coding, tools and subagents support demanding technical use. Evaluate long-document fidelity separately.",
  },
  "gpt-6-luna": {
    tiers: ["economy", "balanced", "balanced", "economy", "economy", "economy"],
    evidence: "https://developers.openai.com/api/docs/models/gpt-6-luna",
    tradeoff: "Focused high-volume work fits constrained extraction and short summaries better than open-ended reasoning.",
  },
  "claude-fable-5-2": {
    tiers: ["frontier", "frontier", "frontier", "frontier", "frontier", "frontier"],
    evidence: "https://platform.claude.com/docs/en/models/overview",
    tradeoff: "Demanding reasoning and extended agent work justify a high ceiling. Test whether the extra reasoning cost buys accuracy.",
  },
  "claude-opus-5-5": {
    tiers: ["frontier", "frontier", "frontier", "frontier", "frontier", "frontier"],
    evidence: "https://platform.claude.com/docs/en/models/overview",
    tradeoff: "Sustained coding and knowledge work support complex tools and synthesis. Check long-run agent reliability.",
  },
  "claude-sonnet-5-5": {
    tiers: ["balanced", "frontier", "frontier", "balanced", "balanced", "balanced"],
    evidence: "https://platform.claude.com/docs/en/models/overview",
    tradeoff: "A general speed and capability compromise. More confidence in bounded transformation than long autonomous runs.",
  },
  "claude-haiku-5-5": {
    tiers: ["economy", "balanced", "economy", "economy", "economy", "economy"],
    evidence: "https://platform.claude.com/docs/en/models/overview",
    tradeoff: "High-volume classification and routing are documented strengths. Test open-ended synthesis carefully.",
  },
  "gemini-4-carbon": {
    tiers: ["frontier", "frontier", "frontier", "frontier", "frontier", "frontier"],
    evidence: "https://ai.google.dev/gemini-api/docs/models/gemini-4-carbon",
    tradeoff: "Advanced software and scientific reasoning support demanding use. Verify evidence attribution on your corpus.",
  },
  "gemini-4-neon": {
    tiers: ["balanced", "frontier", "frontier", "frontier", "frontier", "balanced"],
    evidence: "https://ai.google.dev/gemini-api/docs/models/gemini-4-neon",
    tradeoff: "Fast software engineering and knowledge work support coding and retrieval. Validate long chains of tool calls.",
  },
  "gemini-4-hydrogen": {
    tiers: ["balanced", "balanced", "balanced", "balanced", "balanced", "balanced"],
    evidence: "https://ai.google.dev/gemini-api/docs/models/gemini-4-hydrogen",
    tradeoff: "Everyday coding and agent workflows suggest broad competence. Reserve difficult multi-stage tasks for evaluation.",
  },
  "gemini-3.5-flash-lite": {
    tiers: ["economy", "balanced", "economy", "economy", "economy", "economy"],
    evidence: "https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite",
    tradeoff: "High-throughput document parsing and simple extraction support bounded labels. Test whole-agent behavior separately.",
  },
  "mistral-large-4-0": {
    tiers: ["frontier", "frontier", "frontier", "balanced", "frontier", "balanced"],
    evidence: "https://docs.mistral.ai/models/mistral-large-4-0",
    tradeoff: "Multilingual instruction following and domain reasoning support reading tasks. Require local tool and coding tests.",
  },
  "mistral-small-4-0-26-03": {
    tiers: ["balanced", "balanced", "balanced", "balanced", "balanced", "economy"],
    evidence: "https://docs.mistral.ai/models/mistral-small-4-0-26-03",
    tradeoff: "Combined instruction, reasoning and development capabilities support general work. Check long agent trajectories.",
  },
  "ministral-3-3b-25-12": {
    tiers: ["economy", "economy", "economy", "economy", "economy", "economy"],
    evidence: "https://docs.mistral.ai/models/ministral-3-3b-25-12",
    tradeoff: "Compact edge deployment and structured outputs make this a trial candidate for simple work. Check omissions and format errors.",
  },
  "deepseek-v4-pro": {
    tiers: ["balanced", "frontier", "frontier", "frontier", "frontier", "balanced"],
    evidence: "https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro",
    tradeoff: "Published high-effort reasoning and coding evidence informs coding and knowledge tiers. Lower effort or fewer reasoning tokens may change results.",
  },
  "deepseek-flash": {
    tiers: ["balanced", "balanced", "balanced", "balanced", "balanced", "balanced"],
    evidence: "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash",
    tradeoff: "Agent-task training and adjustable reasoning support varied use. Validate the actual effort setting and tool traces.",
  },
  "zai-org/GLM-5.3": {
    tiers: ["balanced", "balanced", "balanced", "frontier", "balanced", "frontier"],
    evidence: "https://huggingface.co/zai-org/GLM-5.3",
    tradeoff: "Coding and long-horizon evaluations support code and agent use. General knowledge transfer is less certain.",
  },
  "deepseek-ai/DeepSeek-V4.1-Flash": {
    tiers: ["balanced", "balanced", "balanced", "balanced", "balanced", "balanced"],
    evidence: "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash",
    tradeoff: "Same family as direct Flash. Exercise the hosted precision and tool API before migrating.",
  },
  "Qwen/Qwen3.5-9B": {
    tiers: ["economy", "balanced", "economy", "economy", "economy", "economy"],
    evidence: "https://huggingface.co/Qwen/Qwen3.5-9B",
    tradeoff: "Compact model with published instruction and tool evaluations. Check difficult retrieval and multi-step failures.",
  },
};

export function tierFor(id: ModelId, task: Task): Quality {
  return assessments[id].tiers[tasks.indexOf(task)];
}

export function qualifies(id: ModelId, task: Task, required: Quality) {
  return requirements.indexOf(tierFor(id, task)) >= requirements.indexOf(required);
}
