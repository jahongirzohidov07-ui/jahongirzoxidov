'use strict';
/* Taklif sahifalari voronkasi: qaysi sahifada qaysi qadamlar sanaladi.
   Brauzer faqat shu ro'yxatdagi qadamni yubora oladi. Tartib muhim: boshqaruv panelida
   shu ketma-ketlikda ko'rsatiladi va har qadam o'zidan oldingisiga nisbatan foizlanadi. */

const VORONKALAR = {
  ielts: ['kirdi', 'yarim', 'narx', 'oxiri', 'yozdi']
};

const QADAM_NOMI = {
  kirdi: 'Sahifani ochdi',
  yarim: "Yarmigacha o'qidi",
  narx: "Narxgacha yetdi",
  oxiri: "Oxirigacha o'qidi",
  yozdi: "«Yozish» tugmasini bosdi"
};

module.exports = { VORONKALAR, QADAM_NOMI };
