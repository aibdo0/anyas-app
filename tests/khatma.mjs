import { createRequire } from 'module';
const k = createRequire(import.meta.url)('../js/khatma.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
for (const n of [30, 60, 90]) {
  let prev = 0, sum = 0;
  for (let d = 1; d <= n; d++) { const r = k.range(n, d); ok(r.from === prev + 1 && r.count >= 1, `contiguous ${n}/${d}`); prev = r.to; sum += r.count; }
  ok(prev === 604 && sum === 604, `total ${n}`);
}
ok(k.dayIndex('2026-11-29', '2026-11-29') === 1, 'day1');
ok(k.dayIndex('2026-11-29', '2026-12-28') === 30, 'day30');
ok(k.dayIndex('2026-03-28', '2026-03-30') === 3, 'month boundary');
ok(k.dayIndex('2026-10-24', '2026-10-26') === 3 && k.dayIndex('2026-03-07', '2026-03-09') === 3, 'dst-safe');
console.log(`khatma checks ${bad ? 'FAILED ' + bad : 'ok'}`); process.exit(bad ? 1 : 0);
