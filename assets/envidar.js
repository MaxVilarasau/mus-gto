/* Mus GTO. Página de teoría: cuánto envidar y cómo contestar, según la fuerza de la mano, el sitio y el marcador */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], { FIL, SIT, OFF } = Motor.lances;
  const E = { K: 0, pos: 3, nos: 0, ellos: 0, nodo: 0, sit: '' }, SITIO = ['la mano', 'el segundo', 'el tercero', 'el postre'], AL = ['a la grande', 'a la chica', 'a pares', 'a juego', 'al punto'];
  const ABRE = [['Paso', '#dfe5df', 1], ['Envido 2', '#ec9b8d', 1], ['Envido 5', '#d2523d'], ['Envido 10', '#981b13'], ['Órdago', '#470c07']], RESP = [['No quiero', '#dfe5df', 1], ['Quiero', '#4c80c2'], ['Cinco más', '#d2523d'], ['Órdago', '#470c07']];
  const r = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  // filas de fuerza agrupadas en tipos de mano, de mejor a peor
  const GRUPO = [
    [['Tres reyes o más', [0]], ['Dos reyes y caballo', [1]], ['Dos reyes y sota', [2]], ['Dos reyes y 7, 6, 5 o 4', r(3, 6)], ['Dos reyes y dos ases', [7]], ['Rey y caballo', [8]], ['Rey y sota', [9]], ['Rey y 7, 6, 5 o 4', r(10, 13)], ['Rey y ases', [14]], ['Caballo la mayor', r(15, 21)], ['Sota la mayor', r(22, 27)], ['Siete o menos', r(28, 42)]],
    [['Tres ases o más', [0]], ['Dos ases y 4', [1]], ['Dos ases y 5', [2]], ['Dos ases y 6 o 7', [3, 4]], ['Dos ases y figuras', r(5, 7)], ['As y 4', [8]], ['As y 5', [9]], ['As y 6 o 7', [10, 11]], ['As y figuras', r(12, 14)], ['Cuatro la menor', r(15, 21)], ['Cinco la menor', r(22, 27)], ['Seis o más', r(28, 42)]],
    [['Duples con reyes', r(0, 7)], ['Duples de caballos o sotas', r(8, 20)], ['Duples más bajos', r(21, 35)], ['Medias de reyes', [36]], ['Medias de caballos a cuatros', r(37, 42)], ['Medias de ases', [43]], ['Par de reyes', [44]], ['Par de caballos', [45]], ['Par de sotas', [46]], ['Par de sietes a cuatros', r(47, 50)], ['Par de ases', [51]]],
    [['31', [0]], ['32', [1]], ['40', [2]], ['37', [3]], ['36', [4]], ['35', [5]], ['34', [6]], ['33', [7]]],
    [['30', [0]], ['29', [1]], ['28', [2]], ['27', [3]], ['26', [4]], ['25', [5]], ['24', [6]], ['23 a 21', r(7, 9)], ['20 o menos', r(10, 26)]]];
  let tab = null, pesos = null, datos = [], turno = 0;

  function agrupa(filas) { // media de varias filas, con el peso de cada una al llegar al lance
    const K = E.K, S = SIT[K] < 2 ? [0] : E.sit === '' ? [0, 1, 2, 3] : [+E.sit]; let w = 0, fr = null, ev = null;
    for (const f of filas) for (const s of S) { const p = pesos[OFF[K] + f * SIT[K] + s], o = Motor.opciones(tab, K, f, s, E.pos, E.nodo); fr = fr || o.fr.map(() => 0); ev = ev || o.ev.map(() => 0); w += p; o.fr.forEach((x, i) => { fr[i] += p * x; ev[i] += p * o.ev[i]; }); }
    fr = fr.map(x => x / w); ev = ev.map(x => x / w); const m = Math.max(...ev); return { w, fr, ev, pierde: ev.map(x => m - x) };
  }
  async function pinta() {
    const yo = ++turno, caja = $('#e-filas'); let t, p; try { [t, p] = await Promise.all([Motor.envites(E.pos, E.nos, E.ellos), Motor.pesos()]); } catch (e) { $('#e-resumen').textContent = e.message + '. Recarga la página para intentarlo otra vez.'; return; } if (yo !== turno) return; tab = t; pesos = p;
    const T = E.nodo === 0 ? ABRE : E.nodo === 4 ? RESP.slice(0, 2) : RESP; datos = GRUPO[E.K].map(([n, f]) => Object.assign(agrupa(f), { n })); const W = datos.reduce((a, d) => a + d.w, 0), tot = T.map((_, i) => datos.reduce((a, d) => a + d.w * d.fr[i], 0) / W);
    const quien = `${E.nos === E.ellos ? `A ${E.nos} iguales` : `Con ${E.nos} a ${E.ellos}`}, ${SITIO[E.pos]}`, q = i => U.pct(tot[i], 0), dice = ['', 'dos', 'cinco', 'diez', 'un órdago'][E.nodo];
    $('#e-resumen').innerHTML = E.nodo === 0 ? `${quien} envida ${AL[E.K]} el <b>${U.pct(1 - tot[0], 0)}</b> de las veces que le toca hablar sin que nadie haya envidado: dos tantos el ${q(1)}, cinco el ${q(2)}, diez el ${q(3)} y órdago el ${q(4)}.` : E.nodo === 4 ? `${quien} quiere el órdago ${AL[E.K]} el <b>${q(1)}</b> de las veces.` : `${quien} no quiere un envite de ${dice} ${AL[E.K]} el <b>${q(0)}</b> de las veces. Lo quiere sin más el ${q(1)}, sube cinco el ${q(2)} y echa un órdago el ${q(3)}.`;
    $('#e-claves').innerHTML = T.map(x => `<li><i style="background:${x[1]}"></i>${x[0]}</li>`).join('');
    caja.innerHTML = datos.map((d, k) => `<button class="fila-e" data-f="${k}" aria-label="${d.n}: ${T.map((x, i) => x[0] + ' ' + U.pct(d.fr[i], 0)).join(', ')}"><span>${d.n}</span><span class="tira">${d.fr.map((x, i) => x < .004 ? '' : `<i style="flex:${x} 0 0;background:${T[i][1]};color:${T[i][2] ? '#0a3326' : '#fff'}">${x >= .085 ? U.pct(x, 0) : ''}</i>`).join('')}</span></button>`).join('') + '<div class="globo" id="e-globo" hidden></div>';
  }
  function globo(k) {
    const g = $('#e-globo'), b = $(`#e-filas [data-f="${k}"]`); if (!g || !b) return; const T = E.nodo === 0 ? ABRE : E.nodo === 4 ? RESP.slice(0, 2) : RESP, d = datos[k], m = d.ev.indexOf(Math.max(...d.ev));
    g.innerHTML = `<b>${d.n}</b><table>${T.map((x, i) => `<tr><td><i style="background:${x[1]}"></i>${x[0]}</td><td>${U.pct(d.fr[i], 0)}</td><td>${i === m ? 'Lo mejor' : d.pierde[i] < .05 ? 'Igual' : '−' + U.tantos(d.pierde[i])}</td></tr>`).join('')}</table>`;
    g.hidden = false; const alto = $('#e-filas').offsetHeight, y = b.offsetTop + b.offsetHeight + 4; g.style.top = (y + g.offsetHeight > alto + 40 ? b.offsetTop - g.offsetHeight - 4 : y) + 'px'; $$('.fila-e').forEach(x => x.classList.toggle('viva', x === b));
  }
  const fuera = () => { const g = $('#e-globo'); if (g) g.hidden = true; $$('.fila-e').forEach(x => x.classList.remove('viva')); };
  function mando() {
    $$('[data-lance]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.lance === E.K)); $$('[data-epos]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.epos === E.pos)); $('#e-sitl').hidden = SIT[E.K] < 2;
    $('#e-quien').textContent = E.K === 3 ? 'Quién más lleva juego' : 'Quién más lleva pares';
  }
  document.addEventListener('click', e => { const l = e.target.closest('[data-lance]'), p = e.target.closest('[data-epos]'); if (l) E.K = +l.dataset.lance; else if (p) E.pos = +p.dataset.epos; else return; mando(); pinta(); });
  $('#e-nodo').addEventListener('change', e => { E.nodo = +e.target.value; pinta(); }); $('#e-sit').addEventListener('change', e => { E.sit = e.target.value; pinta(); });
  for (const k of ['nos', 'ellos']) $('#e-' + k).addEventListener('input', e => { const v = parseInt(e.target.value, 10); if (v >= 0 && v <= 39) { E[k] = v; pinta(); } });
  const caja = $('#e-filas'); caja.addEventListener('pointerover', e => { const b = e.target.closest('[data-f]'); if (b && e.pointerType === 'mouse') globo(b.dataset.f); }); caja.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') fuera(); });
  caja.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) globo(b.dataset.f); }); caja.addEventListener('focusin', e => { const b = e.target.closest('[data-f]'); if (b && b.matches(':focus-visible')) globo(b.dataset.f); }); caja.addEventListener('focusout', fuera);
  mando(); pinta().then(U.salto);
})();
