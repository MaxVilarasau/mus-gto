// Ajuste final con manos jugadas: el modelo supone que los lances son independientes; aquí se mide lo que se separa de la realidad y se corrige.
#pragma once
#include "simula.hpp"
namespace mus {
struct Corrector {
  const Tablas &T; static const int F = 14; std::vector<std::array<double, F>> x;
  Corrector(const Tablas &t) : T(t), x(NH) { for (int h = 0; h < NH; h++) { double g = 0, c = 0; for (int f = 0; f < NH; f++) { g += T.prob[f] * (T.g[h] > T.g[f] ? 1 : T.g[h] == T.g[f] ? .5 : 0); c += T.prob[f] * (T.ch[h] > T.ch[f] ? 1 : T.ch[h] == T.ch[f] ? .5 : 0); }
      x[h] = {1, (double)T.cnt[h][7], (double)T.cnt[h][0], (double)(T.pv[h] == 1), (double)(T.pv[h] == 2), (double)(T.pv[h] == 3), (double)(T.j[h] > 0), (double)(T.j[h] == 8), g, c, g * g, c * c, (double)(T.cnt[h][7] >= 2), T.j[h] ? 0. : (T.pts[h] - 4) / 26.}; } }
  // medido m, modelo v, varianza del ruido s2 y peso w de cada mano: devuelve el modelo corregido
  void ajusta(const double *m, const double *s2, const double *w, float *v, double *antes = nullptr, double *despues = nullptr) const {
    double A[F][F + 1]; memset(A, 0, sizeof A); for (int h = 0; h < NH; h++) if (w[h] > 0) for (int i = 0; i < F; i++) { for (int j = 0; j < F; j++) A[i][j] += w[h] * x[h][i] * x[h][j]; A[i][F] += w[h] * x[h][i] * (m[h] - v[h]); } double tr = 0; for (int i = 0; i < F; i++) tr += A[i][i]; for (int i = 0; i < F; i++) A[i][i] += 1e-6 * tr;
    for (int i = 0; i < F; i++) { int p = i; for (int k = i; k < F; k++) if (std::fabs(A[k][i]) > std::fabs(A[p][i])) p = k; std::swap_ranges(A[i], A[i] + F + 1, A[p]); for (int k = 0; k < F; k++) if (k != i) { const double q = A[k][i] / A[i][i]; for (int j = i; j <= F; j++) A[k][j] -= q * A[i][j]; } } double b[F]; for (int i = 0; i < F; i++) b[i] = A[i][F] / A[i][i];
    double r2 = 0, n2 = 0, t = 0, a0 = 0; std::vector<double> f(NH); for (int h = 0; h < NH; h++) { f[h] = 0; for (int i = 0; i < F; i++) f[h] += b[i] * x[h][i]; if (w[h] <= 0) continue; const double d = m[h] - v[h] - f[h]; r2 += w[h] * d * d; n2 += w[h] * s2[h]; a0 += w[h] * (m[h] - v[h]) * (m[h] - v[h]); t += w[h]; } const double se = std::max(0., (r2 - n2) / t); // lo que queda sin explicar, quitado el ruido
    double q2 = 0; for (int h = 0; h < NH; h++) { const double k = w[h] > 0 && se > 0 ? se / (se + s2[h]) : 0; const double n = v[h] + f[h] + k * (m[h] - v[h] - f[h]); if (w[h] > 0) q2 += w[h] * (n - v[h]) * (n - v[h]); v[h] = std::min(1., std::max(0., n)); } if (antes) *antes = std::sqrt(std::max(0., a0 - n2) / t); if (despues) *despues = std::sqrt(q2 / t); }
};
// mide con manos jugadas y corrige el valor de cortar, de dar mus y el de cada mano tras el primer descarte. Devuelve el resultado de las manos naturales en R
static void corrige(Modelo &M, int nat, int forz, Simulador::Res &R, uint64_t sem, bool habla) {
  auto S = std::make_unique<Simulador>(M); Azar g(sem); const Tablas &T = *M.T; Corrector C(T); memset(&R, 0, sizeof R); static double s[4][NH], n[4][NH], q[4][NH]; memset(s, 0, sizeof s); memset(n, 0, sizeof n); memset(q, 0, sizeof q); double m[NH], s2[NH], w[NH], a, d;
  for (int i = 0; i < nat; i++) { const double m0 = R.mus1, v = S->una(g, &R); if (R.mus1 > m0) for (int p = 0; p < 4; p++) { const double y = p & 1 ? 1 - v : v; s[p][S->h1[p]] += y; q[p][S->h1[p]] += y * y; n[p][S->h1[p]]++; } }
  for (int p = 0; p < 4; p++) { double vm = 0, vn = 0; for (int h = 0; h < NH; h++) if (n[p][h] > 30) { const double mu = s[p][h] / n[p][h]; vm += q[p][h] - n[p][h] * mu * mu; vn += n[p][h]; } vm /= std::max(1., vn); for (int h = 0; h < NH; h++) { w[h] = n[p][h]; m[h] = n[p][h] ? s[p][h] / n[p][h] : 0; s2[h] = n[p][h] ? vm / n[p][h] : 1; } C.ajusta(m, s2, w, M.V2[1][p], &a, &d); if (habla) printf("  tras el descarte, posición %d: se separaba %.3f tantos; se corrige %.3f\n", p + 1, a / M.esc, d / M.esc); }
  for (int ac = 0; ac < 2; ac++) for (int p = 0; p < 4; p++) { for (int h = 0; h < NH; h++) { double t = 0, t2 = 0; for (int i = 0; i < forz; i++) { const double x = S->una(g, nullptr, p, h, -1, ac); if (x < 0) { i--; continue; } const double y = p & 1 ? 1 - x : x; t += y; t2 += y * y; } m[h] = t / forz; s2[h] = std::max(1e-9, (t2 / forz - m[h] * m[h]) / forz); w[h] = T.prob[h]; } C.ajusta(m, s2, w, ac ? M.EC[0][p] : M.EM[0][p], &a, &d); if (habla) printf("  %s, posición %d: se separaba %.3f tantos; se corrige %.3f\n", ac ? "cortar" : "dar mus", p + 1, a / M.esc, d / M.esc); }
}
}
