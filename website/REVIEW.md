# Monsoon Bean — Independent Review & E2E Verification

**Reviewer:** Monsoon Reviewer (`worker-monsoon-reviewer`) — independent of the backend
(`deepseek-v4.1-flash-free`) and frontend (`mimo-v2.6-flash-free`) authors.
**Scope:** `CONTRACT.md`, `db.js`, `server.js`, `public/*`, verified through a new black-box
HTTP test suite.
**Environment:** Node.js `v24.15.0` on Windows. Zero npm dependencies (contract requirement).
**Files touched:** `tests/e2e.test.mjs` (new), `REVIEW.md` (new). No application code was modified.

## Verdict

**PASS — the implementation fulfils the shared contract, with one medium-severity backend defect
that must be fixed before the booking capacity guarantee is fully airtight.**

`npm test` runs 23 subtests: **22 pass, 0 fail, 1 `todo`**. The single `todo` is a reproducible
fail that documents the defect below; it does not make the run fail (exit code 0). Once the
backend is fixed, remove the `todo` option from that subtest to promote it to a normal test.

```
tests 23   pass 22   fail 0   todo 1
```

## How the suite works

`tests/e2e.test.mjs` is self-contained and non-destructive:

- spawns the real `server.js` as a child process on an **ephemeral free port**;
- points it at a **throwaway SQLite DB** in the OS temp directory via `DB_PATH`, so the
  committed `data/monsoon_bean.db` is never touched;
- overrides `OWNER_PASSWORD` with a test-only secret (which also proves the built-in default is
  replaced, not accepted);
- drives everything over real HTTP (`fetch`, plus raw `node:http` for traversal probes);
- stops the child cleanly (`SIGTERM`, then `SIGKILL` fallback) and removes the temp DB in a
  `finally` block — verified no temp dirs or listeners are left behind.

Run it with:

```bash
npm test
```

## Requirement matrix

