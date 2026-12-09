/* أسماء الله الحسنى التي ذُكرت في القرآن الكريم. كل اسم مذكور في الآية التي تحته،
   ونص الآية يُقرأ كما هو من بيانات تنزيل دون أي تعديل. القائمة غير حصرية. */
(function () {
  "use strict";
  /* [سورة، آية، [الأسماء في الآية]]. الاسم موجود في الآية نفسها، والآية تذكره في سياق الثناء على الله. */
  var GROUPS = [
    [2, 32, ["الحكيم"]],
    [2, 37, ["التواب"]],
    [2, 115, ["الواسع"]],
    [2, 117, ["البديع"]],
    [2, 127, ["العليم", "السميع"]],
    [2, 143, ["الرؤوف"]],
    [2, 255, ["العظيم", "العلي", "الحي", "القيوم"]],
    [3, 8, ["الوهاب"]],
    [3, 9, ["الجامع"]],
    [3, 26, ["مالك الملك"]],
    [3, 98, ["الشهيد"]],
    [3, 173, ["الوكيل"]],
    [4, 6, ["الحسيب"]],
    [4, 85, ["المقيت"]],
    [4, 99, ["العفو"]],
    [5, 117, ["الرقيب"]],
    [6, 57, ["الحكم"]],
    [6, 65, ["القادر"]],
    [6, 103, ["اللطيف", "الخبير"]],
    [10, 107, ["الغفور"]],
    [11, 57, ["الحفيظ"]],
    [11, 61, ["المجيب"]],
    [13, 9, ["المتعال"]],
    [13, 16, ["القهار", "الواحد"]],
    [22, 6, ["الحق"]],
    [22, 40, ["القوي"]],
    [22, 54, ["الهادي"]],
    [22, 62, ["الكبير"]],
    [22, 64, ["الحميد", "الغني"]],
    [23, 116, ["الكريم"]],
    [24, 35, ["النور"]],
    [34, 26, ["الفتاح"]],
    [39, 5, ["الغفار"]],
    [40, 15, ["الرفيع"]],
    [42, 9, ["الولي"]],
    [42, 11, ["البصير"]],
    [51, 58, ["الرزاق", "المتين"]],
    [52, 28, ["البر"]],
    [54, 55, ["المقتدر"]],
    [55, 27, ["ذو الجلال والإكرام"]],
    [57, 3, ["الأول", "الآخر", "الظاهر", "الباطن"]],
    [59, 22, ["الله", "الرحمن", "الرحيم"]],
    [59, 23, ["الملك", "القدوس", "السلام", "المؤمن", "المهيمن", "العزيز", "الجبار", "المتكبر"]],
    [59, 24, ["الخالق", "البارئ", "المصور"]],
    [64, 17, ["الشكور", "الحليم"]],
    [85, 14, ["الودود"]],
    [85, 15, ["المجيد"]],
    [112, 2, ["الصمد"]]
  ];
  var SURAH = {2:"البقرة", 3:"آل عمران", 4:"النساء", 5:"المائدة", 6:"الأنعام", 10:"يونس", 11:"هود", 13:"الرعد", 22:"الحج", 23:"المؤمنون", 24:"النور", 34:"سبأ", 39:"الزمر", 40:"غافر", 42:"الشورى", 51:"الذاريات", 52:"الطور", 54:"القمر", 55:"الرحمن", 57:"الحديد", 59:"الحشر", 64:"التغابن", 85:"البروج", 112:"الإخلاص"};
  var SUNNAH = ["القابض", "الباسط", "الخافض", "الرافع", "المعز", "المذل", "العدل", "الجليل", "الباعث", "المحصي", "المبدئ", "المعيد", "المحيي", "المميت", "الواجد", "الماجد", "المقدم", "المؤخر", "الوالي", "المنتقم", "المقسط", "المغني", "المانع", "الضار", "النافع", "الباقي", "الوارث", "الرشيد", "الصبور"];
  var HADITH = { ref: "جامع الترمذي ٣٥٠٧", grade: "حكم دار السلام: ضعيف",
    text: "عن أبي هريرة أن رسول الله ﷺ قال: «إن لله تسعةً وتسعين اسمًا، مائةً غير واحد، من أحصاها دخل الجنة» — وذكر الأسماء في الحديث." };
  var api = { GROUPS: GROUPS, SUNNAH: SUNNAH, HADITH: HADITH };
  if (typeof window !== "undefined") window.AnyasNames = api;
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document === "undefined") return;

  function ar(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function loadQuran() {
    if (window.ANIAS_QURAN) return Promise.resolve(window.ANIAS_QURAN);
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = "data/quran-full.js"; s.onload = function () { res(window.ANIAS_QURAN); }; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  function render() {
    var host = document.getElementById("namesList");
    if (!host || host.dataset.done) return;
    loadQuran().then(function (Q) {
      var cards = GROUPS.map(function (g) {
        var text = Q.ayahs[g[0] - 1][g[1] - 1];
        return '<article class="nm-card"><div class="nm-names">' + g[2].map(function (n) { return '<span class="nm-chip">' + esc(n) + "</span>"; }).join("") +
          '</div><p class="nm-verse">' + esc(text) + '</p><small class="nm-ref">سورة ' + esc(SURAH[g[0]] || "") + " · الآية " + ar(g[1]) + "</small></article>";
      }).join("");
      var quranTotal = GROUPS.reduce(function (n, g) { return n + g[2].length; }, 0);
      var head = function (title, sub) {
        return '<div class="nm-section-head" style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:18px 2px 10px;padding-top:14px;border-top:1px solid var(--line)">' +
          '<strong style="font-size:14px;color:var(--ink)">' + esc(title) + "</strong>" +
          '<small style="font-size:10px;color:var(--muted)">' + esc(sub) + "</small></div>";
      };
      var total = quranTotal + SUNNAH.length;
      var totalNote = '<p class="nm-intro nm-total">مجموع ما في الصفحة ' + ar(total) + " اسمًا: " + ar(quranTotal) +
        " في قسم القرآن، و" + ar(SUNNAH.length) + " في رواية الترمذي. والرفيع مذكور في القرآن وليس في رواية الترمذي، فالمجموع لا يساوي تسعة وتسعين.</p>";
      var tirmidhi = '<article class="nm-tirmidhi">' +
        '<header class="nm-tirmidhi-head">' +
          '<span class="nm-tirmidhi-eyebrow">أسماء الله الحسنى</span>' +
          '<h3 class="nm-tirmidhi-title">من رواية الترمذي</h3>' +
          '<span class="nm-tirmidhi-meta">' + ar(SUNNAH.length) + ' اسمًا · إسناده ضعيف</span>' +
        '</header>' +
        '<div class="nm-tirmidhi-names">' + SUNNAH.map(function (n) {
          return '<span class="nm-tirmidhi-name">' + esc(n) + '</span>';
        }).join("") + '</div>' +
        '<div class="nm-tirmidhi-hadith">' +
          '<p class="nm-tirmidhi-text">' + esc(HADITH.text) + '</p>' +
          '<div class="nm-tirmidhi-foot">' +
            '<span class="nm-tirmidhi-ref">' + esc(HADITH.ref) + '</span>' +
            '<span class="nm-tirmidhi-grade">' + esc(HADITH.grade) + '</span>' +
          '</div>' +
        '</div>' +
      '</article>';
      host.innerHTML = head("من القرآن", ar(GROUPS.length) + " آية · " + ar(quranTotal) + " اسمًا") + cards +
        tirmidhi + totalNote;
      host.dataset.done = "1";
    }, function () { host.textContent = "تعذّر تحميل نص القرآن. افتح التطبيق مرة أخرى."; });
  }
  api.render = render;
  document.addEventListener("click", function (e) {
    var b = e.target.closest('[data-more-go="names"]');
    if (b) render();
  });
})();
