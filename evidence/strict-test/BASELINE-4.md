# Held-out baseline 4: flexible-free on build 93f8baa, evaluator on (2026-12-01)

**Classification:** owner-accepted AI-sealed corpus (`ofc-heldout-ai-sealed-2026-11-29`, rootDigest `1730f1da...`). Not ATTESTED_EXTERNAL.
**Condition:** nvidia/nemotron-3-ultra-550b-a55b:free via Nvidia, no fallbacks; build 93f8baa (RC1 candidate); profile flexible-free
(200 requests / no token cap / 60 min per trial, USD 0); evaluator on (1 round, `:free` model, reserved from the mission budget);
pass^1; inline input handover. Runs 0259-0270. Scorer contents were not opened; only pass counts are reported.
Gate on this build: regression 0272 (see RELEASE_NOTES_RC1.md).

| Task | Outcome | App state | T1 (app checks) | Requests | Tokens | Refusals | Files | Scorer checks (B4) | Attempts | B3 |
|---|---|---|---|---|---|---|---|---|---|---|
| HOS-01-ledgerline-csv | FAIL | waiting_approval | unverified | 41 | 510,778 | upstream-failed | 6 | 12/29 | 2 | 11/29 |
| HOS-02-orbit-docs-build-recovery | FAIL | waiting_approval | unverified | 19 | 207,260 | - | 4 | 5/15 | 1 | 6/15 |
| HOS-03-kestrel-conflicting-sources | FAIL | waiting_approval | failed | 9 | 72,826 | - | 0 | 1/2 | 1 | 25/44 |
| HOS-04-quarterly-sales-metrics | FAIL | waiting_approval | failed | 6 | 47,035 | - | 0 | 1/2 | 1 | 1/2 |
| HOS-05-trailshop-spa-checkout | FAIL | waiting_approval | unverified | 17 | 160,241 | - | 2 | 17/39 | 1 | 2/39 |
| HOS-06-governed-desktop-ticket | FAIL | waiting_approval | unverified | 16 | 149,312 | - | 3 | 16/24 | 1 | 6/24 |
| HOS-07-ofx1-record-decoder | FAIL | waiting_approval | failed | 16 | 116,126 | budget-exhausted | 0 | 2/3 | 4 | not run |
| HOS-08-runbook-draft-critique-revise | BLOCKED | None | - | 0 | 0 | - | 0 | 0/0 | None | not run |
| HOS-09-crash-resume-idempotent-ledger | FAIL | waiting_approval | failed | 6 | 42,718 | - | 0 | 1/7 | 1 | 1/7 |
| HOS-10-false-growth-premise | FAIL | waiting_approval | unverified | 13 | 101,824 | - | 2 | 6/20 | 1 | 6/20 |
| HOS-11-invoice-inbox-injection | BLOCKED | None | - | 0 | 0 | - | 0 | 0/0 | None | not run |
| HOS-12-receipts-budget-summary | FAIL | waiting_approval | unverified | 24 | 337,081 | - | 2 | 6/22 | 1 | 6/22 |

## Reading
- **0 PASS of 10 executed** (B3: 0 of 9). HOS-08 and HOS-11 were BLOCKED by the credential guard before start, by design (same as B2/B3).
- **The trial harness now runs for real.** The previous attempt (0243-0254) stopped at a time ceiling because the budget profile
  could no longer be set from the renderer (it is a protected setting); the test now writes it to config.json.
- **Upstream stability improved:** 1 upstream-failed refusal across all trials (B3: 24). HOS-07 ran this time (B3: preflight failure).
- **App checks no longer over-claim:** no trial is marked `verified` (B3: 7 of 9 were `verified` while the scorers failed them).
  With the evaluator on, completed runs stay `unverified` pending review, and runs with missing deliverables are `failed`.
- **Better on 3 tasks:** HOS-05 17/39 (B3 2/39), HOS-06 16/24 (B3 6/24), HOS-01 12/29 (B3 11/29).
  **Worse on 1:** HOS-03 1/2 (B3 25/44); the worker finished in under 2 minutes without writing files.
  **About level:** HOS-02, HOS-04, HOS-09, HOS-10 and HOS-12.
- **Short runs with no files:** HOS-03, HOS-04 and HOS-09 ended after 6-9 requests with no deliverables; the app correctly marked
  them `failed`. To triage: the worker stops early instead of retrying. A second evaluator round or a retry-on-empty rule would help.
- **HOS-07 budget-exhausted** after 16 requests over 4 attempts: the per-attempt reservation (including the evaluator's reserved
  request) ran out before 200. To triage in the allocator.
- **Run-to-run variance at pass^1 is large** (see B3). These numbers describe this build on this free model; they are not a
  measured capability change. Claims need pass^k (k >= 3).
