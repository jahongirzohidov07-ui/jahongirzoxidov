'use strict';
/* Temperament testi (Shogirdlik dasturi, 2-dars "Shaxsiyat" o'rtasida).
   40 ta gap: 10 jihat × 4. 8 jihat gaplari IPIP-NEO-120 (Johnson, 2014) va IPIP TCI (NS1) dan
   o'zbekchaga moslangan; "Tinchlanish tezligi" va "Sezgirlik" gaplari o'zimizniki (sinalmagan).
   Javob 1..5. Teskari (t: 1) gap 6 - javob bo'lib hisoblanadi.
   Jihat foizi = (yig'indi - 4) / 16 * 100.
   To'rt tur foizi: profilning har tur namunasigacha masofasi d bo'yicha 1/d^2, so'ng 100 ga keltiriladi.
   Bu usul taxminiy (bizniki), jihatlar profili ishonchliroq. */

const JIHATLAR = [
  { k: 'odam', n: 'Odamlarga intilish', iz: "Ko'p odamli davralar, notanishlar bilan muloqot" },
  { k: 'faol', n: 'Faollik va energiya', iz: 'Doim band, harakatda bo\'lish' },
  { k: 'yetak', n: 'Yetakchilik', iz: 'Tashabbusni olish, boshqarish' },
  { k: 'tez', n: 'Tez qaror', iz: "O'ylab o'tirmay boshlash" },
  { k: 'jahl', n: 'Jahl', iz: "Ichda jahl tez qo'zg'alishi" },
  { k: 'xavotir', n: 'Xavotir', iz: "Xavotir, qo'rquv, stress" },
  { k: 'chidam', n: 'Bosimga chidamlilik', iz: 'Vahimaga tushmaslik, ishlar ostida qolmaslik' },
  { k: 'yangi', n: 'Yangilikka intilish', iz: "Turli-tumanlik va o'zgarishni yoqtirish" },
  { k: 'tinch', n: 'Tinchlanish tezligi', iz: "Jahl va noxush holatdan tez o'ziga kelish" },
  { k: 'sezgir', n: 'Sezgirlik', iz: "Shovqin, boshqalar kayfiyati va tanqidga sezgirlik" }
];

