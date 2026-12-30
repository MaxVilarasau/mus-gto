// Ajuste final con manos jugadas: el modelo supone que los lances son independientes; aquí se mide lo que se separa de la realidad y se corrige.
#pragma once
#include <memory>
#include "simula.hpp"
namespace mus {
struct Corrector {
  const Tablas &T; static const int F = 14; std::vector<std::array<double, F>> x;
  Corrector(const Tablas &t) : T(t), x(NH) { for (int h = 0; h < NH; h++) { double g = 0, c = 0; for (int f = 0; f < NH; f++) { g += T.prob[f] * (T.g[h] > T.g[f] ? 1 : T.g[h] == T.g[f] ? .5 : 0); c += T.prob[f] * (T.ch[h] > T.ch[f] ? 1 : T.ch[h] == T.ch[f] ? .5 : 0); }
      x[h] = {1, (double)T.cnt[h][7], (double)T.cnt[h][0], (double)(T.pv[h] == 1), (double)(T.pv[h] == 2), (double)(T.pv[h] == 3), (double)(T.j[h] > 0), (double)(T.j[h] == 8), g, c, g * g, c * c, (double)(T.cnt[h][7] >= 2), T.j[h] ? 0. : (T.pts[h] - 4) / 26.}; } }
  // medido m, modelo v, varianza del ruido s2 y peso w de cada mano: devuelve el modelo corregido
  void ajusta(const double *m, const double *s2, const double *w, float *v, double *antes = nullptr, double *despues = nullptr, double freno = 0) const { // freno: cuántas manos pesa la sospecha de que el modelo ya acertaba
    double A[F][F + 1]; memset(A, 0, sizeof A); for (int h = 0; h < NH; h++) if (w[h] > 0) for (int i = 0; i < F; i++) { for (int j = 0; j < F; j++) A[i][j] += w[h] * x[h][i] * x[h][j]; A[i][F] += w[h] * x[h][i] * (m[h] - v[h]); } double tr = 0; for (int i = 0; i < F; i++) tr += A[i][i]; for (int i = 0; i < F; i++) A[i][i] += 1e-6 * tr + freno;
    for (int i = 0; i < F; i++) { int p = i; for (int k = i; k < F; k++) if (std::fabs(A[k][i]) > std::fabs(A[p][i])) p = k; std::swap_ranges(A[i], A[i] + F + 1, A[p]); for (int k = 0; k < F; k++) if (k != i) { const double q = A[k][i] / A[i][i]; for (int j = i; j <= F; j++) A[k][j] -= q * A[i][j]; } } double b[F]; for (int i = 0; i < F; i++) b[i] = A[i][F] / A[i][i];
    double r2 = 0, n2 = 0, t = 0, a0 = 0; std::vector<double> f(NH); for (int h = 0; h < NH; h++) { f[h] = 0; for (int i = 0; i < F; i++) f[h] += b[i] * x[h][i]; if (w[h] <= 0) continue; const double d = m[h] - v[h] - f[h]; r2 += w[h] * d * d; n2 += w[h] * s2[h]; a0 += w[h] * (m[h] - v[h]) * (m[h] - v[h]); t += w[h]; } const double se = std::max(0., (r2 - n2) / t); // lo que queda sin explicar, quitado el ruido
    double q2 = 0; for (int h = 0; h < NH; h++) { const double k = w[h] > 0 && se > 0 ? se / (se + s2[h]) : 0; const double n = v[h] + f[h] + k * (m[h] - v[h] - f[h]); if (w[h] > 0) q2 += w[h] * (n - v[h]) * (n - v[h]); v[h] = std::min(1., std::max(0., n)); } if (antes) *antes = std::sqrt(std::max(0., a0 - n2) / t); if (despues) *despues = std::sqrt(q2 / t); }
};
// Acumula lo que pasa de verdad con cada mano, en cada estado y sitio, y corrige con ello la tabla del modelo. Los estados de una misma ronda comparten la corrección, más un ajuste suelto de cada uno
struct Medida {
  std::vector<double> s, q, n; Medida() : s(NE * 4 * NH, 0), q(s), n(s) {} void mete(int e, int p, int h, double y) { const int i = (e * 4 + p) * NH + h; s[i] += y; q[i] += y * y; n[i]++; }
  void corrige(const Corrector &C, float (*V)[4][NH], int e0, int e1, float esc, const char *que, bool habla) const {
    for (int p = 0; p < 4; p++) { double m[NH], s2[NH], w[NH], a, d, vm = 0, vn = 0; float v[NH], v0[NH]; for (int h = 0; h < NH; h++) { double S = 0, Q = 0, N = 0, y = 0; for (int e = e0; e <= e1; e++) { const int i = (e * 4 + p) * NH + h; S += s[i]; Q += q[i]; N += n[i]; y += n[i] * V[e][p][h]; } w[h] = N; m[h] = N ? S / N : 0; v0[h] = v[h] = N ? y / N : V[e0][p][h]; if (N > 30) { vm += Q - N * m[h] * m[h]; vn += N; } }
      if (vn < 3000) { if (habla) printf("  %s %d-%d, sitio %d: pocas manos (%.0f)\n", que, e0, e1, p + 1, vn); continue; } vm /= vn; for (int h = 0; h < NH; h++) s2[h] = w[h] ? vm / w[h] : 1; C.ajusta(m, s2, w, v, &a, &d, vm / (.4 * .4 * esc * esc));
      for (int e = e0; e <= e1; e++) { double r = 0, N = 0; for (int h = 0; h < NH; h++) { const int i = (e * 4 + p) * NH + h; r += s[i] - n[i] * (V[e][p][h] + v[h] - v0[h]); N += n[i]; } const double c = N > 0 ? r / N * (N / (N + vm / (.05 * .05 * esc * esc))) : 0; for (int h = 0; h < NH; h++) V[e][p][h] = std::min(1., std::max(0., V[e][p][h] + v[h] - v0[h] + c)); if (habla && e1 > e0) printf("    estado %d: %+.3f\n", e, c / esc); }
      if (habla) printf("  %s %d-%d, sitio %d (%.0f manos): se separaba %.3f tantos; se corrige %.3f\n", que, e0, e1, p + 1, vn, a / esc, d / esc); } }
};
// Mide con manos jugadas y corrige lo que vale cortar, dar mus y cada mano tras un descarte. Las primeras cartas se miden aparte, obligando a cada mano a hacer las dos cosas. Devuelve en R el resultado de las manos naturales
static void corrige(Modelo &M, int nat, int forz, Simulador::Res &R, uint64_t sem, bool habla) {
  auto S = std::make_unique<Simulador>(M); Azar g(sem); const Tablas &T = *M.T; Corrector C(T); memset(&R, 0, sizeof R); auto llega = std::make_unique<Medida>(), corta = std::make_unique<Medida>(), da = std::make_unique<Medida>(); double m[NH], s2[NH], w[NH], a, d;
  for (int i = 0; i < nat; i++) { const double v = S->una(g, &R); for (int r = 1; r <= S->fr && r < 40; r++) { const int e = S->em[r]; for (int p = 0; p < 4; p++) { const double y = p & 1 ? 1 - v : v; const int h = S->hm[r][p]; llega->mete(e, p, h, y); if (r < S->fr || M.turno(p) < M.turno(S->fc)) da->mete(e, p, h, y); else if (p == S->fc) corta->mete(e, p, h, y); } } }
  memcpy(M.EC0, M.EC, sizeof M.EC); memcpy(M.EM0, M.EM, sizeof M.EM);
  for (auto [x, y] : {std::pair<int, int>{1, 3}, {4, 5}, {6, 6}}) { llega->corrige(C, M.V2, x, y, M.esc, "tras el descarte", habla); corta->corrige(C, M.EC, x, y, M.esc, "cortar", habla); da->corrige(C, M.EM, x, y, M.esc, "dar mus", habla); }
  for (int ac = 0; ac < 2; ac++) for (int p = 0; p < 4; p++) { for (int h = 0; h < NH; h++) { double t = 0, t2 = 0; for (int i = 0; i < forz; i++) { const double x = S->una(g, nullptr, p, h, -1, ac); if (x < 0) { i--; continue; } const double y = p & 1 ? 1 - x : x; t += y; t2 += y * y; } m[h] = t / forz; s2[h] = std::max(1e-9, (t2 / forz - m[h] * m[h]) / forz); w[h] = T.prob[h]; } C.ajusta(m, s2, w, ac ? M.EC[0][p] : M.EM[0][p], &a, &d); if (habla) printf("  %s, posición %d: se separaba %.3f tantos; se corrige %.3f\n", ac ? "cortar" : "dar mus", p + 1, a / M.esc, d / M.esc); }
}
}
