'use strict';
/* IELTS sahifasidagi bepul grammatika testi.
   Uch qism — xatoning uch sababi (sahifadagi «Bitta xato, uch xil sabab» bilan bir xil):
     formula — tuzilmani yasay oladimi (zamon nomi berilgan);
     joy     — qaysi vaziyatda qaysi shakl kerakligini ajrata oladimi;
     qollash — uzun gap ichida xatoni ko'ra oladimi.
   Har mavzudan har qismga bittadan savol: 7 mavzu × 3 qism = 21 savol, har savolda 6 variant.
   To'g'ri javob va izohlar faqat serverda: brauzer savollarni javobsiz oladi,
   javoblarni yuboradi, natijani serverdan oladi.
   Savollar o'zgarsa VER ni almashtiring: eski natijalar eski versiya bilan saqlangan. */

const VER = 'g2'; /* g2: har savolda 6 variant (taxmin bilan topish 1/4 dan 1/6 ga tushdi) */

const QISMLAR = [
  { id: 'formula', nom: 'Formula', vazifa: "To'g'ri shaklni tanlang", izoh: "Qaysi zamon yoki tuzilma kerakligi aytilgan. Uni to'g'ri yasash kerak." },
  { id: 'joy', nom: 'Qayerda ishlatish', vazifa: 'Gapga mos variantni tanlang', izoh: "Endi ma'no muhim: gapdagi vaziyatga qaysi shakl to'g'ri kelishini tanlang." },
  { id: 'qollash', nom: "Qo'llash", vazifa: 'Gapdagi xatoni toping', izoh: "Har gapda bitta xato bor. Tagiga chizilgan qismlardan xatosini tanlang." }
];

const MAVZULAR = [
  { id: 'ps', nom: 'Present Simple', daraja: 'B1' },
  { id: 'pp', nom: 'Past Simple va Present Perfect', daraja: 'B1' },
  { id: 'art', nom: 'Artikllar', daraja: 'B1' },
  { id: 'pas', nom: 'Passive', daraja: 'B2' },
  { id: 'kon', nom: 'Shart gaplar', daraja: 'B2' },
  { id: 'rel', nom: 'Relative clauses', daraja: 'B2' },
  { id: 'mur', nom: 'Murakkab tuzilmalar', daraja: 'C1' }
];

