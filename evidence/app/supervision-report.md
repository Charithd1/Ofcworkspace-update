# OFCWorkspace Supervision Interface — Phases 1–3 & Leftover Fixes Report

Branch: `implementation/supervision-p1` (branched from `bf3f5f3` in worktree `C:\Users\22eg1\.codex\worktrees\ofc-supervision-p1`)

---

## 1. Commit Log (`bf3f5f3..HEAD`)

| Commit | Description |
|---|---|
| `2bdbbfa` | Supervision leftover fixes: live agy models, closing-time escape, platform-neutral keep-awake |
| `a3b5193` | Supervision Phase 1.1: Unified Inbox agent-level items, reversibility, defaults, responses, filters |
| `5f34688` | Supervision Phase 1.2: Fleet board, AgentPeekPanel, and throttled free-model summaries |
| `c18129f` | Supervision Phase 1.3: Desktop notifications, per-kind toggles, tray and title badge |
| `d682ce6` | Supervision Phase 1.4: LAN-only Phone Companion with one-time QR/code pairing and revocable tokens |
| `8e7343b` | Supervision Phase 2.5: Mission plan as a document with risk gates and anchored comments |
| `37ea7cc` | Supervision Phase 2.6: Review packet with structured summary, intent diff, evidence, and follow-up comments |
| `d62f4ed` | Supervision Phase 2.7: Checkpoint timeline with cost, changes, and confirmed rollback |
| `a9a56db` | Supervision Phase 2.8: Live budget meters and OpenRouter daily quota counter |
| `f42720a` | Supervision Phase 3.9: Office bubbles bound to Inbox states, click opens peek, optional chime |
| `56ba9da` | Supervision Phase 3.10: Handoff graph (aggregated/expanded) with OTLP graph attributes |
| `606eba4` | Supervision Phase 3.11: Make this a rule from failure cards and review comments |
| `35332d9` | Supervision Phase 3.12: Best-of-N side-by-side compare with two Review Packets |
| `1c2c430` | i18n: localize fleet.rowAria in Arabic |
| `87f4388` | Fix runtime Fleet view allowlist and Phone Companion inline script escaping |
| `bfbf9f4` | Supervision: guard execution list/get in Inbox, budget, and handoff projections |

---

## 2. What Was Delivered

### Leftover Fixes (#13–#15)
- **#13 Live `agy models` discovery:** `src/shared/agyModels.ts`, `src/main/agyModels.ts`, `src/main/ipc/models.ts`, `src/renderer/src/components/ModelPicker.tsx` — runs live `agy models` discovery when available and surfaces a fallback notice when offline/unavailable.
- **#14 Closing Time escape & Force-Stop All:** `src/main/closingTime.ts`, `src/main/ipc/appLifecycle.ts`, `src/renderer/src/components/QuitWarningModal.tsx` — broken Head Agent / timeout escape detection plus `forceStopAll` so the owner is never trapped on quit.
- **#15 Platform-neutral keep-awake copy:** `src/main/config.ts`, `src/renderer/src/components/SettingsModal.tsx`, `src/renderer/src/store/config.ts`, locale files (`en.json`, `ar.json`, `zh-CN.json`).

### Phase 1: Triage from Anywhere
1. **Unified Inbox agent-level items (`a3b5193`, `bfbf9f4`):**
   - `src/shared/inbox.ts`, `src/main/supervisionState.ts`, `src/renderer/src/hooks/useSupervisionSync.ts`, `src/renderer/src/components/InboxPanel.tsx`, `src/renderer/src/App.tsx`.
   - Projects `blocked` (needs you), launch/runtime `failed` (via `explainFailure`), `engineMismatch` substitutions, and `stalled` agents onto the single unified Inbox.
   - Adds `blocks` (waiting task IDs), `reversibility` (`reversible` / `irreversible` / `unknown`), and timed `defaultIfUnanswered` strictly for low-risk reversible items (irreversible items never auto-default).
   - Supports **Accept / Edit / Respond / Ignore** where appropriate and filters **All / Blocking / Errors / Review**. Owner-only enforcement guarantees agent messages cannot resolve owner approvals.
