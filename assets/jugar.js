/* Mus GTO. Entrenador: una mano entera contra el modelo. Puntúa el corte, el descarte y cada envite */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), R = { mano: $('#mano'), acc: $('#acciones'), sit: $('#situacion'), res: $('#resultado'), ini: $('#inicio'), tan: $('#tanteo'), mar: $('#marcha'), ver: $('#veredicto') };
  const NOMBRE = ['Mano', 'Segundo', 'Tercero', 'Postre'], LANCE = ['Grande', 'Chica', 'Pares', 'Juego', 'Punto'], AL = ['a la grande', 'a la chica', 'a pares', 'a juego', 'al punto'], AMT = Motor.lances.AMT;
  const ABRE = ['Paso', 'Envido 2', 'Envido 5', 'Envido 10', 'Órdago'], RESP = ['No quiero', 'Quiero', 'Cinco más', 'Órdago'], PAL = { optimo: 'Perfecto', bien: 'Bien', flojo: 'Flojo', error: 'Error' };
  const RANGO = { principio: [0, 14], mitad: [12, 28], final: [28, 39], apretado: [35, 39] }, estrecha = matchMedia('(max-width: 1080px)'), quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const CERO = { manos: 0, dec: 0, suma: 0, buenas: 0 };
  let S = null, vez = 0, fase = 'carga', tira = 0, resuelve = null, fuerza = null, ses = Object.assign({}, CERO, U.lee('mus-gto-sesion-2') || {}), pref = Object.assign({ modo: '', pos: '', marcador: '', dudosas: false }, U.lee('mus-gto-pref') || {});

  // --- ritmo: cada mano nueva deja colgada la anterior
  const nunca = () => new Promise(() => {}), pide = () => new Promise(r => { resuelve = r; });
  async function espera(ms, yo) { await new Promise(r => setTimeout(r, quieto.matches || window.__rapido ? 0 : ms)); if (yo !== vez) await nunca(); }
  async function sigue(texto, yo) { fase = 'seguir'; R.acc.innerHTML = `<button class="boton" data-a="seguir">${texto}</button>`; if (!estrecha.matches) R.acc.firstChild.focus({ preventScroll: true }); await pide(); if (yo !== vez) await nunca(); fase = 'espera'; R.acc.innerHTML = ''; }

  // --- la mesa
  const mio = p => p % 2 === S.pos % 2, tantosDe = p => mio(p) ? [S.nos, S.ellos] : [S.ellos, S.nos], LADO = { 1: '#der', 2: '#arriba', 3: '#izq' }, silla = p => $(LADO[(p - S.pos + 4) % 4] || '#yo');
  const quien = p => p === S.pos ? 'Tú' : (p - S.pos + 4) % 4 === 2 ? 'Tu compañero' : `El ${S.sinmano ? (p + 1) + '.º' : NOMBRE[p].toLowerCase()}`.replace('El mano', 'La mano');
  const di = (p, t) => { const e = silla(p); if (e) e.querySelector('.voz').textContent = t ? `«${t}»` : ''; }, calla = () => [0, 1, 2, 3].forEach(p => di(p, ''));
  const rangosDe = p => U.rangos(S.m[p]), corta = (p, m) => Motor.valorar(S.tt[p], U.rangos(m), ...tantosDe(p));
  function saca(b, n) { const o = []; while (o.length < n) o.push(b.splice(U.azar(b.length), 1)[0]); return o; }
  function marcador() {
    if (pref.marcador === 'primera') return [0, 0]; const r = RANGO[pref.marcador] || [0, 39], x = () => r[0] + U.azar(r[1] - r[0] + 1);
    if (pref.marcador) return [x(), x()]; let a, b; do { a = x(); b = x(); } while (Math.abs(a - b) > 22); return [a, b]; // sin partidas ya decididas
  }
  function reparteA(p, musa) { // cartas para el sitio p; si ya ha dado mus, tienen que ser de dar mus
    for (let k = 0; ; k++) { const b = S.mazo.slice(), m = U.ordena(saca(b, 4)); if (!musa || k > 60 || corta(p, m).tantos <= 0) { S.mazo = b; return m; } }
  }
  function sillas() {
    for (const d of [1, 2, 3]) { const p = (S.pos + d) % 4, e = $(LADO[d]); e.querySelector('.info').innerHTML = `<b>${S.sinmano ? (p + 1) + '.º en hablar' : NOMBRE[p]}</b>${d === 2 ? 'Tu compañero' : 'Contrario'}`; e.querySelector('.cs').innerHTML = S.vistas ? S.m[p].map(U.carta).join('') : Naipes.dorso().repeat(4); e.classList.toggle('vistas', !!S.vistas); }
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
      const s = { pos, nos, ellos, corrido, sinmano: corrido, n: nos, e: ellos, notas: [], res: null, m: [] };
      s.tt = await Promise.all([0, 1, 2, 3].map(p => Motor.tabla(p, p % 2 === pos % 2 ? nos : ellos, p % 2 === pos % 2 ? ellos : nos, corrido))); s.env = await Motor.envites(pos, nos, ellos, corrido);
      if (!fuerza) fuerza = new Uint8Array(await (await fetch('assets/datos/fuerza.bin')).arrayBuffer()); if (yo !== vez) return; S = s;
    } catch (e) { if (yo !== vez) return; R.sit.innerHTML = `${e.message}. Comprueba la conexión y vuelve a intentarlo.`; R.acc.innerHTML = '<button class="boton blanco" data-a="nueva">Reintentar</button>'; return; }
    R.ver.innerHTML = ''; R.res.hidden = true; R.ini.hidden = false; R.res.innerHTML = ''; calla(); marcha(); sesion();
    if (pref.modo === 'envites') await soloEnvites(yo); else { await corte(yo); if (pref.modo === 'corte') return fin(yo); }
    await lances(yo); fin(yo);
  }
  async function corte(yo) {
    let k = 0; do { S.mazo = U.baraja(); S.m[S.pos] = U.ordena(saca(S.mazo, 4)); S.v = corta(S.pos, S.m[S.pos]); k++; } while (pref.dudosas && k < 120 && (Math.abs(S.v.tantos) < .08 || Math.abs(S.v.tantos) > .9));
    for (let p = 0; p < 4; p++) if (p !== S.pos) S.m[p] = reparteA(p, p < S.pos);
    sillas(); cartas('reparte'); for (let p = 0; p < S.pos; p++) di(p, 'Mus');
    const p = S.pos, antes = p === 0 ? 'Hablas primero.' : p === 1 ? 'El primero ha dado mus.' : p === 2 ? 'Los dos anteriores han dado mus.' : 'Los otros tres han dado mus.';
    R.sit.innerHTML = S.corrido ? `Primera mano de la partida: será mano quien corte. <b>Hablas el ${p + 1}.º</b>${p ? '. ' + antes : '.'}` : `<b>Eres ${NOMBRE[p].toLowerCase()}.</b> ${antes}`;
    R.acc.innerHTML = '<button class="boton blanco dicho" data-a="mus">Mus</button><button class="boton blanco dicho" data-a="corto">Corto</button>'; fase = 'corte';
    const a = await pide(); if (yo !== vez) await nunca();
    if (a === 'corto') { di(S.pos, 'Corto'); resultadoCorte(true); manoDe(S.pos); if (S.eraCorrido) R.sit.innerHTML = 'Has cortado, así que eres <b>mano</b>.'; if (pref.modo !== 'corte') await sigue('Jugar los lances', yo); return; }
    // hay mus: los que faltaban por hablar también lo dan
    for (let q = 0; q < 4; q++) if (q !== S.pos) S.mazo.push(...S.m[q]); for (let q = 0; q < 4; q++) if (q !== S.pos) { S.m[q] = reparteA(q, true); di(q, 'Mus'); }
    fase = 'descarte'; R.sit.innerHTML = '<b>Los cuatro dais mus.</b> Toca las cartas que quieres tirar, al menos una.'; cartas('eligiendo', true); boton();
    await pide(); if (yo !== vez) await nunca(); resultadoCorte(false); R.mano.querySelectorAll('.carta').forEach(b => { b.disabled = true; }); if (pref.modo === 'corte') return;
    await sigue('Recibir las cartas', yo); descarta(tira); cortaOtro(); calla(); di(S.cortador, 'Corto'); sillas(); cartas('reparte');
    R.sit.innerHTML = `Con las cartas nuevas corta ${S.eraCorrido ? `${lado()}, que pasa a ser mano. Tú eres <b>${NOMBRE[S.pos].toLowerCase()}</b>` : quien(S.cortador).replace(/^(El|La|Tu)/, x => x.toLowerCase())}.`; await sigue('Jugar los lances', yo);
  }
  const lado = () => ['', 'el de tu derecha', 'tu compañero', 'el de tu izquierda'][(S.cortador - S.pos + 4) % 4];
  const quita = (p, mask) => { S.m[p] = S.m[p].filter((_, i) => !(mask >> i & 1)); };
  function descarta(mask) { [0, 1, 2, 3].forEach(p => quita(p, p === S.pos ? mask : corta(p, S.m[p]).mejor.mask)); for (let p = 0; p < 4; p++) S.m[p] = U.ordena(S.m[p].concat(saca(S.mazo, 4 - S.m[p].length))); }
  // en la primera mano de la partida, quien corta pasa a ser mano (art. 6)
  function manoDe(p) { S.cortador = p; if (!S.corrido || !S.sinmano) return; S.m = [0, 1, 2, 3].map(k => S.m[(p + k) % 4]); S.pos = (S.pos - p + 4) % 4; S.cortador = 0; S.sinmano = false; S.eraCorrido = true; sillas(); }
  function cortaOtro() { let q = -1, x = -1e9; for (let p = 0; p < 4; p++) { if (p === S.pos) continue; const t = corta(p, S.m[p]).tantos; if (t > 0) { q = p; break; } if (t > x) { x = t; q = p; } } manoDe(q); }
  async function soloEnvites(yo) {
    S.mazo = U.baraja(); for (let p = 0; p < 4; p++) S.m[p] = U.ordena(saca(S.mazo, 4)); let c = [0, 1, 2, 3].find(p => corta(p, S.m[p]).tantos > 0);
    if (c === undefined) { descarta(corta(S.pos, S.m[S.pos]).mejor.mask); cortaOtro(); } else manoDe(c);
    sillas(); cartas('reparte'); di(S.cortador, 'Corto'); R.sit.innerHTML = `<b>Eres ${NOMBRE[S.pos].toLowerCase()}.</b> ${S.cortador === S.pos ? 'Has cortado y se juega.' : S.eraCorrido ? `Ha cortado ${lado()}.` : `${quien(S.cortador)} ha cortado.`}`; await espera(900, yo);
  }

  // --- los lances
  const FUERZA = [h => h[0] * 512 + h[1] * 64 + h[2] * 8 + h[3], h => 4095 - (h[3] * 512 + h[2] * 64 + h[1] * 8 + h[0]), (h, f) => 99 - f[2], (h, f) => 99 - f[3], (h, f) => 99 - f[4]];
  function ganador(K, on) { let g = -1, x = -1; for (let p = 0; p < 4; p++) { if (!on[p]) continue; const h = [...rangosDe(p)].sort((a, b) => b - a), v = FUERZA[K](h, S.f[p]); if (v > x) { x = v; g = p; } } return g; } // a igualdad, el más cercano a la mano
  function vale(K, lado) { if (K === 4) return 1; let t = 0; for (let p = 0; p < 4; p++) { if (mio(p) !== lado) continue; const r = Motor.rasgos(rangosDe(p)); if (K === 2 && r.pares) t += { par: 1, medias: 2, duples: 3 }[r.pares]; if (K === 3 && r.juego) t += r.pts === 31 ? 3 : 2; } return t; }
  const suma = (lado, n) => { if (lado) S.n = Math.min(40, S.n + n); else S.e = Math.min(40, S.e + n); }, acabado = () => S.n >= 40 || S.e >= 40;
  async function lances(yo) {
    S.f = [0, 1, 2, 3].map(p => Motor.lances.filas(rangosDe(p))); S.res = []; S.dicho = false; S.punto = !S.f.some(f => f[3] >= 0);
    for (let i = 0; i < 4; i++) {
      const K = i === 3 && S.punto ? 4 : i, on = S.f.map(f => K < 2 || f[K] >= 0), nos = on.some((x, p) => x && mio(p)), ellos = on.some((x, p) => x && !mio(p)), r = { K, on }; S.ahora = i; calla(); R.ver.innerHTML = ''; marcha(); R.acc.innerHTML = '';
      if (i > 1) { // antes de pares y de juego, cada uno dice si lleva
        R.sit.innerHTML = i === 2 ? '¿Quién lleva pares?' : '¿Quién lleva juego?'; for (let p = 0; p < 4; p++) { di(p, (i === 2 ? 'Pares ' : 'Juego ') + (K < 4 && on[p] ? 'sí' : 'no')); await espera(260, yo); }
        if (i === 3) { S.dicho = true; if (K === 4) { marcha(); R.sit.innerHTML = 'Nadie lleva juego: se habla <b>al punto</b>.'; await espera(900, yo); calla(); } }
      }
      if (!nos && !ellos) { r.txt = 'Nadie lleva'; r.nada = true; } else if (!nos || !ellos) { r.txt = nos ? 'Solo vosotros' : 'Solo ellos'; r.solo = true; r.lado = nos; }
      else { if (K >= 2 && K < 4) { await espera(700, yo); calla(); } Object.assign(r, await habla(K, on, yo)); }
      S.res[i] = r; if (r.no !== undefined) suma(r.no, r.n); marcha(); sillas(); R.sit.innerHTML = cuenta(r);
      if (r.ord) { const g = ganador(K, on); if (mio(g)) S.n = 40; else S.e = 40; S.golpe = { K, g }; return; } if (acabado()) return;
      await sigue(i < 3 ? `Seguir ${AL[i + 1]}` : 'Descubrir las cartas', yo);
    }
  }
  function cuenta(r) { // en qué ha quedado el lance
    const LA = ['La grande', 'La chica', 'Los pares', 'El juego', 'El punto'][r.K], co = r.K === 2 ? 'pares' : 'juego'; if (r.ord) return '<b>Órdago querido.</b> Se descubren las cartas.'; if (r.nada) return `Nadie lleva ${co}.`;
    if (r.solo) return r.lado ? `Solo lleváis ${co} vosotros. Os los apuntáis al final.`.replace(co === 'juego' ? 'Os los' : '§', 'Os lo') : `Solo llevan ${co} ellos. Se los apuntan al final.`.replace(co === 'juego' ? 'Se los' : '§', 'Se lo');
    if (r.paso) return `${LA} ${r.K === 2 ? 'quedan' : 'queda'} en paso.`; if (r.si) return `<b>Envite de ${r.si}, querido.</b> Se verá al descubrir las cartas.`;
    return r.no ? `No quieren y os apuntáis <b>${r.n}</b>.` : `No queréis y se apuntan <b>${r.n}</b>.`;
  }
  // un lance con envite: cada uno habla por orden desde la mano y contesta la otra pareja
  async function habla(K, on, yo) {
    const sit = p => (on[(p + 2) & 3] ? 2 : 0) + (on[(p + 1) & 3] && on[(p + 3) & 3] ? 1 : 0), op = (p, nodo) => Motor.opciones(S.env, K, S.f[p][K], sit(p), p, nodo), rival = (i, k) => (i + (k ? 3 : 1)) & 3;
    const actua = async (p, nodo, ctx) => {
      const o = op(p, nodo), T = nodo ? RESP : ABRE; if (p === S.pos) return decide(K, nodo, o, on, ctx, yo);
      let u = Math.random(), a = 0; while (a < o.fr.length - 1 && u >= o.fr[a]) u -= o.fr[a++]; R.sit.innerHTML = `Se habla <b>${AL[K]}</b>.`; di(p, T[a]); await espera(620, yo); return a;
    };
    for (let i = 0; i < 4; i++) {
      if (!on[i]) continue; const a = await actua(i, 0, {}); if (!a) continue; const z = a - 1, lado = mio(i);
      for (const k of [0, 1]) {
        const j = rival(i, k); if (!on[j]) continue;
        if (a === 4) { if (await actua(j, 4, { i })) return { ord: true, txt: 'Órdago querido' }; continue; }
        const b = await actua(j, 1 + z, { i, z }); if (!b) continue; if (b === 1) return { si: AMT[z], txt: `${AMT[z]}, querido` };
        const dicho = b === 2 ? { si: AMT[z] + 5, txt: `${AMT[z] + 5}, querido` } : { ord: true, txt: 'Órdago querido' }; if (await actua(i, (b === 2 ? 5 : 8) + z, { i: j, z, sube: b })) return dicho;
        const c = (i + 2) & 3; if (on[c] && c !== S.pos && Math.random() >= op(c, b === 3 ? 4 : z ? 3 : 2).fr[0]) { di(c, 'Quiero'); await espera(500, yo); return dicho; } // el compañero aún puede querer
        return { no: !lado, n: AMT[z], txt: `${AMT[z]} para ${lado ? 'ellos' : 'vosotros'}` };
      }
      return { no: lado, n: 1, txt: `1 para ${lado ? 'vosotros' : 'ellos'}` };
    }
    return { paso: true, txt: 'En paso' };
  }
  async function decide(K, nodo, o, on, c, yo) {
    const p = S.pos, T = nodo === 0 ? ABRE : nodo < 4 ? RESP : RESP.slice(0, 2); let t;
    if (nodo === 0) { const antes = on.slice(0, p).filter(x => x).length, quedan = on.slice(p + 1).some(x => x); t = antes ? quedan ? 'Los que hablaban antes han pasado.' : 'Todos han pasado y cierras tú.' : 'Hablas primero.'; }
    else if (nodo === 4) t = `${quien(c.i)} os echa un <b>órdago</b>.`; else if (nodo < 4) t = `${quien(c.i)} os envida <b>${AMT[c.z]} tantos</b>.`; else t = c.sube === 2 ? `Habías envidado ${AMT[c.z]} y ${quien(c.i).replace(/^(El|La)/, x => x.toLowerCase())} sube <b>cinco más</b>.` : `Habías envidado ${AMT[c.z]} y ${quien(c.i).replace(/^(El|La)/, x => x.toLowerCase())} os echa un <b>órdago</b>.`;
    R.sit.innerHTML = `<b>${AL[K][0].toUpperCase() + AL[K].slice(1)}.</b> ${t}`; fase = 'envite';
    R.acc.innerHTML = nodo === 0 ? `<button class="boton blanco dicho" data-a="0">Paso</button><span class="envida"><span class="voz">Envido</span>${AMT.map((n, i) => `<button class="boton blanco" data-a="${i + 1}" aria-label="Envido ${n}">${n}</button>`).join('')}</span><button class="boton blanco dicho" data-a="4">Órdago</button>` : T.map((x, i) => `<button class="boton blanco dicho" data-a="${i}">${x}</button>`).join('');
    const a = +await pide(); if (yo !== vez) await nunca(); fase = 'espera'; R.acc.innerHTML = ''; di(p, T[a]);
    const L = Math.max(0, o.pierde[a]), mejor = o.ev.indexOf(Math.max(...o.ev)), nota = anota(LANCE[K], T[a], L);
    detalle(nota, `<ol class="opciones">${T.map((x, i) => `<li class="${i === a ? 'tuyo' : ''}"><span class="voz">«${x}»</span><i style="--w:${(o.fr[i] * 100).toFixed(1)}%"></i><span>${U.pct(o.fr[i], 0)}</span><span>${i === mejor ? 'Lo mejor' : o.pierde[i] < .1 ? 'Igual de bueno' : o.pierde[i] > 5 ? 'Peor por más de 5' : '−' + U.tantos(o.pierde[i])}</span></li>`).join('')}</ol><p class="glosa">La barra dice cuántas veces elige el modelo cada opción con esa fuerza ${['de grande', 'de chica', 'de pares', 'de juego', 'al punto'][K]}, en ese sitio y con ese marcador. A la derecha, lo que se pierde de media.</p>`);
    R.ver.innerHTML = `<b>${PAL[nota.j]}, ${nota.n}.</b> ${L <= .1 ? (o.fr[a] >= .15 && o.fr[a] < .85 ? `El modelo también lo hace el ${U.pct(o.fr[a], 0)} de las veces.` : 'Es lo que haría el modelo.') : `Mejor <span class="voz">«${T[mejor]}»</span>, por ${U.tantos(L)}.`}`; return a;
  }

  // --- notas y panel
  function anota(que, dicho, L) { const n = Motor.nota(L), j = Motor.juicio(L), x = { que, dicho, L, n, j }; S.notas.push(x); ses.dec++; ses.suma += n; if (j === 'optimo' || j === 'bien') ses.buenas++; U.guarda('mus-gto-sesion-2', ses); sesion(); return x; }
  const lista = () => S.notas.length > 1 || fase === 'fin' ? `<h3>Tus decisiones en esta mano</h3><ol class="hoja">${S.notas.map(x => `<li><span>${x.que}</span><span class="voz">«${x.dicho}»</span><b class="${x.j}">${x.n}</b></li>`).join('')}</ol>` : '';
  function detalle(x, cuerpo) { S.cuerpo = cuerpo; R.ini.hidden = true; R.res.hidden = false; R.res.innerHTML = `<div class="nota"><span class="cifra">${x.n}</span><div><span class="que">${PAL[x.j]}</span><small>${x.que}, nota sobre 100</small></div></div>${cuerpo}${lista()}`; }
  const fichas = r => r.length ? `<span class="fichas">${r.slice().sort((a, b) => b - a).map(x => `<span>${Motor.LETRA[x]}</span>`).join('')}</span>` : 'Nada, tirar las cuatro';
  function resultadoCorte(corto) {
    const v = S.v, Lc = Math.max(0, corto ? -v.tantos : v.tantos), filas = v.ds.filter(d => !d.rep).sort((a, b) => b.ev - a.ev); let Ld = 0, mia = null; if (!corto) { const d = v.ds.find(x => x.mask === tira); mia = d.clave; Ld = Math.max(0, (v.mejor.ev - d.ev) / v.tanto); }
    const igual = Math.abs(v.tantos) <= .1, cortar = v.dif > 0; let txt = igual ? 'Con esta mano da casi igual cortar que dar mus.' : `${cortar ? 'Cortar' : 'Dar mus'} es mejor por ${U.tantos(v.tantos)}.`;
    if (!corto) txt += Ld <= .1 ? ' El descarte es el mejor.' : ` Con el descarte pierdes ${U.tantos(Ld)}.`;
    const nc = anota('Corte', corto ? 'Corto' : 'Mus', Lc); let x = nc; if (!corto) { const nd = anota('Descarte', tira === 15 ? 'Las cuatro' : [1, 2, 4, 8].includes(tira) ? 'Una carta' : [7, 11, 13, 14].includes(tira) ? 'Tres cartas' : 'Dos cartas', Ld); x = { n: Math.round((nc.n + nd.n) / 2), j: Motor.juicio(Math.max(Lc, Ld)), que: `Corte ${nc.n}, descarte ${nd.n}` }; }
    const sigueTxt = S.pos < 3 ? `Si das mus, los demás lo dan también el ${U.pct(v.pm, 0)} de las veces.` : 'Eres el último: si das mus, hay mus.', f = [0, 1, 2, 3].map(L => fuerza[((S.corrido ? 0 : S.pos) * 330 + v.k) * 4 + L] / 250), rs = Motor.rasgos(rangosDe(S.pos));
    const top = filas.slice(0, 4); if (mia && !top.some(d => d.clave === mia)) top.push(filas.find(d => d.clave === mia));
    detalle(x, `<div class="dos"><div class="${!igual && !cortar ? 'mejor' : ''}"><span class="voz">«Mus»</span><div class="ev">${U.pct(v.mus)}</div>${corto ? '' : '<span class="tuya">Tu decisión</span>'}</div><div class="${!igual && cortar ? 'mejor' : ''}"><span class="voz">«Corto»</span><div class="ev">${U.pct(v.cortar)}</div>${corto ? '<span class="tuya">Tu decisión</span>' : ''}</div></div>
      <p>${txt} Los porcentajes son vuestra probabilidad de ganar el juego. ${sigueTxt}</p>
      <h3>${corto ? 'Si hubiera habido mus' : 'Qué guardar'}</h3><ol class="descartes">${top.map(d => `<li class="${d.clave === mia ? 'tuyo' : ''}"><span>${fichas(d.guarda)}${d.clave === mia ? ' <span>(lo tuyo)</span>' : ''}</span><span>${d === filas[0] ? 'Lo mejor' : (v.mejor.ev - d.ev) / v.tanto < .05 ? 'Igual de bueno' : (v.mejor.ev - d.ev) / v.tanto > 5 ? 'Peor por más de 5' : '−' + U.tantos((v.mejor.ev - d.ev) / v.tanto)}</span></li>`).join('')}</ol>
      <h3>Lo que gana tu pareja contra manos al azar</h3>${['Grande', 'Chica', 'Pares', 'Juego o punto'].map((n, L) => L === 2 && !rs.pares ? '' : `<div class="barra"><span>${n}</span><i style="--w:${(f[L] * 100).toFixed(1)}%"></i><span>${U.pct(f[L], 0)}</span></div>`).join('')}`);
    R.ver.innerHTML = `<b>${PAL[x.j]}, ${x.n}.</b> ${txt}`;
  }
  function tanteoFinal() { // las negadas ya están apuntadas; el resto, por orden
    const L = [], ap = (lado, n, t) => { if (acabado() || !n) return; suma(lado, n); L.push([t, lado, n]); };
    if (S.golpe) return `${quien(S.golpe.g)} ${S.golpe.g === S.pos ? 'llevas' : 'lleva'} ${['la mejor grande', 'la mejor chica', 'los mejores pares', 'el mejor juego', 'el mejor punto'][S.golpe.K]}. <b>${S.n >= 40 ? 'Ganáis' : 'Ganan'} el juego.</b>`;
    for (const r of S.res) { if (!r || r.nada) continue; const K = r.K, N = LANCE[K]; if (r.no !== undefined) { if (K >= 2) ap(r.no, vale(K, r.no), N); continue; } const g = r.solo ? r.lado : mio(ganador(K, r.on)); ap(g, K < 2 ? r.si || 1 : vale(K, g) + (r.si || 0), N); }
    const x = l => { const y = L.filter(z => z[1] === l); return y.length ? U.lista(y.map(z => `${z[0].toLowerCase()} ${z[2]}`)) : 'nada'; };
    return `Al descubrir las cartas os apuntáis ${x(true)}; ellos, ${x(false)}. ${acabado() ? `<b>${S.n >= 40 ? 'Ganáis' : 'Ganan'} el juego.</b>` : `<b>Quedáis ${S.n}&nbsp;a&nbsp;${S.e}.</b>`}`;
  }
  function fin(yo) {
    if (yo !== vez) return; fase = 'fin'; ses.manos++; U.guarda('mus-gto-sesion-2', ses); calla();
    if (S.res) { S.vistas = true; S.ahora = -1; R.sit.innerHTML = tanteoFinal(); sillas(); marcha(); } else R.sit.innerHTML = '';
    if (S.res && S.notas.length) { const m = Math.round(S.notas.reduce((a, x) => a + x.n, 0) / S.notas.length); R.ini.hidden = true; R.res.hidden = false; R.ver.innerHTML = ''; R.res.innerHTML = `<div class="nota"><span class="cifra">${m}</span><div><span class="que">Nota de la mano</span><small>Media de ${S.notas.length === 1 ? 'tu única decisión' : `tus ${S.notas.length} decisiones`}, sobre 100</small></div></div>${lista()}${S.cuerpo ? `<details class="ultima"><summary>Detalle de la última decisión</summary>${S.cuerpo}</details>` : ''}`; }
    R.acc.innerHTML = '<button class="boton" data-a="nueva">Siguiente mano</button>'; if (!estrecha.matches) R.acc.firstChild.focus({ preventScroll: true }); sesion();
    if (estrecha.matches && !S.res) R.res.closest('.panel').scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth', block: 'start' });
  }
  function boton() { const n = [0, 1, 2, 3].filter(i => tira >> i & 1).length; R.acc.innerHTML = `<button class="boton" data-a="descartar"${n ? '' : ' disabled'}>${n ? `Tirar ${n === 4 ? 'las cuatro' : n === 1 ? 'una carta' : (n === 2 ? 'dos' : 'tres') + ' cartas'}` : 'Elige qué tirar'}</button>`; }
  function sesion() { $('#s-manos').textContent = ses.dec; $('#s-media').textContent = ses.dec ? Math.round(ses.suma / ses.dec) : '–'; $('#s-buenas').textContent = ses.dec ? U.pct(ses.buenas / ses.dec, 0) : '–'; $('#borrar').hidden = !ses.dec; $('#otra2').hidden = fase !== 'fin'; }

  // --- entrada
  const contesta = x => { const r = resuelve; resuelve = null; if (r) r(x); };
  function accion(a) {
    if (a === 'nueva') { if (estrecha.matches) scrollTo({ top: 0, behavior: 'auto' }); return nueva(); } if (!resuelve) return;
    if (fase === 'corte' && (a === 'mus' || a === 'corto') || fase === 'descarte' && a === 'descartar' && tira || fase === 'seguir' && a === 'seguir' || fase === 'envite' && /^\d$/.test(a) && R.acc.querySelector(`[data-a="${a}"]`)) contesta(a);
  }
  function toca(i) { if (fase !== 'descarte') return; tira ^= 1 << i; R.mano.children[i].setAttribute('aria-pressed', !!(tira >> i & 1)); boton(); }
  document.addEventListener('click', e => { const a = e.target.closest('[data-a]'), c = e.target.closest('[data-c]'); if (a && !a.disabled) accion(a.dataset.a); else if (c) toca(+c.dataset.c); });
  document.addEventListener('keydown', e => {
    if (e.target.matches('select, input') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
    if (k === 'm') accion('mus'); else if (k === 'c') accion('corto'); else if (k >= '1' && k <= '5') { if (fase === 'descarte') { if (k < '5') toca(+k - 1); } else if (fase === 'envite') accion(String(+k - 1)); } else if (k === 'enter' && !e.target.closest('button, a, summary')) accion(fase === 'fin' ? 'nueva' : fase === 'seguir' ? 'seguir' : 'descartar');
  });
  for (const [id, k] of [['#f-modo', 'modo'], ['#f-pos', 'pos'], ['#f-mar', 'marcador']]) { $(id).value = pref[k]; if ($(id).selectedIndex < 0) $(id).selectedIndex = 0; $(id).addEventListener('change', e => { pref[k] = e.target.value; U.guarda('mus-gto-pref', pref); nueva(); }); }
  $('#f-dud').checked = pref.dudosas; $('#f-dud').addEventListener('change', e => { pref.dudosas = e.target.checked; U.guarda('mus-gto-pref', pref); nueva(); });
  $('#borrar').addEventListener('click', () => { ses = Object.assign({}, CERO); U.guarda('mus-gto-sesion-2', ses); sesion(); });
  window.__mus = { estado: () => ({ S, fase, tira }) };
  nueva();
})();
