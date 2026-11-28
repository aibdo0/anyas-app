// الرئيسية: زرّا «أقرب مسجد» و«اتجاه القبلة» في صف واحد. نفس الأزرار ونفس المعرّفات، تُنقل فقط.
(function () {
  "use strict";
  var a = document.getElementById("nearbyMosqueButton");
  var b = document.getElementById("openQiblaButton");
  if (!a || !b) return;
  var sa = a.closest("section"), sb = b.closest("section");
  if (!sa || !sb || sa === sb) return;
  sa.classList.add("home-shortcuts");
  sa.appendChild(b);
  sb.remove();
})();
