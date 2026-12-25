/*
 * Monsoon Bean - independent end-to-end test suite.
 *
 * Runs the real server as a child process against a throwaway SQLite database
 * and an ephemeral port. No third-party dependencies: node:test + node:assert
 * + Node 24 built-in fetch / child_process / http.
 *
 * Run with:  npm test
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const OWNER_PASSWORD = 'e2e-owner-secret-9f3a';
const DEFAULT_PASSWORD = 'monsoon-owner-3100';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ------------------------------------------------------------------ */
/* tiny helpers                                                        */
/* ------------------------------------------------------------------ */

function pad2(n) {
  return String(n).padStart(2, '0');
}

function fmtDate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** A weekday strictly in the future (today + 7 or later). */
function futureWeekday() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + 7);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return fmtDate(d);
}

/** A Saturday or Sunday strictly in the future. */
function futureWeekend() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + 7);
  while (d.getDay() !== 0 && d.getDay() !== 6) d.setDate(d.getDate() + 1);
  return fmtDate(d);
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/* ------------------------------------------------------------------ */
/* server harness                                                      */
/* ------------------------------------------------------------------ */

const state = {
  tmpDir: null,
  dbPath: null,
  port: null,
  base: null,
  child: null,
  stderr: '',
  cookie: '',
};

async function startServer() {
  state.port = await getFreePort();
  state.base = `http://127.0.0.1:${state.port}`;
  state.stderr = '';

  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(state.port),
      DB_PATH: state.dbPath,
      OWNER_PASSWORD,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true,
  });
  state.child = child;
  child.stderr.on('data', (chunk) => {
    state.stderr += chunk.toString();
    if (state.stderr.length > 20000) state.stderr = state.stderr.slice(-20000);
  });

  let exited = false;
  let exitInfo = '';
  child.once('exit', (code, signal) => {
    exited = true;
    exitInfo = `code=${code} signal=${signal}`;
  });

  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (exited) {
      throw new Error(
        `server exited before becoming healthy (${exitInfo})\n${state.stderr}`
      );
    }
    try {
      const res = await fetch(`${state.base}/api/health`);
      if (res.ok) return child;
    } catch (_) {
      /* not listening yet */
    }
    await sleep(100);
  }
  throw new Error(`server did not become healthy in time\n${state.stderr}`);
}

async function stopServer() {
  const child = state.child;
  state.child = null;
  if (!child || child.exitCode !== null) return;

  const exited = new Promise((resolve) => child.once('exit', resolve));
  try {
    child.kill('SIGTERM');
  } catch (_) {
    /* already gone */
  }
  const killer = setTimeout(() => {
    try {
      child.kill('SIGKILL');
    } catch (_) {
      /* already gone */
    }
  }, 4000);
  await Promise.race([exited, sleep(8000)]);
  clearTimeout(killer);
}

async function restartServer() {
  await stopServer();
  await sleep(150);
  await startServer();
}

