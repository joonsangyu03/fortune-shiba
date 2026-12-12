// 포춘시바 광장 API — 사용자별 닉네임·파트너·물고기·수족관을 Vercel Blob에 저장
const { put, list } = require('@vercel/blob');
const crypto = require('crypto');

const ID = /^[a-z0-9]{8,32}$/;
const KEY = /^[a-z0-9_]{2,16}$/;
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const num = (v, a, b) => { const n = Number(v); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : a; };
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex');

async function readUser(blob) {
  try { const r = await fetch(`${blob.url}?v=${Date.parse(blob.uploadedAt)}`); return r.ok ? await r.json() : null; } catch (e) { return null; }
}
function publicView(u) { if (!u) return null; const { key, ...rest } = u; return rest; }

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') {
      const { blobs } = await list({ prefix: 'u/', limit: 500 });
      blobs.sort((a, b) => Date.parse(b.uploadedAt) - Date.parse(a.uploadedAt));
      const id = String(req.query.id || '');
      const pick = ID.test(id) ? blobs.filter(b => b.pathname === `u/${id}.json`) : blobs.slice(0, 40);
      const users = (await Promise.all(pick.map(readUser))).filter(Boolean).map(publicView);
      return res.status(200).json({ users, total: blobs.length, now: Date.now() });
    }
    if (req.method === 'POST') {
      const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const id = String(b.id || ''), secret = String(b.secret || '');
      if (!ID.test(id) || secret.length < 16 || secret.length > 128) return res.status(400).json({ error: 'bad id' });
      const key = hash(secret);
      const { blobs } = await list({ prefix: `u/${id}.json`, limit: 1 });
      const prev = blobs[0] ? await readUser(blobs[0]) : null;
      if (prev && prev.key && prev.key !== key) return res.status(403).json({ error: 'not yours' });
      const fish = {};
      Object.entries(b.fish || {}).slice(0, 40).forEach(([k, v]) => { if (KEY.test(k)) fish[k] = { n: num(v && v.n, 0, 9999), best: num(v && v.best, 0, 999) }; });
      const items = (Array.isArray(b.aqua && b.aqua.items) ? b.aqua.items : []).slice(0, 40)
        .filter(it => it && KEY.test(String(it.k))).map(it => ({ k: String(it.k), x: num(it.x, 0, 100), y: num(it.y, 0, 100), s: num(it.s || 1, .5, 2) }));
      const user = {
        id, key,
        name: clean(b.name, 12) || '손님',
        partner: b.partner === 'miho' ? 'miho' : 'maru',
        color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#ff6b4a',
        skin: /^(base|street|summer|cyber|halloween|xmas|witch)$/.test(String(b.skin)) ? b.skin : 'base',
        title: clean(b.title, 20),
        fish,
        aqua: { theme: KEY.test(String(b.aqua && b.aqua.theme)) ? b.aqua.theme : 'clear', items },
        likes: prev ? num(prev.likes, 0, 1e6) : 0,
        created: prev ? prev.created : Date.now(),
        seen: Date.now()
      };
      await put(`u/${id}.json`, JSON.stringify(user), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });
      return res.status(200).json({ ok: true, user: publicView(user) });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    return res.status(500).json({ error: 'server', detail: String(e && e.message || e).slice(0, 120) });
  }
};
