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
  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); }
  function dayLabel(ts) {
    var now = new Date(), t = new Date(ts);
    var a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), b = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
    var diff = Math.round((a - b) / 86400000);
    if (diff === 0) return "اليوم";
    if (diff === 1) return "أمس";
    try { return t.toLocaleDateString((window.anyasLocale ? window.anyasLocale() : "ar-EG"), { weekday: "long", day: "numeric", month: "long" }); } catch (e) { return arNum(t.getDate()) + "/" + arNum(t.getMonth() + 1); }
  }
  function timeLabel(ts) { try { return new Date(ts).toLocaleTimeString((window.anyasLocale ? window.anyasLocale() : "ar-EG"), { hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } }
  var STATE_LABEL = { quiet: "لم يُعرض · ساعات الهدوء", blocked: "لم يُعرض · الإشعارات موقوفة" };
  function stateOf(it) { var st = it && it.state ? String(it.state) : "shown"; return st === "shown" ? "" : (STATE_LABEL[st] || "لم يُعرض"); }
  function notificationsAllowed() {
    var b = bridge();
    if (!b || typeof b.hasAboutPermission !== "function") return true;
    try { return Boolean(b.hasAboutPermission("notifications")); } catch (e) { return true; }
  }
  function noteText() { return bridge() ? "يُحفظ آخر ١٠٠ إشعار على هذا الجهاز فقط." : "على الويب يُسجَّل فقط ما أرسله أنياس والصفحة مفتوحة. سجل تطبيق أندرويد منفصل. يُحفظ آخر ١٠٠ إشعار على هذا الجهاز فقط."; }
  function render() {
    var list = $("nhList"); if (!list) return;
    var items = read();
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
      var k = dayKey(Number(it.timestamp) || 0);
      if (k !== last) { html += '<div class="nh-day">' + esc(dayLabel(Number(it.timestamp) || 0)) + "</div>"; last = k; }
      var st = stateOf(it);
      html += '<article class="nh-item' + (st ? " nh-item--skipped" : "") + '" data-id="' + esc(it.id) + '"><h3 class="nh-title">' + esc(it.title || "أنياس") + '</h3><span class="nh-time">' + esc(timeLabel(Number(it.timestamp) || 0)) + '</span>' + (st ? '<span class="nh-state">' + esc(st) + "</span>" : "") + '<p class="nh-body">' + esc(it.body || "") + '</p><button type="button" class="nh-del" data-nh-del>حذف</button></article>';
    });
    list.innerHTML = html;
    note.textContent = noteText();
  }
  var origin = "home";
  function init() {
    var page = $("page-notif-log"); if (!page) return;
    document.addEventListener("click", function (e) {
      if (e.target.closest('[data-more-go="notif-log"]')) { origin = "more"; setTimeout(render, 60); return; }
      if (e.target.closest("[data-open-notif-log]")) { origin = "home"; if (typeof window.goToPage === "function") window.goToPage("notif-log"); setTimeout(render, 60); return; }
      if (e.target.closest("#nhBack")) { if (typeof window.goToPage === "function") window.goToPage(origin === "more" ? "more" : "home"); return; }
      var d = e.target.closest("[data-nh-del]");
      if (d) {
        var id = d.closest(".nh-item").dataset.id;
        if (bridge() && bridge().deleteNotificationHistoryItem) bridge().deleteNotificationHistoryItem(id);
        else writeWeb(read().filter(function (x) { return String(x.id) !== String(id); }));
        render(); return;
      }
      if (e.target.closest("#nhClear")) {
        var clearAsk = window.anyasConfirm
          ? window.anyasConfirm({ title: "مسح سجل الإشعارات؟", body: "تُحذف كل الإشعارات المحفوظة على هذا الجهاز.", confirm: "امسح السجل", cancel: "إلغاء", danger: true })
          : Promise.resolve(false);
        clearAsk.then(function (ok) {
          if (!ok) return;
          if (bridge() && bridge().clearNotificationHistory) bridge().clearNotificationHistory(); else writeWeb([]);
          render();
        });
      }
    });
    window.addEventListener("anyas-notification-recorded", function () { if (page.classList.contains("active")) render(); });
    new MutationObserver(function () { if (page.classList.contains("active")) render(); }).observe(page, { attributes: true, attributeFilter: ["class"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
