/* أنياس — لوحة الآية: صف إجراءات واحد (مفضلة، نسخ النص، مشاركة) أسفل نص الآية،
   والعنوان في سطره وحده. لا تغيير في الألوان أو الخطوط أو أحجام الأزرار. */
(function () {
  "use strict";
  function tidy() {
    var sheet = document.getElementById("quranVerseSheet");
    if (!sheet) return;
    var head = sheet.querySelector(".quran-verse-head");
    var ref = document.getElementById("quranVerseRef");
    var fav = document.getElementById("quranFav");
    var copy = document.getElementById("quranCopy");
    var share = document.getElementById("quranShare");
    var text = document.getElementById("quranVerseText");
    if (!head || !ref || !fav || !copy || !share || !text) return;

    var row = sheet.querySelector(".quran-action-row");
    if (!row) {
      row = document.createElement("div");
      row.className = "quran-action-row";
      text.parentNode.insertBefore(row, text.nextSibling);
    }
    if (row.dataset.built === "1") return;
    [fav, copy, share].forEach(function (el) {
      if (el.parentNode !== row) row.appendChild(el);
    });
    row.dataset.built = "1";
  }
  function start() {
    tidy();
    var sheet = document.getElementById("quranVerseSheet");
    if (sheet && typeof MutationObserver === "function") {
      new MutationObserver(tidy).observe(sheet, { attributes: true, attributeFilter: ["hidden"] });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
