'use strict';
/* Taklif sahifalari voronkasi: qaysi sahifada qaysi qadamlar sanaladi.
   Brauzer faqat shu ro'yxatdagi qadamni yubora oladi. Tartib muhim: boshqaruv panelida
   shu ketma-ketlikda ko'rsatiladi va har qadam o'zidan oldingisiga nisbatan foizlanadi. */

const VORONKALAR = {
  /* kirdi -> sahifa bo'limlari (tartib bilan) -> oxiri, keyin harakatlar:
     test sahifasini ochdi -> testni boshladi -> tugatdi -> Telegramga yozishni bosdi */
  ielts: ['kirdi', 'muammo', 'keys', 'hikoya', 'dastur', 'kun', 'narx', 'kimga', 'savol', 'oxiri', 'testga', 'boshladi', 'tugatdi', 'yozdi']
};

/* Harakat qadamlari sahifa bo'limlaridan keyin keladi, lekin odam ularga bo'limlarni o'qimasdan ham
   o'tishi mumkin (birinchi ekrandagi tugma). Shuning uchun har biri o'z asosiga nisbatan foizlanadi. */
const HARAKAT = {
  ielts: { testga: 'kirdi', boshladi: 'testga', tugatdi: 'boshladi', yozdi: 'tugatdi' }
};

const QADAM_NOMI = {
  kirdi: 'Sahifani ochdi',
  muammo: "«Nega bir xil ballda…»",
  keys: "«Bitta xato, uch xil sabab»",
  dastur: "«Dastur qanday ishlaydi»",
  kun: "«Bir kuningiz shunday o'tadi»",
  hikoya: '«Nega aynan shu format»',
  narx: '«Narxi»',
  kimga: '«Kimlar uchun»',
  savol: '«Savollar»',
  oxiri: 'Oxirigacha yetdi',
  testga: 'Test sahifasini ochdi',
  boshladi: 'Testni boshladi',
  tugatdi: 'Testni tugatdi',
  yozdi: 'Telegramga yozishni bosdi'
};

/* Qaysi tugmadan: testga — sahifadagi qaysi tugmadan testga o'tdi; yozdi — Telegramga qayerdan yozdi */
const TUGMALAR = {
  ielts: {
    testga: { yuqori: 'yuqoridagi', keys: '«Bitta xato» bo\'limidagi', kimga: '«Kimlar uchun»dagi', oxiri: 'oxiridagi', panel: 'pastki paneldagi' },
    yozdi: { natija: 'test natijasidan', bosh: 'birinchi ekrandagi havoladan (testsiz)', savol: '«Savollar»dagi havoladan (testsiz)' }
  }
};

/* Savollar bo'limi: tartibi sahifadagi <details> tartibi bilan bir xil bo'lsin */
const SAVOLLAR = {
  ielts: ["Dars online bo'ladimi?", 'Kuniga qancha vaqt kerak?', "Darajam B1 dan past bo'lsa-chi?", "Qabul qanday bo'ladi?", "Natijalarimni kimdir ko'radimi?", "To'g'ri kelmasa-chi?"]
};

/* Bo'sh joylar: boshqaruv panelida o'zgartiriladi (Redis: joy:<nom>).
   Saqlanmagan yoki buzilgan bo'lsa, shu boshlang'ich qiymat ishlatiladi. */
const JOY_ASL = {
  ielts: { jami: 10, bosh: 8 }
};

function joyQiymat(nom, saqlangan) {
  const asl = JOY_ASL[nom];
  const s = saqlangan || {};
  const jami = Number.isInteger(s.jami) && s.jami >= 1 && s.jami <= 100 ? s.jami : asl.jami;
  const bosh = Number.isInteger(s.bosh) && s.bosh >= 0 && s.bosh <= jami ? s.bosh : Math.min(asl.bosh, jami);
  return { jami, bosh };
}

/* Post belgisi: kanal havolasidagi ?tg=p1 -> «p1». Faqat kichik lotin harf, raqam, - va _ */
const TEG_RE = /^[a-z0-9_-]{1,16}$/;

module.exports = { VORONKALAR, HARAKAT, QADAM_NOMI, TUGMALAR, SAVOLLAR, JOY_ASL, joyQiymat, TEG_RE };
