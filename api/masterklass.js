'use strict';
/* Maqsad qo'yish masterklassi: ro'yxatdan o'tish (/masterklass).

   Ochiq:
   GET  /api/masterklass               -> {tadbir, maydonlar, sorovnoma, kanal}
   POST /api/masterklass {amal:'sorovnoma', tel, joy, oldin, maqsad, soha, qayerdan, kutish}
        -> ro'yxatdan o'tgan odamning yozuviga s:{...} qo'shiladi (/masterklass/sorovnoma)
   POST /api/masterklass {ism, tel, yosh, kasb, website, src}
        -> {ok, ism, yangi, kanal}   Telefon raqami bo'yicha: qayta yuborilsa yozuv yangilanadi.
        Yangi ro'yxatda muallifga Telegram'da xabar boradi (bot ulangan bo'lsa).

   Faqat PIN bilan (x-admin-pin):
   GET    /api/masterklass?royxat=1     -> {items (yangisi tepada), maydonlar, sanoq}
   DELETE /api/masterklass?tel=901234567

   Redis:
     masterklass:{TADBIR}  HASH  tel (9 raqam) -> JSON {tel, at, yangilandi, ...maydonlar, src}
     mkrl:{ip}             ro'yxat cheklovi */

const { configured, redis } = require('./_lib/redis');
const { clientIp, readJson, send, checkPin } = require('./_lib/util');
const { NOMLAR, manba } = require('./_lib/manba');

const TADBIR = '2027';
const KEY = 'masterklass:' + TADBIR;
const KANAL = 'https://t.me/+6y4bXSGFCJY4Y2Ri';   /* masterklass yopiq guruhi */
const LIMIT = 6;     /* bitta IP dan ... */
const WINDOW = 600;  /* ... 10 daqiqada */

const MAYDONLAR = [
  { k: 'ism', s: 'Ism, familiya', tur: 'matn', majburiy: true, max: 60, ph: 'Masalan: Aziza Karimova' },
  { k: 'tel', s: 'Telefon raqamingiz', tur: 'tel', majburiy: true },
  { k: 'yosh', s: 'Yoshingiz', tur: 'son', majburiy: true, min: 10, max: 90 },
  { k: 'kasb', s: 'Kasbingiz yoki nima bilan bandsiz', tur: 'matn', majburiy: true, max: 80, ph: "Masalan: ingliz tili o'qituvchisi, talaba" }
];

/* Ikkinchi qadam: Telegram guruhga qo'shilgandan keyin to'ldiriladigan qisqa so'rovnoma */
const SOROVNOMA = [
  { k: 'joy', s: 'Qayerda yashaysiz?', tur: 'matn', majburiy: true, max: 60, ph: 'Shahar yoki tuman' },
  { k: 'oldin', s: "Oldin maqsad qo'yish masterklassimga qatnashganmisiz?", tur: 'variant', majburiy: true,
    v: ["Yo'q, birinchi marta", 'Ha, bir marta', 'Ha, bir necha marta'] },
  { k: 'maqsad', s: '2026-yil uchun maqsadlaringizni yozganmidingiz?', tur: 'variant', majburiy: true,
    v: ["Yo'q, yozmaganman", "O'ylaganman, lekin yozmaganman", 'Yozganman, kamini bajardim', "Yozganman, ko'pini bajardim"] },
  { k: 'tosiq', s: "2026-yilda maqsadlaringizga yetishga eng ko'p nima xalaqit berdi? O'z so'zingiz bilan yozing", tur: 'matn', majburiy: true, max: 600, q: 3 },
  { k: 'soha', s: "2027-yilda qaysi sohalarda eng katta o'zgarish xohlaysiz? 2 tagacha belgilang", tur: 'kop', eng: 2, majburiy: true,
    v: ['Ish va karyera', 'Pul va moliya', "Sog'liq va sport", 'Oila va munosabatlar', "Ilm va o'qish", 'Ruhiy va diniy hayot'] },
  { k: 'kutish', s: 'Masterklassdan nima kutasiz? Bir-ikki gap bilan yozing', tur: 'matn', majburiy: true, max: 600, q: 3 },
  { k: 'kuzatish', s: "Masterklassdan keyin yil davomida maqsadingizni kuzatib boradigan guruhga qo'shilasizmi?", tur: 'variant', majburiy: true,
    v: ["Ha, qo'shilaman", 'Avval batafsil bilmoqchiman', "Yo'q"] },
  { k: 'qayerdan', s: 'Masterklass haqida qayerdan eshitdingiz?', tur: 'variant', majburiy: true,
    v: ['Instagram', 'Telegram', "Do'stim yoki tanishim aytdi", 'Boshqa'] }
];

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
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

