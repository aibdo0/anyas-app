/* تحدٍّ شخصي لأربعين يومًا مع صلاة الفجر. التسجيل يدوي من المستخدم فقط:
   لا يُعاد ضبط شيء بسبب غياب تسجيل، ولا يُفترض شيء عن مكان الصلاة أو وقتها. كل البيانات على الجهاز. */
(function () {
  "use strict";
  var DAYS = 40, KEY = "anyas_fajr40";
  function utcDay(y, m, d) { return Date.UTC(y, m, d) / 86400000; }
  function parseKey(s) { var p = String(s || "").split("-"); return p.length === 3 ? utcDay(+p[0], +p[1] - 1, +p[2]) : NaN; }
  function keyOf(d) { d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function dayIndex(startKey, todayKey) { return Math.floor(parseKey(todayKey) - parseKey(startKey)) + 1; }
  function load() { try { var p = JSON.parse(localStorage.getItem(KEY) || "null"); return p && !isNaN(parseKey(p.start)) ? p : null; } catch (e) { return null; } }
  function save(p) { try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  var api = { DAYS: DAYS, dayIndex: dayIndex, keyOf: keyOf, load: load, save: save };
  if (typeof window !== "undefined") window.AnyasFajr40 = api;
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document === "undefined") return;

  function daysWord(n) { return n === 0 ? 'صفر أيام' : n === 1 ? 'يومًا واحدًا' : n === 2 ? 'يومين' : ar(n) + (n <= 10 ? ' أيام' : ' يومًا'); }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function render() {
    var host = document.getElementById("fajr40Card");
    if (!host) return;
    var p = load();
    if (!p) {
      host.innerHTML = '<strong class="f40-title">أربعون يومًا مع الفجر</strong><span class="f40-sub">تحدٍّ شخصي بينك وبين نفسك. تسجّل بنفسك كل يوم، ولا يُحسب شيء تلقائيًا.</span>' +
        '<span class="f40-actions"><button type="button" data-f40-start="1">ابدأ من اليوم</button></span>';
      return;
    }
    var day = dayIndex(p.start, keyOf()), done = (p.done || []).filter(function (d) { return d >= 1 && d <= DAYS; });
    var dots = "";
    for (var i = 1; i <= DAYS; i++) {
      var on = done.indexOf(i) >= 0, future = i > day;
      dots += '<button type="button" class="f40-dot' + (on ? " is-on" : "") + (i === day ? " is-today" : "") + '" data-f40-day="' + i + '"' + (future ? " disabled" : "") + ' aria-pressed="' + on + '" aria-label="اليوم ' + ar(i) + '">' + ar(i) + "</button>";
    }
    var head = day > DAYS ? "انتهت مدة الأربعين يومًا" : "اليوم " + ar(Math.max(day, 1)) + " من " + ar(DAYS);
    host.innerHTML = '<strong class="f40-title">أربعون يومًا مع الفجر</strong><span class="f40-sub">' + head + " · سجّلتَ " + daysWord(done.length) + " من " + ar(DAYS) + "</span>" +
      (day >= 1 && day <= DAYS ? '<span class="f40-actions"><button type="button" data-f40-day="' + day + '" class="f40-today">' + (done.indexOf(day) >= 0 ? "سجّلتُ فجر اليوم ✓" : "سجّلتُ فجر اليوم") + "</button></span>" : "") +
      '<span class="f40-grid">' + dots + '</span><span class="f40-foot"><button type="button" data-f40-stop="1">إنهاء التحدي</button></span>';
  }
  function init() {
    var page = document.getElementById("page-worship"), content = document.getElementById("worshipContent");
    if (!page || !content || document.getElementById("fajr40Card")) return;
    var card = document.createElement("section");
    card.id = "fajr40Card"; card.className = "f40-card";
    page.insertBefore(card, content);
    render();
    card.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t || t.disabled) return;
      if (t.dataset.f40Start) { save({ start: keyOf(), done: [] }); render(); }
      else if (t.dataset.f40Day) {
        var p = load(); if (!p) return; var d = +t.dataset.f40Day; p.done = p.done || [];
        var i = p.done.indexOf(d); if (i >= 0) p.done.splice(i, 1); else p.done.push(d);
        save(p); render();
      } else if (t.dataset.f40Stop) {
        var ask = window.anyasConfirm
          ? window.anyasConfirm({ title: "إنهاء التحدي؟", body: "يُحذف تسجيلك من هذا الجهاز ولا يمكن استرجاعه.", confirm: "نعم، أنهِ التحدي", cancel: "إلغاء", danger: true })
          : Promise.resolve(false);
        ask.then(function (ok) { if (ok) { save(null); render(); } });
      }
    });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) render(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
