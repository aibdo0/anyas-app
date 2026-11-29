const { GROUPS, BASE } = (await import('../js/radio.js')).default;
let bad = 0; const seen = new Set();
for (const [, items] of GROUPS) for (const [n, slug] of items) { if (!/^[a-z_]+$/.test(slug) || seen.has(slug) || !n) { console.log('BAD', slug); bad++; } seen.add(slug); }
if (!BASE.startsWith('https://')) bad++;
console.log(seen.size, 'streams,', bad, 'bad'); process.exit(bad ? 1 : 0);
