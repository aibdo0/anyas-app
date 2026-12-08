/* أنياس — منتقي وقت داخل التطبيق بدل منتقي النظام.
   يفتح لوحة سفلية بنفس شكل بقية اللوحات (سطح كريمي، زوايا مستديرة، ذهبي)،
   وفيه أعمدة ساعة ودقيقة واختيار ص/م، ويكتب النتيجة بصيغة 24 ساعة في الحقل الأصلي. */
(function () {
  "use strict";
  var ITEM = 44;
  var built = false, sheet = null, overlay = null, target = null;
  var hourCol, minCol, merButtons = [], titleEl;

  function ar(n) {
    var s = String(n), out = "";
    for (var i = 0; i < s.length; i++) out += "٠١٢٣٤٥٦٧٨٩"[Number(s[i])] || s[i];
    return out;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function build() {
    if (built) return;
    built = true;
    overlay = document.createElement("div");
    overlay.className = "tp-overlay";
    overlay.hidden = true;
    overlay.innerHTML =
      '<section class="tp-sheet" role="dialog" aria-modal="true" aria-label="اختيار الوقت">' +
      '<div class="tp-grip" aria-hidden="true"></div>' +
      '<h2 class="tp-title">اختيار الوقت</h2>' +
      '<div class="tp-cols">' +
      '<div class="tp-col" data-col="h"><div class="tp-list"></div></div>' +
      '<div class="tp-col" data-col="m"><div class="tp-list"></div></div>' +
      '<div class="tp-mer"><button type="button" data-mer="am">ص</button><button type="button" data-mer="pm">م</button></div>' +
      "</div>" +
      '<div class="tp-actions"><button type="button" class="tp-cancel">إلغاء</button><button type="button" class="tp-ok">تم</button></div>' +
      "</section>";
    document.body.appendChild(overlay);
    sheet = overlay.querySelector(".tp-sheet");
    titleEl = sheet.querySelector(".tp-title");
    hourCol = sheet.querySelector('[data-col="h"] .tp-list');
    minCol = sheet.querySelector('[data-col="m"] .tp-list');
    merButtons = Array.prototype.slice.call(sheet.querySelectorAll("[data-mer]"));

    var hh = "", mm = "";
    for (var h = 1; h <= 12; h++) hh += '<button type="button" class="tp-item" data-v="' + h + '">' + ar(h) + "</button>";
    for (var m = 0; m < 60; m++) mm += '<button type="button" class="tp-item" data-v="' + m + '">' + ar(pad(m)) + "</button>";
    hourCol.innerHTML = hh;
    minCol.innerHTML = mm;

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) { close(); return; }
      var mer = e.target.closest("[data-mer]");
      if (mer) {
        merButtons.forEach(function (b) { b.setAttribute("aria-pressed", b === mer ? "true" : "false"); });
        return;
      }
      var item = e.target.closest(".tp-item");
      if (item) { item.parentNode.scrollTop = (Number(item.dataset.v) - 1) * ITEM; center(item.parentNode); return; }
      if (e.target.closest(".tp-cancel")) { close(); return; }
      if (e.target.closest(".tp-ok")) { commit(); return; }
    });
    [hourCol, minCol].forEach(function (col) {
      col.addEventListener("scroll", function () { center(col); }, { passive: true });
    });
  }

  function center(col) {
    var items = col.querySelectorAll(".tp-item");
    var idx = Math.round(col.scrollTop / ITEM);
    for (var i = 0; i < items.length; i++) items[i].classList.toggle("is-sel", i === idx);
  }

  function scrollToValue(col, value) {
    var items = col.querySelectorAll(".tp-item");
    var idx = 0;
    for (var i = 0; i < items.length; i++) if (Number(items[i].dataset.v) === value) { idx = i; break; }
    col.scrollTop = idx * ITEM;
    center(col);
  }

  function open(input) {
    build();
    target = input;
    var raw = (input.value || "").match(/^(\d{1,2}):(\d{2})/);
    var h24 = raw ? Number(raw[1]) : 8;
    var m = raw ? Number(raw[2]) : 0;
    var pm = h24 >= 12;
    var h12 = h24 % 12; if (h12 === 0) h12 = 12;
    merButtons.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.mer === (pm ? "pm" : "am") ? "true" : "false"); });
    var label = input.closest("label") ? input.closest("label").textContent.replace(input.value || "", "").trim() : "";
    if (!label && input.getAttribute("aria-label")) label = input.getAttribute("aria-label");
    titleEl.textContent = label || "اختيار الوقت";
    overlay.hidden = false;
    sync(input);
    requestAnimationFrame(function () {
      scrollToValue(hourCol, h12);
      scrollToValue(minCol, m);
    });
  }

  function close() { if (overlay) overlay.hidden = true; target = null; }

  function commit() {
    if (!target) return;
    var hItem = hourCol.querySelectorAll(".tp-item")[Math.round(hourCol.scrollTop / ITEM)];
    var mItem = minCol.querySelectorAll(".tp-item")[Math.round(minCol.scrollTop / ITEM)];
    var h12 = hItem ? Number(hItem.dataset.v) : 12;
    var m = mItem ? Number(mItem.dataset.v) : 0;
    var pm = (merButtons.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })[0] || {}).dataset;
    var isPm = pm && pm.mer === "pm";
    var h24 = h12 % 12 + (isPm ? 12 : 0);
    var input = target;
    input.value = pad(h24) + ":" + pad(m);
    close();
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    sync(input);
  }

  // نص الحقل الأصلي يتبع لغة المتصفح فيظهر 06:00 AM داخل واجهة عربية،
  // فنضع فوقه نصًا عربيًا ١٢ ساعة بالصيغة نفسها التي تعرضها اللوحة (٧:٣٠ م).
  function timeLabel(input) {
    var raw = String(input.value || "").match(/^(\d{1,2}):(\d{2})/);
    if (!raw) return "";
    var h = Number(raw[1]);
    var h12 = h % 12 || 12;
    var en = window.anyasIsEnglish && window.anyasIsEnglish();
    var hourText = (h12 < 10 ? "0" : "") + h12;
    var out = hourText + ":" + raw[2] + " " + (h >= 12 ? (en ? "PM" : "م") : (en ? "AM" : "ص"));
    return en || !window.anyasArDigits ? out : window.anyasArDigits(out);
  }

  function sync(input) {
    var holder = input.parentNode;
    if (!holder || !holder.classList || !holder.classList.contains("tp-wrap")) return;
    var value = holder.querySelector(".tp-value");
    if (!value) return;
    var cs = getComputedStyle(input);
    value.textContent = timeLabel(input);
    value.style.fontSize = cs.fontSize;
    value.style.fontWeight = cs.fontWeight;
  }

  function prep(input) {
    if (input.dataset.tpReady === "1") return;
    input.dataset.tpReady = "1";
    input.setAttribute("readonly", "readonly");
    if (!input.parentNode.classList.contains("tp-wrap")) {
      var holder = document.createElement("span");
      holder.className = "tp-wrap";
      input.parentNode.insertBefore(holder, input);
      holder.appendChild(input);
      var value = document.createElement("span");
      value.className = "tp-value";
      value.setAttribute("aria-hidden", "true");
      holder.appendChild(value);
    }
    input.addEventListener("click", function (e) { e.preventDefault(); open(input); });
    input.addEventListener("focus", function () { input.blur(); open(input); });
    input.addEventListener("change", function () { sync(input); });
    input.addEventListener("input", function () { sync(input); });
    sync(input);
  }

  function scan() {
    var inputs = document.querySelectorAll('input[type="time"]');
    for (var i = 0; i < inputs.length; i++) prep(inputs[i]);
  }

  function start() {
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
