'use strict';

/*
 * Monsoon Bean Cafe - persistence layer.
 * Node.js v24 built-ins only: node:sqlite, node:fs, node:path, node:crypto.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const CATEGORIES = ['Coffee', 'Tea & Chai', 'Bakery', 'Savory', 'Cold Brews'];
const DIETARY = ['Veg', 'Vegan', 'Gluten-Free'];
const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Cancelled'];
const MAX_SLOT_SEATS = 20;
const MAX_PARTY_SIZE = 8;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function resolveDbPath() {
  if (process.env.MONSOON_DB_PATH) return process.env.MONSOON_DB_PATH;
  if (process.env.DB_PATH) return process.env.DB_PATH;
  return path.join(__dirname, 'data', 'monsoon_bean.db');
}

const DB_PATH = resolveDbPath();
if (DB_PATH !== ':memory:') {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 5000;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    price_inr INTEGER NOT NULL,
    dietary TEXT NOT NULL DEFAULT 'Veg',
    is_available INTEGER NOT NULL DEFAULT 1,
    is_featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_code TEXT NOT NULL UNIQUE,
    booking_date TEXT NOT NULL,
    booking_time TEXT NOT NULL,
    guests INTEGER NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_bookings_slot
    ON bookings (booking_date, booking_time, status);
  CREATE INDEX IF NOT EXISTS idx_bookings_status
    ON bookings (status);
`);

/* ------------------------------------------------------------------ */
/* meta                                                                */
/* ------------------------------------------------------------------ */

function getMeta(key) {
  const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key);
  return row ? row.value : null;
}

