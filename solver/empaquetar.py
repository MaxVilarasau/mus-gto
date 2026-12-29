#!/usr/bin/env python3
"""Limpia el ruido de muestreo de las tablas del solver y las empaqueta para la web.
Uso: empaquetar.py carpeta_raw carpeta_datos

Cada marcador se resuelve por separado, con su propio error de muestreo. Las tablas de marcadores vecinos se parecen mucho,
así que se expresan en tantos, se ordenan como una matriz (marcadores x manos) y se conservan solo sus componentes principales."""
import json, os, sys
from math import comb
import numpy as np
raw, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
G = [0, 10, 20, 27, 32, 34, 36, 37, 38, 39]; N = len(G); NH = 330
CNT = [8, 4, 4, 4, 4, 4, 4, 8]
hands = [(a, b, c, d) for a in range(7, -1, -1) for b in range(a, -1, -1) for c in range(b, -1, -1) for d in range(c, -1, -1)]
prob = np.array([np.prod([comb(CNT[r], h.count(r)) for r in range(8)]) for h in hands]) / 91390

def load(fn):
    x = np.fromfile(fn, dtype=np.float32); n = int(x[3]); return x[2], x[4:4 + n], x[4 + n:].reshape(4, NH, 8)
W = np.full((N, N), np.nan); T = np.full((N, N, 4, NH, 8), np.nan); S = np.full((N, N, 12), np.nan)
for i, a in enumerate(G):
    for j, b in enumerate(G):
        f = f"{raw}/s_{a}_{b}.bin"
        if os.path.exists(f): W[i, j], S[i, j], T[i, j] = load(f)
have = ~np.isnan(W); print("marcadores resueltos:", have.sum(), "de", N * N)
if not have.all():                       # solo para desarrollo
    pts = np.argwhere(have)
    for i in range(N):
        for j in range(N):
            if not have[i, j]:
                k = tuple(pts[np.argmin([(G[i] - G[p]) ** 2 + (G[j] - G[q]) ** 2 for p, q in pts])]); W[i, j], S[i, j], T[i, j] = W[k], S[k], T[k]
def rejilla40(X):
    Z = np.zeros((40, 40))
    for x in range(40):
        for y in range(40):
            i = max(k for k in range(N) if G[k] <= x); j = max(k for k in range(N) if G[k] <= y); i2, j2 = min(i + 1, N - 1), min(j + 1, N - 1)
            u = (x - G[i]) / (G[i2] - G[i]) if i2 > i else 0; v = (y - G[j]) / (G[j2] - G[j]) if j2 > j else 0
            Z[x, y] = (1 - u) * (1 - v) * X[i, j] + u * (1 - v) * X[i2, j] + (1 - u) * v * X[i, j2] + u * v * X[i2, j2]
    return Z
W40 = np.loadtxt(f"{raw}/W.txt") if os.path.exists(f"{raw}/W.txt") else rejilla40(W)
def w(x, y): return 1.0 if x >= 40 else 0.0 if y >= 40 else W40[x, y]
def media(n, e): return 1.0 if n >= 40 else 0.0 if e >= 40 else (w(n, e) + 1 - w(e, n)) / 2
tanto = np.array([[max(.004, (media(a + 1, b) - media(a, b + 1)) / 2) for b in G] for a in G])   # valor de un tanto para la pareja mano
u = np.where(np.array([0, 1, 0, 1])[None, None, :] == 0, tanto[..., None], tanto.T[..., None])[..., None]

# columnas: 0 cortar, 1 suma pareada si luego cortan, 2 cortar si todos dan mus, 3 prob. de que todos den mus, 4 valor tras el descarte, 5-6 frec. de corte, 7 error típico
C, A, PM, V2 = T[..., 0].astype(float), (T[..., 1] + T[..., 2]).astype(float), T[..., 3].astype(float), T[..., 4].astype(float)
B = np.where(np.array([0, 1, 0, 1])[None, None, :] == 0, W[..., None], 1 - W[..., None])[..., None]
def limpia(X, peso, rango):              # reduce el ruido: componentes principales, con más peso a los marcadores igualados y a las manos frecuentes
    n = X.shape[0] * X.shape[1]; Y = X.reshape(n, -1); mu = np.average(Y, axis=0, weights=peso.reshape(-1)); q = np.sqrt(np.tile(prob, X.shape[2]) + 5e-4)
    p = np.sqrt(peso.reshape(-1))[:, None]; U, s, Vt = np.linalg.svd((Y - mu) * p * q, full_matrices=False); k = rango; return ((U[:, :k] * s[:k]) @ Vt[:k] / p / q + mu).reshape(X.shape), s
