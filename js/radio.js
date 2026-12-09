/* الإذاعة: بث مباشر عبر الإنترنت من خوادم MP3Quran. القائمة مختارة وثابتة داخل التطبيق.
   لا تشغيل تلقائي. لا يعمل دون إنترنت. لا يغيّر أصوات الأذان والتذكير. */
(function () {
  "use strict";
  var BASE = "https://backup.qurango.net/radio/";
  var GROUPS = [
    ["تلاوات", [
      ["مشاري العفاسي", "mishary_alafasi"],
      ["ماهر المعيقلي", "maher"],
      ["سعود الشريم", "saud_alshuraim"],
      ["محمود خليل الحصري", "mahmoud_khalil_alhussary"],
      ["محمد صديق المنشاوي", "mohammed_siddiq_alminshawi"],
      ["عبدالباسط عبدالصمد", "abdulbasit_abdulsamad"],
      ["منوّعة لمختلف القراء", "mix"]
    ]]
  ];
  var api = { GROUPS: GROUPS, BASE: BASE };
  if (typeof window !== "undefined") window.AnyasRadio = api;
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document === "undefined") return;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var audio = null, active = null, retryTimer = null;
  function clearRetry() { if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; } }
  function setState(slug, state, msg) {
    document.querySelectorAll("#radioList .rd-row").forEach(function (r) {
      var on = r.dataset.slug === slug;
      r.classList.toggle("is-playing", on && state === "playing");
      var b = r.querySelector("button"), st = r.querySelector(".rd-state");
      if (on) { b.textContent = state === "playing" || state === "loading" ? "إيقاف" : "تشغيل"; st.textContent = msg || ""; }
      else { b.textContent = "تشغيل"; st.textContent = ""; }
    });
  }
  function hasNative() {
    return !!(window.AnyasAndroid && typeof window.AnyasAndroid.startRadio === "function");
  }
  function stop() {
    clearRetry();
    if (hasNative()) { try { window.AnyasAndroid.stopRadio(); } catch (e) {} }
    if (audio) { try { audio.pause(); } catch (e) {} audio.removeAttribute("src"); try { audio.load(); } catch (e) {} }
    var old = active; active = null; if (old) setState(old, "idle");
  }
  function play(slug, title, retried) {
    if (!navigator.onLine) { stop(); setState(slug, "error", "لا يوجد اتصال بالإنترنت"); return; }
    if (hasNative()) { playNative(slug, title); return; }
    if (!retried) stop();
    audio = audio || document.getElementById("radioAudio");
    audio.dataset.mediaTitle = title;
    active = slug; setState(slug, "loading", retried ? "جارٍ إعادة المحاولة…" : "جارٍ الاتصال بالبث…");
    function fail() {
      if (active !== slug) return;
      if (!retried) {
        clearRetry();
        retryTimer = setTimeout(function () {
          retryTimer = null;
          var pg = document.getElementById("page-radio");
          if (active === slug && pg && pg.classList.contains("active")) play(slug, title, true);
          else if (active === slug) { active = null; setState(slug, "idle"); }
        }, 1500);
        setState(slug, "loading", "جارٍ إعادة المحاولة…"); return;
      }
      active = null; setState(slug, "error", "تعذّر تشغيل هذا البث الآن. جرّب لاحقًا.");
    }
    audio.onplaying = function () { if (active === slug) setState(slug, "playing", "يعمل الآن"); };
    audio.onerror = fail;
    audio.onpause = function () { if (active === slug && retryTimer === null && audio.getAttribute("src")) { active = null; setState(slug, "idle"); } };
    audio.src = BASE + slug;
    var pr = audio.play();
    if (pr && pr.catch) pr.catch(function (e) { if (e && e.name === "AbortError") return; fail(); });
  }
  // في تطبيق أندرويد: التلاوة تعمل في الخدمة الأمامية نفسها التي تشغّل الإذاعة،
  // فيظهر إشعار باسم القارئ وزر إيقاف، ويُزال عند الإيقاف أو الخطأ.
  function playNative(slug, title) {
    if (active) stop();
    active = slug;
    setState(slug, "loading", "جارٍ الاتصال بالبث…");
    try {
      window.AnyasAndroid.startRadio(BASE + slug, title);
    } catch (error) {
      active = null; setState(slug, "error", "تعذّر التشغيل على هذا الجهاز"); return;
    }
    setTimeout(function () {
      if (active !== slug) return;
      var stillPlaying = false;
      try { stillPlaying = !!window.AnyasAndroid.isRadioPlaying(); } catch (error) { stillPlaying = true; }
      if (stillPlaying) setState(slug, "playing", "يعمل الآن");
      else { active = null; setState(slug, "error", "تعذّر تشغيل هذا البث الآن. جرّب لاحقًا."); }
    }, 2600);
    syncWithService();
  }

  // الزر يتبع التشغيل الفعلي: لو توقّف البث من الإشعار أو انقطع، يرجع إلى «تشغيل» وحده.
  var syncTimer = null;
  function syncWithService() {
    if (syncTimer || !hasNative()) return;
    syncTimer = setInterval(function () {
      if (!active) { clearInterval(syncTimer); syncTimer = null; return; }
      var live = true;
      try { live = !!window.AnyasAndroid.isRadioPlaying(); } catch (error) { live = true; }
      if (!live) { var old = active; active = null; setState(old, "idle"); }
    }, 4000);
  }

  function render() {
    var host = document.getElementById("radioList");
    if (!host || host.dataset.done) return;
    host.innerHTML = GROUPS.map(function (g) {
      return '<h3 class="rd-head">' + esc(g[0]) + '</h3>' + g[1].map(function (it) {
        return '<div class="rd-row" data-slug="' + it[1] + '" data-title="' + esc(it[0]) + '"><div class="rd-copy"><strong>' + esc(it[0]) + '</strong><small class="rd-state"></small></div><button type="button">تشغيل</button></div>';
      }).join("");
    }).join("");
    host.dataset.done = "1";
    host.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var row = b.closest(".rd-row");
      if (active === row.dataset.slug) stop(); else play(row.dataset.slug, row.dataset.title);
    });
  }
  document.addEventListener("click", function (e) { if (e.target.closest('[data-more-go="radio"]')) render(); });
  // Card X (explicit stop) releases the live stream so no transfer or reconnect continues.
  document.addEventListener("anyas:mediastop", function () { if (active || retryTimer !== null || (audio && audio.getAttribute("src"))) stop(); });
  // Leaving the radio page while a reconnect is pending cancels it, so nothing restarts later.
  function hookLeave() {
    var g = window.goToPage;
    if (typeof g !== "function" || g.__radioHook) return;
    var w = function (id) { if (id !== "radio" && retryTimer !== null) stop(); return g.apply(this, arguments); };
    w.__radioHook = true; window.goToPage = w;
  }
  if (document.readyState === "complete") hookLeave(); else window.addEventListener("load", hookLeave);
})();
