// Actualiza los precios de cards.json: a cuánto se vende en Chile (TCGmatch) y el precio internacional (TCGplayer, que llega por tcgcsv.com).
// La primera pasada del día revisa todas las cartas en TCGmatch. Las siguientes, solo la mitad: las que están en oferta y las de más valor.
// Uso: node actualizar.mjs   (Node 18 o superior)
import { readFile, writeFile } from 'node:fs/promises';

const API = process.env.API_TCGMATCH || 'https://api.tcgmatch.cl';
const DOLAR = process.env.API_DOLAR || 'https://mindicador.cl/api/dolar';
const CSV = process.env.API_TCGCSV || 'https://tcgcsv.com';
const EN_PARALELO = 4, PAUSA = Number(process.env.PAUSA ?? 200), DIA = 864e5;
const ESTADO = { 'near-mint': 'n', 'light-played': 'l', 'moderate-played': 'm', 'heavy-played': 'h', damaged: 'd' };
const VALE = { n: 1, l: .65, m: .34, h: .34, d: .17 }; // HP cuenta como MP; para saber cuáles están en oferta; la página lo calcula fino
const GRUPOS = [604, 635, 630, 1373, 1418, 1441, 1440, 1396, 1434, 1389, 1444, 1375, 1397, 24722, 24837, 24584, 24451, 1663]; // los sets del álbum en TCGplayer
const JAPON = [23721, 23722, 23723, 23724, 23725, 23726, 24175, 23727, 23728, 23720, 23729, 23730, 24167, 23731, 23732, 23733, 24721]; // los mismos sets antiguos y 30 aniversario, en japonés
const SIN_1ED = /^(base|cel|cla|cep|fp|ex|aq|promo)$/; // sets donde la 1ª edición no existe o no se sigue
const espera = ms => new Promise(r => setTimeout(r, ms));
const enChile = o => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', hourCycle: 'h23', ...o }).format(new Date());
const hoy = process.env.HOY || enChile({}), dias = (a, b) => (Date.parse(a) - Date.parse(b)) / DIA;

async function pedir(url, tipo = 'json') {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { accept: 'application/json', ...(url.startsWith(CSV) ? { 'user-agent': 'CardCatalog/1.0' } : {}) }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r[tipo]();
    } catch (e) {
      if (i >= 2) throw e;
      await espera((PAUSA && 1500) * (i + 1));
    }
  }
}

const lee = async f => JSON.parse(await readFile(f, 'utf8'));
const cartas = await lee('cards.json'), meta = await lee('meta.json');
try {
  const v = (await pedir(DOLAR)).serie?.[0]?.valor;
  if (v > 300 && v < 3000) meta.dolar = v;
} catch { console.log('No se pudo leer el dolar; se mantiene', meta.dolar); }

// Precio internacional e historial. tcgcsv publica una vez al día, así que se baja solo si hay algo nuevo.
async function internacional() {
  const al = (await pedir(CSV + '/last-updated.txt', 'text')).slice(0, 10);
  if (!/^20\d\d-\d\d-\d\d$/.test(al) || al <= (meta.tcg || '')) return;
  const P = {};
  for (const g of GRUPOS) {
    for (const x of (await pedir(`${CSV}/tcgplayer/3/${g}/prices`)).results) if (x.marketPrice > 0) (P[x.productId] ??= {})[x.subTypeName] = x;
    await espera(PAUSA);
  }
  // Las japonesas (tj) van en otra categoría. Si falla, quedan los precios anteriores
  const J = {};
  for (const g of JAPON) {
    try { for (const x of (await pedir(`${CSV}/tcgplayer/85/${g}/prices`)).results) if (x.marketPrice > 0) J[x.productId] = Math.min(x.marketPrice, J[x.productId] || 1e9); } catch (e) { console.log('Sin precios japoneses de', g, e.message); }
    await espera(PAUSA);
  }
  for (const c of cartas) if (J[c.tj]) c.j = J[c.tj];
  const H = await lee('historial.json'), H1 = await lee('historial-1ed.json');
  if (H.f.at(-1) === al) { H.f.pop(); for (const T of [H.p, H1.p]) for (const s of Object.values(T)) s.length = H.f.length; }
  const n = H.f.length, d0 = H.f.findIndex(f => dias(al, f) <= 45);
  // Si un precio se cae a la mitad o se triplica y no calza con lo que está a la venta, es un error de TCGplayer: queda el normal de las últimas semanas
  const sano = (x, s) => {
    const v = x.marketPrice, u = s.slice(d0 < 0 ? n : d0, n).filter(Boolean).sort((a, b) => a - b), m = (u[u.length >> 1] || 0) / 100;
    return m && (v < m / 2 && x.lowPrice > v * 2 || v > m * 3 && x.lowPrice < v / 3) ? m : v;
  };
  const mayor = (p, re) => Object.keys(p).filter(k => re.test(k)).map(k => p[k]).sort((a, b) => b.marketPrice - a.marketPrice)[0];
  const anota = (T, tp, x) => {
    if (!x) return 0;
    const s = T[tp] ??= Array(n).fill(0), v = Math.round(sano(x, s) * 100);
    s[n] = v; return v / 100;
  };
  for (const c of cartas) {
    // Base Set 1ª edición en inglés es otro producto (t1). Un valor suelto muy sobre lo que se pide no cuenta
    const b1 = c.t1 && P[c.t1] && mayor(P[c.t1], /^1st/); if (b1) c.ue = Math.round(Math.min(b1.marketPrice, (b1.lowPrice || 1e9) * 2) * 100) / 100;
    const p = P[c.tp]; if (!p) continue;
    c.usd = anota(H.p, c.tp, mayor(p, c.s === 'ex' || c.s === 'aq' ? /^(Normal|Holofoil)$/ : /^(Unlimited|Normal|Holofoil)/) || mayor(p, /./)) || c.usd;
    const u1 = !SIN_1ED.test(c.s) && anota(H1.p, c.tp, mayor(p, /^1st/)); if (u1) c.u1 = u1;
  }
  H.f.push(al);
  // El último mes queda día a día, el último año por semana y lo anterior por mes
  let ult = -1e9;
  const queda = H.f.map(f => { const t = Date.parse(f) / DIA, d = dias(al, f), si = d <= 31 || t - ult >= (d > 400 ? 28 : 7); if (si) ult = t; return si; });
  const junta = T => Object.entries(T).map(([k, s]) => { if (s.length === n) s.push(s[n - 1] || 0); return `"${k}":[${s.filter((_, i) => queda[i])}]`; }).join(',\n');
  await writeFile('historial.json', `{"f":${JSON.stringify(H.f.filter((_, i) => queda[i]))},\n"p":{\n${junta(H.p)}\n}}\n`);
  await writeFile('historial-1ed.json', `{"p":{\n${junta(H1.p)}\n}}\n`);
  meta.tcg = al;
  console.log(`Precio internacional al ${al}, historial con ${queda.filter(Boolean).length} fechas.`);
}
try { await internacional(); } catch (e) { console.log('No se pudo leer el precio internacional; se mantiene el del', meta.tcg || 'ultimo dia:', e.message); }

