const { Redis } = require('@upstash/redis');
const crypto = require('crypto');

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
});
const SECRET = process.env.SESSION_SECRET || process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || 'dev-secret';
const MAX_LOANS = 3, LOAN_DAYS = 7, MAX_IMG = 500 * 1024, IMG_URL = /^\/api\/img\/[a-f0-9]+$/;

class Err extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const ts = (add = 0) => new Date(Date.now() + 8 * 3600e3 + add * 864e5).toISOString().slice(0, 19).replace('T', ' '); // Asia/Manila
const hp = (pw, salt = crypto.randomBytes(8).toString('hex')) => salt + '$' + crypto.pbkdf2Sync(pw, salt, 100000, 32, 'sha256').toString('hex');
const okPw = (pw, h) => { const a = Buffer.from(hp(pw, h.split('$')[0])), b = Buffer.from(h); return a.length === b.length && crypto.timingSafeEqual(a, b); };
const sign = s => crypto.createHmac('sha256', SECRET).update(s).digest('hex');
const cookie = (id, sv = 0) => { const v = id + '.' + (Date.now() + 7 * 864e5) + '.' + sv; return `sid=${v}.${sign(v)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=604800`; };
const uidOf = req => {
  const m = /(?:^|; )sid=(\d+)\.(\d+)\.(\d+)\.([a-f0-9]+)/.exec(req.headers.cookie || '');
  return m && sign(m[1] + '.' + m[2] + '.' + m[3]) === m[4] && +m[2] > Date.now() ? { id: +m[1], sv: +m[3] } : null;
};

const tok = () => crypto.randomBytes(32).toString('hex'), sh = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const mailReady = () => !!(process.env.RESEND_API_KEY || (process.env.SMTP_USER && process.env.SMTP_PASS));
const siteUrl = req => (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'https://' + (req.headers['x-forwarded-host'] || req.headers.host))).replace(/\/$/, '');