2. **Fleet Board & Peek Panel (`5f34688`, `87f4388`):**
   - `src/shared/fleetBoard.ts`, `src/main/freeSummary.ts`, `src/renderer/src/components/FleetBoard.tsx`, `src/renderer/src/components/AgentPeekPanel.tsx`, `src/renderer/src/components/AgentsDirectory.tsx`, `src/renderer/src/components/uiPrefs.ts`.
   - Groups agents in attention order (**Needs you -> Failed / Stalled -> Ready for review -> Working -> Idle**, with Idle collapsed to a count), displays avatar, role, one-line summary, actual engine/model/route badge with mismatch warning, current task, elapsed time, live budget meter, and last update.
   - Arrow keys navigate, Space/click opens `AgentPeekPanel` inline (where blocked questions can be answered without leaving the list), Enter opens the full agent, and optional model summaries are gated to `:free` OpenRouter models at `$0.00` with throttling.
3. **Desktop Notifications, Per-Kind Settings & Badges (`c18129f`):**
   - `src/shared/notifications.ts`, `src/main/index.ts`, `src/main/config.ts`, `src/renderer/src/components/SettingsModal.tsx`.
   - Fires native notifications when the window is unfocused for needs-you, failed, stalled, and completed state changes with strict deduplication (`NotificationDeduplicator`), per-kind Settings switches, and Inbox badge counts on the window title and tray icon.
4. **LAN-Only Phone Companion (`d682ce6`, `87f4388`):**
   - `src/shared/phoneCompanion.ts`, `src/shared/qrSvg.ts`, `src/main/phoneCompanion.ts`, `src/main/ipc/execution.ts`, `src/preload/index.ts`, `src/renderer/src/components/SettingsModal.tsx`.
   - Off by default; binds strictly to a private LAN Wi-Fi/Ethernet IPv4 address (never `0.0.0.0` or public relays), pairs via one-time 6-digit code + QR SVG with brute-force rate limiting (`PairingRateLimiter`), issues revocable owner tokens stored in main, lists paired devices with one-click revoke, documents Windows Firewall consent in plain words, and serves a mobile triage UI for Inbox + Peek + owner-authenticated answer / approve / deny / stop / retry.

### Phase 2: Judge and Plan
5. **Mission Plan as a Document (`8e7343b`):**
   - `src/shared/planDocument.ts`, `src/main/planComments.ts`, `src/main/ipc/planning.ts`, `src/renderer/src/components/MissionPlanDoc.tsx`, mounted in `DiscoveryPanel.tsx` and `MissionControlPage.tsx`.
   - Leads with owner-checkable sections (goal, non-goals, allowed files/areas, definition of done, assumptions, risky/irreversible steps), followed by step list and dependency graph, risk-scaled plan gates (**hard gate** / **timed gate** / **annotate only**), and non-blocking owner comments anchored per section delivered in sidecar storage.
6. **Review Packet (`37ea7cc`, `35332d9`):**
   - `src/shared/reviewPacket.ts`, `src/main/reviewPacket.ts`, `src/renderer/src/components/ReviewPacketPanel.tsx`, mounted in `MissionControlPage.tsx` and `AgentPeekPanel.tsx`.
   - Builds a concise structured summary (what changed, why, how verified, risks; capped under ~150 words), intent-grouped diff hunks (`behavior`, `tests`, `config-deps`, `docs`, `other`) with severity flags (`likely-bug`, `warning`, `fyi`), automated test check results and screenshot evidence, and single-turn line follow-up comments.
7. **Checkpoint Timeline & Rollback (`d62f4ed`):**
   - `src/shared/checkpoints.ts`, `src/main/ipc/execution.ts`, `src/renderer/src/components/CheckpointTimeline.tsx`, mounted in `MissionControlPage.tsx` and `AgentPeekPanel.tsx`.
   - Joins DB checkpoints, costs, changed files, rewinds, and plan history; triggers rollback through the existing confirmation-gated `executionRewind` IPC path.
