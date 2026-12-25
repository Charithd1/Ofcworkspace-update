'use strict';

/*
 * Monsoon Bean Cafe - HTTP server.
 * Node.js v24 built-ins only. Binds 127.0.0.1:3100 by default.
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const db = require('./db.js');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 3100);
const OWNER_PASSWORD = process.env.OWNER_PASSWORD || 'monsoon-owner-3100';
const OWNER_PASSWORD_HASH = crypto
  .createHash('sha256')
  .update(String(OWNER_PASSWORD), 'utf8')
  .digest();

const COOKIE_NAME = 'mb_owner_session';
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_BODY_BYTES = 1024 * 1024;

const WEEKDAY_SLOTS = buildSlots(9, 21);
const WEEKEND_SLOTS = buildSlots(9, 22);

const CAFE = {
  name: 'Monsoon Bean',
  tagline: 'Slow brews, monsoon moods.',
  address: '14 Rain Tree Lane, Indiranagar, Bengaluru 560038',
  phone: '+91 80 4123 3100',
  currency: 'INR',
  symbol: '\u20b9',
  maxSlotSeats: db.MAX_SLOT_SEATS,
  maxPartySize: db.MAX_PARTY_SIZE,
  hours: [
    { days: 'Monday \u2013 Friday', open: '08:00', close: '22:00' },
    { days: 'Saturday \u2013 Sunday', open: '08:30', close: '23:00' },
  ],
  slots: {
    weekday: WEEKDAY_SLOTS.slice(),
    weekend: WEEKEND_SLOTS.slice(),
  },
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

/* ------------------------------------------------------------------ */
/* small helpers                                                       */
/* ------------------------------------------------------------------ */

function buildSlots(startHour, endHour) {
  const slots = [];
  for (let hour = startHour; hour <= endHour; hour += 1) {
    slots.push(`${String(hour).padStart(2, '0')}:00`);
  }
  return slots;
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function todayLocal() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function parseDateParts(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return { year, month, day, dow: date.getDay(), date };
}

function isWeekendDow(dow) {
  return dow === 0 || dow === 6;
}

function slotsForDow(dow) {
  return isWeekendDow(dow) ? WEEKEND_SLOTS : WEEKDAY_SLOTS;
}

function slotLabel(time) {
  const [hour, minute] = time.split(':').map(Number);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${pad2(minute)} ${suffix}`;
}

function sendJson(res, status, payload, extraHeaders) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(extraHeaders || {}),
  });
  res.end(body);
}

function sendText(res, status, text, extraHeaders) {
  const body = Buffer.from(String(text), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'X-Content-Type-Options': 'nosniff',
    ...(extraHeaders || {}),
  });
  res.end(body);
}

function parseCookies(req) {
  const header = req.headers.cookie;
  const cookies = Object.create(null);
  if (!header) return cookies;
  for (const part of String(header).split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!name) continue;
    try {
      cookies[name] = decodeURIComponent(value);
    } catch (_) {
      cookies[name] = value;
    }
  }
  return cookies;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers['content-length'] || 0);
    if (declared > MAX_BODY_BYTES) {
      const err = new Error('Request body too large');
      err.statusCode = 413;
      reject(err);
      return;
    }

    const chunks = [];
    let size = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        settled = true;
        const err = new Error('Request body too large');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          const err = new Error('JSON body must be an object');
          err.statusCode = 400;
          reject(err);
          return;
        }
        resolve(parsed);
      } catch (_) {
        const err = new Error('Invalid JSON body');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function passwordMatches(candidate) {
  if (typeof candidate !== 'string' || candidate.length === 0) return false;
  const hash = crypto
    .createHash('sha256')
    .update(candidate, 'utf8')
    .digest();
  return crypto.timingSafeEqual(hash, OWNER_PASSWORD_HASH);
}

function sessionTokenFromRequest(req) {
  const token = parseCookies(req)[COOKIE_NAME];
  return typeof token === 'string' && token.length > 0 ? token : null;
}

function isOwnerAuthenticated(req) {
  const token = sessionTokenFromRequest(req);
  if (!token) return false;
  return Boolean(db.getSession(token));
}

function setSessionCookie(res, token, maxAgeSeconds) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; ` +
      `Path=/; Max-Age=${maxAgeSeconds}`
  );
}

function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
  );
}

function boolFromValue(value) {
  return value === true || value === 1 || value === '1' || value === 'true';
}

