// Mus GTO · el modelo al lado de las partidas reales. Resuelve un tanteo, juega manos con cartas de verdad hasta que alguien corta y cuenta lo mismo que publica Ludoteka:
// cada cuánto hay mus, quién corta cuando la mano lleva treinta y una, cuántas cartas se cambian y qué se lleva después.
// Uso: ./contrasta carpeta_resultados salida.json [a b] [manos]
#include "corrige.hpp"
using namespace mus;
static Tablas T; static Descartes D; static Lance L; static Mesa A; static Modelo M; static float W[1600];
int main(int argc, char **argv) {
  const int a = argc > 4 ? atoi(argv[3]) : 0, b = argc > 4 ? atoi(argv[4]) : 0, N = argc > 5 ? atoi(argv[5]) : 6000000; T.init(); D.init(T); FILE *f = fopen((std::string(argv[1]) + "/W.txt").c_str(), "r"); for (int i = 0; i < 1600; i++) if (fscanf(f, "%f", W + i) != 1) return 1; fclose(f);
  M.J.it0 = 40; M.J.it1 = 16; M.J.vueltas = 6; M.init(T, D, L, A); M.pon(a, b, W); M.resuelve(false, false); Azar g(31); auto S = std::make_unique<Simulador>(M);
  double hay[4] = {0}, mus[4] = {0}, tira[3][5] = {{0}}, m31[4] = {0}, t31 = 0, corta[4] = {0}, re[4][5] = {{0}}, pa[4][4] = {{0}}, ju[4][4] = {{0}};
  for (int i = 0; i < N; i++) { S->baraja(g); for (int p = 0; p < 4; p++) { for (int k = 0; k < 4; k++) S->m[p][k] = S->mazo[--S->nm]; S->h[p] = S->ident(S->m[p]); } S->nueva = false; S->e = 0;
    for (int r = 0; r < 4; r++) { hay[r]++; for (int p = 0; p < 4; p++) { const int h = S->h[p]; re[r][T.cnt[h][7]]++; pa[r][T.pv[h]]++; ju[r][!T.j[h] ? 0 : T.j[h] == 8 ? 3 : T.j[h] == 7 ? 2 : 1]++; }
      int c = -1; for (int t = 0; t < 4 && c < 0; t++) { const int p = ORDEN[t]; if (g.u() >= M.mu[S->e][p][S->h[p]]) c = p; } if (!r) { if (c >= 0) corta[c]++; if (T.j[S->h[0]] == 8) { t31++; if (c >= 0) m31[c]++; } } if (c >= 0) break;
      mus[r]++; const int n0 = S->nm; int ped = 0; for (int p = 0; p < 4; p++) { S->descarta(p, S->elige(S->e, p, g), g); int k0 = 0; for (int k = 0; k < 4; k++) k0 += S->m[p][k] < 0; if (r < 3) tira[r][k0]++; ped += k0; }
      for (int p = 0; p < 4; p++) for (int k = 0; k < 4; k++) if (S->m[p][k] < 0) S->m[p][k] = S->roba(g); for (int p = 0; p < 4; p++) S->h[p] = S->ident(S->m[p]); S->e = destino(S->e, n0, ped); } }
  f = fopen(argv[2], "w"); fprintf(f, "{\"tanteo\":[%d,%d],\"manos\":%d,\"mus\":[%.2f,%.2f,%.2f],", a, b, N, 100 * mus[0] / hay[0], 100 * mus[1] / hay[1], 100 * mus[2] / hay[2]); fprintf(f, "\"mano31\":{\"mano\":%.2f,\"companero\":%.2f,\"rival\":%.2f,\"nadie\":%.2f},", 100 * m31[0] / t31, 100 * m31[2] / t31, 100 * (m31[1] + m31[3]) / t31, 100 * (1 - (m31[0] + m31[1] + m31[2] + m31[3]) / t31));
  fprintf(f, "\"corta\":[%.2f,%.2f,%.2f,%.2f],\"tira\":[", 100 * corta[0] / N, 100 * corta[1] / N, 100 * corta[2] / N, 100 * corta[3] / N); for (int r = 0; r < 3; r++) { fprintf(f, "%s[", r ? "," : ""); for (int k = 4; k > 0; k--) fprintf(f, "%.2f%s", 25 * tira[r][k] / std::max(1., mus[r]), k > 1 ? "," : "]"); }
  const auto saca = [&](const char *n, double *x, int k) { fprintf(f, "],\"%s\":[", n); for (int r = 0; r < 4; r++) { fprintf(f, "%s[", r ? "," : ""); for (int i = 0; i < k; i++) fprintf(f, "%.2f%s", 25 * x[r * k + i] / hay[r], i < k - 1 ? "," : "]"); } }; saca("reyes", &re[0][0], 5); saca("pares", &pa[0][0], 4); saca("juego", &ju[0][0], 4); fprintf(f, "]}\n"); fclose(f);
}
