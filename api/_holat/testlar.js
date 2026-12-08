'use strict';
/* Shogirdlar bo'limi: dars oldidan olinadigan holat testlari.
   Test darsdan OLDIN to'ldiriladi: savollar shogirdga o'z bilimidagi bo'shliqni ko'rsatadi,
   dars esa o'sha bo'shliqqa javob beradi. Dastur oxirida o'sha test qayta olinadi.

   Savol qismlari (qismlar) turlari:
     matn    erkin matn, q = qatorlar soni
     royxat  raqamlangan qatorlar, q = nechta
     jadval  ustunlar (u) va qatorlar soni (q)
     foiz    nomlangan foiz maydonlari (m); raqam yoki "bilmayman"
     variant 4 ta variant (v), chapdan o'ngga 0, 1, 2, 3 ball
     matritsa qatorlar (r), har biri uchun bitta variant (v); odatlar bali sifatida alohida hisoblanadi
   "bolim" faqat ustoz uchun: shogirdga ko'rsatilmaydi (u bo'lim nomlarini darsda o'rganadi). */

const TESTLAR = {
  shogirdlik: {
    nom: 'Shogirdlik dasturi',
    darslar: {
      1: {
        nom: '1-dars holat testi',
        mavzu: 'Richaklar',
        vaqt: 'Taxminan 20 daqiqa',
        savollar: [
          {
            bolim: 'Shogirdlik',
            qismlar: [
              { tur: 'matn', q: 2, s: "Oxirgi bir yilda qilgan eng katta xatongizni yozing (pul, vaqt yoki ishonch yo'qotgan bo'lsangiz):" },
              { tur: 'variant', s: "Shunday paytda maslahat so'raydigan ustozingiz bormi?", v: ["Ustozim yo'q", "Bor, lekin kam so'rayman", "Bor, muhim qarorlarda so'rayman", "Bor, muntazam gaplashib turamiz"] }
            ]
          },
          {
            bolim: 'Ikkinchi miya',
            qismlar: [
              { tur: 'jadval', q: 5, u: ['Kitob', 'Eslab qolgan fikr'], s: "Oxirgi o'qigan 5 ta kitobingizni yozing va har birining yoniga undan eslab qolgan bitta fikrni yozing." },
              { tur: 'variant', s: "Shu kitoblardan konspekt yozganmisiz? Yozgan bo'lsangiz, uni hozir 1 daqiqada topa olasizmi?", v: ['Konspekt yozmaganman', 'Yozganman, qayerdaligini bilmayman', "Topaman, lekin ko'p vaqt ketadi", 'Ha, darrov topaman'] }
            ]
          },
          {
            bolim: 'Nega, qanday, nima',
            qismlar: [
              { tur: 'matn', q: 1, s: 'Oxirgi bir yilda boshlab, oxiriga yetkazmagan ishingiz yoki kursingizni yozing:' },
              { tur: 'variant', s: 'Boshlagan ishlaringizdan qanchasini oxiriga yetkazasiz?', v: ['Kamini', 'Yarmini', "Ko'pini", 'Deyarli hammasini'] }
            ]
          },
          {
            bolim: 'Noyob bilim',
            qismlar: [
              { tur: 'matn', q: 2, s: "Pul topishga yordam beradigan ko'nikmalaringizni yozing:" },
              { tur: 'variant', s: "Endi o'ylab ko'ring: aynan shu ko'nikmalarga ega odam Bekobodda nechta bor?", v: ['Yuzlab', "O'nlab", 'Bir nechta', 'Faqat men'] }
            ]
          },
          {
            bolim: 'Noyob aloqalar',
            qismlar: [
              { tur: 'royxat', q: 3, s: "Siz ishlayotgan yoki qiziqqan sohadagi eng kuchli 3 kishini yozing:" },
              { tur: 'variant', s: 'Ulardan nechtasi sizni taniydi?', v: ['Hech biri', 'Bittasi', 'Ikkitasi', 'Uchalasi ham'] }
            ]
          },
          {
            bolim: 'Kapital',
            qismlar: [
              { tur: 'foiz', s: "O'tgan oy topgan pulingiz qayerga ketdi? Taxminan foiz bilan yozing. Bilmasangiz, «bilmayman» deb yozing.", m: ['Kundalik xarajat', 'Qarz va kredit', "Jamg'arma", "Pul keltiradigan narsa (o'qish, asbob-uskuna, biznes)"] },
              { tur: 'variant', s: 'Hozir sizga pul keltirayotgan, siz ishlamasangiz ham daromad beradigan biror narsangiz bormi?', v: ["Yo'q", 'Rejam bor', 'Bitta bor, kichik', 'Bir nechta bor'] }
            ]
          },
          {
            bolim: 'Jamoa',
            qismlar: [
              { tur: 'matn', q: 2, s: "Kelajakda qurmoqchi bo'lgan ishingizning (loyiha, biznes yoki jamoa) maqsadini bir gapda yozing:" },
              { tur: 'variant', s: 'Shu maqsad uchun bugun siz bilan birga ishlashga tayyor odam bormi?', v: ['Maqsadim hali aniq emas', 'Maqsadim bor, lekin hech kimga aytmaganman', "Aytganman, lekin hech kim qo'shilmagan", 'Bor, 1-2 kishi tayyor'] }
            ]
          },
          {
            bolim: 'Oila',
            qismlar: [
              { tur: 'royxat', q: 3, s: "Qarindoshlaringiz orasidan ishingizda yordam bera oladigan 3 kishini yozing, yoniga kasbini qo'shing:" },
              { tur: 'variant', s: 'Kelajakdagi oilangiz uchun rejangiz bormi: qanday oila qurasiz, farzandlaringizni qanday tarbiyalaysiz?', v: ["O'ylab ko'rmaganman", "O'ylaganman, lekin aniq emas", "Aniq rejam bor, lekin yozib qo'ymaganman", 'Rejam yozilgan'] }
            ]
          },
          {
            bolim: 'Auditoriya',
            qismlar: [
              { tur: 'matn', q: 1, s: "Boshqalarga o'rgata oladigan bitta mavzuingizni yozing:" },
              { tur: 'variant', s: "Shu mavzu bo'yicha sizni kuzatib boradigan odamlar (Telegram, Instagram, YouTube) nechta?", v: ["Blogim yo'q", '100 tadan kam', '100-1000', "1000 dan ko'p"] }
            ]
          },
          {
            bolim: 'Sherik',
            qismlar: [
              { tur: 'royxat', q: 3, s: "Eng yaqin 3 do'stingiz yoki hamkasbingizni yozing, har birining yoniga eng kuchli tomonini qo'shing:" },
              { tur: 'variant', s: "Ular orasida sizda yo'q narsani beradigan odam bormi? Masalan: pul, kerakli tanishlar yoki ko'p obunachilar.", v: ["Yo'q, hammasi menga o'xshaydi", 'Bor, lekin birga ish qilmaganmiz', 'Birga kichik ish qilganmiz', 'Birga doimiy ishimiz bor'] }
            ]
          },
          {
            bolim: "Obro'",
            qismlar: [
              { tur: 'royxat', q: 3, s: "Siz xonada yo'qligingizda hamkasblaringiz siz haqingizda qanday 3 ta so'z aytadi deb o'ylaysiz?" },
              { tur: 'variant', s: 'Oxirgi 6 oyda kimdir sizni ishga, xizmatga yoki biror loyihaga tavsiya qildimi?', v: ["Yo'q", 'Eshitganman, lekin aniq emas', 'Bir marta', 'Bir necha marta'] }
            ]
          },
          {
            bolim: 'Shaxsiyat',
            qismlar: [
              { tur: 'royxat', q: 3, s: 'Hayotda hech qachon voz kechmaydigan 3 ta qadriyatingizni yozing:' },
              { tur: 'variant', s: "O'tgan hafta o'zingizga bergan va'dalaringizdan (erta turish, sport, o'qish) nechtasini bajardingiz?", v: ["Va'da bermaganman", 'Kamini', 'Yarmini', 'Deyarli hammasini'] }
            ]
          },
          {
            bolim: 'Odatlar',
            qismlar: [
              {
                tur: 'matritsa', s: 'Quyidagilarni qanchalik tez-tez qilasiz?',
                r: ["Kuniga 10 000 qadam yoki sport", "Kitob o'qish", 'Daromad va xarajatni yozib borish', 'Kun qaydlarini yozish', "O'ylash uchun alohida vaqt ajratish (tafakkur)", 'Kunni oldindan rejalashtirish'],
                v: ['Hech qachon', "Ba'zan", 'Haftada bir necha marta', 'Har kuni']
              }
            ]
          }
        ]
      }
    }
  }
};