g = np.array(G, float); dif = np.abs(g[:, None] - g[None, :]); peso = np.clip(1.15 - dif / 40, .25, 1) * np.clip(tanto / .02, .3, 1.5)
rango = int(os.environ.get("RANGO", 12)); ruido = T[..., 7] / u[..., 0][..., None]
C2, sC = limpia((C - B) / u, peso, rango); A2, sA = limpia(A / u, peso, rango); V22, sV = limpia((V2 - B) / u, peso, rango); PM2, _ = limpia(PM, peso, rango)
# en 39 iguales y alrededores el juego es otro: ahí se mezcla con el dato directo según su error
C, A, V2 = C2 * u + B, A2 * u, V22 * u + B; PM = np.clip(PM2, 0, 1); PM[:, :, 3] = 1; C, V2 = np.clip(C, 0, 1), np.clip(V2, 0, 1)
M0 = C - A                                # valor de dar mus sin la parte de «hay mus»
print("valores singulares del margen:", np.round(sA[:18], 2)); print("error típico medio del margen, en tantos: %.3f antes del filtro" % np.average(ruido, weights=np.broadcast_to(prob, ruido.shape)))
SC = lambda x: np.clip(np.rint((x + .5) * 32767.5), 0, 65535).astype('<u2')  # de -0.5 a 1.5 en 16 bits
for x in os.listdir(out):
    if x.startswith(("ev-", "env", "corrido")): os.remove(f"{out}/{x}")
for i, a in enumerate(G): np.stack([SC(C[i]), SC(M0[i]), SC(PM[i]), SC(V2[i])], axis=-1).tofile(f"{out}/ev-{a:02d}.bin")

# --- envites: por lance, fila de fuerza, situación de los demás y sitio; en cada decisión, cuánto gana cada opción frente a pasar o no querer
FIL = [43, 43, 52, 8, 27]; SIT = [1, 1, 4, 4, 1]; NF = [f * t for f, t in zip(FIL, SIT)]; OFF = np.cumsum([0] + NF); NR = OFF[-1]
NODO = [(0, 5), (1, 4), (2, 4), (3, 4), (4, 2)] + [(n, 2) for n in range(5, 11)]                       # nodo y número de opciones
E = np.full((N, N, NR, 4, 20), np.nan); F = np.full_like(E, np.nan); P = np.zeros((N, N, NR, 4, 11))  # ventaja en tantos, frecuencia, peso
def leeb(fn):
    d = np.fromfile(fn, dtype=np.float32).reshape(NR, 4, 11, 11).astype(float); e, f, k = [], [], 0; p = d[..., 10]
    for n, A in NODO:
        t = np.where(p[..., n:n + 1] > 0, p[..., n:n + 1], np.nan); v = d[:, :, n, :A] / t; e.append(v[..., 1:] - v[..., :1]); f.append(d[:, :, n, 6:5 + A] / t)
    return np.concatenate(e, -1), np.concatenate(f, -1), p
def hueco(X):                             # filas que no han salido nunca: se copian de la fila más parecida del mismo lance
    for L in range(5):
        Y = X[OFF[L]:OFF[L + 1]].reshape(FIL[L], SIT[L], 4, 20)
        for c in np.argwhere(np.isnan(Y)):
            f, t, q, z = c; o = [(abs(g - f) + 3 * bin(h ^ t).count("1"), g, h) for g in range(FIL[L]) for h in range(SIT[L]) if not np.isnan(Y[g, h, q, z])]
            if o: Y[f, t, q, z] = Y[min(o)[1], min(o)[2], q, z]
        Y[np.isnan(Y)] = 0
    return X
for i, a in enumerate(G):
    for j, b in enumerate(G):
        if have[i, j]: e, f, P[i, j] = leeb(f"{raw}/b_{a}_{b}.bin"); E[i, j], F[i, j] = hueco(e / u[i, j].reshape(1, 4, 1)), hueco(f)
if not have.all():
    for i in range(N):
        for j in range(N):
            if not have[i, j]: k = tuple(pts[np.argmin([(G[i] - G[p]) ** 2 + (G[j] - G[q]) ** 2 for p, q in pts])]); E[i, j], F[i, j], P[i, j] = E[k], F[k], P[k]