async function sendMail(to, subject, html, text) {
  const from = process.env.MAIL_FROM || (process.env.SMTP_USER ? `"Panpacific University Library" <${process.env.SMTP_USER}>` : 'Panpacific University Library <onboarding@resend.dev>');
  if (process.env.RESEND_API_KEY) { // option B: Resend (needs a verified domain to reach other people)
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, html, text }) });
    if (!r.ok) throw new Error('Resend ' + r.status + ': ' + await r.text());
  } else { // option A: Gmail (or any SMTP) with an app password
    const t = require('nodemailer').createTransport({ host: process.env.SMTP_HOST || 'smtp.gmail.com', port: 465, secure: true, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
    await t.sendMail({ from, to, subject, html, text });
  }
}
const mailSafe = async (...a) => { try { await sendMail(...a); return true; } catch (e) { console.error('MAIL FAILED:', e.message); return false; } };
const emailHtml = (site, title, intro, btn, link, note) => `<!doctype html><html><body style="margin:0;background:#eef3f0;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center"><table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background:#fff;border-radius:14px;overflow:hidden"><tr><td style="background:#0b3d24;padding:22px;text-align:center"><img src="${site}/assets/images/logo-white.png" width="84" alt="" style="display:block;margin:0 auto 8px"><div style="color:#fff;font-size:16px;letter-spacing:1px">Panpacific University Library</div></td></tr><tr><td style="padding:28px 28px 8px;color:#0b3d24"><h2 style="margin:0 0 12px;font-size:20px">${title}</h2><p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#333">${intro}</p><p style="text-align:center;margin:0 0 22px"><a href="${link}" style="background:#0b3d24;color:#fff;text-decoration:none;padding:12px 28px;border-radius:999px;font-weight:bold;font-size:14px;display:inline-block">${btn}</a></p><p style="font-size:12px;color:#666;line-height:1.6;margin:0 0 8px">${note}</p><p style="font-size:11px;color:#888;word-break:break-all;margin:0 0 22px">If the button does not work, copy this link into your browser:<br>${link}</p></td></tr><tr><td style="background:#f4f7f5;padding:14px;text-align:center;font-size:11px;color:#777">&copy; 2026 Panpacific University. All rights reserved</td></tr></table></td></tr></table></body></html>`;

const DP = { all: true, due: true, overdue: true, resets: true, new: true, clock: '12', weekStart: 0, showPhoto: true };
const prefsOf = x => ({ ...DP, ...(x.prefs || {}) });

function seed() {
  const bk = (id, title, author, category, copies, isbn) => ({ id, title, author, isbn, category, language: 'English', copies, available: copies, cover: '', created_at: ts() });
  return {
    users: [{ id: 1, student_id: null, name: 'Librarian', email: 'admin@panpacific.edu', password: hp(process.env.ADMIN_PASSWORD || 'admin123'), must_change: true, role: 'admin', created_at: ts() }],
    books: [bk(1, 'Introduction to Algorithms', 'Thomas H. Cormen', 'Computer Science', 3, '9780262046305'),
      bk(2, 'Computer Networking: A Top-Down Approach', 'James Kurose', 'Networking', 2, '9780136681557'),
      bk(3, 'Automate the Boring Stuff with Python', 'Al Sweigart', 'Programming', 2, '9781593279929'),
      bk(4, 'Clean Code', 'Robert C. Martin', 'Software Engineering', 1, '9780132350884'),
      bk(5, 'Database System Concepts', 'Abraham Silberschatz', 'Databases', 2, '9780078022159')],
    borrowings: [], settings: { logo: '', authbg: '', banner: '' },
  };
}

// Blocks password guessing: 5 wrong tries per account from one address, 30 per address, per 15 minutes
const LIMIT_SEC = 900;
const ipOf = req => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
async function countTry(key, max) {
  const n = await redis.incr(key);
  if (n === 1) await redis.expire(key, LIMIT_SEC);
  if (n > max) throw new Err(429, 'Too many attempts. Please wait 15 minutes and try again.');
}

async function route(m, P, q, b, d, u, res, req) {
  if (m === 'POST' && P.length >= 2 && P[P.length - 1] === 'delete') { m = 'DELETE'; P = P.slice(0, -1); } // deletes arrive as POST .../delete
  const { users: U, books: B, borrowings: L } = d, S = d.settings = d.settings || {}, today = ts().slice(0, 10);
  const SV = () => ({ ...S, mail: mailReady() });
  const cooling = x => x.mail_at && x.mail_at > Date.now() - 60000; // at most one email per minute per account
  const sendConfirm = async x => { const t = tok(); x.verify_hash = sh(t); x.verify_exp = Date.now() + 864e5; x.mail_at = Date.now(); const link = `${siteUrl(req)}/#/verify/${t}`; const he = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    return mailSafe(x.email, 'Confirm your email - Panpacific University Library', emailHtml(siteUrl(req), 'Confirm your email', `Hi ${he(x.name)}, thanks for creating a library account. Please confirm that this email address is yours.`, 'Confirm my email', link, 'This link works for 24 hours. If you did not create this account, you can ignore this email.'), `Hi ${x.name}, confirm your email for the Panpacific University Library: ${link}`); };
  const R = d.reservations = d.reservations || [];
  const unhold = r => { for (const id of r.book_ids) { const k = B.find(x => x.id === id); if (k) k.available++; } R.splice(R.indexOf(r), 1); };
  for (const r of [...R]) if (r.status === 'ready' && r.expires < ts()) unhold(r); // unclaimed after 2 days
  const held = (uid) => R.filter(r => r.user_id === uid).flatMap(r => r.book_ids);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const [a, i = ''] = P, iid = /^\d+$/.test(i) ? +i : 0, str = v => String(v ?? '').trim();
  const nid = l => Math.max(0, ...l.map(x => x.id)) + 1, find = (l, id) => l.find(x => x.id === id), active = r => !r.returned_at;
  const pub = x => ({ id: x.id, student_id: x.student_id, name: x.name, email: x.email, role: x.role, created_at: x.created_at, must_change: !!x.must_change, avatar: x.avatar || '', banner: x.banner || '', bg: x.bg || '', prefs: prefsOf(x), last_login: x.prev_login || '' });
  const row = x => ({ id: x.id, student_id: x.student_id, name: x.name, email: x.email, role: x.role, created_at: x.created_at, avatar: prefsOf(x).showPhoto ? (x.avatar || '') : '' });
  const need = role => { if (!u) throw new Err(401, 'Please sign in.'); if (role && u.role !== role) throw new Err(403, 'Not allowed.'); };
  const loan = r => {
    const k = find(B, r.book_id) || {}, w = find(U, r.user_id) || {};
    return { ...r, title: k.title, author: k.author, category: k.category, language: k.language, cover: k.cover, name: w.name, state: r.returned_at ? 'returned' : r.due_date < today ? 'overdue' : 'on loan' };
  };
  const drop = async url => { // delete an image no longer used anywhere
    if (url && IMG_URL.test(url) && !B.some(x => x.cover === url) && !Object.values(S).includes(url) && !U.some(x => x.avatar === url || x.banner === url || x.bg === url)) await redis.del('img:' + url.slice(9));
  };
  const book = (b, id = 0) => {
    const t = str(b.title), au = str(b.author), isbn = str(b.isbn) || null, cv = str(b.cover);
    if (!t || !au) throw new Err(400, 'Title and author are required.');
    if (isbn && B.some(x => x.isbn === isbn && x.id !== id)) throw new Err(400, 'That ISBN already exists.');
    return { title: t, author: au, isbn, category: str(b.category), description: String(b.description ?? '').trim().slice(0, 400), language: str(b.language) || 'English', copies: Math.max(1, parseInt(b.copies) || 1), cover: IMG_URL.test(cv) ? cv : '' };
  };
  const user = (b, id = 0, req = true) => {
    const n = str(b.name), e = str(b.email), pw = String(b.password ?? '');
    if (!n || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Err(400, 'Enter a name and a valid email.');
    if ((req || pw) && pw.length < 8) throw new Err(400, 'Password must be at least 8 characters.');
    if (U.some(x => x.email.toLowerCase() === e.toLowerCase() && x.id !== id)) throw new Err(400, 'That email is already registered.');
    return [{ name: n, email: e, student_id: str(b.student_id) || null, role: b.role === 'admin' ? 'admin' : 'student' }, pw];
  };

  if (m === 'GET' && a === 'me') return { user: u ? pub(u) : null, settings: SV() };

  if (m === 'POST' && a === 'login') {
    const email = str(b.email).toLowerCase(), ip = ipOf(req), mine = 'try:' + sh(ip + '|' + email);
    await countTry('try:ip:' + sh(ip), 30); await countTry(mine, 5);
    const x = U.find(x => x.email.toLowerCase() === email);
    if (!x || !okPw(String(b.password ?? ''), x.password)) throw new Err(401, 'Wrong email or password.');
    await redis.del(mine);
    if (String(b.password) === 'admin123') x.must_change = true;
    if (x.verified === false) throw new Err(403, 'Please confirm your email first. We sent you a link when you signed up.');
    x.prev_login = x.last_login || ''; x.last_login = ts();
    res.setHeader('Set-Cookie', cookie(x.id, x.sv || 0)); return { user: pub(x) };
  }
  if (m === 'POST' && a === 'logout') { res.setHeader('Set-Cookie', 'sid=; Path=/; Max-Age=0'); return { ok: 1 }; }

  if (m === 'POST' && a === 'register') {
    if (String(b.password ?? '') !== b.confirm) throw new Err(400, 'Passwords do not match.');
    const [x, pw] = user(b); x.role = 'student';
    const rec = { id: nid(U), ...x, password: hp(pw), created_at: ts() }; let message = 'Account created. You can log in now.';
    if (mailReady()) { // confirm the email is real before the account can sign in
      rec.verified = false;
      if (await sendConfirm(rec)) message = 'Account created. Please open the confirmation link we emailed you (check spam too), then sign in.';
      else { delete rec.verified; delete rec.verify_hash; delete rec.verify_exp; } // email service problem: do not lock the student out
    }
    U.push(rec); return { message };
  }
  if (m === 'POST' && a === 'forgot') {
    const x = U.find(x => x.email.toLowerCase() === str(b.email).toLowerCase());
    if (mailReady()) {
      if (x && !cooling(x)) {
        const t = tok(); x.reset_hash = sh(t); x.reset_exp = Date.now() + 30 * 60e3; x.mail_at = Date.now(); const link = `${siteUrl(req)}/#/reset/${t}`;
        await mailSafe(x.email, 'Reset your password - Panpacific University Library', emailHtml(siteUrl(req), 'Reset your password', 'We received a request to reset the password of your library account. Tap the button to choose a new one.', 'Choose a new password', link, 'This link works for 30 minutes. If you did not ask for this, you can ignore this email and your password stays the same.'), `Reset your Panpacific University Library password: ${link} (valid for 30 minutes)`);
      }
      return { message: 'If that email is registered, we sent a link to reset your password. Check your inbox and spam folder. The link works for 30 minutes.' };
    }
    if (x) x.reset_requested = ts(); // no email service: flag the account so the librarian sees the request
    return { message: 'If that email is registered, the librarian has been notified. Ask the librarian for a temporary password, then sign in and choose a new one.' };
  }
  if (m === 'POST' && a === 'reset') { // set a new password from the emailed link
    const pw = String(b.password ?? ''); if (pw.length < 8) throw new Err(400, 'Password must be at least 8 characters.');
    if (pw !== b.confirm) throw new Err(400, 'Passwords do not match.');
    const h = sh(str(b.token)), x = U.find(x => x.reset_hash === h && x.reset_exp > Date.now());
    if (!x) throw new Err(400, 'This reset link is invalid or has expired. Please request a new one.');
    x.password = hp(pw); x.verified = true; x.sv = (x.sv || 0) + 1; for (const k of ['reset_hash', 'reset_exp', 'must_change', 'reset_requested']) delete x[k];
    return { message: 'Password changed. You can sign in now.' };
  }
  if (m === 'POST' && a === 'verify') {
    if (i === 'resend') {
      const x = U.find(x => x.email.toLowerCase() === str(b.email).toLowerCase());
      if (mailReady() && x && x.verified === false && !cooling(x)) await sendConfirm(x);
      return { message: 'If that account is waiting for confirmation, we sent the link again. Check your inbox and spam folder.' };
    }
    const h = sh(str(b.token)), x = U.find(x => x.verify_hash === h && x.verify_exp > Date.now());
    if (!x) throw new Err(400, 'This confirmation link is invalid or has expired. Try signing in and ask for a new link.');
    x.verified = true; delete x.verify_hash; delete x.verify_exp; return { message: 'Email confirmed. You can sign in now.' };
  }
  if (m === 'POST' && a === 'password') {
    need(); const n = String(b.new ?? '');
    if (!okPw(String(b.current ?? ''), u.password)) throw new Err(400, 'Current password is incorrect.');
    if (n.length < 8) throw new Err(400, 'New password must be at least 8 characters.');
    if (n !== b.confirm) throw new Err(400, 'New passwords do not match.');
    u.password = hp(n); delete u.must_change; u.sv = (u.sv || 0) + 1; res.setHeader('Set-Cookie', cookie(u.id, u.sv)); return { message: 'Password changed. Other devices were signed out.' };
  }

  if (a === 'lookup' && m === 'GET') { // auto-fill a book from its ISBN
    need('admin'); const isbn = str(q.get('isbn')).replace(/[^0-9Xx]/g, '');
    if (!/^(\d{9}[\dXx]|\d{13})$/.test(isbn)) throw new Err(400, 'Enter a 10 or 13 digit ISBN.');
    const get = async url => { try { const r = await fetch(url, { signal: AbortSignal.timeout(4000) }); return r.ok ? await r.json() : {}; } catch { return {}; } };
    const k = (await get(`https://openlibrary.org/search.json?isbn=${isbn}&fields=key,title,author_name`)).docs?.[0] || {};
    let title = k.title || '', author = (k.author_name || []).slice(0, 2).join(' & '), description = '';
    if (k.key) { const w = (await get(`https://openlibrary.org${k.key}.json`)).description; description = (typeof w === 'string' ? w : w?.value) || ''; }
    if (!title || !description) { // second source
      const g = (await get(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`)).items?.[0]?.volumeInfo || {};
      title = title || g.title || ''; author = author || (g.authors || []).slice(0, 2).join(' & '); description = description || g.description || '';
    }
    if (!title) throw new Err(404, 'No book found for that ISBN. Please type the details.');
    return { title, author, description: description.trim().slice(0, 400) };
  }

  if (a === 'books') {
    if (m === 'GET') return B;
    need('admin');
    if (m === 'POST') { const x = { id: nid(B), ...book(b), created_at: ts() }; x.available = x.copies; B.push(x); return { message: 'Book added.' }; }
    const x = find(B, iid); if (!x) throw new Err(404, 'Book not found.');
    if (m === 'PUT') { const n = book(b, iid), old = x.cover; x.available = Math.max(0, x.available + n.copies - x.copies); Object.assign(x, n); await drop(old); return { message: 'Book updated.' }; }
    if (m === 'DELETE') {
      if (R.some(r => r.book_ids.includes(iid))) throw new Err(400, 'Cannot delete: this book is reserved.');
      if (L.some(r => r.book_id === iid && active(r))) throw new Err(400, 'Cannot delete: this book is currently on loan.');
      d.borrowings = L.filter(r => r.book_id !== iid); B.splice(B.indexOf(x), 1); await drop(x.cover); return { message: 'Book deleted.' };
    }
  }

  if (a === 'users') {
    need('admin');
    if (m === 'GET') return U.map(x => ({ ...row(x), reset_requested: x.reset_requested || null, verified: x.verified !== false, loans: L.filter(r => r.user_id === x.id && active(r)).length }));
    if (m === 'POST' && P[2] === 'reset') { // librarian issues a temporary password
      const x = find(U, iid); if (!x) throw new Err(404, 'User not found.');
      const al = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let t = ''; for (let k = 0; k < 8; k++) t += al[crypto.randomInt(al.length)];
      x.password = hp(t); x.must_change = true; x.verified = true; x.sv = (x.sv || 0) + 1; delete x.reset_requested; return { password: t, message: 'Temporary password created.' };
    }
    if (m === 'POST') { const [x, pw] = user(b); U.push({ id: nid(U), ...x, password: hp(pw), created_at: ts() }); return { message: 'User added.' }; }
    const x = find(U, iid); if (!x) throw new Err(404, 'User not found.');
    if (m === 'PUT') {
      const [n, pw] = user(b, iid, false); if (iid === u.id) n.role = 'admin'; // never demote yourself
      Object.assign(x, n);
      if (pw) { x.password = hp(pw); x.sv = (x.sv || 0) + 1; if (iid === u.id) delete x.must_change; if (iid === u.id) res.setHeader('Set-Cookie', cookie(x.id, x.sv)); } // signs out their other sessions
      return { message: 'User updated.' };
    }
    if (m === 'DELETE') {
      if (iid === u.id) throw new Err(400, "You can't delete your own account.");
      const out = L.filter(r => r.user_id === iid && active(r));
      if (out.length && !b.force) throw new Err(409, `This member still has ${out.length} book${out.length > 1 ? 's' : ''} on loan. Choose "Delete anyway" to remove the account and put the copies back in stock.`);
      for (const r of out) { const k = find(B, r.book_id); if (k) k.available++; } // copies go back on the shelf
      for (const r of R.filter(r => r.user_id === iid)) unhold(r);
      d.borrowings = L.filter(r => r.user_id !== iid); const imgs = [x.avatar, x.banner, x.bg]; U.splice(U.indexOf(x), 1);
      for (const v of imgs) await drop(v); return { message: 'User deleted.' };
    }
  }

  if (a === 'loans' && m === 'GET') {
    need(); const tab = q.get('tab') || 'borrowed';
    const r = L.filter(x => (!active(x)) === (tab === 'returned') && (tab !== 'overdue' || x.due_date < today) && (u.role === 'admin' || x.user_id === u.id));
    r.sort(tab === 'returned' ? (x, y) => y.returned_at.localeCompare(x.returned_at) : (x, y) => x.due_date.localeCompare(y.due_date));
    return r.map(loan);
  }

  if (a === 'borrow' && m === 'POST') {
    need(); const ids = [...new Set((b.ids || []).map(Number).filter(Number.isInteger))];
    if (!ids.length) throw new Err(400, 'Add at least one book to your cart to reserve.');
    const mine = held(u.id);
    let slots = MAX_LOANS - L.filter(r => r.user_id === u.id && active(r)).length - mine.length, skip = 0; const picked = [];
    for (const bid of ids) {
      const k = find(B, bid);
      if (slots <= 0 || !k || k.available < 1 || mine.includes(bid) || L.some(r => r.user_id === u.id && r.book_id === bid && active(r))) { skip++; continue; }
      k.available--; slots--; picked.push(bid);
    }
    const note = skip ? ` ${skip} skipped (limit of ${MAX_LOANS} books, already borrowed or reserved, or no copies left).` : '';
    if (!picked.length) return { message: 'No books were reserved.' + note };
    const al = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let code;
    do { code = 'PU-'; for (let n = 0; n < 4; n++) code += al[crypto.randomInt(al.length)]; } while (R.some(r => r.code === code));
    R.push({ id: nid(R), user_id: u.id, book_ids: picked, code, status: 'pending', created_at: ts() });
    return { message: `Reserved. Your claim code is ${code}. We will tell you when your books are ready.` + note };
  }

  if (a === 'reservations') {
    need();
    const titles = r => r.book_ids.map(id => (find(B, id) || {}).title).filter(Boolean);
    if (m === 'GET') return R.filter(r => u.role === 'admin' || r.user_id === u.id).map(r => { const w = find(U, r.user_id) || {}; return { ...r, name: w.name, student_id: w.student_id, titles: titles(r) }; });
    const r = find(R, iid); if (!r) throw new Err(404, 'Reservation not found or already expired.');
    if (m === 'POST' && P[2] === 'cancel') { if (u.role !== 'admin' && r.user_id !== u.id) throw new Err(403, 'Not allowed.'); unhold(r); return { message: 'Reservation cancelled.' }; }
    need('admin');
    if (m === 'POST' && P[2] === 'ready') {
      if (r.status === 'ready') return { message: 'Already marked ready.' };
      r.status = 'ready'; r.expires = ts(2);
      const w = find(U, r.user_id) || {}, list = titles(r), link = `${siteUrl(req)}/#/catalog`;
      const sent = mailReady() && await mailSafe(w.email, 'Your books are ready for pickup - Panpacific University Library', emailHtml(siteUrl(req), 'Your books are ready', `Hi ${esc(w.name)}, your reserved books are ready at the library: <b>${list.map(esc).join(', ')}</b>.<br><br>Claim code: <b style="font-size:20px">${r.code}</b>`, 'View my reservation', link, 'Show this code and your school ID at the library desk within 2 days. Your 7-day loan starts when you receive the books.'), `Hi ${w.name}, your books are ready: ${list.join(', ')}. Claim code ${r.code}. Bring your school ID within 2 days.`);
      return { message: sent ? 'Marked ready. Email sent to the student.' : 'Marked ready, but the email was not sent. Please tell the student.' };
    }
    if (m === 'POST' && P[2] === 'release') {
      if (r.status !== 'ready') throw new Err(400, 'Mark it ready first.');
      for (const bid of r.book_ids) L.push({ id: nid(L), user_id: r.user_id, book_id: bid, borrowed_at: ts(), due_date: ts(LOAN_DAYS).slice(0, 10), returned_at: null });
      R.splice(R.indexOf(r), 1); return { message: `Released. Due in ${LOAN_DAYS} days.` };
    }
  }

  if (a === 'return' && m === 'POST') {
    need(); const r = find(L, iid);
    if (!r || r.returned_at || (u.role !== 'admin' && r.user_id !== u.id)) throw new Err(404, 'Loan not found.');
    r.returned_at = ts(); const k = find(B, r.book_id); if (k) k.available++; return { message: 'Book returned.' };
  }

  if (a === 'dashboard' && m === 'GET') {
    need(); const adm = u.role === 'admin', mine = L.filter(r => adm || r.user_id === u.id), DAY = 864e5, now = Date.now();
    const dk = ms => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10), D = Array.from({ length: 30 }, (_, k) => dk(now - (29 - k) * DAY)), W = D.slice(-7);
    const dayOf = v => String(v || '').slice(0, 10), per = (arr, f) => D.map(d => arr.filter(r => r[f] && dayOf(r[f]) === d).length);
    const live = (d, od) => mine.filter(r => dayOf(r.borrowed_at) <= d && (!r.returned_at || dayOf(r.returned_at) > d) && (!od || r.due_date < d)).length;
    const cum = (arr, f) => W.map(d => arr.filter(r => r[f] && dayOf(r[f]) <= d).length), wk = arr => arr.slice(-7).reduce((x, y) => x + y, 0);
    const act = mine.filter(active), od = act.filter(r => r.due_date < today).sort((x, y) => x.due_date.localeCompare(y.due_date));
    const soon = act.filter(r => r.due_date >= today && r.due_date <= dk(now + 3 * DAY)), plural = (n, w) => `${n} ${n === 1 ? w : w === 'copy' ? 'copies' : w + 's'}`;
    let cards, donut, list;
    if (adm) {
      const studs = U.filter(x => x.role === 'student'), copies = B.reduce((n, k) => n + k.copies, 0);
      cards = [
        { key: 'students', icon: 'users', label: 'Total Student Base', value: studs.length, sub: `+${wk(per(studs, 'created_at'))} this week`, series: cum(studs, 'created_at') },
        { key: 'titles', icon: 'books', label: 'Total Book Titles', value: B.length, sub: `+${wk(per(B, 'created_at'))} this week`, series: cum(B, 'created_at') },
        { key: 'loan', icon: 'catalog', label: 'Books On Loan', value: act.length, sub: `${od.length} overdue`, tone: od.length ? 'bad' : 'ok', series: W.map(d => live(d)) },
        { key: 'overdue', icon: 'alert', label: 'Overdue Borrowers', value: new Set(od.map(r => r.user_id)).size, sub: plural(od.length, 'book'), tone: od.length ? 'bad' : 'ok', series: W.map(d => live(d, 1)) },
      ];
      donut = { title: 'Collection on loan', sub: 'Share of all copies currently borrowed', pct: copies ? Math.round(act.length / copies * 100) : 0, caption: 'of copies on loan',
        legend: [{ key: 'loan', label: 'On loan', value: act.length - od.length }, { key: 'overdue', label: 'Overdue', value: od.length }, { key: 'free', label: 'Available', value: Math.max(0, copies - act.length) }],
        note: od.length ? `${plural(od.length, 'copy')} overdue - follow up with borrowers` : 'No overdue copies', link: '#/catalog/borrowed', linkText: 'View loans' };
      list = { title: 'Overdue Borrowers', empty: 'No overdue books.', items: od.slice(0, 5).map(r => { const l = loan(r); return { title: l.name, sub: `${l.title} - due ${l.due_date}`, state: 'overdue' }; }) };
    } else {
      cards = [
        { key: 'borrowed', icon: 'books', label: 'Books Borrowed', value: `${act.length}/${MAX_LOANS}`, sub: `${Math.max(0, MAX_LOANS - act.length)} slots left`, series: W.map(d => live(d)) },
        { key: 'returned', icon: 'return', label: 'Books Returned', value: mine.length - act.length, sub: `+${wk(per(mine, 'returned_at'))} this week`, series: cum(mine, 'returned_at') },
        { key: 'soon', icon: 'clock', label: 'Due Soon', value: soon.length, sub: 'next 3 days', series: W.map(d => { const to = dk(Date.parse(d) + 3 * DAY); return mine.filter(r => dayOf(r.borrowed_at) <= d && (!r.returned_at || dayOf(r.returned_at) > d) && r.due_date >= d && r.due_date <= to).length; }) },
        { key: 'overdue', icon: 'alert', label: 'Overdue', value: od.length, sub: od.length ? 'please return' : 'all clear', tone: od.length ? 'bad' : 'ok', series: W.map(d => live(d, 1)) },
      ];
      donut = { title: 'Borrowing limit', sub: `You can hold ${MAX_LOANS} books at a time`, pct: Math.min(100, Math.round(act.length / MAX_LOANS * 100)), caption: 'of your limit used',
        legend: [{ key: 'loan', label: 'Borrowed', value: Math.max(0, act.length - od.length) }, { key: 'overdue', label: 'Overdue', value: od.length }, { key: 'free', label: 'Slots left', value: Math.max(0, MAX_LOANS - act.length) }],
        note: od.length ? `${plural(od.length, 'book')} overdue - please return soon` : `${Math.max(0, MAX_LOANS - act.length)} of ${MAX_LOANS} slots available`, link: '#/browse', linkText: 'Browse books' };
      list = { title: 'Due Soon', empty: 'Nothing due soon.', items: [...act].sort((x, y) => x.due_date.localeCompare(y.due_date)).slice(0, 5).map(r => { const l = loan(r); return { title: l.title, sub: `due ${l.due_date}`, state: l.state }; }) };
    }
    return { role: u.role, cards, donut, list, chart: { labels: D, borrowed: per(mine, 'borrowed_at'), returned: per(mine, 'returned_at') },
      recent: [...mine].sort((x, y) => y.id - x.id).slice(0, 8).map(loan),
      events: act.map(r => { const l = loan(r); return { date: r.due_date, title: l.title, name: l.name, state: l.state }; }),
      resets: adm ? U.filter(x => x.reset_requested).length : 0 };
  }

  if (a === 'notifications' && m === 'GET') {
    need(); const adm = u.role === 'admin', act = L.filter(r => active(r) && (adm || r.user_id === u.id)), soonTo = ts(3).slice(0, 10), items = [];
    const pf = prefsOf(u); if (!pf.all) return { items: [], count: 0 };
    R.filter(r => adm ? r.status === 'pending' : r.user_id === u.id && r.status === 'ready').forEach(r => items.push({ type: 'new', text: adm ? `${(find(U, r.user_id) || {}).name} reserved books (${r.code})` : `Your books are ready for pickup: ${r.code}`, date: adm ? 'Pickup request' : 'Claim by ' + r.expires.slice(0, 10), href: '#/catalog' }));
    if (pf.overdue) act.filter(r => r.due_date < today).sort((x, y) => x.due_date.localeCompare(y.due_date)).forEach(r => { const l = loan(r);
      items.push({ type: 'overdue', text: adm ? `${l.name} has not returned "${l.title}"` : `"${l.title}" is overdue`, date: 'Due ' + l.due_date, href: adm ? '#/catalog/overdue' : '#/catalog/borrowed' }); });
    if (pf.due) act.filter(r => r.due_date >= today && r.due_date <= soonTo).sort((x, y) => x.due_date.localeCompare(y.due_date)).forEach(r => { const l = loan(r);
      items.push({ type: 'due', text: adm ? `${l.name}: "${l.title}" is due soon` : `"${l.title}" is due soon`, date: 'Due ' + l.due_date, href: '#/catalog/borrowed' }); });
    if (adm && pf.resets) U.filter(x => x.reset_requested).forEach(x => items.push({ type: 'reset', text: `${x.name} asked for a password reset`, date: String(x.reset_requested).slice(0, 10), href: '#/users' }));
    if (pf.new) { const wk = ts(-7).slice(0, 10), n = B.filter(k => String(k.created_at).slice(0, 10) >= wk).length; if (n) items.push({ type: 'new', text: `${n} new book${n === 1 ? ' was' : 's were'} added this week`, date: 'New arrivals', href: adm ? '#/books' : '#/browse' }); }
    return { items: items.slice(0, 30), count: items.length };
  }

  if (a === 'export' && m === 'GET') { // "download my data"
    need(); return { exported: ts(), profile: { name: u.name, email: u.email, student_id: u.student_id, role: u.role, created_at: u.created_at, preferences: prefsOf(u) },
      loans: L.filter(r => r.user_id === u.id).map(r => { const l = loan(r); return { book: l.title, author: l.author, borrowed: r.borrowed_at, due: r.due_date, returned: r.returned_at }; }) };
  }

  if (a === 'sessions' && m === 'POST') { // sign out of all other devices
    need(); u.sv = (u.sv || 0) + 1; res.setHeader('Set-Cookie', cookie(u.id, u.sv)); return { message: 'Signed out of all other devices.' };
  }

  if (a === 'profile' && m === 'DELETE') { // students can delete their own account
    need(); if (u.role === 'admin') throw new Err(400, 'Admin accounts cannot be deleted here.');
    if (!okPw(str(b.password), u.password)) throw new Err(400, 'Password is incorrect.');
    if (L.some(r => r.user_id === u.id && active(r))) throw new Err(400, 'Please return your borrowed books first.');
    for (const r of R.filter(r => r.user_id === u.id)) unhold(r);
    d.borrowings = L.filter(r => r.user_id !== u.id); const imgs = [u.avatar, u.banner, u.bg]; U.splice(U.indexOf(u), 1);
    for (const v of imgs) await drop(v); res.setHeader('Set-Cookie', 'sid=; Path=/; Max-Age=0'); return { message: 'Your account was deleted.' };
  }

  if (a === 'profile' && m === 'PUT') { // own name, photo, banner, background
    need();
    if ('name' in b) { const n = str(b.name); if (!n || n.length > 80) throw new Err(400, 'Enter a name (up to 80 characters).'); u.name = n; }
    for (const k of ['avatar', 'banner', 'bg']) if (k in b) {
      const v = str(b[k]); if (v && !IMG_URL.test(v)) throw new Err(400, 'Invalid image.');
      const old = u[k]; u[k] = v; await drop(old);
    }
    if (b.prefs && typeof b.prefs === 'object') {
      const p = b.prefs, nx = prefsOf(u);
      for (const k of ['all', 'due', 'overdue', 'resets', 'new', 'showPhoto']) if (k in p) nx[k] = !!p[k];
      if ('clock' in p) { if (!['12', '24'].includes(String(p.clock))) throw new Err(400, 'Invalid clock format.'); nx.clock = String(p.clock); }
      if ('weekStart' in p) { if (![0, 1].includes(Number(p.weekStart))) throw new Err(400, 'Invalid week start.'); nx.weekStart = Number(p.weekStart); }
      u.prefs = nx;
    }
    return { user: pub(u), message: 'Profile updated.' };
  }

  if (a === 'upload' && m === 'POST') { // edited image sent as a data URL (book covers + site design)
    const own = ['avatar', 'banner', 'bg'].includes(str(b.kind)); need(own ? undefined : 'admin'); // profile images: any signed-in user
    if (own) { const day = ts().slice(0, 10); u.up = u.up && u.up.d === day ? u.up : { d: day, n: 0 }; if (++u.up.n > 20) throw new Err(429, 'Too many uploads today. Try again tomorrow.'); }
    const mt = /^data:image\/[\w+.-]+;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.data || '')); if (!mt) throw new Err(400, 'Please upload an image.');
    const buf = Buffer.from(mt[1], 'base64');
    if (buf.length > MAX_IMG) throw new Err(413, 'Image is too large. Zoom out or choose a smaller picture.');
    const type = buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'image/jpeg' : buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) ? 'image/png' : buf.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : null;
    if (!type) throw new Err(400, 'Please upload a JPG, PNG or WEBP image.');
    const id = crypto.randomBytes(8).toString('hex'); await redis.set('img:' + id, { t: type, b: mt[1] });
    return { url: '/api/img/' + id };
  }
  throw new Err(404, 'Unknown request.');
}

