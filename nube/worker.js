// Guarda la colección de cada cuenta, ya cifrada por la página: aquí no se puede leer.
// GET / devuelve {v, d}. PUT / con {v, d} guarda encima de la versión v; si otro equipo guardó antes, responde 409 y la página junta los cambios.
const DESDE = /^(https:\/\/mjimenezq\.github\.io|https:\/\/([\w-]+\.)?latengo\.pages\.dev|http:\/\/localhost:8000)$/, MAX = 1.5e6;
const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
export default {
  async fetch(q, env) {
    const o = q.headers.get('origin') || '', H = { 'cache-control': 'no-store', vary: 'origin', ...(DESDE.test(o) ? { 'access-control-allow-origin': o, 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,PUT', 'access-control-max-age': '86400' } : {}) };
    const di = (x, s = 200) => new Response(x ? JSON.stringify(x) : null, { status: s, headers: { ...H, 'content-type': 'application/json' } });
    if (q.method == 'OPTIONS') return di(null, 204);
    // Solo entran las cuentas que ya están en la tabla; se guarda la huella de la llave, no la llave
    const k = /^Bearer ([0-9a-f]{64})$/.exec(q.headers.get('authorization') || '')?.[1], h = k && await huella(k);
    if (!h || !await env.DB.prepare('select 1 from cuenta where h=?').bind(h).first()) return di({ e: 'llave' }, 401);
    const u = await env.DB.prepare('select v,d from doc where h=? order by v desc limit 1').bind(h).first();
    if (q.method == 'GET') return di(u || { v: 0, d: null });
    if (q.method != 'PUT') return di({ e: 'metodo' }, 405);
    const t = await q.text(); if (t.length > MAX) return di({ e: 'grande' }, 413);
    let b; try { b = JSON.parse(t) } catch { return di({ e: 'texto' }, 400) }
    if (!Number.isInteger(b?.v) || b.v < 0 || typeof b.d != 'string' || !/^[\w-]{20,}$/.test(b.d)) return di({ e: 'texto' }, 400);
    if (b.v != (u?.v || 0)) return di({ e: 'version' }, 409);
    const r = await env.DB.prepare('insert or ignore into doc(h,v,d,f) values(?,?,?,?)').bind(h, b.v + 1, b.d, new Date().toISOString()).run();
    if (!r.meta.changes) return di({ e: 'version' }, 409);
    // Respaldo: quedan las últimas 30 versiones y la última de cada día por 90 días
    await env.DB.prepare("delete from doc where h=?1 and v<=?2-30 and (f<?3 or v not in (select max(v) from doc where h=?1 group by substr(f,1,10)))").bind(h, b.v + 1, new Date(Date.now() - 90 * 864e5).toISOString()).run();
    return di({ v: b.v + 1 });
  }
};
