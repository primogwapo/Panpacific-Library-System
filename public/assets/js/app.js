const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
IC.eyeopen = '<path d="M2 12Q12 2 22 12Q12 22 2 12Z"/><circle cx="12" cy="12" r="3"/>';
IC.eyeshut = '<path d="M2 9c5 8 15 8 20 0M4.8 12.2 3 15M8.5 14.4 7.6 17.8M12 15v4M15.5 14.4l.9 3.4M19.2 12.2 21 15"/>';
IC.bell = '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>';
IC.calendar = '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>';
IC.chevL = '<path d="m15 18-6-6 6-6"/>'; IC.chevR = '<path d="m9 18 6-6-6-6"/>';
IC.clock = '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>';
IC.alert = '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>';
IC.sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-2.93 1.41-1.41m11.32-11.32 1.41-1.41M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41"/>';
IC.moon = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';
IC.monitor = '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>';
IC.image = '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>';
IC.camera = '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>';
IC.check = '<path d="M20 6 9 17l-5-5"/>';
IC.mail = '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>';
IC.lock = '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>';
IC.download = '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>';
IC.sliders = '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>';
IC.key = '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>';
const logo = big => `<div class="logo${big ? ' big' : ''}"><img class="lgd lg-c" src="assets/images/logo.png?v=2" alt=""><img class="lgd lg-w" src="assets/images/logo-white.png?v=3" alt=""><span class="wm">Panpacific University</span><span class="sub">LIBRARY</span></div>`;
const api = async (m, u, b) => {
  const o = { method: m, credentials: 'same-origin', headers: {} };
  if (m !== 'GET') { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(b ?? {}); }
  let r; try { r = await fetch('/api/' + u, o); } catch { throw Object.assign(new Error('No connection. Check your internet and try again.'), { code: 0 }); }
  const text = await r.text(); let j = {}; try { j = JSON.parse(text); } catch { /* not JSON */ }
  if (!r.ok) throw Object.assign(new Error(j.error || `The server could not finish that (error ${r.status}). Please try again.`), { code: r.status });
  return j;
};

const MAX = 3, DAYS = 7, SITE = 'Panpacific University Library';
const themePref = () => { try { return localStorage.getItem('theme') || 'system'; } catch { return 'system'; } };
function applyDark() { const p = themePref(); document.documentElement.classList.toggle('dark', !!me && (p === 'dark' || (p === 'system' && matchMedia('(prefers-color-scheme: dark)').matches))); }
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyDark);
let me = null, cur = null, cache = {}, set = {};
const R = () => (location.hash.slice(2) || '').split('/');
const go = h => location.hash === '#' + h ? render() : (location.hash = h);
const has = (q, ...f) => { q = q.trim().toLowerCase(); return !q || f.some(x => String(x ?? '').toLowerCase().includes(q)); };
const pill = (c, t) => `<span class="pill ${c}">${t}</span>`;
const stPill = r => pill(r.state === 'returned' ? 'dim' : r.state === 'overdue' ? 'bad' : 'ok', r.state);
const thumb = b => b.cover ? `<img class="th" src="${esc(b.cover)}" alt="" loading="lazy">` : `<span class="th ph">${ic('books', 16)}</span>`;
const avail = b => b.available > 0 ? pill('ok', `${b.available}/${b.copies} available`) : pill('bad', 'Borrowed');
const d10 = s => (s || '').slice(0, 10), d16 = s => (s || '').slice(0, 16), pad = n => String(n).padStart(3, '0');

function flash(t, bad) {
  const w = $('.authwrap'), h = $$('dialog[open]').pop() || (w ? $('.p-' + (w.dataset.mode === 'login' ? 'login' : 'reg'), w) : $('#fl'));
  if (!h) return;
  $$('.flash', h).forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'flash' + (bad ? ' badbox' : ''); d.textContent = t;
  const f = h.querySelector(':scope > form'), hr = h.querySelector(':scope > hr');
  hr ? hr.after(d) : f ? f.before(d) : h.prepend(d);
  if (h.id === 'fl') d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  if (!bad) setTimeout(() => d.remove(), 6000);
}

/* ---------- building blocks ---------- */
const th = (t, l) => `<th${l ? ' class="l"' : ''}>${t}</th>`;
const empty = (n, t) => `<tr><td colspan="${n}" class="empty">${t}</td></tr>`;
const tbl = (head, rows) => `<div class="tablecard"><table><thead><tr>${head}</tr></thead><tbody id="tb">${rows}</tbody></table></div>`;
const titlebar = (t, tools = '') => `<div class="titlebar"><h1>${t}</h1><div class="tools">${tools}</div></div>`;
const search = ph => `<div class="search">${ic('search', 16)}<input id="q" placeholder="${ph}" aria-label="Search" autocomplete="off"></div>`;
const band = h => me?.role === 'student' ? `<div class="withband">${h}<aside class="band" aria-hidden="true"><span>PANPACIFIC</span><span>LIBRARY</span></aside></div>` : `<div class="withband solo">${h}</div>`;
const row = (i, b, s) => `<div class="row">${ic(i)}<span><b>${esc(b)}</b><small>${s}</small></span></div>`;
const acts = (id, noDel) => `<button class="ico" data-a="edit" data-id="${id}" aria-label="Edit">${ic('edit', 18)}</button><button class="ico" data-a="view" data-id="${id}" aria-label="View">${ic('eye', 18)}</button>${noDel ? '<span class="dim" style="font-size:11px">you</span>' : `<button class="ico danger" data-a="del" data-id="${id}" aria-label="Delete">${ic('trash', 18)}</button>`}`;
const dl = rows => '<dl class="dl">' + rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v || '—')}</dd>`).join('') + '</dl><div class="single"><button class="btn" data-close>CLOSE</button></div>';
const D = (id, title, i, body) => { const d = $('#' + id); d.innerHTML = `<div class="dh"><span class="tile">${ic(i)}</span><h3>${title}</h3><button type="button" class="x" data-close aria-label="Close">${ic('x', 18)}</button></div><hr>${body}`; d.showModal(); return d; };
const pie = (a, b) => {
  const t = a + b, p = t ? Math.round(a / t * 10000) / 100 : 0;
  return `<div class="pie" style="background:${t ? `conic-gradient(var(--g600) 0 ${p}%,var(--g900) ${p}% 100%)` : 'var(--g100)'}" role="img" aria-label="Borrowed ${a}, returned ${b}"></div><div class="legend">${logo()}<ul><li><i style="background:var(--g600)"></i>Borrowed Books <b>${a}</b></li><li><i style="background:var(--g900)"></i>Returned Books <b>${b}</b></li></ul></div>`;
};

const bookForm = (b = {}) => `<form data-f="book"><input type="hidden" name="id" value="${b.id || ''}"><input type="hidden" name="cover" value="${esc(b.cover)}"><div class="fields">
<div class="cov"><span id="cv">${thumb(b)}</span><div class="btns"><button type="button" class="btn sm" data-a="cv-pick">${ic('plus', 14)} Image</button><button type="button" class="btn sm grey" data-a="cv-edit">${ic('edit', 14)} Edit</button><button type="button" class="btn sm grey" data-a="cv-del" aria-label="Remove image">${ic('trash', 14)}</button></div><input type="file" id="cf" accept="image/*" hidden></div>
<input name="title" placeholder="Title" aria-label="Title" value="${esc(b.title)}" required><input name="author" placeholder="Author" aria-label="Author" value="${esc(b.author)}" required>
<div class="two"><input name="isbn" placeholder="ISBN" aria-label="ISBN" value="${esc(b.isbn)}"><input name="category" placeholder="Category" aria-label="Category" value="${esc(b.category)}"></div>
<button type="button" class="btn sm" data-a="lookup">Auto-fill from ISBN</button><small class="lk" role="status"></small>
<textarea name="description" placeholder="Description" aria-label="Description" rows="3" maxlength="400">${esc(b.description)}</textarea>
<div class="two"><input name="language" placeholder="Language" aria-label="Language" value="${esc(b.language || 'English')}"><label class="lbl">Quantity<input type="number" name="copies" min="1" value="${b.copies || 1}" required></label></div></div>
<div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn">${b.id ? 'UPDATE' : 'ADD'}</button></div></form>`;

const userForm = (x = {}, edit) => `<form data-f="user"><input type="hidden" name="id" value="${x.id || ''}"><div class="fields">
<input name="name" placeholder="Name" aria-label="Name" value="${esc(x.name)}" required><input type="email" name="email" placeholder="Email" aria-label="Email" value="${esc(x.email)}" required>
<div class="two"><input name="student_id" placeholder="Student ID" aria-label="Student ID" value="${esc(x.student_id)}"><input type="password" name="password" placeholder="${edit ? 'New password (optional)' : 'Password'}" aria-label="Password" autocomplete="new-password"${edit ? '' : ' required'}></div>
<select name="role" aria-label="Role"><option value="student">Student</option><option value="admin"${x.role === 'admin' ? ' selected' : ''}>Admin</option></select></div>
<div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn">${edit ? 'UPDATE' : 'ADD'}</button></div></form>`;

