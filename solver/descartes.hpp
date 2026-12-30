// Mus GTO · descartes. Qué se puede guardar, qué puede salir del mazo y la costumbre de la mesa al cortar y al tirar cartas.
#pragma once
#include "nucleo.hpp"
namespace mus {
static const int NK = 165, NP[5] = {0, 8, 36, 120, 330}, PI[5] = {0, 0, 8, 44, 164}; // juegos de 0 a 3 cartas que se pueden guardar; pedidas posibles de 1 a 4 cartas
struct Descartes {
  u8 pq[494][8], cu[NK][8], tam[NK], nde[NH]; i16 ini[NK], sale[3600], de[NH][15]; int nk, ns; // pq: lo que puede salir; cu: lo que se guarda; sale: mano que queda; de: qué puede guardar cada mano
  void saca(int n, int r, u8 *q, int &i) { if (!n) { for (int k = 0; k < 8; k++) pq[i][k] = q[k]; i++; return; } for (int k = r; k < 8; k++) { q[k]++; saca(n - 1, k, q, i); q[k]--; } }
  void guarda(int n, int r, u8 *q, const Tablas &T) {
    if (!n) { int t = 0; for (int k = 0; k < 8; k++) { cu[nk][k] = q[k]; t += q[k]; } tam[nk] = t; ini[nk] = ns; const int m = 4 - t; for (int i = 0; i < NP[m]; i++) { int c[4], x = 0; for (int k = 7; k >= 0; k--) for (int j = 0; j < q[k] + pq[PI[m] + i][k]; j++) c[x++] = k; sale[ns++] = T.id[c[0] * 512 + c[1] * 64 + c[2] * 8 + c[3]]; } nk++; return; }
    for (int k = r; k < 8; k++) { q[k]++; guarda(n - 1, k, q, T); q[k]--; } }
  void init(const Tablas &T) {
    u8 q[8] = {0}; int i = 0; for (int n = 1; n <= 4; n++) saca(n, 0, q, i); nk = ns = 0; for (int n = 0; n < 4; n++) guarda(n, 0, q, T);
    for (int h = 0; h < NH; h++) { nde[h] = 0; for (int k = 0; k < NK; k++) { bool ok = true; for (int r = 0; r < 8; r++) ok &= cu[k][r] <= T.cnt[h][r]; if (ok) de[h][nde[h]++] = k; } }
  }
  // prob. de cada pedida posible con mi mano a la vista: cada carta que no veo sigue en el mazo con una prob. que depende de su valor
  void salen(const Tablas &T, const float *mazo, int h, float *pr) const {
    float c[8][5]; for (int k = 0; k < 8; k++) { const float f = mazo[k] / CNT[k]; float z = 1; for (int n = 0; n < 5; n++) { c[k][n] = comb(CNT[k] - T.cnt[h][k], n) * z; z *= f; } }
    for (int n = 1; n <= 4; n++) { float z = 0; for (int i = PI[n]; i < PI[n] + NP[n]; i++) { float y = 1; for (int k = 0; k < 8; k++) if (pq[i][k]) y *= c[k][pq[i][k]]; pr[i] = y; z += y; } for (int i = PI[n]; i < PI[n] + NP[n]; i++) pr[i] /= z; } }
};
// Costumbre al cortar: lo que recomiendan los manuales y se ve en las mesas, sin mirar posición ni marcador
EN float costCorte(const Tablas &T, int h) { const int j = T.j[h], v = T.pv[h], r = T.cnt[h][7]; return v == 3 || j == 8 ? .80f : v == 2 ? .50f : j && v ? .40f : j >= 6 ? .20f : j ? .08f : r >= 2 ? .04f : v ? .025f : .01f; }
// Costumbre al descartar (sin normalizar)
EN float costDescarte(const u8 *K, const u8 *c) {
  float w = 1; const int R = c[7], kr = K[7]; for (int i = kr; i < (R > 3 ? 3 : R); i++) w *= .04f;   // los reyes no se tiran
  for (int i = 0; i < K[0]; i++) w *= kr >= 2 && i == 0 ? .8f : .25f;                // los ases, sí: solo se guarda uno con dos reyes, para la 31
  for (int i = 0; i < c[6]; i++) w *= i < K[6] ? 1 : .6f; for (int i = 0; i < c[5]; i++) w *= i < K[5] ? .7f : 1; // el caballo cuesta tirarlo; la sota, menos
  for (int r = 1; r < 5; r++) if (K[r]) { w *= K[r] >= 2 ? .4f : .12f; if (K[r] == 3) w *= 2; } return w; }
}
