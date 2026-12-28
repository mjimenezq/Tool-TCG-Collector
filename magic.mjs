// Arma magic/cartas.json: todas las cartas legales en Premodern y cada una de sus ediciones, también las reimpresiones modernas (Scryfall, una vez cada 3 días).
// Uso: node magic.mjs [archivo .jsonl.gz ya bajado]
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
const SAL = new URL('magic/cartas.json', import.meta.url), H = { 'user-agent': 'CardCatalog/1.0', accept: 'application/json' }, local = process.argv[2];
// Los 29 sets de premodernmagic.com
const PM = '4ed ice chr hml all mir vis 5ed wth tmp sth exo usg ulg 6ed uds mmq nem pcy inv pls 7ed apc ody tor jud ons lgn scg'.split(' ');
const antes = existsSync(SAL) ? JSON.parse(readFileSync(SAL, 'utf8')) : null, hoy = new Date().toISOString().slice(0, 10);
if (!local && antes && Date.parse(hoy) - Date.parse(antes.fecha) < 3 * 864e5) { console.log('Magic al día, del', antes.fecha); process.exit(); }
let ent, fecha = hoy;
if (local) ent = createReadStream(local);
else {
  const b = (await (await fetch('https://api.scryfall.com/bulk-data', { headers: H })).json()).data.find(x => x.type == 'default_cards');
  const r = await fetch(b.jsonl_download_uri, { headers: H }); if (!r.ok) throw Error('Scryfall ' + r.status); ent = Readable.fromWeb(r.body); fecha = b.updated_at.slice(0, 10);
}
const S = new Map(), C = new Map(), us = x => Math.round((+x || 0) * 100) / 100;
for await (const l of createInterface({ input: ent.pipe(createGunzip()) })) {
  if (l[0] != '{') continue; const c = JSON.parse(l), g = c.legalities?.premodern;
  // Fuera lo que no se puede jugar en torneo: digitales, gigantes, borde dorado y ediciones de recuerdo
  if (g != 'legal' && g != 'banned' || c.digital || c.oversized || c.set_type == 'memorabilia' || c.border_color == 'gold') continue;
  if (!S.has(c.set)) S.set(c.set, [c.set, c.set_name, c.released_at.slice(0, 10), PM.includes(c.set) ? 1 : 0]);
  if (!C.has(c.oracle_id)) C.set(c.oracle_id, [c.name, g == 'banned' ? 1 : 0, []]);
  const f = c.finishes || [], viejo = c.frame == '1993' || c.frame == '1997';
  // set, número, US$ normal, US$ foil, foto (producto de TCGplayer o id de Scryfall), 1 marco antiguo + 2 hay normal + 4 hay foil
  C.get(c.oracle_id)[2].push([c.set, c.collector_number, us(c.prices.usd), us(c.prices.usd_foil || c.prices.usd_etched), c.tcgplayer_id || c.id, (viejo ? 1 : 0) + (f.includes('nonfoil') ? 2 : 0) + (f.some(x => x != 'nonfoil') ? 4 : 0)]);
}
const sets = [...S.values()].sort((a, b) => a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : a[0] < b[0] ? -1 : 1), N = new Map(sets.map((s, i) => [s[0], i]));
const c = [...C.values()].sort((a, b) => a[0] < b[0] ? -1 : 1); let n = 0;
for (const x of c) { x[2].forEach(v => v[0] = N.get(v[0])); x[2].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1], 'en', { numeric: true })); n += x[2].length; }
if (c.length < 5000 || sets.filter(s => s[3]).length != PM.length || antes && n < antes.n * .97) throw Error(`Datos incompletos: ${c.length} cartas, ${n} ediciones`);
mkdirSync(new URL('magic/', import.meta.url), { recursive: true });
writeFileSync(SAL, `{"fecha":"${fecha}","n":${n},"sets":${JSON.stringify(sets)},"c":[\n${c.map(x => JSON.stringify(x)).join(',\n')}\n]}\n`);
console.log('Magic:', c.length, 'cartas,', n, 'ediciones,', sets.length, 'sets');
