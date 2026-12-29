// Resuelve la rejilla de marcadores de 39-39 hacia atrás. Uso: ./main salida [escala]
#include "solver.hpp"
#include <chrono>
#include <map>
#include <sys/stat.h>
static double now() { static auto t0 = std::chrono::steady_clock::now(); return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); }
static const std::vector<int> G = {0, 10, 20, 27, 32, 34, 36, 37, 38, 39};
static const int NG = 10;
static std::vector<double> W0(1600), W(1600);
static double res[NG][NG]; static bool done[NG][NG];

static void rebuild() {                                 // W = base + residuo interpolado entre los marcadores resueltos
  double r[NG][NG];
  for (int i = NG - 1; i >= 0; i--) for (int j = NG - 1; j >= 0; j--) { if (done[i][j]) { r[i][j] = res[i][j]; continue; }
    double t = 0; int n = 0; if (i + 1 < NG) t += r[i + 1][j], n++; if (j + 1 < NG) t += r[i][j + 1], n++; r[i][j] = n ? t / n : 0; }
  for (int x = 0; x < 40; x++) for (int y = 0; y < 40; y++) {
    int i = 0, j = 0; while (i + 1 < NG && G[i + 1] <= x) i++; while (j + 1 < NG && G[j + 1] <= y) j++;
    double u = i + 1 < NG ? (x - G[i]) / (double)(G[i + 1] - G[i]) : 0, v = j + 1 < NG ? (y - G[j]) / (double)(G[j + 1] - G[j]) : 0; int i2 = std::min(i + 1, NG - 1), j2 = std::min(j + 1, NG - 1);
    double z = W0[x * 40 + y] + (1 - u) * (1 - v) * r[i][j] + u * (1 - v) * r[i2][j] + (1 - u) * v * r[i][j2] + u * v * r[i2][j2];
    W[x * 40 + y] = std::min(0.9995, std::max(0.0005, z)); }
}
static void save(const std::string &fn, State &S, const Acc &ev, double w, const std::vector<double> &st) {
  FILE *f = fopen(fn.c_str(), "wb"); auto wr = [&](double x) { float y = (float)x; fwrite(&y, 4, 1, f); };
  wr(S.a); wr(S.b); wr(w); wr((double)st.size()); for (double x : st) wr(x);
  for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { size_t I = (size_t)p * NH + h; double n = std::max(1.0, ev.n[I]); float s[2], s2[2]; S.cutS(0, p, h, true, s); S.cutS(1, p, h, true, s2);
    double d = ev.dif[I] / n; wr(ev.cut[I] / n); wr(ev.dl[I] / n); wr(ev.ca[I] / n); wr(ev.all[I] / n); wr(S.V2[I]); wr(s[0]); wr(s2[0]); wr(std::sqrt(std::max(0.0, ev.dif2[I] / n - d * d) / n)); }
  fclose(f);
}
static void saveBets(const std::string &fn, const Bets &b) { std::vector<float> x(b.d.begin(), b.d.end()); FILE *f = fopen(fn.c_str(), "wb"); fwrite(x.data(), 4, x.size(), f); fclose(f); }
static std::vector<double> stats(State &S, int N, std::vector<Out> *keep = nullptr) { // simulación de manos completas con la estrategia media
  RNG g(4711 + S.a * 41 + S.b); Playout P; P.st = &S.st; P.rng = &g; P.Wn = S.Wn; P.A0 = S.a; P.B0 = S.b; P.q = 0;
  double c[4] = {0}, first = 0, val = 0, val2 = 0, ord = 0, over = 0, da = 0, db = 0, env = 0; int nn = 0;
  for (int i = 0; i < N; i++) { Out o; int r, cu; S.hand(P, o, &r, &cu); if (r == 0) { first++; c[cu]++; } int a = S.a, b = S.b, k = tally(o.ln, o.cd, a, b); double v = k >= 0 ? k : S.Wn[a][b]; val += v; val2 += v * v; bool od = false, en = false; for (int L = 0; L < 4; L++) { if (o.cd[L] == ORD) od = true; if (o.cd[L] != PASO) en = true; if (od) break; } ord += od; env += en; over += k >= 0; if (!od && k < 0) { da += a - S.a; db += b - S.b; nn++; } if (keep) keep->push_back(o); }
  double m = val / N; return {m, std::sqrt((val2 / N - m * m) / N), first / N, c[0] / N, c[1] / N, c[2] / N, c[3] / N, ord / N, over / N, nn ? da / nn : 0, nn ? db / nn : 0, env / N};
}
static void train(State &S, int E, size_t n, bool warm, uint64_t seed, bool updW, int gi, int gj) {
  for (int e = 0; e < E; e++) {
    Acc ac; S.runPasses(n, n / 2, n * 3 / 10, n / 2, seed + e, true, false, ac, 2);
    S.updV2(ac, warm ? (e == 0 ? .6f : .4f) : (e < 3 ? 1.f : .35f)); S.discards();
    if (updW) { double w = S.winProb(ac); int q = S.a * 40 + S.b; double old = done[gi][gj] ? W0[q] + res[gi][gj] : w; res[gi][gj] = (done[gi][gj] ? .5 * old + .5 * w : w) - W0[q]; done[gi][gj] = true; rebuild(); S.setW(W.data()); }
    float k = (e + 1.f) / (e + 2.f); S.discount(k, k * k); if (e == (warm ? 0 : E / 4)) S.resetAvg();
  }
}
static double evaluate(State &S, size_t n, Acc &ev, uint64_t seed, Bets *bets) {
  std::vector<float> acc(4 * NH, 0); int B = 3;
  for (int k = 0; k < B; k++) { Acc ac; S.runPasses(0, 0, 0, n, seed + 50 + k, false, true, ac, 2); S.updV2(ac, k == 0 ? .75f : 1.f / (k + 1.5f)); S.discards(); }
  S.runPasses(n * 3 / 2, n, n * 2, 0, seed + 60, false, true, ev, 2, bets); return S.winProb(ev);
}
int main(int argc, char **argv) {
  std::string out = argv[1]; double sc = argc > 2 ? atof(argv[2]) : 1; size_t N = (size_t)(1e6 * sc); mkdir(out.c_str(), 0755); now(); setbuf(stdout, nullptr);
  for (int x = 0; x < 40; x++) for (int y = 0; y < 40; y++) { double u = 40 - x, v = 40 - y; W[x * 40 + y] = 1 / (1 + std::exp(-(v - u) / (0.8 * std::sqrt(u + v) + 1.0))); }
  bool haybase = false; { FILE *f = fopen((out + "/W0.bas").c_str(), "rb"); if (f) { haybase = fread(W.data(), 8, 1600, f) == 1600; fclose(f); } } // la base se guarda para poder reanudar
  if (!haybase) { // base: programación dinámica con los desenlaces de las estrategias de 0-0 y 20-20
    auto S = std::make_unique<State>(); 
    for (int it = 0; it < 3; it++) { S->a = S->b = it == 1 ? 20 : 0; S->setW(W.data()); train(*S, it ? 6 : 12, N, it > 0, 100 * it + 1, false, 0, 0); std::vector<Out> o; auto s = stats(*S, 200000, &o);
      for (int t = 78; t >= 0; t--) for (int x = std::max(0, t - 39); x <= std::min(39, t); x++) { int y = t - x; double z = 0; for (auto &q : o) { int u = x, v = y; int k = tally(q.ln, q.cd, u, v); z += k >= 0 ? k : 1 - W[v * 40 + u]; } W[x * 40 + y] = z / o.size(); }
      printf("base it%d t=%.0f W00=%.4f W(20,20)=%.4f W(35,35)=%.4f ordago %.3f tantos %.2f/%.2f\n", it, now(), W[0], W[820], W[1435], s[7], s[9], s[10]); }
    FILE *f = fopen((out + "/W0.bas").c_str(), "wb"); fwrite(W.data(), 8, 1600, f); fclose(f); }
  W0 = W;
  memset(done, 0, sizeof done); int prev = 0;
  for (int i = 0; i < NG; i++) for (int j = 0; j < NG; j++) { FILE *f = fopen((out + "/s_" + std::to_string(G[i]) + "_" + std::to_string(G[j]) + ".bin").c_str(), "rb"); if (!f) continue; float x[3]; if (fread(x, 4, 3, f) == 3) { res[i][j] = x[2] - W0[G[i] * 40 + G[j]]; done[i][j] = true; prev++; } fclose(f); }
  printf("ya resueltos: %d\n", prev);
  std::vector<std::pair<int, int>> ord; for (int i = 0; i < NG; i++) for (int j = 0; j < NG; j++) ord.push_back({i, j});
  std::sort(ord.begin(), ord.end(), [](auto x, auto y) { int s = G[x.first] + G[x.second], t = G[y.first] + G[y.second]; return s != t ? s > t : abs(G[x.first] - G[x.second]) < abs(G[y.first] - G[y.second]) || (abs(G[x.first] - G[x.second]) == abs(G[y.first] - G[y.second]) && x.first > y.first); });
  struct Keep { std::vector<float> A, CR, V2, V3; int uses = 0; }; std::map<std::pair<int, int>, Keep> mem;
  auto S = std::make_unique<State>(); int cnt = 0;
  auto io = [](FILE *f, std::vector<float> &v, bool rd) { return (rd ? fread(v.data(), 4, v.size(), f) : fwrite(v.data(), 4, v.size(), f)) == v.size(); };
  for (int s = 0; s < 2; s++) { FILE *f = fopen((out + "/tibio" + std::to_string(s) + ".tmp").c_str(), "rb"); if (!f) continue; int ij[2]; Keep k; k.A = S->st.A; k.CR = S->st.CR; k.V2 = S->V2; k.V3 = S->V3; if (fread(ij, 4, 2, f) == 2 && io(f, k.A, true) && io(f, k.CR, true) && io(f, k.V2, true) && io(f, k.V3, true)) { mem[{ij[0], ij[1]}] = std::move(k); printf("arranque desde %d-%d\n", G[ij[0]], G[ij[1]]); } fclose(f); }
  for (auto [i, j] : ord) {
    if (done[i][j]) continue;
    if (getenv("RAPIDO") && cnt >= 3) break;
    S->a = G[i]; S->b = G[j]; rebuild(); S->setW(W.data()); double wg = W[S->a * 40 + S->b];
    std::pair<int, int> nb{-1, -1}; int bd = 999; for (auto &kv : mem) { auto c = kv.first; int d = abs(G[c.first] - G[i]) + abs(G[c.second] - G[j]); if (d < bd) { bd = d; nb = c; } }
    bool warm = nb.first >= 0;
    // se parte del marcador resuelto más cercano; W es de la pareja mano, así que para la otra la corrección va al revés
    if (warm) { auto &m = mem[nb]; S->st.A = m.A; S->st.CR = m.CR; std::fill(S->st.CS.begin(), S->st.CS.end(), 0.f); double dw = wg - (W0[G[nb.first] * 40 + G[nb.second]] + res[nb.first][nb.second]); for (size_t k = 0; k < S->V2.size(); k++) { const double d = (k / NH & 1) ? -dw : dw; S->V2[k] = std::min(.999, std::max(.001, m.V2[k] + d)); S->V3[k] = std::min(.999, std::max(.001, m.V3[k] + d)); } S->discount(.12f, 0.f); S->discards(); }
    else { std::fill(S->st.A.begin(), S->st.A.end(), 0.f); std::fill(S->st.CR.begin(), S->st.CR.end(), 0.f); std::fill(S->st.CS.begin(), S->st.CS.end(), 0.f); std::fill(S->V2.begin(), S->V2.end(), .5f); S->V3 = S->V2; S->discards(); }
    bool near = std::max(S->a, S->b) >= 30, lop = abs(S->a - S->b) >= 14; // con mucha diferencia basta menos precisión
    train(*S, warm ? (lop ? 4 : 5) : 16, lop ? N * 6 / 10 : N, warm, 1000 + cnt * 100, true, i, j);
    Acc ev; Bets bets; double w = evaluate(*S, lop ? N * 6 / 10 : near ? N * 12 / 10 : N, ev, 1000 + cnt * 100, &bets); saveBets(out + "/b_" + std::to_string(S->a) + "_" + std::to_string(S->b) + ".bin", bets); res[i][j] = w - W0[S->a * 40 + S->b]; done[i][j] = true; rebuild(); S->setW(W.data());
    auto st = stats(*S, 200000); save(out + "/s_" + std::to_string(S->a) + "_" + std::to_string(S->b) + ".bin", *S, ev, w, st);
    auto &m = mem[{i, j}]; m.A = S->st.A; m.CR = S->st.CR; m.V2 = S->V2; m.V3 = S->V3;
    { std::string t = out + "/tibio" + std::to_string(cnt & 1) + ".tmp"; FILE *f = fopen(t.c_str(), "wb"); int ij[2] = {i, j}; fwrite(ij, 4, 2, f); io(f, m.A, false); io(f, m.CR, false); io(f, m.V2, false); io(f, m.V3, false); fclose(f); }
    if (mem.size() > 24) { auto far = mem.begin(); int bf = -1; for (auto it = mem.begin(); it != mem.end(); ++it) { int s = G[it->first.first] + G[it->first.second]; if (s > bf) { bf = s; far = it; } } mem.erase(far); }
    cnt++; printf("%3d %2d-%2d W=%.4f (sim %.4f±%.4f, base %.4f) corte %.2f %.2f %.2f %.2f sinmus %.2f ordago %.3f fin %.2f t=%.0f\n", cnt, S->a, S->b, w, st[0], st[1], W0[S->a * 40 + S->b], st[3], st[4], st[5], st[6], st[2], st[7], st[8], now());
  }
  { FILE *f = fopen((out + "/W.txt").c_str(), "w"); for (int x = 0; x < 40; x++) { for (int y = 0; y < 40; y++) fprintf(f, "%.5f ", W[x * 40 + y]); fprintf(f, "\n"); } fclose(f); }
  // primera mano de la partida: es mano quien corta (art. 6)
  S->corrido = true; S->a = S->b = 0; S->setW(W.data()); S->discount(.05f, 0.f); train(*S, 14, N, false, 90001, false, 0, 0); Acc ev; Bets bets; double w = evaluate(*S, 2 * N, ev, 90500, &bets); saveBets(out + "/b_corrido.bin", bets); auto st = stats(*S, 200000); save(out + "/corrido.bin", *S, ev, w, st);
  printf("corrido W=%.4f corte %.2f %.2f %.2f %.2f t=%.0f\n", w, st[3], st[4], st[5], st[6], now());
}