/* ------------------------------------------------------------------ */
/* validation helpers                                                  */
/* ------------------------------------------------------------------ */

const NAME_MIN_LENGTH = 2;
const PHONE_MIN_DIGITS = 7;
const PHONE_MAX_DIGITS = 15;

function validateMenuPayload(body, { partial = false } = {}) {
  const errors = [];
  const out = {};

  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

  if (!partial || has('name')) {
    if (typeof body.name !== 'string' || body.name.trim().length === 0) {
      errors.push('Name is required.');
    } else {
      out.name = body.name.trim();
    }
  }

  if (!partial || has('category')) {
    if (!db.CATEGORIES.includes(body.category)) {
      errors.push(`Category must be one of: ${db.CATEGORIES.join(', ')}.`);
    } else {
      out.category = body.category;
    }
  }

  if (!partial || has('description')) {
    if (body.description === undefined || typeof body.description !== 'string') {
      errors.push('Description must be a string.');
    } else {
      out.description = body.description.trim();
    }
  }

  if (!partial || has('priceInr')) {
    const price = Number(body.priceInr);
    if (!Number.isInteger(price) || price < 0) {
      errors.push('Price must be a whole number in INR.');
    } else {
      out.priceInr = price;
    }
  }

  if (has('dietary')) {
    if (!db.DIETARY.includes(body.dietary)) {
      errors.push(`Dietary tag must be one of: ${db.DIETARY.join(', ')}.`);
    } else {
      out.dietary = body.dietary;
    }
  } else if (!partial) {
    out.dietary = 'Veg';
  }

  if (has('isAvailable')) out.isAvailable = boolFromValue(body.isAvailable);
  else if (!partial) out.isAvailable = true;

  if (has('isFeatured')) out.isFeatured = boolFromValue(body.isFeatured);
  else if (!partial) out.isFeatured = false;

  return { errors, value: out };
}

