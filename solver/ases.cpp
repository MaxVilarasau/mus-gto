// Mus GTO · la pregunta de los ases. Juega cada descarte muchas veces con cartas de verdad, a 0 iguales, y apunta cuánto se gana y en qué lance.
// Uso: ./ases carpeta_resultados salida.json [manos]
#include "corrige.hpp"
using namespace mus;
static Tablas T; static Descartes D; static Lance L; static Mesa A; static Modelo M; static float W[1600];
static int mano(const char *s) { int c[4]; for (int k = 0; k < 4; k++) c[k] = std::string("14567SCR").find(s[k]); std::sort(c, c + 4, std::greater<int>()); return T.id[c[0] * 512 + c[1] * 64 + c[2] * 8 + c[3]]; }
static int guarda(const std::string &s) { if (s == "nada") return 0; u8 q[8] = {0}; for (char x : s) q[std::string("14567SCR").find(x)]++; for (int k = 0; k < NK; k++) if (!memcmp(q, D.cu[k], 8)) return k; return -1; }
int main(int argc, char **argv) {
  const int N = argc > 3 ? atoi(argv[3]) : 1000000; T.init(); D.init(T); FILE *f = fopen((std::string(argv[1]) + "/W.txt").c_str(), "r"); for (int i = 0; i < 1600; i++) if (fscanf(f, "%f", W + i) != 1) return 1; fclose(f); FILE *o = fopen(argv[2], "w"); fprintf(o, "{");
  const std::vector<std::pair<const char *, std::vector<std::string>>> C = {{"R711", {"R", "R11", "R1"}}, {"7411", {"nada", "11", "1"}}, {"C711", {"C", "11"}}, {"S611", {"S", "11"}}, {"R741", {"R", "R1"}}, {"7741", {"nada", "1"}}, {"C741", {"C", "C74"}}, {"R111", {"R", "111"}}, {"7111", {"nada", "111"}}};
  const char *mesa[] = {"normal", "costumbre", "ciega"}; for (int v = 0; v < 3; v++) { Ajustes J; J.vueltas = 8; if (v) J.lamC = J.lamD = 100; if (v == 2) J.lamE = 100; M = Modelo(); M.J = J; M.init(T, D, L, A); M.pon(0, 0, W); M.resuelve(false, false); const float u = M.esc; auto S = std::make_unique<Simulador>(M); Azar g(11 + v); fprintf(o, "%s\"%s\":{", v ? "," : "", mesa[v]);
    for (size_t c = 0; c < C.size(); c++) { const int h = mano(C[c].first); fprintf(o, "%s\"%s\":[", c ? "," : "", C[c].first); for (int p = 0; p < 4; p++) { double v0 = 0, n0[4] = {0}; fprintf(o, "%s{", p ? "," : ""); for (size_t i = 0; i < C[c].second.size(); i++) { const int K = guarda(C[c].second[i]); double s = 0, net[4] = {0}; const int nn = v ? N / 3 : N; for (int n = 0; n < nn; n++) { double t[4] = {0}; const double x = S->una(g, nullptr, p, h, K, 0, t); if (x < 0) { n--; continue; } s += p & 1 ? 1 - x : x; for (int k = 0; k < 4; k++) net[k] += p & 1 ? -t[k] : t[k]; } s = (s / nn - .5) / u; for (double &x : net) x /= nn; if (!i) { v0 = s; memcpy(n0, net, sizeof net); }
          fprintf(o, "%s\"%s\":[%.3f,%.3f,%.3f,%.3f,%.3f]", i ? "," : "", C[c].second[i].c_str(), i ? s - v0 : s, i ? net[0] - n0[0] : net[0], i ? net[1] - n0[1] : net[1], i ? net[2] - n0[2] : net[2], i ? net[3] - n0[3] : net[3]); } fprintf(o, "}"); } fprintf(o, "]"); } fprintf(o, "}"); fflush(o); }
  fprintf(o, "}\n"); fclose(o);
}
