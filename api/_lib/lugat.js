'use strict';
/* Lug'at testi (/lugat/<kod>) natijalari. api/progress.js ichidan chaqiriladi
   (alohida funksiya ochilmaydi).

   O'quvchi o'zining progress kodi bilan kiradi (o'sha maxfiy kod), login yo'q:
   GET  /api/progress?lugat=<kod>             -> { ism, s }          o'z holati (boshqa qurilmada davom etish uchun)
   POST /api/progress { lugat: <kod>, gen, l1, l2, pos, fast, ms } -> { ok }   har ekrandan keyin
   POST /api/progress { lugat: <kod>, reset: true } + PIN -> { ok, gen }   ustoz testni qayta boshlatadi (gen oshadi, javoblar tozalanadi)

   Faqat PIN bilan:
   GET  /api/progress?lugat_royxat=1          -> { items: [{ kod, ism, l1, l2, pos, fast, ms, boshlangan, yangilangan }] }

   Redis:  lugat  HASH  kod -> JSON { kod, l1, l2, pos, fast, ms, boshlangan, yangilangan }
     l1  406 belgi, har so'zga bitta: 1 to'g'ri, 0 xato, T tuzoq ma'no, - moslanmagan, . hali yetib bormagan
     l2  88 belgi, gapdagi so'z (xuddi shu belgilar)
   So'zlar tartibi lugat.html ichidagi ro'yxat bilan bir xil. */

const { redis } = require('./redis');
const { clientIp, today, send, checkPin } = require('./util');

const KOD_RE = /^[a-z0-9]{12,32}$/;
const L1_RE = /^[10T.\-]{406}$/;
const L2_RE = /^[10T.\-]{88}$/;
const LIMIT = 900, WINDOW = 600;   /* bitta IP: 10 daqiqada (bir xonadagi bir nechta o'quvchi bitta IP dan chiqadi) */

function parse(v) { try { return JSON.parse(v); } catch (e) { return null; } }

async function cheklov(req) {
  const key = 'lugatlim:' + clientIp(req);
  try {
    const n = Number(await redis('INCR', key)) || 0;
    if (n === 1) await redis('EXPIRE', key, WINDOW);
    return n <= LIMIT;
  } catch (e) { return true; }
}

/* Javob hech qachon yo'qolmaydi: yangi kelgan satrda '.' bo'lgan joyda eski belgi qoladi.
   (Eski qurilmadan kelgan orqada qolgan holat yangisini o'chirib yubormasligi uchun.) */
function birlashtir(eski, yangi) {
  if (!eski || eski.length !== yangi.length) return yangi;
  let out = '';
  for (let i = 0; i < yangi.length; i++) out += yangi[i] === '.' ? eski[i] : yangi[i];
  return out;
}

function butunSon(v, max) { v = Math.floor(Number(v)); return v >= 0 && v <= max ? v : 0; }

async function ismi(kod) {
  const o = parse(await redis('HGET', 'progress', kod));
  return o && o.d ? String(o.d.ism || '') : null;
}