8. **Live Budget Meters & OpenRouter Daily Counter (`a9a56db`, `bfbf9f4`):**
   - `src/shared/budgetMeters.ts`, `src/renderer/src/components/LiveBudgetStrip.tsx`, mounted across `FleetBoard.tsx`, `MissionControlPage.tsx`, `AgentDetailPanel.tsx`, and `AgentPeekPanel.tsx`.
   - Reads the real active budget profile caps (including Unlimited), isolated budget ledger, broker usage ring, and `openrouter-daily.json` summary, and projects near-cap budget alerts into Inbox.

### Phase 3: Depth and Delight
9. **Office Page Bound to Inbox & Attention States (`f42720a`):**
   - `src/shared/officeBubbles.ts`, `src/renderer/src/scene/office/ThoughtBubble.ts`, `src/renderer/src/scene/office/Character.ts`, `src/renderer/src/scene/office/OfficeFloor.tsx`, `src/renderer/src/components/OfficePage.tsx`.
   - Speech bubbles and character glyphs strictly reflect Inbox and attention states (`blocked` yellow `!`, `failed` red, `stalled` grey) without surfacing raw terminal stack traces/errors; clicking an agent opens `AgentPeekPanel` in the right rail; includes an off-by-default chime toggle.
10. **Handoff Graph & OTLP Graph Attributes (`56ba9da`, `bfbf9f4`):**
    - `src/shared/handoffGraph.ts`, `src/main/otlpExport.ts`, `src/renderer/src/components/HandoffGraphPanel.tsx`, mounted in `AgentFlowPanel.tsx` and `MissionControlPage.tsx`.
    - Aggregates repeated delegation edges by default with edge counts and an Expand/Collapse toggle, flags failure paths, and exports `graph.node.id`, `graph.parent_id`, and `ofc.handoff.kind` on OTLP GenAI spans.
11. **"Make This a Rule" Workflow (`606eba4`):**
    - `src/shared/ruleLesson.ts`, `src/main/ruleLessons.ts`, `src/main/ipc/catalogSkills.ts`, `src/renderer/src/components/MakeRuleModal.tsx`, wired from `FailureCard.tsx` and `ReviewPacketPanel.tsx`.
    - Previews exact target destination and diff before saving, enforces containment for non-existing target files under workspace/project `AGENTS.md`, skills `SKILL.md`, and memory files.
12. **Best-of-N Side-by-Side Compare (`35332d9`):**
    - `src/shared/bestOfN.ts`, `src/main/reviewPacket.ts`, `src/renderer/src/components/BestOfNCompare.tsx`, mounted in `WorkersWorkspace.tsx` (`compare` tab).
    - Pairs two distinct task attempts / engines side-by-side with full Review Packets and delta comparison (passed checks, diff files, spend, speed).

---

## 3. Live Visual Verification Screenshots

All 7 views were captured against the built Electron app (`electron-vite build`) running in an isolated temporary profile/harness (`C:\Users\22eg1\.codex\worktrees\ofc-supervision-p1\out\main\index.js`):

- [01-inbox.png](screenshots/01-inbox.png) — Unified Inbox (`All`, `Blocking`, `Errors`, `Review`), mismatch substitution & timed default countdown, budget cap warning, recovery item, and `If ignored` consequences.
- [02-fleet-board.png](screenshots/02-fleet-board.png) — Fleet Board grouped by attention (`Needs you`, `Failed / Stalled`, `Working`), mismatch badges, route labels, live budget bars, and workspace OpenRouter `:free/day` counter.
- [03-peek-panel.png](screenshots/03-peek-panel.png) — Inline `AgentPeekPanel` opened from Fleet Board showing task/mission badges, live budget meter, and direct actions (`Open full agent`, `Edit`, `Review packet`, `Checkpoints`, `Try again`).
- [04-phone-companion.png](screenshots/04-phone-companion.png) — Paired Phone Companion mobile web UI served over the LAN HTTP server (`10.192.123.220`) showing `Inbox`, `Fleet`, `Refresh`, filter pills, and owner-authenticated triage controls.
- [05-plan-document.png](screenshots/05-plan-document.png) — Mission Control showing `LiveBudgetStrip` and `MissionPlanDoc` (`Plan contract`, `Hard gate (approve first)`, Goal, Non-goals, Allowed files, Definition of done, `+ Comment`).
- [06-review-packet.png](screenshots/06-review-packet.png) — Mission Control scrolled to `ReviewPacketPanel` (`Structured summary`, `Diff grouped by intent`), `CheckpointTimeline` (`$0.0000`, `1,650 tok`), and `HandoffGraphPanel` (aggregated edge counts + SVG graph).
- [07-office-page.png](screenshots/07-office-page.png) — Office floor with character state bubbles bound to Inbox/attention states, `Chime: Off` toggle, right-rail Peek & Engine Truth mismatch warning, and checkpoint replay timeline.

