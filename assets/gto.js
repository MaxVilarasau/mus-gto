/* Mus GTO. Página de teoría: escalera de las 330 manos, corte por posición y calculadora del precio de un envite */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], L = Motor.LETRA, NOM = ['Mano', 'Segundo', 'Tercero', 'Postre'], POCO = Motor.POCO;
  const E = { pos: 0, nos: 0, ellos: 0, corrido: false, van: 0, quedan: 13, vista: 'ventaja' }, sit = () => ({ r: E.van, n: E.van ? E.quedan : 24, nueva: false }), LIM = [[24, 24, 24], [8, 20, 13], [0, 16, 4]]; let sel = Motor.id([7, 7, 4, 3]), fijo = false, tab = null, mar = null, fre = null, turno = 0;

  // --- escalera: filas = las dos cartas mayores, columnas = las dos menores
  const filas = [], cols = []; for (let b = 7; b >= 0; b--) for (let a = 7; a >= b; a--) filas.push([a, b]); for (let c = 0; c < 8; c++) for (let d = 0; d <= c; d++) cols.push([c, d]);
  const T = 20, X0 = 36, Y0 = 34, COLOR = ['#2c4a80', '#6a86b3', '#b3c0cf', '#d8c9a3', '#e6b299', '#cc6a50', '#a3281a'], CORTES = { ventaja: [-POCO, POCO], mesa: [.03, .1, .3, .7, .9, .97] }, HACER = ['#33528a', '#d8c9a3', '#b23423'];
  const tono = x => (E.vista === 'mesa' ? COLOR : HACER)[CORTES[E.vista].filter(c => x > c).length];
  function escalera() {
    let s = ''; filas.forEach(([a, b], i) => { s += `<text x="${X0 - 7}" y="${Y0 + i * T + 14}" text-anchor="end">${L[a]}${L[b]}</text>`; cols.forEach(([c, d], j) => { if (c > b) return; const k = Motor.id([a, b, c, d]); s += `<rect data-k="${k}" x="${X0 + j * T + 1}" y="${Y0 + i * T + 1}" width="18" height="18" rx="2"/>`; }); });
    cols.forEach(([c, d], j) => { s += `<text x="${X0 + j * T + 10}" y="${Y0 - 20}" text-anchor="middle">${L[c]}</text><text x="${X0 + j * T + 10}" y="${Y0 - 6}" text-anchor="middle">${L[d]}</text>`; });
    $('#escalera').innerHTML = `<svg viewBox="0 0 ${X0 + 36 * T + 2} ${Y0 + 36 * T + 2}" role="img" aria-label="Las 330 manos coloreadas según convenga cortar o dar mus. La misma información está en la tabla por tipo de mano y en el buscador."><g class="ejes">${s.replace(/<rect[^>]*>/g, '')}</g><g class="celdas">${(s.match(/<rect[^>]*>/g) || []).join('')}</g><rect class="foco" width="22" height="22" rx="3" fill="none"/></svg>`;
  }
  const TIPOS = [['Duples', r => r.pares === 'duples'], ['Medias', r => r.pares === 'medias'], ['Treinta y una', r => r.pts === 31], ['Otro juego, con par', r => r.juego && r.pares], ['Otro juego, sin par', r => r.juego], ['Dos reyes', r => r.pares && r.de === 7], ['Dos ases', r => r.pares && r.de === 0], ['Otro par', r => r.pares], ['Ni pares ni juego', () => true]];
  const TIPO = Motor.MANOS.map(h => { const r = Motor.rasgos(h); return TIPOS.findIndex(t => t[1](r)); }), signo = x => (Math.abs(x) < .05 ? '0' : (x > 0 ? '+' : '−') + (Math.abs(x) > 9.5 ? U.n0(Math.abs(x)) : U.n1(Math.abs(x))));

  async function calcula() {
    const yo = ++turno, somos = E.pos % 2 === 0; let t; try { t = await Motor.tablas(somos ? E.nos : E.ellos, somos ? E.ellos : E.nos, E.corrido); } catch (e) { $('#resumen').textContent = e.message + '. Recarga la página para intentarlo otra vez.'; return; } if (yo !== turno) return; tab = t;
    mar = Motor.margenes(tab, sit(), E.pos, E.nos, E.ellos); fre = Motor.corta(tab, sit(), E.pos); const v = E.vista === 'mesa' ? fre : mar; $$('#escalera [data-k]').forEach(r => r.setAttribute('fill', tono(v[+r.dataset.k])));
    let f = 0, d = 0, z = 0; const c = TIPOS.map(() => [0, 0, 0]); mar.forEach((m, k) => { const p = Motor.PROB[k]; if (m > POCO) f += p; else if (m < -POCO) d += p; z += p * fre[k]; const y = c[TIPO[k]]; y[0] += p; y[1] += p * fre[k]; y[2] += p * m; });
    const g = E.corrido ? null : Motor.gana(E.nos, E.ellos, somos), u = Motor.tanto(E.nos, E.ellos), quien = E.corrido ? `a quien habla el ${E.pos + 1}.º` : E.pos ? `al ${NOM[E.pos].toLowerCase()}` : 'a la mano';
    $('#resumen').innerHTML = `${E.corrido ? 'En la primera mano de la partida' : E.nos === E.ellos ? `A ${E.nos} iguales` : `Con ${E.nos} a ${E.ellos}`}${E.van ? `, con ${E.van === 1 ? 'un mus' : 'dos mus'} y ${E.quedan} ${E.quedan === 1 ? 'carta' : 'cartas'} en el mazo` : ''}, ${quien} le conviene cortar con el <b>${U.pct(f, 0)}</b> de las manos${E.van ? ' al azar' : ''} y dar mus con el <b>${U.pct(d, 0)}</b>. En el resto hay menos de medio tanto de diferencia y manda el estilo. ${E.van ? '' : `En una mesa normal corta el ${U.pct(z, 0)} de las veces. `}${g === null ? '' : `Antes de ver las cartas ganáis el juego el ${U.pct(g)} de las veces. Un tanto más os daría ${U.n1(u * 100)} juegos más de cada cien.`}`;
    $('#tipos').innerHTML = `<div class="barra tipo cab"><span></span><span>Cuánto se corta en la mesa</span><span></span><span>Ventaja de cortar</span></div>` + TIPOS.map((t, i) => `<div class="barra tipo"><span>${t[0]}</span><i style="--w:${(100 * c[i][1] / c[i][0]).toFixed(1)}%"></i><span>${U.pct(c[i][1] / c[i][0], 0)}</span><span>${signo(c[i][2] / c[i][0])}</span></div>`).join('');
    $('.leyenda .paleta').innerHTML = (E.vista === 'mesa' ? COLOR : HACER).map(c => `<i style="background:${c}"></i>`).join(''); $('#l-izq').textContent = E.vista === 'mesa' ? 'Se da mus casi siempre' : 'Da mus'; $('#l-cen').textContent = E.vista === 'mesa' ? 'Unas veces sí y otras no' : 'Como prefieras'; $('#l-der').textContent = E.vista === 'mesa' ? 'Se corta casi siempre' : 'Corta'; detalle(sel);
  }
  function detalle(k) {
    sel = k; const h = Motor.MANOS[k], r = document.querySelector(`#escalera [data-k="${k}"]`), f = $('#escalera .foco'); f.setAttribute('x', +r.getAttribute('x') - 2); f.setAttribute('y', +r.getAttribute('y') - 2);
    if (!tab) return; const v = Motor.valorar(tab, sit(), E.pos, h, E.nos, E.ellos), N = [1, 4, 5, 6, 7, 10, 11, 12], P = ['o', 'c', 'e', 'b'], u = {}, m = v.tantos;
    const cs = h.map((x, i) => { u[x] = (u[x] || 0) + 1; const pal = P[(u[x] - 1 + i) % 4]; return Naipes.carta(N[x], pal); }).join('');
    const d = Math.abs(m) <= .1 ? 'Da igual cortar que dar mus' : Math.abs(m) <= POCO ? `Como prefieras: ${m > 0 ? 'cortar' : 'dar mus'} gana ${U.tantos(m)}` : `Mejor ${m > 0 ? 'cortar' : 'dar mus'}, por ${U.tantos(m)}`, usual = v.uni.reduce((a, b) => b.w > a.w ? b : a), pierde = (v.mejor.ev - usual.ev) / v.tanto, que = o => o.guarda.length ? 'guardar ' + U.nombra(o.guarda) : 'tirar las cuatro';
    $('#detalle').innerHTML = `<div class="mini4">${cs}</div><p class="veredicto">${d}</p><dl><dt class="voz">«Corto»</dt><dd>${U.pct(v.cortar)}</dd><dt class="voz">«Mus»</dt><dd>${U.pct(v.mus)}</dd></dl><p>En una mesa normal se corta el ${U.pct(v.corta, 0)} de las veces.</p><p>Si hay descarte, lo mejor es ${que(v.mejor)}.${usual !== v.mejor && pierde > .1 ? ` Lo habitual, ${que(usual)}, cuesta ${U.tantos(pierde)}.` : ''}</p>`;
  }
  function mando() {
    $$('[data-pos]').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.pos === E.pos); b.textContent = E.corrido ? (+b.dataset.pos + 1) + '.º' : NOM[+b.dataset.pos]; }); $$('[data-vista]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vista === E.vista));
    $('#nos').value = E.nos; $('#ellos').value = E.ellos; $('#nos').disabled = $('#ellos').disabled = E.corrido; $('#primera').checked = E.corrido; $('#ronda').value = E.van; $('#quedan-l').hidden = !E.van; const [a, b] = LIM[E.van], x = $('#quedan'); x.min = a; x.max = b; x.value = E.quedan;
  }
  escalera(); mando();
  document.addEventListener('click', e => { const b = e.target.closest('[data-pos]'), v = e.target.closest('[data-vista]'); if (b) E.pos = +b.dataset.pos; else if (v) E.vista = v.dataset.vista; else return; mando(); calcula(); });
  for (const k of ['nos', 'ellos']) $('#' + k).addEventListener('input', e => { const v = parseInt(e.target.value, 10); if (v >= 0 && v <= 39) { E[k] = v; calcula(); } });
  for (const k of ['nos', 'ellos']) $('#' + k).addEventListener('blur', mando);
  $('#primera').addEventListener('change', e => { E.corrido = e.target.checked; if (E.corrido) E.nos = E.ellos = 0; mando(); calcula(); }); $('#ronda').addEventListener('change', e => { E.van = +e.target.value; E.quedan = LIM[E.van][2]; mando(); calcula(); }); $('#quedan').addEventListener('input', e => { const v = parseInt(e.target.value, 10), [a, b] = LIM[E.van]; if (v >= a && v <= b) { E.quedan = v; calcula(); } }); $('#quedan').addEventListener('blur', mando);
  const esc = $('#escalera');
  esc.addEventListener('pointerover', e => { const k = e.target.dataset && e.target.dataset.k; if (k !== undefined && !fijo && e.pointerType === 'mouse') detalle(+k); });
  esc.addEventListener('click', e => { const k = e.target.dataset && e.target.dataset.k; if (k === undefined) { fijo = false; return; } fijo = !(fijo && +k === sel); detalle(+k); });
  $('#busca').addEventListener('input', e => { const M = { '1': 0, '2': 0, A: 0, '4': 1, '5': 2, '6': 3, '7': 4, S: 5, C: 6, R: 7, '3': 7 }, r = [...e.target.value.toUpperCase()].filter(c => c in M).map(c => M[c]); if (r.length === 4) { fijo = true; detalle(Motor.id(r)); } });

  // --- quién acaba cortando, con el tanteo empatado
  const TINTA = ['#33528a', '#a3281a', '#7fa0cf', '#e08c69', '#d8c9a3'], CORTA = ['Corta la mano', 'Corta el segundo', 'Corta el tercero', 'Corta el postre'];
  function apila() {
    const G = Motor.idx.G, O = [0, 1, 2, 3].map(Motor.turno), QUIEN = [...O.map(p => CORTA[p]), 'Hay mus'], F = G.map(g => { const m = Motor.idx.mesa[g + '-' + g]; return [...O.map(p => m[1 + p]), m[0]]; });
    $('#quien').innerHTML = `<ul class="claves">${QUIEN.map((t, i) => `<li><i style="background:${TINTA[i]}"></i>${t}</li>`).join('')}</ul><div class="apila">${F.map((f, k) => `<span>${G[k]} iguales</span><div role="img" aria-label="${QUIEN.map((t, i) => t + ' ' + U.pct(f[i], 0)).join(', ')}">${f.map((v, i) => v < .004 ? '' : `<i style="flex:${v} 0 0;background:${TINTA[i]}${i > 1 ? ';color:#1f1510' : ''}" title="${QUIEN[i]}: ${U.pct(v, 0)}">${v >= .07 ? U.pct(v, 0) : ''}</i>`).join('')}</div>`).join('')}</div>`;
  }
  // --- precio de un envite
  function precio() {
    const l = $('#p-lance').value, n = +$('#p-n').value, ord = n > 40, con = l !== 'gc', a = con ? (l === 'punto' ? 1 : +$('#p-a').value) : 0, b = con ? (l === 'punto' ? 1 : +$('#p-b').value) : 0; $('#p-val').hidden = !con || l === 'punto'; $('#p-mar').hidden = !ord; $('#p-nt').textContent = ord ? 'Órdago' : n + ' tantos';
    let q, t; if (ord) { const x = Math.min(39, Math.max(0, +$('#p-x').value || 0)), y = Math.min(39, Math.max(0, +$('#p-y').value || 0)); q = (Motor.gana(x, y + 1 + b, true) + Motor.gana(x, y + 1 + b, false)) / 2; if (y + 1 + b >= 40) q = 0;
      t = q === 0 ? 'Si no quieres, ellos llegan a 40. Hay que querer siempre.' : `Si no quieres, te queda un ${U.pct(q)} de ganar el juego. Quiere el órdago solo si crees que ganáis el lance más veces que eso.`; }
    else { q = (n - 1) / (2 * n + a + b); t = `Quiere si crees que tu pareja gana el lance al menos ese porcentaje de las veces. ${con ? 'Pesa poco porque, si no quieres, regalas también lo que valen sus ' + (l === 'pares' ? 'pares' : l === 'juego' ? 'juegos' : 'tantos del punto') + '.' : n === 2 ? 'Es decir, una de cada cuatro.' : ''}`.trim(); }
    $('#p-q').textContent = U.pct(q, q * 100 % 1 > .04 && q * 100 % 1 < .96 ? 1 : 0); $('#p-t').textContent = t;
  }
  Motor.cargar().then(() => { calcula().then(U.salto); apila(); $$('.precio input, .precio select').forEach(e => e.addEventListener('input', precio)); precio(); }).catch(e => { $('#resumen').textContent = e.message + '. Recarga la página para intentarlo otra vez.'; });
})();
