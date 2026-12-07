/* =========================================
   أول تشغيل: تشغيل التنبيهات الأساسية دفعة واحدة
   تظهر مرة واحدة بعد التهيئة، وتشرح ما سيُشغَّل قبل تشغيله.
========================================= */
(function () {
  "use strict";
  var FLAG = "anyas_notif_defaults_v1";

  // ما يُشغَّل تلقائيًا في أول مرة: تنبيهات الصلاة والأذكار والورد والجمعة.
  var ENABLE = [
    "notifyPrayerSoon",
    "notifyWardGeneral",
    "notifyWardMorning",
    "notifyWardEvening",
    "notifyWardSleep",
    "notifyKhatmaWird",
    "notifyFridayKahf",
    "notifyFridayPrayer",
    "notifyFridaySalawat"
  ];

  function done() {
    try { localStorage.setItem(FLAG, "true"); } catch (error) { }
  }

  function applyDefaults() {
    var turned = 0;
    ENABLE.forEach(function (id) {
      var box = document.getElementById(id);
      if (!box || box.checked || box.disabled) return;
      box.checked = true;
      box.dispatchEvent(new Event("change", { bubbles: true }));
      turned += 1;
    });
    return turned;
  }

  function systemNeeds() {
    var needs = [];
    var bridge = window.AnyasAndroid;
    if (!bridge) return needs;
    try {
      if (typeof bridge.canScheduleExactAlarms === "function" && !bridge.canScheduleExactAlarms()) {
        needs.push({ key: "exact", text: "اسمح بالمنبهات الدقيقة حتى يصل الأذان في وقته", action: "openExactAlarmSettings", label: "فتح الإعداد" });
      }
    } catch (error) { }
    try {
      if (typeof bridge.getBatteryOptimizationStatus === "function") {
        var status = String(bridge.getBatteryOptimizationStatus() || "");
        if (status.indexOf("ignore") === -1) {
          needs.push({ key: "battery", text: "استثنِ أنياس من توفير الطاقة حتى لا يُوقف النظام التنبيهات", action: "openBatteryOptimizationSettings", label: "فتح الإعداد" });
        }
      }
    } catch (error) { }
    return needs;
  }

  function build() {
    if (document.getElementById("notifDefaultsCard")) return;
    var host = document.querySelector(".app") || document.body;
    var wrap = document.createElement("div");
    wrap.className = "notif-defaults";
    wrap.id = "notifDefaultsCard";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "notifDefaultsTitle");
    wrap.innerHTML =
      '<div class="notif-defaults-card">' +
      '<h2 id="notifDefaultsTitle">التنبيهات جاهزة من أول تشغيل</h2>' +
      '<p class="notif-defaults-lead">شغّلنا لك ما يحتاجه تطبيق الصلاة، ويمكنك تغييره في أي وقت من الإعدادات.</p>' +
      '<ul class="notif-defaults-list">' +
      '<li>الأذان وتذكير قبل الصلاة بعشر دقائق</li>' +
      '<li>أذكار الصباح والمساء وأذكار النوم</li>' +
      '<li>تذكير الورد اليومي وأذكار الجمعة</li>' +
      '</ul>' +
      '<div class="notif-defaults-needs" hidden></div>' +
      '<div class="notif-defaults-actions">' +
      '<button type="button" class="notif-defaults-ok" data-defaults-ok>تم</button>' +
      '<button type="button" class="notif-defaults-skip" data-defaults-settings>أعدّها بنفسي</button>' +
      '</div>' +
      '</div>';
    host.appendChild(wrap);

    var needsBox = wrap.querySelector(".notif-defaults-needs");
    var needs = systemNeeds();
    if (needs.length) {
      needsBox.hidden = false;
      needs.forEach(function (need) {
        var row = document.createElement("div");
        row.className = "notif-defaults-need";
        var text = document.createElement("span");
        text.textContent = need.text;
        var button = document.createElement("button");
        button.type = "button";
        button.textContent = need.label;
        button.addEventListener("click", function () {
          try { window.AnyasAndroid[need.action](); } catch (error) { }
        });
        row.appendChild(text);
        row.appendChild(button);
        needsBox.appendChild(row);
      });
    }

    wrap.querySelector("[data-defaults-ok]").addEventListener("click", function () {
      applyDefaults();
      done();
      wrap.remove();
    });
    wrap.querySelector("[data-defaults-settings]").addEventListener("click", function () {
      applyDefaults();
      done();
      wrap.remove();
      var tab = document.querySelector('.bottom-nav [data-page="settings"]');
      if (tab) tab.click();
      var heading = document.getElementById("notificationSettingsHeading");
      if (heading && heading.scrollIntoView) heading.scrollIntoView({ block: "start" });
    });
  }

  function maybeShow() {
    var seen = null;
    try { seen = localStorage.getItem(FLAG); } catch (error) { }
    if (seen === "true") return;
    var onboarded = null;
    try { onboarded = localStorage.getItem("anyas_onboarding_completed"); } catch (error) { }
    if (onboarded !== "true") return;
    build();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(maybeShow, 900); });
  } else {
    setTimeout(maybeShow, 900);
  }
})();
