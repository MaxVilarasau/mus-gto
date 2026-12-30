// Mus GTO · resuelve la rejilla de marcadores, de 39-39 hacia atrás. Uso: ./main salida [base | rejilla | primera]
#include "corrige.hpp"
#include <fcntl.h>
#include <map>
#include <memory>
#include <sys/stat.h>
#include <unistd.h>
using namespace mus;
static const std::vector<int> G = {0, 10, 20, 27, 32, 34, 36, 37, 38, 39}; static const int NQ = 10;
static Tablas T; static Descartes D; static Lance L; static Mesa A; static Modelo M; static std::string out;
static float W[1600], W0[1600]; static double res[NQ][NQ]; static bool listo[NQ][NQ];
static std::string nom(int i, int j) { return out + "/s_" + std::to_string(G[i]) + "_" + std::to_string(G[j]) + ".bin"; }
static void lee() { for (int i = 0; i < NQ; i++) for (int j = 0; j < NQ; j++) { if (listo[i][j]) continue; FILE *f = fopen(nom(i, j).c_str(), "rb"); if (!f) continue; float x[3]; if (fread(x, 4, 3, f) == 3) { res[i][j] = x[2] - W0[G[i] * 40 + G[j]]; listo[i][j] = true; } fclose(f); } }
static void monta() { // W = base + lo que se separan de ella los marcadores ya resueltos
  double r[NQ][NQ]; for (int i = NQ - 1; i >= 0; i--) for (int j = NQ - 1; j >= 0; j--) { if (listo[i][j]) { r[i][j] = res[i][j]; continue; } double t = 0; int n = 0; if (i + 1 < NQ) t += r[i + 1][j], n++; if (j + 1 < NQ) t += r[i][j + 1], n++; r[i][j] = n ? t / n : 0; }
  for (int x = 0; x < 40; x++) for (int y = 0; y < 40; y++) { int i = 0, j = 0; while (i + 1 < NQ && G[i + 1] <= x) i++; while (j + 1 < NQ && G[j + 1] <= y) j++; const double u = i + 1 < NQ ? (x - G[i]) / (double)(G[i + 1] - G[i]) : 0, v = j + 1 < NQ ? (y - G[j]) / (double)(G[j + 1] - G[j]) : 0; const int i2 = std::min(i + 1, NQ - 1), j2 = std::min(j + 1, NQ - 1);
    W[x * 40 + y] = std::min(.9995, std::max(.0005, W0[x * 40 + y] + (1 - u) * (1 - v) * r[i][j] + u * (1 - v) * r[i2][j] + (1 - u) * v * r[i][j2] + u * v * r[i2][j2])); } }
static void leeW(const std::string &fn, float *w) { FILE *f = fopen(fn.c_str(), "r"); for (int i = 0; i < 1600; i++) if (fscanf(f, "%f", w + i) != 1) exit(1); fclose(f); }
static void escribeW(const std::string &fn, const float *w) { FILE *f = fopen(fn.c_str(), "w"); for (int x = 0; x < 40; x++) { for (int y = 0; y < 40; y++) fprintf(f, "%.6f ", w[x * 40 + y]); fprintf(f, "\n"); } fclose(f); }
static void simula(int N, Simulador::Res &R, uint64_t sem) { auto S = std::make_unique<Simulador>(M); Azar g(sem); memset(&R, 0, sizeof R); for (int i = 0; i < N; i++) S->una(g, &R); }
static void guarda(const std::string &fn, double w, const Simulador::Res &R) {
  const std::string t = fn + "." + std::to_string(getpid()); FILE *f = fopen(t.c_str(), "wb"); auto e = [&](double x) { const float y = x; fwrite(&y, 4, 1, f); }; e(M.a); e(M.b); e(w); e(A.M.u); e(M.esc); std::vector<double> s = {M.gana(), R.mus1 / R.n, R.corta[0] / R.n, R.corta[1] / R.n, R.corta[2] / R.n, R.corta[3] / R.n, R.ord / R.n, R.fin / R.n, R.ta / std::max(1., R.n - R.fin), R.tb / std::max(1., R.n - R.fin), R.rondas / R.n}; for (int l = 0; l < 5; l++) s.push_back(R.env[l] / std::max(1., R.hab[l])); while (s.size() < 27) s.push_back(0); for (double x : s) e(x);
  for (int r = 0; r < RO; r++) for (int k = 0; k < 8; k++) e(M.mazo[r][k]); fwrite(M.mu, 4, RO * 4 * NH, f); fwrite(M.EC, 4, RO * 4 * NH, f); fwrite(M.EM, 4, RO * 4 * NH, f); fwrite(M.V2, 4, RO * 4 * NH, f); fclose(f); rename(t.c_str(), fn.c_str()); }
