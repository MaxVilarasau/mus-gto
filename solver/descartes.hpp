// Mus GTO · descartes. Qué se puede guardar, qué puede salir y la costumbre de la mesa al cortar y al tirar cartas.
// Lleva la cuenta del mazo: cuántas cartas quedan, a quién se sirve antes y qué pasa cuando se acaban y hay que barajar lo tirado.
#pragma once
#include "nucleo.hpp"
namespace mus {
static const int NK = 165, NP[5] = {1, 8, 36, 120, 330}, PI[5] = {494, 0, 8, 44, 164}; // juegos de 0 a 3 cartas que se pueden guardar; pedidas posibles de 1 a 4 cartas (la de ninguna, al final)
// Estados del mus: cuántos mus van y cuántas cartas quedan en el mazo antes de tirar
//   0: ninguno, 24 cartas | 1, 2 y 3: un mus, con 15 o más, de 12 a 14 y 11 o menos | 4 y 5: dos mus, con 5 o más y con menos | 6: el mazo se acabó y se ha vuelto a barajar
static const int NE = 7, RO = 4, RONDA[NE] = {0, 1, 1, 1, 2, 2, 3};
EN int destino(int e, int n, int pedidas) { const int q = n - pedidas; if (q < 0 || e >= 4) return 6; return e == 0 ? (q >= 15 ? 1 : q >= 12 ? 2 : 3) : q >= 5 ? 4 : 5; }

struct Trozo { i16 q, a, b; };                                                      // pedida q = a (del mazo) + b (de lo barajado)
struct Descartes {
  u8 pq[495][8], cu[NK][8], tam[NK], nde[NH]; i16 ini[NK], sale[3600], de[NH][15]; int nk, ns; // pq: lo que puede salir; cu: lo que se guarda; sale: mano que queda; de: qué puede guardar cada mano
  Trozo tr[3900]; int ti[5][6];                                                     // trozos con n cartas y d del mazo: tr[ti[n][d]..ti[n][d+1])
  void saca(int n, int r, u8 *q, int &i) { if (!n) { for (int k = 0; k < 8; k++) pq[i][k] = q[k]; i++; return; } for (int k = r; k < 8; k++) { q[k]++; saca(n - 1, k, q, i); q[k]--; } }
  void guarda(int n, int r, u8 *q, const Tablas &T) {
    if (!n) { int t = 0; for (int k = 0; k < 8; k++) { cu[nk][k] = q[k]; t += q[k]; } tam[nk] = t; ini[nk] = ns; const int m = 4 - t; for (int i = 0; i < NP[m]; i++) { int c[4], x = 0; for (int k = 7; k >= 0; k--) for (int j = 0; j < q[k] + pq[PI[m] + i][k]; j++) c[x++] = k; sale[ns++] = T.id[c[0] * 512 + c[1] * 64 + c[2] * 8 + c[3]]; } nk++; return; }
    for (int k = r; k < 8; k++) { q[k]++; guarda(n - 1, k, q, T); q[k]--; } }
  void init(const Tablas &T) {
    u8 q[8] = {0}; int i = 0; for (int n = 1; n <= 4; n++) saca(n, 0, q, i); for (int k = 0; k < 8; k++) pq[494][k] = 0; nk = ns = 0; for (int n = 0; n < 4; n++) guarda(n, 0, q, T);
    for (int h = 0; h < NH; h++) { nde[h] = 0; for (int k = 0; k < NK; k++) { bool ok = true; for (int r = 0; r < 8; r++) ok &= cu[k][r] <= T.cnt[h][r]; if (ok) de[h][nde[h]++] = k; } }
    int m = 0; for (int n = 2; n <= 4; n++) for (int d = 1; d < n; d++) { ti[n][d] = m; for (int a = PI[d]; a < PI[d] + NP[d]; a++) for (int b = PI[n - d]; b < PI[n - d] + NP[n - d]; b++) { int x = PI[n]; for (;; x++) { bool ok = true; for (int k = 0; k < 8; k++) ok &= pq[x][k] == pq[a][k] + pq[b][k]; if (ok) break; } tr[m].q = x - PI[n]; tr[m].a = a; tr[m++].b = b; } ti[n][d + 1] = m; }
  }
  // prob. de cada pedida de 1 a «hasta» cartas si de cada valor hay c[k] cartas, y cada una sale con el peso f[k]. Las cuentas pueden ser de media, con decimales
  void pesos(const float *c, const float *f, int hasta, float *pr) const {
    float w[8][5]; for (int k = 0; k < 8; k++) { w[k][0] = 1; for (int n = 1; n < 5; n++) { const float q = c[k] - n + 1; w[k][n] = w[k][n - 1] * (q > 0 ? q : 0) * f[k] / n; } } pr[494] = 1;
    for (int n = 1; n <= hasta; n++) { float z = 0; for (int i = PI[n]; i < PI[n] + NP[n]; i++) { float y = 1; for (int k = 0; k < 8; k++) if (pq[i][k]) y *= w[k][pq[i][k]]; pr[i] = y; z += y; } if (z > 0) for (int i = PI[n]; i < PI[n] + NP[n]; i++) pr[i] /= z; } }
  // lo que sale del mazo con mi mano a la vista: cada carta que no veo sigue ahí con una prob. que depende de su valor
  void delMazo(const Tablas &T, const float *mazo, int h, float *pr) const { float c[8], f[8]; for (int k = 0; k < 8; k++) { c[k] = CNT[k] - T.cnt[h][k]; f[k] = mazo[k] / CNT[k]; } pesos(c, f, 4, pr); }
  // lo que sale de lo tirado una vez barajado, guardando K: lo de los demás y, seguro, lo que tiro yo
  void delMonton(const Tablas &T, const float *monton, int h, int K, float *pr) const { float c[8], f[8]; for (int k = 0; k < 8; k++) { c[k] = monton[k] * (CNT[k] - T.cnt[h][k]) / CNT[k] + T.cnt[h][k] - cu[K][k]; f[k] = 1; } pesos(c, f, 4 - tam[K], pr); }
  // prob. de cada pedida de n cartas con d del mazo (pm) y el resto de lo barajado (pl)
  void mezcla(int n, int d, const float *pm, const float *pl, float *o) const {
    if (d == n || d == 0) { const float *x = (d ? pm : pl) + PI[n]; for (int i = 0; i < NP[n]; i++) o[i] = x[i]; return; }
    for (int i = 0; i < NP[n]; i++) o[i] = 0; for (int x = ti[n][d]; x < ti[n][d + 1]; x++) o[tr[x].q] += pm[tr[x].a] * pl[tr[x].b]; }
};
// Lo que pasa cuando los cuatro dan mus: cuánto pide cada uno, si llega el mazo y en qué estado queda todo.
// Se sirve de una vez a cada uno, empezando por la mano; si el mazo se acaba, se baraja todo lo tirado y se sigue.
struct Servicio {
  float pide[4][5], Q[4][5][5][NE], seg[NE];                                       // pide: prob. de que cada uno pida n. Q[p][n][d][e]: si p pide n, prob. de que d salgan del mazo y se quede en el estado e
  // quedan: prob. de que haya N cartas en el mazo; e: estado de ahora
  void cuenta(int e, const float *quedan) {
    for (int p = 0; p < 4; p++) for (int n = 0; n < 5; n++) for (int d = 0; d < 5; d++) for (int x = 0; x < NE; x++) Q[p][n][d][x] = 0; for (int x = 0; x < NE; x++) seg[x] = 0;
    for (int N = 0; N < 25; N++) { if (quedan[N] < 1e-9f) continue; int n[4]; for (n[0] = 1; n[0] < 5; n[0]++) for (n[1] = 1; n[1] < 5; n[1]++) for (n[2] = 1; n[2] < 5; n[2]++) for (n[3] = 1; n[3] < 5; n[3]++) {
      const float w = quedan[N] * pide[0][n[0]] * pide[1][n[1]] * pide[2][n[2]] * pide[3][n[3]]; const int s = destino(e, N, n[0] + n[1] + n[2] + n[3]); int antes = 0; seg[s] += w;
      for (int p = 0; p < 4; p++) { int d = N - antes; d = d < 0 ? 0 : d > n[p] ? n[p] : d; antes += n[p]; float y = quedan[N]; for (int j = 0; j < 4; j++) if (j != p) y *= pide[j][n[j]]; Q[p][n[p]][d][s] += y; } } }
  }
};
// Costumbre al cortar, según la jugada, el sitio y los mus que van. Está ajustada a lo que pasa en partidas de verdad (Ludoteka, ocho reyes por parejas): hay mus de primeras en el 28 % de las manos,
// tras un mus en el 19 % y tras dos en el 14 %, y la mano, con treinta y una, solo corta el 23 % de las veces: espera a que corte otro
enum { K31, KDUP, KMED, KJP, KJ2, KJ, KRR, KPAR, KNADA, NKC };                       // treinta y una, duples, medias, otro juego con pares, 32 o 40 sin pares, otro juego sin pares, dos reyes, otro par y nada
static float CC[NKC] = {.80f, .80f, .50f, .42f, .22f, .08f, .04f, .025f, .01f}, CM31 = .055f, CS[4] = {1.1f, 1.2f, -.9f, .5f}, CR[3] = {.8f, 1.15f, .6f}; // cuánto se corta con cada cosa; la mano con treinta y una; lo que cambia con el sitio y con los mus que van, en escala logística
EN int claseCorte(const Tablas &T, int h) { const int j = T.j[h], v = T.pv[h]; return j == 8 ? K31 : v == 3 ? KDUP : v == 2 ? KMED : j && v ? KJP : j >= 6 ? KJ2 : j ? KJ : T.cnt[h][7] >= 2 ? KRR : v ? KPAR : KNADA; }
// p: sitio (-1 en la primera mano de la partida, en la que aún no hay mano); r: mus que van
EN float costCorte(const Tablas &T, int h, int p, int r) { const int k = claseCorte(T, h); const bool m = p == 0 && k == K31; const float c = m ? CM31 : CC[k], l = logf_(c / (1 - c)) + (m || p < 0 ? 0 : CS[p]) - (r ? CR[r - 1] : 0); return 1 / (1 + expf_(-l)); }
// Costumbre al descartar (sin normalizar). También ajustada a Ludoteka: cuántas cartas pide cada uno y con cuántos reyes y ases se queda tras cada mus
static float DR = .08f, DA2 = 1, DA = .10f, DAA = 2.5f, DC[2] = {.8f, .3f}, DS[2] = {.6f, 1}, DP = 1, DB = .09f; // tirar un rey; guardar un as con dos reyes, uno suelto y cada uno de más; tirar un caballo y guardar una sota, sin rey y con rey; guardar una pareja baja y una carta baja
EN float costDescarte(const u8 *K, const u8 *c) {
  float w = 1; const int R = c[7], kr = K[7]; for (int i = kr; i < (R > 3 ? 3 : R); i++) w *= DR;   // los reyes no se tiran
  for (int i = 0; i < K[0]; i++) w *= i ? DAA : kr >= 2 ? DA2 : DA;                  // los ases, casi siempre: se guarda uno con dos reyes, para la 31, y a veces la pareja
  for (int i = 0; i < c[6]; i++) w *= i < K[6] ? 1 : DC[kr > 0]; for (int i = 0; i < c[5]; i++) w *= i < K[5] ? DS[kr > 0] : 1; // el caballo cuesta tirarlo; la sota, menos
  for (int r = 1; r < 5; r++) if (K[r]) { w *= K[r] >= 2 ? DP : DB; if (K[r] == 3) w *= 2; } return w; }
}
