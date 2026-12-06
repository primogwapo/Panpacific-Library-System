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
const cookie = id => { const v = id + '.' + (Date.now() + 7 * 864e5); return `sid=${v}.${sign(v)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=604800`; };
const uidOf = req => {
  const m = /(?:^|; )sid=(\d+)\.(\d+)\.([a-f0-9]+)/.exec(req.headers.cookie || '');
  return m && sign(m[1] + '.' + m[2]) === m[3] && +m[2] > Date.now() ? +m[1] : 0;
};

function seed() {
  const bk = (id, title, author, category, copies, isbn) => ({ id, title, author, isbn, category, language: 'English', copies, available: copies, cover: '', created_at: ts() });
  return {
    users: [{ id: 1, student_id: null, name: 'Librarian', email: 'admin@panpacific.edu', password: hp('admin123'), role: 'admin', created_at: ts() }],
    books: [bk(1, 'Introduction to Algorithms', 'Thomas H. Cormen', 'Computer Science', 3, '9780262046305'),
      bk(2, 'Computer Networking: A Top-Down Approach', 'James Kurose', 'Networking', 2, '9780136681557'),
      bk(3, 'Automate the Boring Stuff with Python', 'Al Sweigart', 'Programming', 2, '9781593279929'),
      bk(4, 'Clean Code', 'Robert C. Martin', 'Software Engineering', 1, '9780132350884'),
      bk(5, 'Database System Concepts', 'Abraham Silberschatz', 'Databases', 2, '9780078022159')],
    borrowings: [], settings: { logo: '', authbg: '', banner: '' },
  };
}

