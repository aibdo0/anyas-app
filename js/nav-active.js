/* أنياس — تثبيت التبويب النشط على الصفحة التي يراها المستخدم فعلًا.
   لا تغيير بصري: يضمن فقط أن شريط التنقل السفلي يطابق الصفحة المفتوحة. */
(function () {
  "use strict";
  var DIRECT = { home: "home", tasks: "tasks", tasbeeh: "tasks", quran: "quran", azkar: "azkar", "azkar-detail": "azkar", more: "more" };
  var SECONDARY = ["radio","worship","names","qibla","mosques","prayer-schedule","settings","about","saved","notif-log","privacy"];

  function tabFor(id) {
    if (DIRECT[id]) return DIRECT[id];
    if (id === "city-picker") return "home";
    if (SECONDARY.indexOf(id) < 0) return null;
    var page = document.getElementById("page-" + id);
    if (!page) return "more";
    var back = page.querySelector(".back-button");
    if (back && back.dataset && back.dataset.returnTo === "home") return "home";
    return "more";
  }

  function sync() {
    var active = document.querySelector(".page.active, .page.is-active");
    if (!active) return;
    var tab = tabFor((active.id || "").replace(/^page-/, ""));
    if (!tab) return;
    var items = document.querySelectorAll(".nav-item");
    for (var i = 0; i < items.length; i++) {
      var isTarget = items[i].getAttribute("data-page") === tab;
      items[i].classList.toggle("active", isTarget);
      if (isTarget) items[i].setAttribute("aria-current", "page");
      else items[i].removeAttribute("aria-current");
    }
  }

  function start() {
    var pages = document.querySelectorAll(".page");
    var obs = new MutationObserver(sync);
    for (var i = 0; i < pages.length; i++) obs.observe(pages[i], { attributes: true, attributeFilter: ["class", "hidden"] });
    var orig = window.goToPage;
    if (typeof orig === "function" && !orig.__navSynced) {
      window.goToPage = function () { var out = orig.apply(this, arguments); sync(); return out; };
      window.goToPage.__navSynced = true;
    }
    sync();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