// A cuánto se vende en Chile. La página de TCGmatch pide no recorrerla: en el día no se pasa de dos consultas por carta.
const completa = meta.todas !== hoy, conId = cartas.filter(c => c.id), valor = c => Math.max(c.usd || 0, c.u1 || 0);
const oferta = c => (c.best || []).some(([p, e]) => p < c.usd * meta.dolar * VALE[e] * .85) ? 1 : 0;
const cola = completa ? [...conId] : [...conId].sort((a, b) => oferta(b) - oferta(a) || valor(b) - valor(a)).slice(0, conId.length >> 1);
const total = cola.length; let hechas = 0, fallas = 0, antes = 0, ahora = 0;
async function trabajador() {
  while (cola.length) {
    const c = cola.shift();
    try {
      const lista = await pedir(`${API}/products/catalog/${c.id}`);
      const crudas = Array.isArray(lista) ? lista : lista.data || lista.products || lista.docs || [];
      const piso = (c.usd || 0) > 2 ? c.usd * meta.dolar * 0.05 : 0; // descarta precios de relleno
      const venta = crudas.filter(x => x.quantity > 0 && x.price > piso).sort((a, b) => a.price - b.price);
      // la mas barata de cada estado; las 1ª edicion aparte, porque su precio es otro
      const vistos = new Set(), previas = c.best || [], cual = x => (ESTADO[x.status] || 'm') + /^1st/.test(x.printing || '');
      antes += previas.length > 0; ahora += venta.length > 0;
      c.min = venta[0]?.price ?? null;
      c.best = venta.filter(x => !vistos.has(cual(x)) && vistos.add(cual(x))).map(x => {
        const e = ESTADO[x.status] || 'm', e1 = /^1st/.test(x.printing || '') ? 1 : 0, v = previas.find(y => y[1] === e && (y[3] || 0) === e1);
        // d: el día en que apareció o bajó de precio. Se guarda unos días, para mostrar las nuevas.
        const d = !v || x.price < v[0] ? hoy : v[0] === x.price && v[4] && dias(hoy, v[4]) < 3 ? v[4] : 0;
        return [x.price, e, (x.language || 'x')[0], ...(e1 || d ? [e1] : []), ...(d ? [d] : [])];
      });
      c.stock = venta.length;
    } catch (e) { fallas++; if (fallas <= 5) console.log('Fallo', c.name, c.lab, e.message); }
    if (fallas > 20 && fallas > hechas * 0.5) return void (cola.length = 0); // TCGmatch está caído: no insistir
    if (++hechas % 200 === 0) console.log(`${hechas} de ${total}`);
    await espera(PAUSA);
  }
}
await Promise.all(Array.from({ length: EN_PARALELO }, trabajador));

if (hechas < total || fallas > total * 0.2 || ahora < antes * 0.5) {
  console.error(`TCGmatch no respondio bien: ${fallas} fallas de ${total}, ${ahora} cartas a la venta y antes ${antes}. No se guardo nada; quedan los precios anteriores.`);
  process.exit(1);
}
meta.fecha = hoy;
meta.hora = enChile({ hour: '2-digit', minute: '2-digit', year: undefined, month: undefined, day: undefined });
if (completa) meta.todas = hoy;
await writeFile('cards.json', '[\n' + cartas.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');
await writeFile('meta.json', JSON.stringify(meta) + '\n');
console.log(`Listo: ${total - fallas} de ${conId.length} cartas revisadas en Chile, ${meta.fecha} a las ${meta.hora}, dolar a ${meta.dolar}.`);
