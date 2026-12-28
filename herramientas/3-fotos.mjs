import './lib.mjs';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const mios = new Set('base1 base2 base3 base5 gym1 gym2 neo1 neo2 neo3 neo4 ecard1 ecard2 basep 30th 30th-c base4 lc xy12 cel25 cel25cc'.split(' '));
let c = JSON.parse(readFileSync('en.json')).filter(x => x.image && !x.image.includes('/tcgp/')).map(x => ({ ...x, s: x.image.split('/').at(-2) }));
c = [...c.filter(x => mios.has(x.s)), ...c.filter(x => !mios.has(x.s))];
writeFileSync('lista.json', JSON.stringify(c)); console.log('cartas', c.length);
let i = 0, ok = 0, mal = []; const f = x => 'img/' + x.id.replace(/[^\w.-]/g, m => '~' + m.charCodeAt(0)) + '.webp';
await Promise.all(Array.from({ length: 16 }, async () => { while (i < c.length) { const x = c[i++]; if (existsSync(f(x))) { ok++; continue; }
  for (let k = 0; ; k++) try { const r = await fetch(x.image + '/low.webp', { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw r.status; writeFileSync(f(x), Buffer.from(await r.arrayBuffer())); ok++; break; } catch (e) { if (k > 2 || e === 404) { mal.push(x.id + ' ' + e); break; } await new Promise(r => setTimeout(r, 1000)); }
  if (ok % 2000 == 0) console.log(ok, new Date().toISOString().slice(11, 19)); } }));
console.log('listas', ok, 'fallas', mal.length, mal.slice(0, 10)); 
