/* Mus GTO. Resuelve los envites en directo: con lo que se sabe de cada uno (quién ha dado mus, quién ha cortado, cuántas cartas ha pedido,
   cuántas quedan en el mazo y qué ha envidado), calcula qué haría cada mano y lo que vale cada opción. Las cuentas las hace el mismo código C++ del modelo, en mus.wasm. */
'use strict';
importScripts('motor.js?v=14');
const NH = 330, MC = 360, MK = 120, LAM = .4, TOPE = .03, ITER = [120, 120, 400, 1500, 500], ORD = 99; let e, V, S = null, listo, ORDEN = [0, 1, 2, 3], TIRAR;
const mem = (T, k, n) => new T(e.memory.buffer, e.dir(k), n);
const turno = p => S.t.corrido ? p : ORDEN[p];                    // en qué turno habla cada sitio, y al revés. En la primera mano de la partida, uno detrás de otro
async function inicia({ W, orden, tirar }) {
  const r = await fetch(new URL('mus.wasm?v=14', self.location.href)); if (!r.ok) throw new Error('No se ha podido cargar el motor de envites (' + r.status + ')');
  e = (await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports; e.inicia(); ORDEN = orden; TIRAR = tirar; e.orden(...orden); e.habitos(...tirar.slice(0, 10));
  V = { W: mem(Float32Array, 0, 1600), b: mem(Float32Array, 1, 4 * NH), val: mem(Float32Array, 2, 4 * NH), sig: mem(Float32Array, 3, 700 * MC), ev: mem(Float32Array, 4, 700 * MC), zz: mem(Int16Array, 7, 8), ss: mem(Int16Array, 8, 8), ent: mem(Float32Array, 9, 100 * NH), toca: mem(Float32Array, 24, 100), sale: mem(Float32Array, 25, 100), monton: mem(Float32Array, 20, 32), vd: mem(Float32Array, 10, 16), mazo: mem(Float32Array, 11, 8), Pn: mem(Float32Array, 12, 4 * 5 * NH), mu: mem(Float32Array, 13, 4 * NH), prob: mem(Float32Array, 17, NH), rem: mem(Float32Array, 19, NH * NH), pz: mem(Uint8Array, 21, 8), ps: mem(Uint8Array, 22, 8), cl: mem(Int16Array, 5, 5 * NH), lp: mem(Float32Array, 23, 700 * MK), net: mem(Float32Array, 26, 4 * NH * 4) };
  V.W.set(W);
}
const norma = b => { for (let p = 0; p < 4; p++) { let t = 0; for (let h = 0; h < NH; h++) t += b[p * NH + h] += 1e-9 * V.prob[h]; for (let h = 0; h < NH; h++) b[p * NH + h] /= t; } };
const pon = b => { V.b.set(b); norma(V.b); };                    // lo que se cree de cada uno, al motor
const PARES = [], DUPLES = [], JUEGO = []; { const P = [1, 4, 5, 6, 7, 10, 10, 10]; for (let a = 7; a >= 0; a--) for (let b = a; b >= 0; b--) for (let c = b; c >= 0; c--) for (let d = c; d >= 0; d--) { PARES.push(a === b || b === c || c === d); DUPLES.push(a === b && c === d); JUEGO.push(P[a] + P[b] + P[c] + P[d]); } }

const gira = (b, c) => { const o = new Float64Array(4 * NH); for (let p = 0; p < 4; p++) o.set(b.subarray(p * NH, (p + 1) * NH), (p - c + 4) % 4 * NH); return o; };
const vueltas = () => 40 - Math.max(S.a, S.b_ ?? S.b0) > 15 ? 1 : 2;    // lejos del final los lances casi no dependen unos de otros
const OP = {
  // empieza una mano: tanteo (pareja mano, otra pareja) y tablas del modelo
  mesa({ a, b, t }) { S = { a, b0: b, t, s: Motor.sit(0), b: new Float64Array(4 * NH), hechos: [] }; for (let p = 0; p < 4; p++) S.b.set(V.prob, p * NH); e.marcador(a, b); },
  da({ p }) { const m = Motor.en(S.t, S.s).mu; for (let h = 0; h < NH; h++) S.b[p * NH + h] *= m[p * NH + h]; },
  corta({ p }) { const m = Motor.en(S.t, S.s).mu; for (let h = 0; h < NH; h++) S.b[p * NH + h] *= 1 - m[p * NH + h]; },
  // primera mano de la partida: pasa a ser mano quien ha cortado
  gira({ c }) { S.b = gira(S.b, c); S.t = Object.assign({}, S.t, { corrido: false }); },
  // todos han dado mus y cada uno ha pedido n[p] cartas. Sin n, no se sabe cuántas
  descarta({ n }) {
    prepara(n); e.reparte(TIRAR[10] * S.t.esc);
    const dice = []; for (let p = 0; p < 4; p++) { let t = 0; const o = (p * 5 + (n ? n[p] : 0)) * NH, x = { juego: 0, pares: 0, una: 0 }; if (!n) for (let k = 1; k < 5; k++) for (let h = 0; h < NH; h++) V.Pn[o + h] += V.Pn[o + k * NH + h]; for (let h = 0; h < NH; h++) t += V.Pn[o + h]; for (let h = 0; h < NH; h++) { const w = V.Pn[o + h] / t;
      S.b[p * NH + h] = w; if (PARES[h]) x.pares += w; if (JUEGO[h] >= 31) x.juego += w; if (JUEGO[h] === 31) x.una += w; } dice.push(x); }
    S.s = n ? Motor.sigue(S.s, n[0] + n[1] + n[2] + n[3]) : Motor.sit(S.s.r + 1); return dice;
  },
  // lo que lleva cada uno, por lo que ha dicho hasta ahora y sabiendo las cartas h de «p»
  lleva({ p, h }) { return [0, 1, 2, 3].map(q => { const x = { pares: 0, duples: 0, juego: 0, una: 0 }; if (q === p) return x; let t = 0; for (let y = 0; y < NH; y++) { const w = S.b[q * NH + y] * V.rem[h * NH + y]; t += w; if (PARES[y]) x.pares += w; if (DUPLES[y]) x.duples += w; if (JUEGO[y] >= 31) x.juego += w; if (JUEGO[y] === 31) x.una += w; } for (const k in x) x[k] /= t; return x; }); },
  // cortar o dar mus tras un descarte, con lo que ha pedido cada uno. p: quien decide; h: su mano; tras: lo que vale su mejor descarte si todos dan mus
  corte({ p, h, tras }) {
    const x0 = Motor.en(S.t, S.s), m = x0.mu, base = S.b; let ec = 0, em = 0, q = 1;
    const pasa = c => { let u = 0, t = 0; for (let y = 0; y < NH; y++) { const w = base[c * NH + y] * V.rem[h * NH + y]; t += w; u += w * m[c * NH + y]; } return Math.min(1, u / t * x0.junto); };
    for (let i = turno(p); i < 4; i++) { const c = turno(i), x = Float64Array.from(base); for (let k = turno(p); k <= i; k++) { const j = turno(k); for (let y = 0; y < NH; y++) x[j * NH + y] *= k < i ? m[j * NH + y] : 1 - m[j * NH + y]; } const g = S.t.corrido ? c : 0; pon(g ? gira(x, g) : x); e.cree(-1); e.resuelve(10, 1, vueltas()); const v = V.val[(p - g + 4) % 4 * NH + h]; if (c === p) ec = v; else { const s = pasa(c); em += q * (1 - s) * v; q *= s; } }
    em += q * tras; if (x0.dif) ec += x0.dif[p * NH + h]; // dif: lo que se separa esta cuenta de lo que sale jugando manos enteras
    // con órdagos de por medio hay manos en las que todo depende de cuánto se crean los demás el corte, y la cuenta de una sola vez se va a un extremo. Lo que han pedido los demás puede mover la ventaja de la tabla tanto y medio, o tanto como ella valga
    const libre = ec - em, d0 = x0.ec[p * NH + h] - x0.em[p * NH + h], tope = Math.max(1.5 * S.t.esc, Math.abs(d0)), d = Math.min(d0 + tope, Math.max(d0 - tope, libre)); ec = (ec + em + d) / 2; em = ec - d;
    return { cortar: Math.min(1, Math.max(0, ec)), mus: em, pm: q, libre };
  },
  // Mus, corto o envido: de cada cien veces, cuántas se corta (corta) y lo que vale cada cosa para «p» con la mano h, sabiendo lo que han dicho los de antes. z: cantidades que se miran; la que marca pz solo la usa él.
  // «Corto» es cortar y pasar a la grande; «envido», cortar y envidar a la grande cuando llegue el turno, si nadie lo ha hecho antes. Cuenta la mano entera: detrás vienen la chica, los pares y el juego
  juicio({ p, h, tras, z, pz = [] }) {
    const base = S.b.slice(), x0 = Motor.en(S.t, S.s), o = p * NH + h; let ec = x0.ec[o], em = x0.em[o]; if (S.s.r) { const v = OP.corte({ p, h, tras }); ec = v.cortar; em = v.mus; S.b = base.slice(); } const solo = nadie(p, h, x0);
    OP.corta({ p }); pon(S.b); e.cree(-1); e.resuelve(16, 1, vueltas()); e.valora(); const net = Array.from(V.net.subarray(o * 4, o * 4 + 4)); cantidades(z, [5, ORD], pz, []); const n = e.abre(0, 15, z.length, 2, 1, p, ITER[0], .1), { N } = arbol(0, n, [h, h, h, h], p); let x = 0, llega = 1;
    while (N[x].p !== p) { const j = N[x].p, i = N[x].cant.indexOf(0), r = e.nodo(x, 3, 0) + i; let a = 0, b = 0; for (let y = 0; y < NH; y++) { const w = V.b[j * NH + y] * V.rem[h * NH + y]; b += w; a += w * V.sig[r * MC + e.clase(0, y)]; } llega *= a / b; x = N[x].hijo[i]; }
    const A = N[x], u = e.tanto(), mezcla = A.ev.reduce((s, v, i) => s + v * A.mesa[i], 0); S.b = base; const corta = S.s.r ? Motor.mueve(1 - x0.mu[o], (x0.ec[o] - x0.em[o]) / S.t.paso, (ec - em) / S.t.paso, (p % 2 ? S.a : S.b0) <= 34) : 1 - x0.mu[o]; return { mus: em, cortar: ec, corta, nadie: solo, llega, cant: A.cant, vale: A.ev.map(v => ec + llega * (v - mezcla) * u), net };
  },
  // tantos que deja de media cada lance con cada mano que puede tener «p» después de un descarte de los cuatro. faltan: los que aún no habían dado mus
  despues({ p, faltan = [] }) {
    const base = S.b.slice(), s = S.s; for (const q of faltan) OP.da({ p: q }); OP.descarta({ n: null }); pon(S.b); e.cree(-1); e.resuelve(10, 1, 1); e.valora(); const r = V.net.slice(p * NH * 4, (p + 1) * NH * 4); S.b = base; S.s = s; return r;
  },
  // empiezan los envites: se resuelven los cinco lances con lo que se cree de cada uno
  envites() { S.hechos = []; pon(S.b); e.cree(-1); e.resuelve(30, 1, vueltas()); },
  // cada uno dice si lleva pares (l = 2) o juego (l = 3)
  anuncia({ l, tiene }) { for (let p = 0; p < 4; p++) for (let h = 0; h < NH; h++) if ((l === 2 ? PARES[h] : JUEGO[h] >= 31) !== tiene[p]) S.b[p * NH + h] = 0; pon(S.b); e.cree(-1); e.sinenvite(l); },
  // árbol de un lance. z: envites posibles; s: subidas; pz y ps marcan las que solo usa quien se entrena; manos: las cartas de cada uno
  abre({ l, on, jug, z, s, pz = [], ps = [], manos, lj = .1 }) { cantidades(z, s, pz, ps); const n = e.abre(l, on, z.length, s.length, 1, jug, ITER[l], lj); return arbol(l, n, manos, jug); },
  // «q» ha subido y contesta la otra pareja, primero «pri». camino: lo jugado hasta aquí en el árbol de antes
  sube({ l, on, q, pri, no, si, jug, s, ps = [], manos, camino, lj = .1 }) { anda(l, camino); pon(S.b); e.cree(l); cantidades([], s, [], ps); const n = e.contesta(l, on, q, pri, no, si, si === ORD ? 0 : s.length, si === ORD ? 0 : 1, jug, ITER[l], lj); return arbol(l, n, manos, jug); },
  // acaba un lance. tipo: 0 se enseña con «st», 1 negado a favor de «lado», 2 sin envite. a, b: tanteo con las negadas ya apuntadas
  acaba({ l, on, tipo, lado = 0, st = 0, camino = [], a, b }) {
    if (camino.length) anda(l, camino); S.a = a; S.b_ = b; if (tipo < 2) S.hechos.push([l, on, tipo, lado, st]); if (a >= 40 || b >= 40) return; e.marcador(a, b); pon(S.b); e.cree(-1); const sig = l >= 3 ? 4 : l + 1; if (l > 2) return; if (40 - Math.max(a, b) <= 15) e.resto(sig, 20); // cerca del final, lo que ya ha pasado cambia lo que queda
    if (tipo === 2) e.sinenvite(l); for (const h of S.hechos) e.fija(...h);
  },
  // para la página de teoría: un sitio de un lance, con las 330 manos. pasos: qué se ha hecho antes en el árbol, por cantidades
  estudio({ a, b, t, corta, ronda, l, on, z, s, pasos, jug }) {
    OP.mesa({ a, b, t }); if (ronda) { for (let p = 0; p < 4; p++) OP.da({ p }); prepara(null); e.reparte(TIRAR[10] * t.esc); S.s = Motor.sit(1); for (let p = 0; p < 4; p++) { let k = 0; for (let h = 0; h < NH; h++) { let x = 0; for (let n = 1; n < 5; n++) x += V.Pn[(p * 5 + n) * NH + h]; S.b[p * NH + h] = x; k += x; } for (let h = 0; h < NH; h++) S.b[p * NH + h] /= k; } }
    const mu = Motor.en(t, S.s).mu, ini = S.b.slice(), f = [0, 1, 2, 3].map(p => { let x = 0; for (let h = 0; h < NH; h++) x += ini[p * NH + h] * mu[p * NH + h]; return x; }), x = new Float64Array(4 * NH); let q = 1, tot = 0;
    for (let i = 0; i < 4; i++) { const c = turno(i), w = corta < 0 ? q * (1 - f[c]) : +(c === corta); q *= f[c]; tot += w; if (!w) continue; for (let p = 0; p < 4; p++) { const ya = turno(p) < i, k = ya ? 1 / f[p] : p === c ? 1 / (1 - f[p]) : 1; for (let h = 0; h < NH; h++) x[p * NH + h] += w * ini[p * NH + h] * k * (ya ? mu[p * NH + h] : p === c ? 1 - mu[p * NH + h] : 1); } }
    S.b = x; pon(x); e.cree(-1); e.resuelve(30, 1, vueltas()); const tiene = [0, 1, 2, 3].map(p => !!(on >> p & 1)); if (l === 2 || l === 3) OP.anuncia({ l, tiene }); if (l === 4) OP.anuncia({ l: 3, tiene: [false, false, false, false] });
    cantidades(z, s, [], []); e.abre(l, on, z.length, s.length, 1, jug, ITER[l], .1); let k = 0; for (const c of pasos) k = hijo(k, c);
    const na = e.nodo(k, 1, 0), r0 = e.nodo(k, 3, 0), p = e.nodo(k, 0, 0), fr = [], ev = [], ca = [], u = e.tanto(); for (let i = 0; i < na; i++) { ca.push(e.nodo(k, 4, i)); const A = new Float32Array(NH), B = new Float32Array(NH); for (let h = 0; h < NH; h++) { const c = e.clase(l, h); if (c < 0) continue; A[h] = V.sig[(r0 + i) * MC + c]; B[h] = V.ev[(r0 - 4 + i) * MC + c] / u; } fr.push(A); ev.push(B); }
    const peso = Float32Array.from(V.b.subarray(p * NH, (p + 1) * NH)); let y = 0; for (const c of pasos) { if (e.nodo(y, 0, 0) === p) { const r = e.nodo(y, 3, 0) + indice(y, c); for (let h = 0; h < NH; h++) { const g = e.clase(l, h); if (g >= 0) peso[h] *= V.sig[r * MC + g]; } } y = hijo(y, c); } return { p, cant: ca, fr, ev, peso };
  },
};
// si «p» da mus con la mano h, prob. de que lo den también todos los que hablan detrás
function nadie(p, h, x) { let q = 1; for (let i = turno(p) + 1; i < 4; i++) { const c = turno(i); let u = 0, t = 0; for (let y = 0; y < NH; y++) { const w = S.b[c * NH + y] * V.rem[h * NH + y]; t += w; u += w * x.mu[c * NH + y]; } q *= Math.min(1, u / t * x.junto); } return q; }
// deja puesto en el motor lo que hay en el mazo, lo tirado y lo que vale cada mano tras el descarte. n: lo que ha pedido cada uno, o nada si no se sabe
function prepara(n) {
  const s = S.s, x = Motor.en(S.t, s); pon(S.b); V.mu.fill(1); V.mazo.set(x.mazo); x.monton.forEach((m, p) => V.monton.set(m, p * 8)); V.toca.fill(0); V.sale.fill(0); let antes = 0;
  for (let p = 0; p < 4; p++) { const R = Motor.tras(S.t, s, p); for (let k = 1; k < 5; k++) R[k].forEach((r, d) => { if (!r) return; const i = (p * 5 + k) * 5 + d; V.toca[i] = r.q; V.ent.set(r.u, i * NH); if (!n) V.sale[i] = r.q; }); if (n) { V.sale[(p * 5 + n[p]) * 5 + Math.min(n[p], Math.max(0, s.n - antes))] = 1; antes += n[p]; } }
}
function cantidades(z, s, pz, ps) { V.zz.set(z); V.ss.set(s); V.pz.fill(0); V.ps.fill(0); V.pz.set(pz); V.ps.set(ps); }
const indice = (x, c) => { for (let i = 0; i < e.nodo(x, 1, 0); i++) if (e.nodo(x, 4, i) === c) return i; throw new Error('Jugada desconocida'); }, hijo = (x, c) => e.nodo(x, 5, indice(x, c));
// lo que ha hecho cada uno en el lance cambia lo que se cree de él. camino: [nodo, opción]
function anda(l, camino) { for (const [x, i] of camino) { const p = e.nodo(x, 0, 0), r = e.nodo(x, 3, 0) + i; for (let h = 0; h < NH; h++) { const c = e.clase(l, h); if (c >= 0) S.b[p * NH + h] *= V.sig[r * MC + c]; } } }
function arbol(l, n, manos, jug) { // cada nodo, con lo que haría quien habla con las cartas que lleva y, si es quien se entrena, lo que vale cada opción en tantos y cuánto se hace en una mesa normal
  if (n < 0) throw new Error('Demasiadas opciones'); const N = [], F = {}, u = e.tanto(); for (let x = 0; x < n; x++) { const p = e.nodo(x, 0, 0), na = e.nodo(x, 1, 0), r0 = e.nodo(x, 3, 0), c = e.clase(l, manos[p]), o = { p, tipo: e.nodo(x, 2, 0), si: e.nodo(x, 6, 0), no: e.nodo(x, 7, 0), de: e.nodo(x, 8, 0), cant: [], hijo: [], fr: [], ev: [] };
    for (let i = 0; i < na; i++) { const h = e.nodo(x, 5, i); o.cant.push(e.nodo(x, 4, i)); o.hijo.push(h); o.fr.push(V.sig[(r0 + i) * MC + c]); if (p === jug) o.ev.push(V.ev[(r0 - 4 + i) * MC + c] / u); if (h < 0) F[h] = { tipo: e.final_(h, 0), lado: e.final_(h, 1), st: e.final_(h, 2) }; }
    if (p === jug) { const k = V.cl[l * NH + manos[p]], m = Math.max(...o.ev), y = o.ev.map((v, i) => Math.exp(V.lp[(r0 - 4 + i) * MK + k] + (v - m) * u / (LAM * Math.min(u, TOPE)))), t = y.reduce((a, b) => a + b, 0); o.mesa = y.map(v => v / t); } N.push(o); } return { N, F };
}
let cola = Promise.resolve();
self.onmessage = ({ data: { n, op, x } }) => { cola = cola.then(async () => { try { if (op === 'inicia') { listo = inicia(x); await listo; return; } await listo; const r = OP[op](x || {}); self.postMessage({ n, r }); } catch (er) { self.postMessage({ n, error: er.message || String(er) }); } }); };
