import { expect, it } from "vitest";
import { appendLine, newDraft, persistDraft, providerFields, restoreDraft, storageKey, validateDraft } from "./draft";
import { analyze } from "./report";

function store(initial: string | null = null) {
  let raw = initial;
  return () => ({
    getItem: (key: string) => key === storageKey ? raw : null,
    setItem: (_key: string, value: string) => { raw = value; },
    removeItem: () => { raw = null; },
  });
}

it("restores versioned workloads, optional names and policy after reload", () => {
  const access = store();
  const draft = appendLine(newDraft(true));
  draft.lines[1].name = "Night shift";
  draft.policy.storageHours = "48";
  draft.policy.deepSeekPeriod = "offPeak";
  expect(persistDraft(draft, access)).toBe("saved");
  expect(restoreDraft(access)).toEqual({ draft, status: "saved" });
  expect(analyze(draft)).toBeNull();
  expect(persistDraft(null, access)).toBe("cleared");
  expect(access().getItem(storageKey)).toBeNull();
});

it.each([
  "{", "null", JSON.stringify({ ...newDraft(true), version: 2 }),
  JSON.stringify({ ...newDraft(true), lines: [{ ...newDraft(true).lines[0], monthlyRequests: "1e9" }] }),
  JSON.stringify({ ...newDraft(true), lines: [{ ...newDraft(true).lines[0], provider: "mistral" }] }),
  JSON.stringify({ ...newDraft(true), policy: { ...newDraft(true).policy, storageHours: "0" } }),
])("rejects corrupt or incompatible saved data %#", raw => {
  expect(restoreDraft(store(raw))).toEqual({ status: "invalid", draft: newDraft() });
});

it("recovers when browser storage access throws", () => {
  const denied = () => { throw new Error("denied"); };
  expect(restoreDraft(denied).status).toBe("unavailable");
  expect(persistDraft(newDraft(), denied)).toBe("unavailable");
  expect(persistDraft(null, denied)).toBe("unavailable");
});

it("keeps the previous draft through invalid edits", () => {
  const access = store();
  const draft = newDraft(true);
  persistDraft(draft, access);
  draft.lines[0].avgInputTokens = "9007199254740993";
  expect(persistDraft(draft, access)).toBe("unsaved");
  expect(restoreDraft(access).draft).toEqual(newDraft(true));
  expect(validateDraft(draft).errors["0-avgInputTokens"]).toBeTruthy();
});

it("duplicates independently, changes provider and computes both lines", () => {
  const initial = newDraft(true);
  const draft = appendLine(initial, initial.lines[0]);
  Object.assign(draft.lines[1], providerFields("google"));
  draft.lines[1].monthlyRequests = "250";
  const result = analyze(draft)!;
  expect(result.lines.map(row => row.name)).toEqual(["Support assistant", "Support assistant (copy)"]);
  expect(result.lines.map(row => row.input.provider)).toEqual(["anthropic", "google"]);
  expect(result.lines[0].input.monthlyRequests).toBe(120000);
  expect(result.lines[1].input.monthlyRequests).toBe(250);
});

it("restores the empty state and prevents submitting it", () => {
  const access = store();
  const draft = { ...newDraft(), lines: [] };
  persistDraft(draft, access);
  expect(restoreDraft(access).draft.lines).toEqual([]);
  expect(analyze(draft)).toBeNull();
});
