/* Mus GTO. Entrenador: una mano entera contra el modelo. Puntúa el corte, el descarte y cada envite.
   La mesa se ve desde arriba y el turno corre hacia la derecha. El mazo está a la izquierda de la mano, y se lleva la cuenta de lo que queda en él. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), R = { tab: $('#tablero'), mano: $('#mano'), acc: $('#acciones'), sit: $('#situacion'), res: $('#resultado'), ini: $('#inicio'), tan: $('#tanteo'), mar: $('#marcha'), ver: $('#veredicto'), mon: $('#monte') };
  const NOMBRE = ['Mano', 'Segundo', 'Tercero', 'Postre'], LANCE = ['Grande', 'Chica', 'Pares', 'Juego', 'Punto'], AL = ['a la grande', 'a la chica', 'a pares', 'a juego', 'al punto'], ORD = 99;
  const PAL = { optimo: 'Perfecto', bien: 'Bien', flojo: 'Flojo', error: 'Error' }, CIFRA = ['cero', 'una', 'dos', 'tres', 'cuatro'], MUS = ['', 'un mus', 'dos mus', 'tres mus'];
  const RANGO = { principio: [0, 14], mitad: [12, 28], final: [28, 39], apretado: [35, 39] }, estrecha = matchMedia('(max-width: 1200px)'), quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const CERO = { manos: 0, dec: 0, suma: 0, buenas: 0 }, SES = 'mus-gto-sesion-3', rapido = () => quieto.matches || window.__rapido;
  let S = null, vez = 0, fase = 'carga', tira = 0, resuelve = null, fuerza = null, ses = Object.assign({}, CERO, U.lee(SES) || {}), pref = Object.assign({ modo: '', pos: '', marcador: '', van: '', dudosas: false }, U.lee('mus-gto-pref') || {});

  // --- ritmo: cada mano nueva deja colgada la anterior
  const nunca = () => new Promise(() => {}), pide = () => new Promise(r => { resuelve = r; }), minus = t => t.replace(/^(El|La|Tu)\b/, x => x.toLowerCase()), mayus = t => t[0].toUpperCase() + t.slice(1);
  async function espera(ms, yo) { await new Promise(r => setTimeout(r, rapido() ? 0 : ms)); if (yo !== vez) await nunca(); }
  async function sigue(texto, yo, otra) { fase = 'seguir'; R.acc.innerHTML = `<button class="boton" data-a="seguir">${texto}</button>${otra ? '<button class="boton linea" data-a="nueva">Siguiente mano</button>' : ''}`; if (!estrecha.matches) R.acc.firstChild.focus({ preventScroll: true }); await pide(); if (yo !== vez) await nunca(); fase = 'espera'; R.acc.innerHTML = ''; }
  async function motor(op, x, yo, aviso) { // el obrero hace las cuentas; si tarda, se dice
    const t = aviso && setTimeout(() => { if (yo === vez) R.acc.innerHTML = `<p class="pensando">${aviso}</p>`; }, 350); try { const r = await Motor.mesa(op, x); if (yo !== vez) await nunca(); return r; } finally { if (t) { clearTimeout(t); if (yo === vez && R.acc.querySelector('.pensando')) R.acc.innerHTML = ''; } }
  }
  const obrero = (op, x) => { const r = Motor.mesa(op, x); r.catch(() => {}); return r; };

  // --- quién es quién
  const mio = p => p % 2 === S.pos % 2, LADO = ['#yo', '#der', '#arriba', '#izq'], silla = p => $(LADO[(p - S.pos + 4) % 4]), par = p => p % 2 === 0;
  const quien = p => p === S.pos ? 'Tú' : (p - S.pos + 4) % 4 === 2 ? 'Tu compañero' : S.sinmano ? `El que habla ${['primero', 'segundo', 'tercero', 'cuarto'][p]}` : p ? `El ${NOMBRE[p].toLowerCase()}` : 'La mano';
  const lado = () => ['', 'el de tu derecha', 'tu compañero', 'el de tu izquierda'][(S.cortador - S.pos + 4) % 4], tantos = () => par(S.pos) ? [S.n, S.e] : [S.e, S.n]; // tantos de la pareja mano y de la otra
  const rangosDe = p => U.rangos(S.m[p]), idDe = p => Motor.id(rangosDe(p)), cuantas = m => [0, 1, 2, 3].filter(i => m >> i & 1).length, cartasN = n => `${CIFRA[n]} carta${n > 1 ? 's' : ''}`, quedan = n => n > 1 ? `quedan ${n} cartas en el mazo` : n ? 'queda una carta en el mazo' : 'no queda ninguna carta en el mazo';
  const valora = (p, m) => Motor.valorar(S.t, S.s, p, U.rangos(m), ...(mio(p) ? [S.nos, S.ellos] : [S.ellos, S.nos]), p === S.pos ? S.vi : null);
  function marcador() {
    if (pref.marcador === 'primera') return [0, 0]; const r = RANGO[pref.marcador] || [0, 39], x = () => r[0] + U.azar(r[1] - r[0] + 1);
    if (pref.marcador) return [x(), x()]; let a, b; do { a = x(); b = x(); } while (Math.abs(a - b) > 22); return [a, b]; // sin partidas ya decididas
  }

  // --- lo que se ve en la mesa
  function di(p, t, clase = '', antes = '') { const e = silla(p).querySelector('.dice'); e.className = 'dice ' + clase; e.innerHTML = t ? `${antes}<span>${t}</span>` : ''; if (t) { void e.offsetWidth; e.classList.add('sale'); } }
  const calla = () => document.querySelectorAll('.dice').forEach(e => { e.className = 'dice'; e.innerHTML = ''; });
  function habla(p) { document.querySelectorAll('.habla').forEach(e => e.classList.remove('habla')); if (p >= 0) silla(p).classList.add('habla'); }
  async function piensa(p, ms, yo) { habla(p); if (!rapido()) { const e = silla(p).querySelector('.dice'); e.className = 'dice piensa'; e.innerHTML = '<i></i><i></i><i></i>'; } await espera(ms, yo); }
  const mini = n => `<span class="naipes">${Naipes.dorso().repeat(n)}</span>`, tarjetas = n => `<span class="pidio" role="img" aria-label="Pidió ${CIFRA[n]}">Pidió${'<i></i>'.repeat(n)}</span>`;
  function sitio(d) {
    const p = (S.pos + d) % 4, e = $(LADO[d]), n = S.piden && S.piden[p], es = p === 0 && !S.sinmano;
    e.querySelector('.quien').innerHTML = `<span class="placa${es ? ' es-mano' : ''}"><i>${p + 1}</i>${S.sinmano ? ['Habla primero', 'Segundo', 'Tercero', 'Cuarto'][p] : NOMBRE[p]}</span><small>${['Tú', 'Contrario', 'Tu compañero', 'Contrario'][d]}</small>${d && S.vistas ? fichas(rangosDe(p)) : n ? tarjetas(n) : ''}`;
    if (d) { e.querySelector('.cs').innerHTML = S.vistas ? S.m[p].map(c => `<i>${U.carta(c)}</i>`).join('') : `<i>${Naipes.dorso()}</i>`.repeat(S.m[p].length); e.classList.toggle('vistas', !!S.vistas); }
  }
  const sillas = () => [0, 1, 2, 3].forEach(sitio);
  const cartas = (clase, libre) => { R.mano.className = 'mano4 ' + clase; R.mano.innerHTML = S.m[S.pos].map((c, i) => `<button class="carta" data-c="${i}" aria-pressed="false"${libre ? '' : ' disabled'}>${U.carta(c)}</button>`).join(''); if (clase === 'reparte') rumbo(R.mano); };
  function rumbo(e) { const m = R.mon.querySelector('.mazo'); if (!m) return; const a = m.getBoundingClientRect(), b = e.getBoundingClientRect(); e.style.setProperty('--dx', Math.round(a.left + a.width / 2 - b.left - b.width / 2) + 'px'); e.style.setProperty('--dy', Math.round(a.top + a.height / 2 - b.top - b.height / 2) + 'px'); }
  // el mazo, siempre a la izquierda de la mano: entre ella y quien reparte
  function monte() {
    const n = S.mazo.length, m = S.tirado.length, borde = Array.from({ length: Math.ceil(n / 2) }, (_, i) => `${((i + 1) * .9).toFixed(1)}px ${((i + 1) * .9).toFixed(1)}px 0 ${i % 2 ? '#f0e2bf' : '#b39c6c'}`).concat('4px 8px 14px rgba(0,0,0,.4)').join(',');
    R.mon.className = 'monte ' + (R.tab.dataset.mazo = ['so', 'se', 'ne', 'no'][(4 - S.pos) % 4]); R.mon.setAttribute('aria-label', `${mayus(quedan(n))}${m ? ` y hay ${m} tiradas` : ''}`);
    R.mon.innerHTML = `<div class="mazo${n ? '' : ' vacio'}">${n ? Naipes.dorso().replace('<img ', `<img style="box-shadow:${borde}" `) : ''}</div><div class="tirado">${Array.from({ length: Math.min(8, Math.ceil(m / 2)) }, (_, i) => Naipes.dorso().replace('<img ', `<img style="transform:translate(${[0, 5, -4, 7, 2, -6, 4, -2][i]}px,${[3, -2, 5, 1, -4, 2, 6, 0][i]}px) rotate(${[8, -17, 31, -6, 19, -34, 3, 24][i]}deg)" `)).join('')}</div><p class="${n < 8 ? 'poco' : ''}">${n === 1 ? 'Queda' : 'Quedan'}<b>${n}</b></p><p>${m ? `Tiradas<b>${m}</b>` : ''}</p>`;
  }
  const cartasDe = p => { if (p === S.pos) return R.mano; const e = silla(p).querySelector('.cs'); return e; };
  // unas cartas boca abajo de un sitio a otro
  async function vuela(de, a, n, yo, ms = 270) {
    if (!n || rapido() || document.hidden || !de || !a) return; const T = R.tab.getBoundingClientRect(), A = de.getBoundingClientRect(), B = a.getBoundingClientRect(), w = Math.min(62, Math.max(30, Math.min(A.width, A.height))), x = A.left + A.width / 2 - T.left - w / 2, y = A.top + A.height / 2 - T.top - w * .82, u = B.left + B.width / 2 - T.left - w / 2 - x, v = B.top + B.height / 2 - T.top - w * .82 - y;
    await Promise.all(Array.from({ length: n }, (_, i) => new Promise(r => { const e = document.createElement('div'); e.className = 'vuelo'; e.style.cssText = `left:${x}px;top:${y}px;width:${w}px`; e.innerHTML = Naipes.dorso(); R.tab.append(e); const f = () => { e.remove(); r(); }; e.animate([{ transform: 'rotate(-8deg)' }, { transform: `translate(${u + (i - (n - 1) / 2) * 16}px,${v}px) rotate(${(i - 1) * 8}deg)` }], { duration: ms, delay: i * 50, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' }).onfinish = f; setTimeout(f, ms + i * 50 + 200); }))); if (yo !== vez) await nunca();
  }
  function tanteo() { const x = (n, t) => `<div class="par"><span class="num">${n}</span><span class="nombre">${t}${n >= 36 && n < 40 ? '<em>Dentro</em>' : ''}</span>${U.piedras(n)}</div>`; R.tan.innerHTML = x(S.n, 'Nosotros') + x(S.e, 'Ellos'); }
  function marcha(nuevo = -1) { // los cuatro lances: lo que hay en juego y cómo ha quedado cada uno
    R.tab.classList.toggle('en-mus', !S.res); const n = ['Grande', 'Chica', 'Pares', S.punto && S.dicho ? 'Punto' : 'Juego'];
    R.mar.innerHTML = n.map((t, i) => {
      const r = S.res && S.res[i], f = S.fin && S.fin[i], a = !!S.res && i === S.ahora, q = a && S.puesto, ord = '<span class="gordo">Órdago</span>'; let pz = '', tx = '', cl = '';
      if (f) { cl = f.lado ? 'nos' : 'ellos'; pz = f.ord ? ord : U.piedras(f.n); tx = f.ord ? (f.lado ? 'Lo ganáis' : 'Lo ganan') : `<span class="ancho">${f.n} para </span>${f.lado ? 'vosotros' : 'ellos'}<span class="movil"> ${f.n}</span>`; } else if (r) { pz = r.ord ? ord : r.si ? U.piedras(r.si) : r.no !== undefined ? U.piedras(r.n) : ''; tx = r.txt; }
      else if (q) { pz = q.ord ? ord : U.piedras(q.n); tx = q.lado ? 'Envidáis' : 'Envidan'; } else if (a) tx = 'Se habla';
      return `<li class="${cl}"${a ? ' aria-current="step"' : ''}><b>${t}</b><span class="pz"${i === nuevo ? '' : ' style="--q:0"'}>${i === nuevo ? pz : pz.replace('class="piedras"', 'class="piedras" style="animation:none"')}</span><span class="t">${tx}</span></li>`;
    }).join('');
  }

  // --- el mazo
  const saca = n => { const o = []; while (o.length < n) { if (!S.mazo.length) { S.mazo = S.tirado; S.tirado = []; S.vi.fill(0); } o.push(S.mazo.splice(U.azar(S.mazo.length), 1)[0]); } return o; };
  const reparte = () => { S.mazo = U.baraja(); S.tirado = []; S.vi = new Array(8).fill(0); S.s = Motor.sit(0); S.piden = null; S.m = [0, 1, 2, 3].map(() => U.ordena(saca(4))); };
  function echa(p, mask) { const va = S.m[p].filter((_, i) => mask >> i & 1); S.tirado.push(...va); S.m[p] = S.m[p].filter((_, i) => !(mask >> i & 1)); if (p === S.pos) va.forEach(c => { S.vi[Motor.rango(c.n)]++; }); }
  const corta = p => Math.random() >= Motor.en(S.t, S.s).mu[p * 330 + idDe(p)];
  function eligeTirar(p) { const d = Motor.descartar(S.t, S.s, p, rangosDe(p)).uni; let u = Math.random(), i = 0; while (i < d.length - 1 && u >= d[i].w) u -= d[i++].w; return d[i].mask; }
  // un mus entero sin enseñarlo, con todos jugando como el modelo
  function calladito() { const M = [0, 1, 2, 3].map(eligeTirar), n = M.map(cuantas); for (const p of [3, 2, 1, 0]) echa(p, M[p]); for (let p = 0; p < 4; p++) S.m[p] = U.ordena(S.m[p].concat(saca(n[p]))); S.s = Motor.sigue(S.s, n.reduce((a, b) => a + b, 0)); S.piden = n; return n; }
  const alObrero = L => { obrero('mesa', { a: S.t.a, b: S.t.b, t: S.t }); for (const n of L) { for (let p = 0; p < 4; p++) obrero('da', { p }); S.ultima = obrero('descarta', { n }); } };

  // --- una mano
  async function nueva() {
    const yo = ++vez; fase = 'carga'; tira = 0; resuelve = null; R.tab.classList.remove('final'); R.tab.querySelectorAll('.vuelo').forEach(e => e.remove()); const [nos, ellos] = marcador(), corrido = pref.marcador === 'primera', pos = pref.pos === '' ? U.azar(4) : +pref.pos;
    try {
      const t = await Motor.tablas(par(pos) ? nos : ellos, par(pos) ? ellos : nos, corrido); if (!fuerza) fuerza = new Uint8Array(await (await fetch('assets/datos/fuerza.bin')).arrayBuffer()); if (yo !== vez) return;
      S = { t, s: Motor.sit(0), pos, nos, ellos, corrido, sinmano: corrido, n: nos, e: ellos, notas: [], res: null, m: [], mazo: [], tirado: [], piden: null, cortador: -1 };
      R.ver.innerHTML = ''; R.res.hidden = true; R.ini.hidden = false; R.res.innerHTML = ''; R.acc.innerHTML = ''; calla(); marcha(); tanteo(); sesion();
      if (pref.modo === 'envites') await soloEnvites(yo); else { await corte(yo); if (pref.modo === 'corte') return fin(yo); }
      await lances(yo); fin(yo);
    } catch (e) { if (yo !== vez) return; fase = 'carga'; R.sit.innerHTML = `${e.message}. Comprueba la conexión y vuelve a intentarlo.`; R.acc.innerHTML = '<button class="boton blanco" data-a="nueva">Reintentar</button>'; }
  }
  const dudosa = v => { const x = Math.abs(v.tantos); return x > .15 && x < 1.2; };
  async function corte(yo) {
    // se busca un reparto que sirva: que hayan dado mus los que toque y que te llegue el turno
    const van = +pref.van || 0, forzado = pref.modo === 'corte' || pref.dudosas || van; let k = 0, L, vale; do { k++; reparte(); L = []; vale = true; while (vale && L.length < van) { vale = ![0, 1, 2, 3].some(corta); if (vale) L.push(calladito()); } if (vale && forzado) vale = ![0, 1, 2, 3].some(p => p < S.pos && corta(p)); if (vale && pref.dudosas && k < 700) vale = dudosa(valora(S.pos, S.m[S.pos])); } while (!vale && k < 4000);
    alObrero(L); let primera = true; monte(); sillas(); cartas('reparte'); [1, 2, 3].forEach(d => { const e = $(LADO[d]); e.classList.add('reparte'); rumbo(e.querySelector('.cs')); }); R.sit.innerHTML = ''; if (L.length) { S.dice = await S.ultima; if (yo !== vez) await nunca(); S.pista = pista(S.piden); panel(true); } await espera(460, yo); document.querySelectorAll('.sitio.reparte').forEach(e => e.classList.remove('reparte'));
    for (; ;) {
      for (let p = 0; p < 4; p++) {
        if (p !== S.pos) { await piensa(p, 300, yo); if (!(forzado && primera && p < S.pos) && corta(p)) { di(p, 'Corto', 'corto'); return ajeno(p, yo); } di(p, 'Mus', 'mus'); obrero('da', { p }); await espera(p < S.pos ? 170 : 260, yo); continue; }
        habla(p); const r = S.s.r, antes = ['Hablas primero', 'La mano ha dado mus', 'Los dos anteriores han dado mus', 'Los otros tres han dado mus'][p].replace('La mano', S.sinmano ? 'El primero' : 'La mano'), h = idDe(p), vivo = r ? obrero('corte', { p, h, tras: Motor.descartar(S.t, S.s, p, rangosDe(p), S.vi).mejor.ev }) : null;
        R.sit.innerHTML = `<b>¿Mus o cortas?</b> ${antes}${r ? `. ${r === 1 ? 'Va un mus' : `Van ${MUS[r] || r + ' mus'}`} y ${quedan(S.s.n)}` : ''}.${S.sinmano ? ' En la primera mano de la partida es mano quien corta.' : ''}`;
        R.acc.innerHTML = '<button class="boton az dicho" data-a="mus">Mus</button><button class="boton ro dicho" data-a="corto">Corto</button>'; fase = 'corte'; if (estrecha.matches) R.ver.innerHTML = ''; const a = await pide(); if (yo !== vez) await nunca(); fase = 'espera'; R.acc.innerHTML = '';
        S.v = valora(p, S.m[p]); if (vivo) { const x = await espero(vivo, yo); S.v.cortar = x.cortar; S.v.mus = x.mus; S.v.dif = x.cortar - x.mus; S.v.tantos = S.v.dif / S.v.tanto; } S.vs = S.s; di(p, a === 'corto' ? 'Corto' : 'Mus', a === 'corto' ? 'corto' : 'mus');
        if (a === 'corto') { habla(-1); resultadoCorte(true); obrero('corta', { p }); manoDe(p); R.sit.innerHTML = S.eraCorrido ? '<b>Has cortado</b>, así que eres mano.' : '<b>Has cortado.</b> Se juega con estas cartas.'; if (pref.modo !== 'corte') await sigue('Jugar los lances', yo); return; }
        S.pend = true; obrero('da', { p }); if (p < 3) R.sit.innerHTML = 'Das mus. Hablan los que quedan.'; await espera(260, yo);
      }
      primera = false; await tirar(yo); if (S.s.r > 12) return ajeno((S.pos + 1) % 4, yo);
    }
  }
  const espero = async (v, yo) => { const t = setTimeout(() => { if (yo === vez) R.acc.innerHTML = '<p class="pensando">Haciendo las cuentas con lo que ha pedido cada uno…</p>'; }, 300); try { const x = await v; if (yo !== vez) await nunca(); return x; } finally { clearTimeout(t); if (yo === vez) R.acc.innerHTML = ''; } };
  // corta otro: si ya habías dado mus, se te evalúa ahora
  async function ajeno(p, yo) {
    obrero('corta', { p }); const hab = S.pend; S.pend = false; if (hab) resultadoCorte(false, true); const q = minus(quien(p)); await espera(500, yo); manoDe(p); habla(-1);
    R.sit.innerHTML = S.eraCorrido ? `<b>Corta ${lado()}</b>, que pasa a ser mano. Tú eres ${NOMBRE[S.pos].toLowerCase()}.` : `<b>Corta ${q}.</b> ${hab ? 'Te quedas con las cartas que llevabas.' : S.s.r ? 'Se juega con las cartas nuevas.' : 'No llegas a hablar.'}`; if (pref.modo !== 'corte') await sigue('Jugar los lances', yo);
  }
  // los cuatro han dado mus. Se tira primero quien reparte y el último es la mano; luego se sirve de una vez a cada uno, empezando por la mano
  async function tirar(yo) {
    const M = [], n = [0, 0, 0, 0], N = S.mazo.length; calla(); S.piden = null; sillas(); R.sit.innerHTML = '<b>Hay mus.</b> Se tira primero el postre y el último es la mano.'.replace(/Se tira.*/, x => S.sinmano ? '' : x);
    for (const p of [3, 2, 1, 0]) {
      if (p !== S.pos) { await piensa(p, 260, yo); M[p] = eligeTirar(p); } else {
        habla(p); fase = 'descarte'; tira = 0; const antes = ['', 'a la mano', 'a la mano y al segundo', 'a los otros tres'][p].replace('la mano', S.sinmano ? 'l primero' : 'la mano'); R.sit.innerHTML = `<b>Toca las cartas que quieres tirar.</b> ${N < 24 ? `${mayus(quedan(N))}${antes && N < 15 && N ? ` y se sirve antes ${antes.replace('a l primero', 'al primero')}` : ''}.` : 'Al menos una.'}`;
        cartas('eligiendo', true); boton(); await pide(); if (yo !== vez) await nunca(); fase = 'espera'; M[p] = tira; S.pend = false; resultadoCorte(false); R.mano.querySelectorAll('.carta').forEach(b => { b.disabled = true; });
        di(p, mayus(CIFRA[cuantas(tira)]), 'pide', mini(cuantas(tira))); await sigue('Recibir las cartas', yo, pref.modo === 'corte'); R.ver.innerHTML = '';
      }
      n[p] = cuantas(M[p]); if (p !== S.pos) di(p, mayus(CIFRA[n[p]]), 'pide', mini(n[p])); const de = p === S.pos ? R.mano : silla(p).querySelector('.cs'); echa(p, M[p]); if (p === S.pos) cartas(''); else sitio((p - S.pos + 4) % 4); await vuela(de, R.mon.querySelector('.tirado'), n[p], yo, 220); monte();
    }
    const dice = obrero('descarta', { n }); R.sit.innerHTML = `Se sirve${S.sinmano ? '' : ' empezando por la mano'}. ${N >= n[0] + n[1] + n[2] + n[3] ? '' : 'No llega el mazo para todos.'}`;
    for (let p = 0; p < 4; p++) { habla(p); for (let f = n[p]; f > 0;) { if (!S.mazo.length) { R.sit.innerHTML = '<b>Se ha acabado el mazo.</b> Se baraja todo lo que se ha tirado y se sigue sirviendo.'; await espera(1100, yo); await vuela(R.mon.querySelector('.tirado'), R.mon.querySelector('.mazo'), 4, yo, 260); S.mazo = S.tirado; S.tirado = []; S.vi.fill(0); monte(); await espera(500, yo); } const q = Math.min(f, S.mazo.length); f -= q; const va = saca(q), de = R.mon.querySelector('.mazo'); monte(); await vuela(de, p === S.pos ? R.mano : silla(p).querySelector('.cs'), q, yo, 230); S.m[p] = U.ordena(S.m[p].concat(va)); if (p === S.pos) cartas(''); else sitio((p - S.pos + 4) % 4); } }
    S.s = Motor.sigue(S.s, n[0] + n[1] + n[2] + n[3]); S.piden = n; sillas(); habla(-1); const x = [0, 1, 2, 3].filter(p => p !== S.pos).map(p => `${minus(quien(p))} ${CIFRA[n[p]]}`); R.sit.innerHTML = `Cartas nuevas. ${mayus(U.lista(x))}. ${mayus(quedan(S.mazo.length))}.`;
    S.dice = await dice; if (yo !== vez) await nunca(); S.pista = pista(n); panel(true); await espera(900, yo); calla();
  }
  const pista = n => `<h3>Lo que dicen sus descartes</h3><table class="pista"><tr><th></th><th>Pares</th><th>Juego</th><th>31</th></tr>${[1, 2, 3].map(d => (S.pos + d) % 4).map(p => `<tr><td>${quien(p)}, ${CIFRA[n[p]]}</td><td>${U.pct(S.dice[p].pares, 0)}</td><td>${U.pct(S.dice[p].juego, 0)}</td><td>${U.pct(S.dice[p].una, 0)}</td></tr>`).join('')}</table>`;
  // en la primera mano de la partida, quien corta pasa a ser mano (art. 6)
  function manoDe(p) { S.cortador = p; if (!S.corrido || !S.sinmano) return; const g = a => a && [0, 1, 2, 3].map(k => a[(p + k) % 4]); S.m = g(S.m); S.piden = g(S.piden); S.pos = (S.pos - p + 4) % 4; S.cortador = 0; S.sinmano = false; S.eraCorrido = true; obrero('gira', { c: p }); sillas(); monte(); }
  async function soloEnvites(yo) { // el modelo juega el mus por ti
    const van = +pref.van || 0; let c, L; do { reparte(); L = []; for (c = -1; c < 0;) { for (let p = 0; p < 4 && c < 0; p++) if (corta(p) || L.length > 6 && p === 3) c = p; if (c < 0) L.push(calladito()); } } while (L.length < van); alObrero(L); for (let p = 0; p < c; p++) obrero('da', { p }); obrero('corta', { p: c }); manoDe(c);
    monte(); sillas(); cartas('reparte'); di(S.cortador, 'Corto', 'corto'); R.sit.innerHTML = `<b>Eres ${NOMBRE[S.pos].toLowerCase()}.</b> ${S.cortador === S.pos ? 'Has cortado y se juega.' : S.eraCorrido ? `Ha cortado ${lado()}.` : `Ha cortado ${minus(quien(S.cortador))}.`}${L.length ? ` Antes ha habido ${MUS[L.length] || L.length + ' mus'}.` : ''}`; if (L.length) { S.dice = await S.ultima; if (yo !== vez) await nunca(); S.pista = pista(S.piden); panel(true); } await espera(1200, yo);
  }

  // --- los lances
  const FUERZA = [h => h[0] * 512 + h[1] * 64 + h[2] * 8 + h[3], h => 4095 - (h[3] * 512 + h[2] * 64 + h[1] * 8 + h[0]), (h, f) => f.pares === 'duples' ? 200 + f.de * 8 + f.de2 : f.pares === 'medias' ? 100 + f.de : 1 + f.de, (h, f) => 99 - [31, 32, 40, 37, 36, 35, 34, 33].indexOf(f.pts), (h, f) => f.pts];
  function ganador(K, on) { let g = -1, x = -1; for (let p = 0; p < 4; p++) { if (!on[p]) continue; const h = [...rangosDe(p)].sort((a, b) => b - a), v = FUERZA[K](h, S.f[p]); if (v > x) { x = v; g = p; } } return g; } // a igualdad, el más cercano a la mano
  function vale(K, lado) { if (K === 4) return 1; let t = 0; for (let p = 0; p < 4; p++) { if (mio(p) !== lado) continue; const r = S.f[p]; if (K === 2 && r.pares) t += { par: 1, medias: 2, duples: 3 }[r.pares]; if (K === 3 && r.juego) t += r.pts === 31 ? 3 : 2; } return t; }
  const suma = (lado, n) => { if (lado) S.n = Math.min(40, S.n + n); else S.e = Math.min(40, S.e + n); }, acabado = () => S.n >= 40 || S.e >= 40, mascara = on => on.reduce((a, x, p) => a | (x ? 1 << p : 0), 0);
  async function lances(yo) {
    S.f = [0, 1, 2, 3].map(p => Motor.rasgos(rangosDe(p))); S.res = []; S.dicho = false; S.punto = !S.f.some(f => f.juego); obrero('envites');
    for (let i = 0; i < 4; i++) {
      const K = i === 3 && S.punto ? 4 : i, on = S.f.map(f => K < 2 || K === 4 || (K === 2 ? !!f.pares : f.juego)), nos = on.some((x, p) => x && mio(p)), ellos = on.some((x, p) => x && !mio(p)), r = { K, on }; S.ahora = i; S.puesto = null; calla(); habla(-1); R.ver.innerHTML = ''; marcha(); R.acc.innerHTML = '';
      if (i > 1) { // antes de pares y de juego, cada uno dice si lleva
        const tiene = S.f.map(f => i === 2 ? !!f.pares : f.juego); obrero('anuncia', { l: i, tiene });
        R.sit.innerHTML = i === 2 ? '<b>¿Quién lleva pares?</b>' : '<b>¿Quién lleva juego?</b>'; for (let p = 0; p < 4; p++) { habla(p); di(p, (i === 2 ? 'Pares ' : 'Juego ') + (tiene[p] ? 'sí' : 'no'), tiene[p] ? '' : 'no sin'); await espera(300, yo); } habla(-1);
        if (i === 3) { S.dicho = true; if (K === 4) { marcha(); R.sit.innerHTML = 'Nadie lleva juego: se habla <b>al punto</b>.'; await espera(1000, yo); calla(); } }
      }
      if (!nos && !ellos) { r.txt = 'Nadie lleva'; r.nada = true; } else if (!nos || !ellos) { r.txt = nos ? 'Solo vosotros' : 'Solo ellos'; r.solo = true; r.lado = nos; }
      else { if (K >= 2 && K < 4) { await espera(700, yo); calla(); } Object.assign(r, await envites(K, on, yo)); }
      S.res[i] = r; S.puesto = null; habla(-1); if (r.no !== undefined) suma(r.no, r.n); marcha(r.no !== undefined ? i : -1); tanteo(); R.sit.innerHTML = cuenta(r);
      if (r.ord) { const g = ganador(K, on); if (mio(g)) S.n = 40; else S.e = 40; S.golpe = { K, g, i }; await espera(900, yo); return; } if (acabado()) return;
      if (i < 3) { const [a, b] = tantos(); obrero('acaba', { l: K, on: mascara(on), tipo: r.F ? r.F.tipo : 2, lado: r.F ? r.F.lado : 0, st: r.F ? r.F.st : 0, camino: r.cam || [], a, b }); }
      await sigue(i < 3 ? `Seguir ${AL[i + 1]}` : 'Descubrir las cartas', yo);
    }
  }
  function cuenta(r) { // en qué ha quedado el lance
    const LA = ['La grande', 'La chica', 'Los pares', 'El juego', 'El punto'][r.K], co = r.K === 2 ? 'pares' : 'juego'; if (r.ord) return '<b>Órdago querido.</b> Se descubren las cartas.'; if (r.nada) return `Nadie lleva ${co}.`;
    if (r.solo) return r.lado ? `Solo lleváis ${co} vosotros. ${co === 'juego' ? 'Os lo' : 'Os los'} apuntáis al final.` : `Solo llevan ${co} ellos. ${co === 'juego' ? 'Se lo' : 'Se los'} apuntan al final.`;
    if (r.paso) return `${LA} ${r.K === 2 ? 'quedan' : 'queda'} en paso.`; if (r.si) return `<b>Envite de ${r.si}, querido.</b> Se verá al descubrir las cartas.`;
    return r.no ? `<b>No quieren.</b> Os apuntáis ${r.n}.` : `<b>No queréis.</b> Se apuntan ${r.n}.`;
  }
  // un lance con envite. Los rivales juegan con lo que sale del motor; tú, con lo que quieras
  const dicho = (N, c) => N.tipo ? c === 0 ? 'No quiero' : c < 0 ? 'Quiero' : c === ORD ? 'Órdago' : `${c} más` : c === 0 ? 'Paso' : c === ORD ? 'Órdago' : `Envido ${c}`;
  const tono = (N, c) => c === 0 ? (N.tipo ? 'no' : 'paso') : c < 0 ? 'si' : c === ORD ? 'ord' : c < 5 ? 'e2' : c < 10 ? 'e5' : 'e10';
  const suelta = (p, N, c) => { di(p, dicho(N, c), tono(N, c)); if (c > 0) { S.puesto = c === ORD ? { ord: true, lado: mio(p) } : { n: (N.tipo ? N.si : 0) + c, lado: mio(p) }; marcha(S.ahora); } };
  async function envites(K, on, yo) {
    const l = K, base = { l, on: mascara(on), jug: on[S.pos] ? S.pos : -1, manos: [0, 1, 2, 3].map(idDe) }, Z = [2, 5, 10, ORD], X = [5, ORD]; R.sit.innerHTML = `Se habla <b>${AL[K]}</b>.`;
    let como = null, arb = await motor('abre', Object.assign({ z: Z, s: X }, base), yo, 'Un momento, que se lo piensan…'), x = 0, cam = [], hecho = [], ult = null;
    // la misma situación, añadiendo una cantidad que no estaba
    const rehace = async (N, c) => { const s = N.tipo ? [5, c, ORD] : X, ps = N.tipo ? [0, 1, 0] : [], z = N.tipo ? Z : [2, 5, 10, c, ORD], pz = N.tipo ? [] : [0, 0, 0, 1, 0]; arb = await motor(...(como ? ['sube', Object.assign({}, como, { s, ps, camino: [] })] : ['abre', Object.assign({ z, pz, s, ps }, base)]), yo, 'Un momento, que hacemos las cuentas…'); x = 0; cam = []; for (const h of hecho) { const i = arb.N[x].cant.indexOf(h); cam.push([x, i]); x = arb.N[x].hijo[i]; } };
    for (; ;) {
      if (x < 0) { const F = arb.F[x], r = { F, cam }; if (F.tipo === 0) return Object.assign(r, F.st === ORD ? { ord: true, txt: 'Querido' } : F.st ? { si: F.st, txt: `${F.st}, querido` } : { paso: true, txt: 'En paso' }); const nuestro = mio(F.lado); return Object.assign(r, { no: nuestro, n: F.st, txt: `${F.st} para ${nuestro ? 'vosotros' : 'ellos'}` }); }
      let N = arb.N[x], i; const p = N.p;
      if (p === S.pos) { const c = await decide(K, N, on, ult, yo); if (!N.cant.includes(c)) { await rehace(N, c); N = arb.N[x]; } i = N.cant.indexOf(c); juzga(K, N, i); }
      else { let u = Math.random(); i = 0; while (i < N.fr.length - 1 && u >= N.fr[i]) u -= N.fr[i++]; await piensa(p, ult ? 620 : 380, yo); suelta(p, N, N.cant[i]); await espera(420, yo); }
      const c = N.cant[i]; cam.push([x, i]); hecho.push(c); if (c > 0) ult = { p, c, si: c === ORD ? ORD : (N.tipo ? N.si : 0) + c, antes: N.tipo ? N.si : 0, sube: !!N.tipo };
      if (N.tipo && c > 0) { como = Object.assign({ q: p, pri: N.de, no: N.si, si: c === ORD ? ORD : N.si + c }, base); arb = await motor('sube', Object.assign({ s: X, camino: cam }, como), yo, 'Un momento, que se lo piensan…'); x = 0; cam = []; hecho = []; continue; }
      x = N.hijo[i];
    }
  }
  async function decide(K, N, on, u, yo) {
    const p = S.pos, min = N.tipo ? 1 : 2, max = Math.max(min + 1, 40 - Math.min(S.n, S.e) - (N.tipo ? N.si : 0)); let t; habla(p);
    if (!N.tipo) { const antes = on.slice(0, p).some(x => x), quedan = on.slice(p + 1).some(x => x); t = antes ? quedan ? 'Los que hablaban antes han pasado.' : 'Todos han pasado y cierras tú.' : 'Hablas primero.'; }
    else { const q = quien(u.p); t = u.c === ORD ? `${q} os echa un <b>órdago</b>${u.antes ? `. Había ${u.antes} envidados` : ''}.` : u.sube ? `${q} envida <b>${u.c} más</b>: van ${u.si} y, si no queréis, se apuntan ${u.antes}.` : `${q} os envida <b>${u.c} tantos</b>.`; }
    R.sit.innerHTML = `<b>${mayus(AL[K])}.</b> ${t}`; fase = 'envite'; if (estrecha.matches) R.ver.innerHTML = ''; const ord = N.si === ORD, ini = N.tipo ? 5 : 2;
    const cuanto = ord ? '' : `<span class="envida"><button class="paso" data-p="-1" aria-label="Menos">−</button><input id="cuanto" type="number" inputmode="numeric" min="${min}" max="${max}" value="${Math.min(ini, max)}" aria-label="Cuántos tantos"><button class="paso" data-p="1" aria-label="Más">+</button><button class="boton dicho" data-a="envido">${N.tipo ? 'Más' : 'Envido'}</button></span>`;
    R.acc.innerHTML = `<button class="boton blanco dicho" data-a="0">${N.tipo ? 'No quiero' : 'Paso'}</button>${N.tipo ? '<button class="boton az dicho" data-a="-1">Quiero</button>' : ''}${cuanto}${ord ? '' : `<button class="boton or dicho" data-a="${ORD}">Órdago</button>`}`;
    const a = await pide(); if (yo !== vez) await nunca(); const c = a === 'envido' ? limpia($('#cuanto')) : +a; fase = 'espera'; R.acc.innerHTML = ''; suelta(p, N, c); R.sit.innerHTML = `<b>${mayus(AL[K])}.</b>`; return c;
  }
  const limpia = e => Math.min(+e.max, Math.max(+e.min, parseInt(e.value, 10) || +e.min));
  function juzga(K, N, i) {
    const m = Math.max(...N.ev), pierde = N.ev.map((x, k) => N.fr[k] >= .15 ? Math.min(.1, m - x) : m - x), T = N.cant.map(c => dicho(N, c)), mejor = N.ev.indexOf(m), L = Math.max(0, pierde[i]), nota = anota(LANCE[K], T[i], L), ord = N.cant.map((c, k) => k).sort((a, b) => (N.cant[a] < 0 ? .5 : N.cant[a]) - (N.cant[b] < 0 ? .5 : N.cant[b]));
    detalle(nota, `<ol class="opciones">${ord.map(k => `<li class="${k === i ? 'tuyo' : ''}"><span class="voz">«${T[k]}»</span><i style="--w:${(N.mesa[k] * 100).toFixed(1)}%"></i><span>${U.pct(N.mesa[k], 0)}</span><span>${k === mejor ? 'Lo mejor' : pierde[k] < .1 ? 'Igual de bueno' : U.menos(pierde[k])}</span></li>`).join('')}</ol><p class="glosa">La barra dice cuántas veces se hace cada cosa en una mesa normal con tus cartas. A la derecha, los tantos que se pierden de media, contando con lo que se sabe de cada uno: quién ha cortado${S.s.r ? ', cuántas cartas ha pedido' : ''}${S.ahora ? ' y qué ha envidado' : ''}.</p>`);
    R.ver.innerHTML = `<b>${PAL[nota.j]}, ${nota.n}.</b> ${L <= .2 ? `${i === mejor ? 'Es lo mejor' : 'Vale casi lo mismo que lo mejor'}, y en una mesa normal se hace el ${U.pct(N.mesa[i], 0)} de las veces.` : `Mejor <span class="voz">«${T[mejor]}»</span>, por ${U.tantos(L)}.`}`;
  }

  // --- notas y hoja
  function anota(que, dicho, L) { const n = Motor.nota(L), j = Motor.nivel(n), x = { que, dicho, L, n, j }; S.notas.push(x); ses.dec++; ses.suma += n; if (j === 'optimo' || j === 'bien') ses.buenas++; U.guarda(SES, ses); sesion(); return x; }
  const lista = () => S.notas.length > 1 || fase === 'fin' ? `<h3>Tus decisiones en esta mano</h3><ol class="hoja">${S.notas.map(x => `<li><span>${x.que}</span><span class="voz">«${x.dicho}»</span><b class="${x.j}">${x.n}</b></li>`).join('')}</ol>` : '';
  function panel(arriba) { const x = S.ult, d = S.pista || ''; if (!x && !d) return; R.ini.hidden = true; R.res.hidden = false; R.res.innerHTML = `${arriba ? d : ''}${x ? `<div class="nota"><span class="cifra">${x.n}</span><div><span class="que">${PAL[x.j]}</span><small>${x.que}, nota sobre 100</small></div></div>${S.cuerpo}${lista()}` : ''}${arriba ? '' : d}`; }
  function detalle(x, cuerpo) { S.ult = x; S.cuerpo = cuerpo; panel(); }
  const fichas = r => r.length ? `<span class="fichas">${r.slice().sort((a, b) => b - a).map(x => `<span>${Motor.LETRA[x]}</span>`).join('')}</span>` : 'Nada, tirar las cuatro';
  // de qué valor suelen ser las cartas que vienen, según salgan del mazo o de lo tirado
  function viene(guarda) {
    const p = S.pos, v = Motor.vienen(S.t, S.vs, p, rangosDe(p), guarda, S.vi), G = a => [['r', a[7]], ['f', a[6] + a[5]], ['b', a[1] + a[2] + a[3] + a[4]], ['a', a[0]]], barra = a => `<div>${G(a).map(([c, x]) => `<i class="${c}" style="flex:${x.toFixed(4)}">${x > .07 ? U.pct(x, 0) : ''}</i>`).join('')}</div>`, dos = v.barajadas > .015;
    return `<h3>Qué puede venir</h3><div class="viene"><span>Del mazo</span>${barra(v.mazo)}${dos ? `<span>De lo tirado</span>${barra(v.monton)}` : ''}</div><ul class="cla"><li><i class="r"></i>Reyes</li><li><i class="f"></i>Caballos y sotas</li><li><i class="b"></i>De siete a cuatro</li><li><i class="a"></i>Ases</li></ul>${dos ? `<p class="glosa">${mayus(quedan(S.vs.n))}${p && S.vs.n ? ', y a ti te sirven después' : ''}. Contando lo que piden los demás, el ${U.pct(v.barajadas, 0)} de lo que pidas saldría de lo tirado, y ahí casi no hay reyes.</p>` : ''}`;
  }
  function resultadoCorte(corto, negro) { // negro: diste mus y ha cortado otro
    const v = S.v, Lc = Math.max(0, corto ? -v.tantos : v.tantos), filas = v.uni.slice().sort((a, b) => b.ev - a.ev); let Ld = 0, mia = null; const tiro = !corto && !negro; if (tiro) { const d = v.ds.find(x => x.mask === tira); mia = d.clave; Ld = Math.max(0, (v.mejor.ev - d.ev) / v.tanto); }
    const x0 = Math.abs(v.tantos), igual = x0 <= Motor.POCO, cortar = v.dif > 0; let txt = x0 <= .1 ? 'Con esta mano da igual cortar que dar mus.' : igual ? `${cortar ? 'Cortar' : 'Dar mus'} gana ${U.tantos(v.tantos)}: es cuestión de estilo.` : `${cortar ? 'Cortar' : 'Dar mus'} es mejor por ${U.tantos(v.tantos)}.`;
    if (tiro) txt += Ld <= .1 ? ' El descarte es el mejor.' : ` Con el descarte pierdes ${U.tantos(Ld)}.`; if (negro && buena(S.pos)) txt += ` Es un <b>mus negro</b>: nadie cuenta con ${buena(S.pos)}.`;
    const nc = anota('Corte', corto ? 'Corto' : 'Mus', Lc); let x = nc; if (tiro) { const n = cuantas(tira), nd = anota('Descarte', mayus(cartasN(n)), Ld), m = Motor.nota(Lc + Ld); x = { n: m, j: Motor.nivel(m), que: `Corte ${nc.n}, descarte ${nd.n}` }; }
    const f = [0, 1, 2, 3].map(L => fuerza[((S.corrido ? 0 : S.pos) * 330 + v.k) * 4 + L] / 250), rs = Motor.rasgos(rangosDe(S.pos)), top = filas.slice(0, 4); if (mia && !top.some(d => d.clave === mia)) top.push(filas.find(d => d.clave === mia)); const r = S.vs.r;
    detalle(x, `<div class="dos"><div class="${!igual && !cortar ? 'mejor' : ''}"><span class="voz">«Mus»</span><div class="ev">${U.pct(v.mus)}</div>${corto ? '' : '<span class="tuya">Tu decisión</span>'}</div><div class="${!igual && cortar ? 'mejor' : ''}"><span class="voz">«Corto»</span><div class="ev">${U.pct(v.cortar)}</div>${corto ? '<span class="tuya">Tu decisión</span>' : ''}</div></div>
      <p>${txt} Los porcentajes son vuestra probabilidad de ganar el juego${r ? `, contando con que ${r === 1 ? 'va un mus' : `van ${MUS[r] || r + ' mus'}`} y ${quedan(S.vs.n)}` : ''}. En una mesa normal se corta con estas cartas el ${U.pct(v.corta, 0)} de las veces.</p>
      <h3>${tiro ? 'Qué guardar' : 'Si hay descarte'}</h3><ol class="descartes">${top.map(d => `<li class="${d.clave === mia ? 'tuyo' : ''}"><span>${fichas(d.guarda)}${d.clave === mia ? ' <span>(lo tuyo)</span>' : ''}</span><span>${d === filas[0] ? 'Lo mejor' : (v.mejor.ev - d.ev) / v.tanto < .1 ? 'Igual de bueno' : U.menos((v.mejor.ev - d.ev) / v.tanto)}</span></li>`).join('')}</ol>
      ${viene(mia ? v.uni.find(d => d.clave === mia).guarda : filas[0].guarda)}
      <h3>Lo que gana tu pareja contra manos al azar</h3>${['Grande', 'Chica', 'Pares', 'Juego o punto'].map((n, L) => L === 2 && !rs.pares ? '' : `<div class="barra"><span>${n}</span><i style="--w:${(f[L] * 100).toFixed(1)}%"></i><span>${U.pct(f[L], 0)}</span></div>`).join('')}`);
    R.ver.innerHTML = `<b>${PAL[x.j]}, ${x.n}.</b> ${txt}`;
  }
  function tanteoFinal() { // las negadas ya están apuntadas; el resto, por orden
    const L = [], F = S.fin = [], ap = (lado, n, t) => { if (acabado() || !n) return 0; suma(lado, n); L.push([t, lado, n]); return n; };
    if (S.golpe) { const m = mio(S.golpe.g); F[S.golpe.i] = { lado: m, ord: true }; return `${quien(S.golpe.g)} ${S.golpe.g === S.pos ? 'llevas' : 'lleva'} ${['la mejor grande', 'la mejor chica', 'los mejores pares', 'el mejor juego', 'el mejor punto'][S.golpe.K]}. <b>${S.n >= 40 ? 'Ganáis' : 'Ganan'} el juego.</b>`; }
    S.res.forEach((r, i) => { if (!r || r.nada) return; const K = r.K, N = LANCE[K]; if (r.no !== undefined) { F[i] = { lado: r.no, n: r.n + (K >= 2 ? ap(r.no, vale(K, r.no), N) : 0) }; return; } const g = r.solo ? r.lado : mio(ganador(K, r.on)), n = ap(g, K < 2 ? r.si || 1 : vale(K, g) + (r.si || 0), N); if (n) F[i] = { lado: g, n }; });
    const x = l => { const y = L.filter(z => z[1] === l); return y.length ? U.lista(y.map(z => `${z[0].toLowerCase()} ${z[2]}`)) : 'nada'; };
    return `<span class="ancho">Al descubrir las cartas ${x(true) === 'nada' ? 'no os apuntáis nada' : 'os apuntáis ' + x(true)}; ellos, ${x(false)}. </span>${acabado() ? `<b>${S.n >= 40 ? 'Ganáis' : 'Ganan'} el juego.</b>` : `<b>Quedáis ${S.n}&nbsp;a&nbsp;${S.e}.</b>`}`;
  }
  const buena = p => { const f = Motor.rasgos(rangosDe(p)); return f.pares === 'duples' ? 'tus duples' : f.pts === 31 ? 'tu treinta y una' : f.pares === 'medias' ? 'tus medias' : ''; };
  const negros = () => [0, 1, 2, 3].filter(p => p !== S.pos && p < S.cortador && buena(p)).map(p => ` ${quien(p)} había dado mus con ${buena(p).replace(/^tus? /, x => x === 'tu ' ? 'la ' : '')}: un mus negro.`).join('');
  function fin(yo) {
    if (yo !== vez) return; fase = 'fin'; ses.manos++; U.guarda(SES, ses); habla(-1);
    if (S.res) { calla(); S.vistas = true; R.tab.classList.add('final'); S.ahora = -1; S.puesto = null; R.sit.innerHTML = tanteoFinal() + negros(); sillas(); tanteo(); marcha(); R.ver.innerHTML = '';
      if (S.notas.length) { const m = Math.round(S.notas.reduce((a, x) => a + x.n, 0) / S.notas.length); R.ini.hidden = true; R.res.hidden = false; R.res.innerHTML = `<div class="nota"><span class="cifra">${m}</span><div><span class="que">Nota de la mano</span><small>Media de ${S.notas.length === 1 ? 'tu única decisión' : `tus ${S.notas.length} decisiones`}, sobre 100</small></div></div>${lista()}${S.cuerpo ? `<details class="ultima"><summary>Detalle de la última decisión</summary>${S.cuerpo}</details>` : ''}`; } }
    R.acc.innerHTML = '<button class="boton" data-a="nueva">Siguiente mano</button>'; if (!estrecha.matches) R.acc.firstChild.focus({ preventScroll: true }); sesion();
  }
  function boton() { const n = cuantas(tira); R.acc.innerHTML = `<button class="boton" data-a="descartar"${n ? '' : ' disabled'}>${n ? `Tirar ${n === 4 ? 'las cuatro' : cartasN(n)}` : 'Elige qué tirar'}</button>`; }
  function sesion() { $('#s-manos').textContent = ses.dec; $('#s-media').textContent = ses.dec ? Math.round(ses.suma / ses.dec) : '–'; $('#s-buenas').textContent = ses.dec ? U.pct(ses.buenas / ses.dec, 0) : '–'; $('#borrar').hidden = !ses.dec; $('#otra2').hidden = fase !== 'fin'; }

  Naipes.trae();
  // --- entrada
  const contesta = x => { const r = resuelve; resuelve = null; if (r) r(x); };
  function accion(a) {
    if (a === 'nueva') { if (estrecha.matches) scrollTo({ top: 0, behavior: 'auto' }); return nueva(); } if (!resuelve) return;
    if (fase === 'corte' && (a === 'mus' || a === 'corto') || fase === 'descarte' && a === 'descartar' && tira || fase === 'seguir' && a === 'seguir' || fase === 'envite' && R.acc.querySelector(`[data-a="${a}"]`)) contesta(a);
  }
  const mueve = d => { const e = $('#cuanto'); if (e) e.value = Math.min(+e.max, Math.max(+e.min, limpia(e) + d)); };
  function toca(i) { if (fase !== 'descarte') return; tira ^= 1 << i; R.mano.children[i].setAttribute('aria-pressed', !!(tira >> i & 1)); boton(); }
  document.addEventListener('click', e => { const a = e.target.closest('[data-a]'), c = e.target.closest('[data-c]'), p = e.target.closest('[data-p]'); if (p) mueve(+p.dataset.p); else if (a && !a.disabled) accion(a.dataset.a); else if (c) toca(+c.dataset.c); });
  document.addEventListener('keydown', e => {
    if (e.target.matches('select') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), num = e.target.id === 'cuanto'; if (e.target.matches('input') && !num) return; if (num && !['enter', 'p', 'q', 'n', 'o'].includes(k)) return;
    const env = { p: '0', n: '0', q: '-1', e: 'envido', o: String(ORD) }; if (fase === 'envite') { if (k in env) { e.preventDefault(); accion(env[k]); } else if (num && k === 'enter') accion('envido'); else if (k === '+' || k === 'arrowup') { e.preventDefault(); mueve(1); } else if (k === '-' || k === 'arrowdown') { e.preventDefault(); mueve(-1); } return; }
    if (k === 'm') accion('mus'); else if (k === 'c') accion('corto'); else if (k >= '1' && k <= '4') toca(+k - 1); else if (k === 'enter' && !e.target.closest('button, a, summary')) accion(fase === 'fin' ? 'nueva' : fase === 'seguir' ? 'seguir' : 'descartar');
  });
  for (const [id, k] of [['#f-modo', 'modo'], ['#f-pos', 'pos'], ['#f-mar', 'marcador'], ['#f-van', 'van']]) { $(id).value = pref[k]; if ($(id).selectedIndex < 0) $(id).selectedIndex = 0; $(id).addEventListener('change', e => { pref[k] = e.target.value; U.guarda('mus-gto-pref', pref); nueva(); }); }
  $('#f-dud').checked = pref.dudosas; $('#f-dud').addEventListener('change', e => { pref.dudosas = e.target.checked; U.guarda('mus-gto-pref', pref); nueva(); });
  $('#borrar').addEventListener('click', () => { ses = Object.assign({}, CERO); U.guarda(SES, ses); sesion(); });
  window.__mus = { estado: () => ({ S, fase, tira }) };
  nueva();
})();
