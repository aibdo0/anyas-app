/* سجل الإشعارات: يعرض فقط ما سجّله تطبيق أندرويد فعلًا عند إرسال إشعار. لا يُنشأ أي سجل من عندنا. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function bridge() { var b = window.AnyasAndroid; return b && typeof b.getNotificationHistory === "function" ? b : null; }
  function read() {
    var b = bridge();
    if (!b) return null;
    try { var a = JSON.parse(b.getNotificationHistory() || "[]"); return Array.isArray(a) ? a.filter(function (x) { return x && typeof x === "object"; }).sort(function (x, y) { return Number(y.timestamp || 0) - Number(x.timestamp || 0); }) : []; } catch (e) { return []; }
  }
  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); }
  function dayLabel(ts) {
    var now = new Date(), t = new Date(ts);
    var a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), b = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
    var diff = Math.round((a - b) / 86400000);
    if (diff === 0) return "اليوم";
    if (diff === 1) return "أمس";
    try { return t.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" }); } catch (e) { return arNum(t.getDate()) + "/" + arNum(t.getMonth() + 1); }
  }
  function timeLabel(ts) { try { return new Date(ts).toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } }
  function render() {
    var list = $("nhList"); if (!list) return;
    var items = read();
    var bar = $("nhBar"), note = $("nhNote");
    if (items === null) {
      bar.hidden = true;
      list.innerHTML = '<div class="nh-empty"><strong>السجل في تطبيق أندرويد</strong><p>الإشعارات تُرسل من التطبيق على الهاتف، فيظهر سجلها هناك.</p></div>';
      note.textContent = ""; return;
    }
    if (!items.length) {
      bar.hidden = true;
      list.innerHTML = '<div class="nh-empty"><strong>لا توجد إشعارات بعد</strong><p>ستظهر هنا التنبيهات التي يرسلها أنياس: الأذكار والتذكيرات والأذان.</p></div>';
      note.textContent = "يُحفظ آخر ١٠٠ إشعار على هذا الجهاز فقط."; return;
    }
    bar.hidden = false;
    $("nhCount").textContent = arNum(items.length) + " إشعار";
    var html = "", last = "";
    items.forEach(function (it) {
      var k = dayKey(Number(it.timestamp) || 0);
      if (k !== last) { html += '<div class="nh-day">' + esc(dayLabel(Number(it.timestamp) || 0)) + "</div>"; last = k; }
      html += '<article class="nh-item" data-id="' + esc(it.id) + '"><h3 class="nh-title">' + esc(it.title || "أنياس") + '</h3><span class="nh-time">' + esc(timeLabel(Number(it.timestamp) || 0)) + '</span><p class="nh-body">' + esc(it.body || "") + '</p><button type="button" class="nh-del" data-nh-del>حذف</button></article>';
    });
    list.innerHTML = html;
    note.textContent = "يُحفظ آخر ١٠٠ إشعار على هذا الجهاز فقط.";
  }
  var origin = "home";
  function init() {
    var page = $("page-notif-log"); if (!page) return;
    document.addEventListener("click", function (e) {
      if (e.target.closest('[data-more-go="notif-log"]')) { origin = "more"; setTimeout(render, 60); return; }
      if (e.target.closest("[data-open-notif-log]")) { origin = "home"; if (typeof window.goToPage === "function") window.goToPage("notif-log"); setTimeout(render, 60); return; }
      if (e.target.closest("#nhBack")) { if (typeof window.goToPage === "function") window.goToPage(origin === "more" ? "more" : "home"); return; }
      var d = e.target.closest("[data-nh-del]");
      if (d && bridge() && bridge().deleteNotificationHistoryItem) { bridge().deleteNotificationHistoryItem(d.closest(".nh-item").dataset.id); render(); return; }
      if (e.target.closest("#nhClear") && bridge() && bridge().clearNotificationHistory) { if (window.confirm("مسح كل الإشعارات من السجل؟")) { bridge().clearNotificationHistory(); render(); } }
    });
    new MutationObserver(function () { if (page.classList.contains("active")) render(); }).observe(page, { attributes: true, attributeFilter: ["class"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
