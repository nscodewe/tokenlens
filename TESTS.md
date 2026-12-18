# TokenLens automated tests

Run `npm ci` once, then `npm run test` from the repository root. To see individual case names use `npm run test -- --reporter=verbose`. To run one suite, append its path after `npm run test --`. No credentials, browser or network calls are needed for the tests.

## Inventory

Vitest runs 128 cases across eleven files. Parameterized inputs count as separate cases. The suite checks stored prices against local documentation. It cannot detect later changes on provider websites.

### src/schemas/token-count.test.ts (10)

- Accept zero, one and the maximum safe integer.
- Reject negative, fractional, unsafe, infinite, NaN, string and null counts.

### src/schemas/workload.test.ts (23)

- Twenty invalid-line cases cover provider mismatch, unknown provider or model, negative, string, NaN and unsafe request counts, infinite or fractional input, negative or over-limit output, combined context overflow, separate input overflow, unknown quality or task, out-of-range shares, excess decimal places, tiny exponent-form percentages and an unexpected cost field. A single bad line rejects the workload.
- Enforce the workload length bounds.
- Accept exact combined and separate input/output boundaries.
- Reject invalid storage duration, routing and cache assumptions, unsupported DeepSeek periods and unknown overrides.

### src/data/registry.test.ts (3)

- Check the provider counts, valid decimal rates and disabled Mistral cache tariffs.
- Match each model, threshold, off-peak band, cache, storage and batch rate to its pricing document.
- Match all six task assessments, evidence links and trade-offs to the quality matrix.

### src/engine/tariffs.test.ts (15)

1. Input plus output baseline.
2. OpenAI whole-request long pricing including batch and cache.
3. Haiku threshold on total prompt length.
4. Prefix-only Claude write and read charges with an uncached suffix.
5. Below-minimum prefixes and uneconomic writes.
6. Explicit Flash-Lite storage and the rejection of expensive retention.
7. Discounted Gemini batch reads with a cold start.
8. Whole-request batch eligibility for both token types.
9. One warm pool beats two cold pools at low volume.
10. Two independent Claude pools at higher volume.
11. Mistral cache blocks and unverified batch stacking.
12. Cache-only plan beats full batching.
13. DeepSeek prefix discovery and off-peak pricing.
14. Hosted model without verified cache eligibility or discounted batch.
15. Half-up display rounding and rate precision guard.

### src/engine/optimizer.test.ts (12)

1. Cheapest qualifying switch, monthly and annual savings, separate Meterline commitment.
2. Ranked top three with task-specific tiers and evidence.
3. Routing split with exact retained and transferred charges.
4. Frontier floor on routed traffic.
5. Alternative context-window exclusion.
6. Unresolved quality requirement without a fabricated saving.
7. Efficient incumbent and independent savings floor.
8. Exact multi-line sums including sub-cent amounts.
9. No simultaneous routing and replacement or displaced-model discounts.
10. Zero requests.
11. Maximum safe request count and unsafe-value rejection.
12. Reconciliation over all 19 models and six tasks, including request conservation and signed contribution totals.

### src/lib/analyzer/draft.test.ts (11)

- Restore versioned drafts with names, incomplete fields and policy overrides, then clear the saved record.
- Reject six invalid payloads covering malformed JSON, null, wrong version, invalid number syntax, mismatched provider and invalid storage hours.
- Recover from storage failures when reading, writing and clearing.
- Keep the previous saved draft when the new input exceeds safe integer bounds.
- Duplicate a line, change provider independently and calculate both workloads.
- Restore zero lines and block analysis until a workload is added.

### src/lib/analyzer/report.test.ts (9)

- Preserve very large and signed sub-cent amounts as decimal strings.
- Round-trip an extreme report through JSON and compare its annual amount and live preview with the engine.
- Handle a zero baseline, finite zero-width chart bars and small residual percentages.
- Treat an efficient workload as eligible for price watching independently of Meterline savings.
- Return zero alternatives when no other candidate fits.
- Check amounts one trillionth of a dollar below $50, exactly $50, exactly $1,000 and one trillionth above $1,000.

### src/schemas/intake.test.ts (16)

- Preserve independent inferred-field lists across multiple lines.
- Reject fourteen bad fields in the second line. The cases cover a mismatched provider, generic model ID, excessive output, string request count, negative input, excessive decimal precision, percentage over 100, invalid quality and task, missing inference metadata, unknown or duplicate inference keys, unsolicited cost and oversized name.
- Reject empty results, seven workloads and unsolicited recommendations.

### src/services/intake/ledger.test.ts (6)

- Race 100 distinct buckets against the shared $5 budget with no responses.
- Reject overlapping requests for the same IP and release the lease on settlement.
- Deny the sixth attempt in one window.
- Verify exact-cap admission, partial refunds, overcharging rejection and duplicate settlement protection.
- Isolate late settlement and refuse dispatch during UTC rollover.
- Check reads, writes, ordinary and output charges across the long-context threshold, missing writes and inconsistent telemetry.

### src/services/intake/handler.test.ts (15)

- Verify reserve → bounded structured extraction → usage settlement and no-store output.
- Reject malformed, oversized, extra and blank inputs before network access.
- Fail closed for missing provider or Redis credentials.
- Block three distinct reservation responses (IP limit, budget and unknown).
- Hide Upstash failures without making a provider request.
- Reconcile three billed failures (incomplete, refusal and malformed JSON).
- Keep the hold for absent or inconsistent usage, provider HTTP errors and network failures.
- Abort a timed-out provider call without retry or refund.
- Fall back after an unconfirmed settlement.
- Ignore spoofed headers outside the Vercel trust boundary and hash addresses.
- Compare the exact runtime instructions and generated JSON schema with PROMPTS.md.

### src/services/reports.test.ts (8)

Run `npm run test -- src/services/reports.test.ts`. These are local tests with mocked HTTP.

- Recompute exact example savings and exclude private data.
- Reject forged amounts, free-text names, invalid email and oversized input.
- Separate the private lead and send only the canonical report URL.
- Generate a share link with no email.
- Preserve the URL after absent or failing email service.
- Fail closed on missing configuration, Redis outage and throttling.
- Suppress email after failed persistence.
- Reject invalid identifiers and contaminated snapshots, and distinguish missing records.

Hosted verification requires the migrated database, configured Redis, a verified sender and a controlled inbox. Check that browser roles cannot read either table or execute save_report, that the public HTML and social preview exclude private fields, and that an accepted message arrives with the correct URL.

## Intake test scope

Run only this phase with `npm run test -- src/schemas/intake.test.ts src/services/intake`. The tests use synthetic responses and mocked HTTP. Wasmoon executes the production Lua scripts against simulated Redis commands. The tests do not verify network behavior, actual Redis expiry, edge headers, live OpenAI output quality or provider billing.

For a separate live smoke test use an isolated deployment with dedicated credentials as described in README.md. Check a two-task example, edit an inferred field, confirm and compare with manual entry. Check usage against the provider console and the UTC Redis total. Verify repeat calls receive 429, the rate window expires and missing credentials leave the manual draft intact. Live calls incur charges.
