// تحكم بتشغيل الصوت من خارج التطبيق: يراقب عناصر الصوت في الصفحة ويعرض إشعار تشغيل بالعنوان وأزرار التشغيل والإيقاف.
// لا يلمس أصوات التذكير والأذان التي يشغّلها النظام، ولا يغيّر الصوت نفسه.
(function () {
  "use strict";
  var current = null;
  function bridge() { return window.AnyasAndroid && window.AnyasAndroid.mediaState ? window.AnyasAndroid : null; }
  // العنوان يأتي من اسم ملف الصوت أو معرّف العنصر فقط، لا من عناوين الصفحة.
  var TITLES = [
    [/adhkar-morning|morningward/i, "أذكار الصباح"],
    [/adhkar-evening|eveningward/i, "أذكار المساء"],
    [/adhkar-sleep|sleepward/i, "أذكار النوم"],
    [/adhkar-wakeup|wakeupward/i, "أذكار الاستيقاظ"],
    [/ayat-al-kursi|ayatkursi|ayat_kursi/i, "آية الكرسي"],
    [/before-?fajr|beforefajr/i, "تذكير قبل الفجر"],
    [/before-?prayer/i, "تذكير قبل الصلاة"],
    [/(^|[\/_-])fajr(\.|audio)/i, "أذان الفجر"],
    [/adhan/i, "الأذان"],
    [/qiyam/i, "تذكير قيام الليل"],
    [/friday/i, "تذكير الجمعة"],
    [/sunrise/i, "تذكير الشروق"],
    [/duha/i, "تذكير صلاة الضحى"],
    [/salawat/i, "الصلاة على النبي"],
    [/baqiyat/i, "الباقيات الصالحات"],
    [/fasting/i, "تذكير الصيام"],
    [/rain/i, "سنة المطر"],
    [/hadith/i, "تذكير بحديث"]
  ];
  function titleOf(audio) {
    var explicit = audio.dataset && audio.dataset.mediaTitle;
    if (explicit) return String(explicit).slice(0, 80);
    var key = [audio.id || "", audio.dataset && audio.dataset.audioSource || "", audio.currentSrc || "", audio.src || ""].join(" ");
    for (var i = 0; i < TITLES.length; i++) if (TITLES[i][0].test(key)) return TITLES[i][1];
    return "أنياس";
  }
  function ms(v) { return isFinite(v) && v > 0 ? Math.round(v * 1000) : 0; }
  function report(audio, playing) {
    var b = bridge();
    if (!b) return;
    try { b.mediaState(titleOf(audio), !!playing, ms(audio.currentTime), ms(audio.duration)); } catch (e) { /* optional */ }
  }
  function onPlaying(e) { current = e.target; report(current, true); }
  function onPause(e) { if (e.target !== current || e.target.ended) return; report(current, false); }
  function onSeeked(e) { if (e.target === current) report(current, !current.paused); }
  function onEnded(e) {
    if (e.target !== current) return;
    var b = bridge(); if (b && b.mediaStop) { try { b.mediaStop(); } catch (x) { /* optional */ } }
    current = null;
  }
  document.addEventListener("playing", onPlaying, true);
  document.addEventListener("pause", onPause, true);
  document.addEventListener("seeked", onSeeked, true);
  document.addEventListener("ended", onEnded, true);
  // عناصر الصوت التي تُنشأ بالكود (new Audio) لا تمرّ عبر document، فنربط أحداثها عند أول تشغيل.
  var nativePlay = window.HTMLMediaElement && HTMLMediaElement.prototype.play;
  if (nativePlay) {
    HTMLMediaElement.prototype.play = function () {
      var el = this;
      if (!el.__anyasMediaHooked && !el.isConnected) {
        el.__anyasMediaHooked = true;
        el.addEventListener("playing", onPlaying);
        el.addEventListener("pause", onPause);
        el.addEventListener("seeked", onSeeked);
        el.addEventListener("ended", onEnded);
        if (window.anyasMuezzinPreview === el && !el.dataset.mediaTitle) el.dataset.mediaTitle = "الأذان";
      }
      return nativePlay.apply(el, arguments);
    };
  }
  window.__anyasMediaCommand = function (cmd) {
    if (!current) { var b = bridge(); if (b && b.mediaStop) b.mediaStop(); return; }
    if (cmd === "pause") current.pause();
    else if (cmd === "play") { var p = current.play(); if (p && p.catch) p.catch(function () {}); }
    else if (cmd.indexOf("seek:") === 0) { var t = parseFloat(cmd.slice(5)); if (isFinite(t)) current.currentTime = t / 1000; }
    else if (cmd === "stop") {
      current.pause(); try { current.currentTime = 0; } catch (x) { /* ignore */ }
      var s = bridge(); if (s && s.mediaStop) s.mediaStop();
      current = null;
    }
  };
})();
