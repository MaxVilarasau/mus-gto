/* Mus GTO. Motor: lee las tablas del modelo y valora cortar, dar mus y cada descarte, contando los mus que van y las cartas que quedan
   en el mazo. Los envites se resuelven aparte, en obrero.js, que también usa estas cuentas.
   Rangos: 0 as (1 y 2), 1 cuatro, 2 cinco, 3 seis, 4 siete, 5 sota, 6 caballo, 7 rey (12 y 3) */
(function (g) {
  'use strict';
  const CNT = [8, 4, 4, 4, 4, 4, 4, 8], PTS = [1, 4, 5, 6, 7, 10, 10, 10], LETRA = ['A', '4', '5', '6', '7', 'S', 'C', 'R'], NH = 330, TOPE = .03;
  const MANOS = [], ID = new Map();
  for (let a = 7; a >= 0; a--) for (let b = a; b >= 0; b--) for (let c = b; c >= 0; c--) for (let d = c; d >= 0; d--) { ID.set(a * 512 + b * 64 + c * 8 + d, MANOS.length); MANOS.push([a, b, c, d]); }
  const comb = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
  const id = r => { const s = [...r].sort((x, y) => y - x); return ID.get(s[0] * 512 + s[1] * 64 + s[2] * 8 + s[3]); };
  const rango = n => n === 1 || n === 2 ? 0 : n === 3 || n === 12 ? 7 : n === 10 ? 5 : n === 11 ? 6 : n - 3;
  const PROB = MANOS.map(h => { let w = 1; for (let r = 0; r < 8; r++) w *= comb(CNT[r], h.filter(x => x === r).length); return w / 91390; });

  function rasgos(h) { // pares y juego de una mano (ordenada o no)
    const c = new Array(8).fill(0); h.forEach(r => c[r]++); const pts = h.reduce((s, r) => s + PTS[r], 0), dos = [], tres = [], cua = [];
    for (let r = 7; r >= 0; r--) { if (c[r] === 4) cua.push(r); if (c[r] === 3) tres.push(r); if (c[r] === 2) dos.push(r); }
    const pares = cua.length || dos.length === 2 ? 'duples' : tres.length ? 'medias' : dos.length ? 'par' : null;
    return { pts, juego: pts >= 31, pares, de: cua[0] ?? tres[0] ?? dos[0] ?? null, de2: cua.length ? cua[0] : dos[1] ?? null, reyes: c[7], ases: c[0] };
  }
  // --- lo que puede salir: juegos de 1 a 4 cartas (sin palo) y cómo se parten entre el mazo y lo que se vuelve a barajar
  const PQ = [], PI = [494, 0, 8, 44, 164], NP = [1, 8, 36, 120, 330], IX = new Map(), TR = [[], [], [], [], []], clave5 = q => q.reduce((a, x) => a * 5 + x, 0);
  (function () { const q = new Array(8).fill(0), saca = (n, r) => { if (!n) { IX.set(clave5(q), PQ.length); PQ.push(q.slice()); return; } for (let k = r; k < 8; k++) { q[k]++; saca(n - 1, k); q[k]--; } }; for (let n = 1; n <= 4; n++) saca(n, 0); PQ.push(q.slice());
    for (let n = 2; n <= 4; n++) for (let d = 1; d < n; d++) { const L = TR[n][d] = []; for (let a = PI[d]; a < PI[d] + NP[d]; a++) for (let b = PI[n - d]; b < PI[n - d] + NP[n - d]; b++) L.push(IX.get(clave5(PQ[a].map((x, k) => x + PQ[b][k]))) - PI[n], a, b); } })();
  const cuenta = h => { const c = new Array(8).fill(0); h.forEach(r => c[r]++); return c; };
  // prob. de cada pedida si de cada valor hay c[k] cartas (de media) y cada una sale con el peso f[k]
  function pesos(c, f, hasta) {
    const w = c.map((x, k) => { const o = [1]; for (let n = 1; n < 5; n++) o.push(o[n - 1] * Math.max(0, x - n + 1) * f[k] / n); return o; }), pr = new Float64Array(495); pr[494] = 1;
    for (let n = 1; n <= hasta; n++) { let z = 0; for (let i = PI[n]; i < PI[n] + NP[n]; i++) { let y = 1; for (let k = 0; k < 8; k++) if (PQ[i][k]) y *= w[k][PQ[i][k]]; pr[i] = y; z += y; } if (z > 0) for (let i = PI[n]; i < PI[n] + NP[n]; i++) pr[i] /= z; } return pr;
  }
  // lo que sale del mazo con mi mano a la vista. vistas: las que ya he tirado yo, que ahí no están
  const delMazo = (mazo, c, vistas) => pesos(CNT.map((x, k) => Math.max(0, x - c[k] - (vistas ? vistas[k] : 0))), CNT.map((x, k) => mazo[k] / x), 4);
  // lo que sale de lo tirado, una vez barajado: lo de los demás y, seguro, lo que tiro yo
  const delMonton = (monton, c, K) => pesos(CNT.map((x, k) => monton[k] * (x - c[k]) / x + c[k] - K[k]), CNT.map(() => 1), 4 - K.reduce((a, b) => a + b, 0));
  function mezcla(n, d, pm, pl) { // n cartas, d del mazo y el resto de lo barajado
    if (d === n || d === 0) return (d ? pm : pl).subarray(PI[n], PI[n] + NP[n]); const o = new Float64Array(NP[n]), T = TR[n][d]; for (let i = 0; i < T.length; i += 3) o[T[i]] += pm[T[i + 1]] * pl[T[i + 2]]; return o; }
  // descartes posibles de una mano: máscara sobre las cuatro cartas (en el orden dado) y, por cada pedida, la mano que queda
  const cacheD = new Map(), cacheS = new Map();
  function saleDe(keep) { const k = keep.slice().sort().join(); if (!cacheS.has(k)) { const n = 4 - keep.length, o = new Int16Array(NP[n]); for (let i = 0; i < NP[n]; i++) { const h = keep.slice(); PQ[PI[n] + i].forEach((x, r) => { for (let j = 0; j < x; j++) h.push(r); }); o[i] = id(h); } cacheS.set(k, o); } return cacheS.get(k); }
  function descartes(h) {
    const key = h.join(); if (cacheD.has(key)) return cacheD.get(key); const out = [], vistos = new Set();
    for (let m = 1; m < 16; m++) { const keep = h.filter((_, k) => !(m >> k & 1)), kk = [...keep].sort().join(), rep = vistos.has(kk); vistos.add(kk); out.push({ mask: m, n: 4 - keep.length, guarda: keep, clave: kk, rep, K: cuenta(keep), sale: saleDe(keep) }); }
    cacheD.set(key, out); return out;
  }
  // costumbre al descartar, sin mirar sitio ni tanteo (igual que en el solver). Los números vienen con las tablas: tirar un rey; guardar un as con dos reyes, uno suelto y cada uno de más;
  // tirar un caballo y guardar una sota, sin rey y con rey; guardar una pareja baja y una carta baja; y cuántos tantos hacen falta para salirse de ella
  const TIRAR = [.04, .8, .25, .25, .6, .6, .7, .7, .4, .12, .18]; const habito = () => M.idx && M.idx.tirar || TIRAR;
  function costumbreTirar(guarda, h) {
    const [DR, DA2, DA, DAA, DC0, DC1, DS0, DS1, DP, DB] = habito(), K = new Array(8).fill(0), c = new Array(8).fill(0); guarda.forEach(r => K[r]++); h.forEach(r => c[r]++); let w = 1; const rey = K[7] > 0;
    for (let i = K[7]; i < Math.min(3, c[7]); i++) w *= DR; for (let i = 0; i < K[0]; i++) w *= i ? DAA : K[7] >= 2 ? DA2 : DA;
    for (let i = 0; i < c[6]; i++) w *= i < K[6] ? 1 : rey ? DC1 : DC0; for (let i = 0; i < c[5]; i++) w *= i < K[5] ? rey ? DS1 : DS0 : 1;
    for (let r = 1; r < 5; r++) if (K[r]) { w *= K[r] >= 2 ? DP : DB; if (K[r] === 3) w *= 2; } return w;
  }

  // clases de mano al cortar, igual que en el solver: 0 treinta y una, 1 duples, 2 medias de reyes o con juego, 3 otras medias, 4 juego con dos reyes, 5 con otras dos figuras y 6 con un par bajo.
  // Con esas se corta de costumbre. Las demás: 7 treinta y dos y 8 otro juego, sin pares; 9 treinta al punto; 10 dos reyes, 11 otro par y 12 nada
  const clase = h => { const r = rasgos(h), c = cuenta(h); if (r.pts === 31) return 0; if (r.pares === 'duples') return 1; if (r.pares === 'medias') return r.juego || c[7] === 3 ? 2 : 3; if (r.juego && r.pares) return r.reyes >= 2 ? 4 : r.de >= 5 ? 5 : 6; if (r.juego) return r.pts === 32 ? 7 : 8; return r.pts === 30 ? 9 : r.reyes >= 2 ? 10 : r.pares ? 11 : 12; }, CLASE = MANOS.map(clase);
  // l: costumbre, en logit; d: tantos que gana cortar. Para dar mus con una mano de cortar (el mus negro) la ventaja cuenta la mitad y, si a los otros les faltan más de cinco tantos, como mucho un tanto
  const negro = (d, lejos) => Math.max(d / 2, lejos ? -1 : -99), empuja = (l, d, lejos) => l + (l > 0 && d < 0 ? negro(d, lejos) : d), logit = x => Math.log(x / (1 - x)), prob = x => 1 / (1 + Math.exp(-x));
  // de cuánto se corta con la ventaja d0 de la tabla, a cuánto se corta con otra ventaja d
  const mueve = (c, d0, d, lejos) => { const x = logit(Math.min(.9997, Math.max(.0003, c))); let l = x - d0; if (d0 < 0 && x - negro(d0, lejos) > 0) l = x - negro(d0, lejos); return prob(empuja(l, d, lejos)); };

  const M = { MANOS, PROB, CNT, PTS, LETRA, CLASE, id, rango, rasgos, descartes, comb, cuenta, mueve, idx: null };
  const raiz = (typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : location.href).replace(/[^/]*$/, ''), base = raiz + 'datos/';
  const falla = r => { if (!r.ok) throw new Error('No se han podido cargar los datos (' + r.status + ')'); return r; };
  let listo; M.cargar = () => listo || (listo = fetch(base + 'modelo.json?v=14').then(r => falla(r).json()).then(j => { M.idx = j; return j; }).catch(e => { listo = null; throw e; }));

  // en qué turno habla cada sitio (y qué sitio habla en cada turno: es lo mismo). Se habla por parejas: la mano, el tercero, el segundo y el postre
  M.turno = p => (M.idx && M.idx.orden || [0, 1, 2, 3])[p]; M.antes = p => [0, 1, 2, 3].filter(q => M.turno(q) < M.turno(p)).sort((a, b) => M.turno(a) - M.turno(b));

  // probabilidad de que la pareja mano gane el juego con el tanteo x (mano) - y (postre), al repartir
  M.W = (x, y) => x >= 40 ? 1 : y >= 40 ? 0 : M.idx.W[x][y];
  M.gana = (nos, ellos, somosMano) => somosMano ? M.W(nos, ellos) : 1 - M.W(ellos, nos);
  // lo que vale un tanto con ese tanteo, en probabilidad de ganar el juego. Tras la mano, es mano la otra pareja
  const uno = (a, b) => { const v0 = (x, y) => x >= 40 - a ? 1 : y >= 40 - b ? 0 : 1 - M.idx.W[b + y][a + x], v1 = (x, y) => x >= 40 - b ? 1 : y >= 40 - a ? 0 : M.idx.W[b + x][a + y]; return .25 * (v0(1, 0) - v0(0, 1) + v1(1, 0) - v1(0, 1)); };
  M.tanto = (n, e) => Math.max(.003, (uno(n, e) + uno(e, n)) / 2);

  // --- tablas por tanteo. Siete estados del mus: 0 con las primeras cartas; 1, 2 y 3 tras un mus, según queden muchas cartas en el mazo o pocas;
  // 4 y 5 tras dos mus, igual; 6 cuando se ha acabado el mazo y se ha vuelto a barajar
  const NE = 7, cache = new Map(), dd = x => String(x).padStart(2, '0'), TA = 4 * NH;
  const bin = n => { if (!cache.has(n)) cache.set(n, fetch(base + n + '?v=14').then(r => falla(r).arrayBuffer()).then(b => ({ v: new Int16Array(b, 0, 20 * TA), x: new Uint16Array(b, 40 * TA, 416), c: new Uint8Array(b, 40 * TA + 832, 7 * TA), d: new Int8Array(b, 47 * TA + 832, 6 * TA) })).catch(e => { cache.delete(n); throw e; })); return cache.get(n); };
  function tramo(x) { const G = M.idx.G; let i = 0; while (i + 1 < G.length && G[i + 1] <= x) i++; const i2 = Math.min(i + 1, G.length - 1); return [i, i2, i2 > i ? (x - G[i]) / (G[i2] - G[i]) : 0]; }
  // a: tantos de la pareja mano; b: los de la otra. Todo en probabilidad de ganar el juego, por posición y mano. paso: lo que hay que ganar para salirse de la costumbre al cortar
  M.tablas = async function (a, b, corrido) {
    await M.cargar(); const G = M.idx.G, L = [];
    if (corrido) L.push([bin('m-primera.bin'), 1]);
    else { const [i, i2, u] = tramo(a), [j, j2, v] = tramo(b); for (const [x, wx] of u > 0 ? [[i, 1 - u], [i2, u]] : [[i, 1]]) for (const [y, wy] of v > 0 ? [[j, 1 - v], [j2, v]] : [[j, 1]]) L.push([bin(`m-${dd(G[x])}-${dd(G[y])}.bin`), wx * wy]); }
    const s = new Float32Array(20 * TA), lo = new Float32Array(NE * TA), de = new Float32Array(6 * TA), x = new Float32Array(416);
    for (const [p, w] of L) { const f = await p; for (let i = 0; i < s.length; i++) s[i] += w * f.v[i]; for (let i = 0; i < lo.length; i++) lo[i] += w * f.c[i]; for (let i = 0; i < de.length; i++) de[i] += w * f.d[i]; for (let i = 0; i < 416; i++) x[i] += w * f.x[i] / 1000; }
    const W0 = corrido ? M.idx.Wp : M.W(a, b), esc = Math.min(TOPE, uno(a, b)), trozo = (i, n) => Array.from(x.subarray(i, i + n)), t = { a, b, corrido: !!corrido, esc, paso: Math.max(.01, esc), ec: [], em: [], v2: [null], mu: [], dif: [null], mazo: [], monton: [], pide: [], quedan: trozo(392, 7), junto: [] };
    const saca = k => { const o = new Float32Array(TA); for (let p = 0; p < 4; p++) for (let h = 0; h < NH; h++) o[p * NH + h] = Math.min(1, Math.max(0, (p % 2 ? 1 - W0 : W0) + s[k * TA + p * NH + h] / 400 * esc)); return o; };
    for (let e = 0; e < NE; e++) { t.ec.push(saca(e)); t.em.push(saca(NE + e)); if (e) { t.v2.push(saca(2 * NE + e - 1)); t.dif.push(de.slice((e - 1) * TA, e * TA).map(y => y / 60 * esc)); } t.mu.push(Float32Array.from({ length: TA }, (_, i) => 1 / (1 + Math.exp(lo[e * TA + i] / 255 * 16 - 8)))); // mu: prob. de dar mus
      t.mazo.push(trozo(e * 8, 8)); t.monton.push([0, 1, 2, 3].map(p => trozo(56 + (e * 4 + p) * 8, 8))); t.pide.push([0, 1, 2, 3].map(p => [0, ...trozo(280 + (e * 4 + p) * 4, 4)])); }
    t.junto = trozo(400, 7); return t;
  };
  // --- situación del mus: cuántos van (r), cuántas cartas quedan en el mazo antes de tirar (n) y si ya se ha vuelto a barajar (nueva)
  M.sit = s => typeof s === 'object' ? s : { r: s, n: [24, 13, 3][Math.min(s, 2)], nueva: false };
  function reparto(t, s) { // qué estados de la tabla se mezclan
    if (!s.r) return [[0, 1]]; if (s.nueva) return [[6, 1]]; const E = s.r === 1 ? [1, 2, 3] : [4, 5]; let i = 0; while (i < E.length && s.n < t.quedan[E[i]]) i++;
    if (!i) return [[E[0], 1]]; if (i === E.length) return [[E[i - 1], 1]]; const a = t.quedan[E[i - 1]], u = (a - s.n) / (a - t.quedan[E[i]]); return u > 0 ? [[E[i - 1], 1 - u], [E[i], u]] : [[E[i - 1], 1]];
  }
  const junta = (L, f) => { if (L.length < 2) return f(L[0][0]); const [[a, u], [b, v]] = L, x = f(a), y = f(b), o = Float32Array.from(x); for (let i = 0; i < o.length; i++) o[i] = u * x[i] + v * y[i]; return o; }, guardado = new WeakMap();
  M.en = function (t, s) { // las tablas en esa situación
    s = M.sit(s); let g = guardado.get(t); if (!g) guardado.set(t, g = new Map()); const k = Math.min(s.r, 2) + '|' + s.n + '|' + !!s.nueva; if (g.has(k)) return g.get(k);
    const L = reparto(t, s), x = { s, ec: junta(L, e => t.ec[e]), em: junta(L, e => t.em[e]), mu: junta(L, e => t.mu[e]), dif: s.r ? junta(L, e => t.dif[e]) : null, mazo: Array.from(junta(L, e => t.mazo[e])), monton: [0, 1, 2, 3].map(p => Array.from(junta(L, e => t.monton[e][p]))), pide: [0, 1, 2, 3].map(p => Array.from(junta(L, e => t.pide[e][p]))), junto: junta(L, e => [t.junto[e]])[0], tras: [] };
    g.set(k, x); return x;
  };
  M.sigue = (s, pedidas) => { const q = s.n - pedidas; return q < 0 ? { r: s.r + 1, n: 24, nueva: true } : { r: s.r + 1, n: q, nueva: s.nueva }; }; // lo que queda tras un descarte. Si no llega el mazo se baraja lo tirado, y al acabar vuelven a quedar 24
  // si los cuatro dan mus y «p» pide n cartas: cuántas le salen del mazo (d) y lo que vale cada mano que le puede quedar. Se sirve de una vez a cada uno, empezando por la mano
  M.tras = function (t, s, p) {
    const x = M.en(t, s); if (x.tras[p]) return x.tras[p]; s = x.s; const o = [0, 1, 2, 3].filter(j => j !== p), R = [], Q = [];
    // que queden muchas cartas quiere decir que los demás han pedido pocas y van bien. Lo que pide uno mismo no dice nada de ellos: para mirar la tabla se cuenta lo que suele pedir quien está en su sitio
    const queda = z => { if (!Q[z]) { const m = new Map(); for (let k = 1; k < 5; k++) if (x.pide[p][k]) for (const [e, u] of reparto(t, M.sigue(s, z + k))) m.set(e, (m.get(e) || 0) + u * x.pide[p][k]); Q[z] = [...m]; } return Q[z]; }; for (let n = 1; n <= 4; n++) { const W = Array.from({ length: n + 1 }, () => new Map());
      for (let a = 1; a < 5; a++) for (let b = 1; b < 5; b++) for (let c = 1; c < 5; c++) { const v = [a, b, c], w = x.pide[o[0]][a] * x.pide[o[1]][b] * x.pide[o[2]][c]; if (w < 1e-9) continue; let antes = 0; o.forEach((j, i) => { if (j < p) antes += v[i]; }); const d = Math.min(n, Math.max(0, s.n - antes)); for (const [e, u] of queda(a + b + c)) W[d].set(e, (W[d].get(e) || 0) + w * u); }
      R[n] = W.map(m => { let q = 0; m.forEach(w => { q += w; }); if (q < 1e-7) return null; const u = new Float32Array(NH); m.forEach((w, e) => { const v2 = t.v2[e]; for (let h = 0; h < NH; h++) u[h] += w * v2[p * NH + h]; }); return { q, u }; }); }
    return x.tras[p] = R;
  };
  // lo que vale cada descarte desde la posición p
  M.descartar = function (t, s, p, h, vistas) {
    const x = M.en(t, s), R = M.tras(t, s, p), c = cuenta(h), pm = delMazo(x.mazo, c, vistas), ds = descartes(h).map(o => ({ mask: o.mask, n: o.n, guarda: o.guarda, clave: o.clave, rep: o.rep, cos: costumbreTirar(o.guarda, h), K: o.K, sale: o.sale }));
    const uni = ds.filter(d => !d.rep); for (const o of uni) { let v = 0, z = 0, pl = null; R[o.n].forEach((r, d) => { if (!r) return; if (d < o.n && !pl) pl = delMonton(x.monton[p], c, o.K); const pr = mezcla(o.n, d, pm, pl); let y = 0; for (let i = 0; i < pr.length; i++) y += pr[i] * r.u[o.sale[i]]; v += y; z += r.q; }); o.ev = v / z; }
    for (const d of ds) if (d.rep) d.ev = uni.find(y => y.clave === d.clave).ev;
    const mejor = uni.reduce((a, b) => b.ev > a.ev + 1e-9 ? b : a); let z = 0; for (const d of uni) z += d.w = d.cos * Math.exp((d.ev - mejor.ev) / (habito()[10] * t.esc)); for (const d of uni) d.w /= z; // w: con qué frecuencia lo hace la mesa
    return { ds, uni, mejor };
  };
  // con qué manos se acaba si se guarda eso: la probabilidad de cada una de las 330
  M.queda = function (t, s, p, h, guarda, vistas) {
    const x = M.en(t, s), c = cuenta(h), n = 4 - guarda.length, K = cuenta(guarda), sale = saleDe([...guarda]), pm = delMazo(x.mazo, c, vistas), o = new Float32Array(NH); let z = 0, pl = null;
    M.tras(t, s, p)[n].forEach((r, d) => { if (!r) return; if (d < n && !pl) pl = delMonton(x.monton[p], c, K); const pr = mezcla(n, d, pm, pl); for (let i = 0; i < pr.length; i++) o[sale[i]] += r.q * pr[i]; z += r.q; }); return o.map(v => v / z);
  };
  // qué puede venir si se guarda eso: de cada valor, prob. de que la primera carta sea esa si sale del mazo o de lo tirado, y qué parte saldría de lo tirado
  M.vienen = function (t, s, p, h, guarda, vistas) {
    const x = M.en(t, s), c = cuenta(h), n = 4 - guarda.length; let z = 0, y = 0; M.tras(t, s, p)[n].forEach((r, d) => { if (r) { z += r.q; y += r.q * (n - d) / n; } });
    return { mazo: Array.from(delMazo(x.mazo, c, vistas).subarray(0, 8)), monton: Array.from(delMonton(x.monton[p], c, cuenta(guarda)).subarray(0, 8)), barajadas: y / z };
  };
  // valoración completa: cortar o dar mus, y qué tirar. h en el orden en que se ven las cartas
  M.valorar = function (t, s, p, h, nos, ellos, vistas) {
    const x = M.en(t, s), k = id(h), o = p * NH + k, d = M.descartar(t, s, p, h, vistas), cortar = x.ec[o], mus = x.em[o], tanto = M.tanto(nos, ellos);
    return Object.assign(d, { k, cortar, mus, dif: cortar - mus, tantos: (cortar - mus) / tanto, tanto, corta: 1 - x.mu[o] });
  };
  // para las 330 manos: ventaja de cortar, en tantos, y cuánto corta la mesa
  M.margenes = (t, s, p, nos, ellos) => { const x = M.en(t, s), u = M.tanto(nos, ellos); return MANOS.map((_, k) => (x.ec[p * NH + k] - x.em[p * NH + k]) / u); };
  M.corta = (t, s, p) => { const x = M.en(t, s); return MANOS.map((_, k) => 1 - x.mu[p * NH + k]); };

  // --- envites: los resuelve un obrero, para no parar la página
  let ob = null, num = 0; const espera = new Map();
  M.mesa = async function (op, x) {
    await M.cargar(); if (!ob) { ob = new Worker(raiz + 'obrero.js?v=14'); const cae = m => { espera.forEach(e => e.no(new Error(m))); espera.clear(); ob = null; }; ob.onmessage = ({ data: d }) => { const e = espera.get(d.n); espera.delete(d.n); if (e) d.error ? e.no(new Error(d.error)) : e.si(d.r); }; ob.onerror = () => cae('No se ha podido cargar el motor de envites'); ob.postMessage({ n: 0, op: 'inicia', x: { W: M.idx.W.flat(), orden: M.idx.orden || [0, 1, 2, 3], tirar: habito() } }); }
    const n = ++num; return new Promise((si, no) => { espera.set(n, { si, no }); ob.postMessage({ n, op, x }); });
  };

  // cortar o dar mus no se puntúa por tantos, sino por las veces que se hace eso con esas cartas, en ese sitio y con ese tanteo: por encima de dos de cada cinco no hay falta; por debajo de una de cada cinco, sí
  M.falta = f => { const x = Math.log((1 - f) / Math.max(.001, f)); return x <= .41 ? 0 : x < 1.386 ? .2 + (x - .41) * .3 : .5 + (x - 1.386) * 1.25; };
  // nota de 0 a 100 según los tantos que se dejan en la mesa. Por debajo de medio tanto, es cuestión de estilo
  M.POCO = .5; M.nota = L => Math.round(100 * Math.exp(-Math.max(0, L - .2) / 1.4));
  M.nivel = n => n >= 97 ? 'optimo' : n >= 80 ? 'bien' : n >= 40 ? 'flojo' : 'error';
  g.Motor = M;
})(typeof window !== 'undefined' ? window : globalThis);
