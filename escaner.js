// Escaner: reconoce una carta por su foto, dentro del mismo telefono. No sube la foto a ningun lado.
// Modelo DINOv2 small (Apache 2.0) contra cartas/indice.bin, armado con las fotos de TCGdex por herramientas/.
import { LADO, tensor, vector, cercanas, etapas, encuadra, afinar } from './vision.js';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/', MODELO = 'https://huggingface.co/Xenova/dinov2-small/resolve/main/onnx/model_quantized.onnx';
const $ = i => document.getElementById(i);
let X, D, listo, camara, elegida, cand = [];

async function baja(url, avance) {
  let caja; try { caja = await caches.open('escaner-1'); const g = await caja.match(url); if (g) return g.arrayBuffer(); } catch (e) {}
  const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
  const total = +r.headers.get('content-length') || 0, partes = []; let van = 0; const l = r.body.getReader();
  for (;;) { const { done, value } = await l.read(); if (done) break; partes.push(value); van += value.length; avance?.(total ? van / total : 0); }
  const b = new Blob(partes); try { await caja.put(url, new Response(b)); } catch (e) {} return b.arrayBuffer();
}
const catalogo = async () => { const c = await X.catalogo(); return D ??= { L: c.L, v: c.L.filter(x => x.vec) }; };
const prepara = () => listo ??= (async () => {
  const [cat, ort, idx, mod] = await Promise.all([catalogo(), import(ORT + 'ort.wasm.min.mjs'), fetch('cartas/indice.bin').then(r => { if (!r.ok) throw new Error('indice'); return r.arrayBuffer(); }), baja(MODELO, p => estado(`Preparando el escáner: ${Math.round(p * 100)}%. Solo pasa la primera vez.`))]);
  ort.env.wasm.wasmPaths = ORT; ort.env.wasm.numThreads = 1;
  cat.idx = new Int8Array(idx); if (cat.idx.length != cat.v.length * 384) throw new Error('indice y cartas no calzan'); cat.ses = await ort.InferenceSession.create(mod, { executionProviders: ['wasm'] }); cat.ort = ort; return cat;
})().catch(e => { listo = null; throw e; });

