// Solución del lance de juego entre la mano y un rival, los dos con juego, con envites de 2 y cinco más. La comprueba Lean con todas las cartas contadas.
#include "nucleo.hpp"
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <initializer_list>
using namespace mus;
static Tablas T; static Lance L;
int main(int argc, char **argv) {
  const float u = .016f; T.init(); L.T = &T; L.L = LJ; L.nk = L.n = 8; L.ms = 1; L.R = (float *)calloc(MXR * MC, 4); i16 z[1] = {2}, s[1] = {5}; L.A.monta(3, 1, z, 1, s, 1);
  if (argc > 3) L.A.costumbre(COST, LJ, 40); else L.A.suelto(-1); // COSTUMBRE: con un tercer argumento, la de la mesa; si no, ninguna
  for (int j = 0; j < 4; j++) for (int g = 0; g < NG; g++) { float t = 0; for (int k = 0; k < 8; k++) L.B[j][g][k] = 0; for (int h = 0; h < NH; h++) if (T.cl[LJ][h] >= 0) { const float w = T.prob[h] * T.wg[LJ][g][h]; L.B[j][g][T.cl[LJ][h]] += w; t += w; } for (int k = 0; k < 8; k++) L.B[j][g][k] /= t; }
  for (int q = 0; q < 4; q++) for (int k = 0; k < 8; k++) { const int v = k ? 2 : 3; float b = 0, bv = 0, t = 0; for (int j = 0; j < 8; j++) { const float x = L.B[0][T.gr[LJ][k]][j]; t += x * (j ? 2 : 3); if (j < k || (j == k && q)) { b += x; bv += x * (j ? 2 : 3); } } const float r = b > 0 ? bv / b : 2; for (int st = 0; st <= 40; st++) { L.Un[q][0][st][k] = .5f + u * (st + v); L.Un[q][1][st][k] = .5f - u * (st + r); L.Ud[q][0][st][k] = .5f + u * (st + v); L.Ud[q][1][st][k] = .5f - u * (st + t); } }
  // órdago: 31 tantos arriba o abajo = ganar o perder el juego
  // media de las estrategias, con el peso de llegar a cada decisión
  L.b0 = .3f; L.bc = 3; L.reloj = 0; L.empieza(); L.lam = atof(argv[1]) * u; const int IT = atoi(argv[2]); static double S[MXR][8]; for (int e = 0; e < IT; e++) { L.aprende(1); const double w = e < IT / 10 ? 0 : 1; for (int x = 0; x < L.A.nn; x++) { const Nodo &N = L.A.N[x]; for (int a = 0; a < N.na; a++) for (int k = 0; k < 8; k++) S[N.r0 + a][k] += w * L.pi[N.r0 + a][k]; } }
  for (int x = 0; x < L.A.nn; x++) { const Nodo &N = L.A.N[x]; for (int k = 0; k < 8; k++) { double t = 0; for (int a = 0; a < N.na; a++) t += S[N.r0 + a][k]; if (t > 1e-6 * IT) for (int a = 0; a < N.na; a++) L.sig[N.r0 + a][k] = S[N.r0 + a][k] / t; } }
  for (int x = 0; x < L.A.nn; x++) { const Nodo &N = L.A.N[x]; printf("nodo %d pl %d tipo %d si %d no %d base %d hijos", x, N.pl, N.tipo, N.si, N.no, N.base); for (int a = 0; a < N.na; a++) printf(" %d:%d", N.cant[a], N.hijo[a]); printf("\n"); for (int k = 0; k < 8; k++) { for (int a = 0; a < N.na; a++) printf("%.6f ", L.sig[N.r0 + a][k]); printf("\n"); } }
}
