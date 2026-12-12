const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
IC.bell = '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>';
IC.calendar = '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>';
IC.chevL = '<path d="m15 18-6-6 6-6"/>'; IC.chevR = '<path d="m9 18 6-6-6-6"/>';
IC.clock = '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>';
IC.alert = '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>';
IC.key = '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>';
const logo = big => `<div class="logo${big ? ' big' : ''}">${set.logo ? `<img src="${esc(set.logo)}" alt="">` : '<img class="lgd lg-c" src="assets/images/logo.png?v=2" alt=""><img class="lgd lg-w" src="assets/images/logo-white.png?v=2" alt="">'}<span class="wm">Panpacific University</span><span class="sub">LIBRARY</span></div>`;
const api = async (m, u, b) => {
  const o = { method: m, credentials: 'same-origin', headers: {} };
  if (b !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(b); }
  const r = await fetch('/api/' + u, o), j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Request failed'), { code: r.status });
  return j;
};

const MAX = 3, DAYS = 7, SITE = 'Panpacific University Library';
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
  const f = h.querySelector(':scope > form'); f ? f.before(d) : h.prepend(d);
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
<div class="two"><input name="language" placeholder="Language" aria-label="Language" value="${esc(b.language || 'English')}"><label class="lbl">Quantity<input type="number" name="copies" min="1" value="${b.copies || 1}" required></label></div></div>
<div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn">${b.id ? 'UPDATE' : 'ADD'}</button></div></form>`;

const userForm = (x = {}, edit) => `<form data-f="user"><input type="hidden" name="id" value="${x.id || ''}"><div class="fields">
<input name="name" placeholder="Name" aria-label="Name" value="${esc(x.name)}" required><input type="email" name="email" placeholder="Email" aria-label="Email" value="${esc(x.email)}" required>
<div class="two"><input name="student_id" placeholder="Student ID" aria-label="Student ID" value="${esc(x.student_id)}"><input type="password" name="password" placeholder="${edit ? 'New password (optional)' : 'Password'}" aria-label="Password" autocomplete="new-password"${edit ? '' : ' required'}></div>
<select name="role" aria-label="Role"><option value="student">Student</option><option value="admin"${x.role === 'admin' ? ' selected' : ''}>Admin</option></select></div>
<div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn">${edit ? 'UPDATE' : 'ADD'}</button></div></form>`;

/* ---------- views ---------- */
const V = {};
V.browse = async () => {
  const bs = cache.b = (await api('GET', 'books')).sort((a, b) => a.title.localeCompare(b.title)), inn = !!me;
  cur = f => bs.filter(b => has(f, b.id, b.title, b.author, b.isbn, b.category)).map(b => `<tr><td data-l="ID">${b.id}</td><td class="l">${thumb(b)}${esc(b.title)}</td><td data-l="Author">${esc(b.author)}</td><td data-l="Type">${esc(b.category)}</td><td data-l="Language">${esc(b.language)}</td><td data-l="Availability">${avail(b)}</td>${inn ? `<td data-l="Add to Cart">${b.available > 0 ? `<input type="checkbox" class="chk" value="${b.id}" aria-label="Add ${esc(b.title)} to cart">` : ''}</td>` : ''}</tr>`).join('') || empty(inn ? 7 : 6, 'No books found.');
  return (inn ? '' : `<div class="hero"${set.banner ? ` style="background:linear-gradient(rgba(11,61,36,.72),rgba(11,61,36,.72)),url('${esc(set.banner)}') center/cover"` : ''}><h2>${SITE}</h2><p>Search the catalog. Sign in to borrow books.</p></div>`)
    + titlebar(inn ? 'Library Books' : 'Library catalog', (inn ? `<button class="btn" data-a="acquire">${ic('plus', 14)} Acquire</button>` : '') + search('Search by ID or title'))
    + band(tbl(`${th('ID')}${th('Title', 1)}${th('Author')}${th('Type')}${th('Language')}${th('Availability')}${inn ? th('Add to Cart') : ''}`, cur('')));
};

