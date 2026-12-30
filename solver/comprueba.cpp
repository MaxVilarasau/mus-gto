// Mus GTO · cuánto se separan los números publicados de manos nuevas, jugadas con cartas de verdad y que no se usaron para ajustarlos.
// Uso: ./comprueba carpeta_resultados a b [manos por caso]
#include "simula.hpp"
using namespace mus;
static Tablas T; static Descartes D; static Lance L; static Mesa A; static Modelo M; static float W[1600], EC[4][NH], EM[4][NH];
int main(int argc, char **argv) {
  const std::string d = argv[1]; const int a = atoi(argv[2]), b = atoi(argv[3]), N = argc > 4 ? atoi(argv[4]) : 20000; T.init(); D.init(T); FILE *f = fopen((d + "/W.txt").c_str(), "r"); for (int i = 0; i < 1600; i++) if (fscanf(f, "%f", W + i) != 1) return 1; fclose(f);
  f = fopen((d + "/s_" + argv[2] + "_" + argv[3] + ".bin").c_str(), "rb"); std::vector<float> x(32 + 24 + 4 * 3 * 4 * NH); if (fread(x.data(), 4, x.size(), f) != x.size()) return 1; fclose(f); memcpy(EC, &x[56 + 3 * 4 * NH], sizeof EC); memcpy(EM, &x[56 + 2 * 3 * 4 * NH], sizeof EM);
  Ajustes J; J.vueltas = 8; M.J = J; M.init(T, D, L, A); M.pon(a, b, W); M.resuelve(false, false); const float u = M.esc; auto S = std::make_unique<Simulador>(M); Azar g(987654321); double e2 = 0, ru = 0, sg = 0, tc = 0, tn = 0, mal = 0; static double cu[4], cn[4];
  for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { double v[2], s2 = 0; for (int ac = 0; ac < 2; ac++) { double s = 0, q = 0; for (int i = 0; i < N; i++) { const double y = S->una(g, nullptr, p, h, -1, ac); if (y < 0) { i--; continue; } const double z = p & 1 ? 1 - y : y; s += z; q += z * z; } v[ac] = s / N; s2 += (q / N - v[ac] * v[ac]) / N; }
      const double ds = (v[1] - v[0]) / u, dm = (EC[p][h] - EM[p][h]) / u, w = T.prob[h] / 4; e2 += w * (ds - dm) * (ds - dm); ru += w * s2 / u / u; sg += w * (ds - dm); cu[p] += 4 * w * (ds - dm) * (ds - dm); cn[p] += 4 * w * s2 / u / u; if (std::fabs(dm) > .5 && ds * dm < 0) mal += w; tc += w * std::fabs(dm); tn += w; }
  printf("%d-%d: diferencia media %+.3f, típica %.3f tantos (quitado el ruido %.3f). Consejos que cambiarían de signo: %.2f%%. Ventaja media %.2f. Por sitio:", a, b, sg, std::sqrt(std::max(0., e2 - ru)), std::sqrt(ru), 100 * mal, tc); for (int p = 0; p < 4; p++) printf(" %.3f", std::sqrt(std::max(0., cu[p] - cn[p]))); printf("\n");
}
