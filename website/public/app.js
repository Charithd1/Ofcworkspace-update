/* ===== Monsoon Bean storefront app ===== */
(function () {
  'use strict';

  // ---------- shared helpers (admin.js reuses these via window.MB) ----------
  const MB = window.MB = window.MB || {};

  MB.api = async function api(path, opts) {
    opts = opts || {};
    const init = { method: opts.method || 'GET', headers: {} };
    if (opts.body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.body);
    }
    const res = await fetch(path, init);
    let data = null;
    try { data = await res.json(); } catch (_) { /* non-JSON body */ }
    if (!res.ok) {
      const err = new Error((data && data.error) || ('Request failed (' + res.status + ')'));
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  };

  MB.fmtTime = function fmtTime(t) {
    if (!t) return '';
    const s = String(t);
    if (/am|pm/i.test(s)) return s;
    const m = /^(\d{1,2}):(\d{2})/.exec(s);
    if (!m) return s;
    let h = parseInt(m[1], 10);
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + m[2] + ' ' + suffix;
  };

  MB.esc = function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  MB.truthy = function truthy(v) { return v === true || v === 1 || v === '1'; };
  MB.price = function price(item) { return '₹' + Number(item.priceInr != null ? item.priceInr : item.price || 0); };

  MB.todayStr = function todayStr() {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };

  const CATEGORY_FALLBACK = ['Coffee', 'Tea & Chai', 'Bakery', 'Savory', 'Cold Brews'];
  const HOURS_FALLBACK = [
    { day: 'Monday – Friday', time: '08:00 AM – 10:00 PM' },
    { day: 'Saturday – Sunday', time: '08:30 AM – 11:00 PM' }
  ];

  let info = null;
  let menuCache = null;
  let selectedSlot = null;
  let availability = null;

  // ---------- router ----------
  const VIEWS = ['home', 'menu', 'hours', 'book', 'owner'];

  function currentView() {
    const v = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return VIEWS.indexOf(v) >= 0 ? v : 'home';
  }

  function show(view) {
    VIEWS.forEach(v => {
      const el = document.getElementById('view-' + v);
      if (el) el.classList.toggle('active', v === view);
    });
    document.querySelectorAll('[data-nav]').forEach(a => {
      a.classList.toggle('active', a.getAttribute('data-nav') === view);
    });
    document.getElementById('site-nav').classList.remove('open');
    document.getElementById('nav-toggle').setAttribute('aria-expanded', 'false');

    if (view === 'home') loadHome();
    if (view === 'menu') loadMenuView();
    if (view === 'hours') loadHoursView();
    if (view === 'book') initBooking();
    if (view === 'owner' && window.MBAdmin) window.MBAdmin.onShow();
    window.scrollTo(0, 0);
  }

  // ---------- info ----------
  async function loadInfo() {
    if (info) return info;
    try {
      info = await MB.api('/api/info');
    } catch (_) {
      info = { name: 'Monsoon Bean', hours: HOURS_FALLBACK };
    }
    return info;
  }

  function renderHoursList(target, detailed) {
    const hours = (info && Array.isArray(info.hours) && info.hours.length) ? info.hours : HOURS_FALLBACK;
    target.innerHTML = hours.map(h => {
      if (typeof h === 'string') return '<li><span>' + MB.esc(h) + '</span></li>';
      const day = h.days || h.day || h.label || h.date || '';
      let time = h.time || h.hours || '';
      if (!time && (h.open || h.close)) time = MB.fmtTime(h.open) + ' – ' + MB.fmtTime(h.close);
      if (detailed) return '<li><strong>' + MB.esc(day) + '</strong><span>' + MB.esc(time) + '</span></li>';
      return '<li><span>' + MB.esc(day) + '</span><span>' + MB.esc(time) + '</span></li>';
    }).join('');
  }

  // ---------- home ----------
  let homeLoaded = false;
  async function loadHome() {
    await loadInfo();
    const tag = info.tagline || 'Speciality coffee, warm chai and fresh bakes.';
    document.getElementById('hero-tagline').textContent = tag;
    document.getElementById('hero-name').textContent = info.name || 'Monsoon Bean';
    document.getElementById('home-address').textContent = info.address || '—';
    document.getElementById('home-phone').textContent = info.phone || '—';
    document.getElementById('footer-address').textContent = info.address || '—';
    document.getElementById('footer-phone').textContent = info.phone || '—';
    document.getElementById('footer-tagline').textContent = tag;
    renderHoursList(document.getElementById('home-hours-list'), false);
    if (homeLoaded) return;

    const grid = document.getElementById('featured-grid');
    try {
      const data = await MB.api('/api/menu');
      const items = (data.items || []).filter(i => MB.truthy(i.isAvailable));
      const featured = items.filter(i => MB.truthy(i.isFeatured)).slice(0, 6);
      const list = featured.length ? featured : items.slice(0, 6);
      grid.innerHTML = list.length
        ? list.map(cardHTML).join('')
        : '<p class="muted">Menu coming soon.</p>';
      homeLoaded = true;
    } catch (e) {
      grid.innerHTML = '<p class="muted">Could not load featured items: ' + MB.esc(e.message) + '</p>';
    }
  }

  function cardHTML(item) {
    return '<article class="card">' +
      '<div class="tags"><span class="tag cat">' + MB.esc(item.category) + '</span>' +
      '<span class="tag">' + MB.esc(item.dietary || 'Veg') + '</span></div>' +
      '<h3>' + MB.esc(item.name) + '</h3>' +
      '<p class="desc">' + MB.esc(item.description) + '</p>' +
      '<span class="price">' + MB.price(item) + '</span>' +
      '</article>';
  }

  // ---------- menu ----------
  let menuLoaded = false;
  let filters = { q: '', category: '', dietary: '' };

  async function loadMenuView() {
    await loadInfo();
    if (!document.getElementById('menu-cats').childElementCount) renderCats();
    if (!menuLoaded) {
      const grid = document.getElementById('menu-grid');
      try {
        const data = await MB.api('/api/menu');
        menuCache = (data.items || []).filter(i => MB.truthy(i.isAvailable));
        menuLoaded = true;
      } catch (e) {
        grid.innerHTML = '<p class="muted">Could not load menu: ' + MB.esc(e.message) + '</p>';
        return;
      }
    }
    renderMenu();
  }

  function renderCats() {
    const cats = (info && Array.isArray(info.categories) && info.categories.length)
      ? info.categories : CATEGORY_FALLBACK;
    const row = document.getElementById('menu-cats');
    row.innerHTML = ['<button type="button" class="chip active" data-cat="">All</button>']
      .concat(cats.map(c => '<button type="button" class="chip" data-cat="' + MB.esc(c) + '">' + MB.esc(c) + '</button>'))
      .join('');
    row.addEventListener('click', e => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      filters.category = btn.getAttribute('data-cat') || '';
      row.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === btn));
      renderMenu();
    });
  }

  function renderMenu() {
    if (!menuCache) return;
    const q = filters.q.trim().toLowerCase();
    const list = menuCache.filter(i => {
      if (filters.category && i.category !== filters.category) return false;
      if (filters.dietary && (i.dietary || 'Veg') !== filters.dietary) return false;
      if (q) {
        const hay = (i.name + ' ' + i.description + ' ' + i.category).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    document.getElementById('menu-count').textContent =
      list.length + ' item' + (list.length === 1 ? '' : 's');
    document.getElementById('menu-grid').innerHTML = list.length
      ? list.map(cardHTML).join('')
      : '<p class="muted">No items match your filters.</p>';
  }

  // ---------- hours ----------
  async function loadHoursView() {
    await loadInfo();
    renderHoursList(document.getElementById('hours-list'), true);
  }

  // ---------- booking ----------
  function fillGuests() {
    const sel = document.getElementById('bk-guests');
    if (sel.options.length) return;
    for (let n = 1; n <= 8; n++) {
      const o = document.createElement('option');
      o.value = String(n);
      o.textContent = n + (n === 1 ? ' guest' : ' guests');
      sel.appendChild(o);
    }
  }

  async function initBooking() {
    fillGuests();
    const date = document.getElementById('bk-date');
    date.min = MB.todayStr();
    if (!date.value) date.value = date.min;
    if (!availability || availability.date !== date.value) await loadAvailability();
  }

  async function loadAvailability() {
    const date = document.getElementById('bk-date');
    const chips = document.getElementById('slot-chips');
    const note = document.getElementById('bk-slots-note');
    if (!date.value) return;
    chips.innerHTML = '<p class="muted">Loading slots…</p>';
    selectedSlot = null;
    try {
      availability = await MB.api('/api/availability?date=' + encodeURIComponent(date.value));
      const slots = availability.slots || [];
      note.textContent = '· ' + (availability.isWeekend ? 'weekend' : 'weekday') +
        ' · ' + availability.maxSlotSeats + ' seats/slot';
      if (!slots.length) {
        chips.innerHTML = '<p class="muted">No bookable slots for this date.</p>';
        return;
      }
      chips.innerHTML = slots.map(s => {
        const full = MB.truthy(s.isFull) || Number(s.remainingSeats) <= 0;
        const left = Number(s.remainingSeats);
        const sub = full ? 'Full' : left + ' seat' + (left === 1 ? '' : 's') + ' left';
        return '<button type="button" class="slot-chip" data-time="' + MB.esc(s.time) + '"' +
          (full ? ' disabled' : '') + '><strong>' + MB.esc(MB.fmtTime(s.label || s.time)) +
          '</strong><span>' + MB.esc(sub) + '</span></button>';
      }).join('');
    } catch (e) {
      note.textContent = '';
      chips.innerHTML = '<p class="muted">' + MB.esc(e.message) + '</p>';
    }
  }

  function showError(id, msg) {
    const el = document.getElementById(id);
    if (!msg) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = msg;
  }

  async function submitBooking(e) {
    e.preventDefault();
    showError('bk-error', '');
    const date = document.getElementById('bk-date').value;
    const guests = Number(document.getElementById('bk-guests').value);
    const name = document.getElementById('bk-name').value.trim();
    const phone = document.getElementById('bk-phone').value.trim();
    const digits = phone.replace(/\D/g, '');

    if (!date) return showError('bk-error', 'Please choose a date.');
    if (date < MB.todayStr()) return showError('bk-error', 'That date is in the past. Pick today or later.');
    if (!selectedSlot) return showError('bk-error', 'Please pick an available time slot.');
    if (!(guests >= 1 && guests <= 8)) return showError('bk-error', 'Party size must be 1–8 guests.');
    if (name.length < 2) return showError('bk-error', 'Please enter your name (at least 2 characters).');
    if (digits.length < 7 || digits.length > 15) return showError('bk-error', 'Phone number must have 7–15 digits.');

    const btn = document.getElementById('bk-submit');
    btn.disabled = true;
    btn.textContent = 'Booking…';
    try {
      const data = await MB.api('/api/bookings', {
        method: 'POST',
        body: { date: date, time: selectedSlot, guests: guests, name: name, phone: phone }
      });
      const b = data.booking || {};
      document.getElementById('booking-result-body').innerHTML =
        '<div class="result-success">' +
        '<p class="muted" style="margin-top:0">Booking received — status <strong>' + MB.esc(b.status || 'Pending') + '</strong>.</p>' +
        '<p class="code">' + MB.esc(b.bookingCode || '') + '</p>' +
        '<dl><dt>Date</dt><dd>' + MB.esc(b.date || date) + '</dd>' +
        '<dt>Time</dt><dd>' + MB.esc(MB.fmtTime(b.time || selectedSlot)) + '</dd>' +
        '<dt>Guests</dt><dd>' + MB.esc(b.guests != null ? b.guests : guests) + '</dd>' +
        '<dt>Name</dt><dd>' + MB.esc(b.name || name) + '</dd></dl>' +
        '<p class="muted">Keep this code — quote it when you arrive.</p></div>';
      document.getElementById('booking-form').reset();
      selectedSlot = null;
      document.getElementById('bk-date').value = date;
      await loadAvailability();
    } catch (err) {
      if (err.status === 409) {
        const remaining = err.data && err.data.remainingSeats;
        showError('bk-error', (err.message || 'That slot is full.') +
          (remaining != null ? ' (' + remaining + ' seat(s) remain — try fewer guests or another slot.)' : ''));
        await loadAvailability();
      } else {
        showError('bk-error', err.message || 'Booking failed. Please try again.');
      }
    } finally {
      btn.disabled = false;
      btn.textContent = 'Confirm booking';
    }
  }

  // ---------- wiring ----------
  function init() {
    document.getElementById('nav-toggle').addEventListener('click', function () {
      const nav = document.getElementById('site-nav');
      const open = nav.classList.toggle('open');
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.getElementById('menu-search').addEventListener('input', e => {
      filters.q = e.target.value; renderMenu();
    });
    document.getElementById('menu-diet').addEventListener('change', e => {
      filters.dietary = e.target.value; renderMenu();
    });
    document.getElementById('bk-date').addEventListener('change', loadAvailability);
    document.getElementById('slot-chips').addEventListener('click', e => {
      const chip = e.target.closest('.slot-chip');
      if (!chip || chip.disabled) return;
      selectedSlot = chip.getAttribute('data-time');
      document.querySelectorAll('.slot-chip').forEach(c => c.classList.toggle('selected', c === chip));
      showError('bk-error', '');
    });
    document.getElementById('booking-form').addEventListener('submit', submitBooking);
    window.addEventListener('hashchange', () => show(currentView()));
    show(currentView());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
