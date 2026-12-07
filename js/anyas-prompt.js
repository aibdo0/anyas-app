/* أنياس — لوحة إدخال نص داخل التطبيق (كلمة مرور النسخة المشفّرة) بدل نافذة أندرويد الافتراضية.
   ترجع Promise: النص عند التأكيد، أو null عند الإلغاء. */
(function () {
  "use strict";
  var built = false, overlay = null, input = null, titleEl = null, hintEl = null, okBtn = null, resolver = null;

  function build() {
    if (built) return;
    built = true;
    overlay = document.createElement("div");
    overlay.className = "tp-overlay";
    overlay.hidden = true;
    overlay.innerHTML =
      '<section class="tp-sheet" role="dialog" aria-modal="true" aria-label="إدخال">' +
      '<div class="tp-grip" aria-hidden="true"></div>' +
      '<h2 class="tp-title">إدخال</h2>' +
      '<p class="tp-hint" hidden></p>' +
      '<input class="tp-input" type="password" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<div class="tp-actions"><button type="button" class="tp-cancel">إلغاء</button>' +
      '<button type="button" class="tp-ok">تم</button></div>' +
      "</section>";
    document.body.appendChild(overlay);
    titleEl = overlay.querySelector(".tp-title");
    hintEl = overlay.querySelector(".tp-hint");
    input = overlay.querySelector(".tp-input");
    okBtn = overlay.querySelector(".tp-ok");
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay || e.target.closest(".tp-cancel")) { finish(null); return; }
      if (e.target.closest(".tp-ok")) finish(input.value);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); finish(input.value); }
      if (e.key === "Escape") { e.preventDefault(); finish(null); }
    });
  }

  function finish(value) {
    if (overlay) overlay.hidden = true;
    var r = resolver;
    resolver = null;
    if (input) input.value = "";
    if (r) r(value);
  }

  window.anyasAskPassword = function (title, hint) {
    build();
    titleEl.textContent = title || "كلمة المرور";
    if (hint) { hintEl.textContent = hint; hintEl.hidden = false; } else { hintEl.hidden = true; }
    input.value = "";
    overlay.hidden = false;
    okBtn.disabled = false;
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 60);
    return new Promise(function (res) { resolver = res; });
  };
})();