/* true qaytarsa so'rov shu yerda hal bo'lgan. readBody: progress.js dagi o'quvchi (katta hajmga mos). */
async function lugat(req, res, readBody) {
  const q = req.query || {};

  if (req.method === 'GET' && q.lugat_royxat) {
    const auth = await checkPin(req);
    if (!auth.ok) { send(res, auth.locked ? 429 : 401, { error: auth.reason }); return true; }
    try {
      const flat = (await redis('HGETALL', 'lugat')) || [];
      const pr = (await redis('HGETALL', 'progress')) || [];
      const ism = {};
      for (let i = 0; i < pr.length; i += 2) { const o = parse(pr[i + 1]); if (o && o.d) ism[pr[i]] = o.d.ism || ''; }
      const items = [];
      for (let i = 0; i < flat.length; i += 2) {
        const o = parse(flat[i + 1]);
        if (o) items.push(Object.assign({ ism: ism[o.kod] || '' }, o));
      }
      items.sort((a, b) => a.ism.localeCompare(b.ism));
      send(res, 200, { items });
    } catch (e) { send(res, 500, { error: 'redis' }); }
    return true;
  }

  if (req.method === 'GET' && q.lugat) {
    const k = String(q.lugat);
    if (!KOD_RE.test(k)) { send(res, 400, { error: 'kod' }); return true; }
    if (!(await cheklov(req))) { send(res, 429, { error: 'Juda ko\'p so\'rov. Birozdan keyin urinib ko\'ring' }); return true; }
    try {
      const ism = await ismi(k);
      if (ism === null) { send(res, 404, { error: 'Havola noto\'g\'ri' }); return true; }
      send(res, 200, { ism, s: parse(await redis('HGET', 'lugat', k)) });
    } catch (e) { send(res, 500, { error: 'redis' }); }
    return true;
  }

  if (req.method === 'POST') {
    const b = await readBody(req);
    if (!b || b.lugat === undefined) { req.body = b; return false; }   /* progress.js davom ettiradi */
    const k = String(b.lugat || '');
    if (!KOD_RE.test(k)) { send(res, 400, { error: 'kod' }); return true; }
    if (b.reset) {                                   /* ustoz testni qayta boshlatadi: faqat PIN bilan */
      const auth = await checkPin(req);
      if (!auth.ok) { send(res, auth.locked ? 429 : 401, { error: auth.reason }); return true; }
      try {
        const eski = parse(await redis('HGET', 'lugat', k)) || {};
        const o = { kod: k, gen: butunSon(eski.gen, 1e6) + 1, l1: '.'.repeat(406), l2: '.'.repeat(88), pos: [0, 0, 0], fast: 0, ms: 0, boshlangan: '', yangilangan: today(), vaqt: new Date().toISOString() };
        await redis('HSET', 'lugat', k, JSON.stringify(o));
        send(res, 200, { ok: true, gen: o.gen });
      } catch (e) { send(res, 500, { error: 'redis' }); }
      return true;
    }
    if (!L1_RE.test(String(b.l1 || '')) || !L2_RE.test(String(b.l2 || ''))) { send(res, 400, { error: 'javoblar' }); return true; }
    if (!(await cheklov(req))) { send(res, 429, { error: 'Juda ko\'p so\'rov. Birozdan keyin urinib ko\'ring' }); return true; }
    try {
      if ((await ismi(k)) === null) { send(res, 404, { error: 'Havola noto\'g\'ri' }); return true; }
      const eski = parse(await redis('HGET', 'lugat', k)) || {};
      /* qayta boshlatilgandan keyin eski qurilmadan kelgan javoblar qabul qilinmaydi */
      if (butunSon(b.gen, 1e6) < butunSon(eski.gen, 1e6)) { send(res, 200, { ok: true, stale: true, gen: eski.gen }); return true; }
      const pos = [0, 1, 2].map(i => Math.max(butunSon((b.pos || [])[i], 200), butunSon((eski.pos || [])[i], 200)));
      const o = {
        kod: k,
        gen: butunSon(eski.gen, 1e6),
        l1: birlashtir(eski.l1, b.l1),
        l2: birlashtir(eski.l2, b.l2),
        pos,
        fast: Math.max(butunSon(b.fast, 500), butunSon(eski.fast, 500)),
        ms: Math.max(butunSon(b.ms, 36e6), butunSon(eski.ms, 36e6)),
        boshlangan: eski.boshlangan || today(),
        yangilangan: today(),
        vaqt: new Date().toISOString()
      };
      await redis('HSET', 'lugat', k, JSON.stringify(o));
      send(res, 200, { ok: true });
    } catch (e) { send(res, 500, { error: 'redis' }); }
    return true;
  }

  return false;
}

module.exports = { lugat, birlashtir };
