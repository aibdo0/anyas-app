// معاينة شاشة الترحيب من الإعدادات دون مسح بيانات التطبيق ودون تغيير أي إعداد محفوظ.
(function () {
  "use strict";
  var button = document.getElementById("previewWelcomeButton");
  var overlay = document.getElementById("firstRunOverlay");
  if (!button || !overlay) return;
  var open = false;
  function close() {
    if (!open) return;
    open = false;
    overlay.hidden = true;
    document.body.classList.remove("first-run-open");
    document.querySelectorAll(".page, .bottom-nav").forEach(function (p) { p.inert = false; });
    document.removeEventListener("keydown", onKey, true);
    overlay.removeEventListener("click", onClick, true);
  }
  function onKey(e) { if (e.key === "Escape") { e.preventDefault(); close(); } }
  function onClick(e) {
    if (e.target.closest("button")) { e.preventDefault(); e.stopPropagation(); close(); }
  }
  button.addEventListener("click", function () {
    if (open) return;
    open = true;
    overlay.querySelectorAll("[data-onboarding-step]").forEach(function (s) { s.hidden = s.dataset.onboardingStep !== "1"; });
    overlay.hidden = false;
    document.body.classList.add("first-run-open");
    document.querySelectorAll(".page, .bottom-nav").forEach(function (p) { p.inert = true; });
    document.addEventListener("keydown", onKey, true);
    overlay.addEventListener("click", onClick, true);
  });
})();
