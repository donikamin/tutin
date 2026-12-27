// Все английские строки: node ml/en.mjs [ru|kk|en]
const l = process.argv[2] || 'en'; globalThis.localStorage = {};
for (const [f, k] of [['land-words.js', ['W']], ['words3.js', ['C', 'D', 'F']], ['words.js', ['A']], ['words2.js', ['B']]]) { const m = await import('../' + f); for (const x of k) { console.log('=====', f, x); console.log(JSON.stringify(m[x][l], (q, v) => (typeof v === 'function' ? String(v) : v)).replaceAll('","', '",\n"').replaceAll(',"', ',\n"').replaceAll(',\n\n', ',\n')); } }
