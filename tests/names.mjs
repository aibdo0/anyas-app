import fs from 'fs';
global.window = {}; await import('../data/quran-full.js');
const { GROUPS } = (await import('../js/names.js')).default;
const A = window.ANIAS_QURAN.ayahs;
const norm = s => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ا/g,'').replace(/(^| )ال/g,'$1');
let bad = 0;
for (const [s, a, names] of GROUPS) {
  const v = norm(A[s-1][a-1]);
  for (const n of names) if (!v.includes(norm(n).replace(/^ال/,''))) { console.log('MISS', n, s, a); bad++; }
}
console.log(GROUPS.length, 'verses,', GROUPS.reduce((x, g) => x + g[2].length, 0), 'names,', bad, 'missing');
process.exit(bad ? 1 : 0);
