'use strict';
/* Holat testlari va shogird profili (Shogirdlar bo'limi, /shogirdlar).

   Ochiq:
   GET  /api/holat?royxat=1                 -> testlar ro'yxati
   GET  /api/holat?profil=1                 -> profil maydonlari
   GET  /api/holat?sid=..                   -> {ism} (telefonda saqlangan kirish hali amaldami)
   GET  /api/holat?d=shogirdlik&n=1         -> test savollari (bo'lim nomlarisiz)
   POST /api/holat {amal:'royxat', p:{...}} -> profil yaratish yoki yangilash (telefon raqami bo'yicha) -> {sid, ism}
   POST /api/holat {amal:'kirish', tel}     -> boshqa telefondan kirish -> {sid, ism}
   POST /api/holat {d, n, sid, j}           -> test javobini saqlash

   Temperament testi (2-dars o'rtasida, /shogirdlar/temperament):
   GET  /api/holat?temperament=1                     -> 40 gap, jihatlar, turlar
   POST /api/holat {amal:'temperament', sid, j}      -> hisoblab saqlash -> {profil, tur}
   POST /api/holat {amal:'tfikr', sid, f, izoh}      -> "natijangizga qo'shilasizmi?" javobi

   Faqat PIN bilan (x-admin-pin):
   GET    /api/holat?d=..&n=..&natija=1     -> javoblar (profili bilan), ballar, variantlar sanog'i
   GET    /api/holat?shogirdlar=1           -> barcha profillar
   DELETE /api/holat?d=..&n=..&id=..        -> bitta javobni o'chirish
   DELETE /api/holat?sid=..                 -> shogird profilini o'chirish
   GET    /api/holat?temperament=1&natija=1 -> temperament natijalari (profili bilan)
   DELETE /api/holat?tsid=..                -> bitta temperament natijasini o'chirish

   Redis:
     shogird        HASH  sid -> JSON {sid, at, ...profil}
     shogirdtel     HASH  tel (9 raqam) -> sid
     holat:{d}:{n}  HASH  id  -> JSON {id, at, kun, sid, ism, j, ball}
       j = { "<savol 1..>": { "<qism 0..>": javob } }
       matn -> string, royxat -> [string], jadval -> [[string]], foiz -> {nom: string}, variant -> 0..3,
       matritsa -> [0..3, ...] (har qator uchun); ball = variantlar yig'indisi, odat = matritsa yig'indisi
     temperament    HASH  sid -> JSON {sid, ism, at, kun, j:[40 ta 1..5, GAPLAR tartibida], profil:[10], tur:{..}, f, izoh, avval} */

const crypto = require('crypto');
const { configured, redis, pipeline } = require('./_lib/redis');
const { clientIp, today, readJson, send, checkPin } = require('./_lib/util');
const { PROFIL, topTest, ochiq, royxat } = require('./_holat/testlar');
const TM = require('./_holat/temperament');
const TFIKR = ['Ha, aynan men', 'Qisman', "Yo'q, men boshqacha"];

const LIMIT = 30;    /* bitta IP dan ... (darsda hamma bitta Wi-Fi dan kirishi mumkin) */
const WINDOW = 600;  /* ... 10 daqiqada (ro'yxat + kirish + test) */
const TLIMIT = 120;  /* temperament: saqlash + fikr, butun guruh bitta IP dan */
const key = (d, n) => 'holat:' + d + ':' + n;

function clean(s, max) {
  return String(s == null ? '' : s)
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}
function parse(v) { try { return JSON.parse(v); } catch (e) { return null; } }

/* +998 90 123 45 67 -> 901234567 */
function telTozala(t) {
  const r = String(t || '').replace(/\D/g, '');
  const x = r.length === 12 && r.indexOf('998') === 0 ? r.slice(3) : r;
  return /^\d{9}$/.test(x) ? x : '';
}

function profilTekshir(pXom) {
  const p = pXom && typeof pXom === 'object' ? pXom : {};
  const out = {};
  for (const f of PROFIL) {
    let v = p[f.k];
    if (f.tur === 'tel') {
      v = telTozala(v);
      if (!v) return { xato: "Telefon raqamini to'liq yozing (9 ta raqam)" };
    } else if (f.tur === 'son') {
      const s = String(v == null ? '' : v).trim();
      if (s === '') { if (f.majburiy) return { xato: f.s + ': yozing' }; v = ''; }
      else {
        const x = Number(s);
        if (!Number.isInteger(x) || x < f.min || x > f.max) return { xato: f.s + ": to'g'ri son yozing" };
        v = x;
      }
    } else if (f.tur === 'variant') {
      v = String(v || '');
      if (f.v.indexOf(v) < 0) { if (f.majburiy) return { xato: f.s + ': bittasini belgilang' }; v = ''; }
    } else {
      v = clean(v, f.max || 200);
      if (f.k === 'ism') v = v.replace(/\n/g, ' ');
      if (f.majburiy && v.length < 2) return { xato: f.s.replace(/[:?].*$/, '') + ': yozing' };
      if (f.minSoz && v.split(/\s+/).filter(Boolean).length < f.minSoz) {
        return { xato: f.s.replace(/[:?].*$/, '') + ": kamida " + f.minSoz + " ta so'z yozing" };
      }
    }
    out[f.k] = v;
  }
  return { p: out };
}