---

## 4. Verification Results

Verified after final code commit `bfbf9f4` and screenshot generation:

- **TypeScript (`tsc`)**:
  - `node node_modules/typescript/bin/tsc -p tsconfig.node.json --noEmit` -> **0 errors** (`exit 0`)
  - `node node_modules/typescript/bin/tsc -p tsconfig.web.json --noEmit` -> **0 errors** (`exit 0`)
- **Targeted Supervision, i18n, Inbox & Planning Test Suite**:
  - Command: `node --test test/supervision-*.test.cjs test/i18n-coverage.test.cjs test/i18n-new-panels.test.cjs test/arabic-ui.test.cjs test/inbox-projection.test.cjs test/planning.test.cjs`
  - Result: **87 tests run: 87 passed, 0 failed, 0 skipped** (`exit 0`, ~7.15s) across all 13 `supervision-*.test.cjs` suites plus i18n coverage/new-panels/Arabic parity, Inbox projection, and Planning tests.
- **Full Electron Focused Runner Observation (`npm run test:focused`, run prior to final screenshot/guard polish at `1c2c430`-era baseline)**:
  - Observed `3461 tests: 3343 pass, 22 fail, 96 skipped`.
  - Pre-existing / environment failures unrelated to this branch: missing unbuilt Docker worker image (`docker: No such image`) causing `worker-runs.electron.test.cjs`, `worker-credentials.electron.test.cjs`, and `isolated-agent-runtime.electron.test.cjs` failures; pre-existing Phase 0 constant `src/shared/replyExtract.ts#MAX_REPLY_LINES` missing from `limitsRegistry.ts` in `limits-registry.test.cjs`; missing `deliverables/parallel-stream-analytics-mvp` fixture in `m13-brief-satisfaction.test.cjs`; and Phase 1 verification / quit-sweep Electron specs. (`arabic-ui.test.cjs` was the sole failure attributable to our changes at that run and was fixed in `1c2c430` and re-verified passing in the 87-test suite above.)

---

## 5. Known Gaps & Operational Notes

- **Dependency installation on Node 24 Windows host:** `npm ci` was executed with `--ignore-scripts` + `node node_modules/electron/install.js` because native `better-sqlite3` source rebuild on Node v24 without a full Visual Studio C++ build toolchain fails, while the shipped Electron prebuild inside `electron.exe` works cleanly for builds, Electron tests, and live app execution.
- **Docker worker image & live paid/OpenRouter model execution:** Local Docker worker image `nw-worker-opencode-2.0.29-analytics` is not built in this machine's Docker daemon, and no real OpenRouter/provider API key is stored in the test environment; live screenshot verification seeded isolated DB/store fixtures alongside real main-process projections, Phone Companion HTTP pairing, and Electron IPC calls.
- **Pre-existing `limits-registry.test.cjs` failure:** Phase 0 commit `bf3f5f3` introduced `MAX_REPLY_LINES` in `src/shared/replyExtract.ts` without registering it in `limitsRegistry.ts` (`LR-1`/`LR-2`); left untouched because modifying Phase 0 constants was out of scope.
- **Best-of-N & "Make this a rule" UI state in screenshots:** Both are covered by unit/integration tests (`supervision-phase3-compare.test.cjs`, `supervision-phase3-rules.test.cjs`, `i18n-new-panels.test.cjs`) and TypeScript compilation, though dedicated screenshots of the modal/compare tab were not captured alongside the 7 requested views.