V.catalog = async t => {
  const adm = me.role === 'admin', tabs = { borrowed: 'Borrowed Books', ...adm && { overdue: 'Overdue Borrowers' }, returned: 'Returned Books' };
  t = tabs[t] ? t : 'borrowed';
  const ls = cache.l = await api('GET', 'loans?tab=' + t), ret = t === 'returned';
  cur = f => ls.filter(r => has(f, pad(r.id), r.id, r.title, r.name)).map(r => `<tr><td data-l="ID">${pad(r.id)}</td><td class="l">${thumb(r)}${esc(r.title)}</td>${adm ? `<td data-l="Member">${esc(r.name)}</td>` : ''}<td data-l="Borrowed">${d10(r.borrowed_at)}</td><td data-l="Due Date">${r.due_date}</td>${ret ? `<td data-l="Returned">${d16(r.returned_at)}</td>` : `<td data-l="Status">${stPill(r)}</td><td data-l="Action"><button class="btn sm" data-a="return" data-id="${r.id}">${ic('return', 14)} Return</button></td>`}<td data-l="View"><button class="ico" data-a="view-loan" data-id="${r.id}" aria-label="View details">${ic('eye', 18)}</button></td></tr>`).join('') || empty(7 + adm, ret ? 'No returned books yet.' : 'Nothing here. <a href="#/browse">Browse books</a>.');
  return `<h1 class="sr">Catalog</h1><div class="titlebar"><div class="tabs">${Object.entries(tabs).map(([k, l]) => `<a href="#/catalog/${k}"${k === t ? ' class="on"' : ''}>${l}</a>`).join('')}</div><div class="tools">${search('Search by ID or title')}</div></div><p class="dim" style="margin:0 0 12px;font-size:12px">Limit: ${MAX} books at a time, ${DAYS}-day loan.</p>`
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
  let grid = ''; for (let v = 0; v <= top; v += step) grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#e3ece6"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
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
  const tot = d.legend.reduce((n, x) => n + x.value, 0) || 1, len = Math.PI * 80, col = { loan: '#0b5a35', overdue: '#e08a2e', free: '#cfe6d8' }, arc = 'M20,100 A80,80 0 0 1 180,100';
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
  const dim = new Date(cal.y, cal.m + 1, 0).getDate(), first = new Date(cal.y, cal.m, 1).getDay(), todayS = iso(new Date()); let cells = '';
  for (let i = 0; i < first; i++) cells += '<i></i>';
  for (let d = 1; d <= dim; d++) { const k = iso(new Date(cal.y, cal.m, d)), e = by[k]; cells += `<button type="button" class="cd${k === todayS ? ' today' : ''}${k === cal.sel ? ' sel' : ''}${e ? (e.some(x => x.state === 'overdue') ? ' has bad' : ' has') : ''}" data-a="cal-day" data-d="${k}" aria-label="${k}">${d}</button>`; }
  const sel = by[cal.sel] || [], up = ev.filter(e => e.date > cal.sel).sort((x, y) => x.date.localeCompare(y.date)).slice(0, 3);
  const row = (e, withDate) => `<div class="si"><i class="dot ${e.state === 'overdue' ? 'bad' : ''}"></i><div><b>${esc(e.title)}</b><small>${withDate ? esc(fmtD(e.date)) + ' &middot; ' : ''}Return due${me.role === 'admin' && e.name ? ' &middot; ' + esc(e.name) : ''}</small></div></div>`;
  return `<div><div class="clk"><b id="clock"></b><small id="date"></small></div><div class="calhd"><b>${new Date(cal.y, cal.m, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b><span><button type="button" class="ico" data-a="cal-prev" aria-label="Previous month">${ic('chevL', 16)}</button><button type="button" class="ico" data-a="cal-next" aria-label="Next month">${ic('chevR', 16)}</button></span></div><div class="calgrid">${'SMTWTFS'.split('').map(x => `<small>${x}</small>`).join('')}${cells}</div></div>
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
V.profile = async () => `<h1 class="sr">Profile</h1><div class="card prof"><div class="pbanner"${me.banner ? ` style="background-image:url('${esc(me.banner)}')"` : ''}></div><div class="pid">${avatar(me, 1)}<div><h2>${esc(me.name)}</h2><p>${me.role === 'admin' ? 'Admin' : 'Student'} &middot; ${esc(me.email)}</p></div></div></div>
<div class="pgrid">${imgCard('avatar', 'Profile photo', 'Shown next to your name.')}${imgCard('banner', 'Banner', 'Top of your profile and dashboard (wide).')}${imgCard('bg', 'Background image', 'Behind the green frame of every page.')}
<div class="card"><h2 style="font-size:16px;margin:0 0 12px">Name</h2><form data-f="pname"><div class="fields"><input name="name" value="${esc(me.name)}" maxlength="80" aria-label="Name" required></div><div class="acts"><button class="btn">SAVE NAME</button></div></form></div>
<div class="card"><h2 style="font-size:16px;margin:0 0 12px">Password</h2><form data-f="pw2"><div class="fields"><input type="password" name="current" placeholder="Current password" aria-label="Current password" autocomplete="current-password" required><input type="password" name="new" placeholder="New password" aria-label="New password" minlength="6" autocomplete="new-password" required><input type="password" name="confirm" placeholder="Confirm new password" aria-label="Confirm new password" autocomplete="new-password" required></div><div class="acts"><button class="btn">CHANGE PASSWORD</button></div></form></div></div><input type="file" id="pf" accept="image/*" hidden>`;

V.books = async () => {
  const bs = cache.b = (await api('GET', 'books')).sort((a, b) => b.id - a.id);
  cur = f => bs.filter(b => has(f, b.id, b.title, b.author, b.isbn, b.category)).map(b => `<tr><td data-l="ID">${b.id}</td><td class="l">${thumb(b)}${esc(b.title)}</td><td data-l="Author">${esc(b.author)}</td><td data-l="ISBN">${esc(b.isbn)}</td><td data-l="Type">${esc(b.category)}</td><td data-l="Language">${esc(b.language)}</td><td data-l="Availability">${avail(b)}</td><td data-l="Action"><span class="act">${acts(b.id)}</span></td></tr>`).join('') || empty(8, 'No books found.');
  return titlebar('Book Management', `<button class="btn" data-a="add">${ic('plus', 14)} Add Book</button>` + search('Search by ID, title or author'))
    + tbl(`${th('ID')}${th('Title', 1)}${th('Author')}${th('ISBN')}${th('Type')}${th('Language')}${th('Availability')}${th('Action')}`, cur(''));
};

V.users = async () => {
  const us = cache.u = await api('GET', 'users');
  cur = f => us.filter(x => has(f, x.id, x.name, x.email, x.student_id)).map(x => `<tr><td data-l="ID">${x.id}</td><td class="l">${esc(x.name)}${x.reset_requested ? ' ' + pill('bad', 'reset requested') : ''}${x.verified === false ? ' ' + pill('dim', 'unverified') : ''}</td><td data-l="Student ID">${esc(x.student_id)}</td><td data-l="Email">${esc(x.email)}</td><td data-l="Role">${pill(x.role === 'admin' ? 'ok' : 'dim', x.role)}</td><td data-l="Joined">${d10(x.created_at)}</td><td data-l="Action"><span class="act">${x.id !== me.id ? `<button class="ico" data-a="reset" data-id="${x.id}" aria-label="Reset password">${ic('key', 18)}</button>` : ''}${acts(x.id, x.id === me.id)}</span></td></tr>`).join('') || empty(7, 'No users found.');
  return titlebar('User Management', `<button class="btn" data-a="add">${ic('plus', 14)} Add User</button>` + search('Search by ID or name'))
    + tbl(`${th('ID')}${th('Name', 1)}${th('Student ID')}${th('Email')}${th('Role')}${th('Joined')}${th('Action')}`, cur(''));
};

/* ---------- site design images (logo, login background, banner) ---------- */
const DEF = { logo: 'assets/images/logo.png', authbg: 'assets/images/login-background.jpg' };
const DS = { logo: [1, 400], authbg: [2.5, 1600], banner: [3, 1200] };
const toURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
const uploadImg = async (blob, kind) => (await api('POST', 'upload', { data: await toURL(blob), kind })).url;
const hello = () => {
  const h = new Date().getHours(), g = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening', adm = me.role === 'admin';
  return `<div class="hello"><div><small class="kick">OVERVIEW</small><h2>${g}, ${esc(me.name.split(' ')[0])}</h2><p>${adm ? "Here's what's happening in the library today." : 'Here are your books and loans.'}</p></div>${adm ? `<a class="btn" href="#/books">${ic('plus', 14)} Add Book</a>` : `<a class="btn" href="#/browse">${ic('books', 14)} Browse Books</a>`}</div>`;
};
const bn = () => { const u = me?.banner || set.banner; return u ? `<div class="banner"><img src="${esc(u)}" alt=""></div>` : ''; };
V.design = async () => {
  const items = [['logo', 'Logo', 'Replaces the book icon everywhere (square).'], ['authbg', 'Sign-in / sign-up background', 'Photo behind the sign-in and sign-up pages (wide). Remove = back to the default photo.'], ['banner', 'Banner', 'Shown on the dashboard and public catalog (wide).']];
  return titlebar('Site Design') + `<div class="designgrid">${items.map(([k, t, h]) => `<div class="card dsc"><h2>${t}</h2><p class="dim">${h}</p><div class="dsp" style="aspect-ratio:${DS[k][0]}">${set[k] || DEF[k] ? `<img src="${esc(set[k] || DEF[k])}" alt=""${!set[k] && k === 'logo' ? ' style="object-fit:contain;padding:14px"' : ''}>` : '<span class="dim">No image</span>'}</div><div class="btns"><button class="btn sm" data-a="ds-pick" data-k="${k}">${ic('plus', 14)} Image</button><button class="btn sm grey" data-a="ds-edit" data-k="${k}">${ic('edit', 14)} Edit</button><button class="btn sm grey" data-a="ds-del" data-k="${k}" aria-label="Remove">${ic('trash', 14)}</button></div></div>`).join('')}</div><input type="file" id="df" accept="image/*" hidden>`;
};

/* ---------- pages / shell ---------- */
function shell(inner) {
  const adm = me.role === 'admin', a = R()[0] || 'dashboard';
  const nav = [['dashboard', 'dashboard', 'Dashboard'], ['catalog', 'catalog', 'Catalog'], ...(adm ? [['books', 'books', 'Books'], ['users', 'users', 'Users'], ['design', 'gear', 'Design']] : [['browse', 'books', 'Books']]), ['profile', 'user', 'Profile']];
  return `<aside class="side"><a class="brand" href="#/dashboard">${logo()}</a><nav><i class="ind"></i>${nav.map(([h, i, l]) => `<a href="#/${h}"${h === a ? ' class="on"' : ''}>${ic(i)}<span>${l}</span></a>`).join('')}</nav><a class="out" href="#/browse" data-a="logout">${ic('logout')}<span>Log Out</span></a></aside>
<div class="wrap"><header class="top"><div class="datechip">${ic('calendar', 16)}<span id="hdate"></span></div>
<div class="gs">${ic('search', 16)}<input id="gs" placeholder="Search books${adm ? ' or members' : ''}..." aria-label="Search" autocomplete="off"><kbd>/</kbd><div id="gsr" class="gsr" hidden></div></div>
<div class="bellwrap"><button type="button" class="bell" data-a="bell" aria-label="Notifications">${ic('bell', 20)}<i id="bdot" class="bdot"></i></button><div id="np" class="np" hidden></div></div>
<a class="me" href="#/profile">${meChip()}</a></header><main><div id="fl"></div>${inner}</main></div>`;
}

function auth(m) {
  document.body.className = 'auth';
  const L = m === 'login', f = (n, p, t = 'text', x = '') => `<input type="${t}" name="${n}" placeholder="${p}" aria-label="${p}" ${x}>`;
  $('#app').innerHTML = `<div class="authwrap" data-mode="${m}"${set.authbg ? ` style="--authbg:url('${esc(set.authbg)}')"` : ''}>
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
    D('dlg', 'Set New Password', 'key', `<form data-f="reset"><input type="hidden" name="token" value="${esc(b)}"><div class="fields"><input type="password" name="password" placeholder="New password" aria-label="New password" minlength="6" autocomplete="new-password" required><input type="password" name="confirm" placeholder="Confirm new password" aria-label="Confirm new password" autocomplete="new-password" required></div><div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn">SAVE PASSWORD</button></div></form>`);
    return;
  }
  if (['login', 'register'].includes(a) && me) return go('/dashboard');
  if (['dashboard', 'catalog', 'profile'].includes(a) && !me || ['books', 'users', 'design'].includes(a) && !adm) return go(me ? '/dashboard' : '/login');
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
  document.title = ({ browse: 'Books', dashboard: 'Dashboard', catalog: 'Catalog', books: 'Manage books', users: 'Manage users', design: 'Site design', profile: 'Profile' }[a]) + ' | ' + SITE;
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
function setActive(a) { $$('.side nav a').forEach(x => x.classList.toggle('on', x.getAttribute('href') === '#/' + a)); moveInd(); }
addEventListener('resize', () => moveInd(true));
document.fonts?.ready.then(() => moveInd(true));