async function route(m, P, q, b, d, u, res) {
  const { users: U, books: B, borrowings: L } = d, S = d.settings = d.settings || {}, today = ts().slice(0, 10);
  const [a, i = ''] = P, iid = /^\d+$/.test(i) ? +i : 0, str = v => String(v ?? '').trim();
  const nid = l => Math.max(0, ...l.map(x => x.id)) + 1, find = (l, id) => l.find(x => x.id === id), active = r => !r.returned_at;
  const pub = x => ({ id: x.id, student_id: x.student_id, name: x.name, email: x.email, role: x.role, created_at: x.created_at, must_change: !!x.must_change });
  const need = role => { if (!u) throw new Err(401, 'Please sign in.'); if (role && u.role !== role) throw new Err(403, 'Not allowed.'); };
  const loan = r => {
    const k = find(B, r.book_id) || {}, w = find(U, r.user_id) || {};
    return { ...r, title: k.title, author: k.author, category: k.category, language: k.language, cover: k.cover, name: w.name, state: r.returned_at ? 'returned' : r.due_date < today ? 'overdue' : 'on loan' };
  };
  const drop = async url => { // delete an image no longer used anywhere
    if (url && IMG_URL.test(url) && !B.some(x => x.cover === url) && !Object.values(S).includes(url)) await redis.del('img:' + url.slice(9));
  };
  const book = (b, id = 0) => {
    const t = str(b.title), au = str(b.author), isbn = str(b.isbn) || null, cv = str(b.cover);
    if (!t || !au) throw new Err(400, 'Title and author are required.');
    if (isbn && B.some(x => x.isbn === isbn && x.id !== id)) throw new Err(400, 'That ISBN already exists.');
    return { title: t, author: au, isbn, category: str(b.category), language: str(b.language) || 'English', copies: Math.max(1, parseInt(b.copies) || 1), cover: IMG_URL.test(cv) ? cv : '' };
  };
  const user = (b, id = 0, req = true) => {
    const n = str(b.name), e = str(b.email), pw = String(b.password ?? '');
    if (!n || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Err(400, 'Enter a name and a valid email.');
    if ((req || pw) && pw.length < 6) throw new Err(400, 'Password must be at least 6 characters.');
    if (U.some(x => x.email.toLowerCase() === e.toLowerCase() && x.id !== id)) throw new Err(400, 'That email is already registered.');
    return [{ name: n, email: e, student_id: str(b.student_id) || null, role: b.role === 'admin' ? 'admin' : 'student' }, pw];
  };

  if (m === 'GET' && a === 'me') return { user: u ? pub(u) : null, settings: S };

  if (m === 'POST' && a === 'login') {
    const x = U.find(x => x.email.toLowerCase() === str(b.email).toLowerCase());
    if (!x || !okPw(String(b.password ?? ''), x.password)) throw new Err(401, 'Wrong email or password.');
    res.setHeader('Set-Cookie', cookie(x.id)); return { user: pub(x) };
  }
  if (m === 'POST' && a === 'logout') { res.setHeader('Set-Cookie', 'sid=; Path=/; Max-Age=0'); return { ok: 1 }; }

  if (m === 'POST' && a === 'register') {
    if (String(b.password ?? '') !== b.confirm) throw new Err(400, 'Passwords do not match.');
    const [x, pw] = user(b); x.role = 'student';
    U.push({ id: nid(U), ...x, password: hp(pw), created_at: ts() }); return { message: 'Account created. You can log in now.' };
  }
  if (m === 'POST' && a === 'forgot') { // no email service: flag the account so the librarian sees the request
    const x = U.find(x => x.email.toLowerCase() === str(b.email).toLowerCase()); if (x) x.reset_requested = ts();
    return { message: 'If that email is registered, the librarian has been notified. Ask the librarian for a temporary password, then sign in and choose a new one.' };
  }
  if (m === 'POST' && a === 'password') {
    need(); const n = String(b.new ?? '');
    if (!okPw(String(b.current ?? ''), u.password)) throw new Err(400, 'Current password is incorrect.');
    if (n.length < 6) throw new Err(400, 'New password must be at least 6 characters.');
    if (n !== b.confirm) throw new Err(400, 'New passwords do not match.');
    u.password = hp(n); delete u.must_change; return { message: 'Password changed.' };
  }

  if (a === 'settings') { // logo / login background / banner images
    if (m === 'GET') return { settings: S };
    need('admin');
    for (const k of ['logo', 'authbg', 'banner']) if (k in b) {
      const v = str(b[k]); if (v && !IMG_URL.test(v)) throw new Err(400, 'Invalid image.');
      const old = S[k]; S[k] = v; await drop(old);
    }
    return { settings: S };
  }

  if (a === 'books') {
    if (m === 'GET') return B;
    need('admin');
    if (m === 'POST') { const x = { id: nid(B), ...book(b), created_at: ts() }; x.available = x.copies; B.push(x); return { message: 'Book added.' }; }
    const x = find(B, iid); if (!x) throw new Err(404, 'Book not found.');
    if (m === 'PUT') { const n = book(b, iid), old = x.cover; x.available = Math.max(0, x.available + n.copies - x.copies); Object.assign(x, n); await drop(old); return { message: 'Book updated.' }; }
    if (m === 'DELETE') {
      if (L.some(r => r.book_id === iid && active(r))) throw new Err(400, 'Cannot delete: this book is currently on loan.');
      d.borrowings = L.filter(r => r.book_id !== iid); B.splice(B.indexOf(x), 1); await drop(x.cover); return { message: 'Book deleted.' };
    }
  }

  if (a === 'users') {
    need('admin');
    if (m === 'GET') return U.map(x => ({ ...pub(x), reset_requested: x.reset_requested || null, loans: L.filter(r => r.user_id === x.id && active(r)).length }));
    if (m === 'POST' && P[2] === 'reset') { // librarian issues a temporary password
      const x = find(U, iid); if (!x) throw new Err(404, 'User not found.');
      const al = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let t = ''; for (let k = 0; k < 8; k++) t += al[crypto.randomInt(al.length)];
      x.password = hp(t); x.must_change = true; delete x.reset_requested; return { password: t, message: 'Temporary password created.' };
    }
    if (m === 'POST') { const [x, pw] = user(b); U.push({ id: nid(U), ...x, password: hp(pw), created_at: ts() }); return { message: 'User added.' }; }
    const x = find(U, iid); if (!x) throw new Err(404, 'User not found.');
    if (m === 'PUT') {
      const [n, pw] = user(b, iid, false); if (iid === u.id) n.role = 'admin'; // never demote yourself
      Object.assign(x, n); if (pw) x.password = hp(pw); return { message: 'User updated.' };
    }
    if (m === 'DELETE') {
      if (iid === u.id) throw new Err(400, "You can't delete your own account.");
      if (L.some(r => r.user_id === iid && active(r))) throw new Err(400, 'Cannot delete: this user still has books on loan.');
      d.borrowings = L.filter(r => r.user_id !== iid); U.splice(U.indexOf(x), 1); return { message: 'User deleted.' };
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
    if (!ids.length) throw new Err(400, 'Tick at least one book to acquire.');
    let slots = MAX_LOANS - L.filter(r => r.user_id === u.id && active(r)).length, ok = 0, skip = 0;
    for (const bid of ids) {
      const k = find(B, bid);
      if (slots <= 0 || !k || k.available < 1 || L.some(r => r.user_id === u.id && r.book_id === bid && active(r))) { skip++; continue; }
      k.available--; slots--; ok++;
      L.push({ id: nid(L), user_id: u.id, book_id: bid, borrowed_at: ts(), due_date: ts(LOAN_DAYS).slice(0, 10), returned_at: null });
    }
    return { message: (ok ? `Borrowed ${ok} book${ok > 1 ? 's' : ''}. Due in ${LOAN_DAYS} days.` : 'No books were borrowed.') + (skip ? ` ${skip} skipped (limit of ${MAX_LOANS} books, already borrowed, or no copies left).` : '') };
  }

  if (a === 'return' && m === 'POST') {
    need(); const r = find(L, iid);
    if (!r || r.returned_at || (u.role !== 'admin' && r.user_id !== u.id)) throw new Err(404, 'Loan not found.');
    r.returned_at = ts(); const k = find(B, r.book_id); if (k) k.available++; return { message: 'Book returned.' };
  }

  if (a === 'dashboard' && m === 'GET') {
    need(); const mine = L.filter(r => u.role === 'admin' || r.user_id === u.id);
    const o = { out: mine.filter(active).length, back: mine.filter(r => !active(r)).length };
    if (u.role === 'admin') {
      const od = L.filter(r => active(r) && r.due_date < today).sort((x, y) => x.due_date.localeCompare(y.due_date));
      Object.assign(o, { resets: U.filter(x => x.reset_requested).length, students: U.filter(x => x.role === 'student').length, titles: B.length, overdue: od.length, late: od.slice(0, 5).map(loan),
        admins: U.filter(x => x.role === 'admin').slice(0, 4).map(pub), recent: [...L].sort((x, y) => y.id - x.id).slice(0, 8).map(loan) });
    }
    return o;
  }

  if (a === 'upload' && m === 'POST') { // edited image sent as a data URL (book covers + site design)
    need('admin');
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
    let d = await redis.get('db'); if (!d) { d = seed(); await redis.set('db', d); }
    const u = d.users.find(x => x.id === uidOf(req)) || null;
    const out = await route(m, P, url.searchParams, b, d, u, res);
    if (m !== 'GET' && !['login', 'logout'].includes(P[0])) await redis.set('db', d);
    send(200, out);
  } catch (e) { e instanceof Err ? send(e.code, { error: e.message }) : send(500, { error: 'Server error: ' + e.message }); }
};
