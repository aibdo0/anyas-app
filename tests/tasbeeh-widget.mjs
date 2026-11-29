// Tests for the tasbeeh widget tap queue on the web side (js/tasbeeh-queue.js).
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { applyQueue } = createRequire(import.meta.url)("../js/tasbeeh-queue.js");
let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log("ok -", name); };

// A fake day store plus a model of the native side (sync drops taps up to "applied", pending returns the rest).
function world(ids = ["subhanallah", "alhamdulillah"]) {
  const days = {}; let applied = 0; let queue = []; let seq = 0;
  const hijriKeyOf = d => "H" + d; // one-to-one with the date, enough to prove per-day routing
  const io = { hijriKeyOf, knownId: id => ids.includes(id), add: (day, id, n) => { days[day] = days[day] || {}; days[day][id] = (days[day][id] || 0) + n; } };
  return {
    days,
    tap(d, id) { queue.push({ s: ++seq, d, id }); },
    pull() { const r = applyQueue(queue.map(x => ({ ...x })), applied, io); applied = Math.max(applied, r.applied); return r; },
    sync() { queue = queue.filter(x => x.s > applied); },
    get queue() { return queue; }, get applied() { return applied; }
  };
}

check("taps go to the day and dhikr they were made on", () => {
  const w = world();
  w.tap("2026-11-28", "subhanallah"); w.tap("2026-11-28", "subhanallah"); w.tap("2026-11-29", "alhamdulillah");
  const r = w.pull();
  assert.equal(r.counted, 3);
  assert.deepEqual(w.days, { "H2026-11-28": { subhanallah: 2 }, "H2026-11-29": { alhamdulillah: 1 } });
});

check("resume after midnight: yesterday's taps are kept for yesterday, not dropped or moved to today", () => {
  const w = world();
  w.tap("2026-11-28", "subhanallah");
  w.pull(); w.sync();
  assert.equal(w.days["H2026-11-28"].subhanallah, 1);
  assert.equal(w.days["H2026-11-29"], undefined);
});

check("replaying the same queue twice counts once", () => {
  const w = world();
  w.tap("2026-11-29", "subhanallah"); w.tap("2026-11-29", "subhanallah");
  w.pull(); w.pull(); // second resume before native confirmed anything
  assert.equal(w.days["H2026-11-29"].subhanallah, 2);
});

check("crash after counting but before native sync: next resume does not double count", () => {
  const w = world();
  w.tap("2026-11-29", "subhanallah");
  w.pull(); // counted and applied seq saved, native sync never ran
  w.pull(); w.sync();
  assert.equal(w.days["H2026-11-29"].subhanallah, 1);
  assert.equal(w.queue.length, 0);
});

check("taps made after a pull stay queued and are counted on the next pull", () => {
  const w = world();
  w.tap("2026-11-29", "subhanallah"); w.pull();
  w.tap("2026-11-29", "subhanallah"); // arrives before sync
  w.sync();
  assert.equal(w.queue.length, 1);
  w.pull(); w.sync();
  assert.equal(w.days["H2026-11-29"].subhanallah, 2);
  assert.equal(w.queue.length, 0);
});

check("selected dhikr changes: taps keep the dhikr they were made on", () => {
  const w = world();
  w.tap("2026-11-29", "subhanallah"); w.tap("2026-11-29", "subhanallah");
  w.tap("2026-11-29", "alhamdulillah"); // user switched dhikr in the app, more taps on the widget
  w.pull(); w.sync();
  assert.deepEqual(w.days["H2026-11-29"], { subhanallah: 2, alhamdulillah: 1 });
});

check("unknown dhikr id is not counted anywhere, but is not replayed forever", () => {
  const w = world();
  w.tap("2026-11-29", "removed-dhikr"); w.tap("2026-11-29", "subhanallah");
  const r = w.pull(); w.sync();
  assert.equal(r.skipped, 1); assert.equal(r.counted, 1);
  assert.equal(w.queue.length, 0);
});

check("bad input is ignored", () => {
  const w = world();
  assert.equal(applyQueue(null, 0, { hijriKeyOf: x => x, knownId: () => true, add() { throw new Error("no"); } }).counted, 0);
  w.tap("not-a-date", "subhanallah");
  assert.equal(w.pull().counted, 0);
});

console.log(passed + " tasbeeh widget checks passed");
