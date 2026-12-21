'use strict';
/* Boshqaruv paneli uchun statistika. Faqat PIN bilan (x-admin-pin sarlavhasi).
   GET /api/stats -> { views: {folio: n}, daily: {YYYY-MM-DD: n}, total, today,
                       manba: { tashrif: {jami, d30}, oqish: {jami, d30}, nomlar },
                       voronka: { ielts: { qadamlar, nomlar, jami, manba, bugun, post, joy, tugma, tugmalar, savol, savollar } } }
   POST /api/stats {joy: 'ielts', jami: 10, bosh: 6} -> taklif sahifasidagi bo'sh joylarni saqlaydi
   GET /api/stats?chuq=hammasi     -> har insho bo'yicha o'qish chuqurligi xulosasi
   GET /api/stats?chuq=14[&ver=..] -> bitta insho, har bo'lak: yetdi / o'qidi / to'xtadi
   GET /api/stats?itest=royxat      -> bepul grammatika testining oxirgi 200 natijasi va savollar (javoblari bilan) */

const { configured, redis, pipeline, hashToObj } = require('./_lib/redis');
const { today, send, checkPin, readJson } = require('./_lib/util');
const { NOMLAR } = require('./_lib/manba');
const { insholar, birInsho, yigindi } = require('./_lib/chuqur');
const { VORONKALAR, HARAKAT, QADAM_NOMI, TUGMALAR, SAVOLLAR, JOY_ASL, joyQiymat } = require('./_lib/voronka');
const itest = require('./_lib/itest');

/* Oxirgi 30 kun (Toshkent vaqti), bugun ham kiradi */
function kunlar() {
  const out = [];
  for (let i = 0; i < 30; i++) out.push(new Date(Date.now() + 5 * 3600 * 1000 - i * 86400000).toISOString().slice(0, 10));
  return out;
}
function qosh(a, b) { Object.keys(b).forEach(k => { a[k] = (a[k] || 0) + b[k]; }); return a; }

/* ---------- O'qish chuqurligi (_lib/chuqur.js) ---------- */

/* Eng ko'p o'quvchi to'xtagan bo'lak */
function engKopToxtash(toxtadi) {
  let at = -1, soni = 0;
  toxtadi.forEach((v, j) => { if (v > soni) { soni = v; at = j; } });
  return { at, soni };
}

/* Har insho joriy versiyasi bo'yicha qisqa xulosa */
async function chuqUmumiy() {
  const list = Object.keys(insholar()).map(f => birInsho(f));
  const r = list.length ? await pipeline(list.map(e => ['HGETALL', 'chuq:' + e.folio + ':' + e.ver])) : [];
  return {
    insholar: list.map((e, i) => {
      const y = yigindi(r[i], e.units.length);
      const t = engKopToxtash(y.toxtadi);
      return {
        folio: e.folio, raqam: e.raqam, title: e.title, date: e.date, n: e.units.length,
        R: y.R, chuqur: y.chuqur, oxirigaYetdi: y.oxirigaYetdi, oxiriniOqidi: y.oxiriniOqidi,
        secMed: y.secMed, toxtash: t.at, toxtashSoni: t.soni
      };
    })
  };
}

