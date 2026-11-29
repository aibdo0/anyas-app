import fs from 'fs';
global.window = {}; await import('../data/quran-full.js');
const A = window.ANIAS_QURAN.ayahs;
const norm = s => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
const skel = s => norm(s).replace(/ا/g, '').replace(/^ال/, '').replace(/ ال/g, ' ');
const list = JSON.parse(fs.readFileSync(process.argv[2] || '/tmp/names.json', 'utf8'));
let bad = 0;
for (const [n, s, a] of list) {
  const v = A[s - 1] && A[s - 1][a - 1];
  if (!v || !skel(v).includes(skel(n))) { bad++; console.log('MISS', n, s + ':' + a, v ? norm(v).slice(0, 80) : 'no verse'); }
}
console.log(list.length, 'names,', bad, 'missing');
process.exit(bad ? 1 : 0);
