# Pasa los resultados a los ficheros que lee la página. Uso: python3 empaquetar.py carpeta_resultados carpeta_datos
import json, os, sys
import numpy as np
raw, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
G = [0, 10, 20, 27, 32, 34, 36, 37, 38, 39]; NH = 330; NE = 7
def lee(fn):
    x = np.fromfile(fn, dtype='<f4'); r = dict(a=int(x[0]), b=int(x[1]), W=float(x[2]), u=float(x[3]), esc=float(x[4]), st=x[5:32].tolist()); k = 32
    for n, f in (('mazo', (NE, 8)), ('monton', (NE, 4, 8)), ('pide', (NE, 4, 5)), ('quedan', (NE, 25)), ('llega', (NE,)), ('junto', (NE,))): m = int(np.prod(f)); r[n] = x[k:k + m].reshape(f).astype(float); k += m
    for n in ('mu', 'ec', 'em', 'v2', 'ec0', 'em0', 'lc'): r[n] = x[k:k + NE * 4 * NH].reshape(NE, 4, NH).astype(float); k += NE * 4 * NH
    assert k == len(x), (k, len(x)); r['dif'] = (r['ec'] - r['ec0']) - (r['em'] - r['em0']); return r
# Hay manos con las que el equilibrio mezcla cortar y dar mus porque los demás ajustan su respuesta. En la última vuelta esa respuesta se va a un lado o al otro y la ventaja sale exagerada.
# Donde la ventaja no cuadra con la frecuencia, que es media de las vueltas, vale la que cuadra
# para dar mus con una mano de cortar la ventaja cuenta la mitad y, si a los otros les faltan más de cinco tantos, como mucho un tanto (igual que en modelo.hpp)
empuja = lambda v, l, lejos: np.where((l > 0) & (v < 0), np.maximum(v / 2, np.where(lejos, -1., -99.)), v)
deshace = lambda x, l, lejos: np.where((l > 0) & (x < 0), 2 * np.maximum(x, np.where(lejos, -1., -99.)), x)
def cuadra(r, bajo=.03, alto=.12):
    e0, m0, mu, esc, LC = r['ec0'], r['em0'], r['mu'], r['esc'], r['lc']; lejos = np.array([r['b'], r['a']] * 2)[None, :, None] <= 34; la = max(esc, .01); v = (e0 - m0) / la; n = 1 / (1 + np.exp(np.clip(LC + empuja(v, LC, lejos), -60, 60))); f = np.clip(mu, 1e-4, 1 - 1e-4)
    k = np.clip((np.abs(n - mu) - bajo) / (alto - bajo), 0, 1); k = k * k * (3 - 2 * k); v = (1 - k) * v + k * deshace(np.log((1 - f) / f) - LC, LC, lejos); V = (1 - mu) * e0 + mu * m0
    r['ec'] = np.where(k > 0, V + mu * v * la, e0) + r['ec'] - e0; r['em'] = np.where(k > 0, V - (1 - mu) * v * la, m0) + r['em'] - m0; return r
def escribe(r, fn):
    base = np.array([r['W'], 1 - r['W']] * 2)[None, :, None]; T = lambda v: np.clip(np.round((v - base) / r['esc'] * 400), -32767, 32767).astype('<i2')
    lo = np.log(np.clip(1 - r['mu'], 1e-6, 1) / np.clip(r['mu'], 1e-6, 1)); c = np.clip(np.round((lo + 8) / 16 * 255), 0, 255).astype('u1') # corte, en escala logística
    x = np.zeros(416); x[:56] = r['mazo'].ravel(); x[56:280] = r['monton'].ravel(); x[280:392] = r['pide'][:, :, 1:].ravel(); x[392:399] = (r['quedan'] * np.arange(25)).sum(1); x[400:407] = r['junto']
    d = np.clip(np.round(r['dif'][1:] / r['esc'] * 60), -127, 127).astype('i1') # lo que hay que corregir a la ventaja de cortar cuando se calcula en directo
    with open(fn, 'wb') as f: f.write(T(r['ec']).tobytes()); f.write(T(r['em']).tobytes()); f.write(T(r['v2'][1:]).tobytes()); f.write(np.clip(np.round(x * 1000), 0, 65535).astype('<u2').tobytes()); f.write(c.tobytes()); f.write(d.tobytes())
if __name__ == '__main__':
    W0 = np.loadtxt(f'{raw}/W0.txt'); R = {}; res = np.full((10, 10), np.nan)
    for i, a in enumerate(G):
        for j, b in enumerate(G):
            fn = f'{raw}/s_{a}_{b}.bin'
            if os.path.exists(fn): R[a, b] = cuadra(lee(fn)); res[i, j] = R[a, b]['W'] - W0[a, b]
    print('tanteos', len(R)); r = res.copy()
    for i in range(9, -1, -1):
        for j in range(9, -1, -1):
            if np.isnan(r[i, j]): v = [r[x, y] for x, y in ((i + 1, j), (i, j + 1)) if x < 10 and y < 10]; r[i, j] = np.mean(v) if v else 0
    W = np.zeros((40, 40))
    for x in range(40):
        for y in range(40):
            i = max(k for k in range(10) if G[k] <= x); j = max(k for k in range(10) if G[k] <= y); i2, j2 = min(i + 1, 9), min(j + 1, 9); u = (x - G[i]) / (G[i2] - G[i]) if i2 > i else 0; v = (y - G[j]) / (G[j2] - G[j]) if j2 > j else 0
            W[x, y] = np.clip(W0[x, y] + (1 - u) * (1 - v) * r[i, j] + u * (1 - v) * r[i2, j] + (1 - u) * v * r[i, j2] + u * v * r[i2, j2], .0005, .9995)
    np.savetxt(f'{raw}/W.txt', W, fmt='%.6f')
    idx = dict(orden=[0, 2, 1, 3], tirar=[.08, 1, .10, 2.5, .8, .3, .6, 1, 1, .09, .30], G=G, W=[[round(float(x), 5) for x in f] for f in W], mesa={}, llega={})
    for (a, b), q in R.items():
        escribe(q, f'{out}/m-{a:02d}-{b:02d}.bin'); idx['llega'][f'{a}-{b}'] = [round(float(x), 5) for x in q['llega']]
        s = q['st']; idx['mesa'][f'{a}-{b}'] = [round(float(x), 4) for x in s[1:16]] # mus de primeras, quién corta de primeras (4), órdago querido, acaba, tantos de cada pareja, rondas, envites por lance (5)
    if os.path.exists(f'{raw}/corrido.bin'):
        q = cuadra(lee(f'{raw}/corrido.bin')); escribe(q, f'{out}/m-primera.bin'); idx['mesa']['primera'] = [round(float(x), 4) for x in q['st'][1:16]]; idx['Wp'] = round(q['W'], 5)
    json.dump(idx, open(f'{out}/modelo.json', 'w'), separators=(',', ':')); print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) / 1e6, 'MB')
