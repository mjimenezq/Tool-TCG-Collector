// Une cada carta de los sets antiguos, de 30 aniversario (cel) y de Classic Collection (cla) con su versión japonesa en TCGplayer (categoría 85, vía tcgcsv.com). Se corre a mano, una sola vez:
//   node herramientas/japonesas.mjs
// Deja en cards.json: tj = producto japonés, j = su precio en US$, jn = 1 si esa versión no salió en japonés (la no holo de una carta holo, o una que no está en el set japonés).
import { readFile, writeFile } from 'node:fs/promises';
const M = { base: [23721], jungle: [23722], fossil: [23723], rocket: [23724], gh: [23725, 23726, 24175], gc: [23725, 23726, 24175], ng: [23727], nd: [23728], nr: [23720], ns: [23729], ex: [23730, 24167], aq: [23731, 23732, 23733] };
const DOBLES = ['jungle', 'fossil', 'rocket', 'nd', 'nr'];
const baja = async u => { const r = await fetch('https://tcgcsv.com/tcgplayer/85/' + u, { headers: { 'User-Agent': 'LaTengo/1.0' } }); if (!r.ok) throw Error(u + ' ' + r.status); return (await r.json()).results; };
const nz = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ \(.*|\s-\s.*/g, '').replace(/[^a-z0-9♀♂]/g, '');
const all = JSON.parse(await readFile('cards.json', 'utf8')), G = {};
for (const g of new Set(Object.values(M).flat())) {
  const pr = {}; for (const p of await baja(g + '/prices')) if (p.marketPrice > 0 && !(pr[p.productId]?.v <= p.marketPrice)) pr[p.productId] = { v: p.marketPrice, h: /holo/i.test(p.subTypeName) };
  G[g] = (await baja(g + '/products')).filter(p => pr[p.productId] && (p.extendedData || []).some(x => /^(Number|Rarity)$/.test(x.name)))
    .map(p => ({ id: p.productId, k: nz(p.name), v: pr[p.productId].v, h: pr[p.productId].h || (p.extendedData || []).some(x => x.name === 'Rarity' && /holo/i.test(x.value)) }));
}
for (const s in M) {
  const P = M[s].flatMap(g => G[g]), C = all.filter(c => c.s === s), por = {};
  for (const c of C) { delete c.tj; delete c.j; delete c.jn; (por[nz(c.name) + !!c.holo] ??= []).push(c); }
  for (const c of C) if (!c.holo && DOBLES.includes(s) && por[nz(c.name) + true]) c.jn = 1;
  // Varias con el mismo nombre (Typhlosion, energías): se emparejan de la más cara a la más barata
  for (const L of Object.values(por)) {
    const m = P.filter(p => p.k === nz(L[0].name)), h = m.filter(p => p.h === !!L[0].holo), X = (h.length ? h : m).sort((a, b) => b.v - a.v);
    if (X.length) L.filter(c => !c.jn).sort((a, b) => (b.usd || 0) - (a.usd || 0)).forEach((c, i) => { const p = X[Math.min(i, X.length - 1)]; c.tj = p.id; c.j = p.v; });
  }
  console.log(s, C.length, 'con precio japonés', C.filter(c => c.j).length, 'no existen', C.filter(c => c.jn).length);
}
// 30 aniversario y Classic Collection salen del mismo set japonés (24721). Las repetidas (30 Pikachu) se emparejan por orden de número, y las de arte especial aparte
{
  const pr = {}; for (const p of await baja('24721/prices')) if (p.marketPrice > 0) pr[p.productId] = p.marketPrice;
  const nx = s => nz(s.replace(/δ/g, '').replace(/\((arriba|top)\)/i, 'arriba').replace(/\((abajo|bottom)\)/i, 'abajo').replace(/\(.*/, '').replace(/ y | & /g, ' ').replace(/legend|(?<=gengar) prime/gi, ''));
  const P = (await baja('24721/products')).map(p => ({ id: p.productId, k: nx(p.name), n: parseInt((p.extendedData || []).find(x => x.name === 'Number')?.value), v: pr[p.productId] })).filter(p => p.v && p.n).sort((a, b) => a.n - b.n);
  const une = (C, X) => { const g = {}; for (const c of C) { delete c.tj; delete c.j; delete c.jn; (g[nx(c.name)] ??= []).push(c); } for (const k in g) { const m = X.filter(p => p.k === k); if (m.length === g[k].length) g[k].forEach((c, i) => { c.tj = m[i].id; c.j = m[i].v; }); else if (!m.length) g[k].forEach(c => { c.jn = 1; }); } };
  const cel = all.filter(c => c.s === 'cel').sort((a, b) => a.n - b.n), cla = all.filter(c => c.s === 'cla');
  une(cel.filter(c => +c.lab <= 128), P.filter(p => p.n <= 103)); une(cel.filter(c => +c.lab > 128), P.filter(p => p.n > 103 && p.n < 136)); une(cla, P.filter(p => p.n >= 136));
  for (const C of [cel, cla]) console.log(C[0].s, C.length, 'con precio japonés', C.filter(c => c.j).length, 'sin:', C.filter(c => !c.j).map(c => c.name).join(', '));
}
await writeFile('cards.json', '[\n' + all.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');
