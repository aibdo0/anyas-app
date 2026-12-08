/* أنياس — ترتيب الإعدادات: ستة أقسام واضحة، الأكثر تغييرًا أولًا.
   إعادة الترتيب على نفس العناصر (نقل لا نسخ)، فكل المعرّفات ومستمعات الأحداث
   ومواضع الحفظ في الجهاز تبقى كما هي؛ لا يُعاد ضبط أي إعداد. */
(function () {
  "use strict";

  // صفوف التذكيرات التي تخرج من «الإشعارات» إلى قسم «تذكيرات الأذكار والورد»
  var REMINDERS = [
    "notifyAyatKursi",
    "notifyDailyAyah",
    "dailyAyahTime",
    "notifyKhatmaWird",
    "notifyHadith",
    "notifyDuha",
    "notifySalawat",
    "notifyBaqiyat",
    "notifyWardAwakening",
    "notifyWardMorning",
    "notifyWardGeneral",
    "notifyWardEvening",
    "notifyWardSleep",
    "notifyWardSahar",
    "notifyFastingMonday",
    "notifyFastingThursday1",
    "notifyFastingThursday2",
    "notifyFastingFisabilillah",
    "notifyRainSunnah",
    "notifyFridayKahf",
    "notifyFridayPrayer",
    "notifyFridayHour",
    "notifyFridaySalawat"
  ];

  var RENAMES = {
    "الصلاة والمتابعة": "الصلاة والمواقيت",
    "الإشعارات": "إشعارات الصلاة",
    "الصوت والتنبيهات": "الأصوات",
    "المظهر والعرض": "المظهر واللغة"
  };

  function toggles() {
    return Array.prototype.slice.call(document.querySelectorAll("#page-settings .settings-section-toggle"));
  }

  function byLabel(label) {
    return toggles().find(function (t) { return t.textContent.trim() === label; });
  }

  function panelOf(toggle) {
    return toggle ? document.getElementById(toggle.getAttribute("aria-controls")) : null;
  }

  function makeToggle(label, panelId) {
    var t = document.createElement("button");
    t.type = "button";
    t.className = "settings-section-title settings-section-toggle";
    t.textContent = label;
    t.setAttribute("aria-controls", panelId);
    t.setAttribute("aria-expanded", "false");
    t.addEventListener("click", function () {
      var open = t.getAttribute("aria-expanded") === "true";
      t.setAttribute("aria-expanded", String(!open));
      var p = document.getElementById(panelId);
      if (p) p.hidden = open;
    });
    return t;
  }

  function build() {
    var page = document.getElementById("page-settings");
    if (!page || page.dataset.groupsReady === "1") return;
    if (toggles().length < 5) return;

    var prayer = byLabel("الصلاة والمتابعة");
    var notif = byLabel("الإشعارات");
    var sound = byLabel("الصوت والتنبيهات");
    var display = byLabel("المظهر والعرض");
    var backup = byLabel("النسخ الاحتياطي");
    if (!prayer || !notif || !sound || !display || !backup) return;

    var notifPanel = panelOf(notif);
    if (!notifPanel) return;

    // أسماء واضحة وقصيرة
    Object.keys(RENAMES).forEach(function (from) {
      var t = byLabel(from);
      if (t) t.textContent = RENAMES[from];
    });

    // قسم جديد للتذكيرات، ويأخذ صفوفه من قسم الإشعارات
    var remindersPanel = document.createElement("div");
    remindersPanel.className = "settings-card";
    remindersPanel.id = "settingsSectionReminders";
    remindersPanel.hidden = true;
    var remindersToggle = makeToggle("تذكيرات الأذكار والورد", "settingsSectionReminders");

    REMINDERS.forEach(function (id) {
      var field = document.getElementById(id);
      var row = field && field.closest(".setting-row");
      if (!row) return;
      // لوحة الموعد التابعة للصف تنتقل معه، وإلا بقيت معلّقة في القسم القديم.
      var schedule = null;
      var host = row.parentNode;
      if (host) schedule = host.querySelector('[data-reminder-schedule-panel="' + id + '"]');
      if (!remindersPanel.contains(row)) remindersPanel.appendChild(row);
      if (schedule && !remindersPanel.contains(schedule)) remindersPanel.appendChild(schedule);
    });
    // ما تبقّى من تذكيرات بصيغة أخرى داخل القسم نفسه
    Array.prototype.forEach.call(notifPanel.querySelectorAll("[data-reminder-row], .reminder-row"), function (row) {
      if (!remindersPanel.contains(row)) remindersPanel.appendChild(row);
    });
    // أي مجموعة تفرغ صفوفها تُزال، حتى لا يبقى صفّ يُفتح على لا شيء.
    Array.prototype.forEach.call(notifPanel.querySelectorAll(".notification-settings-group"), function (group) {
      var content = group.querySelector(".notification-settings-group-content");
      if (content && !content.querySelector(".setting-row")) group.remove();
    });

    notifPanel.parentNode.insertBefore(remindersToggle, notifPanel.nextSibling);
    remindersToggle.parentNode.insertBefore(remindersPanel, remindersToggle.nextSibling);

    // الترتيب: الأكثر تغييرًا أولًا، والنادر آخرًا
    var order = [prayer, notif, remindersToggle, sound, display, backup];
    var parent = prayer.parentElement;
    var anchor = document.createComment("settings-order");
    parent.insertBefore(anchor, prayer);
    order.forEach(function (t) {
      var p = panelOf(t);
      parent.insertBefore(t, anchor);
      if (p) parent.insertBefore(p, anchor);
    });
    if (anchor.parentNode) anchor.parentNode.removeChild(anchor);

    page.dataset.groupsReady = "1";
  }

  function init() {
    build();
    window.addEventListener("load", build);
    setTimeout(build, 600);
    setTimeout(build, 2000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
