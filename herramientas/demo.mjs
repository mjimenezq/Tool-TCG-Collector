// Arma demo.json, la colección de ejemplo que ve quien entra sin sesión: cartas al azar y costos inventados, con precios reales.
// Uso, desde la carpeta del proyecto: node herramientas/demo.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const lee = f => JSON.parse(readFileSync(f, 'utf8')), cartas = lee('cards.json'), { alb } = lee('cartas/sets.json'), H = lee('historial.json'), { dolar } = lee('meta.json');
const DESDE = '2026-06-28', dia = H.f.indexOf(DESDE); let semilla = 151; const azar = () => { semilla = semilla * 1664525 + 1013904223 >>> 0; return semilla / 2 ** 32; };
// qué parte de cada set tiene el ejemplo, y algunas cartas que van sí o sí con su estado
const PARTE = { base: .44, jungle: .38, fossil: .22, rocket: .3, ng: .24, gh: .1, cel: .26, cep: .05 }, FIJAS = { base_4: 'm', base_10: 'l', base_16: 'm', base_58: 'l', jungle_10: 'l', fossil_5: 'l', ng_9: 'm', ng_111: 'l', rocket_4: 'm' };
// cada set tiene su estado, con algunas cartas mejores y otras peores
const EDO = { base: 'm', jungle: 'l', fossil: 'l', rocket: 'n', gh: 'n', ng: 'l' }, OTRO = { n: 'll', l: 'nm', m: 'lh' };
const VALE = { n: 1, l: .65, m: .34, h: .25, d: .17 }, estado = s => { const x = azar(), e = EDO[s] || 'n'; return x < .76 ? e : OTRO[e][x < .9 ? 0 : 1]; };
const tengo = {}; for (const c of cartas) {
  const i = alb[c.s + '_' + c.n], fija = FIJAS[c.s + '_' + c.n], r = azar(), e0 = estado(c.s), x = azar(), y = azar(); if (!i || !c.usd || c.s == 'cel' && c.usd > 3 || !(fija || r < (PARTE[c.s] || 0))) continue;
  const nueva = /^c/.test(c.s), e = fija || (nueva ? 'n' : e0), antes = (H.p[c.tp]?.[dia] || c.usd * 100) / 100, p = Math.max(500, Math.round(antes * dolar * (nueva ? 1 : VALE[e]) * (.5 + x * .45) / 500) * 500);
  tengo[i] = { q: y < .07 ? 2 : 1, p, ...(e == 'n' ? {} : { e }) };
}
const demo = { d: DESDE, fan: ['neo1-9', 'base1-10', 'base1-4', 'base1-16', 'base3-5'], tengo, col: [{ id: 'ej1', nombre: 'Todos los Charizard', color: '#b9401c', r: { n: 'charizard' }, g: 'en/base/base1/4', cartas: [] }] };
writeFileSync('demo.json', JSON.stringify(demo).replace(/("[\w.-]+":\{"q")/g, '\n$1') + '\n');
const T = cartas.filter(c => tengo[alb[c.s + '_' + c.n]]), v = T.reduce((t, c) => { const x = tengo[alb[c.s + '_' + c.n]]; return t + c.usd * (/^c/.test(c.s) ? 1 : VALE[x.e || 'n']) * x.q * dolar; }, 0), p = Object.values(tengo).reduce((t, x) => t + x.p * x.q, 0);
console.log(Object.keys(tengo).length, 'cartas, vale', Math.round(v).toLocaleString('es-CL'), 'costó', p.toLocaleString('es-CL'), 'gana', Math.round((v / p - 1) * 100) + '%', JSON.stringify(T.reduce((m, c) => (m[c.s] = (m[c.s] || 0) + 1, m), {})));
