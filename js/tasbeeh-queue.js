// Applies taps made on the Android tasbeeh widget to the app's own daily counters.
// Each tap arrives as {s: sequence, d: "YYYY-MM-DD" local date, id: dhikr id}. A tap is counted once: only taps with a
// sequence above the last applied one are used, and each goes to the day and dhikr it was made on.
(function (root) {
  "use strict";
  // io.hijriKeyOf(dateString) -> day key; io.knownId(id) -> bool; io.add(dayKey, id, count) writes the count.
  function applyQueue(items, applied, io) {
    var last = Number(applied) || 0;
    var groups = {};
    var order = [];
    var skipped = 0;
    (Array.isArray(items) ? items : []).slice().sort(function (a, b) { return a.s - b.s; }).forEach(function (it) {
      if (!it || !(Number(it.s) > last)) return;
      last = Math.max(last, Number(it.s));
      if (!io.knownId(it.id) || !/^\d{4}-\d{2}-\d{2}$/.test(String(it.d))) { skipped++; return; }
      var key = io.hijriKeyOf(it.d) + "|" + it.id;
      if (!groups[key]) { groups[key] = { day: io.hijriKeyOf(it.d), id: it.id, n: 0 }; order.push(key); }
      groups[key].n++;
    });
    var counted = 0;
    order.forEach(function (k) { io.add(groups[k].day, groups[k].id, groups[k].n); counted += groups[k].n; });
    return { applied: last, counted: counted, skipped: skipped };
  }
  var api = { applyQueue: applyQueue };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.anyasTasbeehQueue = api;
})(typeof window !== "undefined" ? window : this);