/* Javoblarni test tuzilishiga qarab tekshiradi va tozalaydi. Xato bo'lsa {xato}. */
function tekshir(t, jXom) {
  const j = {};
  let ball = 0;
  let odat = 0;
  const jx = jXom && typeof jXom === 'object' ? jXom : {};
  for (let si = 0; si < t.savollar.length; si++) {
    const s = t.savollar[si];
    const kirdi = jx[si + 1] && typeof jx[si + 1] === 'object' ? jx[si + 1] : {};
    const chiq = {};
    for (let qi = 0; qi < s.qismlar.length; qi++) {
      const q = s.qismlar[qi];
      const v = kirdi[qi];
      if (q.tur === 'matn') chiq[qi] = clean(v, 800);
      else if (q.tur === 'royxat') {
        const a = Array.isArray(v) ? v : [];
        chiq[qi] = Array.from({ length: q.q }, (_, i) => clean(a[i], 200).replace(/\n/g, ' '));
      } else if (q.tur === 'jadval') {
        const a = Array.isArray(v) ? v : [];
        chiq[qi] = Array.from({ length: q.q }, (_, i) => {
          const r = Array.isArray(a[i]) ? a[i] : [];
          return q.u.map((_, k) => clean(r[k], 250).replace(/\n/g, ' '));
        });
      } else if (q.tur === 'foiz') {
        const o = v && typeof v === 'object' ? v : {};
        const r = {};
        q.m.forEach(m => { r[m] = clean(o[m], 20).replace(/\n/g, ' '); });
        chiq[qi] = r;
      } else if (q.tur === 'variant') {
        const x = Number(v);
        if (!Number.isInteger(x) || x < 0 || x >= q.v.length) return { xato: (si + 1) + '-savolda bitta variantni belgilang' };
        chiq[qi] = x;
        if (q.ball !== false) ball += x;
      } else if (q.tur === 'matritsa') {
        const a = Array.isArray(v) ? v : [];
        const r = [];
        for (let k = 0; k < q.r.length; k++) {
          const x = Number(a[k]);
          if (!Number.isInteger(x) || x < 0 || x >= q.v.length) return { xato: (si + 1) + "-savolda har bir qatorni belgilang" };
          r.push(x);
          odat += x;
        }
        chiq[qi] = r;
      }
    }
    j[si + 1] = chiq;
  }
  return { j, ball, odat };
}

/* Ustoz uchun: test (bo'lim nomlari bilan) va variantlar sanog'i */
function xulosa(t, javoblar) {
  const savollar = t.savollar.map((s, si) => ({
    raqam: si + 1,
    bolim: s.bolim,
    qismlar: s.qismlar.map((q, qi) => {
      const o = { tur: q.tur, s: q.s };
      if (q.v) {
        o.v = q.v;
        o.sanoq = q.v.map(() => 0);
        javoblar.forEach(a => {
          const x = a.j && a.j[si + 1] ? a.j[si + 1][qi] : null;
          if (Number.isInteger(x) && o.sanoq[x] != null) o.sanoq[x]++;
        });
      }
      if (q.tur === 'matritsa') {
        o.r = q.r;
        o.v = q.v;
        o.sanoqlar = q.r.map((_, k) => {
          const c = q.v.map(() => 0);
          javoblar.forEach(a => {
            const row = a.j && a.j[si + 1] ? a.j[si + 1][qi] : null;
            const x = Array.isArray(row) ? row[k] : null;
            if (Number.isInteger(x) && c[x] != null) c[x]++;
          });
          return c;
        });
      }
      if (q.ball === false) o.ball = false;
      if (q.y) o.y = q.y;
      if (q.u) o.u = q.u;
      if (q.m) o.m = q.m;
      if (q.q) o.q = q.q;
      return o;
    })
  }));
  const qismlar = [].concat(...t.savollar.map(s => s.qismlar));
  const maks = qismlar.filter(q => q.tur === 'variant' && q.ball !== false).length * 3;
  const odatMaks = qismlar.filter(q => q.tur === 'matritsa').reduce((n, q) => n + q.r.length * (q.v.length - 1), 0);
  return { savollar, maks, odatMaks };
}