function setMeta(key, value) {
  db.prepare(
    'INSERT INTO meta (key, value) VALUES (?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, String(value));
}

/* ------------------------------------------------------------------ */
/* menu seed                                                           */
/* ------------------------------------------------------------------ */

const SEED_ITEMS = [
  {
    name: 'Monsoon Filter Kaapi',
    category: 'Coffee',
    description:
      'Slow-dripped single-origin Chikmagalur decoction with frothed milk.',
    price_inr: 180,
    dietary: 'Veg',
    is_featured: 1,
  },
  {
    name: 'Cardamom Cloud Latte',
    category: 'Coffee',
    description:
      'Double espresso, steamed milk and a whisper of green cardamom.',
    price_inr: 260,
    dietary: 'Veg',
    is_featured: 1,
  },
  {
    name: 'Malabar Mocha',
    category: 'Coffee',
    description:
      'Dark cocoa, espresso and jaggery, finished with a pinch of sea salt.',
    price_inr: 290,
    dietary: 'Veg',
    is_featured: 0,
  },
  {
    name: 'Masala Chai',
    category: 'Tea & Chai',
    description: 'Assam leaves simmered with ginger, clove and tulsi.',
    price_inr: 140,
    dietary: 'Veg',
    is_featured: 1,
  },
  {
    name: 'Kashmiri Kahwa',
    category: 'Tea & Chai',
    description: 'Saffron, almond and green tea served from a copper pot.',
    price_inr: 200,
    dietary: 'Vegan',
    is_featured: 0,
  },
  {
    name: 'Lemongrass Green Tea',
    category: 'Tea & Chai',
    description: 'Nilgiri green tea with fresh lemongrass and a spoon of honey.',
    price_inr: 160,
    dietary: 'Veg',
    is_featured: 0,
  },
  {
    name: 'Banana Walnut Loaf',
    category: 'Bakery',
    description: 'Tea-time loaf with overripe bananas and toasted walnuts.',
    price_inr: 190,
    dietary: 'Veg',
    is_featured: 0,
  },
  {
    name: 'Dark Chocolate Croissant',
    category: 'Bakery',
    description: 'Laminated for 48 hours, filled with 70% dark chocolate.',
    price_inr: 220,
    dietary: 'Veg',
    is_featured: 1,
  },
  {
    name: 'Ragi Millet Cookie',
    category: 'Bakery',
    description: 'Gluten-free finger millet cookie sweetened with jaggery.',
    price_inr: 160,
    dietary: 'Gluten-Free',
    is_featured: 0,
  },
  {
    name: 'Paneer Tikka Sandwich',
    category: 'Savory',
    description:
      'Charred paneer, mint chutney and pickled onion on sourdough.',
    price_inr: 280,
    dietary: 'Veg',
    is_featured: 1,
  },
  {
    name: 'Masala Omelette Toast',
    category: 'Savory',
    description: 'Three-egg omelette with green chilli and buttered toast.',
    price_inr: 300,
    dietary: 'Veg',
    is_featured: 0,
  },
  {
    name: 'Corn & Cheese Puff',
    category: 'Savory',
    description: 'Flaky puff pastry with sweet corn and aged cheddar.',
    price_inr: 200,
    dietary: 'Veg',
    is_featured: 0,
  },
  {
    name: 'Monsoon Cold Brew',
    category: 'Cold Brews',
    description: 'An 18-hour steep, served over a single clear ice cube.',
    price_inr: 280,
    dietary: 'Vegan',
    is_featured: 1,
  },
  {
    name: 'Tender Coconut Cold Brew',
    category: 'Cold Brews',
    description: 'House cold brew cut with fresh tender coconut water.',
    price_inr: 320,
    dietary: 'Vegan',
    is_featured: 0,
  },
  {
    name: 'Kokum Iced Tea',
    category: 'Cold Brews',
    description: 'Tangy kokum, black tea and a hint of black salt.',
    price_inr: 240,
    dietary: 'Vegan',
    is_featured: 0,
  },
];

function seedIfNeeded() {
  if (getMeta('seeded') === '1') return false;

  const insert = db.prepare(
    'INSERT INTO menu_items ' +
      '(name, category, description, price_inr, dietary, is_available, is_featured) ' +
      'VALUES (?, ?, ?, ?, ?, 1, ?)'
  );

  db.exec('BEGIN IMMEDIATE');
  try {
    // Re-check inside the write lock so two concurrent starts cannot double-seed.
    if (getMeta('seeded') === '1') {
      db.exec('COMMIT');
      return false;
    }
    const existing = db.prepare('SELECT COUNT(*) AS n FROM menu_items').get();
    if (!existing || existing.n === 0) {
      for (const item of SEED_ITEMS) {
        insert.run(
          item.name,
          item.category,
          item.description,
          item.price_inr,
          item.dietary,
          item.is_featured
        );
      }
    }
    setMeta('seeded', '1');
    db.exec('COMMIT');
    return true;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch (_) {
      /* already rolled back */
    }
    throw err;
  }
}

seedIfNeeded();

/* ------------------------------------------------------------------ */
/* mapping helpers                                                     */
/* ------------------------------------------------------------------ */

function mapMenuItem(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    priceInr: row.price_inr,
    dietary: row.dietary,
    isAvailable: row.is_available === 1 || row.is_available === true,
    isFeatured: row.is_featured === 1 || row.is_featured === true,
  };
}

function mapBooking(row) {
  if (!row) return null;
  return {
    id: row.id,
    bookingCode: row.booking_code,
    date: row.booking_date,
    time: row.booking_time,
    guests: row.guests,
    name: row.customer_name,
    phone: row.customer_phone,
    status: row.status,
    createdAt: row.created_at,
  };
}

/* ------------------------------------------------------------------ */
/* menu queries                                                        */
/* ------------------------------------------------------------------ */

function getMenuItem(id) {
  return mapMenuItem(db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id));
}

function listMenu(filters = {}) {
  const where = [];
  const params = [];

  if (filters.category) {
    where.push('LOWER(category) = LOWER(?)');
    params.push(String(filters.category));
  }
  if (filters.dietary) {
    where.push('LOWER(dietary) = LOWER(?)');
    params.push(String(filters.dietary));
  }
  if (filters.q) {
    const like = `%${String(filters.q)}%`;
    where.push('(LOWER(name) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?))');
    params.push(like, like);
  }

  const sql =
    'SELECT * FROM menu_items ' +
    (where.length ? `WHERE ${where.join(' AND ')} ` : '') +
    'ORDER BY id ASC';

  return db.prepare(sql).all(...params).map(mapMenuItem);
}

