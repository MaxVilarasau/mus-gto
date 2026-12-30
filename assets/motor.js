/* Mus GTO. Motor: lee las tablas del modelo y valora cortar, dar mus y cada descarte. Los envites se resuelven aparte, en obrero.js.
   Rangos: 0 as (1 y 2), 1 cuatro, 2 cinco, 3 seis, 4 siete, 5 sota, 6 caballo, 7 rey (12 y 3) */
(function (g) {
  'use strict';
  const CNT = [8, 4, 4, 4, 4, 4, 4, 8], PTS = [1, 4, 5, 6, 7, 10, 10, 10], LETRA = ['1', '4', '5', '6', '7', 'S', 'C', 'R'], NH = 330, TOPE = .03;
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
  // descartes posibles de una mano: máscara sobre las cuatro cartas (en el orden dado) y, por cada cosa que puede salir, la mano que queda y lo que ha salido
  const cacheD = new Map();
  function descartes(h) {
    const key = h.join(); if (cacheD.has(key)) return cacheD.get(key);
    const left = CNT.slice(); h.forEach(r => left[r]--); const out = [], vistos = new Set();
    for (let m = 1; m < 16; m++) {
      const keep = h.filter((_, k) => !(m >> k & 1)), kk = [...keep].sort().join(); const rep = vistos.has(kk); vistos.add(kk);
      const n = 4 - keep.length, d = [], cur = [];
      if (!rep) (function rec(r, rem, w) { if (r === 8) { if (!rem) d.push([id(keep.concat(cur)), w, cur.slice()]); return; }
        for (let t = 0; t <= rem && t <= left[r]; t++) { for (let i = 0; i < t; i++) cur.push(r); rec(r + 1, rem - t, w * comb(left[r], t)); for (let i = 0; i < t; i++) cur.pop(); } })(0, n, 1);
      out.push({ mask: m, n, guarda: keep, clave: kk, rep, dist: d });
    }
    out.forEach(o => { if (o.rep) o.dist = out.find(x => x.clave === o.clave && !x.rep).dist; });
    cacheD.set(key, out); return out;
  }
  // costumbre al descartar: lo que recomiendan los manuales, sin mirar sitio ni marcador (igual que en el solver)
  function costumbreTirar(guarda, h) {
    const K = new Array(8).fill(0), c = new Array(8).fill(0); guarda.forEach(r => K[r]++); h.forEach(r => c[r]++); let w = 1;
    for (let i = K[7]; i < Math.min(3, c[7]); i++) w *= .04; for (let i = 0; i < K[0]; i++) w *= K[7] >= 2 && i === 0 ? .8 : .25;
    for (let i = 0; i < c[6]; i++) w *= i < K[6] ? 1 : .6; for (let i = 0; i < c[5]; i++) w *= i < K[5] ? .7 : 1;
    for (let r = 1; r < 5; r++) if (K[r]) { w *= K[r] >= 2 ? .4 : .12; if (K[r] === 3) w *= 2; } return w;
  }

  const M = { MANOS, PROB, CNT, PTS, LETRA, id, rango, rasgos, descartes, comb, idx: null };
  const raiz = (document.currentScript ? document.currentScript.src : location.href).replace(/[^/]*$/, ''), base = raiz + 'datos/';
  const falla = r => { if (!r.ok) throw new Error('No se han podido cargar los datos (' + r.status + ')'); return r; };
  let listo; M.cargar = () => listo || (listo = fetch(base + 'modelo.json').then(r => falla(r).json()).then(j => { M.idx = j; return j; }).catch(e => { listo = null; throw e; }));

  // probabilidad de que la pareja mano gane el juego con el marcador x (mano) - y (postre), al repartir
  M.W = (x, y) => x >= 40 ? 1 : y >= 40 ? 0 : M.idx.W[x][y];
  M.gana = (nos, ellos, somosMano) => somosMano ? M.W(nos, ellos) : 1 - M.W(ellos, nos);
  // lo que vale un tanto con ese marcador, en probabilidad de ganar el juego. Tras la mano, es mano la otra pareja
  const uno = (a, b) => { const v0 = (x, y) => x >= 40 - a ? 1 : y >= 40 - b ? 0 : 1 - M.idx.W[b + y][a + x], v1 = (x, y) => x >= 40 - b ? 1 : y >= 40 - a ? 0 : M.idx.W[b + x][a + y]; return .25 * (v0(1, 0) - v0(0, 1) + v1(1, 0) - v1(0, 1)); };
  M.tanto = (n, e) => Math.max(.003, (uno(n, e) + uno(e, n)) / 2);

  // --- tablas por marcador: valor de cortar y de dar mus en cada ronda, valor de cada mano tras el descarte y cuánto corta la mesa
  const cache = new Map(), dd = x => String(x).padStart(2, '0');
  const bin = n => { if (!cache.has(n)) cache.set(n, fetch(base + n).then(r => falla(r).arrayBuffer()).then(b => ({ v: new Int16Array(b, 0, 8 * 4 * NH), c: new Uint8Array(b, 8 * 4 * NH * 2) })).catch(e => { cache.delete(n); throw e; })); return cache.get(n); };
  function tramo(x) { const G = M.idx.G; let i = 0; while (i + 1 < G.length && G[i + 1] <= x) i++; const i2 = Math.min(i + 1, G.length - 1); return [i, i2, i2 > i ? (x - G[i]) / (G[i2] - G[i]) : 0]; }
  // a: tantos de la pareja mano; b: los de la otra. Todo en probabilidad de ganar el juego, por posición y mano
  M.tablas = async function (a, b, corrido) {
    await M.cargar(); const G = M.idx.G, L = [];
    if (corrido) L.push([bin('m-primera.bin'), 1, 'primera']);
    else { const [i, i2, u] = tramo(a), [j, j2, v] = tramo(b); for (const [x, wx] of u > 0 ? [[i, 1 - u], [i2, u]] : [[i, 1]]) for (const [y, wy] of v > 0 ? [[j, 1 - v], [j2, v]] : [[j, 1]]) L.push([bin(`m-${dd(G[x])}-${dd(G[y])}.bin`), wx * wy, G[x] + '-' + G[y]]); }
    const n = 8 * 4 * NH, s = new Float32Array(n), lo = new Float32Array(3 * 4 * NH), mazo = [0, 1, 2].map(() => new Array(8).fill(0));
    for (const [p, w, k] of L) { const f = await p; for (let i = 0; i < n; i++) s[i] += w * f.v[i]; for (let i = 0; i < lo.length; i++) lo[i] += w * f.c[i]; M.idx.mazo[k].forEach((m, r) => m.forEach((x, q) => { mazo[r][q] += w * x; })); }
    const W0 = corrido ? M.idx.Wp : M.W(a, b), esc = Math.min(TOPE, uno(a, b)), t = { a, b, corrido: !!corrido, esc, mazo, ec: [], em: [], v2: [null], mu: [] };
    const saca = k => { const o = new Float32Array(4 * NH); for (let p = 0; p < 4; p++) for (let h = 0; h < NH; h++) o[p * NH + h] = Math.min(1, Math.max(0, (p % 2 ? 1 - W0 : W0) + s[k * 4 * NH + p * NH + h] / 400 * esc)); return o; };
    for (let r = 0; r < 3; r++) { t.ec.push(saca(r)); t.em.push(saca(3 + r)); if (r) t.v2.push(saca(5 + r)); t.mu.push(Float32Array.from({ length: 4 * NH }, (_, i) => 1 / (1 + Math.exp(lo[r * 4 * NH + i] / 255 * 16 - 8)))); } // mu: prob. de dar mus
    return t;
  };
  const ro = r => Math.min(r, 2);
  function media(d, v2, o, f) { let s = 0, z = 0; for (const [k, w, sale] of d) { let y = w; for (const r of sale) y *= f[r]; z += y; s += y * v2[o + k]; } return s / z; }
  // lo que vale cada descarte en la ronda r, desde la posición p
  M.descartar = function (t, r, p, h) {
    const f = t.mazo[ro(r)].map((x, k) => x / CNT[k]), v2 = t.v2[ro(r + 1)], ds = descartes(h).map(o => ({ mask: o.mask, n: o.n, guarda: o.guarda, clave: o.clave, rep: o.rep, ev: media(o.dist, v2, p * NH, f), cos: costumbreTirar(o.guarda, h) }));
    const uni = ds.filter(d => !d.rep), mejor = uni.reduce((a, b) => b.ev > a.ev + 1e-9 ? b : a); let z = 0; for (const d of uni) z += d.w = d.cos * Math.exp((d.ev - mejor.ev) / (.18 * t.esc)); for (const d of uni) d.w /= z; // w: con qué frecuencia lo hace la mesa
    return { ds, uni, mejor };
  };
  // valoración completa: cortar o dar mus, y qué tirar. h en el orden en que se ven las cartas
  M.valorar = function (t, r, p, h, nos, ellos) {
    const k = id(h), o = p * NH + k, d = M.descartar(t, r, p, h), cortar = t.ec[ro(r)][o], mus = t.em[ro(r)][o], tanto = M.tanto(nos, ellos);
    return Object.assign(d, { k, cortar, mus, dif: cortar - mus, tantos: (cortar - mus) / tanto, tanto, corta: 1 - t.mu[ro(r)][o] });
  };
  // para las 330 manos: ventaja de cortar, en tantos, y cuánto corta la mesa
  M.margenes = (t, r, p, nos, ellos) => { const u = M.tanto(nos, ellos); return MANOS.map((_, k) => (t.ec[ro(r)][p * NH + k] - t.em[ro(r)][p * NH + k]) / u); };
  M.corta = (t, r, p) => MANOS.map((_, k) => 1 - t.mu[ro(r)][p * NH + k]);

  // --- envites: los resuelve un obrero, para no parar la página
  let ob = null, num = 0; const espera = new Map();
  M.mesa = async function (op, x) {
    await M.cargar(); if (!ob) { ob = new Worker(raiz + 'obrero.js?v=5'); const cae = m => { espera.forEach(e => e.no(new Error(m))); espera.clear(); ob = null; }; ob.onmessage = ({ data: d }) => { const e = espera.get(d.n); espera.delete(d.n); if (e) d.error ? e.no(new Error(d.error)) : e.si(d.r); }; ob.onerror = () => cae('No se ha podido cargar el motor de envites'); ob.postMessage({ n: 0, op: 'inicia', x: { W: M.idx.W.flat() } }); }
    const n = ++num; return new Promise((si, no) => { espera.set(n, { si, no }); ob.postMessage({ n, op, x }); });
  };

  // nota de 0 a 100 según los tantos que se dejan en la mesa. Por debajo de medio tanto, es cuestión de estilo
  M.POCO = .5; M.nota = L => Math.round(100 * Math.exp(-Math.max(0, L - .2) / 1.4));
  M.nivel = n => n >= 97 ? 'optimo' : n >= 80 ? 'bien' : n >= 40 ? 'flojo' : 'error';
  g.Motor = M;
})(typeof window !== 'undefined' ? window : globalThis);
