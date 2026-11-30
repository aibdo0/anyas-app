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
{
  const store = {}; globalThis.localStorage = { getItem: key => store[key] ?? null, setItem: (key, v) => { store[key] = String(v); }, removeItem: key => { delete store[key]; } };
  ok(k.reminderPayload(new Date(2026, 10, 30)).length === 0, 'no plan, no reminder');
  k.save({ days: 30, start: '2026-11-30', done: [] });
  const pl = k.reminderPayload(new Date(2026, 10, 30));
  ok(pl.length === 14 && pl[0].d === '2026-11-30' && /صفحة ١ إلى ٢١ \(٢١ صفحة\)/.test(pl[0].t), 'payload day1');
  ok(pl[13].d === '2026-12-13', 'payload range 14 days');
  k.save({ days: 30, start: '2026-11-30', done: [1] });
  ok(k.reminderPayload(new Date(2026, 10, 30))[0].d === '2026-12-01', 'done today skipped');
  k.save({ days: 30, start: '2026-11-20', done: [] });
  ok(k.reminderPayload(new Date(2026, 11, 18)).length === 2, 'ends with plan');
}
{
  const now = new Date(2026, 10, 30);
  const link = k.buildInvite({ days: 60, start: '2026-12-01' }, 'علي <b>');
  ok(link.startsWith('https://anyasapp.github.io/c/#k=60&s=2026-12-01&n='), 'invite link shape');
  const inv = k.parseInvite(link, now);
  ok(inv && inv.days === 60 && inv.start === '2026-12-01' && !/[<>]/.test(inv.from), 'invite round trip, name cleaned');
  ok(k.parseInvite('k=30&s=2026-11-25', now)?.days === 30, 'fragment only, started days ago');
  ok(k.parseInvite('k=45&s=2026-12-01', now) === null, 'bad length');
  ok(k.parseInvite('k=30&s=2026-02-30', now) === null, 'impossible date');
  ok(k.parseInvite('k=30&s=2026-09-01', now) === null, 'plan already ended');
  ok(k.parseInvite('k=30&s=2027-06-01', now) === null, 'too far ahead');
  ok(k.parseInvite('https://example.com/x', now) === null && k.parseInvite('', now) === null, 'not an invite');
  ok(!link.includes('?'), 'no query part');
}
console.log(`khatma checks ${bad ? 'FAILED ' + bad : 'ok'}`); process.exit(bad ? 1 : 0);
