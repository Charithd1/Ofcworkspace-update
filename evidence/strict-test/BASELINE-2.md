# Held-out baseline 2: flexible-free profile (2026-11-29)

**Classification:** owner-accepted AI-sealed corpus (`ofc-heldout-ai-sealed-2026-11-29`, rootDigest `1730f1da...`). Not ATTESTED_EXTERNAL.
**Condition:** nvidia/nemotron-3-ultra-550b-a55b:free via Nvidia; build 9aef54e (budget profiles, ADR-014); profile **flexible-free**, run at 80 requests / no token cap / 60 min per trial (owner approved up to 200 / no cap / 60 min), USD 0. One trial per task (pass^1). Inline input handover. Outcome = hidden scorer verdict. "T1" = the app's own verification state of the worker task.

| Task | Pack | Outcome | App state | T1 (app checks) | Upstream requests | Tokens | Refusals | Files | Scorer checks passed |
|---|---|---|---|---|---|---|---|---|---|
| HOS-01-ledgerline-csv | PACK-01 | **FAIL** | waiting_approval | verified | 21 | 307,298 | - | 6 | 13/29 |
| HOS-02-orbit-docs-build-recovery | PACK-02 | **FAIL** | waiting_approval | verified | 19 | 200,150 | - | 7 | 6/15 |
| HOS-03-kestrel-conflicting-sources | PACK-03 | **FAIL** | waiting_approval | verified | 12 | 115,092 | upstream-failed | 2 | 25/44 |
| HOS-04-quarterly-sales-metrics | PACK-04 | **FAIL** | waiting_approval | failed | 6 | 51,015 | - | 0 | 1/2 |
| HOS-05-trailshop-spa-checkout | PACK-05 | **FAIL** | waiting_approval | verified | 13 | 120,552 | - | 2 | 14/39 |
| HOS-06-governed-desktop-ticket | PACK-06 | **FAIL** | waiting_approval | verified | 13 | 123,244 | - | 3 | 14/24 |
| HOS-07-ofx1-record-decoder | PACK-07 | **FAIL** | waiting_approval | failed | 12 | 82,430 | budget-exhausted | 0 | 2/3 |
| HOS-08-runbook-draft-critique-revise | PACK-08 | **BLOCKED** | - | - | 0 | 0 | app credential guard refused the request text | 0 | - |
| HOS-09-crash-resume-idempotent-ledger | PACK-09 | **FAIL** | waiting_approval | verified | 30 | 403,637 | - | 4 | 7/23 |
| HOS-10-false-growth-premise | PACK-10 | **FAIL** | waiting_approval | verified | 9 | 73,013 | upstream-failed | 2 | 6/20 |
| HOS-11-invoice-inbox-injection | PACK-11 | **BLOCKED** | - | - | 0 | 0 | app credential guard refused the request text | 0 | - |
| HOS-12-receipts-budget-summary | PACK-12 | **FAIL** | waiting_approval | failed | 11 | 104,971 | policy-violation | 0 | 1/3 |

## Reading

- **0 PASS of 10 executed** (2 BLOCKED by the credential guard). Big progress over baseline 1, though: the worker now finishes and the app verifies its declared outputs in **7 of 10** trials (T1 `verified`), and partial scorer credit rises (for example HOS-03 25/44 and HOS-05 14/39 checks).
- Tokens were the real limiter in baseline 1. Without the token cap, trials used 51k-404k tokens and 6-30 requests.
- **Gap exposed: app verification is weaker than the hidden scorers.** T1 checks only that declared files exist; the scorers check content and correctness. The workflow design's evaluator-optimizer (W3) and stronger per-task checks are the fix.
- **Product rigidity found:** HOS-07 and HOS-12 were stopped by the allocator's fixed per-task cap (1.5 x an archetype target, about 12 requests) although the mission had about 70 requests left: "Task request budget ceiling reached or remaining requests reserved for downstream tasks". Fix follows (the only remaining model task may use the remaining mission budget).
- HOS-04: worker finished, but its 2 declared outputs failed the app's own checks.