/* qollash savollarida gap [qavs] bilan belgilangan 6 bo'lakdan iborat; variantlar = shu bo'laklar */
const SAVOLLAR = [
  /* ---------- 1-qism: formula ---------- */
  { id: 'f1', qism: 'formula', mavzu: 'ps', gap: 'Present Simple: My father ___ (not / drink) coffee.',
    variantlar: ["don't drink", 'not drinks', "isn't drink", "doesn't drink", "doesn't drinks", 'no drinks'], togri: 3,
    izoh: "He, she, it bilan inkor: doesn't + fe'lning o'zi. -s doesn't'ga qo'shilgan, fe'lga yana qo'shilmaydi." },
  { id: 'f2', qism: 'formula', mavzu: 'pp', gap: 'Present Perfect: She ___ (already / send) the report.',
    variantlar: ['has already sent', 'has already send', 'have already sent', 'has already sended', 'had already sent', 'is already sent'], togri: 0,
    izoh: "Present Perfect: has/have + fe'lning 3-shakli. She bilan has; send → sent." },
  { id: 'f3', qism: 'formula', mavzu: 'art', gap: 'I waited for ___ hour and read ___ useful article. (— = artiklsiz)',
    variantlar: ['a … an', 'an … an', 'a … a', 'the … an', 'an … a', '— … a'], togri: 4,
    izoh: "a/an harfga emas, tovushga qarab tanlanadi: hour unli tovush bilan boshlanadi (h o'qilmaydi) → an; useful «yu» tovushi bilan → a." },
  { id: 'f4', qism: 'formula', mavzu: 'pas', gap: 'Passive, Present Perfect: The results ___ (not / publish) yet.',
    variantlar: ["haven't published", "haven't been published", "hasn't been published", "weren't been published", "haven't being published", "haven't been publish"], togri: 1,
    izoh: "Passive Present Perfect: have/has + been + 3-shakl. The results ko'plik, shuning uchun haven't." },
  { id: 'f5', qism: 'formula', mavzu: 'kon', gap: "3rd conditional: If they ___ (leave) earlier, they wouldn't have missed the train.",
    variantlar: ['left', 'would leave', 'have left', 'had leave', 'would have left', 'had left'], togri: 5,
    izoh: "3rd conditional: If + had + 3-shakl, … would have + 3-shakl. If qismida would ishlatilmaydi." },
  { id: 'f6', qism: 'formula', mavzu: 'rel', gap: 'The man ___ car was stolen called the police.',
    variantlar: ['who', 'which', 'whose', 'whom', "who's", 'that'], togri: 2,
    izoh: "Egalik (kimning mashinasi) bildirilsa → whose. Who's — who is ning qisqasi." },
  { id: 'f7', qism: 'formula', mavzu: 'mur', gap: 'Inversion: Not only ___ the exam, but she also won a scholarship.',
    variantlar: ['she passed', 'she did pass', 'passed she', 'did she pass', 'did she passed', 'she has passed'], togri: 3,
    izoh: "Not only gap boshida kelsa, so'roq gap tartibi ishlatiladi: did + ega + fe'lning o'zi." },

  /* ---------- 2-qism: qayerda ishlatish ---------- */
  { id: 'j1', qism: 'joy', mavzu: 'ps', gap: 'Water ___ at 100 degrees Celsius.',
    variantlar: ['is boiling', 'has boiled', 'was boiling', 'has been boiling', 'will be boiling', 'boils'], togri: 5,
    izoh: "Doim to'g'ri bo'ladigan fakt → Present Simple. Is boiling esa «hozir, shu paytda qaynayapti» degani." },
  { id: 'j2', qism: 'joy', mavzu: 'pp', gap: 'I ___ to London two years ago.',
    variantlar: ['have been', 'went', 'have gone', 'had gone', 'go', 'have went'], togri: 1,
    izoh: "«Two years ago» kabi tugagan vaqt aytilsa, Present Perfect emas, Past Simple ishlatiladi." },
  { id: 'j3', qism: 'joy', mavzu: 'art', gap: '___ unemployment is ___ serious problem in many countries. (— = artiklsiz)',
    variantlar: ['— … a', 'The … a', 'An … a', 'The … the', 'A … —', '— … —'], togri: 0,
    izoh: "Umumiy, mavhum tushuncha (unemployment, education, technology) artiklsiz. Problem esa sanaladigan ot, «bir muammo» ma'nosida → a." },
  { id: 'j4', qism: 'joy', mavzu: 'pas', gap: 'The new bridge ___ next year.',
    variantlar: ['will build', 'is building', 'builds', 'will be built', 'will be build', 'has been built'], togri: 3,
    izoh: "Ko'prik o'zi qurmaydi, uni qurishadi. Harakat ta'sir qilgan narsa ega bo'lsa → passive; next year → will be built." },
  { id: 'j5', qism: 'joy', mavzu: 'kon', gap: "I don't have a car. If I ___ one, I would drive to work.",
    variantlar: ['have', 'will have', 'had had', 'would have', 'had', 'have had'], togri: 4,
    izoh: "Hozir haqiqatda yo'q narsa (mashinam yo'q) → 2nd conditional: If + Past Simple, … would + fe'l." },
  { id: 'j6', qism: 'joy', mavzu: 'rel', gap: 'My brother, ___ lives in Seoul, is a doctor.',
    variantlar: ['that', 'which', 'who', 'whose', 'whom', 'what'], togri: 2,
    izoh: "Vergul bilan ajratilgan qo'shimcha ma'lumotda that ishlatilmaydi. Odam haqida, ega vazifasida → who." },
  { id: 'j7', qism: 'joy', mavzu: 'mur', gap: 'If I had taken that job, I ___ in London now.',
    variantlar: ['would have lived', 'would be living', 'will be living', 'had lived', 'am living', 'will live'], togri: 1,
    izoh: "O'tmishdagi shart (had taken) hozirgi natijaga (now) olib keladi: would + fe'l → would be living." },

  /* ---------- 3-qism: qo'llash ---------- */
  { id: 'q1', qism: 'qollash', mavzu: 'ps', gap: '[In our school], [every student] [have] [to submit] [an essay] [before the lesson starts].', togri: 2,
    izoh: "Every student birlik. Ega bilan fe'l orasida boshqa so'zlar bo'lsa ham, fe'l egaga moslashadi: has." },
  { id: 'q2', qism: 'qollash', mavzu: 'pp', gap: '[Since] [I moved] to Tashkent [three years ago], I [visited] [many] museums [in the city].', togri: 3,
    izoh: "Since bilan bosh gapda Present Perfect kerak: I have visited." },
  { id: 'q3', qism: 'qollash', mavzu: 'art', gap: '[The technology] [has made] [our lives] [much] [easier] [in many ways].', togri: 0,
    izoh: "Umumiy ma'nodagi technology artiklsiz: Technology has made… Writing'da eng ko'p uchraydigan xatolardan biri." },
  { id: 'q4', qism: 'qollash', mavzu: 'pas', gap: '[Over the last decade], [a large number of] new jobs [in] [the IT sector] [have created] [in Tashkent].', togri: 4,
    izoh: "Ish o'rinlari o'zi yaratmaydi, yaratiladi: have been created." },
  { id: 'q5', qism: 'qollash', mavzu: 'kon', gap: '[Fewer] people [would drive] [to work] [if] [the government] [would invest] more in public transport.', togri: 5,
    izoh: "If qismida would ishlatilmaydi: …if the government invested more in public transport." },
  { id: 'q6', qism: 'qollash', mavzu: 'rel', gap: 'Research shows that [students] [who they study] abroad [often] [become] [more independent] than [their peers].', togri: 1,
    izoh: "Who o'zi ega vazifasini bajaradi, yana they qo'yilmaydi: students who study abroad." },
  { id: 'q7', qism: 'qollash', mavzu: 'mur', gap: '[Since 2015], [the number of] [international students] [in the UK] [have increased] [significantly].', togri: 4,
    izoh: "The number of … birlik (son bitta): has increased. A number of … esa ko'plik. Task 1'da tez-tez uchraydi." }
];

