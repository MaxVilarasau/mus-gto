/* Mus GTO. El mazo: qué queda en él tras cada mus y cuánto cambia un descarte según las cartas que quedan */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), L = Motor.LETRA, NOM = ['Mano', 'Segundo', 'Tercero', 'Postre'], TINTA = ['#294d94', '#a3281a', '#6b93cd', '#e0835f'], CART = { '1': 0, '2': 0, A: 0, '4': 1, '5': 2, '6': 3, '7': 4, S: 5, C: 6, R: 7, '3': 7 };
  const PASOS = [[0, 24], ...Array.from({ length: 12 }, (_, i) => [1, 20 - i]), ...Array.from({ length: 9 }, (_, i) => [2, 8 - i])], AN = 760, AL = 330, X0 = 54, X1 = 676, Y0 = 34, Y1 = 262;
  const X = PASOS.map(([r], i) => X0 + 14 + (i + r * .9) * ((X1 - X0 - 28) / (PASOS.length - 1 + 1.8))), E = { h: [7, 6, 2, 1], a: null, b: null }; let t = null, D = null, C = null;
  const nombre = g => g.length ? g.slice().sort((x, y) => y - x).map(x => L[x]).join(' ') : 'Nada', num = x => (Math.abs(x) < .05 ? '0' : (x > 0 ? '+' : '−') + U.n1(Math.abs(x)));
  // qué hay en el mazo: con las primeras cartas, tras un mus, tras dos y al barajar lo tirado
  function hay() {
    const pide = e => t.pide[e].reduce((a, x) => a + x.reduce((s, y, i) => s + y * i, 0), 0), n1 = Math.round(24 - pide(0)), n2 = Math.round(24 - pide(0) - pide(2)), en = (r, n, nueva = false) => Motor.en(t, { r, n, nueva }).mazo;
    const F = [['Al empezar, 24 cartas', en(0, 24)], [`Tras un mus, ${n1}`, en(1, n1)], [`Tras dos mus, ${n2}`, en(2, n2)], ['Al barajar lo tirado', en(2, 24, true)]];
    $('#hay').innerHTML = F.map(([n, m]) => { const z = m.reduce((a, b) => a + b, 0), g = [['r', m[7]], ['f', m[6] + m[5]], ['b', m[1] + m[2] + m[3] + m[4]], ['a', m[0]]]; return `<span>${n}</span><div role="img" aria-label="Reyes ${U.pct(g[0][1] / z, 0)}, caballos y sotas ${U.pct(g[1][1] / z, 0)}, de siete a cuatro ${U.pct(g[2][1] / z, 0)}, ases ${U.pct(g[3][1] / z, 0)}">${g.map(([c, x]) => `<i class="${c}" style="flex:${(x / z).toFixed(4)}">${x / z > .05 ? U.pct(x / z, 0) : ''}</i>`).join('')}</div>`; }).join('');
  }
  function cuentas() { D = [0, 1, 2, 3].map(p => PASOS.map(([r, n]) => { const o = {}; for (const d of Motor.descartar(t, { r, n, nueva: false }, p, E.h).uni) o[d.clave] = d.ev; return o; })); }
  function opciones() { // de lo que se puede guardar, lo que en algún sitio y momento es de lo mejor
    const uni = Motor.descartes(E.h).filter(d => !d.rep), nota = uni.map(d => { let s = 0; D.forEach(S => S.forEach((o, i) => { const m = Math.max(...Object.values(o)); s += Math.max(0, 1 - (m - o[d.clave]) / u() / .6) * (i ? 1 : 6); })); return [d, s]; }).sort((a, b) => b[1] - a[1]);
    if (!uni.some(d => d.clave === E.a)) E.a = nota[0][0].clave; if (!uni.some(d => d.clave === E.b) || E.b === E.a) E.b = nota.find(x => x[0].clave !== E.a)[0].clave;
    for (const k of ['a', 'b']) { $('#m-' + k).innerHTML = nota.map(([d]) => `<option value="${d.clave}">${nombre(d.guarda)}</option>`).join(''); $('#m-' + k).value = E[k]; }
  }
  const u = () => Motor.tanto(0, 0), guarda = c => nombre(c ? c.split(',').map(Number) : []);
  function dibuja() {
    C = D.map(S => S.map(o => (o[E.a] - o[E.b]) / u())); const todo = C.flat(), top = Math.max(.7, Math.ceil(Math.max(...todo) * 10 + 1) / 10), bot = Math.min(-.7, Math.floor(Math.min(...todo) * 10 - 1) / 10), y = v => Y0 + (top - v) / (top - bot) * (Y1 - Y0), paso = top - bot > 6 ? 2 : top - bot > 2.6 ? 1 : .5; let s = '';
    s += `<rect x="${X0}" y="${y(.5).toFixed(1)}" width="${X1 - X0}" height="${(y(-.5) - y(.5)).toFixed(1)}" fill="#ebdebf"/>`; for (let v = Math.ceil(bot / paso) * paso; v <= top + 1e-9; v += paso) s += `<path d="M${X0} ${y(v).toFixed(1)}H${X1}" stroke="${Math.abs(v) < 1e-9 ? '#1f1510' : '#ddcda6'}"/><text x="${X0 - 9}" y="${(y(v) + 4.5).toFixed(1)}" text-anchor="end">${num(v)}</text>`;
    PASOS.forEach(([r, n], i) => { if (r && n % 2 && n !== 9) return; s += `<text x="${X[i].toFixed(1)}" y="${Y1 + 20}" text-anchor="middle">${n}</text>`; }); const g = r => { const k = PASOS.map((q, i) => q[0] === r ? X[i] : 0).filter(Boolean); return [k[0], k[k.length - 1]]; };
    [['Sin mus', 0], ['Un mus', 1], ['Dos mus', 2]].forEach(([n, r]) => { const [a, b] = g(r); s += `<text class="cap" x="${((a + b) / 2).toFixed(1)}" y="${Y1 + 44}" text-anchor="middle">${n}</text>`; if (r) s += `<path d="M${((a + g(r - 1)[1]) / 2).toFixed(1)} ${Y0 - 6}V${Y1 + 26}" stroke="#c4b186" stroke-dasharray="3 4"/>`; }); s += `<text x="${(X0 + X1) / 2}" y="${Y1 + 64}" text-anchor="middle">Cartas que quedan en el mazo</text>`;
    s += `<text x="${X0 + 6}" y="${Y0 - 14}">Más arriba, mejor guardar ${guarda(E.a)}</text><text x="${X0 + 6}" y="${Y1 - 8}">Más abajo, mejor guardar ${guarda(E.b)}</text>`;
    const fin = C.map((c, p) => ({ p, y: y(c[c.length - 1]) })).sort((a, b) => a.y - b.y); for (let i = 1; i < 4; i++) fin[i].y = Math.max(fin[i].y, fin[i - 1].y + 17); const sobra = fin[3].y - (Y1 + 6); if (sobra > 0) for (let i = 3; i >= 0; i--) fin[i].y = Math.min(fin[i].y, Y1 + 6 - (3 - i) * 17);
    C.forEach((c, p) => { let d = '', antes = -1; c.forEach((v, i) => { d += `${PASOS[i][0] === antes ? 'L' : 'M'}${X[i].toFixed(1)} ${y(v).toFixed(1)}`; antes = PASOS[i][0]; }); s += `<path d="${d}" fill="none" stroke="${TINTA[p]}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X[0].toFixed(1)}" cy="${y(c[0]).toFixed(1)}" r="4.5" fill="${TINTA[p]}" stroke="#f6ebd1" stroke-width="2"/>`; const f = fin.find(z => z.p === p); s += `<circle cx="${X1 + 12}" cy="${f.y.toFixed(1)}" r="4.5" fill="${TINTA[p]}"/><text class="ser" x="${X1 + 22}" y="${(f.y + 4.8).toFixed(1)}" style="fill:var(--tinta)">${NOM[p]}</text>`; });
    $('#curvas').innerHTML = `<svg viewBox="0 0 ${AN} ${AL}" role="img" aria-label="Ventaja en tantos de guardar ${guarda(E.a)} frente a ${guarda(E.b)}, según las cartas que quedan en el mazo y el sitio">${s}<path id="guia" d="" stroke="#1f1510" stroke-width="1" pointer-events="none"/><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="transparent"/></svg><div class="lee" hidden></div>`;
    $('#m-lee').innerHTML = resumen();
  }
  function resumen() { // en qué momento cambia cada sitio. Por debajo de una décima no se cuenta
    const va = (v, k) => k ? `${v} ${guarda(k)}` : v === 'guarda' ? 'tira las cuatro' : v + ' tirar las cuatro', cu = (n, y) => n > 1 ? `quedan ${n}${y || ''}` : n ? 'queda una' : 'no queda ninguna';
    return C.map((c, p) => { const T = []; c.forEach((v, i) => { if (Math.abs(v) < .1) return; const k = v > 0 ? E.a : E.b, z = T[T.length - 1]; if (z && z.k === k) z.fin = PASOS[i][1]; else T.push({ k, ini: PASOS[i][1], fin: PASOS[i][1] }); });
      const quien = ['La mano', 'El segundo', 'El tercero', 'El postre'][p], [a, b, d] = T; if (!T.length) return `A${p ? 'l ' + NOM[p].toLowerCase() : ' la mano'} le da igual.`; if (T.length > 3) return `${quien} va cambiando según lo que quede.`;
      if (T.length === 1) return `${quien} ${va('guarda', a.k)} siempre.`; if (T.length === 2) return `${quien} ${va('guarda', a.k)} y ${va('pasa a', b.k)} cuando ${cu(b.ini, b.ini > 1 ? ' cartas o menos' : '')}.`;
      return `${quien} ${va('guarda', a.k)}, ${va('pasa a', b.k)} cuando ${b.ini === b.fin ? cu(b.ini, ' cartas') : `quedan de ${b.ini} a ${b.fin} cartas`} y ${va('vuelve a', d.k)} con ${d.ini > 1 ? d.ini + ' o menos' : d.ini ? 'una o ninguna' : 'el mazo vacío'}.`; }).join(' ');
  }
  function todo() { cuentas(); opciones(); dibuja(); }
  if (!$('#curvas')) return; Motor.cargar().then(() => Motor.tablas(0, 0)).then(x => {
    t = x; hay(); todo(); U.salto();
    $('#m-mano').addEventListener('input', e => { const r = [...e.target.value.toUpperCase()].filter(c => c in CART).map(c => CART[c]); if (r.length === 4) { E.h = r.sort((a, b) => b - a); E.a = E.b = null; todo(); } });
    for (const k of ['a', 'b']) $('#m-' + k).addEventListener('change', e => { const otro = k === 'a' ? 'b' : 'a'; if (E[otro] === e.target.value) E[otro] = E[k]; E[k] = e.target.value; for (const z of ['a', 'b']) $('#m-' + z).value = E[z]; dibuja(); });
    const c = $('#curvas'); c.addEventListener('pointermove', e => { const s = c.querySelector('svg').getBoundingClientRect(), x = (e.clientX - s.left) / s.width * AN, l = c.querySelector('.lee'); if (x < X0 - 8 || x > X1 + 8) { l.hidden = true; $('#guia').setAttribute('d', ''); return; } let i = 0; X.forEach((v, k) => { if (Math.abs(v - x) < Math.abs(X[i] - x)) i = k; }); $('#guia').setAttribute('d', `M${X[i]} ${Y0}V${Y1}`); l.hidden = false; l.innerHTML = `<b>${['Sin mus', 'Un mus', 'Dos mus'][PASOS[i][0]]}, quedan ${PASOS[i][1]}</b>${C.map((v, p) => `<span>${NOM[p]}<span>${num(v[i])}</span></span>`).join('')}`; const w = l.offsetWidth, px = X[i] / AN * s.width; l.style.left = (px + 16 + w > s.width ? px - w - 16 : px + 16) + 'px'; });
    c.addEventListener('pointerleave', () => { const l = c.querySelector('.lee'); if (l) { l.hidden = true; $('#guia').setAttribute('d', ''); } });
  }).catch(() => { $('#curvas').textContent = 'No se han podido cargar los datos. Recarga la página para intentarlo otra vez.'; });
})();
