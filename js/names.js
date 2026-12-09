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
  var api = { GROUPS: GROUPS };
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
      host.innerHTML = GROUPS.map(function (g) {
        var text = Q.ayahs[g[0] - 1][g[1] - 1];
        return '<article class="nm-card"><div class="nm-names">' + g[2].map(function (n) { return '<span class="nm-chip">' + esc(n) + "</span>"; }).join("") +
          '</div><p class="nm-verse">' + esc(text) + '</p><small class="nm-ref">سورة ' + esc(SURAH[g[0]] || "") + " · الآية " + ar(g[1]) + "</small></article>";
      }).join("");
      host.dataset.done = "1";
    }, function () { host.textContent = "تعذّر تحميل نص القرآن. افتح التطبيق مرة أخرى."; });
  }
  api.render = render;
  document.addEventListener("click", function (e) {
    var b = e.target.closest('[data-more-go="names"]');
    if (b) render();
  });
})();