E = np.clip(E, -40, 40)
def filtra(X, col, rango):                # el mismo filtro que arriba, decisión a decisión
    Y = X.reshape(N * N, -1); p = np.sqrt(peso.reshape(-1))[:, None]; mu = np.average(Y, axis=0, weights=peso.reshape(-1)); c = np.sqrt(col.reshape(-1) + 1e-3 * col.mean())
    U, s, Vt = np.linalg.svd((Y - mu) * p * c, full_matrices=False); k = min(rango, len(s)); return ((U[:, :k] * s[:k]) @ Vt[:k] / p / c + mu).reshape(X.shape)
ini = np.cumsum([0] + [A - 1 for _, A in NODO]); rb = int(os.environ.get("RANGOB", 8)); E2, F2 = E.copy(), F.copy()
if have.sum() > 30:
    for L in range(5):
        r = slice(OFF[L], OFF[L + 1])
        for n, (_, no) in enumerate(NODO):
            z = slice(ini[n], ini[n + 1]); col = np.repeat(P[:, :, r, :, n].mean((0, 1))[..., None], no - 1, -1); E2[:, :, r, :, z] = filtra(E[:, :, r, :, z], col, rb); F2[:, :, r, :, z] = filtra(F[:, :, r, :, z], col, rb)
def qe(x): return np.clip(np.rint(127 * np.sign(x) * np.sqrt(np.minimum(np.abs(x), 40) / 40)), -127, 127).astype(np.int8)  # más finura cerca de cero
def env(e, f, fn):                        # 20 ventajas (int8) y 20 frecuencias (uint8) por fila y sitio
    f = np.clip(f, 0, 1)
    for n in range(11): z = slice(ini[n], ini[n + 1]); t = f[..., z].sum(-1, keepdims=True); f[..., z] = np.where(t > 1, f[..., z] / np.maximum(t, 1e-9), f[..., z])
    np.concatenate([qe(e).view(np.uint8), np.rint(f * 255).astype(np.uint8)], -1).tofile(f"{out}/{fn}")
for i, a in enumerate(G):
    for j, b in enumerate(G): env(E2[i, j], F2[i, j], f"env-{a:02d}-{b:02d}.bin")
# lo que se lleva al llegar a cada lance, de media: sirve para resumir varias filas en una
pf = P[..., 0]; med = np.einsum("ijrp,ij->r", pf / np.maximum(pf.sum((2,), keepdims=True), 1e-9), peso); med /= med.max(); (np.rint(np.maximum(med, 1e-4) * 65535).astype("<u2")).tofile(f"{out}/filas.bin")
corte = (T[..., 5] * prob).sum(-1)
idx = {"G": G, "W": [[round(float(v), 4) for v in r] for r in W40], "corte": [[[round(float(v), 3) for v in corte[i, j]] for j in range(N)] for i in range(N)],
       "quien": [[round(float(S[i, i, 3 + p]), 3) for p in range(4)] + [round(float(1 - S[i, i, 3:7].sum()), 3)] for i in range(N)],
       "ordago": [round(float(S[i, i, 7]), 3) for i in range(N)], "tantos": [round(float((S[i, i, 9] + S[i, i, 10])), 2) for i in range(N)]}
f = f"{raw}/corrido.bin"
if os.path.exists(f):
    _, st, t = load(f); t = t.astype(float); c, m0, pm = t[..., 0], t[..., 0] - t[..., 1] - t[..., 2], t[..., 3]; pm[3] = 1
    np.stack([SC(c), SC(m0), SC(pm), SC(t[..., 4])], axis=-1).tofile(f"{out}/corrido.bin"); idx["corridoQuien"] = [round(float(x), 3) for x in st[3:7]] + [round(float(1 - st[3:7].sum()), 3)]
json.dump(idx, open(f"{out}/indice.json", "w"), separators=(",", ":"))
np.savez(f"{raw}/limpio.npz", C=C, A=A, PM=PM, V2=V2, u=u, W=W, B=B)
if os.path.exists(f"{raw}/b_corrido.bin"):
    e, f, _ = leeb(f"{raw}/b_corrido.bin"); uc = (tanto[0, 0] + tanto[0, 0]) / 2; env(np.clip(hueco(e / uc), -40, 40), hueco(f), "env-corrido.bin")
np.savez_compressed(f"{raw}/envites.npz", E=E, F=F, E2=E2, F2=F2, P=P)
print("tamaño:", sum(os.path.getsize(os.path.join(out, x)) for x in os.listdir(out)) // 1024, "KB")
