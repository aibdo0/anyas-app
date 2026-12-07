/* ختمة بخطة ٣٠/٦٠/٩٠ يومًا: حساب تقويمي ثابت لصفحات اليوم (٦٠٤ صفحة)، والتقدم يسجّله المستخدم بنفسه.
   لا يُعدّ غياب التسجيل تفويتًا، ولا شيء يُرسل خارج الجهاز. */
(function () {
  "use strict";
  var TOTAL = 604, KEY = "anyas_khatma_plan";
  function utcDay(y, m, d) { return Date.UTC(y, m, d) / 86400000; }
  function parseKey(s) { var p = String(s || "").split("-"); return p.length === 3 ? utcDay(+p[0], +p[1] - 1, +p[2]) : NaN; }
  function keyOf(d) { d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  /** صفحات اليوم رقم day (يبدأ من ١) في خطة من days يومًا. */
  function range(days, day) {
    var from = Math.ceil(TOTAL * (day - 1) / days) + 1, to = Math.ceil(TOTAL * day / days);
    return { from: from, to: Math.min(to, TOTAL), count: Math.min(to, TOTAL) - from + 1 };
  }
  function dayIndex(startKey, todayKey) { return Math.floor(parseKey(todayKey) - parseKey(startKey)) + 1; }
  function load() { try { var p = JSON.parse(localStorage.getItem(KEY) || "null"); return p && [30, 60, 90].indexOf(p.days) >= 0 && !isNaN(parseKey(p.start)) ? p : null; } catch (e) { return null; } }
  function save(p) { try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  /** نصوص إشعار «ورد الختمة» للأيام القادمة (حتى ١٤ يومًا) من خطة نشطة؛ بلا خطة تُرجَع قائمة فارغة. */
  function reminderPayload(now) {
    var p = load(); if (!p) return [];
    var base = now || new Date(), out = [];
    for (var i = 0; i < 14; i++) {
      var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      var day = dayIndex(p.start, keyOf(d));
      if (day < 1 || day > p.days) continue;
      if ((p.done || []).indexOf(day) >= 0 && i === 0) continue;
      var r = range(p.days, day);
      var cnt = r.count === 1 ? "صفحة واحدة" : r.count === 2 ? "صفحتان" : ar(r.count) + (r.count <= 10 ? " صفحات" : " صفحة");
      out.push({ d: keyOf(d), t: "ورد اليوم " + ar(day) + " من " + ar(p.days) + ": صفحة " + ar(r.from) + " إلى " + ar(r.to) + " (" + cnt + "). افتح أنياس لتقرأه." });
    }
    return out;
  }
  var INVITE_BASE = "https://anyasapp.github.io/c/";
  function cleanName(n) { return String(n || "").replace(/[\u0000-\u001f<>"'`&]/g, "").trim().slice(0, 24); }
  /** رابط دعوة: التفاصيل بعد # فلا تصل إلى أي خادم. */
  function buildInvite(plan, name) {
    var q = "k=" + plan.days + "&s=" + plan.start, n = cleanName(name);
    if (n) q += "&n=" + encodeURIComponent(n);
    return INVITE_BASE + "#" + q;
  }
  /** يقرأ رابط دعوة كاملًا أو الجزء بعد # فقط. يرجع null إن لم يكن صالحًا. */
  function parseInvite(text, now) {
    var s = String(text || "").trim(), i = s.indexOf("#");
    if (i >= 0) s = s.slice(i + 1);
    else if (/^https?:/i.test(s)) return null;
    var q; try { q = new URLSearchParams(s); } catch (e) { return null; }
    var days = +q.get("k"), start = q.get("s") || "";
    if ([30, 60, 90].indexOf(days) < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
    var pk = parseKey(start); if (isNaN(pk)) return null;
    var back = new Date(Date.UTC(+start.slice(0, 4), +start.slice(5, 7) - 1, +start.slice(8, 10)));
    if (keyOf(new Date(back.getUTCFullYear(), back.getUTCMonth(), back.getUTCDate())) !== start) return null;
    var diff = pk - parseKey(keyOf(now || new Date()));
    if (diff < -days || diff > 60) return null;
    return { days: days, start: start, from: cleanName(q.get("n")) };
  }
  var api = { buildInvite: buildInvite, parseInvite: parseInvite, TOTAL: TOTAL, range: range, dayIndex: dayIndex, keyOf: keyOf, load: load, save: save, reminderPayload: reminderPayload };
  if (typeof window !== "undefined") window.AnyasKhatma = api;
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document === "undefined") return;

  function daysWord(n) { return n === 0 ? 'صفر أيام' : n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : ar(n) + (n <= 10 ? ' أيام' : ' يومًا'); }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function surahName(pg) {
    var Q = window.ANIAS_QURAN, P = window.ANIAS_QURAN_PAGES;
    if (!Q || !P || !P.pages[pg - 1]) return "";
    return "سورة " + Q.names[P.pages[pg - 1][0] - 1];
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var msg = "";
  function msgHtml() { return msg ? '<span class="khatma-sub" id="khatmaMsg" role="status">' + esc(msg) + '</span>' : ''; }
  function render() {
    var host = document.getElementById("khatmaCard");
    if (!host) return;
    var p = load();
    if (!p) {
      host.innerHTML = '<strong class="khatma-title">ختمة القرآن</strong><span class="khatma-sub">اختر المدة، ويُقسَّم المصحف (٦٠٤ صفحة) على أيامها بالتساوي.</span>' +
        '<span class="khatma-plans"><button type="button" data-khatma-start="30">٣٠ يومًا</button><button type="button" data-khatma-start="60">٦٠ يومًا</button><button type="button" data-khatma-start="90">٩٠ يومًا</button></span>' +
        '<span class="khatma-sub">عندك رابط دعوة من صاحبك؟</span><span class="khatma-invite"><input id="khatmaJoinInput" type="text" dir="ltr" inputmode="url" autocomplete="off" placeholder="الصق رابط الدعوة هنا" aria-label="رابط الدعوة"><button type="button" data-khatma-join="1">انضم من رابط</button></span>' + msgHtml();
      return;
    }
    var day = dayIndex(p.start, keyOf()), done = (p.done || []).filter(function (d) { return d >= 1 && d <= p.days; });
    var lastDone = done.length ? Math.max.apply(null, done) : 0, readTo = lastDone ? range(p.days, lastDone).to : 0;
    var pct = Math.round(readTo / TOTAL * 100);
    var html = '<strong class="khatma-title">ختمة ' + ar(p.days) + ' يومًا</strong>' + (p.from ? '<span class="khatma-sub">دعوة من ' + esc(p.from) + '</span>' : '');
    if (day < 1) html += '<span class="khatma-sub">تبدأ الخطة في ' + p.start + '</span>';
    else if (day > p.days) html += '<span class="khatma-sub">انتهت مدة الخطة. المسجَّل: ' + ar(readTo) + ' من ' + ar(TOTAL) + ' صفحة.</span>';
    else {
      var r = range(p.days, day), isDone = done.indexOf(day) >= 0;
      html += '<span class="khatma-sub">اليوم ' + ar(day) + ' من ' + ar(p.days) + ': صفحة ' + ar(r.from) + ' إلى ' + ar(r.to) + ' (' + (r.count === 1 ? 'صفحة واحدة' : r.count === 2 ? 'صفحتان' : ar(r.count) + (r.count <= 10 ? ' صفحات' : ' صفحة')) + ') · ' + surahName(r.from) + '</span>' +
        '<span class="khatma-actions"><button type="button" data-khatma-open="' + r.from + '">افتح ورد اليوم</button><button type="button" data-khatma-done="' + day + '" aria-pressed="' + isDone + '">' + (isDone ? "سجّلتُ ورد اليوم ✓" : "سجّلتُ ورد اليوم") + '</button></span>';
    }
    html += '<span class="khatma-bar"><i style="width:' + pct + '%"></i></span><span class="khatma-foot">مسجَّل: ' + daysWord(done.length) + ' · ' + ar(pct) + '٪<button type="button" data-khatma-stop="1">إنهاء الخطة</button></span>' +
      '<span class="khatma-invite"><input id="khatmaInviteName" type="text" maxlength="24" autocomplete="off" placeholder="اسمك (اختياري)" aria-label="اسمك في الدعوة"><button type="button" data-khatma-invite="1">ادعُ صاحبك</button></span>' + msgHtml();
    host.innerHTML = html;
  }
  function syncKhatma() { try { if (typeof window.syncAndroidNotificationSettings === "function") window.syncAndroidNotificationSettings(); } catch (e) { /* optional */ } }
  function joinFrom(text) {
    var inv = parseInvite(text);
    if (!inv) { msg = "الرابط غير صالح. انسخه كاملًا من رسالة صاحبك."; render(); return false; }
    var cur = load();
    var applyJoin = function () {
      save({ days: inv.days, start: inv.start, done: [], from: inv.from || undefined });
      msg = "انضممت إلى الختمة. خطتك الآن " + ar(inv.days) + " يومًا.";
      render(); syncKhatma();
    };
    if (!cur) { applyJoin(); return true; }
    var joinAsk = window.anyasConfirm
      ? window.anyasConfirm({ title: "استبدال خطة الختمة؟", body: "لديك خطة ختمة حالية. الانضمام إلى الدعوة يحذف تقدّمها المسجّل من هذا الجهاز.", confirm: "استبدل الخطة", cancel: "إلغاء", danger: true })
      : Promise.resolve(false);
    joinAsk.then(function (ok) { if (ok) applyJoin(); });
    return true;
  }
  async function invite() {
    var p = load(); if (!p) return;
    var inp = document.getElementById("khatmaInviteName"), link = buildInvite(p, inp ? inp.value : "");
    var text = "ندعوك لختمة القرآن " + ar(p.days) + " يومًا في تطبيق أنياس. التفاصيل في الرابط: " + link;
    try {
      if (window.AnyasAndroid && typeof window.AnyasAndroid.shareText === "function") { window.AnyasAndroid.shareText(text, "ادعُ صاحبك"); return; }
      if (navigator.share) { await navigator.share({ title: "ختمة القرآن", text: text }); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); msg = "تم نسخ الدعوة. الصقها لصاحبك."; }
      else msg = link;
    } catch (e) { if (!e || e.name !== "AbortError") msg = "تعذرت المشاركة. حاول مرة أخرى."; }
    render();
  }
  window.anyasHandleInvite = function (text) {
    if (typeof window.goToPage === "function") window.goToPage("quran");
    return joinFrom(text);
  };
  function init() {
    var list = document.getElementById("quranListView");
    if (!list || document.getElementById("khatmaCard")) return;
    var card = document.createElement("div");
    card.id = "khatmaCard"; card.className = "khatma-card";
    var seg = document.getElementById("quranSeg");
    list.insertBefore(card, seg || null);
    render();
    new MutationObserver(function () { if (!list.hidden) render(); }).observe(list, { attributes: true, attributeFilter: ["hidden"] });
    card.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      if (t.dataset.khatmaStart) { save({ days: +t.dataset.khatmaStart, start: keyOf(), done: [] }); render(); syncKhatma(); }
      else if (t.dataset.khatmaDone) {
        var p = load(); if (!p) return; var d = +t.dataset.khatmaDone, i = (p.done || []).indexOf(d);
        p.done = p.done || []; if (i >= 0) p.done.splice(i, 1); else p.done.push(d);
        save(p); render(); syncKhatma();
      } else if (t.dataset.khatmaJoin) {
        var inp = document.getElementById("khatmaJoinInput");
        joinFrom(inp ? inp.value : "");
      } else if (t.dataset.khatmaInvite) {
        invite();
      } else if (t.dataset.khatmaStop) {
        var ask = window.anyasConfirm
          ? window.anyasConfirm({ title: "إنهاء خطة الختمة؟", body: "يُحذف تقدّم الخطة المسجّل من هذا الجهاز.", confirm: "نعم، أنهِ الخطة", cancel: "إلغاء", danger: true })
          : Promise.resolve(false);
        ask.then(function (ok) { if (ok) { save(null); render(); syncKhatma(); } });
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
