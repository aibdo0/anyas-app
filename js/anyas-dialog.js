/* نافذة تأكيد عربية داخل التطبيق بدل نافذة المتصفح التي تُظهر رابط الصفحة
   (https://appassets.androidplatform.net) في أعلى الرسالة. */
(function () {
  "use strict";
  var host = null, resolver = null, lastFocus = null;

  function close(value) {
    if (!host || host.hidden) return;
    host.hidden = true;
    host.classList.remove("is-open");
    document.documentElement.classList.remove("anyas-dialog-open");
    var fn = resolver;
    resolver = null;
    var back = lastFocus;
    lastFocus = null;
    if (back && back.focus) { try { back.focus(); } catch (e) { /* optional */ } }
    if (fn) fn(!!value);
  }

  function ensure() {
    if (host && document.body.contains(host)) return host;
    host = document.createElement("div");
    host.className = "anyas-dialog-layer";
    host.hidden = true;
    host.innerHTML = '<div class="anyas-dialog-card" role="dialog" aria-modal="true" aria-labelledby="anyasDialogTitle">' +
      '<h2 class="anyas-dialog-title" id="anyasDialogTitle"></h2>' +
      '<p class="anyas-dialog-body"></p>' +
      '<div class="anyas-dialog-actions">' +
      '<button type="button" class="anyas-dialog-btn anyas-dialog-cancel"></button>' +
      '<button type="button" class="anyas-dialog-btn anyas-dialog-ok"></button>' +
      "</div></div>";
    document.body.appendChild(host);
    host.querySelector(".anyas-dialog-cancel").addEventListener("click", function () { close(false); });
    host.querySelector(".anyas-dialog-ok").addEventListener("click", function () { close(true); });
    host.addEventListener("click", function (e) { if (e.target === host) close(false); });
    document.addEventListener("keydown", function (e) {
      if (!host || host.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); close(false); }
      else if (e.key === "Enter") { e.preventDefault(); close(true); }
    }, true);
    return host;
  }

  function confirmBox(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var h = ensure();
      h.querySelector(".anyas-dialog-title").textContent = opts.title || "تأكيد";
      var body = h.querySelector(".anyas-dialog-body");
      body.textContent = opts.body || "";
      body.hidden = !opts.body;
      var ok = h.querySelector(".anyas-dialog-ok"), no = h.querySelector(".anyas-dialog-cancel");
      ok.textContent = opts.confirm || "تأكيد";
      no.textContent = opts.cancel || "إلغاء";
      ok.classList.toggle("is-danger", !!opts.danger);
      lastFocus = document.activeElement;
      resolver = resolve;
      h.hidden = false;
      document.documentElement.classList.add("anyas-dialog-open");
      requestAnimationFrame(function () { h.classList.add("is-open"); });
      try { no.focus(); } catch (e) { /* optional */ }
    });
  }

  window.anyasConfirm = confirmBox;
})();
