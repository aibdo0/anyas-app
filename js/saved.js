/* المحفوظات: آيات وأحاديث وأدعية محفوظة على الجهاز فقط. لا تغيّر ما حُفظ سابقًا، تعرضه فقط. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var tab = "ayah";
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }

  function collect() {
    var out = { ayah: [], hadith: [], dua: [] }, seen = {};
    var Y = window.anyasYawmData || { HADITH: [], DUAS: [] };
    function addAyah(key, src) {
      if (seen[key]) return; seen[key] = 1;
      var p = key.split(":"), s = Number(p[0]), a = Number(p[1]);
      if (!s || !a) return;
      out.ayah.push({ key: key, s: s, a: a, from: src });
    }
    jget("anyas_quran_favs", []).forEach(function (k) { addAyah(String(k), "q"); });
    jget("anyas_yawm_saved", []).forEach(function (id) {
      id = String(id);
      if (id.indexOf("a-") === 0) addAyah(id.slice(2), "y");
      else if (id.indexOf("h-") === 0) { var h = Y.HADITH[Number(id.slice(2))]; if (h) out.hadith.push({ id: id, text: h[0], src: h[1] }); }
      else if (id.indexOf("d-") === 0) { var d = Y.DUAS[Number(id.slice(2))]; if (d) out.dua.push({ id: id, text: d[0], src: d[1] }); }
    });
    jget("anyas_saved_hadeeth", []).forEach(function (o) { if (o && o.text) out.hadith.push({ id: "he-" + o.id, text: o.text, src: o.src || "" }); });
    return out;
  }

  function ayahText(it) {
    if (typeof window.anyasQuranVerseText === "function" && window.ANIAS_QURAN) return { text: window.anyasQuranVerseText(it.s, it.a), ref: window.anyasQuranRefLabel(it.key) };
    return { text: "", ref: "سورة " + arNum(it.s) + " · آية " + arNum(it.a) };
  }

  function render() {
    var box = $("savedList"); if (!box) return;
    var data = collect(), list = data[tab] || [];
    document.querySelectorAll("#savedTabs button").forEach(function (b) {
      var on = b.dataset.sv === tab;
      b.classList.toggle("is-on", on); b.setAttribute("aria-selected", on ? "true" : "false");
      b.textContent = { ayah: "الآيات", hadith: "الأحاديث", dua: "الأدعية" }[b.dataset.sv] + " (" + arNum(data[b.dataset.sv].length) + ")";
    });
    if (!list.length) {
      var msg = {
        ayah: ["لا توجد آيات محفوظة", "افتح آية في المصحف ثم اضغط النجمة، أو احفظ آية «زاد يومك»."],
        hadith: ["لا توجد أحاديث محفوظة", "اضغط «حفظ» على الحديث في «زاد يومك»."],
        dua: ["لا توجد أدعية محفوظة", "اضغط «حفظ» على الدعاء في «زاد يومك»."]
      }[tab];
      box.innerHTML = '<div class="sv-empty"><span class="sv-empty-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg></span><strong>' + msg[0] + '</strong><p>' + msg[1] + '</p></div>';
      return;
    }
    box.innerHTML = list.map(function (it, i) {
      var t, ref, id, open = "";
      if (tab === "ayah") {
        var x = ayahText(it); t = x.text; ref = x.ref; id = it.key;
        open = '<button type="button" data-sa="open">افتح في المصحف</button>';
      } else { t = it.text; ref = it.src; id = it.id; }
      return '<article class="sv-card" data-i="' + i + '"><span class="sv-src">' + esc(ref) + '</span><p class="sv-text is-clamped"' + (tab === "ayah" ? ' lang="ar"' : "") + ">" + esc(t || "…") + '</p><div class="sv-acts">' + open +
        '<button type="button" data-sa="copy">نسخ</button><button type="button" data-sa="more">قراءة</button><button type="button" data-sa="del" class="sv-del">إزالة</button></div></article>';
    }).join("");
  }

  function remove(it) {
    if (tab === "ayah") {
      var f = jget("anyas_quran_favs", []), i = f.map(String).indexOf(it.key); if (i >= 0) { f.splice(i, 1); jset("anyas_quran_favs", f); }
      var y = jget("anyas_yawm_saved", []), j = y.map(String).indexOf("a-" + it.key); if (j >= 0) { y.splice(j, 1); jset("anyas_yawm_saved", y); }
    } else {
      if (String(it.id).indexOf("he-") === 0) { var hs = jget("anyas_saved_hadeeth", []).filter(function (o) { return "he-" + o.id !== it.id; }); jset("anyas_saved_hadeeth", hs); paintHomeSave(); return; }
      var y2 = jget("anyas_yawm_saved", []), k = y2.map(String).indexOf(it.id); if (k >= 0) { y2.splice(k, 1); jset("anyas_yawm_saved", y2); }
    }
  }

  function copy(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (ok, no) { var f = document.createElement("textarea"); f.value = t; f.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(f); f.select(); try { document.execCommand("copy") ? ok() : no(); } catch (e) { no(e); } f.remove(); });
  }

  function homeId() { var el = $("dailyHadithText"); return el && el.dataset.hid ? el.dataset.hid : ""; }
  function paintHomeSave() {
    var b = document.querySelector("[data-save-daily=hadith]"); if (!b) return;
    var on = jget("anyas_saved_hadeeth", []).some(function (o) { return String(o.id) === homeId(); });
    b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = on ? "محفوظ ✓" : "حفظ";
  }
  function onClick(e) {
    var sb = e.target.closest("[data-save-daily=hadith]");
    if (sb) {
      var hid = homeId(), txt = $("dailyHadithText"), ref = $("dailyHadithReference");
      if (!hid || !txt || !txt.textContent || /سيُحمّل حديث اليوم/.test(txt.textContent)) return;
      var l = jget("anyas_saved_hadeeth", []), ix = l.findIndex(function (o) { return String(o.id) === hid; });
      if (ix >= 0) l.splice(ix, 1); else l.push({ id: hid, text: txt.textContent, src: ref ? ref.textContent : "" });
      jset("anyas_saved_hadeeth", l); paintHomeSave(); return;
    }
    var t = e.target.closest("#savedTabs button");
    if (t) { tab = t.dataset.sv; render(); return; }
    var b = e.target.closest("#savedList [data-sa]"); if (!b) return;
    var card = b.closest(".sv-card"), list = collect()[tab], it = list[Number(card.dataset.i)]; if (!it) return;
    var act = b.dataset.sa;
    if (act === "more") { var p = card.querySelector(".sv-text"), c = p.classList.toggle("is-clamped"); b.textContent = c ? "قراءة" : "طيّ"; }
    else if (act === "copy") {
      var txt = card.querySelector(".sv-text").textContent + " (" + card.querySelector(".sv-src").textContent + ")";
      copy(txt).then(function () { b.textContent = "تم النسخ"; }, function () { b.textContent = "تعذّر النسخ"; });
      setTimeout(function () { b.textContent = "نسخ"; }, 1600);
    } else if (act === "open") { if (typeof window.anyasQuranOpenVerse === "function") window.anyasQuranOpenVerse(it.s, it.a); }
    else if (act === "del") {
      var delAsk = window.anyasConfirm
        ? window.anyasConfirm({ title: "إزالة من المحفوظات؟", body: "سيُحذف هذا العنصر من محفوظاتك على هذا الجهاز.", confirm: "أزل العنصر", cancel: "إلغاء", danger: true })
        : Promise.resolve(false);
      delAsk.then(function (ok) { if (ok) { remove(it); render(); } });
    }
  }

  function show() {
    render();
    if (typeof window.anyasQuranLoad === "function" && !window.ANIAS_QURAN) window.anyasQuranLoad().then(render, function () {});
  }

  function init() {
    var page = $("page-saved"); if (!page) return;
    document.addEventListener("click", onClick);
    paintHomeSave(); setTimeout(paintHomeSave, 1500); setTimeout(paintHomeSave, 5000);
    new MutationObserver(function () { if (page.classList.contains("active")) show(); }).observe(page, { attributes: true, attributeFilter: ["class"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
