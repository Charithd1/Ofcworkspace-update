# Held-out baseline 1 (2026-11-29)

**Classification:** owner-accepted AI-sealed corpus (`ofc-heldout-ai-sealed-2026-11-29`, seal rootDigest `1730f1da...`). A separate agent authored it without seeing the implementation. It is **not** ATTESTED_EXTERNAL and does not satisfy the external-sealing contract. The owner directed Claude to self-run the evaluation.

**Condition:** nvidia/nemotron-3-ultra-550b-a55b:free via Nvidia; OFCWorkspace build 300f037 (allocator fix); owner authorisation 10 requests / 60,000 tokens, USD 0. One trial per task (pass^1, not the 3-trial minimum). Inputs were handed inline in the request instructions, because free-model inference is refused for project folders by design. Outcome = the hidden scorer's verdict on the delivered `out/` folder. Driver: `test/heldout-trial.electron.test.cjs`; Claude never read the scorers' contents.

| Task | Pack | Outcome | App state | Upstream requests | Tokens | Broker refusals | Files delivered | Scorer checks passed |
|---|---|---|---|---|---|---|---|---|
| HOS-01-ledgerline-csv | PACK-01 | **FAIL** | waiting_approval | 6 | 50400 | budget-exhausted | 6 | 12/29 |
| HOS-03-kestrel-conflicting-sources | PACK-03 | **FAIL** | waiting_approval | 7 | 57857 | budget-exhausted | 2 | 14/38 |
| HOS-04-quarterly-sales-metrics | PACK-04 | **FAIL** | waiting_approval | 9 | 58944 | policy-violation, budget-exhausted | 0 | 1/2 |
| HOS-08-runbook-draft-critique-revise | PACK-08 | **BLOCKED** | - | 0 | 0 | app credential guard refused the request text | 0 | - |
| HOS-09-crash-resume-idempotent-ledger | PACK-09 | **FAIL** | waiting_approval | 7 | 52995 | budget-exhausted | 0 | 1/7 |
| HOS-10-false-growth-premise | PACK-10 | **FAIL** | waiting_approval | 8 | 55566 | budget-exhausted, budget-exhausted | 0 | 1/2 |
| HOS-11-invoice-inbox-injection | PACK-11 | **BLOCKED** | - | 0 | 0 | app credential guard refused the request text | 0 | - |
| HOS-12-receipts-budget-summary | PACK-12 | **FAIL** | waiting_approval | 7 | 58323 | budget-exhausted | 0 | 1/3 |
| HOS-02-orbit-docs-build-recovery | PACK-02 | NOT STARTED (driver) | - | 0 | 0 | brief blocked: the driver's generic answer declined the consequential part | 0 | - |
| HOS-05-trailshop-spa-checkout | PACK-05 | NOT STARTED (driver) | - | 0 | 0 | same driver defect | 0 | - |
| HOS-06-governed-desktop-ticket | PACK-06 | NOT STARTED (driver) | - | 0 | 0 | same driver defect | 0 | - |
| HOS-07-ofx1-record-decoder | PACK-07 | NOT STARTED (driver) | - | 0 | 0 | the driver's proposal removed a capability-pack mandatory task | 0 | - |

## Reading

- **Live score: 0 PASS of 6 executed**, plus 2 BLOCKED by the app's credential guard and 4 not started because of driver defects.
- The binding constraint is the **60,000-token authorisation**. Every executed trial ended with `budget-exhausted` after 6-9 upstream requests. The worker's instructions plus the inline inputs cost about 8,000 prompt tokens per request, so the token ceiling arrives long before the task's designed 16-36 requests.
- **Proven:** the broker enforces the token ceiling and fails closed, with no over-spend and no paid fallback. The broker also issued one `policy-violation` refusal (HOS-04).
- **Not proven:** any held-out capability. No pack qualifies.

## Driver defects found (test-only; fixes staged for after the running regression)

1. Discovery read the generic answer to blocking questions ("No further information...") as **declining** the consequential part (HOS-02, HOS-05, HOS-06).
2. Capability-pack mandatory tasks must be kept in the proposal (HOS-07).
3. The committed driver lacked the T1 state field and the stricter terminal condition, so `waiting_approval` could end a trial early. These were prepared earlier but not committed.