| # | Contract requirement | Result | Evidence / notes |
|---|---|---|---|
| 1 | Node 24 built-ins only, no third-party packages | ✅ PASS | `package.json` has no deps; imports are `node:*` only. |
| 2 | One-command start, test script | ✅ PASS | `npm test` invokes `node --test tests/e2e.test.mjs`. |
| 3 | SQLite persistence with WAL + one-time seed | ✅ PASS | Persistence-across-restart test: item/booking/status/session survive; item count unchanged (no double seed). |
| 4 | ≥12 seeded items, all 5 categories, whole-INR prices | ✅ PASS | 15 items; every category present; `priceInr` integers. |
| 5 | Public pages served with correct assets/MIME | ✅ PASS | `/` is the full SPA shell; `styles.css`, `app.js`, `admin.js` 200 + correct types; HEAD works; POST → 405. |
| 6 | INR menu filters (`category`, `dietary`, `q`) | ✅ PASS | Category/dietary/search and combinations; case-insensitive; camelCase fields; empty result for unknown category. |
| 7 | Opening hours & slot tables (weekday 09–21, weekend 09–22) | ✅ PASS | `/api/info` slot arrays and `/api/availability` slot arrays/labels; weekend `22:00` books end-to-end. |
| 8 | Booking validation (past/invalid date, bad slot, guests 1–8, name ≥2, phone 7–15 digits) | ✅ PASS | 13 invalid payloads return 400 with `error` + `errors[]`; malformed JSON → 400. |
| 9 | Overbooking protection at 20 seats → 409 `{error, remainingSeats}` | ✅ PASS | Sequential fill to exactly 20, then 409 with correct `remainingSeats`; also 3 simultaneous 8-guest requests → exactly two 201 + one 409, final 16 seats. |
| 10 | Cancel frees seats | ✅ PASS | Owner cancels an 8-seat booking → availability drops 20→12, a new 8-seat booking succeeds. |
| 11 | Owner auth (SHA-256 + timing-safe compare, HttpOnly SameSite=Lax cookie) | ✅ PASS | 401 unauthenticated; wrong and default passwords → 401; login sets `mb_owner_session` with `HttpOnly; SameSite=Lax`; session/logout lifecycle correct. Hash/compare verified by code inspection (can't be observed over HTTP). |
| 12 | Owner booking list/filter + summary | ✅ PASS | Status/date filters; invalid filters → 400; `summary.pending/confirmed/cancelled/totalActiveGuests` match the ledger. |
| 13 | Owner confirm/cancel transitions | ⚠️ PARTIAL | Confirm and cancel work; invalid statuses → 400, unknown id → 404. **Exception: `Cancelled → Confirmed` bypasses capacity (see DEF-01).** |
| 14 | Owner menu CRUD (create/partial patch/delete) | ✅ PASS | 201/200/200; validation rejects bad category, dietary, price, name; delete then re-delete → 404; unauthenticated mutation → 401. |
| 15 | Persistence across server restart | ✅ PASS | Menu item, booking, confirmed status, and owner session all survive a full stop/start on a new port with the same DB. |
| 16 | Path-traversal protection | ✅ PASS | 10 traversal vectors (plain, `%2f`, `%2e%2e`, backslash, nested, null byte, malformed encoding) → 403/404, never 200, no source/DB content leaked. |
| 17 | Zero passwords/credentials in `public/` or public API responses | ✅ PASS | Scans every `public/*` file for the test secret, the built-in default, `OWNER_PASSWORD`, `process.env`, and credential-assignment literals; also scans `/api/health`, `/api/info`, `/api/menu` bodies. |
| 18 | Responsive storefront + owner portal present | ✅ PASS (static) | Shell contains home/menu/hours/book/owner views, booking form, availability chips, login/panel, booking + menu tables; router and view toggling inspected. No browser-level DOM test (see Limitations). |

## Findings

### DEF-01 (Medium) — Re-confirming a cancelled booking bypasses the 20-seat cap

**Where:** `server.js` `PATCH /api/owner/bookings/:id` → `db.updateBookingStatus()`.
**What:** Capacity is enforced only in `db.createBooking()`. The status update writes the new
status unconditionally, so a booking that was `Cancelled` (seats released and possibly resold) can
be set back to `Confirmed` without re-checking the slot, pushing the slot over `MAX_SLOT_SEATS`.
This violates CONTRACT §3: “`MAX_SLOT_SEATS = 20` per `(booking_date, booking_time)` across
`'Pending'` and `'Confirmed'` bookings”.

**Reproduction (also in the suite as the `todo` subtest):**

1. Book 8 + 8 + 4 guests for the same date/time → slot is at 20/20.
2. Owner cancels one 8-guest booking → 12/20 booked.
3. Book 8 new guests → 20/20 booked.
4. Owner `PATCH /api/owner/bookings/{cancelledId}` with `{ "status": "Confirmed" }`.
5. Response is `200`; `/api/availability` then reports `bookedSeats: 28` (max 20).

```
AssertionError: capacity violated: re-confirm returned 200 and the slot now holds 28 seats (max 20)
```

**Impact:** An authenticated owner/API caller can silently overbook a slot. It is not reachable
from the shipped UI (the portal only offers “Confirm” for `Pending` bookings), so it is an
API-level integrity gap rather than a customer-facing exploit — hence Medium, not High.

**Suggested fix (backend owner):** when the target status is `Confirmed` and the current status is
`Cancelled`, run the same `BEGIN IMMEDIATE` capacity check used by `createBooking` and return
`409 { error, remainingSeats }` if `activeSeats + guests > 20`; or simply reject
`Cancelled → Confirmed` with `400` (the UI never needs it). Add a regression test mirroring the
`todo` subtest and drop the `todo` flag.

### OBS-01 (Low) — Owner summary is global, not filter-scoped

`GET /api/owner/bookings?status=…&date=…` returns the filtered `bookings` but an all-time
`summary`. The portal displays that global summary above a filtered table, which can read as
inconsistent. The contract doesn’t define filter semantics for `summary`, so this is a UX
observation, not a violation.

### OBS-02 (Low) — Unsupported methods on known API paths return 404, not 405

e.g. `HEAD /api/health` and `PUT /api/owner/menu/:id` fall through to the JSON 404. The contract
only specifies the happy-path methods, so this is polish.

### OBS-03 (Low, hardening) — Static server does not resolve symlinks or block dotfiles

`safePublicPath` blocks `..`/null escapes correctly, but it does not `realpath` the target or deny
dotfiles. There are no symlinks or dotfiles in `public/` today (and the password scan is clean),
so this is defense-in-depth only.

### OBS-04 (Info) — API is slightly more permissive than the UI

The API accepts `priceInr: 0` and an empty `description` (both are type/range-valid per contract),
while the portal requires price > 0 and a non-empty description. Align only if stricter rules are
wanted.

### OBS-05 (Info) — Copy promises booking tracking without a lookup endpoint

The confirmation copy says the code is used “to track your reservation”, but no customer-facing
lookup/tracking endpoint or view exists (and none is required by CONTRACT.md). Either soften the
copy or add the feature.

### OBS-06 (Info) — No expiry for `Pending` bookings

`Pending` bookings hold seats indefinitely. This matches CONTRACT.md (Pending counts toward
capacity), so it is compliant; flagging only because it is an operational decision.

## Limitations

- Verification is at the HTTP/asset level. DOM behaviour was reviewed by reading
  `app.js`/`admin.js`/`styles.css` (escaping, routing, `hidden` handling, form validation) but not
  driven in a real browser — the contract forbids third-party packages, so no Playwright/Puppeteer.
- Password hashing/timing-safe comparison and the `BEGIN IMMEDIATE` transaction are confirmed by
  code inspection plus behavioural tests, not by instrumenting internals.
- The built-in default password (`monsoon-owner-3100`) is weak by design in the contract; it is
  never exposed in `public/` (verified). Production use should override `OWNER_PASSWORD`.

## Bottom line

The storefront, INR menu, hours/slots, booking validation, 20-seat capacity, cancellation seat
release, owner auth/CRUD, persistence, path-traversal defence, and password hygiene all pass
independent black-box verification. Ship after fixing **DEF-01** (reject or capacity-check
`Cancelled → Confirmed`); everything else is minor polish.
