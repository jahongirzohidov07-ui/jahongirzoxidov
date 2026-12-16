'use strict';
/* O'quvchining shaxsiy progress sahifasi (/progress/<kod>).

   Ochiq (faqat kodni bilgan odam):
   GET  /api/progress?k=<kod>            -> { ism, yangilangan, d }

   Faqat PIN bilan (x-admin-pin):
   GET    /api/progress?royxat=1         -> { items: [{ kod, ism, yangilangan }] }
   POST   /api/progress { kod?, d }      -> saqlash; kod berilmasa yangisi yaratiladi -> { kod }
   DELETE /api/progress?k=<kod>          -> o'chirish

   Lug'at testi natijalari ham shu yerdan (?lugat=..., ?lugat_royxat=1, POST { lugat }): api/_lib/lugat.js

   Redis:
     progress   HASH  kod -> JSON { kod, at, yangilangan, d }
       d = sahifa ma'lumoti (ism, maqsad, xulosa, yol, konikma, kunlar, grafik, hafta,
           xatolar, feedback, mock, belgilar). Tuzilishi progress.html boshidagi izohda.

   O'quvchi ma'lumoti faqat bazada turadi: repozitoriy ochiq, shuning uchun kodga yozilmaydi. */

const crypto = require('crypto');
const { configured, redis } = require('./_lib/redis');
const { clientIp, today, send, checkPin } = require('./_lib/util');
const { lugat } = require('./_lib/lugat');

const KOD_RE = /^[a-z0-9]{12,32}$/;
const MAX = 120 * 1024;   /* bitta o'quvchi ma'lumoti, bayt */
const LIMIT = 60;         /* bitta IP dan ... */
const WINDOW = 600;       /* ... 10 daqiqada (kodni taxmin qilishga qarshi) */

function parse(v) { try { return JSON.parse(v); } catch (e) { return null; } }
function yangiKod() { return crypto.randomBytes(9).toString('hex'); }   /* 18 belgi, 72 bit */

/* util.readJson 4 KB bilan cheklangan; bu yerda feedback arxivi kattaroq bo'ladi */
function readBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if (typeof req.body === 'string') return Promise.resolve(parse(req.body) || {});
  return new Promise(resolve => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > MAX * 2) req.destroy(); });
    req.on('end', () => resolve(parse(data || '{}') || {}));
    req.on('error', () => resolve({}));
  });
}

async function cheklov(req) {
  const key = 'progresslim:' + clientIp(req);
  try {
    const n = Number(await redis('INCR', key)) || 0;
    if (n === 1) await redis('EXPIRE', key, WINDOW);
    return n <= LIMIT;
  } catch (e) { return true; }
}

module.exports = async (req, res) => {
  if (!configured()) return send(res, 503, { error: 'Baza ulanmagan' });
  const q = req.query || {};

  /* Lug'at testi (/lugat/<kod>) natijalari shu funksiya orqali o'tadi: api/_lib/lugat.js */
  if (q.lugat || q.lugat_royxat || req.method === 'POST') {
    if (await lugat(req, res, readBody)) return;
  }

  if (req.method === 'GET') {
    if (q.royxat) {
      const auth = await checkPin(req);
      if (!auth.ok) return send(res, auth.locked ? 429 : 401, { error: auth.reason });
      try {
        const flat = (await redis('HGETALL', 'progress')) || [];
        const items = [];
        for (let i = 0; i < flat.length; i += 2) {
          const o = parse(flat[i + 1]);
          if (o) items.push({ kod: o.kod, ism: (o.d && o.d.ism) || '', yangilangan: o.yangilangan || '' });
        }
        items.sort((a, b) => a.ism.localeCompare(b.ism));
        return send(res, 200, { items });
      } catch (e) { return send(res, 500, { error: 'redis' }); }
    }
    const k = String(q.k || '');
    if (!KOD_RE.test(k)) return send(res, 400, { error: 'kod' });
    if (!(await cheklov(req))) return send(res, 429, { error: 'Juda ko\'p so\'rov. Birozdan keyin urinib ko\'ring' });
    try {
      const o = parse(await redis('HGET', 'progress', k));
      if (!o || !o.d) return send(res, 404, { error: 'Sahifa topilmadi' });
      return send(res, 200, { ism: o.d.ism || '', yangilangan: o.yangilangan || '', d: o.d });
    } catch (e) { return send(res, 500, { error: 'redis' }); }
  }

  if (req.method === 'POST') {
    const auth = await checkPin(req);
    if (!auth.ok) return send(res, auth.locked ? 429 : 401, { error: auth.reason });
    const b = await readBody(req);
    const d = b.d;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return send(res, 400, { error: 'd' });
    if (typeof d.ism !== 'string' || !d.ism.trim()) return send(res, 400, { error: 'ism' });
    let kod = String(b.kod || '');
    if (kod && !KOD_RE.test(kod)) return send(res, 400, { error: 'kod' });
    try {
      let at = today();
      if (kod) {
        const eski = parse(await redis('HGET', 'progress', kod));
        if (!eski) return send(res, 404, { error: 'Bunday kod yo\'q' });
        at = eski.at || at;
      } else {
        kod = yangiKod();
      }
      const json = JSON.stringify({ kod, at, yangilangan: today(), d });
      if (Buffer.byteLength(json) > MAX) return send(res, 413, { error: 'Ma\'lumot juda katta' });
      await redis('HSET', 'progress', kod, json);
      return send(res, 200, { kod });
    } catch (e) { return send(res, 500, { error: 'redis' }); }
  }

  if (req.method === 'DELETE') {
    const auth = await checkPin(req);
    if (!auth.ok) return send(res, auth.locked ? 429 : 401, { error: auth.reason });
    const k = String(q.k || '');
    if (!KOD_RE.test(k)) return send(res, 400, { error: 'kod' });
    try {
      await redis('HDEL', 'progress', k);
      return send(res, 200, { ok: true });
    } catch (e) { return send(res, 500, { error: 'redis' }); }
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return send(res, 405, { error: 'method' });
};
