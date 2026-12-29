// Fuerza de cada mano por lance: probabilidad de que tu pareja gane cada lance contra manos al azar. Salida: uint8 [pos][mano][grande, chica, pares, juego o punto]
// y probabilidades de la mesa (cuántas veces hay pares en las dos parejas, juego, punto...)
#include "solver.hpp"
int main(int argc, char **argv) {
  size_t N = atof(argv[2]); RNG g(99); std::vector<uint8_t> out(4 * NH * 4); Lance ln[4];
  for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { size_t c[4] = {0}, n[4] = {0};
    for (size_t i = 0; i < N; i++) { uint8_t dk[36]; memcpy(dk, T.deck[h], 36); int m = 36, hh[4]; for (int k = 0; k < 4; k++) { if (k == p) { hh[k] = h; continue; } int id = 0; for (int x = 0; x < 4; x++) { int y = g.below(m); id = id * 8 + dk[y]; dk[y] = dk[--m]; } hh[k] = T.id[id]; }
      setupLances(hh, ln); for (int L = 0; L < 4; L++) if (ln[L].w >= 0) { n[L]++; c[L] += ln[L].w == (p & 1); } }
    for (int L = 0; L < 4; L++) out[(p * NH + h) * 4 + L] = n[L] ? (uint8_t)std::lround(250.0 * c[L] / n[L]) : 0; }
  FILE *f = fopen(argv[1], "wb"); fwrite(out.data(), 1, out.size(), f); fclose(f);
  double pp2 = 0, pp1 = 0, pp0 = 0, j2 = 0, j1 = 0, j0 = 0, m31 = 0; size_t M = 6000000; // mesa
  for (size_t i = 0; i < M; i++) { uint8_t dk[40]; int m = 0; for (int r = 0; r < 8; r++) for (int k = 0; k < CNT[r]; k++) dk[m++] = r; int hh[4]; for (int k = 0; k < 4; k++) { int id = 0; for (int x = 0; x < 4; x++) { int y = g.below(m); id = id * 8 + dk[y]; dk[y] = dk[--m]; } hh[k] = T.id[id]; } setupLances(hh, ln);
    if (ln[2].w < 0) pp0++; else if (ln[2].bet) pp2++; else pp1++; if (ln[3].L == LT) j0++; else if (ln[3].bet) j2++; else j1++; bool x = false; for (int k = 0; k < 4; k++) x |= T.j[hh[k]] == 8; m31 += x; }
  printf("{\"pares2\":%.4f,\"pares1\":%.4f,\"pares0\":%.4f,\"juego2\":%.4f,\"juego1\":%.4f,\"punto\":%.4f,\"alguien31\":%.4f}\n", pp2 / M, pp1 / M, pp0 / M, j2 / M, j1 / M, j0 / M, m31 / M);
}
