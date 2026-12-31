/* Mus GTO. Utilidades comunes a todas las páginas */
(function (g) {
  'use strict';
  const PALO = { oros: 'o', copas: 'c', espadas: 'e', bastos: 'b' };
  document.querySelectorAll('[data-icono]').forEach(e => e.insertAdjacentHTML('afterbegin', Naipes.palo(PALO[e.dataset.icono])));
  document.querySelectorAll('[data-cartas]').forEach(e => { e.innerHTML = e.dataset.cartas.split(' ').map(c => c === 'x' ? Naipes.dorso() : Naipes.carta(parseInt(c, 10), c.slice(-1))).join(''); });

  const nf = d => new Intl.NumberFormat('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
  const n0 = nf(0), n1 = nf(1), n2 = nf(2);
  const U = {
    n0: x => n0.format(x), n1: x => n1.format(x), n2: x => n2.format(x),
    pct: (x, d = 1) => (d ? n1 : n0).format(x * 100) + '\u00a0%',
    POS: ['mano', 'segundo', 'tercero', 'postre'],
    // el tanteo como en la mesa: un oro hace de amarraco, que son cinco; las piedras, de una en una
    piedras(n) {
      const am = Math.floor(n / 5), pi = n % 5; let s = '';
      for (let i = 0; i < am; i++) s += Naipes.palo('o');
      const F = ['M3 8C3 4 6 2.500 9.500 3S16 6 15.500 9.500S11.500 14.500 8 14S3 12 3 8Z', 'M3.500 9C3 5.500 5 3.500 8.500 3S15 4.500 15.500 8S13 14 9.500 14.500S4 12.500 3.500 9Z'];
      for (let i = 0; i < pi; i++) s += `<svg width="17" height="17" viewBox="0 0 18 18" aria-hidden="true"><path d="${F[i % 2]}" fill="#cdc2a4" stroke="#1f1510" stroke-width="1.500"/><path d="M6 7C6.500 5.800 7.600 5.200 9 5.200" stroke="#f2e4c2" stroke-width="1.500" fill="none" stroke-linecap="round"/></svg>`;
      return `<span class="piedras" role="img" aria-label="${n} tantos">${s}</span>`;
    },
    // diferencia en tantos, en palabras; a partir de 5 ya no aporta nada afinar
    tantos(x) { x = Math.abs(x); const t = n1.format(x); return x > 5 ? 'más de 5 tantos' : t === '1,0' ? 'un tanto' : t + ' tantos'; },
    menos: x => x > 5 ? '−5 o más' : '−' + n1.format(x) + ' tantos',
    azar: n => Math.floor(Math.random() * n),
    baraja() { const b = []; for (const p of 'oceb') for (const n of [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]) b.push({ n, p }); return b; },
    reparte() { const b = U.baraja(), m = []; for (let i = 0; i < 4; i++) m.push(b.splice(U.azar(b.length), 1)[0]); return U.ordena(m); },
    fuerza: c => c.n === 3 ? 12.5 : c.n === 2 ? .5 : c.n,                       // el tres va con los reyes y el dos con los ases
    ordena: m => m.sort((a, b) => U.fuerza(b) - U.fuerza(a) || a.p.localeCompare(b.p)),
    rangos: m => m.map(c => Motor.rango(c.n)),
    carta: c => Naipes.carta(c.n, c.p),
    lista(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; },
    // "dos reyes, un caballo y un as"
    nombra(r) {
      const N = [['as', 'ases'], ['cuatro', 'cuatros'], ['cinco', 'cincos'], ['seis', 'seises'], ['siete', 'sietes'], ['sota', 'sotas'], ['caballo', 'caballos'], ['rey', 'reyes']], C = ['', 'un', 'dos', 'tres', 'cuatro'];
      const c = new Array(8).fill(0); r.forEach(x => c[x]++); const o = [];
      for (let k = 7; k >= 0; k--) if (c[k]) o.push((c[k] === 1 && k === 5 ? 'una' : C[c[k]]) + ' ' + N[k][c[k] > 1 ? 1 : 0]); return U.lista(o);
    },
    // con qué se corta y cuánto, en palabras
    conQue(h) { const f = Motor.rasgos(h), d = f.de === null ? '' : ['ases', 'cuatros', 'cincos', 'seises', 'sietes', 'sotas', 'caballos', 'reyes'][f.de]; return f.pts === 31 ? 'Con treinta y una' : f.pares === 'duples' ? 'Con duples' : f.pares === 'medias' ? `Con medias de ${d}` : f.juego && f.pares ? `Con juego y pareja de ${d}` : f.juego ? 'Con juego y sin pares' : f.pts === 30 ? `Con treinta al punto y ${f.pares ? `pareja de ${d}` : 'sin pares'}` : f.pares ? `Con pareja de ${d} y sin juego` : 'Sin pares ni juego'; },
    cuanto: c => c >= .97 ? 'se corta siempre' : c >= .8 ? 'se corta casi siempre' : c >= .6 ? 'lo normal es cortar' : c > .4 ? 'unas veces se corta y otras se da mus' : c > .2 ? 'lo normal es dar mus' : c > .03 ? 'se da mus casi siempre' : 'se da mus siempre',
    // al entrar con #sección, los gráficos se pintan después y mueven la página: se vuelve a colocar si nadie la ha tocado
    salto() { if (U.tocado || !location.hash) return; const e = document.getElementById(location.hash.slice(1)); if (e) e.scrollIntoView({ behavior: 'instant' }); },
    guarda(o, media) { try { localStorage.setItem(o, JSON.stringify(media)); } catch (e) { /* sin almacenamiento, no pasa nada */ } },
    lee(o) { try { return JSON.parse(localStorage.getItem(o)); } catch (e) { return null; } },
  };
  document.querySelectorAll('[data-piedras]').forEach(e => { e.innerHTML = U.piedras(+e.dataset.piedras); });
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => { U.tocado = true; }, { once: true, passive: true });
  g.U = U;
})(window);