/* [jihat, teskarimi, gap, 1 nimani anglatadi, 5 nimani anglatadi] */
const GAPLAR = [
  ['odam', 0, "Ko'p odam yig'iladigan to'y va davralarni yaxshi ko'raman.", "Bunday joylarga zarurat bo'lgani uchun borasiz, tezroq qaytgingiz keladi", "Katta to'y yoki tadbirni kutib yurasiz, u yerda o'zingizni yaxshi his qilasiz"],
  ['odam', 0, "To'y va davralarda ko'p turli odamlar bilan gaplashaman.", "Bir-ikki tanishingiz bilan o'tirasiz, boshqalar bilan deyarli gaplashmaysiz", "O'zingiz borib ko'p odam bilan salomlashib, gaplashib chiqasiz"],
  ['odam', 1, "Yolg'iz bo'lishni afzal ko'raman.", "Doim kimdir bilan birga bo'lishni xohlaysiz, yolg'izlik zeriktiradi", "Bo'sh vaqtda yolg'iz qolib, o'z ishingiz bilan shug'ullanishni afzal ko'rasiz"],
  ['odam', 1, 'Olomondan qochaman.', 'Gavjum joy sizni bezovta qilmaydi', "Bozor, katta tadbir, navbat kabi gavjum joylarni iloji boricha chetlab o'tasiz"],

  ['faol', 0, 'Doim nimadir bilan bandman.', "Bo'sh vaqtingiz ko'p, ko'pincha hech narsa qilmay o'tirasiz", "Kuningiz doim ish bilan to'la, bo'sh o'tirgan paytingiz kam"],
  ['faol', 0, "Doim harakatdaman, bir joyda tinch o'tirmayman.", "Bir joyda uzoq, bemalol o'tira olasiz", "Bir joyda uzoq o'tira olmaysiz, doim yurib, qimirlab turasiz"],
  ['faol', 0, "Bo'sh vaqtimda ham ko'p ish qilaman.", "Bo'sh vaqtda dam olasiz, ko'p ish qilmaysiz", "Dam olish kunida ham o'qiysiz, yozasiz yoki biror ish qilasiz"],
  ['faol', 1, 'Bamaylixotir, shoshilmay yashashni yoqtiraman.', "Tez sur'atda, ko'p narsa qilib yashashni yoqtirasiz", 'Sokin, shoshilmasdan, bemalol yashashni yoqtirasiz'],

  ['yetak', 0, "Boshqaruvni o'z qo'limga olaman.", 'Boshqalar boshqarishini kutasiz, o\'zingiz ergashasiz', "Hech kim boshlamayotgan bo'lsa, tashabbusni olib, \"mana bunday qilamiz\" deysiz"],
  ['yetak', 0, 'Boshqalarga yetakchilik qilishga harakat qilaman.', "Yetakchilikka intilmaysiz, boshqalar boshqarsa ham bo'laveradi", "Odamlarni o'zingiz boshlab borishga, yo'nalish berishga intilasiz"],
  ['yetak', 0, "Ishlarni o'z nazoratimga olaman.", 'Ishni boshqalarga topshirib, aralashmay qo\'yasiz', "Biror ish bo'layotganda uni o'zingiz kuzatib, nazorat qilib borasiz"],
  ['yetak', 1, "Yo'lni boshqalar boshlab berishini kutaman.", "Kutmasdan o'zingiz boshlab yuborasiz", 'Yangi yoki noaniq ishda avval boshqalar boshlashini kutasiz'],

  ['tez', 0, "Ishga o'ylab o'tirmay kirishib ketaman.", "Avval puxta o'ylab, keyin boshlaysiz", "G'oya kelsa, tafsilotga kirmay, darrov boshlaysiz"],
  ['tez', 0, 'Shoshilib qaror qabul qilaman.', "Qaror oldidan uzoq o'ylaysiz, hamma tomonini tortib ko'rasiz", "Qarorni tez, ko'pincha yetarli o'ylamasdan qabul qilasiz"],
  ['tez', 0, 'Ishga shoshilib kirishaman.', 'Avval tayyorlanib, rejasini tuzib, keyin boshlaysiz', "Yangi ishni rejasini to'liq tuzmay, tez boshlab yuborasiz"],
  ['tez', 0, "O'ylab o'tirmasdan harakat qilib qo'yaman.", "Deyarli doim avval o'ylab, keyin harakat qilasiz", "Gapirish, javob berish yoki xaridda ko'pincha avval qilib, keyin o'ylaysiz"],

  ['jahl', 0, 'Jahlim tez chiqadi.', 'Jahlingiz chiqishi uchun ko\'p narsa kerak', "Ichingizda jahl tez qo'zg'aladi (tashqariga ko'rsatmasangiz ham)"],
  ['jahl', 0, 'Tez asabiylashaman.', 'Mayda narsalarga deyarli asabiylashmaysiz', 'Kechikish, chala ish kabi kichik narsalar ham sizni tez asabiylashtiradi'],
  ['jahl', 0, "Jahl ustida o'zimni tutolmay qolaman.", "Jahl paytida ham deyarli doim o'zingizni tutasiz", "Jahl ustida baqirib yuborgan, qattiq gapirib qo'ygan paytlaringiz tez-tez bo'ladi"],
  ['jahl', 1, 'Meni jahlimni chiqarish qiyin.', 'Jahlingizni chiqarish oson, kichik narsa ham yetadi', "Sizni jahl qildirish uchun juda ko'p narsa kerak"],

  ['xavotir', 0, "Ko'p narsadan xavotir olaman.", "Kamdan-kam xavotirlanasiz, \"bo'ladi-da\" deysiz", "Ish, oila, pul, kelajak haqida tez-tez xavotirlanib yurasiz"],
  ['xavotir', 0, "Eng yomoni bo'lishidan qo'rqaman.", "Yaxshi bo'lishini kutasiz, yomon o'ylar deyarli kelmaydi", "Ko'pincha \"yomon tugasa-chi?\" deb o'ylaysiz"],
  ['xavotir', 0, "Ko'p narsadan qo'rqaman.", "Qo'rquv sizda kam bo'ladi", "Yangi ish, odamlar fikri, kelajak kabi ko'p narsadan qo'rquv his qilasiz"],
  ['xavotir', 0, 'Tez stressga tushaman.', "Bosim katta bo'lsa ham ichingiz deyarli bezovta bo'lmaydi", "Kichik muammoda ham ichingiz qisiladi, xotirjam o'ylash qiyinlashadi"],

  ['chidam', 0, 'Bosim ostida ham xotirjam qolaman.', "Muddat yaqin, muammo ustiga muammo bo'lsa, ichingizda qattiq bezovtalik boshlanadi", 'Shunday paytda ichingizda ham xotirjam qolasiz'],
  ['chidam', 1, 'Tez vahimaga tushaman.', "Yomon xabar kelsa ham darrov o'zingizni yig'ib, harakat qilasiz", "To'satdan muammo chiqsa, birinchi daqiqalarda boshingiz qotib qoladi"],
  ['chidam', 1, "Ishlar ko'payib ketsa, ularning ostida qolib ketaman.", "Ish qancha ko'p bo'lsa ham, bir-bir hal qilib ketaverasiz", "Qaysi biridan boshlashni bilmay, ishlar ostida ezilib qolasiz"],
  ['chidam', 1, 'Muammolarni eplay olmayotgandek his qilaman.', "Deyarli doim \"hal qilaman, yo'lini topaman\" deysiz", "Ko'pincha \"buni hal qila olmayman\" degan tuyg'u bo'ladi"],

  ['yangi', 0, "Bir xillikdan ko'ra turli-tumanlikni afzal ko'raman.", 'Bir xil, tartibli kunlar sizga yoqadi', "Har kuni bir xil ish zeriktiradi, yangi va har xil narsalar yoqadi"],
  ['yangi', 0, 'Yangi ishlarni boshlashni yoqtiraman.', "Borini davom ettirishni afzal ko'rasiz, yangi narsa boshlash og'ir", "Yangi loyiha, yangi g'oya boshlash sizga zavq beradi"],
  ['yangi', 1, "O'zgarishlarni yoqtirmayman.", "O'zgarishni yaxshi qabul qilasiz, hatto yoqtirasiz", "Yangi tartib yoki o'zgarish yoqmaydi, \"eskisi yaxshi edi\" deysiz"],
  ['yangi', 1, "O'zim biladigan narsalardan chiqmaslikni afzal ko'raman.", 'Bilmagan sohangizga, yangi usulga bemalol kirib ketasiz', "Tanish ish, tanish joy, tanish usulda qolishni afzal ko'rasiz"],

  ['tinch', 0, 'Jahlim chiqsa ham, bir necha daqiqada tushib ketadi.', 'Jahl uzoq qoladi, soatlab ichingizda yuradi', "Jahl chiqsa ham, bir necha daqiqada o'zingizga kelasiz"],
  ['tinch', 0, "Tortishuvdan keyin tez o'zimga kelaman.", "Tortishuv sizni uzoq bezovta qiladi, boshqa ishga kirisha olmaysiz", "Tez o'zingizga kelib, ishingizni davom ettirasiz"],
  ['tinch', 1, "Noxush gapni kunlab o'ylab yuraman.", "Og'ir gapni tez unutasiz", "Kimdir aytgan og'ir gap kunlab xayolingizdan ketmaydi"],
  ['tinch', 1, 'Biror narsa kayfiyatimni buzsa, kun oxirigacha tiklanmaydi.', 'Kayfiyat bir-ikki soatda tiklanadi', "Ertalab buzilgan kayfiyat kun bo'yi buzuq qoladi"],

  ['sezgir', 0, 'Shovqin, olomon yoki yorqin chiroq meni tez charchatadi.', "Bunday muhit sizga deyarli ta'sir qilmaydi", "Shovqinli, gavjum joyda tez toliqasiz, jim joyga chiqqingiz keladi"],
  ['sezgir', 0, "Boshqalarning kayfiyatini darrov sezaman va u menga ham o'tadi.", "Boshqalarning kayfiyatini kam sezasiz yoki u sizga ta'sir qilmaydi", "Birov xafa bo'lsa, sezasiz va siz ham siqilasiz"],
  ['sezgir', 0, "Kichik tanqid ham menga uzoq ta'sir qiladi.", 'Tanqidni eshitasiz, tuzatasiz va unutasiz', 'Kichik bir tanqidni ham qayta-qayta eslaysiz'],
  ['sezgir', 1, "Atrofimdagi shovqin menga deyarli ta'sir qilmaydi.", "Shovqin bo'lsa, ishlay yoki uxlay olmaysiz", 'Shovqin bo\'lsa ham bemalol ishlayverasiz']
];

