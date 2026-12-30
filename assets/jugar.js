/* Mus GTO. Entrenador: una mano entera contra el modelo. Puntúa el corte, el descarte y cada envite */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), R = { mano: $('#mano'), acc: $('#acciones'), sit: $('#situacion'), res: $('#resultado'), ini: $('#inicio'), tan: $('#tanteo'), mar: $('#marcha'), ver: $('#veredicto') };
  const NOMBRE = ['Mano', 'Segundo', 'Tercero', 'Postre'], LANCE = ['Grande', 'Chica', 'Pares', 'Juego', 'Punto'], AL = ['a la grande', 'a la chica', 'a pares', 'a juego', 'al punto'], ORD = 99;
  const PAL = { optimo: 'Perfecto', bien: 'Bien', flojo: 'Flojo', error: 'Error' }, CIFRA = ['cero', 'una', 'dos', 'tres', 'cuatro'];
  const RANGO = { principio: [0, 14], mitad: [12, 28], final: [28, 39], apretado: [35, 39] }, estrecha = matchMedia('(max-width: 1080px)'), quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const CERO = { manos: 0, dec: 0, suma: 0, buenas: 0 }, SES = 'mus-gto-sesion-3';
  let S = null, vez = 0, fase = 'carga', tira = 0, resuelve = null, fuerza = null, ses = Object.assign({}, CERO, U.lee(SES) || {}), pref = Object.assign({ modo: '', pos: '', marcador: '', dudosas: false }, U.lee('mus-gto-pref') || {});

  // --- ritmo: cada mano nueva deja colgada la anterior
  const nunca = () => new Promise(() => {}), pide = () => new Promise(r => { resuelve = r; }), minus = t => t.replace(/^(El|La|Tu)\b/, x => x.toLowerCase());
  async function espera(ms, yo) { await new Promise(r => setTimeout(r, quieto.matches || window.__rapido ? 0 : ms)); if (yo !== vez) await nunca(); }
  async function sigue(texto, yo) { fase = 'seguir'; R.acc.innerHTML = `<button class="boton" data-a="seguir">${texto}</button>`; if (!estrecha.matches) R.acc.firstChild.focus({ preventScroll: true }); await pide(); if (yo !== vez) await nunca(); fase = 'espera'; R.acc.innerHTML = ''; }
  async function motor(op, x, yo, aviso) { // el obrero hace las cuentas; si tarda, se dice
    const t = aviso && setTimeout(() => { if (yo === vez) R.acc.innerHTML = `<p class="pensando">${aviso}</p>`; }, 350); try { const r = await Motor.mesa(op, x); if (yo !== vez) await nunca(); return r; } finally { if (t) { clearTimeout(t); if (yo === vez && R.acc.querySelector('.pensando')) R.acc.innerHTML = ''; } }
  }

  // --- la mesa
  const mio = p => p % 2 === S.pos % 2, LADO = { 1: '#der', 2: '#arriba', 3: '#izq' }, silla = p => $(LADO[(p - S.pos + 4) % 4] || '#yo');
  const quien = p => p === S.pos ? 'Tú' : (p - S.pos + 4) % 4 === 2 ? 'Tu compañero' : `El ${S.sinmano ? (p + 1) + '.º' : NOMBRE[p].toLowerCase()}`.replace('El mano', 'La mano');
  const di = (p, t) => { const e = silla(p); if (e) e.querySelector('.voz').textContent = t ? `«${t}»` : ''; }, calla = () => [0, 1, 2, 3].forEach(p => di(p, ''));
  const rangosDe = p => U.rangos(S.m[p]), idDe = p => Motor.id(rangosDe(p)), par = p => p % 2 === 0, tantos = () => par(S.pos) ? [S.n, S.e] : [S.e, S.n]; // tantos de la pareja mano y de la otra
  const valora = (p, m) => Motor.valorar(S.t, S.r, p, U.rangos(m), ...(mio(p) ? [S.nos, S.ellos] : [S.ellos, S.nos]));
  function roba(n) { const o = []; while (o.length < n) { if (!S.mazo.length) { S.mazo = S.tirado; S.tirado = []; } o.push(S.mazo.splice(U.azar(S.mazo.length), 1)[0]); } return o; }
  function marcador() {
    if (pref.marcador === 'primera') return [0, 0]; const r = RANGO[pref.marcador] || [0, 39], x = () => r[0] + U.azar(r[1] - r[0] + 1);
    if (pref.marcador) return [x(), x()]; let a, b; do { a = x(); b = x(); } while (Math.abs(a - b) > 22); return [a, b]; // sin partidas ya decididas
  }
  const reparte = () => { S.mazo = U.baraja(); S.tirado = []; S.m = [0, 1, 2, 3].map(() => U.ordena(roba(4))); };
  function sillas() {
    for (const d of [1, 2, 3]) { const p = (S.pos + d) % 4, e = $(LADO[d]), n = S.piden && S.piden[p]; e.querySelector('.info').innerHTML = `<b>${S.sinmano ? (p + 1) + '.º en hablar' : NOMBRE[p]}</b>${d === 2 ? 'Tu compañero' : 'Contrario'}${n ? `<span class="pidio">Pidió ${CIFRA[n]}</span>` : ''}`; e.querySelector('.cs').innerHTML = S.vistas ? S.m[p].map(U.carta).join('') : Naipes.dorso().repeat(4); e.classList.toggle('vistas', !!S.vistas); }
    R.tan.innerHTML = `<span class="quien">Nosotros</span><span></span><span class="quien">Ellos</span><span class="num">${S.n}</span><span class="vs"></span><span class="num">${S.e}</span>${U.piedras(S.n)}<span></span>${U.piedras(S.e)}`;
  }
  const cartas = (clase, libre) => { R.mano.className = 'mano4 ' + clase; R.mano.innerHTML = S.m[S.pos].map((c, i) => `<button class="carta" data-c="${i}" aria-pressed="false"${libre ? '' : ' disabled'}>${U.carta(c)}</button>`).join(''); };
  function marcha() { // los cuatro lances y cómo va cada uno
    R.mar.hidden = !S.res; if (!S.res) return; const n = ['Grande', 'Chica', 'Pares', S.punto && S.dicho ? 'Punto' : 'Juego'];
    R.mar.innerHTML = n.map((t, i) => `<li${i === S.ahora ? ' aria-current="step"' : ''}><b>${t}</b><span>${S.res[i] ? S.res[i].txt : ''}</span></li>`).join('');
  }

  // --- una mano
  async function nueva() {
    const yo = ++vez; fase = 'carga'; tira = 0; resuelve = null; const [nos, ellos] = marcador(), corrido = pref.marcador === 'primera', pos = pref.pos === '' ? U.azar(4) : +pref.pos;
    try {
      const t = await Motor.tablas(par(pos) ? nos : ellos, par(pos) ? ellos : nos, corrido); if (!fuerza) fuerza = new Uint8Array(await (await fetch('assets/datos/fuerza.bin')).arrayBuffer()); if (yo !== vez) return;
      S = { t, r: 0, pos, nos, ellos, corrido, sinmano: corrido, n: nos, e: ellos, notas: [], res: null, m: [], piden: null, cortador: -1 };
      R.ver.innerHTML = ''; R.res.hidden = true; R.ini.hidden = false; R.res.innerHTML = ''; R.acc.innerHTML = ''; calla(); marcha(); sesion();
      if (pref.modo !== 'corte') Motor.mesa('mesa', { a: t.a, b: t.b, t }).catch(() => {}); // el obrero se va preparando
      if (pref.modo === 'envites') await soloEnvites(yo); else { await corte(yo); if (pref.modo === 'corte') return fin(yo); }
      await lances(yo); fin(yo);
    } catch (e) { if (yo !== vez) return; fase = 'carga'; R.sit.innerHTML = `${e.message}. Comprueba la conexión y vuelve a intentarlo.`; R.acc.innerHTML = '<button class="boton blanco" data-a="nueva">Reintentar</button>'; }
  }
  const corta = p => Math.random() < S.t.mu[Math.min(S.r, 2)][p * 330 + idDe(p)] ? false : true, obrero = pref => pref.modo !== 'corte';
  const dudosa = v => { const x = Math.abs(v.tantos); return x > .15 && x < 1.2; };
  async function corte(yo) {
    let k = 0; do { reparte(); k++; S.v = valora(S.pos, S.m[S.pos]); } while (k < 400 && ((pref.modo === 'corte' || pref.dudosas) && [0, 1, 2, 3].some(p => p < S.pos && corta(p)) || pref.dudosas && !dudosa(S.v)));
    const forzado = pref.modo === 'corte' || pref.dudosas; // en el entrenamiento del corte, siempre te toca decidir
    for (; ;) {
      calla(); sillas(); cartas(S.r ? '' : 'reparte'); const orden = S.r ? ' Con las cartas nuevas,' : '';
      for (let p = 0; p < 4; p++) {
        if (p !== S.pos) { if (!(forzado && !S.r && p < S.pos) && corta(p)) { di(p, 'Corto'); return ajeno(p, yo); } di(p, 'Mus'); if (obrero(pref)) Motor.mesa('da', { p }).catch(() => {}); if (p < S.pos) await espera(S.r ? 420 : 260, yo); continue; }
        const antes = p === 0 ? 'Hablas primero.' : p === 1 ? 'El primero ha dado mus.' : p === 2 ? 'Los dos anteriores han dado mus.' : 'Los otros tres han dado mus.', vivo = S.r && obrero(pref) ? Motor.mesa('corte', { p, h: idDe(p) }) : null; if (vivo) vivo.catch(() => {});
        R.sit.innerHTML = S.corrido ? `Primera mano de la partida: será mano quien corte. <b>Hablas el ${p + 1}.º</b>${p ? '. ' + antes : '.'}` : S.r ? `<b>¿Y ahora?</b> Eres ${NOMBRE[p].toLowerCase()}. ${antes}` : `<b>Eres ${NOMBRE[p].toLowerCase()}.</b> ${antes}`;
        R.acc.innerHTML = '<button class="boton blanco dicho" data-a="mus">Mus</button><button class="boton blanco dicho" data-a="corto">Corto</button>'; fase = 'corte'; const a = await pide(); if (yo !== vez) await nunca(); fase = 'espera'; R.acc.innerHTML = '';
        S.v = valora(p, S.m[p]); if (vivo) { di(p, ''); const x = await espero(vivo, yo); S.v.cortar = x.cortar; S.v.mus = x.mus; S.v.dif = x.cortar - x.mus; S.v.tantos = S.v.dif / S.v.tanto; S.v.pm = x.pm; } di(p, a === 'corto' ? 'Corto' : 'Mus');
        if (a === 'corto') { resultadoCorte(true); if (obrero(pref)) Motor.mesa('corta', { p }).catch(() => {}); manoDe(p); if (S.eraCorrido) R.sit.innerHTML = 'Has cortado, así que eres <b>mano</b>.'; else R.sit.innerHTML = '<b>Has cortado.</b> Se juega con estas cartas.'; if (pref.modo !== 'corte') await sigue('Jugar los lances', yo); return; }
        S.pend = true; if (obrero(pref)) Motor.mesa('da', { p }).catch(() => {});
        if (p < 3) { R.sit.innerHTML = 'Das mus. Hablan los demás.'; await espera(420, yo); }
      }
      // los cuatro han dado mus
      fase = 'descarte'; tira = 0; R.sit.innerHTML = '<b>Los cuatro dais mus.</b> Toca las cartas que quieres tirar, al menos una.'; cartas('eligiendo', true); boton(); await pide(); if (yo !== vez) await nunca(); S.pend = false; resultadoCorte(false); R.mano.querySelectorAll('.carta').forEach(b => { b.disabled = true; }); if (pref.modo === 'corte') return;
      await sigue('Recibir las cartas', yo); await cambia(tira, yo); if (S.r > 12) return ajeno((S.pos + 1) % 4, yo);
    }
  }
  const espero = async (v, yo) => { const t = setTimeout(() => { if (yo === vez) R.acc.innerHTML = '<p class="pensando">Haciendo las cuentas con lo que ha pedido cada uno…</p>'; }, 300); try { const x = await v; if (yo !== vez) await nunca(); return x; } finally { clearTimeout(t); if (yo === vez) R.acc.innerHTML = ''; } };
  // corta otro: si ya habías dado mus, se te evalúa ahora
  async function ajeno(p, yo) {
    if (obrero(pref)) Motor.mesa('corta', { p }).catch(() => {}); const hab = S.pend; S.pend = false; if (hab) resultadoCorte(false, true); const q = minus(quien(p)); manoDe(p);
    R.sit.innerHTML = S.eraCorrido ? `Corta ${lado()}, que pasa a ser mano. Tú eres <b>${NOMBRE[S.pos].toLowerCase()}</b>.` : `<b>Corta ${q}.</b> ${hab ? 'Te quedas con las cartas que llevabas.' : S.r ? 'Se juega con las cartas nuevas.' : 'No llegas a hablar.'}`; if (pref.modo !== 'corte') await sigue('Jugar los lances', yo);
  }
  const lado = () => ['', 'el de tu derecha', 'tu compañero', 'el de tu izquierda'][(S.cortador - S.pos + 4) % 4];
  function eligeTirar(p) { const d = Motor.descartar(S.t, S.r, p, rangosDe(p)).uni; let u = Math.random(), i = 0; while (i < d.length - 1 && u >= d[i].w) u -= d[i++].w; return d[i].mask; }
  async function cambia(mask, yo) { // descarte: se tira primero quien reparte (el postre) y el último es la mano
    const M = [0, 1, 2, 3].map(p => p === S.pos ? mask : eligeTirar(p)), n = M.map(m => [0, 1, 2, 3].filter(i => m >> i & 1).length); calla(); S.piden = n.slice(); S.piden[S.pos] = 0;
    for (let p = 0; p < 4; p++) { S.tirado.push(...S.m[p].filter((_, i) => M[p] >> i & 1)); S.m[p] = S.m[p].filter((_, i) => !(M[p] >> i & 1)); } for (let p = 3; p >= 0; p--) S.m[p] = U.ordena(S.m[p].concat(roba(4 - S.m[p].length)));
    const dice = obrero(pref) ? Motor.mesa('descarta', { n }) : null; S.r++; sillas(); cartas('reparte'); for (const p of [3, 2, 1, 0]) if (p !== S.pos) di(p, `${n[p]} carta${n[p] > 1 ? 's' : ''}`); const x = [0, 1, 2, 3].filter(p => p !== S.pos).map(p => `${minus(quien(p))} pide ${CIFRA[n[p]]}`); R.sit.innerHTML = `Cartas nuevas. ${U.lista(x).replace(/^(el|la|tu)/, y => y[0].toUpperCase() + y.slice(1))}.`;
    if (dice) { S.dice = await dice; if (yo !== vez) await nunca(); S.pista = pista(n); panel(true); } await espera(1500, yo);
  }
  const pista = n => `<h3>Lo que dicen sus descartes</h3><table class="pista"><tr><th></th><th>Pares</th><th>Juego</th><th>31</th></tr>${[1, 2, 3].map(d => (S.pos + d) % 4).map(p => `<tr><td>${quien(p)}, ${CIFRA[n[p]]}</td><td>${U.pct(S.dice[p].pares, 0)}</td><td>${U.pct(S.dice[p].juego, 0)}</td><td>${U.pct(S.dice[p].una, 0)}</td></tr>`).join('')}</table>`;
  // en la primera mano de la partida, quien corta pasa a ser mano (art. 6)
  function manoDe(p) { S.cortador = p; if (!S.corrido || !S.sinmano) return; const g = a => a && [0, 1, 2, 3].map(k => a[(p + k) % 4]); S.m = g(S.m); S.piden = g(S.piden); S.pos = (S.pos - p + 4) % 4; S.cortador = 0; S.sinmano = false; S.eraCorrido = true; if (obrero(pref)) Motor.mesa('gira', { c: p }).catch(() => {}); sillas(); }
  async function soloEnvites(yo) { // el modelo juega el mus por ti
    reparte(); for (let v = 0; ; v++) { let c = -1; for (let p = 0; p < 4 && c < 0; p++) { if (corta(p) || v > 6 && p === 3) { c = p; Motor.mesa('corta', { p }).catch(() => {}); } else Motor.mesa('da', { p }).catch(() => {}); } if (c >= 0) { manoDe(c); break; }
      const M = [0, 1, 2, 3].map(eligeTirar), n = M.map(m => [0, 1, 2, 3].filter(i => m >> i & 1).length); for (let p = 0; p < 4; p++) { S.tirado.push(...S.m[p].filter((_, i) => M[p] >> i & 1)); S.m[p] = S.m[p].filter((_, i) => !(M[p] >> i & 1)); } for (let p = 3; p >= 0; p--) S.m[p] = U.ordena(S.m[p].concat(roba(4 - S.m[p].length))); S.piden = n; Motor.mesa('descarta', { n }).catch(() => {}); S.r++; }
    sillas(); cartas('reparte'); di(S.cortador, 'Corto'); R.sit.innerHTML = `<b>Eres ${NOMBRE[S.pos].toLowerCase()}.</b> ${S.cortador === S.pos ? 'Has cortado y se juega.' : S.eraCorrido ? `Ha cortado ${lado()}.` : `Ha cortado ${minus(quien(S.cortador))}.`}${S.r ? ` Antes ha habido ${S.r === 1 ? 'un descarte' : S.r + ' descartes'}.` : ''}`; await espera(1100, yo);
  }

  // --- los lances
  const FUERZA = [h => h[0] * 512 + h[1] * 64 + h[2] * 8 + h[3], h => 4095 - (h[3] * 512 + h[2] * 64 + h[1] * 8 + h[0]), (h, f) => f.pares === 'duples' ? 200 + f.de * 8 + f.de2 : f.pares === 'medias' ? 100 + f.de : 1 + f.de, (h, f) => 99 - [31, 32, 40, 37, 36, 35, 34, 33].indexOf(f.pts), (h, f) => f.pts];
  function ganador(K, on) { let g = -1, x = -1; for (let p = 0; p < 4; p++) { if (!on[p]) continue; const h = [...rangosDe(p)].sort((a, b) => b - a), v = FUERZA[K](h, S.f[p]); if (v > x) { x = v; g = p; } } return g; } // a igualdad, el más cercano a la mano
  function vale(K, lado) { if (K === 4) return 1; let t = 0; for (let p = 0; p < 4; p++) { if (mio(p) !== lado) continue; const r = S.f[p]; if (K === 2 && r.pares) t += { par: 1, medias: 2, duples: 3 }[r.pares]; if (K === 3 && r.juego) t += r.pts === 31 ? 3 : 2; } return t; }
  const suma = (lado, n) => { if (lado) S.n = Math.min(40, S.n + n); else S.e = Math.min(40, S.e + n); }, acabado = () => S.n >= 40 || S.e >= 40, mascara = on => on.reduce((a, x, p) => a | (x ? 1 << p : 0), 0);
  async function lances(yo) {
    S.f = [0, 1, 2, 3].map(p => Motor.rasgos(rangosDe(p))); S.res = []; S.dicho = false; S.punto = !S.f.some(f => f.juego); const listo = Motor.mesa('envites'); listo.catch(() => {});
    for (let i = 0; i < 4; i++) {
      const K = i === 3 && S.punto ? 4 : i, on = S.f.map(f => K < 2 || K === 4 || (K === 2 ? !!f.pares : f.juego)), nos = on.some((x, p) => x && mio(p)), ellos = on.some((x, p) => x && !mio(p)), r = { K, on }; S.ahora = i; calla(); R.ver.innerHTML = ''; marcha(); R.acc.innerHTML = '';
      if (i > 1) { // antes de pares y de juego, cada uno dice si lleva
        const tiene = S.f.map(f => i === 2 ? !!f.pares : f.juego); Motor.mesa('anuncia', { l: i, tiene }).catch(() => {});
        R.sit.innerHTML = i === 2 ? '¿Quién lleva pares?' : '¿Quién lleva juego?'; for (let p = 0; p < 4; p++) { di(p, (i === 2 ? 'Pares ' : 'Juego ') + (tiene[p] ? 'sí' : 'no')); await espera(260, yo); }
        if (i === 3) { S.dicho = true; if (K === 4) { marcha(); R.sit.innerHTML = 'Nadie lleva juego: se habla <b>al punto</b>.'; await espera(900, yo); calla(); } }
      }
      if (!nos && !ellos) { r.txt = 'Nadie lleva'; r.nada = true; } else if (!nos || !ellos) { r.txt = nos ? 'Solo vosotros' : 'Solo ellos'; r.solo = true; r.lado = nos; }
      else { if (K >= 2 && K < 4) { await espera(700, yo); calla(); } Object.assign(r, await habla(K, on, yo)); }
      S.res[i] = r; if (r.no !== undefined) suma(r.no, r.n); marcha(); sillas(); R.sit.innerHTML = cuenta(r);
      if (r.ord) { const g = ganador(K, on); if (mio(g)) S.n = 40; else S.e = 40; S.golpe = { K, g }; return; } if (acabado()) return;
      if (i < 3) { const [a, b] = tantos(); Motor.mesa('acaba', { l: K, on: mascara(on), tipo: r.F ? r.F.tipo : 2, lado: r.F ? r.F.lado : 0, st: r.F ? r.F.st : 0, camino: r.cam || [], a, b }).catch(() => {}); }
      await sigue(i < 3 ? `Seguir ${AL[i + 1]}` : 'Descubrir las cartas', yo);
    }
  }
  function cuenta(r) { // en qué ha quedado el lance
    const LA = ['La grande', 'La chica', 'Los pares', 'El juego', 'El punto'][r.K], co = r.K === 2 ? 'pares' : 'juego'; if (r.ord) return '<b>Órdago querido.</b> Se descubren las cartas.'; if (r.nada) return `Nadie lleva ${co}.`;
    if (r.solo) return r.lado ? `Solo lleváis ${co} vosotros. ${co === 'juego' ? 'Os lo' : 'Os los'} apuntáis al final.` : `Solo llevan ${co} ellos. ${co === 'juego' ? 'Se lo' : 'Se los'} apuntan al final.`;
    if (r.paso) return `${LA} ${r.K === 2 ? 'quedan' : 'queda'} en paso.`; if (r.si) return `<b>Envite de ${r.si}, querido.</b> Se verá al descubrir las cartas.`;
    return r.no ? `No quieren y os apuntáis <b>${r.n}</b>.` : `No queréis y se apuntan <b>${r.n}</b>.`;
  }
  // un lance con envite. Los rivales juegan con lo que sale del motor; tú, con lo que quieras
  const dicho = (N, c) => N.tipo ? c === 0 ? 'No quiero' : c < 0 ? 'Quiero' : c === ORD ? 'Órdago' : `${c} más` : c === 0 ? 'Paso' : c === ORD ? 'Órdago' : `Envido ${c}`;
  async function habla(K, on, yo) {
    const l = K, base = { l, on: mascara(on), jug: on[S.pos] ? S.pos : -1, manos: [0, 1, 2, 3].map(idDe) }, Z = [2, 5, 10, ORD], X = [5, ORD]; R.sit.innerHTML = `Se habla <b>${AL[K]}</b>.`;
    let como = null, arb = await motor('abre', Object.assign({ z: Z, s: X }, base), yo, 'Un momento, que se lo piensan…'), x = 0, cam = [], hecho = [], ult = null;
    // la misma situación, añadiendo una cantidad que no estaba
    const rehace = async (N, c) => { const s = N.tipo ? [5, c, ORD] : X, ps = N.tipo ? [0, 1, 0] : [], z = N.tipo ? Z : [2, 5, 10, c, ORD], pz = N.tipo ? [] : [0, 0, 0, 1, 0]; arb = await motor(...(como ? ['sube', Object.assign({}, como, { s, ps, camino: [] })] : ['abre', Object.assign({ z, pz, s, ps }, base)]), yo, 'Un momento, que hacemos las cuentas…'); x = 0; cam = []; for (const h of hecho) { const i = arb.N[x].cant.indexOf(h); cam.push([x, i]); x = arb.N[x].hijo[i]; } };
    for (; ;) {
      if (x < 0) { const F = arb.F[x], r = { F, cam }; if (F.tipo === 0) return Object.assign(r, F.st === ORD ? { ord: true, txt: 'Órdago querido' } : F.st ? { si: F.st, txt: `${F.st}, querido` } : { paso: true, txt: 'En paso' }); const nuestro = mio(F.lado); return Object.assign(r, { no: nuestro, n: F.st, txt: `${F.st} para ${nuestro ? 'vosotros' : 'ellos'}` }); }
      let N = arb.N[x], i; const p = N.p;
      if (p === S.pos) { const c = await decide(K, N, on, ult, yo); if (!N.cant.includes(c)) { await rehace(N, c); N = arb.N[x]; } i = N.cant.indexOf(c); juzga(K, N, i); }
      else { let u = Math.random(); i = 0; while (i < N.fr.length - 1 && u >= N.fr[i]) u -= N.fr[i++]; await espera(ult ? 380 : 120, yo); di(p, dicho(N, N.cant[i])); await espera(620, yo); }
      const c = N.cant[i]; cam.push([x, i]); hecho.push(c); if (c > 0) ult = { p, c, si: c === ORD ? ORD : (N.tipo ? N.si : 0) + c, antes: N.tipo ? N.si : 0, sube: !!N.tipo };
      if (N.tipo && c > 0) { como = Object.assign({ q: p, pri: N.de, no: N.si, si: c === ORD ? ORD : N.si + c }, base); arb = await motor('sube', Object.assign({ s: X, camino: cam }, como), yo, 'Un momento, que se lo piensan…'); x = 0; cam = []; hecho = []; continue; }
      x = N.hijo[i];
    }
  }
  const mayus = t => t[0].toUpperCase() + t.slice(1);
  async function decide(K, N, on, u, yo) {
    const p = S.pos, min = N.tipo ? 1 : 2, max = Math.max(min + 1, 40 - Math.min(S.n, S.e) - (N.tipo ? N.si : 0)); let t;
    if (!N.tipo) { const antes = on.slice(0, p).some(x => x), quedan = on.slice(p + 1).some(x => x); t = antes ? quedan ? 'Los que hablaban antes han pasado.' : 'Todos han pasado y cierras tú.' : 'Hablas primero.'; }
    else { const q = quien(u.p); t = u.c === ORD ? `${q} os echa un <b>órdago</b>${u.antes ? `. Había ${u.antes} envidados` : ''}.` : u.sube ? `${q} sube <b>${u.c} más</b>: van ${u.si} y, si no queréis, se apuntan ${u.antes}.` : `${q} os envida <b>${u.c} tantos</b>.`; }
    R.sit.innerHTML = `<b>${mayus(AL[K])}.</b> ${t}`; fase = 'envite'; const ord = N.si === ORD, ini = N.tipo ? 5 : 2;
    const cuanto = ord ? '' : `<span class="envida"><button class="paso" data-p="-1" aria-label="Menos">−</button><input id="cuanto" type="number" inputmode="numeric" min="${min}" max="${max}" value="${Math.min(ini, max)}" aria-label="Cuántos tantos"><button class="paso" data-p="1" aria-label="Más">+</button><button class="boton blanco dicho" data-a="envido">${N.tipo ? 'Más' : 'Envido'}</button></span>`;
    R.acc.innerHTML = `<button class="boton blanco dicho" data-a="0">${N.tipo ? 'No quiero' : 'Paso'}</button>${N.tipo ? '<button class="boton blanco dicho" data-a="-1">Quiero</button>' : ''}${cuanto}${ord ? '' : `<button class="boton blanco dicho" data-a="${ORD}">Órdago</button>`}`;
    const a = await pide(); if (yo !== vez) await nunca(); const c = a === 'envido' ? limpia($('#cuanto')) : +a; fase = 'espera'; R.acc.innerHTML = ''; di(p, dicho(N, c)); R.sit.innerHTML = `<b>${mayus(AL[K])}.</b> Dices <span class="voz">«${dicho(N, c)}»</span>.`; return c;
  }
  const limpia = e => Math.min(+e.max, Math.max(+e.min, parseInt(e.value, 10) || +e.min));
  function juzga(K, N, i) {
    const m = Math.max(...N.ev), pierde = N.ev.map((x, k) => N.fr[k] >= .15 ? Math.min(.1, m - x) : m - x), T = N.cant.map(c => dicho(N, c)), mejor = N.ev.indexOf(m), L = Math.max(0, pierde[i]), nota = anota(LANCE[K], T[i], L), ord = N.cant.map((c, k) => k).sort((a, b) => (N.cant[a] < 0 ? .5 : N.cant[a]) - (N.cant[b] < 0 ? .5 : N.cant[b]));
    detalle(nota, `<ol class="opciones">${ord.map(k => `<li class="${k === i ? 'tuyo' : ''}"><span class="voz">«${T[k]}»</span><i style="--w:${(N.mesa[k] * 100).toFixed(1)}%"></i><span>${U.pct(N.mesa[k], 0)}</span><span>${k === mejor ? 'Lo mejor' : pierde[k] < .1 ? 'Igual de bueno' : U.menos(pierde[k])}</span></li>`).join('')}</ol><p class="glosa">La barra dice cuántas veces se hace cada cosa en una mesa normal con tus cartas. A la derecha, los tantos que se pierden de media, contando con lo que se sabe de cada uno: quién ha cortado${S.r ? ', cuántas cartas ha pedido' : ''}${S.ahora ? ' y qué ha envidado' : ''}.</p>`);
    R.ver.innerHTML = `<b>${PAL[nota.j]}, ${nota.n}.</b> ${L <= .2 ? `${i === mejor ? 'Es lo mejor' : 'Vale casi lo mismo que lo mejor'}, y en una mesa normal se hace el ${U.pct(N.mesa[i], 0)} de las veces.` : `Mejor <span class="voz">«${T[mejor]}»</span>, por ${U.tantos(L)}.`}`;
  }

  // --- notas y panel
  function anota(que, dicho, L) { const n = Motor.nota(L), j = Motor.nivel(n), x = { que, dicho, L, n, j }; S.notas.push(x); ses.dec++; ses.suma += n; if (j === 'optimo' || j === 'bien') ses.buenas++; U.guarda(SES, ses); sesion(); return x; }
  const lista = () => S.notas.length > 1 || fase === 'fin' ? `<h3>Tus decisiones en esta mano</h3><ol class="hoja">${S.notas.map(x => `<li><span>${x.que}</span><span class="voz">«${x.dicho}»</span><b class="${x.j}">${x.n}</b></li>`).join('')}</ol>` : '';
  function panel(arriba) { const x = S.ult, d = S.pista || ''; if (!x && !d) return; R.ini.hidden = true; R.res.hidden = false; R.res.innerHTML = `${arriba ? d : ''}${x ? `<div class="nota"><span class="cifra">${x.n}</span><div><span class="que">${PAL[x.j]}</span><small>${x.que}, nota sobre 100</small></div></div>${S.cuerpo}${lista()}` : ''}${arriba ? '' : d}`; }
  function detalle(x, cuerpo) { S.ult = x; S.cuerpo = cuerpo; panel(); }
  const fichas = r => r.length ? `<span class="fichas">${r.slice().sort((a, b) => b - a).map(x => `<span>${Motor.LETRA[x]}</span>`).join('')}</span>` : 'Nada, tirar las cuatro';
  function resultadoCorte(corto, negro) { // negro: diste mus y ha cortado otro
    const v = S.v, Lc = Math.max(0, corto ? -v.tantos : v.tantos), filas = v.uni.slice().sort((a, b) => b.ev - a.ev); let Ld = 0, mia = null; const tiro = !corto && !negro; if (tiro) { const d = v.ds.find(x => x.mask === tira); mia = d.clave; Ld = Math.max(0, (v.mejor.ev - d.ev) / v.tanto); }
    const x0 = Math.abs(v.tantos), igual = x0 <= Motor.POCO, cortar = v.dif > 0; let txt = x0 <= .1 ? 'Con esta mano da igual cortar que dar mus.' : igual ? `${cortar ? 'Cortar' : 'Dar mus'} gana ${U.tantos(v.tantos)}: es cuestión de estilo.` : `${cortar ? 'Cortar' : 'Dar mus'} es mejor por ${U.tantos(v.tantos)}.`;
    if (tiro) txt += Ld <= .1 ? ' El descarte es el mejor.' : ` Con el descarte pierdes ${U.tantos(Ld)}.`; if (negro && buena(S.pos)) txt += ` Es un <b>mus negro</b>: nadie cuenta con ${buena(S.pos)}.`;
    const nc = anota('Corte', corto ? 'Corto' : 'Mus', Lc); let x = nc; if (tiro) { const n = [0, 1, 2, 3].filter(i => tira >> i & 1).length, nd = anota('Descarte', `${mayus(CIFRA[n])} carta${n > 1 ? 's' : ''}`, Ld); const m = Motor.nota(Lc + Ld); x = { n: m, j: Motor.nivel(m), que: `Corte ${nc.n}, descarte ${nd.n}` }; }
    const f = [0, 1, 2, 3].map(L => fuerza[((S.corrido ? 0 : S.pos) * 330 + v.k) * 4 + L] / 250), rs = Motor.rasgos(rangosDe(S.pos)), top = filas.slice(0, 4); if (mia && !top.some(d => d.clave === mia)) top.push(filas.find(d => d.clave === mia));
    detalle(x, `<div class="dos"><div class="${!igual && !cortar ? 'mejor' : ''}"><span class="voz">«Mus»</span><div class="ev">${U.pct(v.mus)}</div>${corto ? '' : '<span class="tuya">Tu decisión</span>'}</div><div class="${!igual && cortar ? 'mejor' : ''}"><span class="voz">«Corto»</span><div class="ev">${U.pct(v.cortar)}</div>${corto ? '<span class="tuya">Tu decisión</span>' : ''}</div></div>
      <p>${txt} Los porcentajes son vuestra probabilidad de ganar el juego. En una mesa normal se corta con estas cartas el ${U.pct(v.corta, 0)} de las veces.</p>
      <h3>${tiro ? 'Qué guardar' : 'Si hay descarte'}</h3><ol class="descartes">${top.map(d => `<li class="${d.clave === mia ? 'tuyo' : ''}"><span>${fichas(d.guarda)}${d.clave === mia ? ' <span>(lo tuyo)</span>' : ''}</span><span>${d === filas[0] ? 'Lo mejor' : (v.mejor.ev - d.ev) / v.tanto < .1 ? 'Igual de bueno' : U.menos((v.mejor.ev - d.ev) / v.tanto)}</span></li>`).join('')}</ol>
      <h3>Lo que gana tu pareja contra manos al azar</h3>${['Grande', 'Chica', 'Pares', 'Juego o punto'].map((n, L) => L === 2 && !rs.pares ? '' : `<div class="barra"><span>${n}</span><i style="--w:${(f[L] * 100).toFixed(1)}%"></i><span>${U.pct(f[L], 0)}</span></div>`).join('')}`);
    R.ver.innerHTML = `<b>${PAL[x.j]}, ${x.n}.</b> ${txt}`;
  }
  function tanteoFinal() { // las negadas ya están apuntadas; el resto, por orden
    const L = [], ap = (lado, n, t) => { if (acabado() || !n) return; suma(lado, n); L.push([t, lado, n]); };
    if (S.golpe) return `${quien(S.golpe.g)} ${S.golpe.g === S.pos ? 'llevas' : 'lleva'} ${['la mejor grande', 'la mejor chica', 'los mejores pares', 'el mejor juego', 'el mejor punto'][S.golpe.K]}. <b>${S.n >= 40 ? 'Ganáis' : 'Ganan'} el juego.</b>`;
    for (const r of S.res) { if (!r || r.nada) continue; const K = r.K, N = LANCE[K]; if (r.no !== undefined) { if (K >= 2) ap(r.no, vale(K, r.no), N); continue; } const g = r.solo ? r.lado : mio(ganador(K, r.on)); ap(g, K < 2 ? r.si || 1 : vale(K, g) + (r.si || 0), N); }
    const x = l => { const y = L.filter(z => z[1] === l); return y.length ? U.lista(y.map(z => `${z[0].toLowerCase()} ${z[2]}`)) : 'nada'; };
    return `Al descubrir las cartas ${x(true) === 'nada' ? 'no os apuntáis nada' : 'os apuntáis ' + x(true)}; ellos, ${x(false)}. ${acabado() ? `<b>${S.n >= 40 ? 'Ganáis' : 'Ganan'} el juego.</b>` : `<b>Quedáis ${S.n}&nbsp;a&nbsp;${S.e}.</b>`}`;
  }
  const buena = p => { const f = Motor.rasgos(rangosDe(p)); return f.pares === 'duples' ? 'tus duples' : f.pts === 31 ? 'tu treinta y una' : f.pares === 'medias' ? 'tus medias' : ''; };
  const negros = () => [0, 1, 2, 3].filter(p => p !== S.pos && p < S.cortador && buena(p)).map(p => ` ${quien(p)} había dado mus con ${buena(p).replace(/^tus? /, x => x === 'tu ' ? 'la ' : '')}: un mus negro.`).join('');
  function fin(yo) {
    if (yo !== vez) return; fase = 'fin'; ses.manos++; U.guarda(SES, ses); calla();
    if (S.res) { S.vistas = true; S.ahora = -1; R.sit.innerHTML = tanteoFinal() + negros(); sillas(); marcha(); } else R.sit.innerHTML = '';
    if (S.res) { R.ver.innerHTML = ''; if (S.notas.length) { const m = Math.round(S.notas.reduce((a, x) => a + x.n, 0) / S.notas.length); R.ini.hidden = true; R.res.hidden = false; R.res.innerHTML = `<div class="nota"><span class="cifra">${m}</span><div><span class="que">Nota de la mano</span><small>Media de ${S.notas.length === 1 ? 'tu única decisión' : `tus ${S.notas.length} decisiones`}, sobre 100</small></div></div>${lista()}${S.cuerpo ? `<details class="ultima"><summary>Detalle de la última decisión</summary>${S.cuerpo}</details>` : ''}`; } }
    R.acc.innerHTML = '<button class="boton" data-a="nueva">Siguiente mano</button>'; if (!estrecha.matches) R.acc.firstChild.focus({ preventScroll: true }); sesion();
    if (estrecha.matches && !S.res) R.res.closest('.panel').scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth', block: 'start' });
  }
  function boton() { const n = [0, 1, 2, 3].filter(i => tira >> i & 1).length; R.acc.innerHTML = `<button class="boton" data-a="descartar"${n ? '' : ' disabled'}>${n ? `Tirar ${n === 4 ? 'las cuatro' : `${CIFRA[n]} carta${n > 1 ? 's' : ''}`}` : 'Elige qué tirar'}</button>`; }
  function sesion() { $('#s-manos').textContent = ses.dec; $('#s-media').textContent = ses.dec ? Math.round(ses.suma / ses.dec) : '–'; $('#s-buenas').textContent = ses.dec ? U.pct(ses.buenas / ses.dec, 0) : '–'; $('#borrar').hidden = !ses.dec; $('#otra2').hidden = fase !== 'fin'; }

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
  for (const [id, k] of [['#f-modo', 'modo'], ['#f-pos', 'pos'], ['#f-mar', 'marcador']]) { $(id).value = pref[k]; if ($(id).selectedIndex < 0) $(id).selectedIndex = 0; $(id).addEventListener('change', e => { pref[k] = e.target.value; U.guarda('mus-gto-pref', pref); nueva(); }); }
  $('#f-dud').checked = pref.dudosas; $('#f-dud').addEventListener('change', e => { pref.dudosas = e.target.checked; U.guarda('mus-gto-pref', pref); nueva(); });
  $('#borrar').addEventListener('click', () => { ses = Object.assign({}, CERO); U.guarda(SES, ses); sesion(); });
  window.__mus = { estado: () => ({ S, fase, tira }) };
  nueva();
})();