/* Shogird profili: birinchi kirishda bir marta to'ldiriladi, keyingi testlarda qayta so'ralmaydi.
   tur: matn | tel | son | variant (variant javobi matn holida saqlanadi) */
const PROFIL = [
  { k: 'ism', tur: 'matn', s: "Ism, familiyangiz (to'liq)", majburiy: true, max: 80, ph: 'Masalan: Aliyev Vali Karimovich' },
  { k: 'tel', tur: 'tel', s: 'Telefon raqamingiz', majburiy: true, ph: '90 123 45 67', izoh: 'Boshqa telefondan kirganingizda shu raqam bilan kirasiz' },
  { k: 'yosh', tur: 'son', s: 'Yoshingiz', majburiy: true, min: 10, max: 90 },
  { k: 'band', tur: 'variant', s: 'Hozir nima bilan bandsiz?', majburiy: true, v: ["O'qiyman", 'Ishlayman', "O'qiyman va ishlayman", 'Hozircha hech biri'] },
  { k: 'kasb', tur: 'matn', s: "Kasbingiz yoki o'qish yo'nalishingiz", majburiy: true, max: 100 },
  { k: 'joy', tur: 'matn', s: "Ish yoki o'qish joyingiz", max: 100 },
  { k: 'staj', tur: 'variant', s: "Shu sohada qancha vaqtdan beri ishlaysiz yoki o'qiysiz?", majburiy: true, v: ['1 yildan kam', '1-3 yil', '3-5 yil', "5 yildan ko'p"] },
  { k: 'oila', tur: 'variant', s: 'Oilaviy holatingiz', majburiy: true, v: ['Oilasiz', 'Oilali'] },
  { k: 'farzand', tur: 'son', s: 'Farzandlaringiz soni', min: 0, max: 20, izoh: "Farzandingiz bo'lmasa, 0 deb yozing" },
  { k: 'kelish', tur: 'variant', s: 'Dasturga qanday keldingiz?', majburiy: true, v: ['O\'zim xohladim', 'Rahbarim tavsiya qildi', "Do'stim chaqirdi", 'Majburiy edi'] },
  { k: 'vaqt', tur: 'variant', s: 'Darsdan tashqari haftasiga qancha vaqt ajrata olasiz?', majburiy: true, v: ['1 soatdan kam', '1-3 soat', '3-5 soat', "5 soatdan ko'p"] },
  { k: 'xalaqit', tur: 'variant', s: 'Darsga kelishingizga nima xalaqit berishi mumkin?', majburiy: true, v: ['Hech narsa xalaqit bermaydi', 'Yakshanba kuni bandman', 'Uzoqda yashayman', "Ishim yoki o'qishim ko'p", 'Boshqa sabab'] },
  { k: 'xalaqit_izoh', tur: 'matn', s: "Boshqa sabab bo'lsa yoki batafsil yozmoqchi bo'lsangiz:", max: 200 },
  { k: 'kutish', tur: 'matn', s: 'Shogirdlik dasturidan nimani kutasiz? Bir-ikki gap bilan yozing', majburiy: true, minSoz: 7, max: 400, q: 2,
    izoh: "Kamida 7 ta so'z. Masalan: «Pulimni to'g'ri boshqarishni va o'z sohamda blog ochishni o'rganmoqchiman»" }
];

function topTest(d, n) {
  const dastur = TESTLAR[d];
  if (!dastur) return null;
  const t = dastur.darslar[n];
  if (!t) return null;
  return { dastur, t };
}

/* Shogirdga beriladigan ko'rinish: bo'lim nomlarisiz */
function ochiq(d, n) {
  const f = topTest(d, n);
  if (!f) return null;
  return {
    d, n, dastur: f.dastur.nom, nom: f.t.nom, vaqt: f.t.vaqt,
    savollar: f.t.savollar.map(s => ({ qismlar: s.qismlar }))
  };
}

function royxat() {
  const out = [];
  Object.keys(TESTLAR).forEach(d => {
    Object.keys(TESTLAR[d].darslar).forEach(n => {
      const t = TESTLAR[d].darslar[n];
      out.push({ d, n: Number(n), dastur: TESTLAR[d].nom, nom: t.nom, mavzu: t.mavzu });
    });
  });
  return out;
}

module.exports = { TESTLAR, PROFIL, topTest, ochiq, royxat };
