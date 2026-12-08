'use strict';
/* Shogirdlar bo'limi: dars oldidan olinadigan holat testlari.
   Test darsdan OLDIN to'ldiriladi: savollar shogirdga o'z bilimidagi bo'shliqni ko'rsatadi,
   dars esa o'sha bo'shliqqa javob beradi. Dastur oxirida o'sha test qayta olinadi.

   Savol qismlari (qismlar) turlari:
     matn    erkin matn, q = qatorlar soni
     royxat  raqamlangan qatorlar, q = nechta; y = raqam o'rniga yorliqlar (ixtiyoriy), ph = maslahat matni
     jadval  ustunlar (u) va qatorlar soni (q)
     foiz    nomlangan foiz maydonlari (m); raqam yoki "bilmayman"
     variant 4 ta variant (v), chapdan o'ngga 0, 1, 2, 3 ball; ball: false bo'lsa ballga qo'shilmaydi (faqat sanoq uchun)
     matritsa qatorlar (r), har biri uchun bitta variant (v); odatlar bali sifatida alohida hisoblanadi
   izoh (ixtiyoriy): test boshidagi tushuntirish; bo'lmasa umumiy matn chiqadi.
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
      },
      2: {
        nom: '2-dars holat testi',
        mavzu: 'Shaxsiyat',
        vaqt: 'Taxminan 30 daqiqa',
        izoh: "Bu testga baho qo'yilmaydi va javoblaringiz ishdagi baholashga hech qachon ishlatilmaydi. Javoblaringizni faqat ustozingiz ko'radi, darsda hech kimga ko'rsatilmaydi. Shuning uchun halol javob bering: test sizning hozirgi holatingizni ko'rsatadi. Shoshilmang, uyda bemalol to'ldiring.",
        savollar: [
          {
            bolim: "O'zini tanish",
            qismlar: [
              { tur: 'royxat', q: 3, s: 'Eng kuchli 3 tomoningizni yozing:' },
              { tur: 'royxat', q: 3, s: 'Eng zaif 3 tomoningizni yozing:' },
              { tur: 'variant', s: "Bu ikki ro'yxatni yozish qanchalik oson bo'ldi?", v: ['Yoza olmadim', "Qiyin bo'ldi", "Biroz o'yladim", 'Oson yozdim'] },
              { tur: 'matn', q: 1, s: "Sizni yaxshi taniydigan odam (ota-ona, do'st) sizning eng zaif tomoningiz deb nimani aytadi?" }
            ]
          },
          {
            bolim: "Introvert yoki ekstrovert (ballsiz)",
            qismlar: [
              { tur: 'variant', ball: false, s: "Ko'p odam bilan bir kun o'tkazgandan keyin o'zingizni qanday his qilasiz?", v: ['Charchayman, yolg\'iz qolgim keladi', 'Biroz charchayman', "Farqi yo'q", "Kuch olaman, yana odamlar orasida bo'lgim keladi"] }
            ]
          },
          {
            bolim: 'Zaif nuqtalar',
            qismlar: [
              { tur: 'matn', q: 2, s: "Oxirgi oyda jahl, qo'rquv, dangasalik yoki biror xohish sabab qilgan (yoki qila olmagan) ishingiz bormi, keyin afsuslangan? Bittasini yozing:" },
              { tur: 'variant', ball: false, s: "Sizni ko'proq qaysi biri yengadi?", v: ['Jahl', "Qo'rquv", 'Dangasalik', 'Xohish (telefon, ovqat, uyqu)'] },
              { tur: 'variant', s: "Shunday paytda o'zingizni to'xtata olasizmi?", v: ['Deyarli hech qachon', "Ba'zan", "Ko'pincha", 'Deyarli doim'] }
            ]
          },
          {
            bolim: 'Hissiy intellekt',
            qismlar: [
              { tur: 'variant', s: 'Bir ota-ona yoki mijoz siz bilan baland ovozda, nohaq gapira boshladi. Birinchi 10 soniyada nima qilasiz?', v: ["Men ham ovozimni ko'taraman", "Darrov o'zimni oqlashga tushaman", 'Indamayman, lekin ichimda qaynab ketaman', "Bir oz to'xtab, keyin javob beraman"] },
              { tur: 'matn', q: 1, s: "O'sha paytda ichingizda nima bo'ladi? Shu tuyg'uni bir-ikki so'z bilan nomlang:" },
              { tur: 'variant', s: "Hamkasbingiz xafa bo'lib yurganini odatda qachon sezasiz?", v: ['Sezmayman', 'Boshqalar aytganda', "U o'zi aytganda", 'Yuzidan, gapidan darrov sezaman'] }
            ]
          },
          {
            bolim: "Tanqidni qabul qilish (ballsiz, matnni tahlil qilamiz)",
            qismlar: [
              { tur: 'matn', q: 2, s: 'Oxirgi marta kimdir kamchiligingizni yuzingizga aytganini yozing: kim, nima dedi va siz unga nima deb javob berdingiz?' },
              { tur: 'variant', ball: false, s: "O'sha gapdan keyin nimanidir o'zgartirdingizmi?", v: ["Esimda yo'q", "Yo'q, u noto'g'ri edi", "Yo'q, lekin u to'g'ri edi", "Ha, o'zgartirdim"] },
              { tur: 'variant', ball: false, s: 'Atrofingizdagilar (rahbar, hamkasb, oila) sizga kamchiligingizni qanchalik tez-tez aytishadi?', v: ['Hech kim aytmaydi', 'Kamdan-kam', "Ba'zan", 'Tez-tez aytishadi'] }
            ]
          },
          {
            bolim: 'Shaxsiyat qanday shakllanadi',
            qismlar: [
              { tur: 'royxat', q: 2, y: ['Yaxshi', 'Yomon'], s: "Oiladan o'tgan, hozir ham sizda bor bitta yaxshi va bitta yomon odatni yozing:" },
              { tur: 'variant', ball: false, s: "Sizni bugungi odamga aylantirishda eng kuchli ta'sir qaysi bo'lgan?", v: ['Oila', "Do'stlar va atrofdagilar", 'Kitoblar', "Boshdan o'tgan qiyinchiliklar"] },
              { tur: 'variant', s: "Fe'l-atvoringizdagi biror narsani o'zingiz ataylab o'zgartirganmisiz?", v: ["Yo'q, hech qachon", "O'ylab ko'rganman, lekin qilmaganman", "Bir marta urinib ko'rganman", "Ha, bir nechtasini o'zgartirganman"] }
            ]
          },
          {
            bolim: 'Oliy maqsad',
            qismlar: [
              { tur: 'matn', q: 1, s: 'Hayotda nima uchun intilyapsiz? Bir gapda yozing:' },
              { tur: 'variant', s: 'Bu savolga oldin javob berganmisiz?', v: ["Hech o'ylamaganman", "O'ylaganman, lekin aniq javobim yo'q", 'Aniq javobim bor, lekin yozmaganman', "Yozib qo'yganman"] },
              { tur: 'variant', s: "Bugungi kuningizdagi ishlarning qanchasi shu maqsadga xizmat qiladi?", v: ['Bilmayman', 'Kami', 'Yarmi', "Ko'pi"] }
            ]
          },
          {
            bolim: 'Qadriyat',
            qismlar: [
              { tur: 'matn', q: 2, s: "Oxirgi bir oyda o'zingiz muhim deb bilgan narsa (halollik, oila, ilm, hurmat va h.k.) pul, qulaylik yoki boshqalarning gapi bilan to'qnashgan bitta holatni yozing:" },
              { tur: 'variant', s: 'O\'sha holatda qaysi birini tanladingiz?', v: ['Bunday holat esimga kelmadi', 'Pul yoki qulaylikni', "Ikkalasining o'rtasini", 'Muhim deb bilganimni'] }
            ]
          },
          {
            bolim: 'Prinsip',
            qismlar: [
              { tur: 'royxat', q: 3, ph: 'Men hech qachon ...', s: '"Men hech qachon ... qilmayman" deb aytadigan 3 ta qoidangizni yozing:' },
              { tur: 'variant', s: 'Oxirgi oyda kimgadir "yo\'q" deganmisiz, "ha" desangiz oson yoki foydali bo\'lsa ham?', v: ['"Yo\'q" deyishga qiynalaman', "Esimda yo'q", 'Bir marta', 'Bir necha marta'] },
              { tur: 'variant', s: 'Yuqoridagi qoidalaringizdan birortasini oxirgi oyda buzganmisiz?', v: ["Bunday qoidam yo'q", 'Ha, bir necha marta', 'Bir marta', "Yo'q, buzmadim"] }
            ]
          },
          {
            bolim: 'Xarakter',
            qismlar: [
              { tur: 'matn', q: 1, s: "Hech kim ko'rmayotganda boshqacha qiladigan bitta ishingizni yozing (yaxshi yoki yomon bo'lishi mumkin):" },
              { tur: 'variant', s: "Odamlar oldida va yolg'iz qolganingizda o'zingizni qanchalik bir xil tutasiz?", v: ['Ancha farq qiladi', 'Biroz farq qiladi', 'Deyarli bir xil', "To'liq bir xil"] },
              { tur: 'variant', s: "Telefoningizda oxirgi bir haftaning ekran vaqtini oching (Sozlamalar → Ekran vaqti yoki Digital Wellbeing). Kuniga o'rtacha qancha?", v: ["6 soatdan ko'p", '4–6 soat', '2–4 soat', '2 soatdan kam'] }
            ]
          },
          {
            bolim: 'Odat',
            qismlar: [
              { tur: 'matn', q: 1, s: "Oxirgi bir yilda boshlab, keyin tashlab qo'ygan bitta odatingizni yozing (sport, kitob, erta turish va h.k.):" },
              { tur: 'variant', s: 'U qancha davom etdi?', v: ['1 haftadan kam', '1–4 hafta', '1–3 oy', "3 oydan ko'p"] },
              { tur: 'variant', ball: false, s: "Nega to'xtadi?", v: ['Vaqt topolmadim', 'Esimdan chiqib ketdi', "Natija ko'rinmadi", 'Bir kun qoldirdim, keyin qaytmadim'] }
            ]
          },
          {
            bolim: 'Sinbook (kunni ko\'rib chiqish)',
            qismlar: [
              { tur: 'matn', q: 1, s: 'Kecha qilgan bitta xatongizni yozing (ishda, uyda yoki odamlar bilan):' },
              { tur: 'variant', s: "Shu xatoni kecha kechqurun o'ylab ko'rganmidingiz yoki hozir esladingizmi?", v: ['Hech narsa esimga kelmadi', 'Hozir esladim', "Kecha o'ylaganman", "Kecha yozib qo'yganman"] },
              { tur: 'matn', q: 1, s: 'Shu xato takrorlanmasligi uchun ertaga nima qilasiz?' }
            ]
          },
          {
            bolim: 'Yillik maqsad',
            qismlar: [
              { tur: 'royxat', q: 3, s: '2027-yil uchun 3 ta maqsadingizni yozing:' },
              { tur: 'variant', s: 'Yil oxirida maqsadga yetganingizni qanday bilasiz?', v: ['Bilmayman', 'Sezib qolaman', 'Taxminan bilaman', 'Aniq raqam yoki sana bilan bilaman'] },
              { tur: 'matn', q: 1, s: 'Shu maqsadlardan biri uchun har kuni nima qilasiz?' }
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
    d, n, dastur: f.dastur.nom, nom: f.t.nom, vaqt: f.t.vaqt, izoh: f.t.izoh || '',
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