/* ---------- views ---------- */
const V = {};
/* ---------- featured books: coverflow carousel ---------- */
const ABOUT = {
  'Introduction to Algorithms': 'A thorough guide to designing and analyzing algorithms, from sorting to graphs.',
  'Computer Networking: A Top-Down Approach': 'Explains networks starting from applications and working down to the physical links.',
  'Automate the Boring Stuff with Python': 'Beginner-friendly Python projects that automate everyday computer tasks.',
  'Clean Code': 'Practical principles for writing readable, maintainable code.',
  'Database System Concepts': 'Covers database design, SQL, transactions and how database systems work.',
  'Computer System Architecture': 'Introduces digital logic, processor organization and memory.',
  'Computer Fundamentals': 'An overview of hardware, software and basic computing concepts.',
  'CompTIA Security+ Get Certified Get Ahead': 'A study guide for the Security+ exam with practice questions.',
  'Designing Data-Intensive Applications': 'How to build reliable, scalable systems that handle lots of data.',
  'Code Complete': 'A practical handbook on software construction and good coding habits.'
};
let cfAt = 0, cfX = null, cfSwiped = false;
const carousel = bs => {
  const f = [...bs].sort((a, b) => !!b.cover - !!a.cover).slice(0, 7); if (!f.length) return '';
  cfAt = Math.floor(f.length / 2);
  return `<section class="cf" aria-roledescription="carousel" aria-label="Featured books"><h3 class="sr">Featured Books</h3><h2 class="cf-title" aria-live="polite">${esc(f[cfAt].title)}</h2><div class="cf-stage">${f.map((b, i) => `<article class="cf-card" tabindex="0" data-a="cf-go" data-i="${i}" ${cfPos(i, f.length)}><div class="cf-img">${b.cover ? `<img src="${esc(b.cover)}" alt="">` : ic('books', 48)}</div><h4>${esc(b.title)}</h4><p>${esc(b.author)}</p><small>${b.available}/${b.copies} available</small><div class="cf-desc"><strong>${esc(b.title)}</strong><p>${esc(b.description || ABOUT[b.title] || 'No description yet.')}</p></div></article>`).join('')}</div><div class="cf-nav"><button type="button" class="btn" data-a="cf-step" data-v="-1" aria-label="Previous book">&lsaquo;</button><button type="button" class="btn" data-a="cf-step" data-v="1" aria-label="Next book">&rsaquo;</button></div><div class="cf-cta"><a class="btn" href="#/login">Reserve</a><button type="button" class="btn ghost" data-a="cf-info">Details</button></div></section>`;
};
function cfPos(i, n) { let d = (i - cfAt + n) % n; if (d > n / 2) d -= n; return `style="--d:${d};--ad:${Math.abs(d)};z-index:${10 - Math.abs(d)}"${Math.abs(d) > 2 ? ' data-far' : ''}${d ? '' : ' data-mid'}`; }
function cfShow(i) {
  const c = $$('.cf-card'), n = c.length; cfAt = (i + n) % n;
  const t = $('.cf-title'); if (t) t.textContent = $('h4', c[cfAt]).textContent;
  c.forEach((e, k) => { let d = (k - cfAt + n) % n; if (d > n / 2) d -= n; e.style.setProperty('--d', d); e.style.setProperty('--ad', Math.abs(d)); e.style.zIndex = 10 - Math.abs(d); e.toggleAttribute('data-far', Math.abs(d) > 2); e.toggleAttribute('data-mid', !d); e.classList.remove('show'); });
}
addEventListener('pointerdown', e => { cfSwiped = false; cfX = e.target.closest?.('.cf-stage') ? e.clientX : null; });
addEventListener('pointerup', e => { if (cfX !== null && Math.abs(e.clientX - cfX) > 40) cfSwiped = true, cfShow(cfAt + (e.clientX < cfX ? 1 : -1)); cfX = null; });
/* ---------- book cards with cart ---------- */
const cart = new Set();
const cartIco = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const guestBtn = b => b.available > 0 ? '<a class="pc-buy pc-guest" href="#/login">Sign in to reserve</a>' : '<span class="pc-buy pc-guest off">Not available</span>';
const bookCard = b => `<article class="pc${cart.has(b.id) ? ' clicked' : ''}">
<div class="pc-top">${b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy">` : ic('books', 48)}</div>
<div class="pc-bottom">
  <div class="pc-left"><div class="pc-det"><h4>${esc(b.title)}</h4><p>${esc(b.author)}</p>${b.description ? `<p class="pc-short">${esc(b.description)}</p>` : ""}<small>${b.available > 0 ? `${b.available}/${b.copies} available` : 'Borrowed'}</small></div>
    ${!me ? guestBtn(b) : `<button type="button" class="pc-buy" data-a="pc-add" data-id="${b.id}" aria-label="Add ${esc(b.title)} to cart"${b.available > 0 ? '' : ' disabled'}>${cartIco('M3 4h2l2.4 11h10.2L20 7H6M9 20h.01M17 20h.01M13 8v5M10.5 10.5h5')}</button>`}</div>
  <div class="pc-right"><div class="pc-done">${cartIco('M5 12l5 5 9-10')}</div><div class="pc-det"><h4>${esc(b.title)}</h4><p>Added to your cart</p></div>
    <button type="button" class="pc-remove" data-a="pc-remove" data-id="${b.id}" aria-label="Remove ${esc(b.title)} from cart">${cartIco('M6 6l12 12M18 6L6 18')}</button></div>
