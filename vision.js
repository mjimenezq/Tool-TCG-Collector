// Cuentas del escaner. Las usan la pagina y herramientas/, por eso no toca nada del navegador.
export const LADO = 224, ANCHO = 126, ALTO = 176, MARGEN = .06;
const MEDIA = [.485, .456, .406], DESV = [.229, .224, .225];

// pixeles (n canales) a la entrada del modelo
export function tensor(px, n) {
  const P = LADO * LADO, d = new Float32Array(3 * P);
  for (let i = 0; i < P; i++) for (let c = 0; c < 3; c++) d[c * P + i] = (px[i * n + c] / 255 - MEDIA[c]) / DESV[c];
  return d;
}
// el primer vector de la salida resume la imagen
export function vector(o) { const v = o.slice(0, 384); let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s); return v.map(x => x / s); }

// Donde puede estar la carta. Con la camara (libre falso) va en el marco; en una foto guardada se busca primero al centro y despues por toda la foto, en dos tamanos.
const corridas = (T, t) => { const k = T - t < t * .12 ? 1 : Math.ceil((T - t) / (t * .42)) + 1; return Array.from({ length: k }, (_, i) => k == 1 ? (T - t) / 2 : (T - t) * i / (k - 1)); };
const zoom = (r, z) => ({ x: r.x + r.w * (1 - z) / 2, y: r.y + r.h * (1 - z) / 2, w: r.w * z, h: r.h * z });
export const etapas = (r, libre, W, H) => libre ? [[1, .9, .8, .7].map(z => zoom(r, z)), ...[.72, .48].map(z => { const w = r.w * z, h = r.h * z; return corridas(H, h).flatMap(y => corridas(W, w).map(x => ({ x, y, w, h }))); })] : [[1, .93, 1.08].map(z => zoom(r, z))];
// nota(r) dice cuanto se parece ese recorte a su mejor carta, de 0 a 1. Para apenas encuentra una clara; si no, corre y agranda el recorte de a poco. Devuelve los recortes, el mejor primero.
export async function encuadra(E, nota, avance) {
  const tot = E.reduce((t, x) => t + x.length, 18); let A = [], n = 0;
  const ve = async r => { A.push({ r, ...await nota(r) }); avance?.(++n / tot); }, orden = () => A.sort((a, b) => b.p - a.p);
  for (const x of E) { for (const r of x) { await ve(r); if (A.at(-1).p >= .82) break; } orden(); if (A[0].p >= .82) break; }
  for (const d of [.14, .07]) { if (A[0].p >= .9) break;
    for (const { r } of A.slice(0, d > .1 ? 2 : 1)) for (const [dx, dy, z] of [[d, 0, 1], [-d, 0, 1], [0, d, 1], [0, -d, 1], [0, 0, 1 + d], [0, 0, 1 - d]]) await ve(zoom({ ...r, x: r.x + r.w * dx, y: r.y + r.h * dy }, z));
    orden(); }
  return A;
}

export function cercanas(vs, idx, D, n) {
  const N = idx.length / D, L = [];
  for (let j = 0; j < N; j++) {
    let p = -9, r = 0; const b = j * D;
    vs.forEach((v, k) => { let s = 0; for (let e = 0; e < D; e++) s += v[e] * idx[b + e]; if (s > p) { p = s; r = k; } });
    if (L.length < n || p > L.at(-1).p) { let i = L.length; while (i && L[i - 1].p < p) i--; L.splice(i, 0, { j, p, r }); if (L.length > n) L.pop(); }
  }
  return L;
}

const gris = (px, n) => { const N = px.length / n, g = new Float32Array(N); for (let i = 0; i < N; i++) g[i] = .3 * px[i * n] + .59 * px[i * n + 1] + .11 * px[i * n + 2]; return g; };
// compara por cuadros: cada cuadro busca su mejor calce cerca, asi aguanta giros leves y reflejos
export function parecido(foto, mia, nf = 4, nm = 4) {
  const A = gris(foto, nf), B = gris(mia, nm), W2 = Math.round(ANCHO * (1 + 2 * MARGEN)), H2 = Math.round(ALTO * (1 + 2 * MARGEN)), mx = Math.round(ANCHO * MARGEN), my = Math.round(ALTO * MARGEN), T = 21, R = 7, notas = [];
  for (let y0 = 0; y0 + T <= ALTO; y0 += T) for (let x0 = 0; x0 + T <= ANCHO; x0 += T) {
    let sa = 0, saa = 0; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const a = A[(y0 + y) * ANCHO + x0 + x]; sa += a; saa += a * a; }
    const n = T * T, va = saa - sa * sa / n; if (va < n * 12) continue; let mejor = 0;
    const prueba = (dx, dy) => { const X = x0 + mx + dx, Y = y0 + my + dy; if (X < 0 || Y < 0 || X + T > W2 || Y + T > H2) return 0; let sb = 0, sbb = 0, sab = 0;
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const b = B[(Y + y) * W2 + X + x]; sb += b; sbb += b * b; sab += b * A[(y0 + y) * ANCHO + x0 + x]; }
      const vb = sbb - sb * sb / n; return vb < 1 ? 0 : (sab - sa * sb / n) / Math.sqrt(va * vb); };
    let bx = 0, by = 0; for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) { const c = prueba(dx, dy); if (c > mejor) { mejor = c; bx = dx; by = dy; } }
    for (let dy = by - 1; dy <= by + 1; dy++) for (let dx = bx - 1; dx <= bx + 1; dx++) mejor = Math.max(mejor, prueba(dx, dy));
    notas.push(mejor);
  }
  return notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : 0;
}
export const PESO = 1;
export const afinar = (L, fotos, mia) => L.map((x, i) => ({ ...x, d: fotos[i] ? parecido(fotos[i], mia) : 0 })).map(x => ({ ...x, p: x.p / 127 + PESO * x.d })).sort((a, b) => b.p - a.p);