struct Estado { std::vector<std::vector<float>> R; std::vector<float> mu, del; };
static void copia(Estado &e, bool ida) { if (ida) e.R.clear(); int n = 0; for (int r = 0; r < RO; r++) for (int c = 0; c < 4; c++) for (int i = 0; i < NS; i++) { if (ida) e.R.push_back(M.R[r][c][i]); else { M.R[r][c][i] = e.R[n++]; M.hay[r][c][i] = true; M.reloj[r][c][i] = 14; } }
  if (ida) { e.mu.assign(&M.mu[0][0][0], &M.mu[0][0][0] + RO * 4 * NH); e.del.clear(); for (int r = 0; r < RO; r++) for (int p = 0; p < 4; p++) e.del.insert(e.del.end(), M.del[r][p].begin(), M.del[r][p].end()); } else { memcpy(M.mu, e.mu.data(), sizeof M.mu); size_t k = 0; for (int r = 0; r < RO; r++) for (int p = 0; p < 4; p++) { std::copy(e.del.begin() + k, e.del.begin() + k + M.del[r][p].size(), M.del[r][p].begin()); k += M.del[r][p].size(); } } }
int main(int argc, char **argv) {
  out = argv[1]; const std::string que = argc > 2 ? argv[2] : "rejilla"; mkdir(out.c_str(), 0755); T.init(); D.init(T); reloj_(); setbuf(stdout, 0); M.init(T, D, L, A); Simulador::Res R;
  if (que == "base") { // programación dinámica con los desenlaces de manos jugadas a 0-0 y a 20-20
    leeW(argv[3], W0); for (int it = 0; it < 4; it++) { memcpy(W, W0, sizeof W); const int m = it & 1 ? 20 : 0; M.J.vueltas = it ? 5 : 8; M.pon(m, m, W); M.resuelve(it > 0, false); auto S = std::make_unique<Simulador>(M); Azar g(100 + it); struct Ju { Jugado j[4]; i16 h[4]; }; std::vector<Ju> js; for (int i = 0; i < 200000; i++) { S->una(g, nullptr); Ju x; memcpy(x.j, S->uj, sizeof x.j); memcpy(x.h, S->h, sizeof x.h); js.push_back(x); }
      for (int t = 78; t >= 0; t--) for (int x = std::max(0, t - 39); x <= std::min(39, t); x++) { const int y = t - x; double z = 0; for (auto &q : js) { int a = x, b = y; memcpy(S->h, q.h, sizeof q.h); const int k = S->tantea(q.j, a, b); z += k >= 0 ? k : 1 - W0[b * 40 + a]; } W0[x * 40 + y] = z / js.size(); }
      printf("base %d t=%.0f W(0,0) %.4f W(20,20) %.4f W(35,35) %.4f W(10,30) %.4f\n", it, reloj_(), W0[0], W0[820], W0[1435], W0[430]); }
    escribeW(out + "/W0.txt", W0); return 0; }
  leeW(out + "/W0.txt", W0); memset(listo, 0, sizeof listo); memset(res, 0, sizeof res); lee();
  if (que == "primera") { monta(); escribeW(out + "/W.txt", W); M.J.corrido = true; M.J.vueltas = 8; M.pon(0, 0, W); M.resuelve(false, true); corrige(M, 4000000, 8000, R, 5, true); guarda(out + "/corrido.bin", R.v / R.n, R); printf("primera mano: mus %.1f%%, corta %.1f %.1f %.1f %.1f, W de quien habla primero %.4f\n", 100 * R.mus1 / R.n, 100 * R.corta[0] / R.n, 100 * R.corta[1] / R.n, 100 * R.corta[2] / R.n, 100 * R.corta[3] / R.n, M.gana()); return 0; }
  if (que == "uno") { const int a = atoi(argv[3]), b = atoi(argv[4]); monta(); M.J.vueltas = 7; M.pon(a, b, W); M.resuelve(false, false); corrige(M, 2000000, 3000, R, 3, true); guarda(out + "/s_" + std::to_string(a) + "_" + std::to_string(b) + ".bin", R.v / R.n, R); return 0; }
  std::vector<std::pair<int, int>> ord; for (int i = 0; i < NQ; i++) for (int j = 0; j < NQ; j++) ord.push_back({i, j}); std::sort(ord.begin(), ord.end(), [](auto x, auto y) { const int s = G[x.first] + G[x.second], t = G[y.first] + G[y.second]; return s != t ? s > t : std::abs(G[x.first] - G[x.second]) != std::abs(G[y.first] - G[y.second]) ? std::abs(G[x.first] - G[x.second]) < std::abs(G[y.first] - G[y.second]) : x.first > y.first; });
  std::map<std::pair<int, int>, Estado> mem; int cnt = 0;
  for (auto [i, j] : ord) { lee(); if (listo[i][j]) continue; const std::string ll = nom(i, j) + ".mio"; const int fd = open(ll.c_str(), O_CREAT | O_EXCL | O_WRONLY, 0644); if (fd < 0) continue; close(fd); monta(); const double t0 = reloj_(); M.pon(G[i], G[j], W);
    std::pair<int, int> nb{-1, -1}; int bd = 999; for (auto &kv : mem) { const int d = std::abs(G[kv.first.first] - G[i]) + std::abs(G[kv.first.second] - G[j]); if (d < bd) { bd = d; nb = kv.first; } } const bool tibio = nb.first >= 0; if (tibio) copia(mem[nb], false); M.J.vueltas = tibio ? (bd > 12 ? 6 : 5) : 8; M.resuelve(tibio, false);
    copia(mem[{i, j}], true); corrige(M, std::max(G[i], G[j]) >= 30 ? 5000000 : 3000000, 5000, R, 7000 + i * 10 + j, false); const double w = R.v / R.n; guarda(nom(i, j), w, R); unlink(ll.c_str()); res[i][j] = w - W0[G[i] * 40 + G[j]]; listo[i][j] = true; if (mem.size() > 7) { auto far = mem.begin(); int bf = -1; for (auto it = mem.begin(); it != mem.end(); ++it) { const int s = G[it->first.first] + G[it->first.second]; if (s > bf) { bf = s; far = it; } } mem.erase(far); }
    printf("%3d %2d-%2d W %.4f (modelo %.4f, base %.4f) cambio %.3f mus %.0f%% corta %.0f %.0f %.0f %.0f órdago %.1f%% acaba %.0f%% envites %.0f %.0f %.0f %.0f %.0f | %.0f s, t=%.0f\n", ++cnt, G[i], G[j], w, M.gana(), W0[G[i] * 40 + G[j]], M.cambio, 100 * R.mus1 / R.n, 100 * R.corta[0] / R.n, 100 * R.corta[1] / R.n, 100 * R.corta[2] / R.n, 100 * R.corta[3] / R.n, 100 * R.ord / R.n, 100 * R.fin / R.n, 100 * R.env[0] / R.hab[0], 100 * R.env[1] / R.hab[1], 100 * R.env[2] / R.hab[2], 100 * R.env[3] / R.hab[3], 100 * R.env[4] / R.hab[4], reloj_() - t0, reloj_()); }
}
