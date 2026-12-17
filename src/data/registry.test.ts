import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { models, providers, snapshot, type Tariff } from "./pricing";
import { assessments, requirements, tasks } from "./quality";
import { price } from "../engine/money";

it("keeps the provider inventory, rate precision and disabled discounts explicit", () => {
  expect(providers.map(p => models.filter(m => m.provider === p).length)).toEqual([3, 4, 4, 3, 2, 3]);
  for (const model of models) {
    for (const r of [model.rates, model.long?.rates, model.offPeak]) {
      if (!r) continue;
      for (const pool of [r, r.batch]) {
        if (!pool) continue;
        for (const rate of [pool.input, pool.output, pool.read, pool.write, r.extendedWrite]) {
          if (rate !== null) expect(price(BigInt(1), rate)).toBeGreaterThan(BigInt(0));
        }
      }
    }
    if (model.provider === "mistral" && model.id !== "mistral-large-4-0") {
      expect(model.rates.read).toBeNull();
      expect(model.cache.mode).toBe("unverified");
    }
  }
});

it("matches every published tariff band to its dated pricing entry", () => {
  const doc = readFileSync("PRICING_SOURCES.md", "utf8").replaceAll("\r", "");
  for (const model of models) {
    const check = (rates: Tariff, suffix = "") => {
      const entry = `- ${model.id}${suffix}: input $${rates.input} / output $${rates.output} per 1M tokens — ${model.source} — checked ${snapshot.checked}`;
      const start = doc.indexOf(entry);
      expect(start, entry).toBeGreaterThanOrEqual(0);
      const block = doc.slice(start).split("\n\n")[0].split(`\n- ${model.id} (`)[0];
      if (rates.read && rates.write) {
        expect(block).toContain(`Prompt caching: write $${rates.write} / read $${rates.read} per 1M tokens`);
      }
      if (rates.read && !rates.write) expect(block).toContain(`read $${rates.read} per 1M tokens (excluded)`);
      if (rates.extendedWrite) expect(block).toContain(`write $${rates.extendedWrite} / read $${rates.read}`);
      if (rates.batch) {
        const batch = rates.batch;
        expect(block).toContain(`Batch: input $${batch.input} / output $${batch.output} per 1M tokens — ${model.batchSource} — checked ${snapshot.checked}`);
        if (batch.read) expect(block).toContain(`Batch prompt caching: write $${batch.write} / read $${batch.read}`);
      }
      if (model.cache.mode === "storage") expect(block).toContain(`$${model.cache.storagePerHour} per 1M tokens per hour`);
    };
    check(model.rates);
    if (model.long) check(model.long.rates, ` (above ${model.long.above} input tokens)`);
    if (model.offPeak) check(model.offPeak, " (off-peak)");
  }
});

it("matches all task placements, sources and judgments to the quality matrix", () => {
  const doc = readFileSync("MODEL_TIERS.md", "utf8");
  for (const model of models) {
    const { tiers, evidence, tradeoff } = assessments[model.id];
    expect(tiers).toHaveLength(tasks.length);
    for (const tier of tiers) expect(requirements).toContain(tier);
    const cells = tiers.map(t => t[0].toUpperCase()).join(" | ");
    expect(doc).toContain(`| [${model.id}](${evidence}) | ${cells} | ${tradeoff} |`);
  }
});
