## Active Plan: Monsoon Bean Cafe Website (`C:\Users\22eg1\ofcworkspace\cafe-website`)
- **Status:** **Complete & Verified (`23/23` E2E tests passing + headless Chrome mobile `375x812` & desktop `1280x800` QA passing; live `node server.js` running on `http://127.0.0.1:3100`).**
- **Requirements:** Home page, INR `â‚¹` menu with category/dietary/search filters, opening hours, table booking with atomic overbooking prevention (`20` seats/slot), owner sign-in to confirm/cancel bookings and edit menu, zero passwords shown on any page, SQLite persistence, single-command localhost-only launch on `127.0.0.1:3100`, mobile + desktop responsive.
- **Tasks:**
  - `mb-backend` (`done`, `worker-monsoon-backend`, `opencode/deepseek-v4.1-flash-free`): `package.json`, `db.js`, `server.js`.
  - `mb-frontend` (`done`, `worker-monsoon-frontend`, `opencode/mimo-v2.6-flash-free`): `public/index.html`, `public/styles.css`, `public/app.js`, `public/admin.js`.
  - `mb-review` (`done`, `worker-monsoon-reviewer`, `opencode/big-pickle`): independent review (`REVIEW.md`) + `tests/e2e.test.mjs` (`22 pass, 1 todo` identifying `DEF-01`).
  - `mb-fix-def01` (`done`, `worker-monsoon-backend-fix`, `opencode/deepseek-v4.1-flash-free`): atomic `BEGIN IMMEDIATE` capacity check on `Cancelled -> Confirmed` (`409` when slot full); promoted `todo` to passing assertion (`23/23` passing).


## Active Plan: Aurelle Fashion & Lifestyle Store (`C:\Users\22eg1\ofcworkspace\fashion-lifestyle-store`)
- **Status:** **Complete & Verified (`22/22` E2E tests passing + real headless Chrome 375x812 mobile QA passing; live `node server.js` running on `http://127.0.0.1:3000`).**
- **Manager:** `god` (Atlas, Antigravity).
- **Previous Store Build (`fls-backend-api`, `fls-shopper-ui`, `fls-admin-ui`, `fls-qa-e2e`):** `done` (`20/20` E2E tests passing).
- **Shopper Self-Serve Cancellation (`fls-self-serve-cancel` â€” `done`):**
  - Dispatched initially to `aurelle-openrouter-mxdikszt`; worker did not pick up inbox (`inboxBacklog: 1`, `tokens: 0`), so stood down via outbox and executed via 3 disjoint Antigravity subagents (`Backend Order Cancel Engineer`, `Storefront UI Engineer`, `Owner Admin UI Engineer`) using Gemini (no Claude, no paid model).
  - Signed-in shoppers can cancel their own pre-shipment orders (`Pending`, `Confirmed`, `Packed`) from My Account with confirmation + reason selection; variant stock is restored, `Paid` orders become `Refunded`, cancellation reason displays on My Account, Order Tracking, and Owner's Order List, unauthorized/post-ship cancels are blocked, mobile `375x812` layout verified with zero overflow, and `data/store.db` was migrated safely on server startup without manual edits.

