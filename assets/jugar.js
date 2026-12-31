/* Mus GTO. Jugar: una situación y una sola decisión. Se enseña el sitio, el tanteo, lo que han dicho los demás y las cartas; se elige, se puntúa y se pasa a otra.
   Hay tres clases: mus, corto o envido; con qué cartas quedarse si hay mus, y qué contestar en un lance. La mano no sigue, pero la nota cuenta todo lo que vendría detrás. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), R = { tab: $('#tablero'), mano: $('#mano'), acc: $('#acciones'), sit: $('#situacion'), res: $('#resultado'), ini: $('#inicio'), tan: $('#tanteo'), mar: $('#marcha'), ver: $('#veredicto'), mon: $('#monte') };
  const NOMBRE = ['Mano', 'Segundo', 'Tercero', 'Postre'], AL = ['a la grande', 'a la chica', 'a pares', 'a juego', 'al punto'], LANCE = ['Grande', 'Chica', 'Pares', 'Juego', 'Punto'], ORD = 99, CIFRA = ['cero', 'una', 'dos', 'tres', 'cuatro'];
  const RANGO = { principio: [0, 14], mitad: [12, 28], final: [28, 39] }, estrecha = matchMedia('(max-width: 1200px)'), CERO = { dec: 0, suma: 0, buenas: 0 }, SES = 'mus-gto-sesion-4', PRE = 'mus-gto-pref-2', Z = [2, 5, 10, ORD];
  let S = null, vez = 0, fase = 'carga', tira = 0, sigue = null, ses = Object.assign({}, CERO, U.lee(SES) || {}), pref = Object.assign({ tipo: '', pos: '', tanteo: '' }, U.lee(PRE) || {});

  const turno = p => Motor.turno(p), antesQue = (q, p) => turno(q) < turno(p), ORDEN = () => [0, 1, 2, 3].map(turno); // se habla por parejas: mano, tercero, segundo y postre
  const mayus = t => t[0].toUpperCase() + t.slice(1), minus = t => t.replace(/^(El|La|Tu)\b/, x => x.toLowerCase()), sorteo = L => { let u = Math.random() * L.reduce((a, x) => a + x[1], 0); for (const [v, w] of L) if ((u -= w) < 0) return v; return L[L.length - 1][0]; }, cuantas = m => [0, 1, 2, 3].filter(i => m >> i & 1).length;
  const obrero = (op, x) => { const r = Motor.mesa(op, x); r.catch(() => {}); return r; }, fichas = r => r.length ? `<span class="fichas">${[...r].sort((a, b) => b - a).map(x => `<span>${Motor.LETRA[x]}</span>`).join('')}</span>` : 'Nada';

  // ---------- hacer una situación ----------
  const rangos = (G, p) => U.rangos(G.m[p]), id = (G, p) => Motor.id(rangos(G, p));
  function saca(G, n) { const o = []; while (o.length < n) { if (!G.mazo.length) { G.mazo = G.tirado; G.tirado = []; G.vi.fill(0); } o.push(G.mazo.splice(U.azar(G.mazo.length), 1)[0]); } return o; }
  function reparte(G) { G.mazo = U.baraja(); G.tirado = []; G.vi = new Array(8).fill(0); G.s = Motor.sit(0); G.hist = []; G.m = [0, 1, 2, 3].map(() => U.ordena(saca(G, 4))); }
  const corta = (G, p) => Math.random() >= Motor.en(G.t, G.s).mu[p * 330 + id(G, p)], todosMus = G => ![0, 1, 2, 3].some(p => corta(G, p));
  function descartan(G) { // un descarte entero, cada uno como lo haría el modelo
    const M = [0, 1, 2, 3].map(p => { const d = Motor.descartar(G.t, G.s, p, rangos(G, p)).uni; let u = Math.random(), i = 0; while (i < d.length - 1 && u >= d[i].w) u -= d[i++].w; return d[i].mask; }), n = M.map(cuantas);
    for (const p of [3, 2, 1, 0]) { const va = G.m[p].filter((_, i) => M[p] >> i & 1); G.tirado.push(...va); G.m[p] = G.m[p].filter((_, i) => !(M[p] >> i & 1)); if (p === G.pos) va.forEach(c => { G.vi[Motor.rango(c.n)]++; }); }
    for (let p = 0; p < 4; p++) G.m[p] = U.ordena(G.m[p].concat(saca(G, n[p]))); G.s = Motor.sigue(G.s, n.reduce((a, b) => a + b, 0)); G.hist.push(n);
  }
  // reparte hasta que haya habido «van» mus y se cumpla «toca». Dos y tres mus seguidos son raros: si después de un descarte alguien cortaría, se repite sólo ese descarte, con otras cartas
  const copia = G => ({ m: G.m.map(x => x.slice()), mazo: G.mazo.slice(), tirado: G.tirado.slice(), vi: G.vi.slice(), hist: G.hist.slice(), s: G.s });
  function conMus(G, van, toca) {
    for (; ;) { reparte(G); let vale = van ? todosMus(G) : toca(); for (let i = 1; i <= van && vale; i++) { const antes = copia(G); vale = false; for (let k = 0; k < 150 && !vale; k++) { Object.assign(G, copia(antes)); descartan(G); vale = i < van ? todosMus(G) : toca(); } } if (vale) return; }
  }
  function alObrero(G) { obrero('mesa', { a: G.t.a, b: G.t.b, t: G.t }); for (const n of G.hist) { for (let p = 0; p < 4; p++) obrero('da', { p }); G.dice = obrero('descarta', { n }); } }
  function tanteo() { const r = RANGO[pref.tanteo] || [0, 39], x = () => r[0] + U.azar(r[1] - r[0] + 1); let a, b; do { a = x(); b = x(); } while (Math.abs(a - b) > 22); return [a, b]; } // sin partidas ya decididas
  const valora = (G, p) => Motor.valorar(G.t, G.s, p, rangos(G, p), ...(p % 2 === G.pos % 2 ? [G.nos, G.ellos] : [G.ellos, G.nos]), p === G.pos ? G.vi : null);
  // el motor lleva la cuenta de una sola mano, así que las situaciones se preparan de una en una; si ya no hace falta, se deja a medias
  let cola = Promise.resolve(), actual = null; const YA = new Error('Cancelada'), sigo = G => { if (G.fuera) throw YA; };
  function prepara() { if (actual) actual.fuera = true; const G = actual = {}, r = cola.then(() => { sigo(G); return monta(G); }); cola = r.catch(() => {}); return r; }
  async function monta(G) {
    Object.assign(G, { tipo: pref.tipo || sorteo([['mus', .5], ['tirar', .27], ['lance', .23]]), pos: pref.pos === '' ? U.azar(4) : +pref.pos }); [G.nos, G.ellos] = tanteo(); const par = G.pos % 2 === 0; G.t = await Motor.tablas(par ? G.nos : G.ellos, par ? G.ellos : G.nos); G.tanto = Motor.tanto(G.nos, G.ellos);
    if (G.tipo === 'lance') return deLance(G);
    const van = sorteo(G.tipo === 'mus' ? [[0, .58], [1, .34], [2, .08]] : [[0, .54], [1, .46]]), toca = () => G.tipo === 'mus' ? !Motor.antes(G.pos).some(p => corta(G, p)) : todosMus(G); let vale;
    do { // un reparto en el que hayan dado mus los que toca y en el que haya algo que pensar
      conMus(G, van, toca); sigo(G); G.v = valora(G, G.pos); const o = G.v.uni.map(d => d.ev).sort((x, y) => y - x), x = (o[0] - o[1]) / G.tanto, c = G.v.corta; vale = Math.random() < (G.tipo === 'mus' ? c > .9 ? .6 : c > .1 ? 1 : .22 : x < .15 ? .35 : x < 1.1 ? 1 : .25); } while (!vale);
    alObrero(G); const p = G.pos, h = id(G, p), dan = G.tipo === 'mus' ? Motor.antes(p) : [0, 1, 2, 3]; for (const q of dan) obrero('da', { p: q }); G.creen = obrero('lleva', { p, h });
    if (G.tipo === 'mus') { G.pide = (z, pz) => obrero('juicio', { p, h, tras: G.v.mejor.ev, z, pz }); G.cuentas = G.pide(Z); }
    G.luego = obrero('despues', { p, faltan: [0, 1, 2, 3].filter(q => !dan.includes(q)) }); return G;
  }
  // un lance: se juega como en una mesa normal hasta que te toca hablar
  async function deLance(G) {
    for (; ;) {
      sigo(G); const nos0 = G.nos0 ??= G.nos, ellos0 = G.ellos0 ??= G.ellos; G.nos = nos0; G.ellos = ellos0;
      const K = sorteo([[0, .27], [1, .1], [2, .3], [3, .33]]); let c, f, on, punto, k = 0, vale;
      do { reparte(G); for (c = -1; c < 0;) { for (const p of ORDEN()) if (c < 0 && (corta(G, p) || G.hist.length > 5 && p === 3)) c = p; if (c < 0) descartan(G); } f = [0, 1, 2, 3].map(p => Motor.rasgos(rangos(G, p))); punto = !f.some(x => x.juego); on = f.map(x => K < 2 || (K === 2 ? !!x.pares : punto || x.juego)); vale = on[G.pos] && on[(G.pos + 1) % 4] | on[(G.pos + 3) % 4]; } while (!vale && ++k < 600);
      if (!vale) continue; Object.assign(G, { K: K === 3 && punto ? 4 : K, on, f, punto, cortador: c, antes: [], dichos: [] }); alObrero(G); for (const p of Motor.antes(c)) obrero('da', { p }); obrero('corta', { p: c }); obrero('envites');
      const marca = [G.nos, G.ellos], tantos = () => G.pos % 2 ? [marca[1], marca[0]] : marca; let fin = false;
      for (let i = 0; i < K && !fin; i++) { // los lances de antes, sin enseñarlos
        const q = f.map(x => i < 2 || !!x.pares), nos = q.some((x, p) => x && p % 2 === G.pos % 2), ellos = q.some((x, p) => x && p % 2 !== G.pos % 2); if (i === 2) obrero('anuncia', { l: 2, tiene: q }); let r = { txt: nos || ellos ? (nos ? 'Sólo vosotros' : 'Sólo ellos') : 'Nadie lleva', F: null, cam: [] };
        if (nos && ellos) { r = await juega(G, i, q); sigo(G); if (r.F.tipo === 0 && r.F.st === ORD) { fin = true; break; } const nuestro = r.F.lado === G.pos % 2; if (r.F.tipo === 1) marca[nuestro ? 0 : 1] += r.F.st; r.txt = r.F.tipo === 0 ? (r.F.st ? `${r.F.st}, querido` : 'En paso') : `${r.F.st} para ${nuestro ? 'vosotros' : 'ellos'}`; }
        G.antes.push(r.txt); if (marca[0] >= 40 || marca[1] >= 40) { fin = true; break; } const [a, b] = tantos(); obrero('acaba', { l: i, on: mascara(q), tipo: r.F ? r.F.tipo : 2, lado: r.F ? r.F.lado : 0, st: r.F ? r.F.st : 0, camino: r.cam, a, b });
      }
      if (fin) continue; if (K > 1) obrero('anuncia', { l: K, tiene: f.map(x => K === 2 ? !!x.pares : x.juego) }); [G.nos, G.ellos] = marca; G.tanto = Motor.tanto(G.nos, G.ellos);
      const base = { l: G.K, on: mascara(on), jug: G.pos, manos: [0, 1, 2, 3].map(p => id(G, p)) }, arb = await obrero('abre', Object.assign({ z: Z, s: [5, ORD] }, base)); sigo(G);
      for (let n = 0; n < 60; n++) { // un camino hasta ti; si se puede, con un envite de por medio
        let x = 0, ult = null; const cam = [], D = []; while (x >= 0 && arb.N[x].p !== G.pos) { const N = arb.N[x], i = alAzar(N.fr), a = N.cant[i]; if (N.tipo && a > 0) { x = -1; break; } if (N.tipo && a < 0) { x = -1; break; } cam.push(a); D.push([N.p, dicho(N, a), tono(N, a)]); if (a > 0) ult = { p: N.p, n: a }; x = N.hijo[i]; }
        if (x < 0 || (!ult && n < 34 && Motor.antes(G.pos).some(p => on[p]))) continue; const N = arb.N[x], m = Math.max(...N.ev); if (!N.tipo && n < 50 && m - N.ev[0] < .08 && Math.random() < .7) continue;
        Object.assign(G, { N, ult, dichos: D }); G.rehace = async a => { const o = N.tipo ? { z: Z, s: [5, a, ORD], ps: [0, 1, 0] } : { z: [2, 5, 10, a, ORD], pz: [0, 0, 0, 1, 0], s: [5, ORD] }, A = await obrero('abre', Object.assign(o, base)); let y = 0; for (const c of cam) y = A.N[y].hijo[A.N[y].cant.indexOf(c)]; return A.N[y]; }; return G;
      }
    }
  }
  const mascara = on => on.reduce((a, x, p) => a | (x ? 1 << p : 0), 0), alAzar = w => { let u = Math.random(), i = 0; while (i < w.length - 1 && u >= w[i]) u -= w[i++]; return i; };
  async function juega(G, K, on) { // un lance entero, jugado por el modelo
    const base = { l: K, on: mascara(on), jug: -1, manos: [0, 1, 2, 3].map(p => id(G, p)) }; let arb = await obrero('abre', Object.assign({ z: Z, s: [5, ORD] }, base)), x = 0, cam = [];
    for (; ;) { if (x < 0) return { F: arb.F[x], cam }; const N = arb.N[x], i = alAzar(N.fr), a = N.cant[i]; cam.push([x, i]); if (N.tipo && a > 0) { arb = await obrero('sube', Object.assign({ s: [5, ORD], camino: cam, q: N.p, pri: N.de, no: N.si, si: a === ORD ? ORD : N.si + a }, base)); x = 0; cam = []; continue; } x = N.hijo[i]; }
  }
  const dicho = (N, c) => N.tipo ? c === 0 ? 'No quiero' : c < 0 ? 'Quiero' : c === ORD ? 'Órdago' : `${c} más` : c === 0 ? 'Paso' : c === ORD ? 'Órdago' : `Envido ${c}`;
  const tono = (N, c) => c === 0 ? (N.tipo ? 'no' : 'paso') : c < 0 ? 'si' : c === ORD ? 'ord' : c < 5 ? 'e2' : c < 10 ? 'e5' : 'e10';

  // ---------- enseñarla ----------
  const LADO = ['#yo', '#der', '#arriba', '#izq'], silla = p => $(LADO[(p - S.pos + 4) % 4]), quien = p => p === S.pos ? 'Tú' : (p - S.pos + 4) % 4 === 2 ? 'Tu compañero' : p ? `El ${NOMBRE[p].toLowerCase()}` : 'La mano';
  function di(p, t, clase) { const e = silla(p).querySelector('.dice'); e.className = 'dice ' + clase; e.innerHTML = t ? `<span>${t}</span>` : ''; if (t) { void e.offsetWidth; e.classList.add('sale'); } }
  function pinta() {
    const ult = S.hist[S.hist.length - 1], n = S.mazo.length, m = S.tirado.length;
    for (let d = 0; d < 4; d++) { const p = (S.pos + d) % 4, e = $(LADO[d]); e.querySelector('.dice').className = 'dice'; e.querySelector('.dice').innerHTML = ''; e.querySelector('.quien').innerHTML = `<span class="placa${p ? '' : ' es-mano'}">${NOMBRE[p]}</span><small class="lado">${['Tú', 'Contrario', 'Tu compañero', 'Contrario'][d]}</small><small class="habla">Habla${d ? '' : 's'} ${turno(p) + 1}.º</small>${ult ? `<span class="pidio" role="img" aria-label="${d ? 'Pidió' : 'Pediste'} ${CIFRA[ult[p]]}">${d ? 'Pidió' : 'Pediste'}${'<i></i>'.repeat(ult[p])}</span>` : ''}`; if (d) e.querySelector('.cs').innerHTML = `<i>${Naipes.dorso()}</i>`.repeat(4); }
    const borde = Array.from({ length: Math.ceil(n / 2) }, (_, i) => `${((i + 1) * .9).toFixed(1)}px ${((i + 1) * .9).toFixed(1)}px 0 ${i % 2 ? '#f2e4c2' : '#b9a57c'}`).concat('4px 8px 14px rgba(20,14,6,.5)').join(','), q = n > 1 ? `Quedan ${n} cartas en el mazo` : n ? 'Queda una carta en el mazo' : 'No queda ninguna carta en el mazo';
    R.mon.className = 'monte ' + (R.tab.dataset.mazo = ['so', 'se', 'ne', 'no'][(4 - S.pos) % 4]); R.mon.setAttribute('aria-label', q); R.mon.innerHTML = `<div class="mazo${n ? '' : ' vacio'}">${n ? Naipes.dorso().replace('<img ', `<img style="box-shadow:${borde}" `) : ''}</div>${m ? `<div class="tirado">${Array.from({ length: Math.min(8, Math.ceil(m / 2)) }, (_, i) => Naipes.dorso().replace('<img ', `<img style="transform:translate(${[0, 5, -4, 7, 2, -6, 4, -2][i]}px,${[3, -2, 5, 1, -4, 2, 6, 0][i]}px) rotate(${[8, -17, 31, -6, 19, -34, 3, 24][i]}deg)" `)).join('')}</div>` : ''}<p>${n === 1 ? 'Queda' : 'Quedan'} <b>${n}</b></p>`;
    const x = (v, t) => `<div class="par"><span class="num">${v}</span><span class="nombre">${t}</span>${U.piedras(v)}</div>`; R.tan.innerHTML = x(S.nos, 'Nosotros') + x(S.ellos, 'Ellos');
    R.mar.hidden = S.tipo !== 'lance'; R.mar.innerHTML = S.tipo === 'lance' ? ['Grande', 'Chica', 'Pares', S.K === 4 ? 'Punto' : 'Juego'].map((t, i) => { const a = Math.min(S.K, 3); return `<li${i === a ? ' aria-current="step"' : ''}><b>${t}</b><span>${i < a ? S.antes[i] : i === a ? 'Ahora' : ''}</span></li>`; }).join('') : '';
    R.tab.classList.toggle('de-lance', S.tipo === 'lance'); cartas(S.tipo === 'tirar'); if (S.tipo === 'lance') S.dichos.forEach(([p, t, c]) => di(p, t, c)); else for (const p of S.tipo === 'mus' ? Motor.antes(S.pos) : [0, 1, 2, 3]) di(p, 'Mus', 'mus');
  }
  function cartas(libre) { R.mano.className = 'mano4' + (libre ? ' eligiendo' : ''); R.mano.innerHTML = S.m[S.pos].map((c, i) => `<button class="carta" data-c="${i}" aria-pressed="false"${libre ? '' : ' disabled'}>${U.carta(c)}</button>`).join(''); }
  // en qué orden se habla: la mano y el tercero, y luego el segundo y el postre
  const hanDado = (p, van) => { const v = van ? 'vuelto a dar' : 'dado'; return !p ? ' y hablas primero' : p === 2 ? ` y hablas después de la mano, tu compañero, que ha ${v} mus` : p === 1 ? `. Han hablado la mano y el tercero, y los dos han ${v} mus` : ` y hablas el último. Los otros tres han ${v} mus`; };
  function cuenta() { // lo que hay que saber, en dos frases
    const p = S.pos, van = S.hist.length, yaVan = van ? `${van === 1 ? 'Ya ha habido un mus' : 'Ya van dos mus'} y ${S.mazo.length > 1 ? `quedan ${S.mazo.length} cartas` : S.mazo.length ? 'queda una carta' : 'no quedan cartas'} en el mazo. ` : '', eres = `Eres ${NOMBRE[p].toLowerCase()}`;
    if (S.tipo === 'mus') return `<b>¿Mus, corto o envido?</b> <span>${yaVan}${eres}${hanDado(p, van)}.</span>`;
    if (S.tipo === 'tirar') return `<b>Hay mus. ¿Con qué cartas te quedas?</b> <span>${yaVan}${eres}. Toca las que quieras tirar.</span>`;
    const u = S.ult, antes = S.on.some((x, q) => x && antesQue(q, p)), quedan = S.on.some((x, q) => x && antesQue(p, q)); return `<b>${mayus(AL[S.K])}. ¿Qué dices?</b> <span>${eres}. ${u ? u.n === ORD ? `${quien(u.p)} echa un órdago.` : `${quien(u.p)} envida ${u.n}.` : antes ? quedan ? 'Los que hablaban antes han pasado.' : 'Todos han pasado y cierras tú.' : 'Hablas primero.'} ${S.cortador === p ? 'Has cortado tú' : `Ha cortado ${minus(quien(S.cortador))}`}${van ? `, tras ${van === 1 ? 'un mus' : `${CIFRA[van] || van} mus`}` : ''}.</span>`;
  }
  const envidar = (texto, ini, min, max) => `<span class="envida"><button class="paso" data-p="-1" aria-label="Menos">−</button><input id="cuanto" type="number" inputmode="numeric" min="${min}" max="${max}" value="${Math.min(ini, max)}" aria-label="Cuántos tantos"><button class="paso" data-p="1" aria-label="Más">+</button><button class="boton ro dicho" data-a="envido">${texto}</button></span>`;
  const modo = () => S.tirando ? 'tirar' : S.tipo;              // quien da mus elige después qué tira
  function botones() {
    const max = 40 - Math.min(S.nos, S.ellos); if (modo() === 'mus') return `<button class="boton az dicho" data-a="mus">Mus</button><button class="boton ro dicho" data-a="0">Corto</button>${envidar('Envido', 2, 2, Math.max(3, max))}<button class="boton or dicho" data-a="${ORD}">Órdago</button>`;
    if (modo() === 'tirar') { const n = cuantas(tira); return `<button class="boton" data-a="tirar"${n ? '' : ' disabled'}>${n ? n === 4 ? 'Tirar las cuatro' : `Tirar ${CIFRA[n]} y guardar ${CIFRA[4 - n]}` : 'Tira al menos una'}</button>`; }
    const N = S.N, ord = N.si === ORD; return `<button class="boton blanco dicho" data-a="0">${N.tipo ? 'No quiero' : 'Paso'}</button>${N.tipo ? '<button class="boton az dicho" data-a="-1">Quiero</button>' : ''}${ord ? '' : envidar(N.tipo ? 'Más' : 'Envido', N.tipo ? 5 : 2, N.tipo ? 1 : 2, Math.max(3, max - (N.tipo ? N.si : 0))) + `<button class="boton or dicho" data-a="${ORD}">Órdago</button>`}`;
  }

  async function nueva() {
    const yo = ++vez; fase = 'carga'; tira = 0; R.res.hidden = true; R.ini.hidden = false; R.ver.innerHTML = ''; R.acc.innerHTML = ''; R.tab.classList.remove('hecha'); const lista = sigue; sigue = null; const t = setTimeout(() => { if (yo === vez) { R.sit.innerHTML = 'Barajando…'; } }, 250);
    try { const G = await (lista || prepara()); if (yo !== vez) return; clearTimeout(t); S = G; pinta(); R.sit.innerHTML = cuenta(); R.acc.innerHTML = botones(); fase = 'decide'; if (S.dice) S.dice.then(d => { S.lee = d; }); }
    catch (e) { clearTimeout(t); if (yo !== vez || e === YA) return; R.sit.innerHTML = `${e.message}. Comprueba la conexión y vuelve a intentarlo.`; R.acc.innerHTML = '<button class="boton" data-a="nueva">Reintentar</button>'; }
  }
  async function espero(v, yo) { const t = setTimeout(() => { if (yo === vez) R.acc.innerHTML = '<p class="pensando">Haciendo las cuentas…</p>'; }, 200); try { return await v; } finally { clearTimeout(t); } }

  // ---------- puntuarla ----------
  const LAN = () => ['Grande', 'Chica', 'Pares', 'Juego'], num = x => Math.abs(x) < .05 ? '0' : (x > 0 ? '+' : '−') + U.n1(Math.abs(x));
  const saldo = (v, tope) => v.map((x, i) => `<div><span>${LAN()[i]}</span><i class="${x < 0 ? 'menos' : 'mas'}" style="--w:${Math.min(50, Math.abs(x) / tope * 50).toFixed(1)}%"></i><b>${num(x)}</b></div>`).join('');
  const lista = (O, el, mejor) => `<ol class="opciones">${O.map((o, i) => `<li class="${i === el ? 'tuyo' : ''}${i === mejor ? ' mejor' : ''}"><span>${o.t}</span><i style="--w:${Math.max(2, 100 * Math.exp(-o.L / 1.4)).toFixed(0)}%"></i><span>${i === mejor ? 'Lo mejor' : o.L < .1 ? 'Casi igual' : U.menos(o.L)}</span></li>`).join('')}</ol>`;
  // cortar o dar mus: de cada cien veces, cuántas se hace cada cosa
  const veces = (c, tuyo) => `<ol class="opciones dos">${[['Cortar', c], ['Dar mus', 1 - c]].map(([t, f], i) => `<li class="${i === tuyo ? 'tuyo' : ''}${f >= .5 ? ' mejor' : ''}"><span class="voz">${t}</span><i style="--w:${Math.max(1, f * 100).toFixed(0)}%"></i><span>${U.pct(f, 0)}</span></li>`).join('')}</ol>`;
  function daMus() { // los demás también dan mus: falta decir con qué cartas te quedas
    S.tirando = true; tira = 0; di(S.pos, 'Mus', 'mus'); [0, 1, 2, 3].filter(q => antesQue(S.pos, q)).sort((a, b) => turno(a) - turno(b)).forEach((q, i) => setTimeout(() => { if (S.tirando) di(q, 'Mus', 'mus'); }, 170 * (i + 1)));
    cartas(true); R.sit.innerHTML = '<b>Hay mus. ¿Con qué cartas te quedas?</b> <span>Toca las que quieras tirar. La nota cuenta el mus y el descarte.</span>'; R.acc.innerHTML = botones(); if (!estrecha.matches) R.mano.firstChild.focus({ preventScroll: true });
  }
  async function decide(a) {
    if (fase !== 'decide') return; if (a === 'mus' && !S.tirando) return daMus(); const yo = vez, tipo = S.tipo, cant = a === 'envido' ? limpia($('#cuanto')) : /^-?\d+$/.test(a) ? +a : null; fase = 'cuentas'; R.acc.innerHTML = ''; R.mano.querySelectorAll('.carta').forEach(b => { b.disabled = true; }); let r;
    if (tipo === 'mus' && !S.tirando) di(S.pos, cant === 0 ? 'Corto' : cant === ORD ? 'Órdago' : `Envido ${cant}`, cant === 0 ? 'corto' : cant === ORD ? 'ord' : cant < 5 ? 'e2' : cant < 10 ? 'e5' : 'e10'); if (tipo === 'lance') di(S.pos, dicho(S.N, cant), tono(S.N, cant));
    try { r = await espero(tipo === 'mus' ? deMus(cant) : tipo === 'tirar' ? deTirar() : deEnvite(cant), yo); } catch (e) { if (yo === vez) { fase = 'fin'; R.sit.innerHTML = `${e.message}.`; R.acc.innerHTML = '<button class="boton" data-a="nueva">Otra situación</button>'; } return; } if (yo !== vez) return;
    const L = r.L ?? Math.max(0, r.O[r.el].L), n = Motor.nota(L), j = Motor.nivel(n), P = { optimo: 'Perfecto', bien: 'Bien', flojo: 'Flojo', error: 'Error' }[j]; ses.dec++; ses.suma += n; ses.buenas += L <= Motor.POCO; U.guarda(SES, ses); sesion();
    const frase = r.frase || (r.el === r.mejor ? 'Es lo mejor que podías hacer.' : L <= .1 ? 'Vale lo mismo que lo mejor.' : L <= Motor.POCO ? `Lo mejor es ${junto(r.O[r.mejor].f + ',')} pero sólo por ${U.tantos(L)}: es cuestión de estilo.` : `Lo mejor es ${junto(r.O[r.mejor].f + '.')} ${pierdes(L)}`);
    R.ver.innerHTML = `<b>${P}, ${n}.</b> ${frase}`; R.ini.hidden = true; R.res.hidden = false; R.res.innerHTML = `<div class="nota"><span class="cifra">${n}</span><p><b>${P}</b>${frase}</p></div>${r.lista ?? lista(r.O, r.el, r.mejor)}${r.mas}${pista(r.B)}`; R.tab.classList.add('hecha');
    fase = 'fin'; R.acc.innerHTML = '<button class="boton" data-a="nueva">Otra situación</button>'; if (!estrecha.matches) R.acc.firstChild.focus({ preventScroll: true }); setTimeout(() => { if (yo === vez && !sigue) { const s = sigue = prepara(); s.catch(() => { if (sigue === s) sigue = null; }); } }, 60);
  }
  const pierdes = L => `Con lo tuyo se pierden ${U.tantos(L)}.`.replace('pierden un tanto', 'pierde un tanto');
  const junto = t => t.replace(/<span class="fichas">.*<\/span>[.,:]/, x => `<span class="nb">${x}</span>`); // que el punto no se quede solo en otra línea
  const limpia = e => Math.min(+e.max, Math.max(+e.min, parseInt(e.value, 10) || +e.min)), tomaNet = (net, w) => [0, 1, 2, 3].map(l => w.reduce((s, x, h) => s + (x ? x * net[h * 4 + l] : 0), 0));
  const mayor = (d, a, b) => { const i = d.reduce((m, x, k) => Math.abs(x) > Math.abs(d[m]) ? k : m, 0); return { i, t: ['la grande', 'la chica', 'los pares', 'el juego'][i], d: d[i], a: a[i], b: b[i] }; }, dos = (t1, a, t2, b) => { const tope = Math.max(1, ...a.map(Math.abs), ...b.map(Math.abs)); return `<div class="dos-saldos"><figure><figcaption>${t1}</figcaption><div class="saldo">${saldo(a, tope)}</div></figure><figure><figcaption>${t2}</figcaption><div class="saldo">${saldo(b, tope)}</div></figure></div>`; };
  async function deMus(cant) {
    const raro = cant > 0 && !Z.includes(cant), v = await (raro ? S.pide([2, 5, 10, cant, ORD], [0, 0, 0, 1, 0]) : S.cuentas), u = S.v.uni.slice().sort((x, y) => y.ev - x.ev), mia = S.tirando ? u.find(d => d.clave === S.v.ds.find(x => x.mask === tira).clave) : u[0], falla = (u[0].ev - mia.ev) / S.tanto, mus = !!S.tirando, c = v.corta, h = rangos(S, S.pos);
    // cómo cortar: aquí sí se cuentan los tantos que deja cada cosa
    const m = Math.max(...v.vale), O = v.cant.map((k, i) => ({ k, L: (m - v.vale[i]) / S.tanto })).sort((x, y) => x.k - y.k).map(o => Object.assign(o, { t: `<span class="voz">${o.k === 0 ? 'Corto' : o.k === ORD ? 'Órdago' : `Envido ${o.k}`}</span>`, f: o.k === 0 ? 'cortar y pasar a la grande' : o.k === ORD ? 'echar un órdago' : `envidar ${o.k}` })), mejor = O.findIndex(o => o.L < 1e-9), el = mus ? -1 : O.findIndex(o => o.k === cant);
    const Lc = Motor.falta(mus ? 1 - c : c), Ld = mus ? falla : O[el].L, L = Lc + Ld, grave = Lc > Motor.POCO, que = d => d.guarda.length ? `guardar ${fichas(d.guarda)}` : 'tirar las cuatro', t = x => U.tantos(x);
    let frase = `${grave && c >= .8 ? 'Hay que cortar. ' : ''}${U.conQue(h)} ${U.cuanto(c)}.`; if (!grave) { if (mus) { if (Ld <= .1) frase += ' Y tiras bien.'; else if (Ld <= Motor.POCO) frase += ` ${junto(mayus(que(u[0])) + ' ')} gana sólo ${t(Ld)} más.`; else frase += ` Pero había que ${junto(que(u[0]) + ':')} con tu descarte se pierden ${t(Ld)}.`.replace('pierden un tanto', 'pierde un tanto'); } else if (Ld > .1) frase += Ld <= Motor.POCO ? ` ${mayus(O[mejor].f)} gana sólo ${t(Ld)} más.` : ` Lo mejor era ${O[mejor].f}. ${pierdes(Ld)}`; }
    // lo que deja en cada lance lo que se suele hacer: jugar estas cartas o cambiarlas
    const net = await S.luego, B = await S.creen, tras = Motor.queda(S.t, S.s, S.pos, h, mia.guarda, S.vi), por = porque(c, mus, h, u[0], Motor.queda(S.t, S.s, S.pos, h, u[0].guarda, S.vi)), juega = c >= .5, ver = juega ? v.net : tomaNet(net, tras);
    const F = u.slice(0, 3); if (mus && !F.includes(mia)) F.push(mia); const tirar = mus ? `<h3>Con qué quedarse</h3>${lista(F.map(d => ({ L: (u[0].ev - d.ev) / S.tanto, t: fichas(d.guarda) })), F.indexOf(mia), 0)}` : '', corto = !mus || c > .4 ? `<h3>Cómo cortar</h3>${lista(O, el, mejor)}` : '';
    return { L, frase, B, lista: `<h3>Cuántas veces se hace</h3>${veces(c, mus ? 1 : 0)}`, mas: `${por ? `<p class="por">${por}</p>` : ''}${tirar}${corto}<h3>Lo que deja en cada lance</h3><div class="saldo">${saldo(ver, Math.max(1, ...ver.map(Math.abs)))}</div><p class="glosa">Tantos de media para vuestra pareja ${juega ? 'con estas cartas' : `después de un mus, guardando ${fichas(mia.guarda)}`}.</p>` };
  }
  async function deTirar() {
    const p = S.pos, u = S.v.uni.slice().sort((x, y) => y.ev - x.ev), mia = S.v.ds.find(d => d.mask === tira), k = u.findIndex(d => d.clave === mia.clave), F = u.slice(0, 4); if (k > 3) F.push(u[k]); const texto = d => d.guarda.length ? `guardar ${fichas(d.guarda)}` : 'tirar las cuatro', O = F.map(d => ({ d, L: (u[0].ev - d.ev) / S.tanto, t: fichas(d.guarda), f: texto(d) })), el = F.findIndex(d => d.clave === mia.clave);
    const net = await S.luego, q = d => tomaNet(net, Motor.queda(S.t, S.s, p, rangos(S, p), d.guarda, S.vi)), otra = el ? 0 : 1, A = q(F[el]), B = q(F[otra]), g = mayor(A.map((x, i) => x - B[i]), A, B), v = Motor.vienen(S.t, S.s, p, rangos(S, p), F[el].guarda, S.vi);
    return { O, el, mejor: 0, B: await S.creen, mas: `<h3>Lo que deja en cada lance</h3>${dos(`Lo tuyo, ${fichas(F[el].guarda)}`, A, `${el ? 'Lo mejor' : 'La segunda opción'}, ${fichas(F[otra].guarda)}`, B)}<p class="glosa">Tantos de media para vuestra pareja, con lo que pueda entrar. Donde más se separan es en ${g.t}: ${num(g.a)} frente a ${num(g.b)}.</p><h3>Qué puede entrar</h3>${barras(v)}` };
  }
  function barras(v) { // de cada valor, prob. de que la próxima carta sea esa
    const G = a => [['r', a[7]], ['f', a[6] + a[5]], ['b', a[1] + a[2] + a[3] + a[4]], ['a', a[0]]], b = (t, a) => `<span>${t}</span><div>${G(a).map(([c, x]) => `<i class="${c}" style="flex:${x.toFixed(4)}">${x > .07 ? U.pct(x, 0) : ''}</i>`).join('')}</div>`, l = v.barajadas > .005;
    return `<div class="viene">${v.barajadas < .995 ? b('Del mazo', v.mazo) : ''}${l ? b('De lo tirado', v.monton) : ''}</div><ul class="cla"><li><i class="r"></i>Rey</li><li><i class="f"></i>Caballo o sota</li><li><i class="b"></i>De siete a cuatro</li><li><i class="a"></i>As</li></ul>${l && v.barajadas < .995 ? `<p class="glosa">El mazo no llega para todos. ${U.pct(v.barajadas, 0)} de lo que te sirvan saldrá de lo tirado, ya barajado.</p>` : ''}`;
  }
  async function deEnvite(c) {
    const N = S.N.cant.includes(c) ? S.N : await S.rehace(c), m = Math.max(...N.ev), orden = N.cant.map((x, i) => i).sort((x, y) => (N.cant[x] < 0 ? .5 : N.cant[x]) - (N.cant[y] < 0 ? .5 : N.cant[y])), que = i => { const x = N.cant[i]; return N.tipo ? x === 0 ? 'no querer' : x < 0 ? 'querer' : x === ORD ? 'echar un órdago' : `envidar ${x} más` : x === 0 ? 'pasar' : x === ORD ? 'echar un órdago' : `envidar ${x}`; };
    const O = orden.map(i => ({ c: N.cant[i], L: m - N.ev[i], t: `<span class="voz">${dicho(N, N.cant[i])}</span>`, f: que(i), y: N.mesa[i] })), el = O.findIndex(o => o.c === c);
    return { O, el, mejor: O.findIndex(o => o.L === 0), mas: `<p class="glosa">En una mesa normal, con tus cartas se hace lo tuyo el ${U.pct(O[el].y, 0)} de las veces. Cuenta lo que se sabe de cada uno: quién ha cortado${S.hist.length ? ', cuántas cartas pidió' : ''}${S.K ? ' y qué ha pasado en los lances de antes' : ''}. Y también lo que queda por jugar detrás.</p>` };
  }
  // lo que se sabe de los demás: por las cartas que han pedido y, si toca hablar de mus, por haberlo dado
  const pista = B => { const b = B || S.lee, ult = S.hist[S.hist.length - 1]; return b && (B || ult) ? `<details class="leen"><summary>${B ? 'Lo que llevan los demás' : 'Lo que dicen sus descartes'}</summary><table class="pista"><tr><th></th><th>Pares</th><th>Juego</th><th>31</th></tr>${[1, 2, 3].map(d => (S.pos + d) % 4).map(p => `<tr><td>${quien(p)}${ult ? `, ${CIFRA[ult[p]]}` : ''}</td><td>${U.pct(b[p].pares, 0)}</td><td>${U.pct(b[p].juego, 0)}</td><td>${U.pct(b[p].una, 0)}</td></tr>`).join('')}</table></details>` : ''; };
  // el porqué, en una frase. c: veces que se corta; mus: si has dado mus; d: con qué te quedarías; tras: con qué manos acabarías
  function porque(c, mus, h, d, tras) {
    const p = S.pos, f = Motor.rasgos(h), faltan = 40 - S.ellos, fuerte = Motor.CLASE[Motor.id(h)] < 6, final = Math.min(S.nos, S.ellos) > 35;
    if (S.nos === 39 && S.ellos === 39) return 'A 39 iguales casi todo se decide en la grande, que va la primera: quien la lleva buena echa el órdago ahí y no deja llegar a los demás lances.';
    if (fuerte && c < .8) return faltan <= 4 ? `A ellos les falta${faltan > 1 ? 'n' : ''} ${faltan > 1 ? CIFRA[faltan] : 'uno'}, y la grande y la chica se cuentan antes que ${f.pts === 31 && f.pares !== 'duples' ? 'el juego' : 'los pares y el juego'}: pueden salir antes de que cobres lo tuyo.` : final ? 'Con las dos parejas tan cerca, puede que no se lleguen a contar todos los lances.' : '';
    if (fuerte && mus) return f.pts === 31 || f.pares === 'duples' ? `Si no corta nadie, tienes que tirar al menos una carta, y adiós a ${f.pts === 31 ? 'la treinta y una' : 'los duples'}.` : 'Ya llevas lo que los demás buscan con un mus. Si no corta nadie, a los otros tres les entran cartas nuevas.';
    if (!fuerte && c > .2) return p === 3 ? 'Los otros tres han dado mus: ninguno lleva una mano de cortar, y lo tuyo vale más de lo que parece.' : p === 1 ? 'La mano y el tercero han dado mus: ninguno de los dos lleva una mano de cortar.' : final ? 'Tan cerca del final, los primeros lances valen más que lo que venga con un mus.' : '';
    if (!fuerte) { const x = tras.reduce((s, w, i) => s + (Motor.CLASE[i] < 6 ? w : 0), 0); return `Con un mus, ${d.guarda.length ? `guardando ${junto(fichas(d.guarda) + ',')}` : 'aunque tires las cuatro,'} el ${U.pct(x, 0)} de las veces te queda una mano de cortar.`; }
    return '';
  }
  function sesion() { $('#s-dec').parentNode.innerHTML = `<b id="s-dec">${ses.dec}</b> ${ses.dec === 1 ? 'decisión' : 'decisiones'}`; $('#s-media').textContent = ses.dec ? Math.round(ses.suma / ses.dec) : '–'; $('#s-buenas').textContent = ses.dec ? U.pct(ses.buenas / ses.dec, 0) : '–'; $('#borrar').hidden = !ses.dec; }

  // ---------- manos a la obra ----------
  R.tab.addEventListener('click', e => {
    const c = e.target.closest('.carta'), b = e.target.closest('[data-a]'), p = e.target.closest('[data-p]'); if (c && fase === 'decide' && modo() === 'tirar') { tira ^= 1 << +c.dataset.c; c.setAttribute('aria-pressed', !!(tira >> +c.dataset.c & 1)); R.acc.innerHTML = botones(); return; }
    if (p) { const i = $('#cuanto'); i.value = Math.min(+i.max, Math.max(+i.min, limpia(i) + +p.dataset.p)); return; } if (!b || b.disabled) return; if (b.dataset.a === 'nueva') nueva(); else decide(b.dataset.a);
  });
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /SELECT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(), en = e.target.id === 'cuanto', pulsa = s => { const b = R.acc.querySelector(s); if (b && !b.disabled) { e.preventDefault(); b.click(); } };
    if (en) { if (k === 'enter') pulsa('[data-a=envido]'); return; } if (fase === 'fin') { if (k === 'n') pulsa('[data-a=nueva]'); return; } if (fase !== 'decide') return;
    if (modo() === 'tirar') { if (/^[1-4]$/.test(k)) R.mano.children[+k - 1].click(); if (k === 't') pulsa('[data-a=tirar]'); return; } if (k === 'm') pulsa('[data-a=mus]'); if (k === 'c' || k === 'p') pulsa('[data-a="0"]'); if (k === 'q') pulsa('[data-a="-1"]'); if (k === 'e') pulsa('[data-a=envido]'); if (k === 'o') pulsa(`[data-a="${ORD}"]`); if (k === 'arrowup' || k === 'arrowdown') { const b = R.acc.querySelector(`[data-p="${k === 'arrowup' ? 1 : -1}"]`); if (b) { e.preventDefault(); b.click(); } }
  });
  for (const [k, s] of [['tipo', '#f-tipo'], ['pos', '#f-pos'], ['tanteo', '#f-tan']]) { const e = $(s); e.value = pref[k]; if (e.selectedIndex < 0) e.value = pref[k] = ''; e.addEventListener('change', () => { pref[k] = e.value; U.guarda(PRE, pref); sigue = null; nueva(); }); }
  $('#borrar').addEventListener('click', () => { ses = Object.assign({}, CERO); U.guarda(SES, ses); sesion(); });
  sesion(); Naipes.trae(); nueva();
})();