function createMenuItem(data) {
  const result = db
    .prepare(
      'INSERT INTO menu_items ' +
        '(name, category, description, price_inr, dietary, is_available, is_featured) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      data.name,
      data.category,
      data.description,
      data.priceInr,
      data.dietary,
      data.isAvailable ? 1 : 0,
      data.isFeatured ? 1 : 0
    );

  return getMenuItem(Number(result.lastInsertRowid));
}

function updateMenuItem(id, patch) {
  const current = getMenuItem(id);
  if (!current) return null;

  const next = {
    name: patch.name !== undefined ? patch.name : current.name,
    category: patch.category !== undefined ? patch.category : current.category,
    description:
      patch.description !== undefined ? patch.description : current.description,
    priceInr: patch.priceInr !== undefined ? patch.priceInr : current.priceInr,
    dietary: patch.dietary !== undefined ? patch.dietary : current.dietary,
    isAvailable:
      patch.isAvailable !== undefined ? !!patch.isAvailable : current.isAvailable,
    isFeatured:
      patch.isFeatured !== undefined ? !!patch.isFeatured : current.isFeatured,
  };

  db.prepare(
    'UPDATE menu_items SET name = ?, category = ?, description = ?, ' +
      'price_inr = ?, dietary = ?, is_available = ?, is_featured = ? WHERE id = ?'
  ).run(
    next.name,
    next.category,
    next.description,
    next.priceInr,
    next.dietary,
    next.isAvailable ? 1 : 0,
    next.isFeatured ? 1 : 0,
    id
  );

  return getMenuItem(id);
}

function deleteMenuItem(id) {
  const result = db.prepare('DELETE FROM menu_items WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

/* ------------------------------------------------------------------ */
/* bookings                                                            */
/* ------------------------------------------------------------------ */

function bookedSeatsForSlot(date, time) {
  const row = db
    .prepare(
      'SELECT COALESCE(SUM(guests), 0) AS total FROM bookings ' +
        "WHERE booking_date = ? AND booking_time = ? " +
        "AND status IN ('Pending', 'Confirmed')"
    )
    .get(date, time);
  return row ? Number(row.total) : 0;
}

function bookedSeatsForDate(date) {
  const rows = db
    .prepare(
      'SELECT booking_time, COALESCE(SUM(guests), 0) AS total FROM bookings ' +
        "WHERE booking_date = ? AND status IN ('Pending', 'Confirmed') " +
        'GROUP BY booking_time'
    )
    .all(date);

  const map = Object.create(null);
  for (const row of rows) map[row.booking_time] = Number(row.total);
  return map;
}

function generateBookingCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const bytes = crypto.randomBytes(6);
    let code = 'MB-';
    for (let i = 0; i < bytes.length; i += 1) {
      code += alphabet[bytes[i] % alphabet.length];
    }
    const clash = db
      .prepare('SELECT 1 AS hit FROM bookings WHERE booking_code = ?')
      .get(code);
    if (!clash) return code;
  }
  // Practically unreachable, but never allow a duplicate.
  return `MB-${Date.now().toString(36).toUpperCase()}`;
}

/**
 * Capacity check + insert inside a single BEGIN IMMEDIATE transaction.
 * Returns { ok: true, booking } or { ok: false, remainingSeats }.
 */
function createBooking(data) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const row = db
      .prepare(
        'SELECT COALESCE(SUM(guests), 0) AS total FROM bookings ' +
          "WHERE booking_date = ? AND booking_time = ? " +
          "AND status IN ('Pending', 'Confirmed')"
      )
      .get(data.date, data.time);

    const bookedSeats = row ? Number(row.total) : 0;
    const remainingSeats = Math.max(0, MAX_SLOT_SEATS - bookedSeats);

    if (bookedSeats + data.guests > MAX_SLOT_SEATS) {
      db.exec('COMMIT');
      return { ok: false, remainingSeats };
    }

    const bookingCode = generateBookingCode();
    const result = db
      .prepare(
        'INSERT INTO bookings ' +
          '(booking_code, booking_date, booking_time, guests, customer_name, ' +
          'customer_phone, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        bookingCode,
        data.date,
        data.time,
        data.guests,
        data.name,
        data.phone,
        'Pending'
      );

    const booking = mapBooking(
      db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(Number(result.lastInsertRowid))
    );

    db.exec('COMMIT');
    return { ok: true, booking };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch (_) {
      /* already rolled back */
    }
    throw err;
  }
}

