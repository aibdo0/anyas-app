/* يوم المسلم: طيّ قسم «زاد يومك» (آية وحديث ودعاء، أطول قسم في الصفحة). الباقي يبقى ظاهرًا.
   لا يغيّر أي عنصر ولا معرّفًا؛ يخفي المحتوى بصريًا فقط ويحفظ اختيار المستخدم. */
(function () {
  "use strict";
  var KEY = "anyas_tasks_fold";
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* التخزين غير متاح */ } }

  function init() {
    var sec = document.querySelector("#yawmRoot .yw-sec");
    var head = sec && sec.querySelector(".yw-h");
    if (!sec || !head || sec.dataset.foldReady) return !!sec;
    sec.dataset.foldReady = "1";
    var state = load();
    var open = !!state.zad;
    var sub = document.createElement("span");
    sub.className = "yw-fold-sub"; sub.textContent = "آية وحديث ودعاء";
    var chev = document.createElement("span");
    chev.className = "yw-fold-chevron"; chev.setAttribute("aria-hidden", "true");
    head.appendChild(sub); head.appendChild(chev);
    head.setAttribute("role", "button"); head.setAttribute("tabindex", "0");
    function apply() { sec.classList.toggle("is-folded", !open); head.setAttribute("aria-expanded", String(open)); }
    function toggle() { open = !open; state = load(); state.zad = open; save(state); apply(); }
    head.addEventListener("click", toggle);
    head.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    apply();
    return true;
  }
  function start() {
    if (init()) return;
    var n = 0, t = setInterval(function () { if (init() || ++n > 40) clearInterval(t); }, 250);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