/* qollash savoli: [bo'lak]lar -> variantlar */
function bolaklar(gap) {
  const out = [];
  gap.replace(/\[([^\]]+)\]/g, (_, t) => { out.push(t); return _; });
  return out;
}
SAVOLLAR.forEach(s => { if (s.qism === 'qollash') s.variantlar = bolaklar(s.gap); });

const SABABLAR = {
  formula: { nom: 'Formula', matn: "Ba'zi tuzilmalarni qanday yasashni aniq bilmaysiz. Bu eng tez tuzaladigan sabab.", kerak: "Kerak: qoidaning o'zi va unga mashq." },
  joy: { nom: 'Qayerda ishlatish', matn: "Shakllarni yasay olasiz, lekin qaysi vaziyatda qaysi biri kerakligini adashtirasiz.", kerak: 'Kerak: qoida qayerda ishlashini ajratadigan misollar.' },
  qollash: { nom: "Qo'llash", matn: "Qoidani alohida gapda bilasiz, lekin uzun gap ichida xatoni ko'rmay qolasiz. IELTS Writing va Speaking balining to'rtdan biri grammatika aniqligiga qo'yiladi.", kerak: "Kerak: qoida o'ylamasdan ishlaguncha takroriy mashq." }
};
/* Ikki yoki uchala qism teng bo'lsa: alohida matn (birining «bilmaysiz»i ikkinchisining «bilasiz»iga zid chiqmasin) */
const JUFT = {
  'formula+joy': { matn: "Ba'zi tuzilmalarni yasashda ham, qaysi vaziyatda ishlatishda ham adashasiz.", kerak: 'Kerak: avval qoida, keyin uni qayerda ishlatishni ajratadigan misollar.' },
  'formula+qollash': { matn: "Ba'zi tuzilmalarni yasashni aniq bilmaysiz, bilganlaringizni esa uzun gap ichida qo'llamay qolasiz.", kerak: "Kerak: qoida va u o'ylamasdan ishlaguncha takroriy mashq." },
  'joy+qollash': { matn: "Shakllarni yasay olasiz, lekin qaysi vaziyatda qaysi biri kerakligini adashtirasiz va uzun gap ichida xatoni ko'rmay qolasiz.", kerak: 'Kerak: qayerda ishlatishni ajratadigan misollar va takroriy mashq.' },
  'formula+joy+qollash': { matn: "Xatolar uchala qismda bir xil. Demak, muammo bitta sababda emas: mavzularning o'zi hali mustahkam emas.", kerak: 'Kerak: mavzularni formuladan boshlab qayta qurish.' }
};
const KUCHLI = { nom: "Bitta sabab ajralib chiqmadi", matn: "Uchala qismda ham xato kam. Xatolar qaysi mavzuda ekanini quyidagi xaritada ko'rasiz. Ballingizni ushlab turgan narsa grammatikadan tashqarida ham bo'lishi mumkin: lug'at, Writing tuzilishi yoki Speaking.", kerak: "Buni Writing javobingizdan ko'raman." };