async function cheklov(req, tm) {
  const lk = (tm ? 'tmlim:' : 'holatlim:') + clientIp(req);
  const [c] = await pipeline([['INCR', lk], ['EXPIRE', lk, WINDOW]]);
  return Number(c) > (tm ? TLIMIT : LIMIT);
}

/* 40 ta javob: massiv yoki {indeks: qiymat}. GAPLAR tartibida qaytaradi */
function tmTekshir(jXom) {
  const jx = jXom && typeof jXom === 'object' ? jXom : {};
  const j = [];
  for (let i = 0; i < TM.GAPLAR.length; i++) {
    const x = Number(jx[i]);
    if (!Number.isInteger(x) || x < 1 || x > 5) return { xato: 'Hamma gapga javob bering (' + (TM.TARTIB.indexOf(i) + 1) + '-gap bo\'sh)' };
    j.push(x);
  }
  return { j };
}

async function profillar() {
  const flat = (await redis('HGETALL', 'shogird')) || [];
  const o = {};
  for (let i = 1; i < flat.length; i += 2) { const p = parse(flat[i]); if (p && p.sid) o[p.sid] = p; }
  return o;
}

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const qp = k => url.searchParams.get(k);
  const d = String(qp('d') || 'shogirdlik');
  const n = parseInt(qp('n') || '1', 10);

  if (req.method === 'GET' && qp('royxat')) return send(res, 200, { testlar: royxat() });
  if (req.method === 'GET' && qp('temperament') && !qp('natija')) return send(res, 200, TM.ochiq());
  if (req.method === 'GET' && qp('profil')) return send(res, 200, { maydonlar: PROFIL });
  if (req.method === 'GET' && !qp('natija') && !qp('shogirdlar') && !qp('sid')) {
    const t = ochiq(d, n);
    if (!t) return send(res, 404, { error: 'Test topilmadi' });
    return send(res, 200, t);
  }

  if (!configured()) return send(res, 503, { error: 'Baza ulanmagan' });

  if (req.method === 'GET' && qp('sid')) {
    try {
      const p = parse(await redis('HGET', 'shogird', String(qp('sid')).slice(0, 40)));
      if (!p) return send(res, 404, { error: 'topilmadi' });
      return send(res, 200, { sid: p.sid, ism: p.ism });
    } catch (e) { return send(res, 500, { error: 'redis' }); }
  }

  if (req.method === 'GET' || req.method === 'DELETE') {
    const auth = await checkPin(req);
    if (!auth.ok) return send(res, auth.locked ? 429 : 401, { error: auth.reason });

    if (req.method === 'DELETE' && qp('tsid')) {
      try { await redis('HDEL', 'temperament', String(qp('tsid'))); return send(res, 200, { ok: true }); }
      catch (e) { return send(res, 500, { error: 'redis' }); }
    }

    if (req.method === 'DELETE' && qp('sid')) {
      /* profilni o'chirish (javoblari o'z joyida qoladi) */
      try {
        const sid = String(qp('sid'));
        const p = parse(await redis('HGET', 'shogird', sid));
        const cmds = [['HDEL', 'shogird', sid]];
        if (p && p.tel) cmds.push(['HDEL', 'shogirdtel', p.tel]);
        await pipeline(cmds);
        return send(res, 200, { ok: true });
      } catch (e) { return send(res, 500, { error: 'redis' }); }
    }

    if (req.method === 'DELETE') {
      const id = String(qp('id') || '');
      if (!id) return send(res, 400, { error: 'id' });
      try { await redis('HDEL', key(d, n), id); return send(res, 200, { ok: true }); }
      catch (e) { return send(res, 500, { error: 'redis' }); }
    }

    try {
      const P = await profillar();
      if (qp('shogirdlar')) {
        return send(res, 200, { maydonlar: PROFIL, shogirdlar: Object.values(P).sort((a, b) => a.at - b.at) });
      }
      if (qp('temperament')) {
        const flat = (await redis('HGETALL', 'temperament')) || [];
        const natijalar = [];
        for (let i = 1; i < flat.length; i += 2) {
          const a = parse(flat[i]);
          if (!a || !a.sid) continue;
          if (P[a.sid]) { a.p = P[a.sid]; a.ism = a.p.ism; }
          natijalar.push(a);
        }
        natijalar.sort((a, b) => a.at - b.at);
        return send(res, 200, { jihatlar: TM.JIHATLAR, turlar: TM.TURLAR, fikrlar: TFIKR, soni: natijalar.length, natijalar });
      }
      const f = topTest(d, n);
      if (!f) return send(res, 404, { error: 'Test topilmadi' });
      const flat = (await redis('HGETALL', key(d, n))) || [];
      const javoblar = [];
      for (let i = 1; i < flat.length; i += 2) {
        const a = parse(flat[i]);
        if (!a || !a.id) continue;
        if (a.sid && P[a.sid]) { a.p = P[a.sid]; a.ism = a.p.ism; }
        javoblar.push(a);
      }
      javoblar.sort((a, b) => a.at - b.at);
      return send(res, 200, Object.assign({ d, n, dastur: f.dastur.nom, nom: f.t.nom, mavzu: f.t.mavzu, soni: javoblar.length, maydonlar: PROFIL, javoblar }, xulosa(f.t, javoblar)));
    } catch (e) { return send(res, 500, { error: 'redis' }); }
  }

  if (req.method !== 'POST') return send(res, 405, { error: 'method' });

  const b = await readJson(req);
  if (b.website) return send(res, 200, { ok: true });   /* bot to'ldirgan yashirin maydon */
  try {
    const tm = b.amal === 'temperament' || b.amal === 'tfikr';
    if (await cheklov(req, tm)) return send(res, 429, { error: "Juda ko'p urinish. 10 daqiqadan keyin qayta urinib ko'ring" });

    if (tm) {
      const p = parse(await redis('HGET', 'shogird', String(b.sid || '').slice(0, 40)));
      if (!p) return send(res, 401, { error: 'Avval ism va telefon raqamingiz bilan kiring' });
      if (b.amal === 'temperament') {
        const r = tmTekshir(b.j);
        if (r.xato) return send(res, 400, { error: r.xato });
        const { profil, tur } = TM.hisobla(r.j);
        const eski = parse(await redis('HGET', 'temperament', p.sid));
        const rec = { sid: p.sid, ism: p.ism, at: Date.now(), kun: today(), j: r.j, profil, tur };
        if (eski) rec.avval = { at: eski.at, kun: eski.kun, profil: eski.profil, tur: eski.tur, f: eski.f };
        await redis('HSET', 'temperament', p.sid, JSON.stringify(rec));
        return send(res, 200, { profil, tur, at: rec.at });
      }
      const rec = parse(await redis('HGET', 'temperament', p.sid));
      if (!rec) return send(res, 404, { error: 'Avval testni yakunlang' });
      const f = Number(b.f);
      if (!Number.isInteger(f) || f < 0 || f >= TFIKR.length) return send(res, 400, { error: 'Bitta variantni belgilang' });
      rec.f = f;
      rec.izoh = clean(b.izoh, 600);
      await redis('HSET', 'temperament', p.sid, JSON.stringify(rec));
      return send(res, 200, { ok: true });
    }

    if (b.amal === 'royxat') {
      const r = profilTekshir(b.p);
      if (r.xato) return send(res, 400, { error: r.xato });
      const eski = await redis('HGET', 'shogirdtel', r.p.tel);
      const sid = eski || crypto.randomBytes(12).toString('hex');
      const avval = eski ? parse(await redis('HGET', 'shogird', sid)) : null;
      const p = Object.assign({ sid, at: avval ? avval.at : Date.now() }, r.p, { yangilandi: Date.now() });
      await pipeline([['HSET', 'shogird', sid, JSON.stringify(p)], ['HSET', 'shogirdtel', p.tel, sid]]);
      return send(res, 200, { sid, ism: p.ism });
    }

    if (b.amal === 'kirish') {
      const tel = telTozala(b.tel);
      if (!tel) return send(res, 400, { error: "Telefon raqamini to'liq yozing (9 ta raqam)" });
      const sid = await redis('HGET', 'shogirdtel', tel);
      const p = sid ? parse(await redis('HGET', 'shogird', sid)) : null;
      if (!p) return send(res, 404, { error: "Bu raqam bilan hali ro'yxatdan o'tilmagan. Birinchi marta kirayotgan bo'lsangiz, ro'yxatdan o'ting" });
      return send(res, 200, { sid: p.sid, ism: p.ism });
    }

    const bd = String(b.d || '');
    const bn = parseInt(b.n, 10);
    const f = topTest(bd, bn);
    if (!f) return send(res, 404, { error: 'Test topilmadi' });
    const p = parse(await redis('HGET', 'shogird', String(b.sid || '').slice(0, 40)));
    if (!p) return send(res, 401, { error: 'Avval ism va telefon raqamingiz bilan kiring' });
    const r = tekshir(f.t, b.j);
    if (r.xato) return send(res, 400, { error: r.xato });
    const at = Date.now();
    const id = at.toString(36) + Math.random().toString(36).slice(2, 6);
    await redis('HSET', key(bd, bn), id, JSON.stringify({ id, at, kun: today(), sid: p.sid, ism: p.ism, j: r.j, ball: r.ball, odat: r.odat }));
    return send(res, 200, { ok: true });
  } catch (e) { return send(res, 500, { error: "Saqlab bo'lmadi, qayta urinib ko'ring" }); }
};

module.exports.tekshir = tekshir;
module.exports.profilTekshir = profilTekshir;
module.exports.tmTekshir = tmTekshir;
