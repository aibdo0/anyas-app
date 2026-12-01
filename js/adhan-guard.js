// تحذير داخل التطبيق: الأذان التلقائي يحتاج إذن «المنبهات والتذكيرات» على أندرويد 12 فأعلى، وإلا قد يتأخر بضع دقائق.
(function () {
  function bridge() { return window.AnyasAndroid; }
  function exactAllowed() {
    const b = bridge();
    if (!b || typeof b.canScheduleExactAlarms !== "function") return true;
    try { return Boolean(b.canScheduleExactAlarms()); } catch (e) { return true; }
  }
  function refresh() {
    const box = document.getElementById("adhanExactWarning");
    const toggle = document.getElementById("autoAdhan");
    if (!box || !toggle) return;
    box.hidden = !(toggle.checked && !exactAllowed());
  }
  function init() {
    const toggle = document.getElementById("autoAdhan");
    const button = document.getElementById("adhanExactButton");
    if (button) button.addEventListener("click", () => {
      const b = bridge();
      if (b && typeof b.openExactAlarmSettings === "function") { try { b.openExactAlarmSettings(); } catch (e) { /* optional */ } }
    });
    if (toggle) toggle.addEventListener("change", () => { refresh(); window.setTimeout(refresh, 1500); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
    window.addEventListener("focus", refresh);
    window.setTimeout(refresh, 800);
    window.setTimeout(refresh, 3000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.anyasAdhanGuardRefresh = refresh;
})();
