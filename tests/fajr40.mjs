import { createRequire } from 'module';
const k = createRequire(import.meta.url)('../js/fajr40.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
ok(k.DAYS === 40, '40 days');
ok(k.dayIndex('2026-11-29', '2026-11-29') === 1, 'day1');
ok(k.dayIndex('2026-11-29', '2027-01-07') === 40, 'day40');
ok(k.dayIndex('2026-03-07', '2026-03-09') === 3 && k.dayIndex('2026-10-24', '2026-10-26') === 3, 'dst-safe');
console.log(`fajr40 checks ${bad ? 'FAILED ' + bad : 'ok'}`); process.exit(bad ? 1 : 0);
