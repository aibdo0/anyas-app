// اختيار المدينة تلقائيًا من المنطقة الزمنية للجهاز، دون إذن الموقع.
// يعتمد على data/places-index.json حيث كل صف:
// [الاسم بالعربية، الاسم بالإنجليزية، رمز الدولة، رمز المنطقة الإدارية، خط العرض، خط الطول، رقم المنطقة الزمنية]
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.ANYAS_TZ_CITY = api;
})(typeof self !== "undefined" ? self : globalThis, function () {
  // "America/Argentina/Buenos_Aires" -> "buenos aires"
  function segmentOf(tzName) {
    const parts = String(tzName || "").split("/");
    return (parts[parts.length - 1] || "").replace(/_/g, " ").toLowerCase();
  }

  // يعيد صف المدينة الأنسب للمنطقة الزمنية، أو null إن لم تُعرف المنطقة.
  // الفهرس مرتب بعدد السكان تنازليًا، فأول صف في المنطقة هو أكبر مدنها.
  function pickRow(index, tzName) {
    if (!index || !Array.isArray(index.tz) || !Array.isArray(index.p)) return null;
    const tzIndex = index.tz.indexOf(String(tzName || ""));
    if (tzIndex < 0) return null;
    const segment = segmentOf(tzName);
    let biggest = null;
    for (const row of index.p) {
      if (!Array.isArray(row) || row[6] !== tzIndex) continue;
      if (!biggest) biggest = row;
      if (segment && String(row[1]).toLowerCase() === segment) return row;
    }
    return biggest;
  }

  function toLocation(index, row, english) {
    if (!row) return null;
    const country = index.c[row[2]] || [];
    return {
      city: english ? String(row[1]) : String(row[0] || row[1]),
      country: english ? (country[1] || "") : (country[0] || country[1] || ""),
      latitude: Number(row[4]),
      longitude: Number(row[5]),
      timezone: index.tz[row[6]]
    };
  }

  function deviceTimeZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (error) {
      return "";
    }
  }

  return { pickRow, toLocation, deviceTimeZone, segmentOf };
});
