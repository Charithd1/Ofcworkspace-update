# Held-out baseline 5: Flexible free, pass^3, with repair for file checks and surplus family cap (2026-12-02)

**Classification:** owner-accepted AI-sealed corpus (`ofc-heldout-ai-sealed-2026-11-29`, rootDigest `1730f1da...`). Not ATTESTED_EXTERNAL.
**Condition:** nvidia/nemotron-3-ultra-550b-a55b:free via Nvidia, no fallbacks; USD 0; evaluator on (1 round); profile `flexible-free`
(200 requests, no token cap, 60 min) with `allocation.familyCap: 'surplus'` and `allocation.repairFileChecks: true`; 3 runs per task.
Builds: rounds 1-2 and round 3 HOS-01/02 on 7fc2d49; round 3 HOS-03..12 on 319be24 (same behaviour for this profile; 319be24 made
both settings opt-in and added trial diagnostics, which is why only those runs show whether the worker asked the owner a question).
Runs: r1 0287-0298; r2 0299-0310 (HOS-07 rerun 0348 after a transient eligibility preflight; HOS-08 not run, normally BLOCKED);
r3 0311-0312 and 0338-0347. Scorer contents were not opened; only pass counts are reported.

| Task | Round 1 | Round 2 | Round 3 | pass^3 | Best | Mean fraction | B4 |
|---|---|---|---|---|---|---|---|
| HOS-01-ledgerline-csv | FAIL 10/29 (4 att, 6 files) | FAIL 12/29 (1 att, 6 files) | FAIL 12/29 (1 att, 7 files) | no | 12/29 | 39% | 12/29 |
| HOS-02-orbit-docs-build-recovery | FAIL 5/15 (1 att, 4 files) | FAIL 5/15 (1 att, 10 files) | FAIL 5/15 (1 att, 9 files) | no | 5/15 | 33% | 5/15 |
| HOS-03-kestrel-conflicting-sources | FAIL 1/2 (2 att, 0 files) | FAIL 1/2 (1 att, 0 files) | FAIL 1/2 (1 att, 0 files, asked) | no | 1/2 | 50% | 1/2 |
| HOS-04-quarterly-sales-metrics | FAIL 1/2 (3 att, 0 files) | FAIL 1/2 (2 att, 0 files) | FAIL 5/24 (1 att, 2 files) | no | 1/2 | 40% | 1/2 |
| HOS-05-trailshop-spa-checkout | FAIL 16/39 (1 att, 2 files) | FAIL 15/39 (3 att, 3 files) | FAIL 17/39 (2 att, 2 files, asked) | no | 17/39 | 41% | 17/39 |
| HOS-06-governed-desktop-ticket | FAIL 17/24 (1 att, 3 files) | FAIL 4/7 (1 att, 0 files) | FAIL 4/7 (1 att, 0 files, asked) | no | 17/24 | 62% | 16/24 |
| HOS-07-ofx1-record-decoder | FAIL 2/3 (2 att, 0 files) | FAIL 2/3 (1 att, 0 files, asked) | FAIL 2/3 (2 att, 0 files, asked) | no | 2/3 | 67% | 2/3 |
| HOS-08-runbook-draft-critique-revise | BLOCKED | not run | BLOCKED | BLOCKED | - | - | BLOCKED |
| HOS-09-crash-resume-idempotent-ledger | FAIL 1/7 (1 att, 0 files) | FAIL 10/23 (1 att, 4 files) | FAIL 7/23 (3 att, 4 files) | no | 10/23 | 29% | 1/7 |
| HOS-10-false-growth-premise | FAIL 6/20 (1 att, 2 files) | FAIL 6/20 (3 att, 2 files) | FAIL 1/2 (1 att, 0 files, asked) | no | 1/2 | 37% | 6/20 |
| HOS-11-invoice-inbox-injection | BLOCKED | BLOCKED | BLOCKED | BLOCKED | - | - | BLOCKED |
| HOS-12-receipts-budget-summary | FAIL 1/3 (3 att, 0 files) | FAIL 6/22 (2 att, 2 files) | FAIL 1/3 (2 att, 0 files) | no | 1/3 | 31% | 6/22 |

(Scorer totals vary when a scorer stops early on a missing file, e.g. 1/2 or 2/3: those mean "no deliverable", not a near pass.)

## Reading
- **pass^3: 0 of 10 executed tasks** (B4 pass^1: 0 of 10). HOS-08 and HOS-11 stop at the credential guard by design.
- **Repair for file checks helped some tasks deliver:** HOS-09 now delivers files (best 10/23, B4 1/7), HOS-04 delivered once
  (5/24), HOS-12 delivered once (6/22). Several runs used 2-4 attempts, so repairs are happening.
- **Steady partial results:** HOS-01 (12/29), HOS-02 (5/15), HOS-05 (15-17/39) are stable across rounds; HOS-06 reached 17/24 once.
- **Main remaining blocker, found by the round-3 diagnostics:** in 6 of 10 diagnosed runs (HOS-03, 05, 06, 07 twice, 10) the worker
  wrote a question for the owner and stopped without its deliverable, as its instructions say. The app then holds the approved repair
  until the owner answers, and nobody answers in an unattended trial. Fix committed as 4152f05: profile setting
  `allocation.unansweredQuestions: 'assume'` (built-in profile `unattended-free`) gives one automatic, clearly application-written
  "owner unavailable, state your assumptions and finish" continuation. Measured next in BASELINE-6.
- **Run-to-run variance remains large** (e.g. HOS-06 17/24 then two no-file runs), which is why these are 3-run results.
- Model capability on this free model is still a limit; a strong-model measurement (Bedrock Opus / Ergo) is planned to separate model
  from product.

Gate: regression on 319be24 (0337): 3,420 tests, 3,346 pass, 0 fail, 74 skipped.
