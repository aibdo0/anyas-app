/* ساعة الهاتف بصيغة صريحة. بعض نسخ WebView تُنسّق toLocaleTimeString بتوقيت UTC،
   فتظهر الساعة ١٢:٣٤ بدل ٢:٣٤. هنا يُحسب الوقت من أرقام التاريخ نفسها، وفرق التوقيت
   يأتي من التطبيق (getTimeZoneOffsetMinutes) أو من الجهاز مباشرة. */
(function () {
  "use strict";

  function offsetMinutes(ts) {
    var b = window.AnyasAndroid;
    if (b && typeof b.getTimeZoneOffsetMinutes === "function") {
      try {
        var v = Number(b.getTimeZoneOffsetMinutes(Number(ts) || 0));
        if (isFinite(v)) return v;
      } catch (e) { /* نكمل بحساب الجهاز */ }
    }
    return -new Date(Number(ts) || 0).getTimezoneOffset();
  }

  function parts(date) {
    var t = date instanceof Date ? date.getTime() : Number(date);
    if (!isFinite(t)) t = Date.now();
    var d = new Date(t + offsetMinutes(t) * 60000);
    return {
      year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
      hours: d.getUTCHours(), minutes: d.getUTCMinutes(), weekday: d.getUTCDay()
    };
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  window.anyasDeviceParts = parts;

  /* ١٤:٠٥ — صيغة الأربع والعشرين ساعة كما تُعرض مواقيت الصلاة */
  window.anyasClock24 = function (date) {
    var p = parts(date);
    return pad2(p.hours) + ":" + pad2(p.minutes);
  };

  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  /* ٩ ديسمبر، ٢:٠٥ م — تاريخ ووقت بساعة الهاتف */
  window.anyasStampArabic = function (date) {
    var p = parts(date);
    return String(p.day).replace(/\d/g, function (x) { return "٠١٢٣٤٥٦٧٨٩"[x]; }) + " " + MONTHS[p.month - 1] + "، " + window.anyasClockArabic(date);
  };

  /* ٢:٠٥ م — صيغة عربية بساعة الهاتف */
  window.anyasClockArabic = function (date) {
    var p = parts(date);
    var h12 = p.hours % 12; if (h12 === 0) h12 = 12;
    var digits = function (n) { return String(n).replace(/\d/g, function (x) { return "٠١٢٣٤٥٦٧٨٩"[x]; }); };
    return digits(h12) + ":" + digits(pad2(p.minutes)) + " " + (p.hours < 12 ? "ص" : "م");
  };
})();
