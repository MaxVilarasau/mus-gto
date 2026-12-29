/* Mus GTO. Página de teoría: escalera de las 330 manos, corte por posición y calculadora del precio de un envite */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], L = Motor.LETRA, NOM = ['Mano', 'Segundo', 'Tercero', 'Postre'];
  const E = { pos: 3, nos: 0, ellos: 0, corrido: false }; let sel = Motor.id([7, 7, 4, 3]), fijo = false, tab = null, mar = null, env = null;

  // --- escalera: filas = las dos cartas mayores, columnas = las dos menores
  const filas = [], cols = []; for (let b = 7; b >= 0; b--) for (let a = 7; a >= b; a--) filas.push([a, b]); for (let c = 0; c < 8; c++) for (let d = 0; d <= c; d++) cols.push([c, d]);
  const T = 20, X0 = 36, Y0 = 34, COLOR = ['#1e59a6', '#6a95cd', '#b9cfe9', '#e4e3dc', '#f4bdb3', '#e06f5d', '#b3231a'], CORTES = [-1, -.4, -.1, .1, .4, 1];
  const tono = m => COLOR[CORTES.filter(c => m > c).length];
  function escalera() {
    let s = ''; filas.forEach(([a, b], i) => { s += `<text x="${X0 - 7}" y="${Y0 + i * T + 14}" text-anchor="end">${L[a]}${L[b]}</text>`; cols.forEach(([c, d], j) => { if (c > b) return; const k = Motor.id([a, b, c, d]); s += `<rect data-k="${k}" x="${X0 + j * T + 1}" y="${Y0 + i * T + 1}" width="18" height="18" rx="2"/>`; }); });
    cols.forEach(([c, d], j) => { s += `<text x="${X0 + j * T + 10}" y="${Y0 - 8}" text-anchor="middle">${L[c]}${L[d]}</text>`; });
    $('#escalera').innerHTML = `<svg viewBox="0 0 ${X0 + 36 * T + 2} ${Y0 + 36 * T + 2}" role="img" aria-label="Las 330 manos coloreadas según convenga cortar o dar mus. La misma información está en la tabla por tipo de mano y en el buscador."><g class="ejes">${s.replace(/<rect[^>]*>/g, '')}</g><g class="celdas">${(s.match(/<rect[^>]*>/g) || []).join('')}</g><rect class="foco" width="22" height="22" rx="3" fill="none"/></svg>`;
  }
  const TIPOS = [['Duples', r => r.pares === 'duples'], ['Medias', r => r.pares === 'medias'], ['Treinta y una', r => r.pts === 31], ['Otro juego, con par', r => r.juego && r.pares], ['Otro juego, sin par', r => r.juego], ['Dos reyes', r => r.pares && r.de === 7], ['Dos ases', r => r.pares && r.de === 0], ['Otro par', r => r.pares], ['Ni pares ni juego', () => true]];
  const TIPO = Motor.MANOS.map(h => { const r = Motor.rasgos(h); return TIPOS.findIndex(t => t[1](r)); });

  async function calcula() {
    try { [tab, env] = await Promise.all([Motor.tabla(E.pos, E.nos, E.ellos, E.corrido), Motor.envites(E.pos, E.nos, E.ellos, E.corrido)]); } catch (e) { $('#resumen').textContent = e.message + '. Recarga la página para intentarlo otra vez.'; return; }
    mar = Motor.margenes(tab, E.nos, E.ellos); $$('#escalera [data-k]').forEach(r => r.setAttribute('fill', tono(mar[+r.dataset.k])));
    let f = 0, ind = 0; const c = TIPOS.map(() => [0, 0]); mar.forEach((m, k) => { const p = Motor.PROB[k]; if (m > .1) f += p; else if (m >= -.1) ind += p; c[TIPO[k]][1] += p; if (m > 0) c[TIPO[k]][0] += p; });
    const somos = E.pos % 2 === 0, g = E.corrido ? null : Motor.gana(E.nos, E.ellos, somos), u = Motor.tanto(E.nos, E.ellos);
    const quien = E.corrido ? `a quien habla el ${E.pos + 1}.º` : E.pos ? `al ${NOM[E.pos].toLowerCase()}` : 'a la mano';
    $('#resumen').innerHTML = `${E.corrido ? 'En la primera mano de la partida' : E.nos === E.ellos ? `A ${E.nos} iguales` : `Con ${E.nos} a ${E.ellos}`}, ${quien} le conviene cortar claramente con el <b>${U.pct(f, 0)}</b> de las manos y en otro ${U.pct(ind, 0)} le da casi igual. ${g === null ? '' : `Antes de ver las cartas ganáis el juego el ${U.pct(g)} de las veces, y `}${g === null ? 'Un' : 'un'} tanto vale ${U.n1(u * 100)} puntos de probabilidad.`;
    $('#tipos').innerHTML = TIPOS.map((t, i) => `<div class="barra"><span>${t[0]}</span><i style="--w:${(100 * c[i][0] / c[i][1]).toFixed(1)}%"></i><span>${U.pct(c[i][0] / c[i][1], 0)}</span></div>`).join(''); detalle(sel);
  }
  function detalle(k) {
    sel = k; const h = Motor.MANOS[k], r = document.querySelector(`#escalera [data-k="${k}"]`), f = $('#escalera .foco'); f.setAttribute('x', +r.getAttribute('x') - 2); f.setAttribute('y', +r.getAttribute('y') - 2);
    if (!tab) return; const v = Motor.valorar(tab, h, E.nos, E.ellos), N = [1, 4, 5, 6, 7, 10, 11, 12], P = ['o', 'c', 'e', 'b'], u = {}, m = v.tantos;
    const cs = h.map((x, i) => { u[x] = (u[x] || 0) + 1; const pal = P[(u[x] - 1 + i) % 4]; return Naipes.carta(N[x], pal); }).join('');
    const d = Math.abs(m) <= .1 ? 'Casi igual cortar que dar mus' : `Mejor ${m > 0 ? 'cortar' : 'dar mus'}, por ${U.tantos(m)}`;
    $('#detalle').innerHTML = `<div class="mini4">${cs}</div><p class="veredicto">${d}</p><dl><dt class="voz">«Corto»</dt><dd>${U.pct(v.cortar)}</dd><dt class="voz">«Mus»</dt><dd>${U.pct(v.mus)}</dd></dl><p>Si hay mus, ${v.mejor.guarda.length ? 'guarda ' + U.nombra(v.mejor.guarda) : 'tira las cuatro'}.</p>${E.corrido ? '' : `<p class="si-juega">Si se corta y hablas sin envites por medio:</p><dl class="plan">${plan(k)}</dl>`}`;
  }
  // lo que más hace el modelo en cada lance al abrir
  const ABRE = ['paso', 'envido 2', 'envido 5', 'envido 10', 'órdago'], LAN = ['Grande', 'Chica', 'Pares', 'Juego', 'Punto'];
  function plan(k) {
    return Motor.lances.FILAS[k].map((f, K) => { if (f < 0) return ''; let fr = null; const S = K === 2 || K === 3 ? [0, 1, 2, 3] : [0]; for (const s of S) { const o = Motor.opciones(env, K, f, s, E.pos, 0).fr; fr = fr ? fr.map((x, i) => x + o[i] / S.length) : o.map(x => x / S.length); } const m = fr.indexOf(Math.max(...fr)); return `<dt>${LAN[K]}</dt><dd>${ABRE[m]}, ${U.pct(fr[m], 0)}</dd>`; }).join('');
  }
  function mando() {
    $$('[data-pos]').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.pos === E.pos); b.textContent = E.corrido ? (+b.dataset.pos + 1) + '.º' : NOM[+b.dataset.pos]; });
    $('#nos').value = E.nos; $('#ellos').value = E.ellos; $('#nos').disabled = $('#ellos').disabled = E.corrido; $('#primera').checked = E.corrido;
  }
  escalera(); mando();
  document.addEventListener('click', e => { const b = e.target.closest('[data-pos]'); if (b) { E.pos = +b.dataset.pos; mando(); calcula(); } });
  for (const k of ['nos', 'ellos']) $('#' + k).addEventListener('input', e => { const v = parseInt(e.target.value, 10); if (v >= 0 && v <= 39) { E[k] = v; calcula(); } });
  for (const k of ['nos', 'ellos']) $('#' + k).addEventListener('blur', mando);
  $('#primera').addEventListener('change', e => { E.corrido = e.target.checked; if (E.corrido) E.nos = E.ellos = 0; mando(); calcula(); });
  const esc = $('#escalera');
  esc.addEventListener('pointerover', e => { const k = e.target.dataset && e.target.dataset.k; if (k !== undefined && !fijo && e.pointerType === 'mouse') detalle(+k); });
  esc.addEventListener('click', e => { const k = e.target.dataset && e.target.dataset.k; if (k === undefined) { fijo = false; return; } fijo = !(fijo && +k === sel); detalle(+k); });
  $('#busca').addEventListener('input', e => { const M = { '1': 0, '2': 0, A: 0, '4': 1, '5': 2, '6': 3, '7': 4, S: 5, C: 6, R: 7, '3': 7 }, r = [...e.target.value.toUpperCase()].filter(c => c in M).map(c => M[c]); if (r.length === 4) { fijo = true; detalle(Motor.id(r)); } });

  // --- quién acaba cortando, con el marcador empatado
  const TINTA = ['#86abd9', '#4c80c2', '#1e59a6', '#0c2f5f', '#d9d8d0'], QUIEN = ['Corta la mano', 'Corta el segundo', 'Corta el tercero', 'Corta el postre', 'Hay mus'];
  function apila() {
    $('#quien').innerHTML = `<ul class="claves">${QUIEN.map((t, i) => `<li><i style="background:${TINTA[i]}"></i>${t}</li>`).join('')}</ul><div class="apila">${Motor.idx.quien.map((f, k) => `<span>${Motor.idx.G[k]} iguales</span><div role="img" aria-label="${QUIEN.map((t, i) => t + ' ' + U.pct(f[i], 0)).join(', ')}">${f.map((v, i) => v < .004 ? '' : `<i style="flex:${v} 0 0;background:${TINTA[i]}${i === 0 || i === 4 ? ';color:#0a3326' : ''}" title="${QUIEN[i]}: ${U.pct(v, 0)}">${v >= .07 ? U.pct(v, 0) : ''}</i>`).join('')}</div>`).join('')}</div>`;
  }
  // --- precio de un envite
  function precio() {
    const l = $('#p-lance').value, n = +$('#p-n').value, ord = n > 20, con = l !== 'gc', a = con ? (l === 'punto' ? 1 : +$('#p-a').value) : 0, b = con ? (l === 'punto' ? 1 : +$('#p-b').value) : 0; $('#p-val').hidden = !con || l === 'punto'; $('#p-mar').hidden = !ord; $('#p-nt').textContent = ord ? 'Órdago' : n + ' tantos';
    let q, t; if (ord) { const x = Math.min(39, Math.max(0, +$('#p-x').value || 0)), y = Math.min(39, Math.max(0, +$('#p-y').value || 0)); q = (Motor.gana(x, y + 1 + b, true) + Motor.gana(x, y + 1 + b, false)) / 2; if (y + 1 + b >= 40) q = 0;
      t = q === 0 ? 'Si no quieres, ellos llegan a 40. Hay que querer siempre.' : `Si no quieres, te queda un ${U.pct(q)} de ganar el juego. Quiere el órdago solo si crees que ganáis el lance más veces que eso.`; }
    else { q = (n - 1) / (2 * n + a + b); t = `Quiere si crees que tu pareja gana el lance al menos ese porcentaje de las veces. ${con ? 'Pesa poco porque, si no quieres, regalas también lo que valen sus ' + (l === 'pares' ? 'pares' : l === 'juego' ? 'juegos' : 'tantos del punto') + '.' : n === 2 ? 'Es decir, una de cada cuatro.' : ''}`.trim(); }
    $('#p-q').textContent = U.pct(q, q * 100 % 1 > .04 && q * 100 % 1 < .96 ? 1 : 0); $('#p-t').textContent = t;
  }
  Motor.cargar().then(() => { calcula().then(U.salto); apila(); $$('.precio input, .precio select').forEach(e => e.addEventListener('input', precio)); precio(); }).catch(e => { $('#resumen').textContent = e.message + '. Recarga la página para intentarlo otra vez.'; });
})();
