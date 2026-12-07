/* أنياس — قائمة اختيار داخل التطبيق بدل قائمة أندرويد الافتراضية.
   تُستخدم لكل <select> في التطبيق: الزر يظهر النص الحالي، والضغط يفتح لوحة
   بنفس شكل بقية اللوحات، والاختيار يكتب في الـselect ويطلق change كما كان. */
(function () {
  "use strict";
  var built = false, overlay = null, titleEl = null, listEl = null, target = null;

  function build() {
    if (built) return;
    built = true;
    overlay = document.createElement("div");
    overlay.className = "tp-overlay";
    overlay.hidden = true;
    overlay.innerHTML =
      '<section class="tp-sheet" role="dialog" aria-modal="true" aria-label="اختيار">' +
      '<div class="tp-grip" aria-hidden="true"></div>' +
      '<h2 class="tp-title">اختيار</h2>' +
      '<div class="tp-options" role="listbox"></div>' +
      '<div class="tp-actions"><button type="button" class="tp-cancel">إلغاء</button></div>' +
      "</section>";
    document.body.appendChild(overlay);
    titleEl = overlay.querySelector(".tp-title");
    listEl = overlay.querySelector(".tp-options");
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay || e.target.closest(".tp-cancel")) { close(); return; }
      var opt = e.target.closest("[data-val]");
      if (!opt) return;
      choose(opt.dataset.val);
    });
  }

  function close() { if (overlay) overlay.hidden = true; target = null; }

  function choose(val) {
    var select = target;
    if (!select) return;
    select.value = val;
    close();
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
    syncOne(select);
  }

  function open(select) {
    build();
    target = select;
    var label = "";
    var row = select.closest(".setting-row");
    if (row) { var t = row.querySelector(".setting-title"); if (t) label = t.textContent.trim(); }
    if (!label && select.getAttribute("aria-label")) label = select.getAttribute("aria-label");
    titleEl.textContent = label || "اختيار";
    var html = "";
    for (var i = 0; i < select.options.length; i++) {
      var o = select.options[i];
      if (o.hidden) continue;
      html += '<button type="button" class="tp-option' + (o.value === select.value ? " is-sel" : "") +
        '" data-val="' + String(o.value).replace(/"/g, "&quot;") + '" role="option" aria-selected="' +
        (o.value === select.value) + '"><span>' + o.textContent + '</span><i aria-hidden="true"></i></button>';
    }
    listEl.innerHTML = html;
    overlay.hidden = false;
    var sel = listEl.querySelector(".is-sel");
    if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: "center" });
  }

  function syncOne(select) {
    var btn = select.parentNode && select.parentNode.querySelector(".pick-btn");
    if (!btn) return;
    var o = select.options[select.selectedIndex];
    btn.textContent = o ? o.textContent : "";
    btn.disabled = select.disabled;
  }

  function wrap(select) {
    if (select.dataset.pickReady === "1") return;
    if (select.multiple || select.size > 1) return;
    select.dataset.pickReady = "1";
    var holder = document.createElement("span");
    holder.className = "pick-wrap";
    select.parentNode.insertBefore(holder, select);
    holder.appendChild(select);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pick-btn";
    btn.setAttribute("aria-haspopup", "listbox");
    holder.appendChild(btn);
    btn.addEventListener("click", function (e) { e.preventDefault(); if (!select.disabled) open(select); });
    select.addEventListener("change", function () { syncOne(select); });
    select.addEventListener("focus", function () { if (!select.disabled) { select.blur(); open(select); } });
    syncOne(select);
  }

  function scan() {
    var list = document.querySelectorAll("select");
    for (var i = 0; i < list.length; i++) wrap(list[i]);
  }
  function start() {
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
    setInterval(function () {
      var list = document.querySelectorAll("select[data-pick-ready='1']");
      for (var i = 0; i < list.length; i++) syncOne(list[i]);
    }, 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