function getBooking(id) {
  return mapBooking(db.prepare('SELECT * FROM bookings WHERE id = ?').get(id));
}

function listBookings(filters = {}) {
  const where = [];
  const params = [];

  if (filters.status) {
    where.push('status = ?');
    params.push(filters.status);
  }
  if (filters.date) {
    where.push('booking_date = ?');
    params.push(filters.date);
  }

  const sql =
    'SELECT * FROM bookings ' +
    (where.length ? `WHERE ${where.join(' AND ')} ` : '') +
    'ORDER BY booking_date ASC, booking_time ASC, id ASC';

  return db.prepare(sql).all(...params).map(mapBooking);
}

function bookingsSummary() {
  const rows = db
    .prepare('SELECT status, COUNT(*) AS count, COALESCE(SUM(guests), 0) AS guests FROM bookings GROUP BY status')
    .all();

  const summary = {
    pending: 0,
    confirmed: 0,
    cancelled: 0,
    totalActiveGuests: 0,
  };

  for (const row of rows) {
    if (row.status === 'Pending') summary.pending = Number(row.count);
    if (row.status === 'Confirmed') summary.confirmed = Number(row.count);
    if (row.status === 'Cancelled') summary.cancelled = Number(row.count);
    if (row.status === 'Pending' || row.status === 'Confirmed') {
      summary.totalActiveGuests += Number(row.guests);
    }
  }

  return summary;
}

/**
 * Update a booking's status inside a single BEGIN IMMEDIATE transaction.
 * Re-confirming a previously Cancelled booking re-sells seats that were
 * released (and possibly resold), so that transition re-runs the same
 * capacity check as createBooking and refuses to push the slot past
 * MAX_SLOT_SEATS.
 * Returns null when the booking does not exist, { ok: false, remainingSeats }
 * when the transition would overbook the slot, or { ok: true, booking }.
 */
function updateBookingStatus(id, status) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const booking = getBooking(id);
    if (!booking) {
      db.exec('COMMIT');
      return null;
    }

    if (status === 'Confirmed' && booking.status === 'Cancelled') {
      const bookedSeats = bookedSeatsForSlot(booking.date, booking.time);
      const remainingSeats = Math.max(0, MAX_SLOT_SEATS - bookedSeats);

      if (bookedSeats + booking.guests > MAX_SLOT_SEATS) {
        db.exec('COMMIT');
        return { ok: false, remainingSeats };
      }
    }

    db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id);
    const updated = getBooking(id);

    db.exec('COMMIT');
    return { ok: true, booking: updated };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch (_) {
      /* already rolled back */
    }
    throw err;
  }
}

/* ------------------------------------------------------------------ */
/* sessions                                                            */
/* ------------------------------------------------------------------ */

function createSession(token, ttlMs = SESSION_TTL_MS) {
  const now = Date.now();
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  db.prepare(
    'INSERT INTO sessions (token, created_at, expires_at) VALUES (?, ?, ?)'
  ).run(token, now, now + ttlMs);
  return { token, createdAt: now, expiresAt: now + ttlMs };
}

function getSession(token) {
  if (!token) return null;
  const row = db.prepare('SELECT * FROM sessions WHERE token = ?').get(token);
  if (!row) return null;
  if (Number(row.expires_at) <= Date.now()) {
    deleteSession(token);
    return null;
  }
  return row;
}

function deleteSession(token) {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

function purgeExpiredSessions() {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
}

/* ------------------------------------------------------------------ */
/* exports                                                             */
/* ------------------------------------------------------------------ */

module.exports = {
  db,
  DB_PATH,
  CATEGORIES,
  DIETARY,
  BOOKING_STATUSES,
  MAX_SLOT_SEATS,
  MAX_PARTY_SIZE,
  SESSION_TTL_MS,
  getMeta,
  setMeta,
  seedIfNeeded,
  listMenu,
  getMenuItem,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  bookedSeatsForSlot,
  bookedSeatsForDate,
  createBooking,
  getBooking,
  listBookings,
  bookingsSummary,
  updateBookingStatus,
  createSession,
  getSession,
  deleteSession,
  purgeExpiredSessions,
};
