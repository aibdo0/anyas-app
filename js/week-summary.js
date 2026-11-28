/* يوم المسلم: ملخص آخر ٧ أيام للورد والأعمال. يسجّل لقطة صغيرة لليوم من الحالة الفعلية المحفوظة
   (نفس مفاتيح yawm.js) في anyas_week_hist، ولا يخمّن أي يوم لم يُفتح فيه التطبيق: يظهر فارغًا. */
(function () {
  "use strict";
  var HK = "anyas_week_hist", DAYS = 7;
  var WIRD = ["morning", "quran", "evening", "sleep"], TASKS = ["parents", "sadaqa", "kin", "istighfar"];
  var NAMES = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); }
  function key(d) { return d.toLocaleDateString("en-CA"); }
  function jget(k, f) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? f : v; } catch (e) { return f; } }
  function today() {
    var k = key(new Date()), w = 0, t = 0;
    WIRD.forEach(function (id) {
      if (id === "quran") {
        var g = Number(localStorage.getItem("anyas_yawm_quran_goal") || 0), p = (jget("anyas_yawm_qread", {})[k] || []).length;
        if (g > 0 && p >= g) w++;
      } else if (localStorage.getItem("anyas_yawm_wird-" + id + "-" + k) === "1") w++;
    });
    var ts = jget("anyas_yawm_tasks-" + k, {});
    TASKS.forEach(function (id) { if (ts[id]) t++; });
    return { w: w, t: t };
  }
  function snapshot() {
    var h = jget(HK, {}), k = key(new Date()), s = today(), old = h[k];
    if (!old || old.w !== s.w || old.t !== s.t) { h[k] = s; }
    var keep = {}; for (var i = 0; i < 30; i++) { var d = new Date(); d.setDate(d.getDate() - i); keep[key(d)] = 1; }
    Object.keys(h).forEach(function (x) { if (!keep[x]) delete h[x]; });
    try { localStorage.setItem(HK, JSON.stringify(h)); } catch (e) {}
    return h;
  }
  function render() {
    var root = document.getElementById("yawmRoot"); if (!root) return false;
    var anchor = root.querySelector(".yw-sleep"); if (!anchor) return false;
    var h = snapshot(), card = document.getElementById("wsCard");
    if (!card) { card = document.createElement("section"); card.className = "yw-card ws-card"; card.id = "wsCard"; anchor.parentNode.insertBefore(card, anchor); }
    var cols = "", full = 0, rec = 0;
    for (var i = DAYS - 1; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var e = h[key(d)], isT = i === 0;
      if (e) { rec++; if (e.w >= WIRD.length) full++; }
      var pct = e ? Math.round(e.w / WIRD.length * 100) : 0;
      cols += '<li class="ws-day' + (isT ? " is-today" : "") + (e ? "" : " is-empty") + (e && e.w >= WIRD.length ? " is-full" : "") + '"' +
        ' aria-label="' + NAMES[d.getDay()] + ": " + (e ? "الورد " + ar(e.w) + " من " + ar(WIRD.length) + "، الأعمال " + ar(e.t) + " من " + ar(TASKS.length) : "لا يوجد تسجيل") + '">' +
        '<span class="ws-bar"><i style="height:' + (e ? Math.max(pct, 6) : 0) + '%"></i></span>' +
        '<b>' + (e ? ar(e.w) + "/" + ar(WIRD.length) : "·") + '</b><small>' + NAMES[d.getDay()] + '</small></li>';
    }
    card.innerHTML = '<div class="yw-title"><h2>آخر ٧ أيام</h2><span class="yw-badge">' + (rec ? ar(full) + " يوم مكتمل" : "نبدأ من اليوم") + '</span></div>' +
      '<ol class="ws-chart">' + cols + '</ol>' +
      '<p class="ws-note">' + (rec < 2 ? "يبدأ التسجيل من أول يوم تفتح فيه الصفحة، وتظهر الأيام السابقة هنا مع الوقت." : "الأعمدة تعرض أذكار الصباح والمساء والنوم وورد القرآن المكتملة كل يوم. الأيام الفارغة لم يُسجَّل فيها شيء.") + '</p>';
    return true;
  }
  var timer = null;
  function later() { clearTimeout(timer); timer = setTimeout(render, 250); }
  function start() {
    if (!render()) { setTimeout(start, 400); return; }
    ["ywWird", "ywTasks"].forEach(function (id) { var n = document.getElementById(id); if (n) new MutationObserver(later).observe(n, { childList: true, subtree: true, attributes: true }); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) later(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
