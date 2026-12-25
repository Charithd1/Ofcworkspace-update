/* ===== Monsoon Bean owner portal ===== */
(function () {
  'use strict';

  const MB = window.MB;
  let authed = false;
  let started = false;
  let menuItems = [];

  const $ = id => document.getElementById(id);

  function show(el, msg) {
    if (!el) return;
    if (!msg) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = msg;
  }

  function handleAuthLoss(err) {
    if (err && err.status === 401) {
      authed = false;
      render();
      show($('owner-login-error'), 'Session expired — please sign in again.');
      return true;
    }
    return false;
  }

  // ---------- session / routing ----------
  async function onShow() {
    if (!started) {
      started = true;
      wire();
    }
    try {
      const s = await MB.api('/api/owner/session');
      authed = !!(s && s.authenticated);
    } catch (_) {
      authed = false;
    }
    render();
    if (authed) await refreshAll();
  }

  function render() {
    $('owner-login').hidden = authed;
    $('owner-panel').hidden = !authed;
    if (!authed) $('owner-password').value = '';
  }

  // ---------- auth ----------
  async function login(e) {
    e.preventDefault();
    const pw = $('owner-password').value;
    show($('owner-login-error'), '');
    if (!pw) return show($('owner-login-error'), 'Enter your password.');
    try {
      await MB.api('/api/owner/login', { method: 'POST', body: { password: pw } });
      authed = true;
      $('owner-password').value = '';
      render();
      await refreshAll();
    } catch (err) {
      $('owner-password').value = '';
      show($('owner-login-error'), err.message || 'Sign-in failed.');
    }
  }

  async function logout() {
    try { await MB.api('/api/owner/logout', { method: 'POST', body: {} }); } catch (_) { /* already out */ }
    authed = false;
    render();
  }

  // ---------- bookings ----------
  async function loadBookings() {
    const status = $('bk-filter-status').value;
    const date = $('bk-filter-date').value;
    const qs = [];
    if (status) qs.push('status=' + encodeURIComponent(status));
    if (date) qs.push('date=' + encodeURIComponent(date));
    const body = $('bookings-body');
    body.innerHTML = '<tr><td colspan="8" class="muted">Loading…</td></tr>';
    try {
      const data = await MB.api('/api/owner/bookings' + (qs.length ? '?' + qs.join('&') : ''));
      renderSummary(data.summary || {});
      const rows = data.bookings || [];
      if (!rows.length) {
        body.innerHTML = '<tr><td colspan="8" class="empty">No bookings match these filters.</td></tr>';
        return;
      }
      body.innerHTML = rows.map(b => {
        const statusCls = MB.esc(b.status || 'Pending');
        const canConfirm = statusCls === 'Pending';
        const canCancel = statusCls === 'Pending' || statusCls === 'Confirmed';
        return '<tr>' +
          '<td><strong>' + MB.esc(b.bookingCode) + '</strong></td>' +
          '<td>' + MB.esc(b.date || b.bookingDate) + '</td>' +
          '<td>' + MB.esc(MB.fmtTime(b.time || b.bookingTime)) + '</td>' +
          '<td>' + MB.esc(b.guests) + '</td>' +
          '<td>' + MB.esc(b.name || b.customerName) + '</td>' +
          '<td>' + MB.esc(b.phone || b.customerPhone) + '</td>' +
          '<td><span class="status ' + statusCls + '">' + statusCls + '</span></td>' +
          '<td><div class="row-actions">' +
          (canConfirm ? '<button type="button" class="btn" data-act="Confirmed" data-id="' + MB.esc(b.id) + '">Confirm</button>' : '') +
          (canCancel ? '<button type="button" class="btn btn-danger" data-act="Cancelled" data-id="' + MB.esc(b.id) + '">Cancel</button>' : '') +
          (!canConfirm && !canCancel ? '<span class="muted">—</span>' : '') +
          '</div></td></tr>';
      }).join('');
    } catch (err) {
      if (handleAuthLoss(err)) return;
      body.innerHTML = '<tr><td colspan="8" class="empty">' + MB.esc(err.message) + '</td></tr>';
    }
  }

  function renderSummary(s) {
    const cards = [
      { n: s.pending, l: 'Pending' },
      { n: s.confirmed, l: 'Confirmed' },
      { n: s.cancelled, l: 'Cancelled' },
      { n: s.totalActiveGuests, l: 'Active guests' }
    ];
    $('owner-summary').innerHTML = cards.map(c =>
      '<div class="summary-card"><div class="num">' +
      (c.n != null ? MB.esc(c.n) : '–') +
      '</div><div class="lbl">' + c.l + '</div></div>'
    ).join('');
  }

  async function setBookingStatus(id, status) {
    if (status === 'Cancelled' &&
      !window.confirm('Cancel this booking? Seats will be released.')) return;
    try {
      await MB.api('/api/owner/bookings/' + encodeURIComponent(id), {
        method: 'PATCH', body: { status: status }
      });
      await loadBookings();
    } catch (err) {
      if (handleAuthLoss(err)) return;
      window.alert(err.message || 'Update failed.');
    }
  }

  // ---------- menu editor ----------
  async function loadMenu() {
    const body = $('menu-body');
    try {
      const data = await MB.api('/api/menu');
      menuItems = data.items || [];
      if (!menuItems.length) {
        body.innerHTML = '<tr><td colspan="7" class="empty">No items yet — add one.</td></tr>';
        return;
      }
      body.innerHTML = menuItems.map(i =>
        '<tr>' +
        '<td><strong>' + MB.esc(i.name) + '</strong><br><span class="muted">' + MB.esc(i.description) + '</span></td>' +
        '<td>' + MB.esc(i.category) + '</td>' +
        '<td>' + MB.price(i) + '</td>' +
        '<td>' + MB.esc(i.dietary || 'Veg') + '</td>' +
        '<td>' + (MB.truthy(i.isAvailable) ? '<span class="badge-yes">Yes</span>' : '<span class="badge-no">No</span>') + '</td>' +
        '<td>' + (MB.truthy(i.isFeatured) ? '<span class="badge-yes">Yes</span>' : '<span class="badge-no">No</span>') + '</td>' +
        '<td><div class="row-actions">' +
        '<button type="button" class="btn" data-edit="' + MB.esc(i.id) + '">Edit</button>' +
        '<button type="button" class="btn btn-danger" data-del="' + MB.esc(i.id) + '">Delete</button>' +
        '</div></td></tr>'
      ).join('');
    } catch (err) {
      if (handleAuthLoss(err)) return;
      body.innerHTML = '<tr><td colspan="7" class="empty">' + MB.esc(err.message) + '</td></tr>';
    }
  }

  function openMenuForm(item) {
    $('menu-form').hidden = false;
    show($('mf-error'), '');
    $('mf-id').value = item ? item.id : '';
    $('mf-name').value = item ? item.name : '';
    $('mf-category').value = item ? item.category : 'Coffee';
    $('mf-description').value = item ? item.description : '';
    $('mf-price').value = item ? Number(item.priceInr) : '';
    $('mf-dietary').value = item ? (item.dietary || 'Veg') : 'Veg';
    $('mf-available').checked = item ? MB.truthy(item.isAvailable) : true;
    $('mf-featured').checked = item ? MB.truthy(item.isFeatured) : false;
    $('mf-save').textContent = item ? 'Save changes' : 'Add item';
    $('mf-name').focus();
  }

  function closeMenuForm() {
    $('menu-form').hidden = true;
    $('menu-form').reset();
    show($('mf-error'), '');
  }

  async function saveMenuItem(e) {
    e.preventDefault();
    show($('mf-error'), '');
    const id = $('mf-id').value;
    const payload = {
      name: $('mf-name').value.trim(),
      category: $('mf-category').value,
      description: $('mf-description').value.trim(),
      priceInr: Number($('mf-price').value),
      dietary: $('mf-dietary').value,
      isAvailable: $('mf-available').checked ? 1 : 0,
      isFeatured: $('mf-featured').checked ? 1 : 0
    };
    if (payload.name.length < 2) return show($('mf-error'), 'Name must be at least 2 characters.');
    if (!payload.description) return show($('mf-error'), 'Description is required.');
    if (!(payload.priceInr > 0)) return show($('mf-error'), 'Price must be a positive number (₹).');
    try {
      if (id) {
        await MB.api('/api/owner/menu/' + encodeURIComponent(id), { method: 'PATCH', body: payload });
      } else {
        await MB.api('/api/owner/menu', { method: 'POST', body: payload });
      }
      closeMenuForm();
      await loadMenu();
    } catch (err) {
      if (handleAuthLoss(err)) return;
      show($('mf-error'), err.message || 'Save failed.');
    }
  }

  async function deleteMenuItem(id) {
    if (!window.confirm('Delete this menu item permanently?')) return;
    try {
      await MB.api('/api/owner/menu/' + encodeURIComponent(id), { method: 'DELETE' });
      await loadMenu();
    } catch (err) {
      if (handleAuthLoss(err)) return;
      window.alert(err.message || 'Delete failed.');
    }
  }

  // ---------- wiring ----------
  async function refreshAll() {
    await Promise.all([loadBookings(), loadMenu()]);
  }

  function wire() {
    $('owner-login-form').addEventListener('submit', login);
    $('owner-logout').addEventListener('click', logout);
    $('bk-refresh').addEventListener('click', loadBookings);
    $('bk-filter-status').addEventListener('change', loadBookings);
    $('bk-filter-date').addEventListener('change', loadBookings);

    $('bookings-body').addEventListener('click', e => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      setBookingStatus(btn.getAttribute('data-id'), btn.getAttribute('data-act'));
    });

    $('menu-add-btn').addEventListener('click', () => openMenuForm(null));
    $('mf-cancel').addEventListener('click', closeMenuForm);
    $('menu-form').addEventListener('submit', saveMenuItem);
    $('menu-body').addEventListener('click', e => {
      const edit = e.target.closest('button[data-edit]');
      if (edit) {
        const item = menuItems.find(i => String(i.id) === String(edit.getAttribute('data-edit')));
        if (item) openMenuForm(item);
        return;
      }
      const del = e.target.closest('button[data-del]');
      if (del) deleteMenuItem(del.getAttribute('data-del'));
    });
  }

  window.MBAdmin = { onShow: onShow };
})();