const DARAJALAR = {
  a2: { nom: 'B1 dan past', izoh: "Dastur kamida B1 dan boshlanadi. Hozir avval asosni mustahkamlash kerak. Natijani yuboring: qayerdan boshlash kerakligini aytaman." },
  b1: { nom: 'B1', izoh: "Dasturga kirish uchun yetadi. IELTS 7.0 taxminan C1 darajaga to'g'ri keladi, ya'ni oldinda B2 va C1 mavzulari bor." },
  b2: { nom: 'B2', izoh: "IELTS 6.0–6.5 odatda shu darajaga to'g'ri keladi. 7.0 uchun C1 darajadagi aniqlik kerak." },
  c1: { nom: 'B2+, C1 ga yaqin', izoh: "Grammatika asosi kuchli. 7.0 ga yetmayotgan bo'lsangiz, sabab ko'pincha grammatikada emas." }
};

/* Brauzerga: to'g'ri javob va izohsiz */
function ommaviy() {
  return {
    ver: VER,
    qismlar: QISMLAR,
    mavzular: MAVZULAR,
    savollar: SAVOLLAR.map(s => ({ id: s.id, qism: s.qism, mavzu: s.mavzu, gap: s.gap, variantlar: s.variantlar }))
  };
}

/* javoblar: har savolga variant raqami (0..), javob berilmagan bo'lsa -1 */
function yaroqli(javoblar) {
  return Array.isArray(javoblar) && javoblar.length === SAVOLLAR.length &&
    javoblar.every((x, i) => Number.isInteger(x) && x >= -1 && x < SAVOLLAR[i].variantlar.length);
}

function baholash(javoblar) {
  const tog = SAVOLLAR.map((s, i) => javoblar[i] === s.togri);
  const qism = {};
  QISMLAR.forEach(q => { qism[q.id] = { t: 0, n: 0 }; });
  const dar = { B1: 0, B2: 0, C1: 0 };
  const mavzuDar = {};
  MAVZULAR.forEach(m => { mavzuDar[m.id] = m.daraja; });
  SAVOLLAR.forEach((s, i) => {
    qism[s.qism].n++;
    if (tog[i]) { qism[s.qism].t++; dar[mavzuDar[s.mavzu]]++; }
  });
  const jami = tog.filter(Boolean).length;

  /* Daraja: har darajada 9 tadan (C1 da 3 ta) savol; 2/3 qismi to'g'ri bo'lsa, o'sha daraja bor */
  /* Yuqori daraja uchun pastdagisi ham deyarli to'liq bo'lishi kerak: bitta qismni butunlay
     yiqitgan odam «C1 ga yaqin» chiqmasin */
  let daraja = 'a2';
  if (dar.B1 >= 6) daraja = 'b1';
  if (daraja === 'b1' && dar.B1 >= 7 && dar.B2 >= 6) daraja = 'b2';
  if (daraja === 'b2' && dar.B2 >= 7 && dar.C1 >= 2 && jami >= 17) daraja = 'c1';

  /* Sabab: eng kam to'g'ri javob berilgan qism (teng bo'lsa hammasi). Hammasi 6/7 dan yuqori bo'lsa — kuchli */
  const ids = QISMLAR.map(q => q.id);
  const eng = Math.min(...ids.map(id => qism[id].t));
  let sabab;
  if (eng >= 6) sabab = { ids: [], nom: KUCHLI.nom, matn: KUCHLI.matn, kerak: KUCHLI.kerak };
  else {
    const s = ids.filter(id => qism[id].t === eng);
    if (s.length === 1) sabab = { ids: s, nom: SABABLAR[s[0]].nom, matn: SABABLAR[s[0]].matn, kerak: SABABLAR[s[0]].kerak };
    else {
      const nomlar = s.map(id => SABABLAR[id].nom);
      const nom = s.length === 3 ? 'Uchala sabab teng' : nomlar[0] + ' va ' + nomlar[1].toLowerCase();
      sabab = Object.assign({ ids: s, nom }, JUFT[s.join('+')]);
    }
  }
  return {
    ver: VER,
    ball: { jami, max: SAVOLLAR.length, qism },
    daraja: Object.assign({ id: daraja }, DARAJALAR[daraja]),
    sabab,
    javob: SAVOLLAR.map(s => ({ togri: s.togri, izoh: s.izoh }))
  };
}

/* Natija kodi: o'xshash harflarsiz (0/O, 1/I/L yo'q) */
const KOD_HARF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const KOD_RE = /^[A-HJKMNP-Z2-9]{5}$/;
function yangiKod() {
  const crypto = require('crypto');
  let k = '';
  for (let i = 0; i < 5; i++) k += KOD_HARF[crypto.randomInt(KOD_HARF.length)];
  return k;
}

module.exports = { VER, QISMLAR, MAVZULAR, SAVOLLAR, SABABLAR, DARAJALAR, ommaviy, yaroqli, baholash, yangiKod, KOD_RE };
