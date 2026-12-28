// Actualiza los precios del album: TCGplayer (internacional) y TCGmatch (Chile).
// Uso: node actualizar.mjs   (Node 18 o superior)
import { readFile, writeFile } from 'node:fs/promises';

const API = process.env.API_TCGMATCH || 'https://api.tcgmatch.cl';
const DOLAR = process.env.API_DOLAR || 'https://mindicador.cl/api/dolar';
const EN_PARALELO = 4, PAUSA = Number(process.env.PAUSA ?? 200);
const ESTADO = { 'near-mint': 'n', 'light-played': 'l', 'moderate-played': 'm', 'heavy-played': 'h', damaged: 'd' };
const espera = ms => new Promise(r => setTimeout(r, ms));

async function pedir(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      if (i >= 2) throw e;
      await espera(1500 * (i + 1));
    }
  }
}

// Precio de TCGplayer de la version que corresponde a la carta
function internacional(c, t) {
  const p = t.printings || [], de = f => p.filter(x => f.test(x.subTypeName)).map(x => x.prices?.market || 0);
  if (c.ed1 && c.s !== 'base') return Math.max(0, ...de(/^1st/));
  if (c.s === 'ex' || c.s === 'aq') return Math.max(0, ...de(/^(Normal|Holofoil)$/));
  return t.prices?.market || 0;
}

const cartas = JSON.parse(await readFile('cards.json', 'utf8'));
const meta = JSON.parse(await readFile('meta.json', 'utf8'));
try {
  const v = (await pedir(DOLAR)).serie?.[0]?.valor;
  if (v > 300 && v < 3000) meta.dolar = v;
} catch { console.log('No se pudo leer el dolar; se mantiene', meta.dolar); }

const cola = cartas.filter(c => c.id), total = cola.length;
let hechas = 0, fallas = 0;
async function trabajador() {
  while (cola.length) {
    const c = cola.shift();
    try {
      const ficha = await pedir(`${API}/catalog/${c.id}`), lista = await pedir(`${API}/products/catalog/${c.id}`);
      const datos = ficha.data || ficha, usd = internacional(c, datos.markets?.tcgplayer || {});
      const foto = /tcgplayer\.com\/product\/(\d+)/.exec(`${datos.images?.[0]} ${datos.markets?.tcgplayer?.url}`);
      if (foto) c.tp = +foto[1]; // numero del producto en TCGplayer, para enlazar su foto
      if (usd) c.usd = Math.round(usd * 100) / 100;
      const crudas = Array.isArray(lista) ? lista : lista.data || lista.products || lista.docs || [];
      const piso = (c.usd || 0) > 2 ? c.usd * meta.dolar * 0.05 : 0; // descarta precios de relleno
      const venta = crudas.filter(x => x.quantity > 0 && x.price > piso).sort((a, b) => a.price - b.price);
      const corta = x => [x.price, ESTADO[x.status] || 'm', (x.language || 'x')[0], ...(/^1st/.test(x.printing || '') ? [1] : [])];
      // la mas barata de cada estado; las 1ª edicion aparte, porque su precio es otro
      const vistos = new Set(), cual = x => (ESTADO[x.status] || 'm') + /^1st/.test(x.printing || '');
      c.min = venta[0]?.price ?? null;
      c.best = venta.filter(x => !vistos.has(cual(x)) && vistos.add(cual(x))).map(corta);
      c.stock = venta.length;
    } catch (e) { fallas++; if (fallas <= 5) console.log('Fallo', c.name, c.lab, e.message); }
    if (++hechas % 200 === 0) console.log(`${hechas} de ${total}`);
    await espera(PAUSA);
  }
}
await Promise.all(Array.from({ length: EN_PARALELO }, trabajador));

if (fallas > total * 0.2) {
  console.error(`Fallaron ${fallas} de ${total}. No se guardo nada; quedan los precios anteriores.`);
  process.exit(1);
}
meta.fecha = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date());
await writeFile('cards.json', '[\n' + cartas.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');
await writeFile('meta.json', JSON.stringify(meta) + '\n');
console.log(`Listo: ${total - fallas} cartas actualizadas al ${meta.fecha}, dolar a ${meta.dolar}.`);