/* +998 90 123 45 67 -> 901234567 */
function telTozala(t) {
  const r = String(t || '').replace(/\D/g, '');
  const x = r.length === 12 && r.indexOf('998') === 0 ? r.slice(3) : r;
  return /^\d{9}$/.test(x) ? x : '';
}

function tekshir(b, ruyxat) {
  const out = {};
  for (const f of (ruyxat || MAYDONLAR)) {
    const nom = f.s.replace(/ \(ixtiyoriy\)$/, '').replace(/\?$/, '');
    let v = b[f.k];
    if (f.tur === 'tel') {
      v = telTozala(v);
      if (!v) return { xato: "Telefon raqamini to'liq yozing (9 ta raqam)" };
    } else if (f.tur === 'son') {
      const x = Number(String(v == null ? '' : v).trim());
      if (!Number.isInteger(x) || x < f.min || x > f.max) return { xato: nom + ": to'g'ri son yozing" };
      v = x;
    } else if (f.tur === 'variant') {
      v = String(v || '');
      if (f.v.indexOf(v) < 0) {
        if (f.majburiy) return { xato: nom + ': bittasini belgilang' };
        v = '';
      }
    } else if (f.tur === 'kop') {
      /* bir nechta tanlov: ro'yxatdagi qiymatlar, takrorsiz, ko'pi bilan f.eng ta */
      const a = Array.isArray(v) ? v : (v ? [v] : []);
      v = f.v.filter(x => a.map(String).indexOf(x) >= 0);
      if (f.majburiy && !v.length) return { xato: nom.replace(/\? .*$/, '') + ': kamida bittasini belgilang' };
      if (v.length > f.eng) return { xato: nom.replace(/\? .*$/, '') + ": ko'pi bilan " + f.eng + ' tasini belgilang' };
    } else {
      v = clean(v, f.max || 200);
      if (!f.q) v = v.replace(/\n/g, ' ');
      if (f.majburiy && v.length < 2) return { xato: nom + ': yozing' };
    }
    out[f.k] = v;
  }
  return { p: out };
}

async function notify(m, jami) {
  if (!process.env.TELEGRAM_BOT_TOKEN) return { skipped: 'token' };
  const owner = process.env.TG_OWNER_ID || (await redis('GET', 'mgr:owner'));
  if (!owner) return { skipped: 'owner' };
  const tg = require('./_bot/tg');
  const t = m.tel;
  const lines = [
    "🎯 <b>Masterklass: yangi ro'yxat</b> (jami " + jami + ' ta)',
    '',
    '<b>' + esc(m.ism) + '</b>, ' + m.yosh + ' yosh',
    '+998 ' + t.slice(0, 2) + ' ' + t.slice(2, 5) + ' ' + t.slice(5, 7) + ' ' + t.slice(7),
    esc(m.kasb)
  ];
  await tg.send(owner, lines.join('\n'), { parse_mode: 'HTML' });
  return { sent: true };
}

