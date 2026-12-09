const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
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

V.dashboard = async () => {
  const s = await api('GET', 'dashboard'), P = `<div class="col"><div class="card center" style="flex-direction:column;padding:34px 20px">${pie(s.out, s.back)}</div></div>`;
  if (me.role === 'admin') {
    const st = [['users', 'Total Student Base', s.students], ['books', 'Total Book Titles', s.titles], ['catalog', `Books On Loan (${s.overdue} overdue)`, s.out]];
    return `<h1 class="sr">Dashboard</h1>${bn()}${hello()}${s.resets ? `<a class="flash" href="#/users" style="display:block;text-decoration:none;margin-bottom:14px">${s.resets} password reset request${s.resets > 1 ? 's' : ''} waiting &mdash; open Users to handle ${s.resets > 1 ? 'them' : 'it'}.</a>` : ''}<div class="dash">${P}<div class="col">${st.map(([i, l, n]) => `<div class="stat"><span class="tile">${ic(i, 30)}</span><div><big>${String(n).padStart(4, '0')}</big><small>${l}</small></div></div>`).join('')}
<div class="cols2"><div class="card list"><h2>Overdue Borrowers</h2>${s.late.map(r => row('user', r.name, `${esc(r.title)} &middot; due ${r.due_date}`)).join('') || '<p class="dim" style="text-align:center">No overdue books.</p>'}</div>
<div class="card list"><h2>Librarians</h2>${s.admins.map(a => row('shield', a.name, `Admin ID : ${a.id} &middot; Active`)).join('')}</div></div></div></div>
<h2 style="margin:26px 0 12px;font-size:16px">Recent activity</h2>`
      + tbl(`${th('Book', 1)}${th('Member')}${th('Borrowed')}${th('Due')}${th('Status')}`, s.recent.map(r => `<tr><td class="l">${thumb(r)}${esc(r.title)}</td><td data-l="Member">${esc(r.name)}</td><td data-l="Borrowed">${d10(r.borrowed_at)}</td><td data-l="Due">${r.due_date}</td><td data-l="Status">${stPill(r)}</td></tr>`).join('') || empty(5, 'No loans yet.'));
  }
  const big = (h, i, b, sm) => `<a class="bigcard" href="${h}"><span class="tile">${ic(i)}</span><div><b>${b}</b>${sm ? `<small>${sm}</small>` : ''}</div></a>`;
  return `<h1 class="sr">Dashboard</h1>${bn()}${hello()}<div class="dash"><div class="col"><div class="cols2">${big('#/catalog/borrowed', 'books', 'Your Borrowed<br>Book List', `${s.out}/${MAX} on loan`)}${big('#/catalog/returned', 'return', 'Your Returned<br>Book List', `${s.back} returned`)}</div>
<div class="cols2">${big('#/browse', 'pointer', "Let's browse available book inventory")}<div class="center">${logo(1)}</div></div>
<div class="quote">&ldquo;Embarking on the journey of reading fosters personal growth, nurturing a path towards excellence and the refinement of character.&rdquo;<small>~ Panpacific University Library Team</small></div></div>${P}</div>`;
};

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
const uploadImg = async blob => (await api('POST', 'upload', { data: await toURL(blob) })).url;
const hello = () => {
  const h = new Date().getHours(), g = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return `<div class="hello"><h2>${g}, ${esc(me.name.split(' ')[0])}</h2><p>${me.role === 'admin' ? "Here's what's happening in the library today." : 'Here are your books and loans.'}</p></div>`;
};
const bn = () => set.banner ? `<div class="banner"><img src="${esc(set.banner)}" alt=""></div>` : '';
V.design = async () => {
  const items = [['logo', 'Logo', 'Replaces the book icon everywhere (square).'], ['authbg', 'Sign-in / sign-up background', 'Photo behind the sign-in and sign-up pages (wide). Remove = back to the default photo.'], ['banner', 'Banner', 'Shown on the dashboard and public catalog (wide).']];
  return titlebar('Site Design') + `<div class="designgrid">${items.map(([k, t, h]) => `<div class="card dsc"><h2>${t}</h2><p class="dim">${h}</p><div class="dsp" style="aspect-ratio:${DS[k][0]}">${set[k] || DEF[k] ? `<img src="${esc(set[k] || DEF[k])}" alt=""${!set[k] && k === 'logo' ? ' style="object-fit:contain;padding:14px"' : ''}>` : '<span class="dim">No image</span>'}</div><div class="btns"><button class="btn sm" data-a="ds-pick" data-k="${k}">${ic('plus', 14)} Image</button><button class="btn sm grey" data-a="ds-edit" data-k="${k}">${ic('edit', 14)} Edit</button><button class="btn sm grey" data-a="ds-del" data-k="${k}" aria-label="Remove">${ic('trash', 14)}</button></div></div>`).join('')}</div><input type="file" id="df" accept="image/*" hidden>`;
};