function validateBookingPayload(body) {
  const errors = [];

  const dateParts = parseDateParts(body.date);
  if (!dateParts) {
    errors.push('Booking date must be a valid date in YYYY-MM-DD format.');
  } else if (body.date < todayLocal()) {
    errors.push('Booking date cannot be in the past.');
  }

  if (dateParts) {
    const allowed = slotsForDow(dateParts.dow);
    if (typeof body.time !== 'string' || !allowed.includes(body.time)) {
      errors.push(
        `Booking time must be one of the available slots for that day (${allowed[0]} to ${allowed[allowed.length - 1]}).`
      );
    }
  } else if (typeof body.time !== 'string' || body.time.length === 0) {
    errors.push('Booking time is required.');
  }

  const guests = typeof body.guests === 'number' ? body.guests : Number(body.guests);
  if (!Number.isInteger(guests) || guests < 1 || guests > db.MAX_PARTY_SIZE) {
    errors.push(`Guests must be a whole number between 1 and ${db.MAX_PARTY_SIZE}.`);
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (name.length < NAME_MIN_LENGTH) {
    errors.push(`Name must be at least ${NAME_MIN_LENGTH} characters.`);
  }

  const rawPhone = body.phone === undefined || body.phone === null ? '' : String(body.phone);
  const phone = rawPhone.trim();
  const digits = phone.replace(/\D/g, '');
  if (phone.length === 0) {
    errors.push('Phone number is required.');
  } else if (digits.length < PHONE_MIN_DIGITS || digits.length > PHONE_MAX_DIGITS) {
    errors.push(
      `Phone number must contain between ${PHONE_MIN_DIGITS} and ${PHONE_MAX_DIGITS} digits.`
    );
  }

  return {
    errors,
    value: { date: body.date, time: body.time, guests, name, phone },
  };
}

/* ------------------------------------------------------------------ */
/* route handlers                                                      */
/* ------------------------------------------------------------------ */

async function handleRequest(req, res) {
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
  } catch (_) {
    sendJson(res, 400, { error: 'Bad request URL' });
    return;
  }

  const method = (req.method || 'GET').toUpperCase();
  const pathname = url.pathname;
  const query = url.searchParams;

  // ---------- public API ----------
  if (pathname === '/api/health' && method === 'GET') {
    sendJson(res, 200, { ok: true, cafe: 'Monsoon Bean', port: PORT });
    return;
  }

  if (pathname === '/api/info' && method === 'GET') {
    sendJson(res, 200, CAFE);
    return;
  }

  if (pathname === '/api/menu' && method === 'GET') {
    const items = db.listMenu({
      category: query.get('category') || '',
      dietary: query.get('dietary') || '',
      q: query.get('q') || '',
    });
    sendJson(res, 200, { items });
    return;
  }

  if (pathname === '/api/availability' && method === 'GET') {
    const dateParts = parseDateParts(query.get('date'));
    if (!dateParts) {
      sendJson(res, 400, {
        error: 'Invalid date. Provide a real calendar date in YYYY-MM-DD format.',
      });
      return;
    }

    const weekend = isWeekendDow(dateParts.dow);
    const usage = db.bookedSeatsForDate(query.get('date'));
    const slots = (weekend ? WEEKEND_SLOTS : WEEKDAY_SLOTS).map((time) => {
      const bookedSeats = usage[time] || 0;
      const remainingSeats = Math.max(0, db.MAX_SLOT_SEATS - bookedSeats);
      return {
        time,
        label: slotLabel(time),
        bookedSeats,
        remainingSeats,
        isFull: remainingSeats === 0,
      };
    });

    sendJson(res, 200, {
      date: query.get('date'),
      isWeekend: weekend,
      maxSlotSeats: db.MAX_SLOT_SEATS,
      slots,
    });
    return;
  }

  if (pathname === '/api/bookings' && method === 'POST') {
    const body = await readJsonBody(req);
    const { errors, value } = validateBookingPayload(body);
    if (errors.length > 0) {
      sendJson(res, 400, { error: errors[0], errors });
      return;
    }

    const result = db.createBooking(value);
    if (!result.ok) {
      sendJson(res, 409, {
        error: 'Not enough seats available for this time slot.',
        remainingSeats: result.remainingSeats,
      });
      return;
    }

    sendJson(res, 201, { booking: result.booking });
    return;
  }

  // ---------- owner auth ----------
  if (pathname === '/api/owner/login' && method === 'POST') {
    const body = await readJsonBody(req);
    if (!passwordMatches(body.password)) {
      sendJson(res, 401, { error: 'Invalid password' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    db.createSession(token, db.SESSION_TTL_MS);
    setSessionCookie(res, token, Math.floor(db.SESSION_TTL_MS / 1000));
    sendJson(res, 200, { authenticated: true });
    return;
  }

  if (pathname === '/api/owner/logout' && method === 'POST') {
    const token = sessionTokenFromRequest(req);
    if (token) db.deleteSession(token);
    clearSessionCookie(res);
    sendJson(res, 200, { authenticated: false });
    return;
  }

  if (pathname === '/api/owner/session' && method === 'GET') {
    sendJson(res, 200, { authenticated: isOwnerAuthenticated(req) });
    return;
  }

  // ---------- owner protected ----------
  if (pathname.startsWith('/api/owner/') && !isOwnerAuthenticated(req)) {
    sendJson(res, 401, { error: 'Unauthorized' });
    return;
  }

  if (pathname === '/api/owner/bookings' && method === 'GET') {
    const status = query.get('status');
    const date = query.get('date');

    if (status && !db.BOOKING_STATUSES.includes(status)) {
      sendJson(res, 400, {
        error: `Status filter must be one of: ${db.BOOKING_STATUSES.join(', ')}.`,
      });
      return;
    }
    if (date && !parseDateParts(date)) {
      sendJson(res, 400, { error: 'Invalid date filter. Use YYYY-MM-DD.' });
      return;
    }

    const bookings = db.listBookings({ status: status || '', date: date || '' });
    sendJson(res, 200, { bookings, summary: db.bookingsSummary() });
    return;
  }

  let match = pathname.match(/^\/api\/owner\/bookings\/(\d+)$/);
  if (match && method === 'PATCH') {
    const id = Number(match[1]);
    const booking = db.getBooking(id);
    if (!booking) {
      sendJson(res, 404, { error: 'Booking not found.' });
      return;
    }

    const body = await readJsonBody(req);
    if (!db.BOOKING_STATUSES.includes(body.status) || body.status === 'Pending') {
      sendJson(res, 400, { error: 'Status must be "Confirmed" or "Cancelled".' });
      return;
    }

    const result = db.updateBookingStatus(id, body.status);
    if (!result) {
      sendJson(res, 404, { error: 'Booking not found.' });
      return;
    }
    if (!result.ok) {
      sendJson(res, 409, {
        error: 'Not enough seats remain in this slot to re-confirm the booking.',
        remainingSeats: result.remainingSeats,
      });
      return;
    }
    sendJson(res, 200, { booking: result.booking });
    return;
  }

  if (pathname === '/api/owner/menu' && method === 'POST') {
    const body = await readJsonBody(req);
    const { errors, value } = validateMenuPayload(body);
    if (errors.length > 0) {
      sendJson(res, 400, { error: errors[0], errors });
      return;
    }
    const item = db.createMenuItem(value);
    sendJson(res, 201, { item });
    return;
  }

  match = pathname.match(/^\/api\/owner\/menu\/(\d+)$/);
  if (match) {
    const id = Number(match[1]);
    const existing = db.getMenuItem(id);
    if (!existing) {
      sendJson(res, 404, { error: 'Menu item not found.' });
      return;
    }

    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      const { errors, value } = validateMenuPayload(body, { partial: true });
      if (errors.length > 0) {
        sendJson(res, 400, { error: errors[0], errors });
        return;
      }
      const item = db.updateMenuItem(id, value);
      sendJson(res, 200, { item });
      return;
    }

    if (method === 'DELETE') {
      const deleted = db.deleteMenuItem(id);
      if (!deleted) {
        sendJson(res, 404, { error: 'Menu item not found.' });
        return;
      }
      sendJson(res, 200, { deleted: true, id });
      return;
    }
  }

  if (pathname.startsWith('/api/')) {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  // ---------- static files ----------
  if (method !== 'GET' && method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method not allowed', allow: 'GET, HEAD' });
    return;
  }

  serveStatic(req, res, pathname, method);
}

function safePublicPath(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch (_) {
    return null;
  }

  if (decoded.includes('\0')) return null;

  const relative = decoded.replace(/^\/+/, '');
  const base = path.resolve(PUBLIC_DIR);
  const resolved = path.resolve(base, relative);

  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    return null;
  }
  return resolved;
}

function serveStatic(req, res, pathname, method) {
  let target = safePublicPath(pathname);

  if (!target) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  if (pathname === '/' || pathname === '') {
    target = path.join(PUBLIC_DIR, 'index.html');
  }

  let stat;
  try {
    stat = fs.statSync(target);
    if (stat.isDirectory()) {
      target = path.join(target, 'index.html');
      stat = fs.statSync(target);
    }
  } catch (_) {
    // Missing asset. For extensionless routes, fall back to the SPA entry point.
    if (!path.extname(pathname)) {
      const fallback = path.join(PUBLIC_DIR, 'index.html');
      try {
        const body = fs.readFileSync(fallback);
        writeStatic(res, method, fallback, body);
        return;
      } catch (__) {
        /* no public/ yet */
      }
    }
    sendText(res, 404, 'Not found');
    return;
  }

  let body;
  try {
    body = fs.readFileSync(target);
  } catch (_) {
    sendText(res, 404, 'Not found');
    return;
  }

  writeStatic(res, method, target, body);
}

function writeStatic(res, method, filePath, body) {
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': body.length,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  res.end(body);
}

/* ------------------------------------------------------------------ */
/* server lifecycle                                                    */
/* ------------------------------------------------------------------ */

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    const status = err && Number.isInteger(err.statusCode) ? err.statusCode : 500;
    if (status >= 500) {
      console.error('[monsoon-bean] request error:', err);
    }
    if (!res.headersSent) {
      sendJson(res, status, {
        error: status >= 500 ? 'Internal server error' : err.message,
      });
    } else {
      try {
        res.end();
      } catch (_) {
        /* connection already gone */
      }
    }
  });
});

function start(callback) {
  server.listen(PORT, HOST, () => {
    console.log(`Monsoon Bean server listening on http://${HOST}:${PORT}`);
    if (typeof callback === 'function') callback();
  });
  return server;
}

if (require.main === module) {
  start();

  const shutdown = (signal) => {
    console.log(`[monsoon-bean] ${signal} received, shutting down.`);
    server.close(() => {
      try {
        db.db.close();
      } catch (_) {
        /* ignore */
      }
      process.exit(0);
    });
    // Fallback if connections keep the server open.
    setTimeout(() => process.exit(0), 3000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

module.exports = {
  server,
  start,
  handleRequest,
  CAFE,
  PORT,
  HOST,
};