async function api(pathname, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;

  const res = await fetch(`${state.base}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (_) {
    data = null;
  }
  return { status: res.status, headers: res.headers, text, data };
}

/** Raw GET so the HTTP client cannot normalise traversal paths. */
function rawGet(rawPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port: state.port,
        method: 'GET',
        path: rawPath,
      },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (c) => {
          body += c;
        });
        res.on('end', () =>
          resolve({ status: res.statusCode, headers: res.headers, body })
        );
      }
    );
    req.on('error', reject);
    req.end();
  });
}

function firstCookie(res) {
  const list =
    typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : [res.headers.get('set-cookie')].filter(Boolean);
  const raw = list.find(Boolean) || '';
  return raw;
}

function cookiePair(rawSetCookie) {
  return String(rawSetCookie || '').split(';')[0].trim();
}

async function login(password = OWNER_PASSWORD) {
  const res = await api('/api/owner/login', {
    method: 'POST',
    body: { password },
  });
  return res;
}

/* ------------------------------------------------------------------ */
/* the suite                                                           */
/* ------------------------------------------------------------------ */

test('Monsoon Bean - independent E2E review', async (t) => {
  state.tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'monsoon-e2e-'));
  state.dbPath = path.join(state.tmpDir, 'monsoon_e2e.db');
  const ctx = {
    weekday: futureWeekday(),
    weekend: futureWeekend(),
    bookings: {},
    persistenceMenuId: null,
    persistenceBookingCode: null,
    menuCountAtRestart: 0,
  };

  try {
    await startServer();

    /* ---------------- public pages ---------------- */
    await t.test('GET / serves the storefront shell', async () => {
      const res = await api('/');
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type') || '', /text\/html/);
      assert.match(res.text, /Monsoon Bean/);
      assert.match(res.text, /id="view-home"/);
      assert.match(res.text, /id="view-menu"/);
      assert.match(res.text, /id="view-hours"/);
      assert.match(res.text, /id="view-book"/);
      assert.match(res.text, /id="view-owner"/);
      assert.match(res.text, /styles\.css/);
      assert.match(res.text, /app\.js/);
      assert.match(res.text, /admin\.js/);
    });

    await t.test('static assets are served with correct MIME types', async () => {
      const css = await api('/styles.css');
      assert.equal(css.status, 200);
      assert.match(css.headers.get('content-type') || '', /text\/css/);
      assert.ok(css.text.length > 500);

      const app = await api('/app.js');
      assert.equal(app.status, 200);
      assert.match(app.headers.get('content-type') || '', /javascript/);

      const admin = await api('/admin.js');
      assert.equal(admin.status, 200);
      assert.match(admin.headers.get('content-type') || '', /javascript/);
    });

    await t.test('security headers and HEAD/405 handling', async () => {
      const health = await api('/api/health');
      assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(health.headers.get('cache-control'), 'no-store');

      const head = await fetch(`${state.base}/`, { method: 'HEAD' });
      assert.equal(head.status, 200);
      assert.ok(Number(head.headers.get('content-length')) > 0);
      const headBody = await head.text();
      assert.equal(headBody, '');

      const post = await api('/', { method: 'POST' });
      assert.equal(post.status, 405);
    });

    /* ---------------- health + info ---------------- */
    await t.test('GET /api/health reports the right cafe and port', async () => {
      const res = await api('/api/health');
      assert.equal(res.status, 200);
      assert.deepEqual(res.data.ok, true);
      assert.equal(res.data.cafe, 'Monsoon Bean');
      assert.equal(res.data.port, state.port);
    });

    await t.test('GET /api/info exposes INR, hours and slot tables', async () => {
      const res = await api('/api/info');
      assert.equal(res.status, 200);
      const info = res.data;
      assert.equal(info.name, 'Monsoon Bean');
      assert.equal(info.currency, 'INR');
      assert.equal(info.symbol, '\u20b9');
      assert.equal(info.maxSlotSeats, 20);
      assert.equal(info.maxPartySize, 8);
      assert.ok(Array.isArray(info.hours));
      assert.equal(info.hours.length, 2);

      const weekday = info.slots.weekday;
      const weekend = info.slots.weekend;
      assert.equal(weekday[0], '09:00');
      assert.equal(weekday[weekday.length - 1], '21:00');
      assert.equal(weekend[0], '09:00');
      assert.equal(weekend[weekend.length - 1], '22:00');
      assert.ok(!weekday.includes('22:00'));
      assert.ok(weekend.includes('22:00'));
      assert.match(
        info.hours.map((h) => `${h.days} ${h.open} ${h.close}`).join(' '),
        /Saturday \u2013 Sunday 08:30 23:00/
      );
    });

    /* ---------------- menu ---------------- */
    await t.test('GET /api/menu returns a seeded INR menu', async () => {
      const res = await api('/api/menu');
      assert.equal(res.status, 200);
      assert.ok(Array.isArray(res.data.items));
      const items = res.data.items;
      assert.ok(items.length >= 12, `expected >=12 items, got ${items.length}`);

      const categories = new Set(items.map((i) => i.category));
      for (const c of [
        'Coffee',
        'Tea & Chai',
        'Bakery',
        'Savory',
        'Cold Brews',
      ]) {
        assert.ok(categories.has(c), `missing category ${c}`);
      }

      for (const item of items) {
        assert.ok(Number.isInteger(item.id));
        assert.equal(typeof item.name, 'string');
        assert.equal(typeof item.description, 'string');
        assert.ok(Number.isInteger(item.priceInr), 'priceInr must be whole INR');
        assert.ok(item.priceInr >= 100 && item.priceInr <= 1000);
        assert.ok(['Veg', 'Vegan', 'Gluten-Free'].includes(item.dietary));
        assert.equal(typeof item.isAvailable, 'boolean');
        assert.equal(typeof item.isFeatured, 'boolean');
      }
      assert.ok(
        items.some((i) => i.isFeatured),
        'at least one featured seed item'
      );
    });

    await t.test('menu filters by category, dietary and search text', async () => {
      const coffee = await api('/api/menu?category=Coffee');
      assert.equal(coffee.status, 200);
      assert.ok(coffee.data.items.length > 0);
      assert.ok(coffee.data.items.every((i) => i.category === 'Coffee'));

      const vegan = await api('/api/menu?dietary=Vegan');
      assert.equal(vegan.status, 200);
      assert.ok(vegan.data.items.length > 0);
      assert.ok(vegan.data.items.every((i) => i.dietary === 'Vegan'));

      const chai = await api('/api/menu?q=chai');
      assert.equal(chai.status, 200);
      assert.ok(chai.data.items.length > 0);
      assert.ok(
        chai.data.items.every((i) =>
          `${i.name} ${i.description} ${i.category}`.toLowerCase().includes('chai')
        )
      );

      const combo = await api('/api/menu?category=Coffee&dietary=Veg&q=latte');
      assert.equal(combo.status, 200);
      assert.ok(combo.data.items.length > 0);

      const caseInsensitive = await api('/api/menu?category=coffee');
      assert.equal(caseInsensitive.status, 200);
      assert.ok(caseInsensitive.data.items.length > 0);
      assert.ok(caseInsensitive.data.items.every((i) => i.category === 'Coffee'));

      const none = await api('/api/menu?category=NoSuchCategory');
      assert.equal(none.status, 200);
      assert.deepEqual(none.data.items, []);
    });

    /* ---------------- availability / opening hours ---------------- */
    await t.test('availability reflects weekday vs weekend opening slots', async () => {
      const bad = await api('/api/availability?date=2024-02-30');
      assert.equal(bad.status, 400);
      assert.ok(bad.data.error);

      const missing = await api('/api/availability');
      assert.equal(missing.status, 400);

      const wd = await api(`/api/availability?date=${ctx.weekday}`);
      assert.equal(wd.status, 200);
      assert.equal(wd.data.date, ctx.weekday);
      assert.equal(wd.data.isWeekend, false);
      assert.equal(wd.data.maxSlotSeats, 20);
      assert.equal(wd.data.slots.length, 13);
      assert.equal(wd.data.slots[0].time, '09:00');
      assert.equal(wd.data.slots.at(-1).time, '21:00');
      for (const slot of wd.data.slots) {
        assert.equal(typeof slot.label, 'string');
        assert.equal(slot.bookedSeats, 0);
        assert.equal(slot.remainingSeats, 20);
        assert.equal(slot.isFull, false);
      }

      const we = await api(`/api/availability?date=${ctx.weekend}`);
      assert.equal(we.status, 200);
      assert.equal(we.data.isWeekend, true);
      assert.equal(we.data.slots.length, 14);
      assert.equal(we.data.slots.at(-1).time, '22:00');
    });

    /* ---------------- booking validation ---------------- */
    await t.test('booking validation rejects bad payloads with 400', async () => {
      const valid = {
        date: ctx.weekday,
        time: '12:00',
        guests: 2,
        name: 'Valid Guest',
        phone: '+91 98765 43210',
      };
      const cases = [
        { label: 'past date', body: { ...valid, date: '2000-01-01' } },
        { label: 'impossible date', body: { ...valid, date: '2025-02-30' } },
        { label: 'bad date format', body: { ...valid, date: '12-12-2030' } },
        { label: 'weekday closing hour', body: { ...valid, time: '22:00' } },
        { label: 'not a slot', body: { ...valid, time: '12:30' } },
        { label: 'zero guests', body: { ...valid, guests: 0 } },
        { label: 'nine guests', body: { ...valid, guests: 9 } },
        { label: 'fractional guests', body: { ...valid, guests: 2.5 } },
        { label: 'short name', body: { ...valid, name: 'A' } },
        { label: 'blank name', body: { ...valid, name: '   ' } },
        { label: 'short phone', body: { ...valid, phone: '123456' } },
        {
          label: 'long phone',
          body: { ...valid, phone: '1234567890123456' },
        },
        { label: 'missing phone', body: { ...valid, phone: '' } },
      ];

      for (const { label, body } of cases) {
        const res = await api('/api/bookings', { method: 'POST', body });
        assert.equal(res.status, 400, `expected 400 for ${label}`);
        assert.ok(res.data && res.data.error, `missing error for ${label}`);
        assert.ok(Array.isArray(res.data.errors), `missing errors for ${label}`);
      }

      const weekendClose = await api('/api/bookings', {
        method: 'POST',
        body: { ...valid, date: ctx.weekend, time: '23:00' },
      });
      assert.equal(weekendClose.status, 400);

      const malformed = await fetch(`${state.base}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{not json',
      });
      assert.equal(malformed.status, 400);
    });

    await t.test('valid booking is created as Pending with a code', async () => {
      const payload = {
        date: ctx.weekday,
        time: '12:00',
        guests: 2,
        name: 'Asha Rao',
        phone: '+91 98765 43210',
      };
      const res = await api('/api/bookings', { method: 'POST', body: payload });
      assert.equal(res.status, 201);
      const b = res.data.booking;
      assert.ok(b && Number.isInteger(b.id));
      assert.match(b.bookingCode, /^MB-[A-Z0-9]{6}$/);
      assert.equal(b.date, payload.date);
      assert.equal(b.time, payload.time);
      assert.equal(b.guests, 2);
      assert.equal(b.name, payload.name);
      assert.equal(b.phone, payload.phone);
      assert.equal(b.status, 'Pending');
      assert.equal(typeof b.createdAt, 'string');
      ctx.bookings.primary = b;

      const av = await api(`/api/availability?date=${ctx.weekday}`);
      const slot = av.data.slots.find((s) => s.time === '12:00');
      assert.equal(slot.bookedSeats, 2);
      assert.equal(slot.remainingSeats, 18);
      assert.equal(slot.isFull, false);
    });

    /* ---------------- overbooking + cancellation ---------------- */
    await t.test('capacity is enforced at 20 seats (409) and cancel frees seats', async () => {
      const slotBody = (guests, name) => ({
        date: ctx.weekday,
        time: '15:00',
        guests,
        name,
        phone: '9876543210',
      });

      const b1 = await api('/api/bookings', {
        method: 'POST',
        body: slotBody(8, 'Overbook One'),
      });
      assert.equal(b1.status, 201);
      ctx.bookings.overbook8 = b1.data.booking;

      const b2 = await api('/api/bookings', {
        method: 'POST',
        body: slotBody(8, 'Overbook Two'),
      });
      assert.equal(b2.status, 201);

      const over = await api('/api/bookings', {
        method: 'POST',
        body: slotBody(5, 'Overbook Three'),
      });
      assert.equal(over.status, 409);
      assert.equal(over.data.remainingSeats, 4);
      assert.ok(over.data.error);

      const exactly = await api('/api/bookings', {
        method: 'POST',
        body: slotBody(4, 'Overbook Four'),
      });
      assert.equal(exactly.status, 201);

      const full = await api('/api/bookings', {
        method: 'POST',
        body: slotBody(1, 'Overbook Five'),
      });
      assert.equal(full.status, 409);
      assert.equal(full.data.remainingSeats, 0);

      const avFull = await api(`/api/availability?date=${ctx.weekday}`);
      const fullSlot = avFull.data.slots.find((s) => s.time === '15:00');
      assert.equal(fullSlot.bookedSeats, 20);
      assert.equal(fullSlot.remainingSeats, 0);
      assert.equal(fullSlot.isFull, true);

      // Owner authenticates and cancels one 8-guest booking -> 8 seats return.
      const loginRes = await login();
      assert.equal(loginRes.status, 200);
      ctx.cookie = cookiePair(firstCookie(loginRes));

      const cancel = await api(
        `/api/owner/bookings/${ctx.bookings.overbook8.id}`,
        { method: 'PATCH', body: { status: 'Cancelled' }, cookie: ctx.cookie }
      );
      assert.equal(cancel.status, 200);
      assert.equal(cancel.data.booking.status, 'Cancelled');

      const avFreed = await api(`/api/availability?date=${ctx.weekday}`);
      const freedSlot = avFreed.data.slots.find((s) => s.time === '15:00');
      assert.equal(freedSlot.bookedSeats, 12);
      assert.equal(freedSlot.remainingSeats, 8);

      const rebook = await api('/api/bookings', {
        method: 'POST',
        body: slotBody(8, 'Overbook Six'),
      });
      assert.equal(rebook.status, 201);

      const avAgain = await api(`/api/availability?date=${ctx.weekday}`);
      assert.equal(
        avAgain.data.slots.find((s) => s.time === '15:00').bookedSeats,
        20
      );
    });

    await t.test('weekend 22:00 slot is bookable end-to-end', async () => {
      const payload = {
        date: ctx.weekend,
        time: '22:00',
        guests: 2,
        name: 'Weekend Guest',
        phone: '+91 90000 11111',
      };
      const res = await api('/api/bookings', { method: 'POST', body: payload });
      assert.equal(res.status, 201);
      assert.equal(res.data.booking.time, '22:00');
      assert.equal(res.data.booking.date, ctx.weekend);
      ctx.bookings.weekend = res.data.booking;

      const av = await api(`/api/availability?date=${ctx.weekend}`);
      const slot = av.data.slots.find((s) => s.time === '22:00');
      assert.equal(slot.bookedSeats, 2);
      assert.equal(slot.remainingSeats, 18);
      assert.equal(slot.label, '10:00 PM');
    });

    await t.test('simultaneous bookings cannot exceed the 20-seat cap', async () => {
      const body = (name) => ({
        date: ctx.weekday,
        time: '17:00',
        guests: 8,
        name,
        phone: '9876512345',
      });
      const results = await Promise.all([
        api('/api/bookings', { method: 'POST', body: body('Race One') }),
        api('/api/bookings', { method: 'POST', body: body('Race Two') }),
        api('/api/bookings', { method: 'POST', body: body('Race Three') }),
      ]);
      const statuses = results.map((r) => r.status).sort();
      assert.deepEqual(statuses, [201, 201, 409]);
      const rejected = results.find((r) => r.status === 409);
      assert.equal(rejected.data.remainingSeats, 4);

      const av = await api(`/api/availability?date=${ctx.weekday}`);
      assert.equal(
        av.data.slots.find((s) => s.time === '17:00').bookedSeats,
        16
      );
    });

    /* ---------------- owner auth ---------------- */
    await t.test('owner auth: 401 without a session, cookie on login, logout', async () => {
      const unauth = await api('/api/owner/bookings');
      assert.equal(unauth.status, 401);
      assert.ok(unauth.data.error);

      const unauthMutation = await api('/api/owner/menu', {
        method: 'POST',
        body: {
          name: 'Nope',
          category: 'Coffee',
          description: 'x',
          priceInr: 100,
        },
      });
      assert.equal(unauthMutation.status, 401);

      const sessionAnon = await api('/api/owner/session');
      assert.equal(sessionAnon.status, 200);
      assert.equal(sessionAnon.data.authenticated, false);

      const wrong = await login('definitely-wrong');
      assert.equal(wrong.status, 401);
      assert.equal(wrong.data.error, 'Invalid password');

      const defaultPw = await login(DEFAULT_PASSWORD);
      assert.equal(
        defaultPw.status,
        401,
        'OWNER_PASSWORD override must replace the built-in default'
      );

      const ok = await login();
      assert.equal(ok.status, 200);
      assert.deepEqual(ok.data, { authenticated: true });
      const rawCookie = firstCookie(ok);
      assert.ok(rawCookie, 'login must set a cookie');
      const pair = cookiePair(rawCookie);
      assert.match(pair, /^mb_owner_session=[^;]+$/);
      assert.match(rawCookie, /HttpOnly/i);
      assert.match(rawCookie, /SameSite=Lax/i);

      const session = await api('/api/owner/session', { cookie: pair });
      assert.equal(session.status, 200);
      assert.equal(session.data.authenticated, true);

      const logout = await api('/api/owner/logout', {
        method: 'POST',
        body: {},
        cookie: pair,
      });
      assert.equal(logout.status, 200);
      assert.deepEqual(logout.data, { authenticated: false });

      const after = await api('/api/owner/session', { cookie: pair });
      assert.equal(after.data.authenticated, false);

      // Re-login for the remaining owner tests.
      const again = await login();
      assert.equal(again.status, 200);
      ctx.cookie = cookiePair(firstCookie(again));
    });

    /* ---------------- owner bookings ---------------- */
    await t.test('owner can list/filter bookings with a consistent summary', async () => {
      const all = await api('/api/owner/bookings', { cookie: ctx.cookie });
      assert.equal(all.status, 200);
      assert.ok(Array.isArray(all.data.bookings));
      assert.ok(all.data.bookings.length >= 5);
      assert.ok(all.data.bookings.some((b) => b.id === ctx.bookings.primary.id));

      const s = all.data.summary;
      for (const key of ['pending', 'confirmed', 'cancelled', 'totalActiveGuests']) {
        assert.ok(Number.isInteger(s[key]), `summary.${key} must be an integer`);
      }
      const count = (status) =>
        all.data.bookings.filter((b) => b.status === status).length;
      assert.equal(s.pending, count('Pending'));
      assert.equal(s.confirmed, count('Confirmed'));
      assert.equal(s.cancelled, count('Cancelled'));
      const seats = all.data.bookings
        .filter((b) => b.status === 'Pending' || b.status === 'Confirmed')
        .reduce((sum, b) => sum + b.guests, 0);
      assert.equal(s.totalActiveGuests, seats);

      const pending = await api('/api/owner/bookings?status=Pending', {
        cookie: ctx.cookie,
      });
      assert.equal(pending.status, 200);
      assert.ok(pending.data.bookings.every((b) => b.status === 'Pending'));

      const byDate = await api(`/api/owner/bookings?date=${ctx.weekday}`, {
        cookie: ctx.cookie,
      });
      assert.equal(byDate.status, 200);
      assert.ok(byDate.data.bookings.length > 0);
      assert.ok(byDate.data.bookings.every((b) => b.date === ctx.weekday));

      const badStatus = await api('/api/owner/bookings?status=Nope', {
        cookie: ctx.cookie,
      });
      assert.equal(badStatus.status, 400);

      const badDate = await api('/api/owner/bookings?date=2024-02-30', {
        cookie: ctx.cookie,
      });
      assert.equal(badDate.status, 400);
    });

    await t.test('owner can confirm/cancel; invalid transitions are rejected', async () => {
      const id = ctx.bookings.primary.id;

      const confirm = await api(`/api/owner/bookings/${id}`, {
        method: 'PATCH',
        body: { status: 'Confirmed' },
        cookie: ctx.cookie,
      });
      assert.equal(confirm.status, 200);
      assert.equal(confirm.data.booking.status, 'Confirmed');

      const toPending = await api(`/api/owner/bookings/${id}`, {
        method: 'PATCH',
        body: { status: 'Pending' },
        cookie: ctx.cookie,
      });
      assert.equal(toPending.status, 400);

      const bogus = await api(`/api/owner/bookings/${id}`, {
        method: 'PATCH',
        body: { status: 'Whatever' },
        cookie: ctx.cookie,
      });
      assert.equal(bogus.status, 400);

      const missing = await api('/api/owner/bookings/999999', {
        method: 'PATCH',
        body: { status: 'Confirmed' },
        cookie: ctx.cookie,
      });
      assert.equal(missing.status, 404);
    });

    await t.test(
      're-confirming a cancelled booking enforces the 20-seat cap (DEF-01 fixed)',
      async () => {
        const slot = (guests, name) => ({
          date: ctx.weekday,
          time: '20:00',
          guests,
          name,
          phone: '9876599999',
        });

        const a = await api('/api/bookings', {
          method: 'POST',
          body: slot(8, 'Resurrect A'),
        });
        assert.equal(a.status, 201);
        const b = await api('/api/bookings', {
          method: 'POST',
          body: slot(8, 'Resurrect B'),
        });
        assert.equal(b.status, 201);
        const c = await api('/api/bookings', {
          method: 'POST',
          body: slot(4, 'Resurrect C'),
        });
        assert.equal(c.status, 201);

        // Free 8 seats, sell them again, then resurrect the cancelled booking.
        const cancel = await api(
          `/api/owner/bookings/${a.data.booking.id}`,
          { method: 'PATCH', body: { status: 'Cancelled' }, cookie: ctx.cookie }
        );
        assert.equal(cancel.status, 200);
        const refill = await api('/api/bookings', {
          method: 'POST',
          body: slot(8, 'Resurrect D'),
        });
        assert.equal(refill.status, 201);

        const reconfirm = await api(
          `/api/owner/bookings/${a.data.booking.id}`,
          { method: 'PATCH', body: { status: 'Confirmed' }, cookie: ctx.cookie }
        );
        const av = await api(`/api/availability?date=${ctx.weekday}`);
        const booked = av.data.slots.find((s) => s.time === '20:00').bookedSeats;

        assert.ok(
          reconfirm.status === 409 || booked <= 20,
          `capacity violated: re-confirm returned ${reconfirm.status} and the slot now holds ${booked} seats (max 20)`
        );
      }
    );

    /* ---------------- owner menu CRUD ---------------- */
    await t.test('owner menu CRUD: create, patch, delete', async () => {
      const unique = 'E2E Test Latte';
      const created = await api('/api/owner/menu', {
        method: 'POST',
        body: {
          name: unique,
          category: 'Coffee',
          description: 'Created by the independent E2E suite.',
          priceInr: 275,
          dietary: 'Vegan',
          isAvailable: true,
          isFeatured: true,
        },
        cookie: ctx.cookie,
      });
      assert.equal(created.status, 201);
      const item = created.data.item;
      assert.ok(Number.isInteger(item.id));
      assert.equal(item.name, unique);
      assert.equal(item.priceInr, 275);
      assert.equal(item.dietary, 'Vegan');
      assert.equal(item.isAvailable, true);
      assert.equal(item.isFeatured, true);

      const found = await api(`/api/menu?q=${encodeURIComponent(unique)}`);
      assert.ok(found.data.items.some((i) => i.id === item.id));

      const patched = await api(`/api/owner/menu/${item.id}`, {
        method: 'PATCH',
        body: { priceInr: 999, isAvailable: false },
        cookie: ctx.cookie,
      });
      assert.equal(patched.status, 200);
      assert.equal(patched.data.item.priceInr, 999);
      assert.equal(patched.data.item.isAvailable, false);
      assert.equal(patched.data.item.name, unique, 'partial patch keeps name');

      const badPatch = await api(`/api/owner/menu/${item.id}`, {
        method: 'PATCH',
        body: { priceInr: -5 },
        cookie: ctx.cookie,
      });
      assert.equal(badPatch.status, 400);

      const badCategory = await api('/api/owner/menu', {
        method: 'POST',
        body: {
          name: 'Bad Category',
          category: 'Desserts',
          description: 'nope',
          priceInr: 100,
        },
        cookie: ctx.cookie,
      });
      assert.equal(badCategory.status, 400);

      const badDietary = await api('/api/owner/menu', {
        method: 'POST',
        body: {
          name: 'Bad Dietary',
          category: 'Coffee',
          description: 'nope',
          priceInr: 100,
          dietary: 'Keto',
        },
        cookie: ctx.cookie,
      });
      assert.equal(badDietary.status, 400);

      const noName = await api('/api/owner/menu', {
        method: 'POST',
        body: {
          name: '',
          category: 'Coffee',
          description: 'nope',
          priceInr: 100,
        },
        cookie: ctx.cookie,
      });
      assert.equal(noName.status, 400);

      const deleted = await api(`/api/owner/menu/${item.id}`, {
        method: 'DELETE',
        cookie: ctx.cookie,
      });
      assert.equal(deleted.status, 200);
      assert.deepEqual(deleted.data, { deleted: true, id: item.id });

      const gone = await api(`/api/menu?q=${encodeURIComponent(unique)}`);
      assert.equal(gone.data.items.length, 0);

      const again = await api(`/api/owner/menu/${item.id}`, {
        method: 'DELETE',
        cookie: ctx.cookie,
      });
      assert.equal(again.status, 404);
    });

    /* ---------------- security: no password leaks ---------------- */
    await t.test('no password or credential leaks in public/ or public APIs', async () => {
      const files = fs
        .readdirSync(PUBLIC_DIR, { withFileTypes: true })
        .filter((e) => e.isFile())
        .map((e) => e.name);
      assert.ok(files.length > 0);
      for (const name of files) {
        const text = fs.readFileSync(path.join(PUBLIC_DIR, name), 'utf8');
        assert.ok(
          !text.includes(OWNER_PASSWORD),
          `${name} contains the owner password`
        );
        assert.ok(
          !text.includes(DEFAULT_PASSWORD),
          `${name} contains the default owner password`
        );
        assert.ok(
          !/OWNER_PASSWORD/i.test(text),
          `${name} references OWNER_PASSWORD`
        );
        assert.ok(
          !/process\.env/i.test(text),
          `${name} references process.env`
        );
        assert.ok(
          !/(?:passwd|password|secret)\s*[:=]\s*['"][^'"]{3,}['"]/i.test(text),
          `${name} contains a hard-coded credential literal`
        );
      }

      const responses = await Promise.all([
        api('/api/health'),
        api('/api/info'),
        api('/api/menu'),
      ]);
      for (const res of responses) {
        assert.ok(!res.text.includes(OWNER_PASSWORD));
        assert.ok(!res.text.includes(DEFAULT_PASSWORD));
        assert.ok(!/OWNER_PASSWORD/i.test(res.text));
      }
    });

    await t.test('path traversal cannot escape public/', async () => {
      const vectors = [
        '/../server.js',
        '/..%2fserver.js',
        '/%2e%2e/server.js',
        '/%2e%2e%2fserver.js',
        '/..%5cserver.js',
        '/%2e%2e%5cdb.js',
        '/..%2f..%2fdb.js',
        '/%c0%ae%c0%ae/server.js',
        '/../CONTRACT.md',
        '/../data/monsoon_bean.db',
      ];
      const forbiddenMarkers = [
        'DatabaseSync',
        'require(',
        'OWNER_PASSWORD',
        'Monsoon Bean Cafe - HTTP server',
        'Shared Technical Contract',
        'SQLite format 3',
      ];
      for (const vector of vectors) {
        const res = await rawGet(vector);
        assert.notEqual(res.status, 200, `traversal vector served: ${vector}`);
        assert.ok(
          [403, 404].includes(res.status),
          `${vector} -> unexpected status ${res.status}`
        );
        for (const marker of forbiddenMarkers) {
          assert.ok(
            !res.body.includes(marker),
            `${vector} leaked ${marker}`
          );
        }
      }

      // Encoded null byte and malformed encoding are refused too.
      const nullByte = await rawGet('/index.html%00.css');
      assert.ok([400, 403, 404].includes(nullByte.status));
      const badEncoding = await rawGet('/%E0%A4%A');
      assert.ok([400, 403, 404].includes(badEncoding.status));
    });

    await t.test('unknown API routes return JSON 404', async () => {
      const res = await api('/api/nope');
      assert.equal(res.status, 404);
      assert.ok(res.data && res.data.error);
    });

    /* ---------------- persistence across restart ---------------- */
    await t.test('data and owner sessions persist across a server restart', async () => {
      // Create a distinctive menu item and booking, then restart the server.
      const menu = await api('/api/owner/menu', {
        method: 'POST',
        body: {
          name: 'Persistence Proof Latte',
          category: 'Cold Brews',
          description: 'Should survive a process restart.',
          priceInr: 333,
          dietary: 'Vegan',
          isAvailable: true,
          isFeatured: false,
        },
        cookie: ctx.cookie,
      });
      assert.equal(menu.status, 201);
      ctx.persistenceMenuId = menu.data.item.id;

      const booking = await api('/api/bookings', {
        method: 'POST',
        body: {
          date: ctx.weekday,
          time: '19:00',
          guests: 3,
          name: 'Persist Me',
          phone: '9876500000',
        },
      });
      assert.equal(booking.status, 201);
      ctx.persistenceBookingCode = booking.data.booking.code || booking.data.booking.bookingCode;

      const before = await api('/api/menu');
      ctx.menuCountAtRestart = before.data.items.length;
      assert.ok(ctx.menuCountAtRestart >= 16);

      await restartServer();

      const health = await api('/api/health');
      assert.equal(health.status, 200);
      assert.equal(health.data.port, state.port);

      const after = await api('/api/menu');
      assert.equal(after.status, 200);
      assert.equal(
        after.data.items.length,
        ctx.menuCountAtRestart,
        'seeding must not run twice after restart'
      );
      assert.ok(
        after.data.items.some((i) => i.id === ctx.persistenceMenuId),
        'created menu item survived restart'
      );

      const stillAuthed = await api('/api/owner/session', { cookie: ctx.cookie });
      assert.equal(stillAuthed.data.authenticated, true);

      const bookings = await api('/api/owner/bookings', { cookie: ctx.cookie });
      assert.equal(bookings.status, 200);
      assert.ok(
        bookings.data.bookings.some(
          (b) => b.bookingCode === ctx.persistenceBookingCode
        ),
        'booking survived restart'
      );
      const confirmed = bookings.data.bookings.find(
        (b) => b.id === ctx.bookings.primary.id
      );
      assert.equal(confirmed.status, 'Confirmed', 'status change survived restart');
    });
  } finally {
    await stopServer();
    if (state.tmpDir) {
      try {
        fs.rmSync(state.tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      } catch (_) {
        /* Windows may hold the WAL briefly; a temp dir is safe to leave */
      }
    }
  }
});