</div>
<div class="pc-inside" data-a="pc-info" tabindex="0" role="button" aria-label="About ${esc(b.title)}"><span class="pc-icon">i</span><div class="pc-contents"><p>${esc(b.description || ABOUT[b.title] || 'No description yet.')}</p><table><tr><th>Category</th><th>Language</th></tr><tr><td>${esc(b.category)}</td><td>${esc(b.language)}</td></tr><tr><th>Book ID</th><th>Copies</th></tr><tr><td>${b.id}</td><td>${b.copies}</td></tr></table></div></div></article>`;
const cartCount = () => { const n = $('#cartn'); if (n) n.textContent = cart.size ? `(${cart.size})` : ''; };
V.browse = async () => {
  const bs = cache.b = (await api('GET', 'books')).sort((a, b) => a.title.localeCompare(b.title)), inn = !!me;
  cur = f => bs.filter(b => has(f, b.id, b.title, b.author, b.isbn, b.category)).map(bookCard).join('') || '<p class="pnone">No books found.</p>';
  return ''
    + (inn ? '' : carousel(bs))
    + titlebar(inn ? 'Library Books' : 'All books', (inn ? `<button class="btn" data-a="acquire">${ic('plus', 14)} Reserve <span id="cartn">${cart.size ? `(${cart.size})` : ''}</span></button>` : '') + search('Search by ID or title'))
    + `<div class="pgrid" id="tb">${cur('')}</div>`;
};

V.catalog = async t => {
  const adm = me.role === 'admin', tabs = { borrowed: 'Borrowed Books', ...adm && { overdue: 'Overdue Borrowers' }, returned: 'Returned Books' };
  t = tabs[t] ? t : 'borrowed';
  const ls = cache.l = await api('GET', 'loans?tab=' + t), ret = t === 'returned';
  const rs = await api('GET', 'reservations');
  const pickup = rs.length ? `<section class="rsv"><h2>${adm ? 'Pickup requests' : 'My reservations'}</h2>${adm ? '<input id="rsvq" placeholder="Search claim code, name or student number" aria-label="Search pickup requests" autocomplete="off">' : ''}<div class="rsv-list">${rs.map(r => `<article class="rsv-card" data-find="${esc(`${r.code} ${r.name} ${r.student_id || ''}`.toLowerCase())}"><div class="rsv-head"><b>${r.code}</b><span class="rsv-st ${r.status}">${r.status === 'ready' ? 'Ready for pickup' : 'Pending'}</span></div>${adm ? `<p><strong>${esc(r.name)}</strong> · ${esc(r.student_id || 'No student number')}</p>` : ''}<p>${r.titles.map(esc).join(', ')}</p><small>${r.status === 'ready' ? `Claim by ${d16(r.expires)}${adm ? '' : '. Bring this code and your school ID.'}` : 'Waiting for the librarian to prepare your books.'.replace('your', adm ? 'the' : 'your')}</small><div class="rsv-btns">${adm ? (r.status === 'ready' ? `<button class="btn sm" data-a="rsv" data-do="release" data-id="${r.id}">Release</button>` : `<button class="btn sm" data-a="rsv" data-do="ready" data-id="${r.id}">Ready for pickup</button>`) : ''}<button class="btn sm rsv-x" data-a="rsv" data-do="cancel" data-id="${r.id}">Cancel</button></div></article>`).join('')}</div></section>` : '';
  cur = f => ls.filter(r => has(f, pad(r.id), r.id, r.title, r.name)).map(r => `<tr><td data-l="ID">${pad(r.id)}</td><td class="l">${thumb(r)}${esc(r.title)}</td>${adm ? `<td data-l="Member">${esc(r.name)}</td>` : ''}<td data-l="Borrowed">${d10(r.borrowed_at)}</td><td data-l="Due Date">${r.due_date}</td>${ret ? `<td data-l="Returned">${d16(r.returned_at)}</td>` : `<td data-l="Status">${stPill(r)}</td><td data-l="Action"><button class="btn sm" data-a="return" data-id="${r.id}">${ic('return', 14)} Return</button></td>`}<td data-l="View"><button class="ico" data-a="view-loan" data-id="${r.id}" aria-label="View details">${ic('eye', 18)}</button></td></tr>`).join('') || empty(7 + adm, ret ? 'No returned books yet.' : 'Nothing here. <a href="#/browse">Browse books</a>.');
  return `<h1 class="sr">Catalog</h1>${pickup}<div class="titlebar"><div class="tabs">${Object.entries(tabs).map(([k, l]) => `<a href="#/catalog/${k}"${k === t ? ' class="on"' : ''}>${l}</a>`).join('')}</div><div class="tools">${search('Search by ID or title')}</div></div><p class="dim" style="margin:0 0 12px;font-size:12px">Limit: ${MAX} books at a time, ${DAYS}-day loan.</p>`
    + band(tbl(`${th('ID')}${th('Book', 1)}${adm ? th('Member') : ''}${th('Borrowed')}${th('Due Date')}${th(ret ? 'Returned' : 'Status')}${ret ? '' : th('Action')}${th('View')}`, cur('')));
};

/* ---------- shared dashboard: cards, chart, gauge, calendar ---------- */
let cal = {}, chartSt = { series: 'borrowed', range: 14 };
const niceStep = v => { const p = Math.pow(10, Math.floor(Math.log10(v || 1))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
function smooth(pts) { // smooth curve through the points
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}
function spark(arr, tone) {
  if (!arr || arr.length < 2) return '';
  const W = 96, H = 32, mx = Math.max(...arr), mn = Math.min(...arr), col = tone === 'bad' ? '#d0452f' : '#23904f';
  const pts = arr.map((v, i) => [2 + i * (W - 4) / (arr.length - 1), mx === mn ? H / 2 : H - 4 - (v - mn) / (mx - mn) * (H - 10)]), l = smooth(pts);
  return `<svg class="spk" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${l}L${W - 2},${H}L2,${H}Z" fill="${col}" opacity=".12"/><path d="${l}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round"/></svg>`;
}
const statCard = c => `<div class="card stc"><div class="stl"><span class="sti">${ic(c.icon, 15)}</span>${esc(c.label)}</div><div class="stv"><b>${esc(c.value)}</b></div><div class="stf"><span class="chip ${c.tone || 'ok'}">${esc(c.sub)}</span>${spark(c.series, c.tone)}</div></div>`;
const fmtD = d => new Date(d + 'T00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
function drawChart() {
  const box = $('#chart'); if (!box || !cache.dash) return;
  const c = cache.dash.chart, n = chartSt.range, lab = c.labels.slice(-n), main = c[chartSt.series].slice(-n), other = c[chartSt.series === 'borrowed' ? 'returned' : 'borrowed'].slice(-n);
  const names = chartSt.series === 'borrowed' ? ['Borrowed', 'Returned'] : ['Returned', 'Borrowed'];
  const W = 640, H = 250, L = 34, R = 14, T = 14, B = 28, mx = Math.max(4, ...main, ...other), step = niceStep(mx / 4), top = Math.ceil(mx / step) * step;
  const x = i => L + (W - L - R) * i / (n - 1), y = v => T + (H - T - B) * (1 - v / top);
  let grid = ''; for (let v = 0; v <= top; v += step) grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--line)"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  const every = Math.ceil(n / 6); let xl = ''; lab.forEach((d, i) => { if ((n - 1 - i) % every === 0) xl += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${fmtD(d)}</text>`; });
  const P = main.map((v, i) => [x(i), y(v)]), Q = other.map((v, i) => [x(i), y(v)]), line = smooth(P);
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="areac" role="img" aria-label="Borrowing activity chart"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23904f" stop-opacity=".28"/><stop offset="1" stop-color="#23904f" stop-opacity="0"/></linearGradient></defs>${grid}${xl}
<path d="${line}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z" fill="url(#cg)"/><path d="${smooth(Q)}" fill="none" stroke="#7aa88b" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/><path d="${line}" fill="none" stroke="#23904f" stroke-width="2.6" stroke-linecap="round"/>
<circle cx="${x(n - 1)}" cy="${y(main[n - 1])}" r="4.5" fill="#fff" stroke="#145a35" stroke-width="2"/><g class="hv" style="display:none"></g></svg><div class="tip" hidden></div>
<div class="clg"><span><i class="ldot loan"></i>${names[0]}</span><span><i class="ldash"></i>${names[1]}</span></div>`;
  const svg = $('svg', box), tip = $('.tip', box), hv = $('.hv', svg);
  const move = e => {
    const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width * W - L) / (W - L - R) * (n - 1)))), cx = x(i), cy = y(main[i]);
    hv.style.display = ''; hv.innerHTML = `<line x1="${cx}" x2="${cx}" y1="${T}" y2="${H - B}" stroke="#23904f" stroke-opacity=".35" stroke-dasharray="3 4"/><circle cx="${cx}" cy="${cy}" r="5" fill="#fff" stroke="#145a35" stroke-width="2"/>`;
    tip.hidden = false; tip.innerHTML = `<b>${fmtD(lab[i])}</b><span>${names[0]}: ${main[i]}</span><span class="dim">${names[1]}: ${other[i]}</span>`;
    tip.style.left = Math.min(Math.max(cx / W * r.width, 56), r.width - 56) + 'px'; tip.style.top = (cy / H * r.height - 12) + 'px';
  };
  svg.onpointermove = svg.onpointerdown = move; svg.onpointerleave = () => { hv.style.display = 'none'; tip.hidden = true; };
}
function gauge(d) {
  const tot = d.legend.reduce((n, x) => n + x.value, 0) || 1, len = Math.PI * 80, col = { loan: '#0b5a35', overdue: '#e08a2e', free: 'var(--g200)' }, arc = 'M20,100 A80,80 0 0 1 180,100';
  let off = 0, segs = '';
  d.legend.filter(x => x.key !== 'free').forEach(x => { const f = x.value / tot * len; if (f > 0) segs += `<path d="${arc}" fill="none" stroke="${col[x.key]}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${Math.max(f - 16, .1)} ${len}" stroke-dashoffset="${-(off + 8)}"/>`; off += f; });
  return `<svg viewBox="0 0 200 112" class="gauge" role="img" aria-label="${d.pct}% ${esc(d.caption)}"><path d="${arc}" fill="none" stroke="${col.free}" stroke-width="16" stroke-linecap="round" opacity=".55"/>${segs}<text x="100" y="88" text-anchor="middle" class="gp">${d.pct}%</text><text x="100" y="107" text-anchor="middle" class="gcap">${esc(d.caption)}</text></svg>`;
}
const chartCard = () => `<div class="card chc"><div class="chh"><div><h2>Borrowing activity</h2><p>${me.role === 'admin' ? 'Books borrowed' : 'Books you borrowed'} each day, compared with returns</p></div>
<div class="ctl"><div class="segs" role="group" aria-label="Series">${[['borrowed', 'Borrowed'], ['returned', 'Returned']].map(([k, l]) => `<button type="button" class="seg${chartSt.series === k ? ' on' : ''}" data-a="ch-series" data-v="${k}">${l}</button>`).join('')}</div><div class="segs" role="group" aria-label="Range">${[7, 14, 30].map(n => `<button type="button" class="seg${chartSt.range === n ? ' on' : ''}" data-a="ch-range" data-v="${n}">${n}D</button>`).join('')}</div></div></div><div id="chart"></div></div>`;
const gaugeCard = d => `<div class="card gc"><div class="chh"><div><h2>${esc(d.title)}</h2><p>${esc(d.sub)}</p></div><a class="lnk" href="${d.link}">${esc(d.linkText)} &rsaquo;</a></div>${gauge(d)}<ul class="lg">${d.legend.map(x => `<li><i class="ldot ${x.key}"></i>${esc(x.label)}<b>${x.value}</b></li>`).join('')}</ul><div class="note${d.legend[1].value ? ' warn' : ''}">${esc(d.note)}</div></div>`;
const listCard = l => `<div class="card lc"><div class="chh"><h2>${esc(l.title)}</h2></div>${l.items.length ? l.items.map(i => `<div class="li"><span class="sti">${ic(me.role === 'admin' ? 'user' : 'books', 15)}</span><div><b>${esc(i.title)}</b><small>${esc(i.sub)}</small></div>${stPill({ state: i.state })}</div>`).join('') : `<p class="dim" style="text-align:center;margin:18px 0;font-size:13px">${esc(l.empty)}</p>`}</div>`;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function calCard() { const t = new Date(); cal = { y: t.getFullYear(), m: t.getMonth(), sel: iso(t) }; return `<div class="card calcard" id="cal">${calHTML()}</div>`; }
function calHTML() {
  const ev = cache.ev || [], by = {}; ev.forEach(e => (by[e.date] = by[e.date] || []).push(e));
  const dim = new Date(cal.y, cal.m + 1, 0).getDate(), first = (new Date(cal.y, cal.m, 1).getDay() - ((me?.prefs?.weekStart) | 0) + 7) % 7, todayS = iso(new Date()); let cells = '';
  for (let i = 0; i < first; i++) cells += '<i></i>';
  for (let d = 1; d <= dim; d++) { const k = iso(new Date(cal.y, cal.m, d)), e = by[k]; cells += `<button type="button" class="cd${k === todayS ? ' today' : ''}${k === cal.sel ? ' sel' : ''}${e ? (e.some(x => x.state === 'overdue') ? ' has bad' : ' has') : ''}" data-a="cal-day" data-d="${k}" aria-label="${k}">${d}</button>`; }
  const sel = by[cal.sel] || [], up = ev.filter(e => e.date > cal.sel).sort((x, y) => x.date.localeCompare(y.date)).slice(0, 3);
  const row = (e, withDate) => `<div class="si"><i class="dot ${e.state === 'overdue' ? 'bad' : ''}"></i><div><b>${esc(e.title)}</b><small>${withDate ? esc(fmtD(e.date)) + ' &middot; ' : ''}Return due${me.role === 'admin' && e.name ? ' &middot; ' + esc(e.name) : ''}</small></div></div>`;
  return `<div><div class="clk"><b id="clock"></b><small id="date"></small></div><div class="calhd"><b>${new Date(cal.y, cal.m, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b><span><button type="button" class="ico" data-a="cal-prev" aria-label="Previous month">${ic('chevL', 16)}</button><button type="button" class="ico" data-a="cal-next" aria-label="Next month">${ic('chevR', 16)}</button></span></div><div class="calgrid">${(() => { const w = 'SMTWTFS'.split(''); w.push(...w.splice(0, (me?.prefs?.weekStart) | 0)); return w.map(x => `<small>${x}</small>`).join(''); })()}${cells}</div></div>
<div class="sched"><h3>Schedule &middot; ${new Date(cal.sel + 'T00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</h3>${sel.length ? sel.map(e => row(e)).join('') : '<p class="dim">No returns due on this day.</p>'}${up.length ? `<h3>Upcoming</h3>${up.map(e => row(e, 1)).join('')}` : ''}</div>`;
}
V.dashboard = async () => {
  const s = cache.dash = await api('GET', 'dashboard'); cache.ev = s.events; chartSt = { series: 'borrowed', range: 14 };
  const adm = me.role === 'admin', head = `${th('Book', 1)}${adm ? th('Member') : ''}${th('Borrowed')}${th('Due')}${th('Status')}`;
  const rows = s.recent.map(r => `<tr><td class="l">${thumb(r)}${esc(r.title)}</td>${adm ? `<td data-l="Member">${esc(r.name)}</td>` : ''}<td data-l="Borrowed">${d10(r.borrowed_at)}</td><td data-l="Due">${r.due_date}</td><td data-l="Status">${stPill(r)}</td></tr>`).join('') || empty(adm ? 5 : 4, 'No loans yet.');
  return `<h1 class="sr">Dashboard</h1>${bn()}${s.resets ? `<a class="flash" href="#/users" style="display:block;text-decoration:none;margin-bottom:14px">${s.resets} password reset request${s.resets > 1 ? 's' : ''} waiting &mdash; open Users to handle ${s.resets > 1 ? 'them' : 'it'}.</a>` : ''}
<div class="dash2"><aside class="calcol">${calCard()}</aside><div class="maincol">${hello()}<div class="cards4">${s.cards.map(statCard).join('')}</div><div class="row2">${chartCard()}${gaugeCard(s.donut)}</div>
<div class="row2b">${listCard(s.list)}<div class="card rc"><div class="chh"><h2>Recent activity</h2><a class="lnk" href="#/catalog/borrowed">View all &rsaquo;</a></div><div class="rtab"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div></div></div></div></div>`;
};

/* ---------- profile page ---------- */
const initials = n => String(n).split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const avatar = (u, big) => u.avatar ? `<img class="av${big ? ' big' : ''}" src="${esc(u.avatar)}" alt="">` : `<span class="av${big ? ' big' : ''}">${esc(initials(u.name))}</span>`;
const meChip = () => `${avatar(me)}<span><b>${esc(me.name)}</b><small>${me.role === 'admin' ? 'Admin' : 'Student'}</small></span>`;
const refreshMe = () => { const m = $('.top .me'); if (m) m.innerHTML = meChip(); };
const PR = { avatar: [1, 400], banner: [3, 1200], bg: [16 / 9, 1280] };
const imgCard = (k, t, h) => `<div class="card dsc"><h2>${t}</h2><p class="dim">${h}</p><div class="dsp${k === 'avatar' ? ' round' : ''}" style="aspect-ratio:${PR[k][0]}">${me[k] ? `<img src="${esc(me[k])}" alt="">` : '<span class="dim">No image</span>'}</div><div class="btns"><button type="button" class="btn sm" data-a="pr-pick" data-k="${k}">${ic('plus', 14)} Image</button><button type="button" class="btn sm grey" data-a="pr-edit" data-k="${k}">${ic('edit', 14)} Edit</button><button type="button" class="btn sm grey" data-a="pr-del" data-k="${k}" aria-label="Remove">${ic('trash', 14)}</button></div></div>`;
const ring = (frac, big, small) => { const R = 34, C = 2 * Math.PI * R; return `<svg viewBox="0 0 88 88" class="ringsvg" role="img" aria-label="${esc(big)} ${esc(small)}"><circle cx="44" cy="44" r="${R}" fill="none" stroke-width="8" style="stroke:var(--g100)"/><circle cx="44" cy="44" r="${R}" fill="none" stroke="#23904f" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(C * Math.min(1, frac)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 44 44)"/><text x="44" y="46" text-anchor="middle" class="rb">${esc(big)}</text><text x="44" y="60" text-anchor="middle" class="rs">${esc(small)}</text></svg>`; };
const since = () => me.created_at ? new Date(me.created_at.replace(' ', 'T')).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '-';
const roleLabel = () => me.role === 'admin' ? 'Librarian' : 'Student';
V.profile = async () => {
  const s = await api('GET', 'dashboard'), c = s.cards, sum = k => s.chart[k].slice(-7).reduce((x, y) => x + y, 0), bor = sum('borrowed'), ret = sum('returned');
  const bg = me.banner ? `background-image:linear-gradient(rgba(6,42,25,.5),rgba(6,42,25,.78)),url('${esc(me.banner)}')` : '';
  return `<h1 class="sr">Profile</h1><div class="pf">
<section class="pfhead" style="${bg}"><div class="pfbar"><h2>PROFILE</h2><button type="button" class="circ" data-a="go-settings" aria-label="Settings">${ic('gear', 20)}</button></div>
<div class="pfid"><div class="pfav">${avatar(me, 1)}<button type="button" class="cam" data-a="pr-pick" data-k="avatar" aria-label="Change profile photo">${ic('camera', 14)}</button></div>
<div class="pfnm"><h3>${esc(me.name)}</h3><span class="badge">${ic(me.role === 'admin' ? 'shield' : 'books', 13)} ${roleLabel().toUpperCase()}</span><p>${esc(me.email)}</p></div></div>
<a class="btn glass" href="#/settings">${ic('edit', 15)} Edit Profile</a></section>
<div class="pfgrid">
<section class="card stats3">${c.slice(0, 3).map(x => `<div class="s3"><span class="sico">${ic(x.icon, 18)}</span><b>${esc(x.value)}</b><small>${esc(x.label)}</small></div>`).join('')}</section>
<section class="card prog"><div class="prow"><span class="sico lime">${ic(me.role === 'admin' ? 'catalog' : 'books', 20)}</span><div><b>${esc(s.donut.title)}</b><small>${esc(s.donut.sub)}</small></div><em>${s.donut.pct}%</em></div><div class="bar"><i style="width:${Math.min(100, s.donut.pct)}%"></i></div><div class="bl"><small>${esc(s.donut.note)}</small></div></section>
<section class="card week"><div class="wk">${ring(bor ? ret / bor : 0, `${ret}/${bor}`, 'returned')}<div><b>This week</b><small>${bor} borrowed, ${ret} returned in the last 7 days</small><div class="chips"><span class="chip">${ic('clock', 12)} ${esc(c[2].label)}: ${esc(c[2].value)}</span><span class="chip ${me.role === 'admin' ? (c[3].value ? 'bad' : '') : (c[3].value ? 'bad' : '')}">${ic('alert', 12)} ${esc(c[3].label)}: ${esc(c[3].value)}</span></div></div></div></section>
<section class="card acct"><div class="arow"><span class="sico">${ic('mail', 17)}</span><div><small>Email</small><b>${esc(me.email)}</b></div></div><div class="arow"><span class="sico">${ic('user', 17)}</span><div><small>Role</small><b>${roleLabel()}</b></div></div>${me.student_id ? `<div class="arow"><span class="sico">${ic('catalog', 17)}</span><div><small>Student ID</small><b>${esc(me.student_id)}</b></div></div>` : ''}<div class="arow"><span class="sico">${ic('calendar', 17)}</span><div><small>Member since</small><b>${since()}</b></div></div></section>
<section class="card slist"><h3 class="sec">PREFERENCES</h3>${lrow('sun', 'Appearance', 'Light, dark or follow your device', 'go', '/settings', themePref()[0].toUpperCase() + themePref().slice(1))}${lrow('bell', 'Notifications', 'Choose which alerts you see', 'go', '/settings', (me.prefs || {}).all === false ? 'Off' : 'On')}${lrow('sliders', 'General', 'Clock format and calendar week', 'go', '/settings')}</section>
<section class="card slist"><h3 class="sec">ACTIVITY</h3>${lrow('catalog', me.role === 'admin' ? 'All loans' : 'My loans', 'Books on loan and returned', 'go', '/catalog/borrowed')}${lrow('dashboard', 'Statistics', 'Charts and calendar on your dashboard', 'go', '/dashboard')}${me.role === 'admin' ? lrow('alert', 'Overdue borrowers', 'Members with late books', 'go', '/catalog/overdue') : lrow('books', 'Browse books', 'Find your next read', 'go', '/browse')}</section>
<section class="card slist"><h3 class="sec">SECURITY</h3>${lrow('lock', 'Password & Security', 'Change password, sign out other devices', 'go', '/settings/security')}${lrow('shield', 'Privacy', 'Photo visibility and your data', 'go', '/settings/privacy')}</section>
</div></div><input type="file" id="pf" accept="image/*" hidden>`;
};
const sw = (k, on) => `<button type="button" class="sw${on ? ' on' : ''}" role="switch" aria-checked="${on}" data-a="pref" data-k="${k}"><i></i></button>`;
const srow = (icon, t, sub, right) => `<div class="srow"><span class="sico">${ic(icon, 18)}</span><div class="stxt"><b>${t}</b><small>${sub}</small></div>${right}</div>`;
const lrow = (icon, t, sub, act, k, val) => `<button type="button" class="srow link" data-a="${act}"${k ? ` data-k="${k}"` : ''}><span class="sico">${ic(icon, 18)}</span><div class="stxt"><b>${t}</b><small>${sub}</small></div>${val ? `<span class="sval">${val}</span>` : ''}${ic('chevR', 16)}</button>`;
const ssub = (...a) => srow(...a).replace('class="srow"', 'class="srow sub"');
const segsP = (k, opts, cur) => `<div class="segs" role="group">${opts.map(([v, l]) => `<button type="button" class="seg${String(cur) === String(v) ? ' on' : ''}" data-a="seg" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
const sethd = (t, to) => `<div class="sethd"><button type="button" class="circ" data-a="go" data-k="${to}" aria-label="Back">${ic('chevL', 18)}</button><h2>${t}</h2></div>`;
const lastIn = () => me.last_login ? new Date(me.last_login.replace(' ', 'T')).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : 'This is your first sign-in';
V.settings = async b => {
  if (b === 'privacy') return `<h1 class="sr">Privacy</h1><div class="setp">${sethd('Privacy', '/settings')}<p class="lead">Choose who can see your details and manage the data we keep about you.</p>
<h3 class="sec">VISIBILITY</h3><div class="card slist">${srow('image', 'Show my photo to librarians', 'Librarians see your photo in the members list', sw('showPhoto', (me.prefs || {}).showPhoto !== false))}</div>
<h3 class="sec">DATA</h3><div class="card slist">${lrow('download', 'Download my data', 'Your profile and loan history as a file', 'export')}${me.role === 'admin' ? '' : lrow('trash', 'Delete my account', 'Remove your account and loan history', 'delacc')}</div></div>`;
  if (b === 'security') return `<h1 class="sr">Password and Security</h1><div class="setp">${sethd('Password & Security', '/settings')}<p class="lead">Keep your account safe.</p>
<h3 class="sec">CHANGE PASSWORD</h3><div class="card"><form data-f="pw2"><div class="fields"><input type="password" name="current" placeholder="Current password" aria-label="Current password" autocomplete="current-password" required><input type="password" name="new" placeholder="New password" aria-label="New password" minlength="8" autocomplete="new-password" required><input type="password" name="confirm" placeholder="Confirm new password" aria-label="Confirm new password" autocomplete="new-password" required></div><div class="acts"><button class="btn">CHANGE PASSWORD</button></div></form></div>
<h3 class="sec">SIGN-IN</h3><div class="card slist">${srow('monitor', 'This device', 'You are signed in here', '<span class="sval">Active</span>')}${srow('clock', 'Last sign-in', lastIn(), '')}${lrow('logout', 'Sign out of other devices', 'Use this if you lost a phone or used a shared computer', 'revoke')}</div>
<h3 class="sec">TIPS</h3><div class="card tips"><ul><li>Use a password with at least 8 characters and a mix of letters and numbers.</li><li>Never share your password, not even with a librarian.</li><li>Log out when you use a shared computer.</li></ul></div></div>`;
  const pf = me.prefs || {}, th = themePref(), adm = me.role === 'admin', themes = [['light', 'Light', 'sun'], ['dark', 'Dark', 'moon'], ['system', 'System', 'monitor']];
  return `<h1 class="sr">Settings</h1><div class="setp"><div class="sethd"><button type="button" class="circ" data-a="go-profile" aria-label="Back to profile">${ic('chevL', 18)}</button><h2>Settings</h2></div>
<h3 class="sec">APPEARANCE</h3><div class="themes">${themes.map(([k, l, i]) => `<button type="button" class="theme${th === k ? ' on' : ''}" data-a="theme" data-v="${k}"><span class="tp ${k}"><i></i><u></u><u></u></span><span class="tl">${ic(i, 14)} ${l}</span><span class="tck">${ic('check', 12)}</span></button>`).join('')}</div>
<h3 class="sec">NOTIFICATIONS</h3><div class="card slist${pf.all === false ? ' off' : ''}">${srow('bell', 'Notifications', 'Turn all alerts on or off', sw('all', pf.all !== false))}${ssub('clock', 'Due-date reminders', 'Show books that are due within 3 days', sw('due', pf.due !== false))}${ssub('alert', 'Overdue alerts', adm ? 'Show members who have not returned books' : 'Show books you have not returned', sw('overdue', pf.overdue !== false))}${adm ? ssub('key', 'Password reset requests', 'Show members who asked for a reset', sw('resets', pf.resets !== false)) : ''}${ssub('books', 'New arrivals', 'Show when new books are added', sw('new', pf.new !== false))}</div>
<h3 class="sec">GENERAL</h3><div class="card slist">${srow('clock', 'Clock format', 'Used on your dashboard', segsP('clock', [['12', '12-hour'], ['24', '24-hour']], pf.clock || '12'))}${srow('calendar', 'Week starts on', 'Used in the calendar', segsP('weekStart', [[0, 'Sun'], [1, 'Mon']], pf.weekStart || 0))}</div>
<h3 class="sec">ACCOUNT</h3><div class="card slist">${lrow('user', 'Profile photo', 'Change, edit or remove', 'set-img', 'avatar')}${lrow('image', 'Banner', 'Top of your profile and dashboard', 'set-img', 'banner')}${lrow('image', 'Background image', 'Behind the green frame of every page', 'set-img', 'bg')}${lrow('edit', 'Name', 'How others see you', 'set-name', '', esc(me.name))}</div>
<h3 class="sec">PRIVACY &amp; SECURITY</h3><div class="card slist">${lrow('shield', 'Privacy', 'Photo visibility and your data', 'go', '/settings/privacy')}${lrow('lock', 'Password & Security', 'Password, devices and sign-in', 'go', '/settings/security')}</div>
<h3 class="sec">SESSION</h3><div class="card slist"><button type="button" class="srow link danger" data-a="logout"><span class="sico">${ic('logout', 18)}</span><div class="stxt"><b>Log out</b><small>Sign out on this device</small></div></button></div></div><input type="file" id="pf" accept="image/*" hidden>`;
};

V.books = async () => {
  const bs = cache.b = (await api('GET', 'books')).sort((a, b) => b.id - a.id);
  const card = b => `<article class="pc pc-admin">
<div class="pc-top">${b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy">` : ic('books', 48)}</div>
<div class="pc-det"><h4>${esc(b.title)}</h4><p>${esc(b.author)}</p><small>${b.available > 0 ? `${b.available}/${b.copies} available` : 'Borrowed'}</small></div>
<div class="pc-acts">${acts(b.id)}</div>
<div class="pc-inside" data-a="pc-info" tabindex="0" role="button" aria-label="About ${esc(b.title)}"><span class="pc-icon">i</span><div class="pc-contents"><p>${esc(b.description || ABOUT[b.title] || 'No description yet.')}</p><table><tbody><tr><th>Category</th><th>Language</th></tr><tr><td>${esc(b.category)}</td><td>${esc(b.language)}</td></tr><tr><th>Book ID</th><th>ISBN</th></tr><tr><td>${b.id}</td><td>${esc(b.isbn || '—')}</td></tr></tbody></table></div></div></article>`;
  cur = f => bs.filter(b => has(f, b.id, b.title, b.author, b.isbn, b.category)).map(card).join('') || '<p class="pnone">No books found.</p>';
  return titlebar('Book Management', `<button class="btn" data-a="add">${ic('plus', 14)} Add Book</button>` + search('Search by ID, title or author'))
    + `<div class="pgrid" id="tb">${cur('')}</div>`;
};

V.users = async () => {
  const us = cache.u = await api('GET', 'users');
  cur = f => us.filter(x => has(f, x.id, x.name, x.email, x.student_id)).map(x => `<tr><td data-l="ID">${x.id}</td><td class="l">${x.avatar ? `<img class="av sm" src="${esc(x.avatar)}" alt="">` : ''}${esc(x.name)}${x.reset_requested ? ' ' + pill('bad', 'reset requested') : ''}${x.verified === false ? ' ' + pill('dim', 'unverified') : ''}</td><td data-l="Student ID">${esc(x.student_id)}</td><td data-l="Email">${esc(x.email)}</td><td data-l="Role">${pill(x.role === 'admin' ? 'ok' : 'dim', x.role)}</td><td data-l="Joined">${d10(x.created_at)}</td><td data-l="Action"><span class="act">${x.id !== me.id ? `<button class="ico" data-a="reset" data-id="${x.id}" aria-label="Reset password">${ic('key', 18)}</button>` : ''}${acts(x.id, x.id === me.id)}</span></td></tr>`).join('') || empty(7, 'No users found.');
  return titlebar('User Management', `<button class="btn" data-a="add">${ic('plus', 14)} Add User</button>` + search('Search by ID or name'))
    + tbl(`${th('ID')}${th('Name', 1)}${th('Student ID')}${th('Email')}${th('Role')}${th('Joined')}${th('Action')}`, cur(''));
};

/* ---------- image upload helpers ---------- */
const toURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
const uploadImg = async (blob, kind) => (await api('POST', 'upload', { data: await toURL(blob), kind })).url;
const hello = () => {
  const h = new Date().getHours(), g = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening', adm = me.role === 'admin';
  return `<div class="hello"><div><small class="kick">OVERVIEW</small><h2>${g}, ${esc(me.name.split(' ')[0])}</h2><p>${adm ? "Here's what's happening in the library today." : 'Here are your books and loans.'}</p></div>${adm ? `<a class="btn" href="#/books">${ic('plus', 14)} Add Book</a>` : `<a class="btn" href="#/browse">${ic('books', 14)} Browse Books</a>`}</div>`;
};
const bn = () => { const u = me?.banner; return u ? `<div class="banner"><img src="${esc(u)}" alt=""></div>` : ''; };
/* ---------- pages / shell ---------- */
function shell(inner) {
  const adm = me.role === 'admin', a = ({ settings: 'profile' })[R()[0]] || R()[0] || 'dashboard';
  const nav = [['dashboard', 'dashboard', 'Dashboard'], ['catalog', 'catalog', 'Catalog'], ...(adm ? [['books', 'books', 'Books'], ['users', 'users', 'Users']] : [['browse', 'books', 'Books']]), ['profile', 'user', 'Profile']];
  return `<aside class="side"><a class="brand" href="#/dashboard">${logo()}</a><nav><i class="ind"></i>${nav.map(([h, i, l]) => `<a href="#/${h}"${h === a ? ' class="on"' : ''}>${ic(i)}<span>${l}</span></a>`).join('')}</nav><a class="out" href="#/browse" data-a="logout">${ic('logout')}<span>Log Out</span></a></aside>
<div class="wrap"><header class="top"><div class="datechip">${ic('calendar', 16)}<span id="hdate"></span></div>
<div class="gs">${ic('search', 16)}<input id="gs" placeholder="Search books${adm ? ' or members' : ''}..." aria-label="Search" autocomplete="off"><kbd>/</kbd><div id="gsr" class="gsr" hidden></div></div>
<div class="bellwrap"><button type="button" class="bell" data-a="bell" aria-label="Notifications">${ic('bell', 20)}<i id="bdot" class="bdot"></i></button><div id="np" class="np" hidden></div></div>
<a class="me" href="#/profile">${meChip()}</a></header><main><div id="fl"></div>${inner}</main></div>`;
}

function auth(m) {
  document.body.className = 'auth';
  const L = m === 'login', f = (n, p, t = 'text', x = '') => { const i = `<input type="${t}" name="${n}" placeholder="${p}" aria-label="${p}" ${x}>`; return t === 'password' ? `<div class="pw">${i}<button type="button" data-a="pw-show" aria-label="Show password">${ic('eyeshut', 20)}</button></div>` : i; };
  $('#app').innerHTML = `<div class="authwrap" data-mode="${m}">
<section class="pane authform p-login">${logo()}<h1>Welcome Back !!</h1><p class="lead">Please enter your credentials to log in</p>
<form data-f="login">${f('email', 'Email', 'email', 'required')}${f('password', 'Password', 'password', 'required')}<a class="forgot" href="#" data-a="forgot">Forgot password?</a><button class="btn wide">SIGN IN</button></form><p class="alt"><a href="#/browse">Browse the catalog</a></p></section>
<section class="pane authform p-reg">${logo()}<h1>Create Account</h1><p class="lead">Please fill in your details to sign up</p>
<form data-f="register">${f('name', 'Full name', 'text', 'required')}${f('student_id', 'Student ID (optional)')}${f('email', 'Email', 'email', 'required')}${f('password', 'Password', 'password', 'required')}${f('confirm', 'Confirm password', 'password', 'required')}<button class="btn wide">SIGN UP</button></form></section>
<aside class="slider">${logo(1)}<div class="msgs"><div class="msg m-login"><p>New to our platform? Sign Up now.</p><a class="btn" href="#/register">SIGN UP</a></div><div class="msg m-reg"><p>Your premier digital library for borrowing and reading books.</p><a class="btn" href="#/login">SIGN IN</a></div></div></aside></div>`;
  document.title = (L ? 'Sign in' : 'Sign up') + ' | ' + SITE;
}

async function render() {
  let [a, b] = R(); a = a || (me ? 'dashboard' : 'browse');
  const adm = me?.role === 'admin';
  if (a === 'verify') { // link from the confirmation email
    let m, bad; try { m = (await api('POST', 'verify', { token: b })).message; } catch (x) { m = x.message; bad = 1; }
    go('/login'); setTimeout(() => flash(m, bad), 700); return;
  }
  if (a === 'reset') { // link from the password-reset email
    if (!$('.authwrap')) auth('login'); $('.authwrap').dataset.mode = 'login';
    D('dlg', 'Set New Password', 'key', `<form data-f="reset"><input type="hidden" name="token" value="${esc(b)}"><div class="fields"><input type="password" name="password" placeholder="New password" aria-label="New password" minlength="8" autocomplete="new-password" required><input type="password" name="confirm" placeholder="Confirm new password" aria-label="Confirm new password" autocomplete="new-password" required></div><div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn">SAVE PASSWORD</button></div></form>`);
    return;
  }
  if (['login', 'register'].includes(a) && me) return go('/dashboard');
  if (['dashboard', 'catalog', 'profile', 'settings'].includes(a) && !me || ['books', 'users'].includes(a) && !adm) return go(me ? '/dashboard' : '/login');
  if (!V[a] && a !== 'login' && a !== 'register') return go('/');
  if (a === 'login' || a === 'register') {
    const w = $('.authwrap');
    if (w) { w.dataset.mode = a; document.title = (a === 'login' ? 'Sign in' : 'Sign up') + ' | ' + SITE; setTimeout(() => $('.p-' + (a === 'login' ? 'login' : 'reg') + ' input', w)?.focus({ preventScroll: true }), 450); return; }
    return auth(a);
  }
  const my = ++rid, soft = !!(me && document.body.classList.contains('shell') && $('.side') && $('main')); // keep the sidebar, only swap the page
  if (soft) { document.body.classList.remove('nav-hide'); setActive(a); $('main').classList.add('loading'); }
  else document.body.className = me ? 'shell' : 'public';
  let html;
  try { html = await V[a](b); }
  catch (x) { if (my !== rid) return; if (x.code === 401) { me = null; return go('/login'); } html = `<div class="flash badbox">${esc(x.message)}</div>`; }
  if (my !== rid) return;
  if (soft && $('main')) { const m = $('main'); m.innerHTML = `<div id="fl"></div>${html}`; m.classList.remove('loading', 'page-in'); void m.offsetWidth; m.classList.add('page-in'); }
  else $('#app').innerHTML = me ? shell(html) : `<header class="pubbar"><a class="brand" href="#/browse">${logo()}</a><div><a href="#/login" class="btn">Sign in</a><a href="#/register" class="btn ghost">Sign up</a></div></header><main class="pubmain">${html}</main><footer class="pubfoot">&copy; 2026 Panpacific University. All rights reserved</footer>`;
  document.title = ({ browse: 'Books', dashboard: 'Dashboard', catalog: 'Catalog', books: 'Manage books', users: 'Manage users', profile: 'Profile', settings: 'Settings' }[a]) + ' | ' + SITE;
  const q = $('#q'); if (q) q.oninput = () => { $('#tb').innerHTML = cur(q.value); };
  if (pendingQ && q) { q.value = pendingQ; q.oninput(); } pendingQ = '';
  if (['books', 'users'].includes(a)) sdata = null;
  if (a === 'dashboard') drawChart();
  applyTheme(); if (me) loadNotes();
  if (!soft && me) { $('main').classList.add('page-in'); moveInd(true); }
  const route = a + '/' + (b || ''); tick(); if (route !== lastRoute) scrollTo(0, 0); lastRoute = route;
}

let rid = 0, lastRoute = '';
function moveInd(instant) { // slide the white tab / pill highlight to the active link
  const n = $('.side nav'), i = n && $('.ind', n), a = n && $('a.on', n); if (!i) return;
  if (!a) { i.style.opacity = 0; return; }
  if (instant) i.style.transition = 'none';
  i.style.setProperty('--x', a.offsetLeft + 'px'); i.style.setProperty('--y', a.offsetTop + 'px'); i.style.setProperty('--w', a.offsetWidth + 'px'); i.style.setProperty('--h', a.offsetHeight + 'px'); i.style.opacity = 1;
  if (instant) { void i.offsetWidth; i.style.transition = ''; }
}
function setActive(a) { a = a === 'settings' ? 'profile' : a; $$('.side nav a').forEach(x => x.classList.toggle('on', x.getAttribute('href') === '#/' + a)); moveInd(); }
addEventListener('resize', () => moveInd(true));
document.fonts?.ready.then(() => moveInd(true));

function tick() {
  const n = new Date(), put = (id, t) => { const e = $(id); if (e) e.textContent = t; };
  put('#clock', n.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: (me?.prefs?.clock || '12') !== '24' }));
  put('#date', n.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }));
  put('#hdate', n.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
}

