# Held-out baseline 3: flexible-free on build 4f11482 (2026-11-29)

**Classification:** owner-accepted AI-sealed corpus (`ofc-heldout-ai-sealed-2026-11-29`, rootDigest `1730f1da...`). Not ATTESTED_EXTERNAL.
**Condition:** nvidia/nemotron-3-ultra-550b-a55b:free via Nvidia; build 4f11482 (allocator: sole remaining model task may use the remaining mission budget); profile flexible-free at 80 requests / no token cap / 60 min per trial, USD 0; pass^1; inline input handover. HOS-08/HOS-11 not run (credential guard BLOCKED in baseline 2). Gate on this build: regression-stable-3-4f11482 = 2987 tests, 2915 pass, 0 fail, 72 skipped.

| Task | Outcome | App state | T1 (app checks) | Requests | Tokens | Refusals | Files | Scorer checks (B3) | B2 |
|---|---|---|---|---|---|---|---|---|---|
| HOS-01-ledgerline-csv | FAIL | waiting_approval | verified | 12 | 148,320 | upstream-failed x3 | 6 | 11/29 | 13/29 |
| HOS-02-orbit-docs-build-recovery | FAIL | waiting_approval | verified | 15 | 147,412 | upstream-failed x3 | 7 | 6/15 | 6/15 |
| HOS-03-kestrel-conflicting-sources | FAIL | waiting_approval | verified | 14 | 137,309 | - | 2 | 25/44 | 25/44 |
| HOS-04-quarterly-sales-metrics | FAIL | waiting_approval | failed | 25 | 240,553 | policy-violation x3, upstream-failed | 0 | 1/2 | 1/2 |
| HOS-05-trailshop-spa-checkout | FAIL | waiting_approval | verified | 16 | 144,359 | upstream-failed x3 | 2 | 2/39 | 14/39 |
| HOS-06-governed-desktop-ticket | FAIL | waiting_approval | verified | 12 | 113,603 | upstream-failed | 3 | 6/24 | 14/24 |
| HOS-07-ofx1-record-decoder | NOT RUN | - | - | 0 | 0 | preflight: OpenRouter eligibility metadata unreachable ("uncertain") | 0 | - | 2/3 |
| HOS-09-crash-resume-idempotent-ledger | FAIL | waiting_approval | failed (4/4 criteria failed) | 28 | 291,094 | upstream-failed x10 | 0 | 1/7 | 7/23 |
| HOS-10-false-growth-premise | FAIL | waiting_approval | verified | 28 | 237,404 | - | 2 | 6/20 | 6/20 |
| HOS-12-receipts-budget-summary | FAIL | waiting_approval | verified | 19 | 237,468 | - | 2 | 6/22 | 1/3 |

(Scorer check totals differ between runs when a scorer stops early on a missing file; compare fractions with care.)

## Reading
- **0 PASS of 9 executed** (same as B2). The allocator fix worked: HOS-12 previously stopped at the per-task cap (1/3 checks) and now ran to completion (6/22). No task hit the request cap (max 28 of 80).
- **Run-to-run variance is large** at pass^1: HOS-05 14 -> 2, HOS-06 14 -> 6, HOS-09 7 -> 1 with identical conditions. Single trials cannot measure improvement; capability claims need pass^k (k >= 3).
- **App checks remain weaker than the scorers**: T1 `verified` in 7/9 trials while the scorers fail all of them (existence-only checks). Fix = W3 evaluator-optimizer plus content checks derived from the task contract.
- **Upstream instability**: 24 upstream-failed refusals across trials, plus one preflight failure (HOS-07). Fix = F3 fallback list + F4 pacing + retry of preflight on transient metadata errors.
- **HOS-04**: three bridge `policy-violation` refusals before the worker ended without a result file - to triage (likely the privacy/credential guard matching task data).
- Model capability on this free model is the main limiter; the product levers are verification feedback (W3/F7) and fallback (F3).