/* Shogird ko'radigan tartib: jihatlar aralash (bir jihatning gaplari ketma-ket kelmaydi) */
const TARTIB = (function () {
  const per = [
    [0, 5, 2, 7, 4, 1, 9, 6, 3, 8],
    [1, 8, 0, 6, 3, 9, 2, 5, 7, 4],
    [2, 6, 9, 4, 0, 7, 3, 8, 1, 5],
    [3, 9, 5, 1, 8, 4, 0, 7, 6, 2]
  ];
  const out = [];
  per.forEach((p, r) => p.forEach(d => out.push(d * 4 + r)));
  return out;
})();

const TURLAR = {
  xolerik: {
    n: 'Xolerik',
    tavsif: "Tez qaror qiladi, tashabbusni oladi, ichida tez qiziydi.",
    kuchli: "Ishni birinchi bo'lib boshlaydi, qiyin paytda boshqaruvni o'z qo'liga oladi.",
    xavf: 'Jahl ustida qaror qilish, sabrsizlik.',
    maslahat: "Jahl yoki hayajon paytidagi muhim qarorni ertangi kunga qoldiring."
  },
  sangvinik: {
    n: 'Sangvinik',
    tavsif: "Odamlarga ochiq, yangilikni yoqtiradi, tez moslashadi va tez tinchlanadi.",
    kuchli: "Odamlarni birlashtiradi, yangi sharoitga tez ko'nikadi.",
    xavf: "Ko'p narsani boshlab, oxiriga yetkazmaslik; bir xil ishdan tez zerikish.",
    maslahat: "Yangi ishni boshlashdan oldin eskisini tugating, boshlagan ishlaringiz ro'yxatini yuriting."
  },
  flegmatik: {
    n: 'Flegmatik',
    tavsif: 'Bosiq, chidamli, bir maromda ishlaydi, kam xavotirlanadi.',
    kuchli: "Uzoq va og'ir ishga chidaydi, bosim ostida xotirjam qoladi.",
    xavf: "Sekin boshlash, o'zgarish va yangilikdan qochish.",
    maslahat: "Katta ishni kichik birinchi qadamga bo'ling va o'sha qadamni bugun qiling."
  },
  melanxolik: {
    n: 'Melanxolik',
    tavsif: "Sezgir, chuqur o'ylaydi, boshqalarni yaxshi his qiladi.",
    kuchli: 'Odamni chuqur tushunadi, ishni puxta va sifatli qiladi.',
    xavf: "Xavotir, tez charchash, noxush gapni uzoq ko'tarib yurish.",
    maslahat: "Har kuni kechqurun 5 daqiqa nimadan siqilganingizni yozing, dam olish vaqtini oldindan rejalashtiring."
  }
};

