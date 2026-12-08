/* أسماء الله الحسنى: مختارات من القرآن. نص الآية يُقرأ كما هو من بيانات تنزيل دون أي تعديل.
   القائمة مختارة وغير حصرية. أسماء الله لا تنحصر في ما يظهر هنا. */
(function () {
  "use strict";
  /* [سورة، آية، [الأسماء في الآية]]. كل اسم ضمن قائمة الأسماء "من الكتاب" في المصدر المذكور،
     والآية تذكره صفةً لله تعالى في سياقها. */
  var GROUPS = [
    [1, 3, ["الرحمن", "الرحيم"]],
    [2, 37, ["التواب", "الرحيم"]],
    [2, 127, ["السميع", "العليم"]],
    [2, 255, ["الحي", "القيوم", "العلي", "العظيم"]],
    [3, 173, ["الوكيل"]],
    [6, 65, ["القادر"]],
    [6, 103, ["اللطيف", "الخبير"]],
    [22, 6, ["الحق"]],
    [34, 26, ["الفتاح", "العليم"]],
    [38, 9, ["العزيز", "الوهاب"]],
    [38, 66, ["العزيز", "الغفار"]],
    [42, 9, ["الولي"]],
    [51, 58, ["الرزاق", "المتين"]],
    [52, 28, ["البر", "الرحيم"]],
    [57, 3, ["الأول", "الآخر", "الظاهر", "الباطن"]],
    [59, 23, ["الملك", "القدوس", "السلام", "المؤمن", "المهيمن", "العزيز", "الجبار", "المتكبر"]],
    [59, 24, ["الخالق", "البارئ", "المصور"]],
    [82, 6, ["الكريم"]],
    [85, 14, ["الغفور", "الودود"]],
    [85, 15, ["المجيد"]],
    [112, 2, ["الصمد"]]
  ];
  var SURAH = {1:"الفاتحة",2:"البقرة",3:"آل عمران",6:"الأنعام",22:"الحج",34:"سبأ",38:"ص",42:"الشورى",51:"الذاريات",52:"الطور",57:"الحديد",59:"الحشر",82:"الانفطار",85:"البروج",112:"الإخلاص"};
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
