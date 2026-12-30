const crypto = require('crypto');
const { Redis } = require('@upstash/redis');
const app = require('../lib/app');

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
});

async function addCover(id) {
  try {
    const d = await redis.get('db');
    const book = d.books.find(b => (id ? b.id === id : b.id === Math.max(...d.books.map(x => x.id))));
    if (!book || book.cover || !book.isbn) return;

    const isbn = String(book.isbn).replace(/[^0-9Xx]/g, '');
    if (!isbn) return;

    const r = await fetch(`https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return;

    const buf = Buffer.from(await r.arrayBuffer());
    const isJpg = buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    if (!isJpg || buf.length > 500 * 1024) return;

    const img = crypto.randomBytes(8).toString('hex');
    await redis.set('img:' + img, { t: 'image/jpeg', b: buf.toString('base64') });

    await app.withLock(async () => {
      const latest = await redis.get('db');
      const target = latest.books.find(b => b.id === book.id);
      if (!target || target.cover) return;
      target.cover = '/api/img/' + img;
      await redis.set('db', latest);
    });
  } catch (e) {
    console.error('Cover failed:', e.message);
  }
}

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const path = url.searchParams.get('__path');

  if (path !== null) {
    url.searchParams.delete('__path');
    const query = url.searchParams.toString();
    req.url = '/api/' + path + (query ? '?' + query : '');
  }

  const match = /^\/api\/books(?:\/(\d+))?\/?(?:\?|$)/.exec(req.url);
  if (!match || !['POST', 'PUT'].includes(req.method)) return app(req, res);

  // Hold the reply until the cover is saved
  const status = res.status;
  let code = 200, body;
  res.status = c => ({ json: o => { code = c; body = o; } });
  await app(req, res);
  res.status = status;

  if (code === 200) await addCover(match[1] ? Number(match[1]) : 0);
  return res.status(code).json(body);
};
