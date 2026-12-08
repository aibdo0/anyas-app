/* إبقاء ودجت التاريخ الهجري متوافقًا مع التطبيق: عند تغيير المظهر أو ضبط التاريخ الهجري
   يُرسل الإعدادات إلى أندرويد فيُعاد رسم الودجت. لا يعمل خارج التطبيق. */
(function () {
  "use strict";
  if (!window.AnyasAndroid || typeof window.AnyasAndroid.syncSettings !== "function") return;
  var timer = null;
  function sync() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      timer = null;
      try {
        if (typeof window.syncAndroidNotificationSettings === "function") window.syncAndroidNotificationSettings();
        else if (typeof syncAndroidNotificationSettings === "function") syncAndroidNotificationSettings();
      } catch (error) { /* الودجت يبقى على آخر تاريخ معروف */ }
    }, 800);
  }
  function init() {
    var root = document.documentElement;
    if (window.MutationObserver) {
      new MutationObserver(function (records) {
        for (var i = 0; i < records.length; i += 1) {
          if (records[i].attributeName === "data-theme") { sync(); return; }
        }
      }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    }
    document.addEventListener("change", function (event) {
      var id = event.target && event.target.id;
      if (id === "hijriDateAdjustment" || id === "themeModeSelect" || id === "themeMode") sync();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