const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const pixeles = (src, x, y, w, h, W, H) => { const c = lienzo(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
  // reducir de a mitades evita que se pierda detalle
  let f = src, fx = x, fy = y, fw = w, fh = h; while (fw > W * 2.2) { const m = lienzo(Math.round(fw / 2), Math.round(fh / 2)); m.getContext('2d').drawImage(f, fx, fy, fw, fh, 0, 0, m.width, m.height); f = m; fx = fy = 0; fw = m.width; fh = m.height; }
  g.fillStyle = '#777'; g.fillRect(0, 0, W, H); g.drawImage(f, fx, fy, fw, fh, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
const imagen = url => new Promise((ok, mal) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = mal; i.src = url; setTimeout(mal, 8000); });

// c: lienzo con la foto; r: donde esta la carta. libre: la foto no venia encuadrada
async function reconoce(c, r, libre) {
  const d = await prepara(), A = await encuadra(etapas(r, libre, c.width, c.height), async k => {
    const o = await d.ses.run({ [d.ses.inputNames[0]]: new d.ort.Tensor('float32', tensor(pixeles(c, k.x, k.y, k.w, k.h, LADO, LADO), 4), [1, 3, LADO, LADO]) }), v = vector(o[d.ses.outputNames[0]].data);
    return { v, p: cercanas([v], d.idx, 384, 1)[0].p / 127 }; }, p => estado(`Buscando la carta en la foto: ${Math.round(p * 100)}%`));
  const R = A.slice(0, 2).map(x => x.r), L = cercanas(A.slice(0, 2).map(x => x.v), d.idx, 384, 24);
  const fotos = await Promise.all(L.map(x => imagen(X.urlF(d.v[x.j].foto)).then(i => pixeles(i, 0, 0, i.naturalWidth, i.naturalHeight, 126, 176), () => null)));
  const k = R[0], m = .06, mia = pixeles(c, k.x - k.w * m, k.y - k.h * m, k.w * (1 + 2 * m), k.h * (1 + 2 * m), Math.round(126 * (1 + 2 * m)), Math.round(176 * (1 + 2 * m)));
  return { k, L: afinar(L, fotos, mia).map(x => d.v[x.j]) };
}

const estado = t => { const e = $('esce'); if (e) e.textContent = t; };
function pinta() {
  $('escr').innerHTML = cand.length ? `<h4>${cand.busca ? 'Elige tu carta' : '¿Es esta?'}</h4><div class="cands" role="radiogroup" aria-label="Cartas parecidas">${cand.map((x, j) => { return `<label><input type="radio" name="cand" value="${j}" ${j == elegida ? 'checked' : ''}><img alt="" loading="lazy" src="${X.esc(X.urlF(x.foto, x.tp))}"><span><b>${X.esc(x.name)}</b>${X.esc(x.set)}, n.º ${X.esc(x.lab)}${x.usd ? `, US$${x.usd.toLocaleString('es-CL')}` : ''}<em class="${x.own ? 'sube' : 'fal'}">${X.dice(x)}</em></span></label>`; }).join('')}</div>
   <div class="dest"><label for="escd">Guardar en</label><select id="escd"><option value="">Mis cartas, en su set</option>${X.colecciones().map(k => `<option value="${X.esc(k.id)}" ${k.id == X.destino ? 'selected' : ''}>${X.esc(k.nombre)}</option>`).join('') }</select>
   <label for="escq">Estado</label><select id="escq">${Object.entries(X.estados).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('')}</select>
   <label for="escp">Me costó, en pesos (opcional)</label><input id="escp" inputmode="numeric" autocomplete="off" placeholder="$"></div><button class="grande" id="esca">Agregar carta</button>` : '';
}
const mini = (c, r) => { const k = lienzo(252, 352); k.getContext('2d').drawImage(c, r.x, r.y, r.w, r.h, 0, 0, 252, 352); $('escf').src = k.toDataURL('image/jpeg', .8); };
async function procesa(c, r, libre) {
  $('esct').disabled = true; cand = []; pinta(); estado('Reconociendo…'); mini(c, r); $('escf').hidden = false;
  try { const o = await reconoce(c, r, libre); mini(c, o.k); cand = o.L.slice(0, 6); elegida = 0; estado('Revisa que el set y el número calcen con tu carta.'); }
  catch (e) { console.error(e); estado('No pude reconocerla. Revisa tu conexión, o búscala por nombre más abajo.'); }
  $('esct').disabled = false; pinta(); if (cand.length) $('escr').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
async function enciende() {
  try { camara = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (!$('esc').open) return apaga(); $('escv').srcObject = camara; await $('escv').play(); $('escm').hidden = false; $('esct').hidden = false; $('escn').hidden = true; }
  catch (e) { $('escm').hidden = true; $('esct').hidden = true; $('escn').hidden = false; }
}
const apaga = () => { camara?.getTracks().forEach(t => t.stop()); camara = null; };
function saca() {
  if (!$('escv').videoWidth) return estado('La cámara está partiendo. Prueba de nuevo en un segundo.');
  const v = $('escv'), s = v.getBoundingClientRect(), m = $('escm').getBoundingClientRect(), k = Math.max(s.width / v.videoWidth, s.height / v.videoHeight), c = lienzo(v.videoWidth, v.videoHeight); c.getContext('2d').drawImage(v, 0, 0);
  procesa(c, { x: (m.left - s.left - (s.width - v.videoWidth * k) / 2) / k, y: (m.top - s.top - (s.height - v.videoHeight * k) / 2) / k, w: m.width / k, h: m.height / k });
}
async function archivo(f) {
  if (!f) return; let i; try { i = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { return estado('No pude abrir esa foto. Prueba con otra.'); }
  const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = lienzo(Math.round(i.width * k), Math.round(i.height * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  let w = c.width, h = w * 88 / 63; if (h > c.height) { h = c.height; w = h * 63 / 88; } procesa(c, { x: (c.width - w) / 2, y: (c.height - h) / 2, w, h }, true);
}
let espera;
async function busca(q) {
  if (X.plano(q).length < 2) return; await catalogo();
  cand = X.buscar(q).slice(0, 30); cand.busca = true; elegida = 0; pinta(); estado(cand.length ? '' : 'No encontré cartas con ese nombre. Prueba con el nombre en inglés.');
}
function arma() {
  const s = document.createElement('style'); s.textContent = `
#esc{width:min(520px,100vw);max-width:100vw;max-height:100dvh;padding:0}#esc .in{padding:16px 16px 26px}#esc header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}#esc h3{font-size:25px}#esc h4{font-size:20px;margin:18px 0 8px}
#esc header button{border:1.5px solid var(--line);background:none;border-radius:10px;min-height:44px;padding:0 16px;font-weight:600}
.cam{position:relative;aspect-ratio:4/5;max-height:62dvh;width:100%;background:#0c0b0f;border-radius:14px;overflow:hidden;display:grid;place-items:center;color:#fff}.cam video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#escm{position:relative;height:88%;aspect-ratio:63/88;border:3px solid #ffd83a;border-radius:12px;box-shadow:0 0 0 999px #0008}#escn{position:relative;padding:20px;text-align:center;max-width:32ch}
#escf{position:absolute;left:10px;bottom:10px;width:66px;border-radius:5px;border:2px solid #fff;z-index:1}
.grande{width:100%;min-height:56px;border:0;border-radius:12px;background:var(--sun);color:#1b1a20;font-weight:700;font-size:18px;margin-top:12px}.grande:disabled{opacity:.55}
.otra{display:flex;align-items:center;justify-content:center;min-height:48px;border:1.5px solid var(--line);border-radius:12px;font-weight:600;margin-top:10px;cursor:pointer}.otra input{position:absolute;opacity:0;width:1px;height:1px}.otra:has(:focus-visible){outline:3px solid #2b56c4;outline-offset:2px}
#esce{min-height:1.5em;margin-top:10px;color:var(--soft)}.cands{display:grid;gap:8px;max-height:52dvh;overflow:auto}.cands label{display:flex;gap:12px;align-items:center;border:2px solid var(--line);border-radius:12px;padding:8px;cursor:pointer}.cands label:has(:checked){border-color:var(--ink)}.cands input{width:20px;height:20px;flex:none;margin:0;accent-color:var(--ink)}
.cands img{width:62px;aspect-ratio:63/88;border-radius:4px;background:#8883;flex:none}.cands span{font-size:15px;line-height:1.3}.cands b{display:block;font-size:18px}.cands em{display:block;font-style:normal;font-weight:600}.cands .fal{color:var(--red)}
.dest label,.bus label{display:block;font-weight:600;margin:14px 0 6px}.dest select,.dest input,.bus input{width:100%;height:50px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg);color:inherit;padding:0 12px;font:inherit;font-size:17px}`;
  document.head.append(s); const d = document.createElement('dialog'); d.id = 'esc'; d.setAttribute('aria-labelledby', 'esch');
  d.innerHTML = `<div class="in"><header><h3 id="esch">Sacar foto a una carta</h3><button id="escx" autofocus>Cerrar</button></header>
<div class="cam"><video id="escv" playsinline muted></video><div id="escm" hidden></div><p id="escn" hidden>No puedo usar la cámara aquí. Da permiso en el navegador, o usa el botón de abajo.</p><img id="escf" alt="Tu foto" hidden></div>
<button class="grande" id="esct" hidden>Sacar foto</button><label class="otra"><input type="file" id="escg" accept="image/*">Elegir una foto guardada</label><p id="esce" role="status"></p><div id="escr"></div>
<div class="bus"><label for="escb">O búscala por nombre o número</label><input id="escb" type="search" autocomplete="off" placeholder="En inglés, por ejemplo Charizard 4/102"></div></div>`;
  document.body.append(d);
  $('escx').onclick = () => d.close(); d.addEventListener('close', () => { apaga(); $('escv').srcObject = null; }); $('esct').onclick = saca;
  $('escg').onchange = e => { archivo(e.target.files[0]); e.target.value = ''; };
  $('escb').oninput = e => { clearTimeout(espera); espera = setTimeout(() => busca(e.target.value).catch(() => estado('No pude cargar la lista de cartas. Revisa tu conexión.')), 250); };
  d.addEventListener('change', e => { if (e.target.name == 'cand') elegida = +e.target.value; if (e.target.id == 'escd') X.destino = e.target.value; if (e.target.id == 'escp') { const n = +e.target.value.replace(/\D/g, ''); e.target.value = n ? '$' + n.toLocaleString('es-CL') : ''; } });
  d.addEventListener('click', async e => {
    if (e.target.id == 'escs') { d.close(); X.abrirSet(e.target.dataset.i); return; }
    if (e.target.id != 'esca') return; const x = cand[elegida], a = e.target; a.disabled = true; a.textContent = 'Buscando el precio…';
    const p = +$('escp').value.replace(/\D/g, ''), dest = $('escd').value, es = $('escq').value; let u = null; try { u = await X.precioT(x.i); } catch (e) {}
    const ok = await X.agrega(dest, x, u, p, es); if (!ok) { a.disabled = false; a.textContent = 'Agregar carta'; return estado('No se guardó. Escribe tu nombre para empezar, o revisa que el navegador deje guardar.'); }
    cand = []; $('escf').hidden = true; $('escb').value = ''; const s = X.set(x.i); estado(`${x.name} quedó guardada${u ? `. ${es == 'n' ? 'Vale' : X.estados[es][0] + ', vale cerca de'} ${X.us(u * X.vale(x.i, es))}` : ', sin precio por ahora'}.`);
    $('escr').innerHTML = `<button class="grande" id="escs" data-i="${X.esc(x.i)}">Abrir ${X.esc(s.n)}, ${s.o} de ${s.k}</button><p style="margin-top:10px;color:var(--soft)">O sigue con otra foto.</p>`;
    $('esc').scrollTo({ top: 0, behavior: 'smooth' });
  });
}
export function abrir(x) {
  X = x; if (!$('esc')) arma(); cand = []; pinta(); $('escf').hidden = true; estado('Pon la carta dentro del marco, con buena luz y sin reflejos.'); $('esc').showModal(); enciende();
  prepara().then(() => { if (/^Preparando/.test($('esce').textContent)) estado('Listo. Pon la carta dentro del marco y saca la foto.'); }, () => estado('No pude bajar el reconocimiento. Revisa tu conexión, o busca la carta por nombre.'));
}