/* Har turning 10 jihat bo'yicha namunaviy profili (JIHATLAR tartibida) */
const NAMUNA = {
  sangvinik:  [85, 80, 60, 65, 30, 20, 70, 85, 85, 25],
  xolerik:    [60, 85, 90, 85, 85, 30, 75, 65, 70, 30],
  flegmatik:  [30, 35, 35, 15, 15, 20, 80, 20, 45, 20],
  melanxolik: [20, 30, 20, 25, 40, 80, 25, 25, 20, 85]
};

function hisobla(j) {
  const yig = {};
  JIHATLAR.forEach(d => { yig[d.k] = 0; });
  GAPLAR.forEach((g, i) => { const v = Number(j[i]); yig[g[0]] += g[1] ? 6 - v : v; });
  const profil = JIHATLAR.map(d => Math.round((yig[d.k] - 4) / 16 * 100));
  const w = {};
  let jami = 0;
  Object.keys(NAMUNA).forEach(k => {
    const d = Math.sqrt(NAMUNA[k].reduce((s, x, i) => s + Math.pow(x - profil[i], 2), 0));
    w[k] = 1 / Math.pow(Math.max(d, 1), 2);
    jami += w[k];
  });
  /* butun foizlar yig'indisi 100 bo'lsin (eng katta qoldiq usuli) */
  const xom = Object.keys(w).map(k => ({ k, x: w[k] / jami * 100 }));
  xom.forEach(o => { o.f = Math.floor(o.x); });
  let qoldi = 100 - xom.reduce((s, o) => s + o.f, 0);
  xom.slice().sort((a, b) => (b.x - b.f) - (a.x - a.f)).forEach(o => { if (qoldi > 0) { o.f++; qoldi--; } });
  const tur = {};
  xom.sort((a, b) => b.f - a.f).forEach(o => { tur[o.k] = o.f; });
  return { profil, tur };
}

/* Shogirdga beriladigan ko'rinish */
function ochiq() {
  return {
    gaplar: TARTIB.map(i => ({ i, s: GAPLAR[i][2], h1: GAPLAR[i][3], h5: GAPLAR[i][4] })),
    jihatlar: JIHATLAR,
    turlar: TURLAR
  };
}

module.exports = { JIHATLAR, GAPLAR, TARTIB, TURLAR, NAMUNA, hisobla, ochiq };