/* ---------- pages / shell ---------- */
function shell(inner) {
  const adm = me.role === 'admin', a = R()[0] || 'dashboard';
  const nav = [['dashboard', 'dashboard', 'Dashboard'], ['catalog', 'catalog', 'Catalog'], ...(adm ? [['books', 'books', 'Books'], ['users', 'users', 'Users'], ['design', 'gear', 'Design']] : [['browse', 'books', 'Books']])];
  return `<aside class="side"><a class="brand" href="#/dashboard">${logo()}</a><nav>${nav.map(([h, i, l]) => `<a href="#/${h}"${h === a ? ' class="on"' : ''}>${ic(i)}<span>${l}</span></a>`).join('')}</nav><a class="out" href="#/browse" data-a="logout">${ic('logout')}<span>Log Out</span></a></aside>
<div class="wrap"><header class="top"><div class="who">${ic('user', 26)}<div><b>${esc(me.name)}</b><small>${adm ? 'Admin' : 'Student'}</small></div></div>
<div class="clock"><div><b id="clock"></b><small id="date"></small></div><button type="button" class="gear" data-a="gear" aria-label="Change credentials">${ic('gear', 26)}</button></div></header><main><div id="fl"></div>${inner}</main></div>`;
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
  if (['dashboard', 'catalog'].includes(a) && !me || ['books', 'users', 'design'].includes(a) && !adm) return go(me ? '/dashboard' : '/login');
  if (!V[a] && a !== 'login' && a !== 'register') return go('/');
  if (a === 'login' || a === 'register') {
    const w = $('.authwrap');
    if (w) { w.dataset.mode = a; document.title = (a === 'login' ? 'Sign in' : 'Sign up') + ' | ' + SITE; setTimeout(() => $('.p-' + (a === 'login' ? 'login' : 'reg') + ' input', w)?.focus({ preventScroll: true }), 450); return; }
    return auth(a);
  }
  document.body.className = me ? 'shell' : 'public';
  let html;
  try { html = await V[a](b); }
  catch (x) { if (x.code === 401) { me = null; return go('/login'); } html = `<div class="flash badbox">${esc(x.message)}</div>`; }
  $('#app').innerHTML = me ? shell(html) : `<header class="pubbar"><a class="brand" href="#/browse">${logo()}</a><div><a href="#/login" class="btn">Sign in</a><a href="#/register" class="btn ghost">Sign up</a></div></header><main class="pubmain">${html}</main><footer class="pubfoot">&copy; 2026 Panpacific University. All rights reserved</footer>`;
  document.title = ({ browse: 'Books', dashboard: 'Dashboard', catalog: 'Catalog', books: 'Manage books', users: 'Manage users', design: 'Site design' }[a]) + ' | ' + SITE;
  const q = $('#q'); if (q) q.oninput = () => { $('#tb').innerHTML = cur(q.value); };
  tick(); scrollTo(0, 0);
}

function tick() {
  const c = $('#clock'); if (!c) return; const n = new Date();
  c.textContent = n.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  $('#date').textContent = n.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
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

document.addEventListener('click', async e => {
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
setInterval(tick, 15000);
api('GET', 'me').then(r => { me = r.user; set = r.settings || {}; render(); if (me?.must_change) setTimeout(() => A.gear(null, null, 1), 700); }).catch(() => { $('#app').innerHTML = '<p style="padding:30px">Cannot reach the server. Please try again in a moment.</p>'; });