/* ---------- actions (buttons) ---------- */
const ent = () => R()[0], A = {};
A.logout = async (t, e) => { e.preventDefault(); await api('POST', 'logout'); cart.clear(); me = null; go('/browse'); };
A.gear = (t, e, force) => D('dlg', 'Change Credentials', 'gear', (force ? '<p style="margin:0 0 12px;font-size:13px">Your password was reset. Please choose a new password.</p>' : '') + `<form data-f="pw"><div class="fields"><input type="password" name="current" placeholder="Enter Current Password" aria-label="Current password" autocomplete="current-password" required><input type="password" name="new" placeholder="Enter New Password" aria-label="New password" minlength="8" autocomplete="new-password" required><input type="password" name="confirm" placeholder="Confirm New Password" aria-label="Confirm new password" autocomplete="new-password" required></div><div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn">CONFIRM</button></div></form>`);
A['pw-show'] = t => {
  const i = t.previousElementSibling, show = i.type === 'password';
  i.type = show ? 'text' : 'password'; t.innerHTML = ic(show ? 'eyeopen' : 'eyeshut', 20); t.setAttribute('aria-label', (show ? 'Hide' : 'Show') + ' password');
};
A.forgot = (t, e) => {
  e.preventDefault(); const em = $('.p-login input[name=email]')?.value || '';
  D('dlg', 'Forgot Password', 'key', `<form data-f="forgot"><p style="margin:0 0 12px;font-size:13px">${set.mail ? 'Enter your account email and we will send you a link to choose a new password.' : 'Enter your account email. The librarian will be notified and can give you a temporary password.'}</p><div class="fields"><input type="email" name="email" placeholder="Email" aria-label="Email" value="${esc(em)}" required></div><div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn">${set.mail ? 'SEND LINK' : 'SEND REQUEST'}</button></div></form>`);
};
A.resend = async (t, e) => { e.preventDefault(); const r = await api('POST', 'verify/resend', { email: $('.p-login input[name=email]')?.value || '' }); flash(r.message); };
A.reset = t => { const x = cache.u.find(y => y.id == t.dataset.id); D('dlg', 'Reset Password', 'key', `<p>Create a temporary password for <b>${esc(x.name)}</b>? Their current password will stop working.</p><div class="single"><button class="btn" data-a="resetok" data-id="${x.id}">CREATE</button></div>`); };
A.resetok = async t => {
  const r = await api('POST', 'users/' + t.dataset.id + '/reset'); $('#dlg').close();
  D('dlg', 'Temporary Password', 'key', `<p style="margin:0 0 10px;font-size:13px">Give this to the user. They will be asked to choose a new password when they sign in.</p><div class="tmp">${esc(r.password)}</div><div class="acts"><button type="button" class="btn grey" data-close>CLOSE</button><button type="button" class="btn" data-a="copytmp" data-p="${esc(r.password)}">COPY</button></div>`);
  render();
};
A.copytmp = async t => { try { await navigator.clipboard.writeText(t.dataset.p); flash('Copied.'); } catch { flash('Select the password and copy it.', 1); } };
A.acquire = async () => {
  const ids = [...cart];
  if (!ids.length) return flash('Add at least one book to your cart to reserve.', 1);
  const r = await api('POST', 'borrow', { ids }); cart.clear(); await render(); flash(r.message);
};
A['cf-info'] = () => $('.cf-card[data-mid]')?.classList.toggle('show');
A['cf-step'] = t => cfShow(cfAt + +t.dataset.v);
A['cf-go'] = t => { if (cfSwiped) return; if (t.hasAttribute('data-mid')) t.classList.toggle('show'); else cfShow(+t.dataset.i); };
A['pc-info'] = t => t.classList.toggle('open');
A['pc-add'] = t => { cart.add(+t.dataset.id); t.closest('.pc').classList.add('clicked'); cartCount(); };
A['pc-remove'] = t => { cart.delete(+t.dataset.id); t.closest('.pc').classList.remove('clicked'); cartCount(); };
A.rsv = async t => { t.disabled = true; try { const r = await api('POST', `reservations/${t.dataset.id}/${t.dataset.do}`); await render(); flash(r.message); } finally { t.disabled = false; } };
addEventListener('input', e => { if (e.target.id !== 'rsvq') return; const v = e.target.value.trim().toLowerCase(); $$('.rsv-card').forEach(c => c.hidden = !c.dataset.find.includes(v)); });
A.return = async t => { const r = await api('POST', 'return/' + t.dataset.id); await render(); flash(r.message); };
A['view-loan'] = t => { const r = cache.l.find(x => x.id == t.dataset.id), adm = me.role === 'admin'; D('dlg', 'Loan Details', 'catalog', (r.cover ? `<img class="vcov" src="${esc(r.cover)}" alt="">` : '') + dl([['Loan ID', pad(r.id)], ['Book', r.title], ['Author', r.author], ['Type', r.category], ['Language', r.language], ...adm ? [['Member', r.name]] : [], ['Borrowed', d16(r.borrowed_at)], ['Due date', r.due_date], ['Status', r.state], ['Returned', d16(r.returned_at)]])); };
A.lookup = async t => {
  const f = t.closest('form'), say = m => { $('.lk', f).textContent = m; };
  t.disabled = true; say('Searching…');
  try {
    const r = await api('GET', 'lookup?isbn=' + encodeURIComponent(f.elements.isbn.value));
    const got = ['title', 'author', 'description'].filter(n => r[n] && !f.elements[n].value.trim());
    got.forEach(n => { f.elements[n].value = r[n]; });
    say(got.length ? `Filled: ${got.join(', ')}. Please check before saving.` : 'Nothing new to fill in.');
  } catch (x) { say(x.message); } finally { t.disabled = false; }
};
A.add = () => ent() === 'books' ? D('dlg', 'Add Book', 'books', bookForm()) : D('dlg', 'Add User', 'users', userForm());
A.edit = t => { const bk = ent() === 'books', x = cache[bk ? 'b' : 'u'].find(y => y.id == t.dataset.id); bk ? D('dlg', 'Update Book', 'books', bookForm(x)) : D('dlg', 'Update User', 'users', userForm(x, 1)); };
A.view = t => {
  if (ent() === 'books') { const x = cache.b.find(y => y.id == t.dataset.id); D('dlg', 'View Book', 'eye', (x.cover ? `<img class="vcov" src="${esc(x.cover)}" alt="">` : '') + dl([['Book ID', x.id], ['Title', x.title], ['Author', x.author], ['ISBN', x.isbn], ['Type', x.category], ['Language', x.language], ['Copies', x.copies], ['Available now', x.available]])); }
  else { const x = cache.u.find(y => y.id == t.dataset.id); D('dlg', 'View User', 'eye', dl([['User ID', x.id], ['Name', x.name], ['Email', x.email], ['Student ID', x.student_id], ['Role', x.role], ['Joined', d10(x.created_at)], ['Books on loan', x.loans]])); }
};
A.del = t => {
  const x = ent() === 'users' ? cache.u.find(y => y.id == t.dataset.id) : null, n = x ? x.loans : 0;
  D('dlg', 'Delete Confirmation', 'trash', n
    ? `<p><b>${esc(x.name)}</b> still has ${n} book${n > 1 ? 's' : ''} on loan. If you delete this member, the account and its loan records are removed and the copies go back in stock.</p><div class="single"><button class="btn danger" data-a="delok" data-id="${x.id}" data-force="1">DELETE ANYWAY</button></div>`
    : `<p>&ldquo;Are you certain you wish to proceed with the deletion of the selected entry?&rdquo;</p><div class="single"><button class="btn" data-a="delok" data-id="${t.dataset.id}">CONFIRM</button></div>`);
};
A.delok = async t => {
  try { const r = await api('POST', ent() + '/' + t.dataset.id + '/delete', t.dataset.force ? { force: true } : {}); $('#dlg').close(); await render(); flash(r.message); }
  catch (x) { flash(x.message, 1); } // stay in the dialog so the message is always seen
};

