/* Mus GTO. Página de teoría: cuánto envidar y cómo contestar a cualquier envite. Cada consulta se resuelve en el momento */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], ORD = 99;
  const E = { K: 0, pos: 3, nos: 0, ellos: 0, sit: 'abre', n: 2, mas: '1', corta: -1, ronda: 0 }, SITIO = ['la mano', 'el segundo', 'el tercero', 'el postre'], AL = ['a la grande', 'a la chica', 'a pares', 'a juego', 'al punto'];
  const TINTA = c => c === 0 ? ['#d8c9a3', 1] : c < 0 ? ['#33528a'] : c === ORD ? ['#3d100a'] : c <= 3 ? ['#e6a78f', 1] : c <= 7 ? ['#c4553f'] : ['#8f2216'];
  // tipos de mano en cada lance, de mejor a peor. r: cartas de mayor a menor; f: rasgos
  const dos = x => r => r[0] === x && r[1] === x, GRUPO = [
    [['Tres reyes o más', r => r[2] === 7], ['Dos reyes y caballo', r => r[1] === 7 && r[2] === 6], ['Dos reyes y sota', r => r[1] === 7 && r[2] === 5], ['Dos reyes y 7, 6, 5 o 4', r => r[1] === 7 && r[2] > 0], ['Dos reyes y dos ases', r => r[1] === 7], ['Rey y caballo', r => r[0] === 7 && r[1] === 6], ['Rey y sota', r => r[0] === 7 && r[1] === 5], ['Rey y 7, 6, 5 o 4', r => r[0] === 7 && r[1] > 0], ['Rey y ases', r => r[0] === 7], ['Caballo la mayor', r => r[0] === 6], ['Sota la mayor', r => r[0] === 5], ['Siete o menos', () => true]],
    [['Tres ases o más', r => r[1] === 0], ['Dos ases y 4', r => r[2] === 0 && r[1] === 1], ['Dos ases y 5', r => r[2] === 0 && r[1] === 2], ['Dos ases y 6 o 7', r => r[2] === 0 && r[1] < 5], ['Dos ases y figuras', r => r[2] === 0], ['As y 4', r => r[3] === 0 && r[2] === 1], ['As y 5', r => r[3] === 0 && r[2] === 2], ['As y 6 o 7', r => r[3] === 0 && r[2] < 5], ['As y figuras', r => r[3] === 0], ['Cuatro la menor', r => r[3] === 1], ['Cinco la menor', r => r[3] === 2], ['Seis o más', () => true]],
    [['Duples con reyes', (r, f) => f.pares === 'duples' && f.de === 7], ['Duples de caballos o sotas', (r, f) => f.pares === 'duples' && f.de >= 5], ['Duples más bajos', (r, f) => f.pares === 'duples'], ['Medias de reyes', (r, f) => f.pares === 'medias' && f.de === 7], ['Medias de caballos a cuatros', (r, f) => f.pares === 'medias' && f.de > 0], ['Medias de ases', (r, f) => f.pares === 'medias'], ['Par de reyes', (r, f) => f.de === 7], ['Par de caballos', (r, f) => f.de === 6], ['Par de sotas', (r, f) => f.de === 5], ['Par de sietes a cuatros', (r, f) => f.de > 0], ['Par de ases', (r, f) => f.de === 0]],
    [31, 32, 40, 37, 36, 35, 34, 33].map(x => [String(x), (r, f) => f.pts === x]),
    [30, 29, 28, 27, 26, 25, 24].map(x => [String(x), (r, f) => f.pts === x]).concat([['23 a 21', (r, f) => f.pts > 20], ['20 o menos', () => true]])];
  const RAS = Motor.MANOS.map(Motor.rasgos), CLASE = GRUPO.map((G, K) => Motor.MANOS.map((h, k) => K === 2 && !RAS[k].pares || K === 3 && !RAS[k].juego || K === 4 && RAS[k].juego ? -1 : G.findIndex(g => g[1](h, RAS[k]))));
  let datos = [], cant = [], ocupado = false, otra = false;

  const nombre = (c, abre) => c === 0 ? abre ? 'Paso' : 'No quiero' : c < 0 ? 'Quiero' : c === ORD ? 'Órdago' : abre ? `Envido ${c}` : `${c} más`;
  function pregunta() { // qué hay que resolver
    const p = E.pos, on = E.K < 2 || E.K === 4 ? 15 : [[1], [1, 3], [1, 2], [1, 2, 3]][+E.mas].reduce((m, d) => m | 1 << (p + d) % 4, 1 << p), lejos = 40 - Math.max(E.nos, E.ellos) > 15, z = [2, 5, 10], s = lejos ? [5, 10] : [5, ORD], pasos = [], esta = q => on >> q & 1; let jug = -1;
    if (E.sit === 'abre') { if (!lejos) z.push(ORD); for (const q of Motor.antes(p)) if (esta(q)) pasos.push(0); }
    else { const n = E.sit === 'ordago' ? ORD : E.n, i = [1, 2, 3, 4].map(k => Motor.turno((Motor.turno(p) - k + 4) % 4)).find(q => (q - p) % 2 && esta(q)), uno = i % 2 ? 0 : 1; if (!z.includes(n)) z.push(n); if (!lejos && n !== ORD) z.push(ORD); if (n === ORD) jug = i; for (const q of Motor.antes(i)) if (esta(q)) pasos.push(0); pasos.push(n); if (uno !== p && esta(uno)) pasos.push(0); } // te envida el último contrario que habla antes que tú
    return { l: E.K, on, z, s, pasos, jug, corta: +E.corta, ronda: +E.ronda };
  }
  async function pinta() {
    if (ocupado) { otra = true; return; } ocupado = true; const caja = $('#e-filas'); $('#envidar').classList.add('piensa');
    try {
      do { otra = false; const somos = E.pos % 2 === 0, a = somos ? E.nos : E.ellos, b = somos ? E.ellos : E.nos, t = await Motor.tablas(a, b), r = await Motor.mesa('estudio', Object.assign({ a, b, t }, pregunta())); if (!otra) dibuja(r, caja); } while (otra);
    } catch (e) { $('#e-resumen').textContent = e.message + '. Recarga la página para intentarlo otra vez.'; }
    ocupado = false; $('#envidar').classList.remove('piensa');
  }
  function dibuja(r, caja) {
    const abre = E.sit === 'abre', ord = r.cant.map((c, i) => i).filter(i => abre || r.cant[i] !== undefined).sort((x, y) => (r.cant[x] < 0 ? .5 : r.cant[x]) - (r.cant[y] < 0 ? .5 : r.cant[y])); cant = ord.map(i => r.cant[i]);
    datos = GRUPO[E.K].map(([n], g) => { let w = 0; const fr = cant.map(() => 0), ev = cant.map(() => 0); CLASE[E.K].forEach((c, h) => { if (c !== g) return; const p = r.peso[h]; w += p; ord.forEach((i, k) => { fr[k] += p * r.fr[i][h]; ev[k] += p * r.ev[i][h]; }); }); if (!(w > 1e-9)) return null; const e = ev.map(x => x / w), m = Math.max(...e); return { n, w, fr: fr.map(x => x / w), ev: e, pierde: e.map(x => m - x) }; }).filter(Boolean);
    const W = datos.reduce((a, d) => a + d.w, 0), tot = cant.map((_, i) => datos.reduce((a, d) => a + d.w * d.fr[i], 0) / W), T = cant.map(c => [nombre(c, abre), ...TINTA(c)]), quien = `${E.nos === E.ellos ? `A ${E.nos} iguales` : `Con ${E.nos} a ${E.ellos}`}, ${SITIO[E.pos]}`, q = i => U.pct(tot[i], 0), dice = E.sit === 'ordago' ? 'un órdago' : `un envite de ${E.n}`;
    $('#e-resumen').innerHTML = abre ? `${quien} envida ${AL[E.K]} el <b>${U.pct(1 - tot[0], 0)}</b> de las veces que le toca hablar sin que nadie haya envidado${((v) => v.length ? ': ' + U.lista(v.map(([c, i], k) => `${c === ORD ? 'órdago' : c + (k ? '' : ' tantos')} el ${q(i)}`)) : '')(cant.map((c, i) => [c, i]).slice(1).filter(x => tot[x[1]] >= .005))}.` : `${quien} no quiere ${dice} ${AL[E.K]} el <b>${q(0)}</b> de las veces y lo quiere${cant.length > 2 ? ' sin más' : ''} el ${q(1)}${(v => v.length ? `; ${U.lista(v.map(([c, i]) => `${c === ORD ? 'echa un órdago' : `envida ${c} más`} el ${q(i)}`))}` : '')(cant.map((c, i) => [c, i]).slice(2).filter(x => tot[x[1]] >= .005))}.`;
    $('#e-claves').innerHTML = T.map(x => `<li><i style="background:${x[1]}"></i>${x[0]}</li>`).join('');
    caja.innerHTML = datos.map((d, k) => `<button class="fila-e" data-f="${k}" aria-label="${d.n}: ${T.map((x, i) => x[0] + ' ' + U.pct(d.fr[i], 0)).join(', ')}"><span>${d.n}</span><span class="tira">${d.fr.map((x, i) => x < .004 ? '' : `<i style="flex:${x} 0 0;background:${T[i][1]};color:${T[i][2] ? '#1f1510' : '#f7ecd0'}">${x >= .085 ? U.pct(x, 0) : ''}</i>`).join('')}</span></button>`).join('') + '<div class="globo" id="e-globo" hidden></div>';
  }
  function globo(k) {
    const g = $('#e-globo'), b = $(`#e-filas [data-f="${k}"]`); if (!g || !b) return; const abre = E.sit === 'abre', d = datos[k], m = d.ev.indexOf(Math.max(...d.ev));
    g.innerHTML = `<b>${d.n}</b><table>${cant.map((c, i) => `<tr><td><i style="background:${TINTA(c)[0]}"></i>${nombre(c, abre)}</td><td>${U.pct(d.fr[i], 0)}</td><td>${i === m ? 'Lo mejor' : d.pierde[i] < .05 ? 'Igual' : U.menos(d.pierde[i])}</td></tr>`).join('')}</table>`;
    g.hidden = false; const alto = $('#e-filas').offsetHeight, y = b.offsetTop + b.offsetHeight + 4; g.style.top = (y + g.offsetHeight > alto + 40 ? b.offsetTop - g.offsetHeight - 4 : y) + 'px'; $$('.fila-e').forEach(x => x.classList.toggle('viva', x === b));
  }
  const fuera = () => { const g = $('#e-globo'); if (g) g.hidden = true; $$('.fila-e').forEach(x => x.classList.remove('viva')); };
  function mando() {
    $$('[data-lance]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.lance === E.K)); $$('[data-epos]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.epos === E.pos)); $('#e-masl').hidden = E.K < 2 || E.K === 4; $('#e-nl').hidden = E.sit !== 'envidan';
    $('#e-quien').textContent = E.K === 3 ? 'Quién más lleva juego' : 'Quién más lleva pares';
  }
  document.addEventListener('click', e => { const l = e.target.closest('[data-lance]'), p = e.target.closest('[data-epos]'); if (l) E.K = +l.dataset.lance; else if (p) E.pos = +p.dataset.epos; else return; mando(); pinta(); });
  for (const [id, k] of [['#e-sit', 'sit'], ['#e-mas', 'mas'], ['#e-corta', 'corta'], ['#e-ronda', 'ronda']]) $(id).addEventListener('change', e => { E[k] = e.target.value; mando(); pinta(); });
  $('#e-n').addEventListener('input', e => { const v = parseInt(e.target.value, 10); if (v >= 2 && v <= 40) { E.n = v; pinta(); } }); for (const k of ['nos', 'ellos']) $('#e-' + k).addEventListener('input', e => { const v = parseInt(e.target.value, 10); if (v >= 0 && v <= 39) { E[k] = v; pinta(); } });
  const caja = $('#e-filas'); caja.addEventListener('pointerover', e => { const b = e.target.closest('[data-f]'); if (b && e.pointerType === 'mouse') globo(b.dataset.f); }); caja.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') fuera(); });
  caja.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) globo(b.dataset.f); }); caja.addEventListener('focusin', e => { const b = e.target.closest('[data-f]'); if (b && b.matches(':focus-visible')) globo(b.dataset.f); }); caja.addEventListener('focusout', fuera);
  // no se calcula hasta que la sección está cerca: así la página abre rápido
  mando(); const ob = new IntersectionObserver(v => { if (v.some(x => x.isIntersecting)) { ob.disconnect(); pinta().then(U.salto); } }, { rootMargin: '700px 0px' }); ob.observe($('#envidar'));
})();
