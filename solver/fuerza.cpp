// Fuerza de cada mano por lance: probabilidad de que tu pareja lo gane contra manos al azar. Uso: ./fuerza salida.bin [manos por caso]
// Escribe un byte (0 a 250) por sitio, mano y lance: grande, chica, pares, y juego o punto. Después imprime cuántas veces hay pares, juego o punto en la mesa.
#include "simula.hpp"
using namespace mus;
static Tablas T;
// quién se lleva cada lance: 0 la pareja mano, 1 la otra, -1 nadie. Con «dos», también si se enfrentan las dos parejas
static void lances(const int *h, int *gana, bool *dos) {
  bool juego = false; for (int k = 0; k < 4; k++) juego |= T.j[h[k]] > 0;
  for (int l = 0; l < 4; l++) { const int L = l == 3 && !juego ? LT : l; int mejor = 1 << 20, g = -1; bool hay[2] = {false, false}; for (int k = 0; k < 4; k++) { const int c = L == LG ? 4095 - T.g[h[k]] : L == LC ? 4095 - T.ch[h[k]] : T.cl[L][h[k]]; if (L > LC && c < 0) continue; hay[k & 1] = true; if (c < mejor) { mejor = c; g = k & 1; } } gana[l] = g; if (dos) dos[l] = hay[0] && hay[1]; }
}
int main(int argc, char **argv) {
  const int N = argc > 2 ? atoi(argv[2]) : 40000; T.init(); Azar g(99); std::vector<u8> out(4 * NH * 4); int gana[4];
  const auto saca = [&](int *d, int &m) { int r[4]; for (int &x : r) { const int y = g.n(m); x = d[y]; d[y] = d[--m]; } std::sort(r, r + 4, std::greater<int>()); return (int)T.id[r[0] * 512 + r[1] * 64 + r[2] * 8 + r[3]]; };
  for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { int c[4] = {0}, n[4] = {0}, b[40], nb = 0; for (int r = 0; r < 8; r++) for (int k = T.cnt[h][r]; k < CNT[r]; k++) b[nb++] = r;
    for (int i = 0; i < N; i++) { int d[40], m = nb, x[4]; memcpy(d, b, sizeof d); for (int k = 0; k < 4; k++) x[k] = k == p ? h : saca(d, m); lances(x, gana, nullptr); for (int l = 0; l < 4; l++) if (gana[l] >= 0) { n[l]++; c[l] += gana[l] == (p & 1); } }
    for (int l = 0; l < 4; l++) out[(p * NH + h) * 4 + l] = n[l] ? (u8)std::lround(250.0 * c[l] / n[l]) : 0; }
  FILE *f = fopen(argv[1], "wb"); fwrite(out.data(), 1, out.size(), f); fclose(f);
  double pp[3] = {0}, jj[3] = {0}, una = 0; const int M = 6000000; bool dos[4]; for (int i = 0; i < M; i++) { int d[40], m = 0, x[4]; for (int r = 0; r < 8; r++) for (int k = 0; k < CNT[r]; k++) d[m++] = r; bool y = false, j = false; for (int k = 0; k < 4; k++) { x[k] = saca(d, m); y |= T.j[x[k]] == 8; j |= T.j[x[k]] > 0; } lances(x, gana, dos); pp[gana[2] < 0 ? 0 : dos[2] ? 2 : 1]++; jj[!j ? 0 : dos[3] ? 2 : 1]++; una += y; }
  printf("{\"pares2\":%.4f,\"pares1\":%.4f,\"pares0\":%.4f,\"juego2\":%.4f,\"juego1\":%.4f,\"punto\":%.4f,\"alguien31\":%.4f}\n", pp[2] / M, pp[1] / M, pp[0] / M, jj[2] / M, jj[1] / M, jj[0] / M, una / M);
}