/* book cover: pick -> edit (crop, rotate, adjust) -> upload */
const setCov = u => { const f = $('#dlg form'); f.cover.value = u; $('#cv').innerHTML = thumb({ cover: u }); };
async function coverFrom(src) {
  const blob = await editImage(src, 3 / 4, 600); if (!blob) return;
  try {
    setCov(await uploadImg(blob));
  } catch (x) { flash(x.message, 1); }
}
A['cv-pick'] = () => $('#cf').click();
A['cv-edit'] = () => { const u = $('#dlg form').cover.value; u ? coverFrom(u) : $('#cf').click(); };
A['cv-del'] = () => setCov('');


/* ---------- forms ---------- */
const F = {};
F.login = async d => {
  try { me = (await api('POST', 'login', d)).user; }
  catch (x) {
    flash(x.message, 1);
    if (x.code === 403) { const l = document.createElement('a'); l.href = '#'; l.dataset.a = 'resend'; l.className = 'resend'; l.textContent = ' Send the link again'; $('.p-login .flash')?.append(l); }
    return;
  }
  go('/dashboard'); if (me.must_change) setTimeout(() => A.gear(null, null, 1), 500); };
F.register = async d => { const r = await api('POST', 'register', d); go('/login'); setTimeout(() => flash(r.message), 500); };
F.forgot = async d => { const r = await api('POST', 'forgot', d); $('#dlg').close(); D('dlg', 'Request Sent', 'shield', `<p>${esc(r.message)}</p><div class="single"><button class="btn" data-close>OK</button></div>`); };
F.reset = async d => { const r = await api('POST', 'reset', d); $('#dlg').close(); go('/login'); setTimeout(() => flash(r.message), 700); };
F.pw = async d => { const r = await api('POST', 'password', d); if (me) me.must_change = false; $('#dlg').close(); flash(r.message); };
F.book = async d => { const r = await api(d.id ? 'PUT' : 'POST', 'books' + (d.id ? '/' + d.id : ''), d); $('#dlg').close(); await render(); flash(r.message); };
F.user = async d => { const r = await api(d.id ? 'PUT' : 'POST', 'users' + (d.id ? '/' + d.id : ''), d); $('#dlg').close(); await render(); flash(r.message); };

