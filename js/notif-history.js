/* سجل الإشعارات: في تطبيق أندرويد يعرض ما سجّله التطبيق فعلًا عند إرسال إشعار. على الويب يعرض فقط ما أرسله أنياس والصفحة مفتوحة (يُحفظ على هذا الجهاز). لا يُنشأ أي سجل من عندنا. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function bridge() { var b = window.AnyasAndroid; return b && typeof b.getNotificationHistory === "function" ? b : null; }
  var WEB_KEY = "anyas_notification_history";
  function clean(a) { return Array.isArray(a) ? a.filter(function (x) { return x && typeof x === "object"; }).sort(function (x, y) { return Number(y.timestamp || 0) - Number(x.timestamp || 0); }) : []; }
  function read() {
    var b = bridge();
    try {
      if (b) return clean(JSON.parse(b.getNotificationHistory() || "[]"));
      return clean(JSON.parse(localStorage.getItem(WEB_KEY) || "[]"));
    } catch (e) { return []; }
  }
  function writeWeb(items) { try { localStorage.setItem(WEB_KEY, JSON.stringify(items)); } catch (e) {} }
  function removeStored(id) {
    var b = bridge();
    if (b && typeof b.deleteNotificationHistoryItem === "function") { try { b.deleteNotificationHistoryItem(id); return; } catch (e) {} }
    writeWeb(read().filter(function (x) { return String(x.id) !== String(id); }));
  }

  /* الوقت يُعرض بساعة الهاتف نفسها. لا نعتمد على toLocaleTimeString لأن بعض نسخ WebView
     تعرضه بتوقيت UTC فتظهر الساعة ١٢:٣٤ بدل ٢:٣٤. نأخذ فرق التوقيت من التطبيق نفسه إن أمكن. */
  function deviceOffsetMinutes(ts) {
    var b = bridge();
    if (b && typeof b.getTimeZoneOffsetMinutes === "function") {
      try {
        var v = Number(b.getTimeZoneOffsetMinutes(Number(ts) || 0));
        if (isFinite(v)) return v;
      } catch (e) { /* نكمل بالحساب المحلي */ }
    }
    return -new Date(Number(ts) || 0).getTimezoneOffset();
  }
  function deviceDate(ts) {
    var t = Number(ts) || 0;
    return new Date(t + deviceOffsetMinutes(t) * 60000);
  }
  var WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function dayStart(ts) { var d = deviceDate(ts); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
  function dayKey(ts) { return String(dayStart(ts)); }
  function dayLabel(ts) {
    var diff = Math.round((dayStart(Date.now()) - dayStart(ts)) / 86400000);
    if (diff === 0) return "اليوم";
    if (diff === 1) return "أمس";
    var d = deviceDate(ts);
    return WEEKDAYS[d.getUTCDay()] + " " + arNum(d.getUTCDate()) + " " + MONTHS[d.getUTCMonth()];
  }
  function timeLabel(ts) {
    var t = Number(ts) || 0;
    if (!t) return "";
    var d = deviceDate(t);
    var h = d.getUTCHours(), m = d.getUTCMinutes();
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return arNum(h12) + ":" + arNum((m < 10 ? "0" : "") + m) + " " + (h < 12 ? "ص" : "م");
  }

  var STATE_LABEL = { quiet: "لم يُعرض · ساعات الهدوء", blocked: "لم يُعرض · الإشعارات موقوفة" };
  function stateOf(it) { var st = it && it.state ? String(it.state) : "shown"; return st === "shown" ? "" : (STATE_LABEL[st] || "لم يُعرض"); }
  function notificationsAllowed() {
    var b = bridge();
    if (!b || typeof b.hasAboutPermission !== "function") return true;
    try { return Boolean(b.hasAboutPermission("notifications")); } catch (e) { return true; }
  }
  function noteText() { return bridge() ? "يُحفظ آخر ١٠٠ إشعار على هذا الجهاز فقط." : "على الويب يُسجَّل فقط ما أرسله أنياس والصفحة مفتوحة. سجل تطبيق أندرويد منفصل. يُحفظ آخر ١٠٠ إشعار على هذا الجهاز فقط."; }

  /* وجهة التنبيه: نفس ما يفتحه الضغط على الإشعار نفسه في أندرويد. */
  function destinationOf(tag) {
    var id = String(tag || "").trim().replace(/^anyas-/, "");
    if (!id) return "home";
    if (id === "notifyDailyAyah") return "quran";
    if (id.indexOf("adhan_") === 0) return "home";
    if (/^notifyWard/.test(id) || id === "notifySalawat" || id === "notifyBaqiyat" ||
        id === "notifyAyatKursi" || id === "notifyFridayKahf" || id === "notifyLastThird") return "azkar";
    if (/^prayer_/.test(id) || /^prayerlog_/.test(id) || id === "beforeFajrReminder" ||
        id === "notifyDuha" || id === "notifyFridayPrayer" || id === "notifyFridayHour") return "tasks";
    if (/^notifyHadith/.test(id) || /^notifyKhatma/.test(id) || /^notifyFasting/.test(id) || /^notifyRain/.test(id)) return "azkar";
    return "home";
  }

  var pendingId = "";      // محذوف بانتظار انتهاء مهلة التراجع
  var pendingTimer = 0;
  var suppressClickUntil = 0;

  function render() {
    var list = $("nhList"); if (!list) return;
    var items = read().filter(function (it) { return String(it.id) !== pendingId; });
    var bar = $("nhBar"), note = $("nhNote");
    if (!items.length) {
      bar.hidden = true;
      list.innerHTML = notificationsAllowed()
        ? '<div class="nh-empty"><strong>لا توجد إشعارات بعد</strong><p>ستظهر هنا التنبيهات التي يرسلها أنياس: الأذكار والتذكيرات والأذان.</p></div>'
        : '<div class="nh-empty"><strong>الإشعارات موقوفة</strong><p>لم يسمح النظام لـ«أنياس» بإرسال إشعارات، فلن يصل شيء ولن يُسجَّل هنا حتى تسمح بها من إعدادات الجهاز.</p></div>';
      note.textContent = noteText(); return;
    }
    bar.hidden = false;
    var hidden = items.filter(function (it) { return stateOf(it); }).length;
    $("nhCount").textContent = arNum(items.length - hidden) + " إشعار" + (hidden ? " · " + arNum(hidden) + " لم تُعرض" : "");
    var html = "", last = "";
    items.forEach(function (it) {
      var ts = Number(it.timestamp) || 0;
      var k = dayKey(ts);
      if (k !== last) { html += '<div class="nh-day">' + esc(dayLabel(ts)) + "</div>"; last = k; }
      var st = stateOf(it);
      html += '<div class="nh-row" data-id="' + esc(it.id) + '" data-tag="' + esc(it.tag || "") + '">' +
        '<span class="nh-act nh-act-del" aria-hidden="true"><i>حذف</i></span>' +
        '<span class="nh-act nh-act-open" aria-hidden="true"><i>فتح</i></span>' +
        '<article class="nh-item' + (st ? " nh-item--skipped" : "") + '">' +
        '<h3 class="nh-title">' + esc(it.title || "أنياس") + "</h3>" +
        '<span class="nh-time">' + esc(timeLabel(ts)) + "</span>" +
        (st ? '<span class="nh-state">' + esc(st) + "</span>" : "") +
        '<p class="nh-body">' + esc(it.body || "") + "</p>" +
        '<button type="button" class="nh-del" data-nh-del>حذف</button>' +
        "</article></div>";
    });
    list.innerHTML = html;
    note.textContent = noteText();
  }

  // ---------- التراجع عن الحذف ----------
  function undoBar() { return $("nhUndo"); }
  function hideUndo() {
    var bar = undoBar(); if (bar) bar.hidden = true;
    pendingId = "";
    if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = 0; }
  }
  function commitPending() {
    if (!pendingId) return;
    var id = pendingId;
    pendingId = "";
    if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = 0; }
    removeStored(id);
    var bar = undoBar(); if (bar) bar.hidden = true;
  }
  function deleteWithUndo(id) {
    if (!id) return;
    commitPending();
    pendingId = String(id);
    var bar = undoBar();
    if (bar) bar.hidden = false;
    pendingTimer = setTimeout(commitPending, 6000);
    render();
  }
  function undoDelete() {
    if (!pendingId) return;
    hideUndo();
    render();
  }

  // ---------- السحب على الصف ----------
  var gesture = null;
  var AXIS_PX = 8, COMMIT_RATIO = 0.3, FLICK_RATIO = 0.1, FLICK_VELOCITY = 0.35;
  function rowOf(target) { return target && target.closest ? target.closest(".nh-row") : null; }
  function onStart(e) {
    if (e.touches.length !== 1) { gesture = null; return; }
    var row = rowOf(e.target); if (!row) { gesture = null; return; }
    var t = e.touches[0];
    gesture = {
      row: row, item: row.querySelector(".nh-item"),
      x0: t.clientX, y0: t.clientY, dx: 0, dy: 0, axis: null,
      xLast: t.clientX, tLast: Date.now(), vx: 0
    };
  }
  function onMove(e) {
    var g = gesture; if (!g) return;
    var t = e.touches[0]; if (!t) return;
    var dx = t.clientX - g.x0, dy = t.clientY - g.y0;
    g.dx = dx; g.dy = dy;
    if (!g.axis) {
      if (Math.abs(dx) < AXIS_PX && Math.abs(dy) < AXIS_PX) return;
      g.axis = Math.abs(dx) > Math.abs(dy) * 1.5 ? "x" : "y";
      if (g.axis === "x") { g.item.style.transition = "none"; g.row.classList.add("nh-row--swiping"); }
    }
    if (g.axis !== "x") return;   // سحب رأسي: نترك التمرير كما هو
    if (e.cancelable) e.preventDefault();
    var w = g.row.offsetWidth || 1;
    var d = Math.max(-w, Math.min(w, dx));
    g.item.style.transform = "translateX(" + d + "px)";
    g.row.dataset.dir = d < 0 ? "del" : "open";
    var now = Date.now();
    if (now > g.tLast) g.vx = (t.clientX - g.xLast) / (now - g.tLast);
    g.xLast = t.clientX; g.tLast = now;
  }
  function settle(g, x) {
    g.item.style.transition = "transform .18s ease";
    g.item.style.transform = "translateX(" + x + "px)";
  }
  function onEnd() {
    var g = gesture; gesture = null;
    if (!g || g.axis !== "x") return;
    var w = g.row.offsetWidth || 1;
    var far = Math.abs(g.dx) > w * COMMIT_RATIO;
    var flick = Math.abs(g.dx) > w * FLICK_RATIO && Math.abs(g.vx) > FLICK_VELOCITY &&
      (g.vx < 0) === (g.dx < 0);
    var dir = g.dx < 0 ? "del" : "open";
    suppressClickUntil = Date.now() + 500;
    if ((far || flick) && g.dx !== 0) {
      settle(g, g.dx < 0 ? -w : w);
      var id = g.row.dataset.id, tag = g.row.dataset.tag;
      setTimeout(function () {
        if (dir === "del") deleteWithUndo(id);
        else openDestination(tag);
      }, 180);
    } else {
      settle(g, 0);
      g.row.classList.remove("nh-row--swiping");
      delete g.row.dataset.dir;
    }
  }
  function openDestination(tag) {
    var dest = destinationOf(tag);
    if (typeof window.goToPage === "function") window.goToPage(dest);
  }

  var origin = "home";
  function init() {
    var page = $("page-notif-log"); if (!page) return;
    var list = $("nhList");
    if (list) {
      list.addEventListener("touchstart", onStart, { passive: true });
      list.addEventListener("touchmove", onMove, { passive: false });
      list.addEventListener("touchend", onEnd, { passive: true });
      list.addEventListener("touchcancel", onEnd, { passive: true });
    }
    var undoBtn = $("nhUndoBtn");
    if (undoBtn) undoBtn.addEventListener("click", undoDelete);
    document.addEventListener("visibilitychange", function () { if (document.hidden) commitPending(); });
    window.addEventListener("pagehide", commitPending);

    document.addEventListener("click", function (e) {
      if (Date.now() < suppressClickUntil) return;
      if (e.target.closest('[data-more-go="notif-log"]')) { origin = "more"; setTimeout(render, 60); return; }
      if (e.target.closest("[data-open-notif-log]")) { origin = "home"; if (typeof window.goToPage === "function") window.goToPage("notif-log"); setTimeout(render, 60); return; }
      if (e.target.closest("#nhBack")) { if (typeof window.goToPage === "function") window.goToPage(origin === "more" ? "more" : "home"); return; }
      var d = e.target.closest("[data-nh-del]");
      if (d) {
        var row = d.closest(".nh-row");
        if (row) deleteWithUndo(row.dataset.id);
        return;
      }
      if (e.target.closest("#nhClear")) {
        var clearAsk = window.anyasConfirm
          ? window.anyasConfirm({ title: "مسح سجل الإشعارات؟", body: "تُحذف كل الإشعارات المحفوظة على هذا الجهاز.", confirm: "امسح السجل", cancel: "إلغاء", danger: true })
          : Promise.resolve(false);
        clearAsk.then(function (ok) {
          if (!ok) return;
          hideUndo();
          var b = bridge();
          if (b && b.clearNotificationHistory) b.clearNotificationHistory(); else writeWeb([]);
          render();
        });
      }
    });
    window.addEventListener("anyas-notification-recorded", function () { if (page.classList.contains("active")) render(); });
    new MutationObserver(function () { if (page.classList.contains("active")) render(); }).observe(page, { attributes: true, attributeFilter: ["class"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
