// Magic Premodern: buscar una carta, elegir su edición (las reimpresiones también sirven) y sumarla. Lo mío va en `pagado.mg`, que ya se guarda cifrado en la nube.
// Cada carta de magic/cartas.json: [nombre, prohibida, ediciones]; cada edición: [set, número, US$ normal, US$ foil, foto, 1 marco antiguo + 2 hay normal + 4 hay foil]
let D, X, G, q = '', set = '', lim = 40, C = null, elegida = null, edito = null, filtro = 'a', orden = 'p', limE = 40;
const $ = i => document.getElementById(i), EST = { n: 1, l: .82, m: .65, h: .45, d: .3 };
const foto = (v, big) => typeof v[4] == 'number' ? `https://tcgplayer-cdn.tcgplayer.com/product/${v[4]}_${big ? 'in_600x600' : '200w'}.jpg` : `https://cards.scryfall.io/${big ? 'normal' : 'small'}/front/${v[4][0]}/${v[4][1]}/${v[4]}.jpg`;
const im = (v, big) => `<span class="mgi"><img class="ph2" loading="lazy" alt="" src="${X.esc(foto(v, big))}"></span>`;
const S = v => D.sets[v[0]], anio = v => S(v)[2].slice(0, 4), base = (v, f) => f == 'f' ? v[3] : v[2];
const menor = c => c[2].reduce((m, v) => Math.min(m, v[2] || 1e9, v[3] || 1e9), 1e9), pl = (n, a, b) => n.toLocaleString('es-CL') + ' ' + (n == 1 ? a : b);
const pr = u => u ? `${X.peso(u)}<small>${X.us(u)}</small>` : 'Sin precio';
const mias = () => X.pag().mg || {};
const ficha = m => { const c = D.por.get(m.c), v = c?.[2].find(v => S(v)[0] == m.s && v[1] == m.n); return v ? { c, v, u: base(v, m.f) * (EST[m.e] || 1) } : null };