/* header search, notifications, calendar, chart toggles, profile settings */
let sdata = null, pendingQ = '', notes = { items: [], count: 0 }, pk = '';
function applyTheme() { applyDark(); const b = document.body; if (me?.bg && b.classList.contains('shell')) { b.classList.add('has-bg'); b.style.setProperty('--ubg', `url('${me.bg}')`); } else { b.classList.remove('has-bg'); b.style.removeProperty('--ubg'); } }
async function loadSearch() { if (!sdata) { const [b, u] = await Promise.all([api('GET', 'books'), me.role === 'admin' ? api('GET', 'users') : []]); sdata = { b, u }; } return sdata; }
async function gsearch(q) {
  const box = $('#gsr'); if (!box) return; q = q.trim();
  if (!q) { box.hidden = true; return; }
  let d; try { d = await loadSearch(); } catch { return; }
  const bs = d.b.filter(b => has(q, b.title, b.author, b.isbn, b.category)).slice(0, 5), us = d.u.filter(x => has(q, x.name, x.email, x.student_id)).slice(0, 3);
  box.innerHTML = (bs.length ? `<div class="gsh">BOOKS</div>${bs.map(b => `<a class="gsi" href="#" data-a="gs-go" data-t="books" data-q="${esc(b.title)}">${thumb(b)}<span>${esc(b.title)}<small>${esc(b.author)}</small></span></a>`).join('')}` : '')
    + (us.length ? `<div class="gsh">MEMBERS</div>${us.map(x => `<a class="gsi" href="#" data-a="gs-go" data-t="users" data-q="${esc(x.name)}"><span class="av">${esc(initials(x.name))}</span><span>${esc(x.name)}<small>${esc(x.email)}</small></span></a>`).join('')}` : '')
    || '<p class="dim" style="padding:12px;text-align:center;font-size:12px">No matches</p>';
  box.hidden = false;
}
function goSearch(kind, q) { pendingQ = q; $('#gsr').hidden = true; $('#gs').value = ''; go(kind === 'users' ? '/users' : me.role === 'admin' ? '/books' : '/browse'); }
A['gs-go'] = (t, e) => { e.preventDefault(); goSearch(t.dataset.t, t.dataset.q); };
async function loadNotes() { try { notes = await api('GET', 'notifications'); } catch { return; } const d = $('#bdot'); if (d) { d.classList.toggle('on', notes.count > 0); d.textContent = notes.count > 9 ? '9+' : notes.count; } }
A.bell = async () => {
  const p = $('#np'); if (!p.hidden) { p.hidden = true; return; } await loadNotes();
  p.innerHTML = `<div class="nph"><b>Notifications</b><small class="dim">${notes.count} new</small></div>` + (notes.items.length ? notes.items.map(n => `<a class="ni ${n.type}" href="${n.href}"><i class="dot"></i><span>${esc(n.text)}<small>${esc(n.date)}</small></span></a>`).join('') : '<p class="dim" style="padding:16px;text-align:center;font-size:13px">You are all caught up.</p>');
  p.hidden = false;
};
const calRedraw = () => { $('#cal').innerHTML = calHTML(); tick(); };
A['cal-prev'] = () => { if (--cal.m < 0) { cal.m = 11; cal.y--; } calRedraw(); };
A['cal-next'] = () => { if (++cal.m > 11) { cal.m = 0; cal.y++; } calRedraw(); };
A['cal-day'] = t => { cal.sel = t.dataset.d; calRedraw(); };
const syncSegs = t => $$('.seg', t.parentElement).forEach(x => x.classList.toggle('on', x === t));
A['ch-series'] = t => { chartSt.series = t.dataset.v; syncSegs(t); drawChart(); };
A['ch-range'] = t => { chartSt.range = +t.dataset.v; syncSegs(t); drawChart(); };
const psave = async body => { const r = await api('PUT', 'profile', body); if ($('#dlg').open) $('#dlg').close(); me = { ...me, ...r.user }; applyTheme(); refreshMe(); await render(); flash(r.message); };
async function prFrom(k, src) { const blob = await editImage(src, PR[k][0], PR[k][1]); if (!blob) return; try { await psave({ [k]: await uploadImg(blob, k) }); } catch (x) { flash(x.message, 1); } }
A['pr-pick'] = t => { pk = t.dataset.k; $('#pf').click(); };
A['pr-edit'] = t => { const k = t.dataset.k; if (me[k]) prFrom(k, me[k]); else { pk = k; $('#pf').click(); } };
A['pr-del'] = t => psave({ [t.dataset.k]: '' });
F.pname = d => psave({ name: d.name });
A['go-settings'] = () => go('/settings');
A.go = t => go(t.dataset.k);
A['go-profile'] = () => go('/profile');
A.theme = t => { try { localStorage.setItem('theme', t.dataset.v); } catch {} applyDark(); $$('.theme').forEach(x => x.classList.toggle('on', x === t)); };
A.pref = async t => {
  const k = t.dataset.k, on = !t.classList.contains('on'); t.classList.toggle('on', on); t.setAttribute('aria-checked', on);
  if (k === 'all') t.closest('.slist').classList.toggle('off', !on);
  try { const r = await api('PUT', 'profile', { prefs: { [k]: on } }); me = { ...me, ...r.user }; loadNotes(); } catch (x) { t.classList.toggle('on', !on); if (k === 'all') t.closest('.slist').classList.toggle('off', on); flash(x.message, 1); }
};
A.seg = async t => {
  const k = t.dataset.k, v = k === 'weekStart' ? +t.dataset.v : t.dataset.v;
  try { const r = await api('PUT', 'profile', { prefs: { [k]: v } }); me = { ...me, ...r.user }; syncSegs(t); tick(); } catch (x) { flash(x.message, 1); }
};
A.export = async () => {
  const r = await api('GET', 'export'), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' })); a.download = 'my-library-data.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); flash('Your data was downloaded.');
};
A.revoke = () => D('dlg', 'Sign out other devices', 'logout', '<p>You will stay signed in here. Every other phone, tablet or computer will be signed out.</p><div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button type="button" class="btn" data-a="revokeok">SIGN OUT OTHERS</button></div>');
A.revokeok = async () => { const r = await api('POST', 'sessions'); $('#dlg').close(); flash(r.message); };
A.delacc = () => D('dlg', 'Delete my account', 'trash', '<form data-f="delacc"><p>This permanently deletes your account and loan history. It cannot be undone.</p><div class="fields"><input type="password" name="password" placeholder="Enter your password" aria-label="Password" autocomplete="current-password" required></div><div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn danger">DELETE ACCOUNT</button></div></form>');
F.delacc = async d => { const r = await api('POST', 'profile/delete', d); $('#dlg').close(); me = null; go('/login'); setTimeout(() => flash(r.message), 700); };
const IMGT = { avatar: ['Profile photo', 'Shown next to your name.'], banner: ['Banner', 'Top of your profile and dashboard (wide).'], bg: ['Background image', 'Behind the green frame of every page.'] };
A['set-img'] = t => { const k = t.dataset.k; D('dlg', IMGT[k][0], 'image', imgCard(k, IMGT[k][0], IMGT[k][1]).replace('class="card dsc"', 'class="dsc inner"')); };
A['set-name'] = () => D('dlg', 'Name', 'edit', `<form data-f="pname"><div class="fields"><input name="name" value="${esc(me.name)}" maxlength="80" aria-label="Name" required></div><div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn">SAVE</button></div></form>`);
F.pw2 = async (d, f) => { const r = await api('POST', 'password', d); if (me) me.must_change = false; f.reset(); flash(r.message); };

