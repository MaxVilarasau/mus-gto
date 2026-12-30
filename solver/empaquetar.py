# Pasa los resultados a los ficheros que lee la página. Uso: python3 empaquetar.py carpeta_resultados carpeta_datos
import json, os, sys
import numpy as np
raw, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
G = [0, 10, 20, 27, 32, 34, 36, 37, 38, 39]; NH = 330
def lee(fn):
    x = np.fromfile(fn, dtype='<f4'); k = 32 + 24; r = dict(a=int(x[0]), b=int(x[1]), W=float(x[2]), u=float(x[3]), esc=float(x[4]), st=x[5:32].tolist(), mazo=x[32:56].reshape(3, 8))
    for n in ('mu', 'ec', 'em', 'v2'): r[n] = x[k:k + 3 * 4 * NH].reshape(3, 4, NH).astype(float); k += 3 * 4 * NH
    assert k == len(x), (k, len(x)); return r
def escribe(r, fn):
    base = np.array([r['W'], 1 - r['W']] * 2)[None, :, None]; T = lambda v: np.clip(np.round((v - base) / r['esc'] * 400), -32767, 32767).astype('<i2')
    lo = np.log(np.clip(1 - r['mu'], 1e-6, 1) / np.clip(r['mu'], 1e-6, 1)); c = np.clip(np.round((lo + 8) / 16 * 255), 0, 255).astype('u1') # corte, en escala logística
    with open(fn, 'wb') as f: f.write(T(r['ec']).tobytes()); f.write(T(r['em']).tobytes()); f.write(T(r['v2'][1:]).tobytes()); f.write(c.tobytes())
W0 = np.loadtxt(f'{raw}/W0.txt'); R = {}; res = np.full((10, 10), np.nan)
for i, a in enumerate(G):
    for j, b in enumerate(G):
        fn = f'{raw}/s_{a}_{b}.bin'
        if os.path.exists(fn): R[a, b] = lee(fn); res[i, j] = R[a, b]['W'] - W0[a, b]
print('marcadores', len(R)); r = res.copy()
for i in range(9, -1, -1):
    for j in range(9, -1, -1):
        if np.isnan(r[i, j]): v = [r[x, y] for x, y in ((i + 1, j), (i, j + 1)) if x < 10 and y < 10]; r[i, j] = np.mean(v) if v else 0
W = np.zeros((40, 40))
for x in range(40):
    for y in range(40):
        i = max(k for k in range(10) if G[k] <= x); j = max(k for k in range(10) if G[k] <= y); i2, j2 = min(i + 1, 9), min(j + 1, 9); u = (x - G[i]) / (G[i2] - G[i]) if i2 > i else 0; v = (y - G[j]) / (G[j2] - G[j]) if j2 > j else 0
        W[x, y] = np.clip(W0[x, y] + (1 - u) * (1 - v) * r[i, j] + u * (1 - v) * r[i2, j] + (1 - u) * v * r[i, j2] + u * v * r[i2, j2], .0005, .9995)
np.savetxt(f'{raw}/W.txt', W, fmt='%.6f')
idx = dict(G=G, W=[[round(float(x), 5) for x in f] for f in W], mazo={}, mesa={})
for (a, b), q in R.items():
    escribe(q, f'{out}/m-{a:02d}-{b:02d}.bin'); idx['mazo'][f'{a}-{b}'] = [[round(float(x), 3) for x in f] for f in q['mazo']]
    s = q['st']; idx['mesa'][f'{a}-{b}'] = [round(float(x), 4) for x in s[1:16]] # mus de primeras, quién corta de primeras (4), órdago querido, acaba, tantos de cada pareja, rondas, envites por lance (5)
if os.path.exists(f'{raw}/corrido.bin'):
    q = lee(f'{raw}/corrido.bin'); escribe(q, f'{out}/m-primera.bin'); idx['mazo']['primera'] = [[round(float(x), 3) for x in f] for f in q['mazo']]; idx['mesa']['primera'] = [round(float(x), 4) for x in q['st'][1:16]]; idx['Wp'] = round(q['W'], 5)
json.dump(idx, open(f'{out}/modelo.json', 'w'), separators=(',', ':')); print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) / 1e6, 'MB')