// One save at a time, so two requests cannot overwrite each other's changes
async function withLock(fn) {
  const id = tok(), end = Date.now() + 10000;
  while (!(await redis.set('lock:db', id, { nx: true, px: 30000 }))) {
    if (Date.now() > end) throw new Err(503, 'The system is busy. Please try again.');
    await new Promise(r => setTimeout(r, 50 + Math.random() * 100));
  }
  try { return await fn(); }
  finally { await redis.eval("if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) end return 0", ['lock:db'], [id]); }
}
// Keeps a copy of the data as it was before the first change of each day, for 14 days
const backup = d => redis.set('backup:' + ts().slice(0, 10), d, { nx: true, ex: 14 * 86400 });

module.exports = async (req, res) => {
  const send = (code, obj) => res.status(code).json(obj);
  try {
    const url = new URL(req.url, 'http://x'), P = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean), m = req.method;
    let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
    b = b && typeof b === 'object' && !Buffer.isBuffer(b) ? b : {};
    if (m === 'GET' && P[0] === 'img') { // serve a stored image
      const x = await redis.get('img:' + String(P[1] || '').replace(/[^a-f0-9]/g, ''));
      if (!x) return res.status(404).end();
      res.setHeader('Content-Type', x.t); res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.status(200).send(Buffer.from(x.b, 'base64'));
    }
    const work = async () => {
    let d = await redis.get('db'); if (!d) { await redis.set('db', seed(), { nx: true }); d = await redis.get('db'); }
    const saves = m !== 'GET' && P[0] !== 'logout';
    if (saves) await backup(d);
    const sess = uidOf(req), u = sess && d.users.find(x => x.id === sess.id && (x.sv || 0) === sess.sv) || null;
    const out = await route(m, P, url.searchParams, b, d, u, res, req);
    if (saves) await redis.set('db', d);
    return out;
    };
    send(200, await (m === 'GET' || P[0] === 'logout' ? work() : withLock(work)));
  } catch (e) { e instanceof Err ? send(e.code, { error: e.message }) : (console.error('SERVER ERROR:', e), send(500, { error: 'Something went wrong. Please try again.' })); }
};
module.exports.withLock = withLock;