document.addEventListener('input', e => { if (e.target.id === 'gs') gsearch(e.target.value); });
document.addEventListener('keydown', e => {
  if (e.target.id === 'gs') { if (e.key === 'Enter' && e.target.value.trim()) goSearch('books', e.target.value.trim()); if (e.key === 'Escape') { $('#gsr').hidden = true; e.target.blur(); } }
  else if (e.key === '/' && $('#gs') && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !$('dialog[open]')) { e.preventDefault(); $('#gs').focus(); }
});
document.addEventListener('click', async e => {
  if (!e.target.closest('.gs') && $('#gsr')) $('#gsr').hidden = true;
  if ($('#np') && (!e.target.closest('.bellwrap') || e.target.closest('.ni'))) $('#np').hidden = true;
  const t = e.target.closest('[data-a]');
  if (t) { try { await A[t.dataset.a](t, e); } catch (x) { if (x.code === 401) { me = null; go('/login'); } else flash(x.message, 1); } return; }
  if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
  else if (e.target.tagName === 'DIALOG' && e.target.id !== 'ed') e.target.close();
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-f]'); if (!f) return; e.preventDefault();
  try { await F[f.dataset.f](Object.fromEntries(new FormData(f)), f); } catch (x) { flash(x.message, 1); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'pf' && e.target.files[0]) { prFrom(pk, URL.createObjectURL(e.target.files[0])); e.target.value = ''; }
  if (e.target.id === 'cf' && e.target.files[0]) { coverFrom(URL.createObjectURL(e.target.files[0])); e.target.value = ''; }
});
addEventListener('hashchange', render);
/* phone: hide the bottom nav while scrolling down, show it again when scrolling up */
let lastY = 0;
addEventListener('scroll', () => {
  const y = Math.max(0, scrollY), b = document.body;
  if (!b.classList.contains('shell') || Math.abs(y - lastY) < 8) return;
  b.classList.toggle('nav-hide', y > lastY && y > 80); lastY = y;
}, { passive: true });
setInterval(tick, 5000);
api('GET', 'me').then(r => { me = r.user; set = r.settings || {}; render(); if (me?.must_change) setTimeout(() => A.gear(null, null, 1), 700); }).catch(() => { $('#app').innerHTML = '<p style="padding:30px">Cannot reach the server. Please try again in a moment.</p>'; });