module.exports = async (req, res) => {
  const q = req.query || {};

  if (req.method === 'GET' && !q.royxat) {
    return send(res, 200, { tadbir: TADBIR, maydonlar: MAYDONLAR, sorovnoma: SOROVNOMA, kanal: KANAL });
  }

  if (!configured()) return send(res, 503, { error: 'Baza ulanmagan' });

  if (req.method === 'GET') {
    const auth = await checkPin(req);
    if (!auth.ok) return send(res, auth.locked ? 429 : 401, { error: auth.reason });
    try {
      const flat = (await redis('HGETALL', KEY)) || [];
      const items = [];
      for (let i = 1; i < flat.length; i += 2) { const o = parse(flat[i]); if (o) items.push(o); }
      items.sort((a, b) => String(b.at).localeCompare(String(a.at)));
      const sanoq = {};
      MAYDONLAR.filter(f => f.tur === 'variant').forEach(f => {
        sanoq[f.k] = f.v.map(v => ({ v, n: items.filter(x => x[f.k] === v).length }));
      });
      const javobli = items.filter(x => x.s);
      SOROVNOMA.filter(f => f.tur === 'variant' || f.tur === 'kop').forEach(f => {
        sanoq['s.' + f.k] = f.v.map(v => ({ v, n: javobli.filter(x => (Array.isArray(x.s[f.k]) ? x.s[f.k].indexOf(v) >= 0 : x.s[f.k] === v)).length }));
      });
      return send(res, 200, { tadbir: TADBIR, items, maydonlar: MAYDONLAR, sorovnoma: SOROVNOMA, sorovnomaSoni: javobli.length, sanoq, manbalar: NOMLAR });
    } catch (e) { return send(res, 500, { error: 'redis' }); }
  }

  if (req.method === 'DELETE') {
    const auth = await checkPin(req);
    if (!auth.ok) return send(res, auth.locked ? 429 : 401, { error: auth.reason });
    const tel = telTozala(q.tel);
    if (!tel) return send(res, 400, { error: 'tel' });
    try {
      const n = await redis('HDEL', KEY, tel);
      return send(res, 200, { ok: true, ochirildi: Number(n) || 0 });
    } catch (e) { return send(res, 500, { error: 'redis' }); }
  }

  if (req.method === 'POST') {
    const b = await readJson(req);
    if (b.website) return send(res, 200, { ok: true, kanal: KANAL });   /* bot to'ldirgan yashirin maydon */

    if (b.amal === 'sorovnoma') {
      const tel = telTozala(b.tel);
      if (!tel) return send(res, 400, { error: "Telefon raqamini to'liq yozing (9 ta raqam)" });
      const ts = tekshir(b, SOROVNOMA);
      if (ts.xato) return send(res, 400, { error: ts.xato });
      try {
        const rl = 'mkrl:' + clientIp(req);
        const n = Number(await redis('INCR', rl)) || 0;
        if (n === 1) await redis('EXPIRE', rl, WINDOW);
        if (n > LIMIT) return send(res, 429, { error: "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring" });
        const rec = parse(await redis('HGET', KEY, tel));
        if (!rec) return send(res, 404, { error: "Bu raqam bilan ro'yxatdan o'tilmagan. Ro'yxatdan o'tgan raqamingizni yozing yoki avval ro'yxatdan o'ting: jahongirzoxidov.uz/masterklass" });
        rec.s = Object.assign({}, ts.p, { at: new Date().toISOString() });
        await redis('HSET', KEY, tel, JSON.stringify(rec));
        return send(res, 200, { ok: true, ism: rec.ism, kanal: KANAL });
      } catch (e) { return send(res, 500, { error: 'redis' }); }
    }

    const t = tekshir(b);
    if (t.xato) return send(res, 400, { error: t.xato });

    try {
      const rl = 'mkrl:' + clientIp(req);
      const n = Number(await redis('INCR', rl)) || 0;
      if (n === 1) await redis('EXPIRE', rl, WINDOW);
      if (n > LIMIT) return send(res, 429, { error: "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring" });

      const eski = parse(await redis('HGET', KEY, t.p.tel));
      const now = new Date().toISOString();
      const m = Object.assign({}, t.p, {
        at: eski && eski.at ? eski.at : now,
        yangilandi: eski ? now : '',
        src: eski && eski.src ? eski.src : manba(b.src)
      });
      if (eski && eski.s) m.s = eski.s;   /* so'rovnoma javoblari saqlanib qolsin */
      await redis('HSET', KEY, m.tel, JSON.stringify(m));
      if (!eski) {
        const jami = Number(await redis('HLEN', KEY)) || 1;
        /* Telegram xabari javobni sekinlashtirmasin: ko'pi bilan 3 soniya kutamiz */
        await Promise.race([
          notify(m, jami).catch(() => null),
          new Promise(r => setTimeout(r, 3000))
        ]);
      }
      return send(res, 200, { ok: true, ism: m.ism, yangi: !eski, kanal: KANAL });
    } catch (e) { return send(res, 500, { error: 'redis' }); }
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return send(res, 405, { error: 'method' });
};
