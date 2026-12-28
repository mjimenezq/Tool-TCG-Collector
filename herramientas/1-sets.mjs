import { baja } from './lib.mjs';
await baja('https://api.tcgdex.net/v2/en/cards', 'en.json'); await baja('https://api.tcgdex.net/v2/en/sets', 'sets.json');
import { readFileSync, writeFileSync } from 'node:fs';
const S = JSON.parse(readFileSync('sets.json')), o = []; let i = 0;
await Promise.all(Array.from({ length: 10 }, async () => { while (i < S.length) { const j = i++; for (let k = 0; k < 4; k++) try { const d = await (await fetch('https://api.tcgdex.net/v2/en/sets/' + encodeURIComponent(S[j].id), { signal: AbortSignal.timeout(20000) })).json(); o[j] = { id: d.id, n: d.name, logo: d.logo, sym: d.symbol, serie: d.serie, f: d.releaseDate, cc: d.cardCount, ab: d.abbreviation, k: d.cards.length, img: d.cards.filter(c => c.image).length }; break; } catch (e) { await new Promise(r => setTimeout(r, 1000)); } } }));
writeFileSync('setsd.json', JSON.stringify(o)); const p = o.filter(x => x && x.serie.id != 'tcgp'); console.log(o.filter(Boolean).length, 'sin pocket', p.length, 'sin logo', p.filter(x => !x.logo).map(x => x.id + ':' + x.n + ':' + x.k).join(' | ')); console.log([...new Set(p.map(x => x.serie.id + '=' + x.serie.name))].join(', '), JSON.stringify(p.at(-1)));
