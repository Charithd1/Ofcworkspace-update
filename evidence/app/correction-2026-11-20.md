# Production remediation status — 2026-11-20

This document is the current owner-facing evidence boundary for the production-workforce remediation. It supersedes any older statement in this repository that calls the build “fully qualified” without matching, reproducible evidence.

## Evidence completed

- Windows artifacts were rebuilt in an isolated output directory and copied to the canonical `dist/` release paths only after no process held them.
  - Setup: `5b6a80fc49f126fcc7745053da3e2d29cf39258dd345e6e54c87c06464c9c4d3`
  - Portable: `b4b2aa5f6eaef939ac157905f989b0d2a90741a5a95a4a9ad2da815334d0b4a1`
  - `verify/release/installer.sha256` contains those exact identities.
- `test/windows-installer-lifecycle.test.cjs` completed a silent installation, launched the installed Electron application with an isolated profile, observed its bundled renderer, and invoked the silent uninstaller.
- Marketplace discovery metadata is fail-closed: it cannot be used as executable package evidence for install, update, rollback, or project resumption. A selected MCPB archive must pass identity, version, and digest verification before extraction.
- Plugin sessions are sealed Docker stdio sessions and their receipt events bind project, employee, plugin digest, action, and result digest without recording arguments or credential values.
- `test/sealed-plugin-gateway-live.test.cjs` now includes a controlled real SQLite acceptance. It runs Node’s `node:sqlite` inside the sealed worker, verifies owner grant/enable, executes a read-only query, checks result-digest receipts, tears the container down, and repeats the query in a newly started sealed container. The focused run passed on 2026-11-20.

## Current qualification state

- `npm run typecheck` completed without diagnostics after the remediation changes.
- The complete regression gate (`npm run test:gate`) completed on 2026-11-20. Its persisted combined report recorded **2,678 passed, 0 failed, 0 cancelled, and 45 skipped** across 393 deliberately partitioned test files. The skipped cases are explicit platform-, privilege-, operator-dialog-, browser-, or live-model-only scenarios; the report recorded no stale result.
- No paid or live-model request was made as part of this remediation. A future live-model campaign requires an explicit owner authorization and an independently recorded zero-cost/budget outcome.

## Owner actions before release

1. Recompute both hashes from the canonical `dist/` files and compare them to `verify/release/installer.sha256` before copying artifacts outside this repository.
2. For any marketplace capability, select an actual reviewed MCPB archive; do not authorize a catalog record as though it were a package.
3. Do not treat older “fully qualified” or live-model statements as current evidence unless their commands, artifact hashes, and dates are independently reproduced.
4. If an owner authorizes a live-model campaign, record its fresh approval, its budget outcome, and its independently reproducible evidence separately. It was not part of this remediation.