/* Bitta insho: har bo'lak bo'yicha. ver berilmasa joriy versiya. */
async function chuqBatafsil(folio, verQ) {
  const e = birInsho(folio);
  if (!e) return null;
  const [metaFlat] = await pipeline([['HGETALL', 'chuqv:' + folio]]);
  const meta = {};
  if (Array.isArray(metaFlat)) {
    for (let i = 0; i < metaFlat.length; i += 2) {
      try { meta[metaFlat[i]] = JSON.parse(metaFlat[i + 1]); } catch (err) { /* buzuq yozuv */ }
    }
  }
  const vers = Object.keys(meta);
  if (vers.indexOf(e.ver) < 0) vers.push(e.ver);
  const ver = verQ && vers.indexOf(verQ) >= 0 ? verQ : e.ver;
  const units = ver === e.ver ? e.units : ((meta[ver] && meta[ver].u) || []).map(([t, w, s]) => ({ t, w, s }));
  const r = await pipeline([['HGETALL', 'chuq:' + folio + ':' + ver]].concat(vers.map(v => ['HLEN', 'chuq:' + folio + ':' + v])));
  const y = yigindi(r[0], units.length);
  const versiyalar = vers.map((v, i) => ({ ver: v, d: (meta[v] && meta[v].d) || null, R: Number(r[1 + i]) || 0, joriy: v === e.ver }))
    .sort((a, b) => (b.joriy - a.joriy) || String(b.d || '').localeCompare(String(a.d || '')));
  return Object.assign({ folio, raqam: e.raqam, title: e.title, ver, joriy: ver === e.ver, n: units.length, units, versiyalar, nomlar: NOMLAR }, y);
}

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') return send(res, 405, { error: 'method' });
  if (!configured()) return send(res, 503, { error: 'Baza ulanmagan' });

  const auth = await checkPin(req);
  if (!auth.ok) return send(res, auth.locked ? 429 : 401, { error: auth.reason });

  /* Bo'sh joylar sonini o'zgartirish (taklif sahifasining 4 joyida ko'rinadi) */
  if (req.method === 'POST') {
    const b = await readJson(req);
    const jnom = String(b.joy || '');
    if (!Object.prototype.hasOwnProperty.call(JOY_ASL, jnom)) return send(res, 400, { error: 'joy' });
    const jami = Number(b.jami), bosh = Number(b.bosh);
    if (!Number.isInteger(jami) || jami < 1 || jami > 100 || !Number.isInteger(bosh) || bosh < 0 || bosh > jami) {
      return send(res, 400, { error: "Bo'sh joy 0 dan jami o'ringacha, jami 1 dan 100 gacha bo'lsin" });
    }
    try {
      await redis('HSET', 'joy:' + jnom, 'jami', jami, 'bosh', bosh);
      return send(res, 200, { ok: true, joy: { jami, bosh } });
    } catch (e) {
      return send(res, 500, { error: 'redis' });
    }
  }

  const q = req.query || {};
  /* Test natijalari: odam Telegramda kodni yuborganda shu yerdan topiladi */
  if (q.itest !== undefined) {
    try {
      const kodlar = (await redis('LRANGE', 'itest:royxat', 0, 199)) || [];
      const r = kodlar.length ? await pipeline(kodlar.map(k => ['GET', 'itest:' + k])) : [];
      const natijalar = [];
      r.forEach(x => { try { if (x) natijalar.push(JSON.parse(x)); } catch (e) { /* buzuq yozuv */ } });
      return send(res, 200, {
        ver: itest.VER, natijalar, qismlar: itest.QISMLAR, mavzular: itest.MAVZULAR, darajalar: itest.DARAJALAR, sabablar: itest.SABABLAR,
        savollar: itest.SAVOLLAR.map(s => ({ id: s.id, qism: s.qism, mavzu: s.mavzu, gap: s.gap, variantlar: s.variantlar, togri: s.togri }))
      });
    } catch (e) {
      return send(res, 500, { error: 'redis' });
    }
  }
  if (q.chuq !== undefined) {
    try {
      const folio = String(q.chuq);
      if (folio === 'hammasi') return send(res, 200, await chuqUmumiy());
      const d = await chuqBatafsil(folio, String(q.ver || ''));
      return send(res, d ? 200 : 404, d || { error: 'insho' });
    } catch (e) {
      return send(res, 500, { error: 'redis' });
    }
  }

  try {
    const days = kunlar();
    const cmds = [['HGETALL', 'views'], ['HGETALL', 'daily'], ['HGETALL', 'src:tashrif'], ['HGETALL', 'src:oqish']];
    days.forEach(d => { cmds.push(['HGETALL', 'src:tashrif:' + d]); cmds.push(['HGETALL', 'src:oqish:' + d]); });
    const vnomlar = Object.keys(VORONKALAR);
    const vBosh = cmds.length;
    const VQ = 7; /* har voronka uchun so'rovlar soni */
    vnomlar.forEach(n => {
      cmds.push(['HGETALL', 'vor:' + n]);
      cmds.push(['HGETALL', 'vor:' + n + ':src']);
      cmds.push(['HGETALL', 'vor:' + n + ':' + today()]);
      cmds.push(['HGETALL', 'vor:' + n + ':post']);
      cmds.push(['HGETALL', 'joy:' + n]);
      cmds.push(['HGETALL', 'vor:' + n + ':tugma']);
      cmds.push(['HGETALL', 'vor:' + n + ':savol']);
    });
    const r = await pipeline(cmds);
    const voronka = {};
    vnomlar.forEach((n, i) => {
      const k = vBosh + i * VQ;
      voronka[n] = {
        qadamlar: VORONKALAR[n], nomlar: QADAM_NOMI, harakat: HARAKAT[n] || {},
        jami: hashToObj(r[k]), manba: hashToObj(r[k + 1]), bugun: hashToObj(r[k + 2]), post: hashToObj(r[k + 3]),
        joy: Object.prototype.hasOwnProperty.call(JOY_ASL, n) ? joyQiymat(n, hashToObj(r[k + 4])) : null,
        tugma: hashToObj(r[k + 5]), tugmalar: TUGMALAR[n] || {},
        savol: hashToObj(r[k + 6]), savollar: SAVOLLAR[n] || []
      };
    });
    const views = hashToObj(r[0]);
    const daily = hashToObj(r[1]);
    const total = Object.values(views).reduce((a, b) => a + b, 0);
    const t30 = {}, o30 = {};
    days.forEach((d, i) => { qosh(t30, hashToObj(r[4 + i * 2])); qosh(o30, hashToObj(r[5 + i * 2])); });
    const manba = {
      tashrif: { jami: hashToObj(r[2]), d30: t30 },
      oqish: { jami: hashToObj(r[3]), d30: o30 },
      nomlar: NOMLAR
    };
    return send(res, 200, { views, daily, total, today: daily[today()] || 0, date: today(), manba, voronka });
  } catch (e) {
    return send(res, 500, { error: 'redis' });
  }
};
