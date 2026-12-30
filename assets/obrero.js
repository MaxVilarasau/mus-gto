/* Mus GTO. Resuelve los envites en directo: con lo que se sabe de cada uno (quién ha dado mus, quién ha cortado, cuántas cartas ha pedido
   y qué ha envidado), calcula qué haría cada mano y lo que vale cada opción. Las cuentas las hace el mismo código C++ del modelo, en mus.wasm. */
'use strict';
const NH = 330, MC = 360, MK = 120, LAM = .4, TOPE = .03, ITER = [120, 120, 400, 1500, 500], ORD = 99; let e, V, S = null, listo;
const mem = (T, k, n) => new T(e.memory.buffer, e.dir(k), n), ro = r => Math.min(r, 2);
async function inicia({ W }) {
  const r = await fetch(new URL('mus.wasm?v=5', self.location.href)); if (!r.ok) throw new Error('No se ha podido cargar el motor de envites (' + r.status + ')');
  e = (await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports; e.inicia();
  V = { W: mem(Float32Array, 0, 1600), b: mem(Float32Array, 1, 4 * NH), val: mem(Float32Array, 2, 4 * NH), sig: mem(Float32Array, 3, 700 * MC), ev: mem(Float32Array, 4, 700 * MC), zz: mem(Int16Array, 7, 8), ss: mem(Int16Array, 8, 8), ent: mem(Float32Array, 9, 4 * NH), vd: mem(Float32Array, 10, 16), mazo: mem(Float32Array, 11, 8), Pn: mem(Float32Array, 12, 4 * 5 * NH), mu: mem(Float32Array, 13, 4 * NH), prob: mem(Float32Array, 17, NH), rem: mem(Float32Array, 19, NH * NH), pz: mem(Uint8Array, 21, 8), ps: mem(Uint8Array, 22, 8), cl: mem(Int16Array, 5, 5 * NH), lp: mem(Float32Array, 23, 700 * MK) };
  V.W.set(W);
}
const norma = b => { for (let p = 0; p < 4; p++) { let t = 0; for (let h = 0; h < NH; h++) t += b[p * NH + h] += 1e-9 * V.prob[h]; for (let h = 0; h < NH; h++) b[p * NH + h] /= t; } };
const pon = b => { V.b.set(b); norma(V.b); };                    // lo que se cree de cada uno, al motor
const PARES = [], JUEGO = []; { const P = [1, 4, 5, 6, 7, 10, 10, 10]; for (let a = 7; a >= 0; a--) for (let b = a; b >= 0; b--) for (let c = b; c >= 0; c--) for (let d = c; d >= 0; d--) { PARES.push(a === b || b === c || c === d); JUEGO.push(P[a] + P[b] + P[c] + P[d]); } }

const gira = (b, c) => { const o = new Float64Array(4 * NH); for (let p = 0; p < 4; p++) o.set(b.subarray(p * NH, (p + 1) * NH), (p - c + 4) % 4 * NH); return o; };
const vueltas = () => 40 - Math.max(S.a, S.b_ ?? S.b0) > 15 ? 1 : 2;    // lejos del final los lances casi no dependen unos de otros
const OP = {
  // empieza una mano: marcador (pareja mano, otra pareja) y tablas del modelo
  mesa({ a, b, t }) { S = { a, b0: b, t, r: 0, b: new Float64Array(4 * NH), hechos: [] }; for (let p = 0; p < 4; p++) S.b.set(V.prob, p * NH); e.marcador(a, b); },
  da({ p }) { const m = S.t.mu[ro(S.r)]; for (let h = 0; h < NH; h++) S.b[p * NH + h] *= m[p * NH + h]; },
  corta({ p }) { const m = S.t.mu[ro(S.r)]; for (let h = 0; h < NH; h++) S.b[p * NH + h] *= 1 - m[p * NH + h]; },
  // primera mano de la partida: pasa a ser mano quien ha cortado
  gira({ c }) { S.b = gira(S.b, c); S.t = Object.assign({}, S.t, { corrido: false }); },
  // todos han dado mus y cada uno ha pedido n[p] cartas
  descarta({ n }) {
    pon(S.b); V.mu.fill(1); V.ent.set(S.t.v2[ro(S.r + 1)]); V.mazo.set(S.t.mazo[ro(S.r)]); e.reparte(.18 * S.t.esc);
    const dice = []; for (let p = 0; p < 4; p++) { let t = 0; const o = (p * 5 + n[p]) * NH; if (!n[p]) for (let h = 0; h < NH; h++) for (let k = 1; k < 5; k++) V.Pn[o + h] += V.Pn[(p * 5 + k) * NH + h]; for (let h = 0; h < NH; h++) t += V.Pn[o + h]; const x = { juego: 0, pares: 0, una: 0 }; for (let h = 0; h < NH; h++) { const w = V.Pn[o + h] / t; // n = 0: no se sabe cuántas
      S.b[p * NH + h] = w; if (PARES[h]) x.pares += w; if (JUEGO[h] >= 31) x.juego += w; if (JUEGO[h] === 31) x.una += w; } dice.push(x); }
    S.r++; return dice;
  },
  // cortar o dar mus tras un descarte, con lo que ha pedido cada uno. p: quien decide; h: su mano
  corte({ p, h }) {
    const m = S.t.mu[ro(S.r)], base = S.b, V2 = S.t.v2[ro(S.r + 1)]; let ec = 0, em = 0, q = 1;
    const pasa = c => { let u = 0, t = 0; for (let y = 0; y < NH; y++) { const w = base[c * NH + y] * V.rem[h * NH + y]; t += w; u += w * m[c * NH + y]; } return u / t; };
    for (let c = p; c < 4; c++) { const x = Float64Array.from(base); for (let j = p; j <= c; j++) for (let y = 0; y < NH; y++) x[j * NH + y] *= j < c ? m[j * NH + y] : 1 - m[j * NH + y]; const g = S.t.corrido ? c : 0; pon(g ? gira(x, g) : x); e.cree(-1); e.resuelve(10, 1, vueltas()); const v = V.val[(p - g + 4) % 4 * NH + h]; if (c === p) ec = v; else { const s = pasa(c); em += q * (1 - s) * v; q *= s; } }
    V.ent.set(V2); V.mazo.set(S.t.mazo[ro(S.r)]); const n = e.descarte(p, h); em += q * Math.max(...V.vd.subarray(0, n)); return { cortar: ec, mus: em, pm: q };
  },
  // empiezan los envites: se resuelven los cinco lances con lo que se cree de cada uno
  envites() { S.hechos = []; pon(S.b); e.cree(-1); e.resuelve(30, 1, vueltas()); },
  // cada uno dice si lleva pares (l = 2) o juego (l = 3)
  anuncia({ l, tiene }) { for (let p = 0; p < 4; p++) for (let h = 0; h < NH; h++) if ((l === 2 ? PARES[h] : JUEGO[h] >= 31) !== tiene[p]) S.b[p * NH + h] = 0; pon(S.b); e.cree(-1); e.sinenvite(l); },
  // árbol de un lance. z: envites posibles; s: subidas; pz y ps marcan las que solo usa quien se entrena; manos: las cartas de cada uno
  abre({ l, on, jug, z, s, pz = [], ps = [], manos, lj = .1 }) { cantidades(z, s, pz, ps); const n = e.abre(l, on, z.length, s.length, 1, jug, ITER[l], lj); return arbol(l, n, manos, jug); },
  // «q» ha subido y contesta la otra pareja, primero «pri». camino: lo jugado hasta aquí en el árbol de antes
  sube({ l, on, q, pri, no, si, jug, s, ps = [], manos, camino, lj = .1 }) { anda(l, camino); pon(S.b); e.cree(l); cantidades([], s, [], ps); const n = e.contesta(l, on, q, pri, no, si, si === ORD ? 0 : s.length, si === ORD ? 0 : 1, jug, ITER[l], lj); return arbol(l, n, manos, jug); },
  // acaba un lance. tipo: 0 se enseña con «st», 1 negado a favor de «lado», 2 sin envite. a, b: marcador con las negadas ya apuntadas
  acaba({ l, on, tipo, lado = 0, st = 0, camino = [], a, b }) {
    if (camino.length) anda(l, camino); S.a = a; S.b_ = b; if (tipo < 2) S.hechos.push([l, on, tipo, lado, st]); if (a >= 40 || b >= 40) return; e.marcador(a, b); pon(S.b); e.cree(-1); const sig = l >= 3 ? 4 : l + 1; if (l > 2) return; if (40 - Math.max(a, b) <= 15) e.resto(sig, 20); // cerca del final, lo que ya ha pasado cambia lo que queda
    if (tipo === 2) e.sinenvite(l); for (const h of S.hechos) e.fija(...h);
  },
  // para la página de teoría: un sitio de un lance, con las 330 manos. pasos: qué se ha hecho antes en el árbol, por cantidades
  estudio({ a, b, t, corta, ronda, l, on, z, s, pasos, jug }) {
    OP.mesa({ a, b, t }); const m = t.mu; if (ronda) { for (let p = 0; p < 4; p++) OP.da({ p }); pon(S.b); V.mu.fill(1); V.ent.set(t.v2[1]); V.mazo.set(t.mazo[0]); e.reparte(.18 * t.esc); S.r = 1; for (let p = 0; p < 4; p++) { let k = 0; for (let h = 0; h < NH; h++) { let x = 0; for (let n = 1; n < 5; n++) x += V.Pn[(p * 5 + n) * NH + h]; S.b[p * NH + h] = x; k += x; } for (let h = 0; h < NH; h++) S.b[p * NH + h] /= k; } }
    const mu = m[ro(S.r)], ini = S.b.slice(), f = [0, 1, 2, 3].map(p => { let x = 0; for (let h = 0; h < NH; h++) x += ini[p * NH + h] * mu[p * NH + h]; return x; }), x = new Float64Array(4 * NH); let q = 1, tot = 0;
    for (let c = 0; c < 4; c++) { const w = corta < 0 ? q * (1 - f[c]) : +(c === corta); q *= f[c]; tot += w; if (!w) continue; for (let p = 0; p < 4; p++) { const k = p < c ? 1 / f[p] : p === c ? 1 / (1 - f[p]) : 1; for (let h = 0; h < NH; h++) x[p * NH + h] += w * ini[p * NH + h] * k * (p < c ? mu[p * NH + h] : p === c ? 1 - mu[p * NH + h] : 1); } }
    S.b = x; pon(x); e.cree(-1); e.resuelve(30, 1, vueltas()); const tiene = [0, 1, 2, 3].map(p => !!(on >> p & 1)); if (l === 2 || l === 3) OP.anuncia({ l, tiene }); if (l === 4) OP.anuncia({ l: 3, tiene: [false, false, false, false] });
    cantidades(z, s, [], []); e.abre(l, on, z.length, s.length, 1, jug, ITER[l], .1); let k = 0; for (const c of pasos) k = hijo(k, c);
    const na = e.nodo(k, 1, 0), r0 = e.nodo(k, 3, 0), p = e.nodo(k, 0, 0), fr = [], ev = [], ca = [], u = e.tanto(); for (let i = 0; i < na; i++) { ca.push(e.nodo(k, 4, i)); const A = new Float32Array(NH), B = new Float32Array(NH); for (let h = 0; h < NH; h++) { const c = e.clase(l, h); if (c < 0) continue; A[h] = V.sig[(r0 + i) * MC + c]; B[h] = V.ev[(r0 - 4 + i) * MC + c] / u; } fr.push(A); ev.push(B); }
    const peso = Float32Array.from(V.b.subarray(p * NH, (p + 1) * NH)); let y = 0; for (const c of pasos) { if (e.nodo(y, 0, 0) === p) { const r = e.nodo(y, 3, 0) + indice(y, c); for (let h = 0; h < NH; h++) { const g = e.clase(l, h); if (g >= 0) peso[h] *= V.sig[r * MC + g]; } } y = hijo(y, c); } return { p, cant: ca, fr, ev, peso };
  },
};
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
