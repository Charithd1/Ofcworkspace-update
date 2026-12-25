# Monsoon Bean Cafe Website — Shared Technical Contract

Workspace: `C:\Users\22eg1\ofcworkspace\cafe-website`

## 1. Runtime & Constraints
- Node.js v24 built-ins ONLY (`node:http`, `node:sqlite`, `node:crypto`, `node:fs`, `node:path`). Zero third-party npm packages (`no node_modules`).
- Server binds strictly to `127.0.0.1` on port `3100` (`process.env.HOST || '127.0.0.1'`, `Number(process.env.PORT || 3100)`).
- One-command start: `node server.js` (also `"start": "node server.js"` and `"test": "node --test tests/e2e.test.mjs"` in `package.json`).
- **SECURITY / UI RULE:** NEVER render, embed, hardcode, hint, or return any password or login credential in `public/` HTML/CSS/JS or in any API response.

## 2. Database Persistence (`db.js`)
- File: `data/monsoon_bean.db` via `DatabaseSync` from `node:sqlite` (`PRAGMA journal_mode = WAL;`).
- Tables (`CREATE TABLE IF NOT EXISTS`):
  - `meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)` — store `seeded = '1'` so initial seed runs only once and survives deletes/restarts.
  - `menu_items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL, price_inr INTEGER NOT NULL, dietary TEXT NOT NULL DEFAULT 'Veg', is_available INTEGER NOT NULL DEFAULT 1, is_featured INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))`
    - Categories: `'Coffee'`, `'Tea & Chai'`, `'Bakery'`, `'Savory'`, `'Cold Brews'`
    - Dietary tags: `'Veg'`, `'Vegan'`, `'Gluten-Free'`
    - Seed at least 12 Monsoon Bean items (prices in whole INR `₹`, e.g. `140` to `420`) across all 5 categories when `meta.seeded` is not set.
  - `bookings (id INTEGER PRIMARY KEY AUTOINCREMENT, booking_code TEXT NOT NULL UNIQUE, booking_date TEXT NOT NULL, booking_time TEXT NOT NULL, guests INTEGER NOT NULL, customer_name TEXT NOT NULL, customer_phone TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Pending', created_at TEXT NOT NULL DEFAULT (datetime('now')))`
    - Statuses: `'Pending'`, `'Confirmed'`, `'Cancelled'`
  - `sessions (token TEXT PRIMARY KEY, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`

## 3. Opening Hours & Overbooking Protection
- Opening hours:
  - Monday–Friday: `08:00 AM – 10:00 PM` (bookable slots: `09:00` through `21:00` hourly)
  - Saturday–Sunday: `08:30 AM – 11:00 PM` (bookable slots: `09:00` through `22:00` hourly)
- Capacity rules:
  - `MAX_SLOT_SEATS = 20` per `(booking_date, booking_time)` across `'Pending'` and `'Confirmed'` bookings (`'Cancelled'` bookings do NOT consume seats).
  - `MAX_PARTY_SIZE = 8` (guests must be integer `1..8`).
  - Reject past dates (`booking_date < today` in local YYYY-MM-DD), invalid slots for that day of week, empty/short names (`< 2` chars), and phone numbers with fewer than `7` or more than `15` digits.
  - Execute capacity check + insert inside `BEGIN IMMEDIATE` ... `COMMIT` SQLite transaction; return `409` `{ error, remainingSeats }` if `bookedSeats + guests > 20`.

## 4. API Endpoints (`server.js`)
- `GET /api/health` -> `200 { ok: true, cafe: "Monsoon Bean", port: 3100 }`
- `GET /api/info` -> `200 { name: "Monsoon Bean", tagline, address, phone, currency: "INR", symbol: "₹", maxSlotSeats: 20, maxPartySize: 8, hours: [...], slots: { weekday: [...], weekend: [...] } }`
- `GET /api/menu` -> query `?category=&dietary=&q=` -> `200 { items: [...] }` (camelCase fields: `id, name, category, description, priceInr, dietary, isAvailable, isFeatured`)
- `GET /api/availability?date=YYYY-MM-DD` -> `200 { date, isWeekend, maxSlotSeats: 20, slots: [{ time, label, bookedSeats, remainingSeats, isFull }] }` (`400` on invalid date)
- `POST /api/bookings` -> `{ date, time, guests, name, phone }` -> `201 { booking: { id, bookingCode, date, time, guests, name, phone, status, createdAt } }` (`400` validation, `409` full/insufficient seats)
- Owner Auth (`mb_owner_session` HttpOnly SameSite=Lax cookie; server password `process.env.OWNER_PASSWORD || 'monsoon-owner-3100'` compared via SHA-256 + `crypto.timingSafeEqual`):
  - `POST /api/owner/login` `{ password }` -> `200 { authenticated: true }` or `401 { error: "Invalid password" }`
  - `POST /api/owner/logout` -> `200 { authenticated: false }`
  - `GET /api/owner/session` -> `200 { authenticated: boolean }`
- Owner Protected (return `401` if unauthenticated):
  - `GET /api/owner/bookings` (optional `?status=&date=`) -> `200 { bookings: [...], summary: { pending, confirmed, cancelled, totalActiveGuests } }`
  - `PATCH /api/owner/bookings/:id` `{ status: "Confirmed" | "Cancelled" }` -> `200 { booking: {...} }`
  - `POST /api/owner/menu` `{ name, category, description, priceInr, dietary, isAvailable, isFeatured }` -> `201 { item: {...} }`
  - `PATCH /api/owner/menu/:id` (partial updates) -> `200 { item: {...} }`
  - `DELETE /api/owner/menu/:id` -> `200 { deleted: true, id }`

## 5. File Ownership
- Backend (`monsoon-backend`): `package.json`, `db.js`, `server.js`
- Frontend (`monsoon-frontend`): `public/index.html`, `public/styles.css`, `public/app.js`, `public/admin.js`
- Reviewer (`monsoon-reviewer`): `tests/e2e.test.mjs`, `REVIEW.md`
