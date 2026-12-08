/* أنياس — الصفحات التي كانت تُعبّأ فقط عند الضغط على زر معيّن تُعبّأ عند فتحها.
   القرآن: يُفتح على آخر موضع قراءة أو أول صفحة بدل شاشة فارغة.
   أسماء الله الحسنى: تُرسم القائمة عند الدخول بدل أن تبقى فارغة. */
(function () {
  "use strict";

  function isActive(id) {
    var page = document.getElementById(id);
    return !!page && page.classList.contains("active");
  }

  // ---------- القرآن ----------
  function quranLastPage() {
    try {
      var saved = JSON.parse(localStorage.getItem("anyas_quran_last") || "null");
      if (saved && saved.p) return Number(saved.p) || 0;
    } catch (error) { /* التخزين اختياري */ }
    return 0;
  }

  function hydrateQuran() {
    var reader = document.getElementById("quranReader");
    if (!reader || !isActive("page-quran")) return;
    if (reader.children.length || reader.dataset.opening === "1") return;
    reader.dataset.opening = "1";
    var target = quranLastPage() || 1;
    Promise.resolve(window.anyasQuranLoad && window.anyasQuranLoad())
      .then(function () { return window.anyasQuranOpenPage && window.anyasQuranOpenPage(target); })
      .catch(function () {
        reader.innerHTML = '<p class="quran-empty">تعذّر تحميل المصحف. حاول مرة أخرى.</p>';
      })
      .then(function () { reader.dataset.opening = "0"; });
  }

  // ---------- أسماء الله الحسنى ----------
  function hydrateNames() {
    var host = document.getElementById("namesList");
    if (!host || !isActive("page-names")) return;
    if (host.dataset.done || host.children.length) return;
    if (window.AnyasNames && typeof window.AnyasNames.render === "function") window.AnyasNames.render();
  }

  function run() { hydrateQuran(); hydrateNames(); }

  function watch(id) {
    var page = document.getElementById(id);
    if (!page) return;
    new MutationObserver(run).observe(page, { attributes: true, attributeFilter: ["class"] });
  }

  function init() {
    watch("page-quran");
    watch("page-names");
    run();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
