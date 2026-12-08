/* أنياس — صفحة الأصوات: ثلاثة أقسام واضحة (أذان / تلاوات / أصوات الإشعارات)
   كل صف في قسمه الصحيح فقط، ومؤشر «يُشغَّل الآن» على الصف الذي يعمل، ويتوقف عند تشغيل غيره.
   إعادة الترتيب تتم في المتصفح على نفس العناصر (بدون نسخ)، فكل المعرّفات ومستمعات الأحداث تبقى كما هي. */
(function () {
  "use strict";

  var ICON = {
    adhan: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a5 5 0 0 1 0 6"/></svg>',
    tilawa: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h7"/></svg>',
    notif: '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>'
  };

  function makeSection(id, title, desc, iconKey) {
    var d = document.createElement("details");
    d.className = "audio-library-group";
    d.id = id;
    d.setAttribute("data-independent", "");
    d.open = true;
    var tone = iconKey === "adhan" ? "prayer" : "adhkar";
    d.innerHTML =
      '<summary class="audio-library-summary">' +
      '<span class="audio-category-icon ' + tone + '" aria-hidden="true">' + ICON[iconKey] + "</span>" +
      '<span class="audio-category-copy"><strong>' + title + "</strong><small>" + desc + "</small></span>" +
      '<span class="audio-category-chevron" aria-hidden="true"></span>' +
      "</summary>" +
      '<div class="audio-group-content"></div>';
    return d;
  }

  function rowOf(el) {
    return el ? el.closest(".setting-row, .audio-picker") : null;
  }

  function move(target, node) {
    if (node && target) target.appendChild(node);
  }

  function build() {
    var card = document.querySelector(".audio-library-card");
    if (!card) return;
    var groups = Array.prototype.slice.call(document.querySelectorAll(".audio-library-group"));
    if (groups.length < 3 || card.dataset.sectionsReady === "1") return;
    card.dataset.sectionsReady = "1";

    var gAdhan = groups[0], gRemind = groups[1], gQuran = groups[2];
    var adhanContent = gAdhan.querySelector(".audio-group-content");
    var remindContent = gRemind.querySelector(".audio-group-content");
    var quranContent = gQuran.querySelector(".audio-group-content");
    if (!adhanContent || !remindContent || !quranContent) return;

    var secAdhan = makeSection("audioSectionAdhan", "أذان", "صوت أذان الصلوات وأذان الفجر.", "adhan");
    var secTilawa = makeSection("audioSectionTilawa", "تلاوات", "اختيار القارئ للتلاوة فقط: آية الكرسي وآية اليوم.", "tilawa");
    var secNotif = makeSection("audioSectionNotif", "أصوات الإشعارات", "أصوات التذكيرات وأذكار الصباح والمساء والاستيقاظ والنوم.", "notif");
    var cAdhan = secAdhan.querySelector(".audio-group-content");
    var cTilawa = secTilawa.querySelector(".audio-group-content");
    var cNotif = secNotif.querySelector(".audio-group-content");

    // ١) الأذان: كل ما في مجموعة الأذان كما هو.
    while (adhanContent.firstChild) cAdhan.appendChild(adhanContent.firstChild);

    // ٢) تلاوات: قارئ آية الكرسي وخياراته + قارئ آية اليوم وإعداد التنزيل.
    move(cTilawa, quranContent.querySelector(".ayat-kursi-voice-setting"));
    move(cTilawa, quranContent.querySelector("#ayatKursiOptions"));
    var ayahSelect = document.getElementById("dailyAyahReciter");
    var ayahRow = rowOf(ayahSelect);
    move(cTilawa, ayahRow);
    var wifi = document.getElementById("dailyAyahWifiOnly");
    move(cTilawa, rowOf(wifi));

    // ٣) أصوات الإشعارات: تنبيه ما قبل الفجر + أصوات الأذكار الأربعة.
    while (remindContent.firstChild) cNotif.appendChild(remindContent.firstChild);
    Array.prototype.forEach.call(quranContent.querySelectorAll(".setting-row.sound-card"), function (row) {
      cNotif.appendChild(row);
    });

    // استبدال المجموعات القديمة بالثلاث الجديدة في مكانها.
    var anchor = gAdhan.parentNode;
    anchor.insertBefore(secAdhan, gAdhan);
    anchor.insertBefore(secTilawa, gAdhan);
    anchor.insertBefore(secNotif, gAdhan);
    groups.forEach(function (g) { if (g.parentNode) g.parentNode.removeChild(g); });
  }

  // مؤشر «يُشغَّل الآن»: صف واحد فقط يظهر كعامل، ويتوقف عند تشغيل صف آخر.
  var playingRow = null, timer = null;
  function setLabel(btn, text) {
    if (!btn) return;
    if (btn.children.length === 0) btn.textContent = text; // الأزرار اللي فيها أيقونة ما نلمسش محتواها
  }
  function clearPlaying() {
    if (playingRow) {
      playingRow.classList.remove("audio-row-playing");
      setLabel(playingRow.querySelector(".preview-button"), "تشغيل");
    }
    playingRow = null;
    if (timer) { clearTimeout(timer); timer = null; }
  }
  function markPlaying(row) {
    clearPlaying();
    if (!row) return;
    playingRow = row;
    row.classList.add("audio-row-playing");
    setLabel(row.querySelector(".preview-button"), "إيقاف");
    timer = setTimeout(clearPlaying, 120000);
  }

  function wire() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest(".preview-button");
      if (!btn) return;
      var row = btn.closest(".setting-row, .muezzin-card, .audio-picker");
      if (!row) return;
      if (row === playingRow) { clearPlaying(); return; }
      markPlaying(row);
    }, true);
    ["ended", "pause", "emptied"].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        // الأحداث الجاية من مشغّل الصف العامل فقط تُنهي المؤشر؛ إيقاف الصف السابق لا يلغي الصف الجديد.
        if (!playingRow) return;
        var target = e.target;
        if (target && target.nodeType === 1 && playingRow.contains(target)) clearPlaying();
      }, true);
    });
  }

  function init() { build(); wire(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