async function carga() {
  if (D) return; const r = await fetch('magic/cartas.json', { cache: 'no-cache' }); if (!r.ok) throw Error(r.status); const d = await r.json();
  d.por = new Map(d.c.map(c => [c[0], c])); d.pl = d.c.map(c => X.plano(c[0]).replace(/[',.]/g, '')); D = d;
}
function busca() {
  const t = X.plano(q).replace(/[',.]/g, ''), si = set === '' ? -1 : +set; if (t.length < 2 && si < 0) return null;
  const p = t.split(/\s+/); let L = []; D.c.forEach((c, i) => { if (p.every(w => D.pl[i].includes(w)) && (si < 0 || c[2].some(v => v[0] == si))) L.push([c, D.pl[i] == t ? 0 : D.pl[i].startsWith(t) ? 1 : 2]) });
  return L.sort((a, b) => a[1] - b[1]).map(x => x[0]);
}
function lista() {
  const L = busca(), M = Object.entries(mias()), n = M.reduce((a, [, m]) => a + (m.q || 1), 0), por = {}; M.forEach(([, m]) => por[m.c] = (por[m.c] || 0) + (m.q || 1));
  let vale = 0, pago = 0; const F = M.map(([id, m]) => { const x = ficha(m); vale += (x?.u || 0) * (m.q || 1); pago += m.p || 0; return [id, m, x] }).sort((a, b) => (b[2]?.u || 0) - (a[2]?.u || 0));
  $('ts').textContent = `Las 29 ediciones, de Fourth Edition a Scourge, y todas sus reimpresiones. Precios al ${D.fecha.split('-').reverse().join('-')}.`;
  $('scif').innerHTML = n ? `<dl class="cif"><div><dt>${pl(n, 'carta', 'cartas')}</dt><dd>${X.peso(vale)}<small>${X.us(vale)}</small></dd></div>${pago ? `<div><dt>Me costaron</dt><dd style="font-weight:400;font-size:17px">${X.clp(pago)}</dd></div>` : ''}</dl>` : '';
  $('mgl').innerHTML = L ? (L.length ? `<p class="mgn">${pl(L.length, 'carta', 'cartas')}</p><div class="mgr">${L.slice(0, lim).map(c => { const v = set === '' ? c[2][0] : c[2].find(v => v[0] == +set), u = menor(c); return `<button data-mgc="${X.esc(c[0])}">${im(v)}<span><b>${X.esc(c[0])}</b>${pl(c[2].length, 'edición', 'ediciones')}${u < 1e9 ? `, desde ${X.peso(u)}` : ''}${c[1] ? '<em>Prohibida en Premodern</em>' : ''}${por[c[0]] ? `<em>Tengo ${por[c[0]]}</em>` : ''}</span></button>` }).join('')}</div>${L.length > lim ? '<button class="anota" id="mgm">Ver más</button>' : ''}` : '<p class="mgn">No hay cartas de Premodern con ese nombre. Va en inglés, como en la carta.</p>')
    : n ? `<div class="mgg">${F.map(([id, m, x]) => `<button data-mgx="${X.esc(id)}">${x ? im(x.v) : '<span class="mgi"></span>'}<b>${X.esc(m.c)}${m.q > 1 ? ' ×' + m.q : ''}</b><small>${x ? X.esc(S(x.v)[1]) : 'Edición sin datos'}, ${X.estados[m.e]?.[2] || 'NM'}${m.f == 'f' ? ', foil' : ''}</small><strong>${x?.u ? X.peso(x.u) : 'Sin precio'}</strong></button>`).join('')}</div>` : '<p class="mgn">Todavía no tienes cartas de Magic. Busca la primera por su nombre en inglés.</p>';
}
export async function abre(g, ctx) {
  X = ctx; G = g; arma(); await carga(); if (!X.sigue()) return;
  G.innerHTML = `<div class="mgb"><input id="mgq" type="search" placeholder="Busca una carta, por ejemplo Wasteland" aria-label="Buscar una carta de Magic" autocomplete="off" autocapitalize="none" spellcheck="false" value="${X.esc(q)}"><select id="mgs" aria-label="Ver un set"><option value="">Todos los sets</option>${D.sets.map((s, i) => s[3] ? `<option value="${i}" ${set === '' + i ? 'selected' : ''}>${X.esc(s[1])} (${s[2].slice(0, 4)})</option>` : '').join('')}</select></div><div id="mgl"></div>`;
  $('mgq').oninput = e => { q = e.target.value; lim = 40; lista() }; $('mgs').onchange = e => { set = e.target.value; lim = 40; lista() }; lista();
}
const edL = () => C[2].filter(v => (filtro == 'a' || (filtro == 'v' ? v[5] & 1 : filtro == 'o' ? S(v)[3] : !(v[5] & 1)))).sort((a, b) => orden == 'f' ? a[0] - b[0] : (Math.min(a[2] || 1e9, a[3] || 1e9) - Math.min(b[2] || 1e9, b[3] || 1e9)));
function verCarta() {
  const L = edL(); $('mgd').innerHTML = `<div class="mgh"><h3 id="mgt">${X.esc(C[0])}</h3><button data-mgz>Cerrar</button></div>${C[1] ? '<p><b>Está prohibida en Premodern.</b> Igual la puedes tener en tu colección.</p>' : ''}<p>¿Cuál tienes? Todas estas ediciones sirven para Premodern.</p>
<div class="mgb"><select id="mgf" aria-label="Qué ediciones ver">${[['a', 'Todas'], ['o', 'De los 29 sets'], ['v', 'Marco antiguo'], ['m', 'Marco moderno']].map(([k, t]) => `<option value="${k}" ${k == filtro ? 'selected' : ''}>${t}</option>`).join('')}</select><select id="mgo" aria-label="Orden"><option value="p">Más baratas</option><option value="f" ${orden == 'f' ? 'selected' : ''}>Más antiguas</option></select></div>
<div class="mgr">${L.slice(0, limE).map(v => `<button data-mge="${C[2].indexOf(v)}">${im(v)}<span><b>${X.esc(S(v)[1])}</b>${anio(v)}, n.º ${X.esc(v[1])}<br>${[v[5] & 2 && v[2] ? X.peso(v[2]) : '', v[5] & 4 && v[3] ? 'Foil ' + X.peso(v[3]) : ''].filter(Boolean).join(' · ') || 'Sin precio'}</span></button>`).join('') || '<p>No hay ediciones así de esta carta.</p>'}</div>${L.length > limE ? `<button class="anota" id="mgme">Ver más ediciones</button>` : ''}`;
}
function verEd() {
  const v = elegida, m = edito ? mias()[edito] : null, fs = [v[5] & 2 && 'n', v[5] & 4 && 'f'].filter(Boolean), f0 = m?.f || fs[0] || 'n', op = (o, x) => o.map(([k, t]) => `<option value="${k}" ${k == x ? 'selected' : ''}>${t}</option>`).join('');
  $('mgd').innerHTML = `<div class="mgh"><h3 id="mgt">${X.esc(C[0])}</h3><button data-mgz>Cerrar</button></div><div class="mgv">${im(v, 1)}<div><b>${X.esc(S(v)[1])}</b><p>${anio(v)}, n.º ${X.esc(v[1])}. Marco ${v[5] & 1 ? 'antiguo' : 'moderno'}.${C[1] ? ' Prohibida en Premodern.' : ''}</p><p class="mgp">${X.GL} <span id="mgu"></span></p><a target="_blank" rel="noopener" href="https://tcgmatch.cl/cartas/busqueda/q=${encodeURIComponent(C[0])}">Buscar en TCGmatch</a><a target="_blank" rel="noopener" id="mgsc" href="https://marketplace.scry.cl/buscar">Copiar nombre y abrir Scry</a>${typeof v[4] == 'number' ? `<a target="_blank" rel="noopener" href="https://www.tcgplayer.com/product/${v[4]}">Ver en TCGplayer</a>` : ''}</div></div>
<div class="mgc"><label>Versión<select id="mgvf">${op((fs.length ? fs : ['n']).map(k => [k, k == 'f' ? 'Foil' : 'Normal']), f0)}</select></label><label>Estado<select id="mgve">${op(Object.entries(X.estados).map(([k, x]) => [k, x[0]]), m?.e || 'n')}</select></label><label>Idioma<select id="mgvl">${op(Object.entries(X.idiomas), m?.l || 'e')}</select></label><label>Cantidad<input id="mgvq" inputmode="numeric" value="${m?.q || 1}"></label></div><label for="mgvp">Me costó en total, en pesos (opcional)</label><input id="mgvp" inputmode="numeric" placeholder="$" autocomplete="off" value="${m?.p ? X.clp(m.p) : ''}">
<p id="mgk" role="status"></p><div class="fila">${m ? '<button id="mgx">Quitar</button>' : '<button id="mga">Ver otras ediciones</button>'}<button class="si" id="mgg">${m ? 'Guardar' : 'Agregar'}</button></div>`; precio();
}
function precio() { const u = base(elegida, $('mgvf').value), e = $('mgve').value; $('mgu').innerHTML = pr(u * EST[e]) + (u && e != 'n' ? '<small>Estimado según el estado</small>' : '') }
const guardaMg = f => { const p = X.pag(); p.mg = { ...(p.mg || {}) }; f(p.mg); return X.guarda() };
function abreD() { if (!$('mgd').open) $('mgd').showModal(); $('mgd').scrollTop = 0 }
function arma() {
  if ($('mgd')) return; const s = document.createElement('style'); s.textContent = `
.mg{padding-bottom:60px}.mgb{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:10px;margin-bottom:16px}.mgb input,.mgb select{width:100%;height:50px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg);color:inherit;font:inherit;font-size:17px;padding:0 12px}@media(max-width:560px){.mg>.mgb{grid-template-columns:minmax(0,1fr)}}#mgd .mgb{grid-template-columns:1fr 1fr}
.mgn{color:var(--soft);margin-bottom:12px;font-size:17px}.mgr{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));gap:8px;margin-bottom:14px}.mgr button{display:flex;gap:12px;align-items:center;text-align:left;border:1.5px solid var(--line);border-radius:12px;background:none;padding:8px;font-size:15px;line-height:1.35;min-height:84px}.mgr b{display:block;font-size:18px;line-height:1.2}.mgr em{display:block;font-style:normal;font-weight:600}.mgr>button>span:last-child{min-width:0}
.mgi{flex:none;display:block;width:54px;aspect-ratio:63/88;border-radius:5%/3.6%;background:#8883;overflow:hidden}.mgi img{width:100%;height:100%;object-fit:cover;display:block}
.mgg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(150px,42vw),1fr));gap:20px 14px;align-items:start}.mgg button{border:0;background:none;padding:0;text-align:left;line-height:1.25}.mgg .mgi{width:100%;margin-bottom:8px}.mgg b,.mgg small,.mgg strong{display:block}.mgg small{color:var(--soft);font-size:14px;margin:2px 0}
.mgh{display:flex;justify-content:space-between;align-items:start;gap:12px;margin-bottom:6px}.mgh h3{margin:0}.mgh button{flex:none;border:1.5px solid var(--line);background:none;border-radius:10px;min-height:44px;padding:0 14px;font-weight:600}#mgd{width:min(560px,96vw)}
.mgv{display:grid;grid-template-columns:42% minmax(0,1fr);gap:16px}.mgv .mgi{width:100%}.mgv b{font-size:19px;line-height:1.2}.mgv p{margin:4px 0 8px}.mgv .mgp{color:var(--ink);font-size:21px;font-weight:700;line-height:1.2}.mgp small{display:block;font-size:14px;font-weight:400;margin-top:2px}.mgp .ic{width:18px;height:18px;vertical-align:-2px}.mgv a{display:flex;align-items:center;min-height:44px;font-size:15px;font-weight:600;line-height:1.2;color:inherit}
.mgc{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}#mgd label select,#mgd .mgc input{display:block;width:100%;height:50px;margin-top:6px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg);color:inherit;font:inherit;font-size:17px;padding:0 12px}#mgk:empty{display:none}#mgk{margin:12px 0 0}`;
  document.head.append(s); const d = document.createElement('dialog'); d.id = 'mgd'; d.className = 'dl'; d.setAttribute('aria-labelledby', 'mgt'); document.body.append(d);
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) { if (e.target == d) d.close(); return }
    if (b.dataset.mgc != null) { C = D.por.get(b.dataset.mgc); edito = null; filtro = 'a'; limE = 40; if (set !== '') { elegida = C[2].find(v => v[0] == +set); verEd() } else verCarta(); abreD() }
    else if (b.dataset.mgx != null) { const m = mias()[b.dataset.mgx], x = m && ficha(m); if (!x) return; C = x.c; elegida = x.v; edito = b.dataset.mgx; verEd(); abreD() }
    else if (b.dataset.mge != null) { elegida = C[2][+b.dataset.mge]; verEd(); d.scrollTop = 0 }
    else if (b.dataset.mgz != null) d.close();
    else if (b.id == 'mgm') { lim += 80; lista() } else if (b.id == 'mgme') { limE += 80; verCarta() } else if (b.id == 'mga') { verCarta(); d.scrollTop = 0 }
    else if (b.id == 'mgsc') navigator.clipboard?.writeText(C[0]).catch(() => {});
    else if (b.id == 'mgx') { if (!confirm(`¿Quitar ${C[0]} de tu colección?`)) return; guardaMg(g => delete g[edito]); d.close(); lista() }
    else if (b.id == 'mgg') {
      const n = Math.min(999, +$('mgvq').value.replace(/\D/g, '') || 1), p = +$('mgvp').value.replace(/\D/g, ''), r = { c: C[0], s: S(elegida)[0], n: elegida[1], f: $('mgvf').value, e: $('mgve').value, l: $('mgvl').value, q: n, ...(p ? { p } : {}), d: (edito && mias()[edito]?.d) || X.hoy() };
      const id = edito || Date.now().toString(36) + Math.random().toString(36).slice(2, 6); if (!guardaMg(g => g[id] = r)) return $('mgk').textContent = 'No se guardó. Revisa que el navegador deje guardar.';
      if (!edito) { q = ''; set = ''; $('mgq').value = ''; $('mgs').value = '' } d.close(); lista()
    }
  });
  d.addEventListener('change', e => { const i = e.target.id; if (i == 'mgf') { filtro = e.target.value; verCarta(); $('mgf').focus() } else if (i == 'mgo') { orden = e.target.value; verCarta(); $('mgo').focus() } else if (i == 'mgvf' || i == 'mgve') precio(); else if (i == 'mgvp') { const n = +e.target.value.replace(/\D/g, ''); e.target.value = n ? X.clp(n) : '' } });
}
