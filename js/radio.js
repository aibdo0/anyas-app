/* الإذاعة: بث مباشر عبر الإنترنت من خوادم MP3Quran. القائمة مختارة وثابتة داخل التطبيق.
   لا تشغيل تلقائي. لا يعمل دون إنترنت. لا يغيّر أصوات الأذان والتذكير. */
(function () {
  "use strict";
  var BASE = "https://backup.qurango.net/radio/";
  var GROUPS = [
    ["تلاوات", [
      ["مشاري العفاسي", "mishary_alafasi"],
      ["ماهر المعيقلي", "maher"],
      ["عبدالرحمن السديس", "abdulrahman_alsudaes"],
      ["سعود الشريم", "saud_alshuraim"],
      ["محمود خليل الحصري", "mahmoud_khalil_alhussary"],
      ["محمد صديق المنشاوي", "mohammed_siddiq_alminshawi"],
      ["عبدالباسط عبدالصمد", "abdulbasit_abdulsamad"],
      ["منوّعة لمختلف القراء", "mix"]
    ]],
    ["برامج مسموعة (كما تسمّيها الجهة المصدر)", [
      ["في ظلال السيرة النبوية", "fi_zilal_alsiyra"],
      ["المختصر في السيرة النبوية", "almukhtasar_fi_alsiyra"],
      ["قصص الأنبياء", "alanbiya"],
      ["المختصر في تفسير القرآن الكريم", "mukhtasartafsir"]
    ]]
  ];
  var api = { GROUPS: GROUPS, BASE: BASE };
  if (typeof window !== "undefined") window.AnyasRadio = api;
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document === "undefined") return;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var audio = null, active = null;
  function setState(slug, state, msg) {
    document.querySelectorAll("#radioList .rd-row").forEach(function (r) {
      var on = r.dataset.slug === slug;
      r.classList.toggle("is-playing", on && state === "playing");
      var b = r.querySelector("button"), st = r.querySelector(".rd-state");
      if (on) { b.textContent = state === "playing" || state === "loading" ? "إيقاف" : "تشغيل"; st.textContent = msg || ""; }
      else { b.textContent = "تشغيل"; st.textContent = ""; }
    });
  }
  function stop() {
    if (audio) { try { audio.pause(); } catch (e) {} audio.removeAttribute("src"); try { audio.load(); } catch (e) {} }
    var old = active; active = null; if (old) setState(old, "idle");
  }
  function play(slug, title) {
    if (!navigator.onLine) { stop(); setState(slug, "error", "لا يوجد اتصال بالإنترنت"); return; }
    stop();
    audio = audio || document.getElementById("radioAudio");
    audio.dataset.mediaTitle = title;
    active = slug; setState(slug, "loading", "جارٍ الاتصال بالبث…");
    audio.onplaying = function () { if (active === slug) setState(slug, "playing", "يعمل الآن"); };
    audio.onerror = function () { if (active === slug) { active = null; setState(slug, "error", "تعذّر تشغيل هذا البث الآن. جرّب لاحقًا."); } };
    audio.onstalled = function () { if (active === slug && audio.paused) setState(slug, "loading", "جارٍ الاتصال بالبث…"); };
    audio.src = BASE + slug;
    var pr = audio.play();
    if (pr && pr.catch) pr.catch(function () { if (active === slug) { active = null; setState(slug, "error", "تعذّر تشغيل هذا البث الآن. جرّب لاحقًا."); } });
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
})();