function tick() {
  const n = new Date(), put = (id, t) => { const e = $(id); if (e) e.textContent = t; };
  put('#clock', n.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
  put('#date', n.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }));
  put('#hdate', n.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
}

/* ---------- actions (buttons) ---------- */
const ent = () => R()[0], A = {};
A.logout = async (t, e) => { e.preventDefault(); await api('POST', 'logout'); me = null; go('/browse'); };
A.gear = (t, e, force) => D('dlg', 'Change Credentials', 'gear', (force ? '<p style="margin:0 0 12px;font-size:13px">Your password was reset. Please choose a new password.</p>' : '') + `<form data-f="pw"><div class="fields"><input type="password" name="current" placeholder="Enter Current Password" aria-label="Current password" autocomplete="current-password" required><input type="password" name="new" placeholder="Enter New Password" aria-label="New password" minlength="6" autocomplete="new-password" required><input type="password" name="confirm" placeholder="Confirm New Password" aria-label="Confirm new password" autocomplete="new-password" required></div><div class="acts"><button type="button" class="btn grey" data-close>CANCEL</button><button class="btn">CONFIRM</button></div></form>`);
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
  const ids = $$('.chk:checked').map(x => +x.value);
  if (!ids.length) return flash('Tick at least one book to acquire.', 1);
  const r = await api('POST', 'borrow', { ids }); await render(); flash(r.message);
};
A.return = async t => { const r = await api('POST', 'return/' + t.dataset.id); await render(); flash(r.message); };
A['view-loan'] = t => { const r = cache.l.find(x => x.id == t.dataset.id), adm = me.role === 'admin'; D('dlg', 'Loan Details', 'catalog', (r.cover ? `<img class="vcov" src="${esc(r.cover)}" alt="">` : '') + dl([['Loan ID', pad(r.id)], ['Book', r.title], ['Author', r.author], ['Type', r.category], ['Language', r.language], ...adm ? [['Member', r.name]] : [], ['Borrowed', d16(r.borrowed_at)], ['Due date', r.due_date], ['Status', r.state], ['Returned', d16(r.returned_at)]])); };
A.add = () => ent() === 'books' ? D('dlg', 'Add Book', 'books', bookForm()) : D('dlg', 'Add User', 'users', userForm());
A.edit = t => { const bk = ent() === 'books', x = cache[bk ? 'b' : 'u'].find(y => y.id == t.dataset.id); bk ? D('dlg', 'Update Book', 'books', bookForm(x)) : D('dlg', 'Update User', 'users', userForm(x, 1)); };
A.view = t => {
  if (ent() === 'books') { const x = cache.b.find(y => y.id == t.dataset.id); D('dlg', 'View Book', 'eye', (x.cover ? `<img class="vcov" src="${esc(x.cover)}" alt="">` : '') + dl([['Book ID', x.id], ['Title', x.title], ['Author', x.author], ['ISBN', x.isbn], ['Type', x.category], ['Language', x.language], ['Copies', x.copies], ['Available now', x.available]])); }
  else { const x = cache.u.find(y => y.id == t.dataset.id); D('dlg', 'View User', 'eye', dl([['User ID', x.id], ['Name', x.name], ['Email', x.email], ['Student ID', x.student_id], ['Role', x.role], ['Joined', d10(x.created_at)], ['Books on loan', x.loans]])); }
};
A.del = t => D('dlg', 'Delete Confirmation', 'trash', `<p>&ldquo;Are you certain you wish to proceed with the deletion of the selected entry?&rdquo;</p><div class="single"><button class="btn" data-a="delok" data-id="${t.dataset.id}">CONFIRM</button></div>`);
A.delok = async t => {
  try { const r = await api('DELETE', ent() + '/' + t.dataset.id); $('#dlg').close(); await render(); flash(r.message); }
  catch (x) { $('#dlg').close(); flash(x.message, 1); }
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

/* site design: pick -> edit -> upload -> save setting */
let dk = '';
const dsave = async (k, url) => { set = (await api('PUT', 'settings', { [k]: url })).settings; await render(); flash('Design updated.'); };
async function dsFrom(k, src) {
  const blob = await editImage(src, DS[k][0], DS[k][1]); if (!blob) return;
  try { await dsave(k, await uploadImg(blob)); } catch (x) { flash(x.message, 1); }
}
A['ds-pick'] = t => { dk = t.dataset.k; $('#df').click(); };
A['ds-edit'] = t => { const k = t.dataset.k; if (set[k]) dsFrom(k, set[k]); else { dk = k; $('#df').click(); } };
A['ds-del'] = t => dsave(t.dataset.k, '');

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
function applyTheme() { const b = document.body; if (me?.bg && b.classList.contains('shell')) { b.classList.add('has-bg'); b.style.setProperty('--ubg', `url('${me.bg}')`); } else { b.classList.remove('has-bg'); b.style.removeProperty('--ubg'); } }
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
const psave = async body => { const r = await api('PUT', 'profile', body); me = { ...me, ...r.user }; applyTheme(); refreshMe(); await render(); flash(r.message); };
async function prFrom(k, src) { const blob = await editImage(src, PR[k][0], PR[k][1]); if (!blob) return; try { await psave({ [k]: await uploadImg(blob, k) }); } catch (x) { flash(x.message, 1); } }
A['pr-pick'] = t => { pk = t.dataset.k; $('#pf').click(); };
A['pr-edit'] = t => { const k = t.dataset.k; if (me[k]) prFrom(k, me[k]); else { pk = k; $('#pf').click(); } };
A['pr-del'] = t => psave({ [t.dataset.k]: '' });
F.pname = d => psave({ name: d.name });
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
  if (e.target.id === 'df' && e.target.files[0]) { dsFrom(dk, URL.createObjectURL(e.target.files[0])); e.target.value = ''; }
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
