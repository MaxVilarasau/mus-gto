/* Mus GTO. Motor: lee las tablas del solver y valora cortar, dar mus, cada descarte y cada envite.
   Rangos: 0 as (1 y 2), 1 cuatro, 2 cinco, 3 seis, 4 siete, 5 sota, 6 caballo, 7 rey (12 y 3) */
(function (g) {
  'use strict';
  const CNT = [8, 4, 4, 4, 4, 4, 4, 8], PTS = [1, 4, 5, 6, 7, 10, 10, 10], LETRA = ['1', '4', '5', '6', '7', 'S', 'C', 'R'];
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
    return { pts, juego: pts >= 31, pares, de: cua[0] ?? tres[0] ?? dos[0] ?? null, de2: cua.length ? cua[0] : dos[1] ?? null };
  }
  // descartes posibles de una mano: máscara sobre las cuatro cartas (en el orden dado) y distribución exacta de lo que queda
  const cacheD = new Map();
  function descartes(h) {
    const key = h.join(); if (cacheD.has(key)) return cacheD.get(key);
    const left = CNT.slice(); h.forEach(r => left[r]--); const out = [], vistos = new Set();
    for (let m = 1; m < 16; m++) {
      const keep = h.filter((_, k) => !(m >> k & 1)), kk = [...keep].sort().join(); const rep = vistos.has(kk); vistos.add(kk);
      const n = 4 - keep.length, tot = comb(36, n), d = [], cur = [];
      if (!rep) (function rec(r, rem, w) { if (r === 8) { if (!rem) d.push([id(keep.concat(cur)), w / tot]); return; }
        for (let t = 0; t <= rem && t <= left[r]; t++) { for (let i = 0; i < t; i++) cur.push(r); rec(r + 1, rem - t, w * comb(left[r], t)); for (let i = 0; i < t; i++) cur.pop(); } })(0, n, 1);
      out.push({ mask: m, n, guarda: keep, clave: kk, rep, dist: d });
    }
    out.forEach(o => { if (o.rep) o.dist = out.find(x => x.clave === o.clave && !x.rep).dist; });
    cacheD.set(key, out); return out;
  }

  const M = { MANOS, PROB, CNT, PTS, LETRA, id, rango, rasgos, descartes, comb, idx: null };
  const base = (document.currentScript ? document.currentScript.src : location.href).replace(/[^/]*$/, '') + 'datos/';
  const cache = new Map();
  const bin = n => { if (!cache.has(n)) cache.set(n, fetch(base + n).then(r => { if (!r.ok) throw new Error('No se han podido cargar los datos (' + r.status + ')'); return r.arrayBuffer(); }).then(b => new Uint16Array(b)).catch(e => { cache.delete(n); throw e; })); return cache.get(n); };
  let listo; M.cargar = () => listo || (listo = fetch(base + 'indice.json').then(r => { if (!r.ok) throw new Error('No se han podido cargar los datos (' + r.status + ')'); return r.json(); }).then(j => { M.idx = j; return j; }).catch(e => { listo = null; throw e; }));

  // probabilidad de que la pareja mano gane el juego con el marcador x (mano) - y (postre), al repartir
  M.W = (x, y) => x >= 40 ? 1 : y >= 40 ? 0 : M.idx.W[x][y];
  M.gana = (nos, ellos, somosMano) => somosMano ? M.W(nos, ellos) : 1 - M.W(ellos, nos);
  // lo que vale un tanto con ese marcador, en probabilidad de ganar el juego (media de ser mano y no serlo)
  M.tanto = (n, e) => { const f = (a, b) => (M.gana(a, b, true) + M.gana(a, b, false)) / 2; const lim = (a, b) => a >= 40 ? 1 : b >= 40 ? 0 : f(a, b); return Math.max(.004, (lim(n + 1, e) - lim(n, e + 1)) / 2); };
  const nombre = a => 'ev-' + String(a).padStart(2, '0') + '.bin';
  function tramo(x) { const G = M.idx.G; let i = 0; while (i + 1 < G.length && G[i + 1] <= x) i++; const i2 = Math.min(i + 1, G.length - 1); return [i, i2, i2 > i ? (x - G[i]) / (G[i2] - G[i]) : 0]; }

  const V = x => x / 32767.5 - .5; // 16 bits, de -0,5 a 1,5
  // tabla interpolada para un marcador: [pos][mano] -> cortar, mus0, pm, v2
  M.tabla = async function (pos, nos, ellos, corrido) {
    await M.cargar(); const n = 330, t = { c: new Float32Array(n), m0: new Float32Array(n), pm: new Float32Array(n), v2: new Float32Array(n) };
    const suma = (A, o, w) => { for (let h = 0; h < n; h++) { const k = o + h * 4; t.c[h] += w * V(A[k]); t.m0[h] += w * V(A[k + 1]); t.pm[h] += w * V(A[k + 2]); t.v2[h] += w * V(A[k + 3]); } };
    if (corrido) { suma(await bin('corrido.bin'), pos * n * 4, 1); return t; }
    const a = pos % 2 ? ellos : nos, b = pos % 2 ? nos : ellos, [i, i2, u] = tramo(a), [j, j2, v] = tramo(b), G = M.idx.G;
    const A = await bin(nombre(G[i])), B = u > 0 ? await bin(nombre(G[i2])) : A; const o = k => (k * 4 + pos) * n * 4;
    for (const [X, wx] of u > 0 ? [[A, 1 - u], [B, u]] : [[A, 1]]) for (const [k, wy] of v > 0 ? [[j, 1 - v], [j2, v]] : [[j, 1]]) suma(X, o(k), wx * wy);
    return t;
  };
  const media = (d, v2) => { let s = 0; for (const [k, p] of d) s += p * v2[k]; return s; };
  // valoración completa de una mano; h en el orden en que se ven las cartas
  M.valorar = function (t, h, nos, ellos) {
    const k = id(h), ds = descartes(h).map(o => ({ mask: o.mask, n: o.n, guarda: o.guarda, clave: o.clave, rep: o.rep, ev: media(o.dist, t.v2) }));
    const mejor = ds.reduce((a, b) => b.ev > a.ev + 1e-9 ? b : a), cortar = t.c[k], mus = t.m0[k] + t.pm[k] * mejor.ev, tanto = M.tanto(nos, ellos);
    return { k, cortar, mus, dif: cortar - mus, tantos: (cortar - mus) / tanto, tanto, pm: t.pm[k], ds, mejor };
  };
  // margen de cortar frente a dar mus, en tantos, para las 330 manos
  M.margenes = function (t, nos, ellos) { const u = M.tanto(nos, ellos); return MANOS.map((h, k) => { let x = 0; for (const o of descartes(h)) if (!o.rep) x = Math.max(x, media(o.dist, t.v2)); return (t.c[k] - t.m0[k] - t.pm[k] * x) / u; }); };

  // --- envites. En cada lance las manos se agrupan en filas por fuerza (0 es la mejor); en pares y juego importa además quién más lleva
  const FIL = [43, 43, 52, 8, 27], SIT = [1, 1, 4, 4, 1], OFF = [0, 43, 86, 294, 326], NF = 353, ORDEN = [31, 32, 40, 37, 36, 35, 34, 33], AMT = [2, 5, 10];
  // decisiones: 0 abrir | 1-3 te envidan 2, 5 o 10 | 4 te echan un órdago | 5-7 envidaste y te suben cinco | 8-10 envidaste y te echan un órdago
  const INI = [0, 4, 7, 10, 13, 14, 15, 16, 17, 18, 19], NOP = [5, 4, 4, 4, 2, 2, 2, 2, 2, 2, 2];
  const clavePares = h => { const r = rasgos(h); return !r.pares ? 0 : r.pares === 'duples' ? 200 + r.de * 8 + r.de2 : r.pares === 'medias' ? 100 + r.de : 1 + r.de; };
  const PARES = [...new Set(MANOS.map(clavePares))].filter(x => x).sort((a, b) => b - a);
  const dos = (a, b) => { let n = 0; for (let x = 7; x > a; x--) n += x + 1; return n + a - b - 1; }; // orden de una pareja de cartas (a >= b), sin contar dos reyes
  function filas(r) { // fila de una mano en grande, chica, pares, juego y punto; -1 si no lleva
    const h = [...r].sort((x, y) => y - x), z = h.map(x => 7 - x).reverse(), f = rasgos(h), k = clavePares(h);
    return [h[1] === 7 ? 7 - h[2] : 8 + dos(h[0], h[1]), z[1] === 7 ? 7 - z[2] : 8 + dos(z[0], z[1]), k ? PARES.indexOf(k) : -1, f.juego ? ORDEN.indexOf(f.pts) : -1, f.juego ? -1 : 30 - f.pts];
  }
  const FILAS = MANOS.map(filas), mitad = new Map();
  const estado = n => { if (!mitad.has(n)) mitad.set(n, fetch(base + n).then(r => { if (!r.ok) throw new Error('No se han podido cargar los datos (' + r.status + ')'); return r.arrayBuffer(); }).then(b => ({ e: new Int8Array(b), f: new Uint8Array(b) })).catch(e => { mitad.delete(n); throw e; })); return mitad.get(n); };
  const TANTOS = Float32Array.from({ length: 256 }, (_, i) => { const x = i > 127 ? i - 256 : i; return Math.sign(x) * (x / 127) ** 2 * 40; }), dd = x => String(x).padStart(2, '0');
  // tabla de envites interpolada: ventaja en tantos y frecuencia de cada opción
  M.envites = async function (pos, nos, ellos, corrido) {
    await M.cargar(); const n = NF * 4 * 20, t = { ev: new Float32Array(n), fr: new Float32Array(n) };
    const suma = (S, w) => { for (let k = 0, o = 0; k < n; k += 20, o += 40) for (let i = 0; i < 20; i++) { t.ev[k + i] += w * TANTOS[S.f[o + i]]; t.fr[k + i] += w * S.f[o + 20 + i] / 255; } };
    if (corrido) { suma(await estado('env-corrido.bin'), 1); return t; }
    const a = pos % 2 ? ellos : nos, b = pos % 2 ? nos : ellos, [i, i2, u] = tramo(a), [j, j2, v] = tramo(b), G = M.idx.G, L = [];
    for (const [x, wx] of u > 0 ? [[i, 1 - u], [i2, u]] : [[i, 1]]) for (const [y, wy] of v > 0 ? [[j, 1 - v], [j2, v]] : [[j, 1]]) L.push([estado(`env-${dd(G[x])}-${dd(G[y])}.bin`), wx * wy]);
    for (const [p, w] of L) suma(await p, w); return t;
  };
  // opciones de una decisión: frecuencia con que las usa el modelo y tantos que se pierden con cada una
  M.opciones = function (t, L, fila, sit, pos, nodo) {
    const o = ((OFF[L] + fila * SIT[L] + (SIT[L] > 1 ? sit : 0)) * 4 + pos) * 20 + INI[nodo], n = NOP[nodo], ev = [0], fr = [1];
    for (let i = 0; i < n - 1; i++) { ev.push(t.ev[o + i]); fr.push(t.fr[o + i]); fr[0] -= t.fr[o + i]; } fr[0] = Math.max(0, fr[0]);
    const m = Math.max(...ev), s = fr.reduce((x, y) => x + y, 0); return { ev, fr: fr.map(x => x / s), pierde: ev.map((x, i) => fr[i] / s >= .15 ? Math.min(.1, m - x) : m - x) }; // lo que el modelo hace a menudo se da por bueno
  };
  M.lances = { FIL, SIT, OFF, NF, FILAS, PARES, ORDEN, AMT, filas };
  let pesos; M.pesos = () => pesos || (pesos = fetch(base + 'filas.bin').then(r => { if (!r.ok) throw new Error('No se han podido cargar los datos (' + r.status + ')'); return r.arrayBuffer(); }).then(b => Float32Array.from(new Uint16Array(b), x => x / 65535)).catch(e => { pesos = null; throw e; }));

  // nota de 0 a 100 según los tantos que se dejan en la mesa
  M.nota = L => Math.round(100 * Math.exp(-Math.max(0, L - .1) / 1.1));
  M.juicio = L => L <= .1 ? 'optimo' : L <= .45 ? 'bien' : L <= 1.2 ? 'flojo' : 'error';
  g.Motor = M;
})(typeof window !== 'undefined' ? window : globalThis);
