// Mus GTO · modelo de la mano entera: cortar o dar mus, qué descartar y lo que vale cada mano según quién corta y en qué ronda
#pragma once
#include "mesa.hpp"
#include "descartes.hpp"
#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
namespace mus {
static const int RO = 3;                             // rondas de mus que se siguen (la última se repite) y juegos de cartas que se pueden guardar
static std::string nomK(const Descartes &D, int k) { std::string s; for (int r = 7; r >= 0; r--) for (int j = 0; j < D.cu[k][r]; j++) s += "14567SCR"[r]; return s.empty() ? "nada" : s; }
static double reloj_() { static auto t0 = std::chrono::steady_clock::now(); return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); }
static std::string nombre(const Tablas &T, int h) { std::string s; for (int k = 0; k < 4; k++) s += "14567SCR"[T.c[h][k]]; return s; }

struct Ajustes { float lamE = .4f, lamC = 1.f, lamD = .18f; Costumbre C = COST; float baja = 0; int it0 = 80, it1 = 24, vueltas = 7; bool corrido = false; }; // cuántos tantos hay que ganar para salirse de la costumbre al envidar, al cortar y al descartar
struct Modelo {
  const Tablas *T; const Descartes *D; Lance *L; Mesa *A; Ajustes J; int a, b; const float *W; float esc;
  std::vector<float> R[RO][4][NS]; int reloj[RO][4][NS]; bool hay[RO][4][NS]; std::vector<float> gN[RO][4], gD[RO][4]; bool hg[RO][4];
  float P[RO][4][NH], Pn[RO][4][5][NH], pn[RO][4][5], mu[RO][4][NH], V[RO][4][4][NH], V2[RO][4][NH], EC[RO][4][NH], EM[RO][4][NH], X[RO][4][NH], mazo[RO][8], net[RO][4][4][NH][4], ord[RO][4][4][NH];
  std::vector<float> del[RO][4], vd[RO][4], ld0; float lc0[NH]; int dk[NH];           // del: prob. de guardar cada K; vd: lo que vale
  double cambio;
  void init(const Tablas &t, const Descartes &d, Lance &l, Mesa &m) { T = &t; D = &d; L = &l; A = &m; int n = 0; for (int h = 0; h < NH; h++) { dk[h] = n; n += (int)d.nde[h]; }
    for (int r = 0; r < RO; r++) for (int c = 0; c < 4; c++) { for (int i = 0; i < NS; i++) { R[r][c][i].assign(340 * MC, 0); hay[r][c][i] = false; reloj[r][c][i] = 0; } gN[r][c].assign(5 * 4 * 2 * KP * MC, 0); gD[r][c] = gN[r][c]; hg[r][c] = false; del[r][c].assign(n, 0); vd[r][c] = del[r][c]; }
    ld0.assign(n, 0); for (int h = 0; h < NH; h++) { const double t = costCorte(*T, h); lc0[h] = std::log(t / (1 - t)) - J.baja; double z = 0; for (int k = 0; k < D->nde[h]; k++) z += ld0[dk[h] + k] = costDescarte(D->cu[D->de[h][k]], T->cnt[h]); for (int k = 0; k < D->nde[h]; k++) ld0[dk[h] + k] = std::log(ld0[dk[h] + k] / z); }
    for (int r = 0; r < RO; r++) for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { mu[r][p][h] = 1 - costCorte(*T, h); for (int k = 0; k < D->nde[h]; k++) { const int K = D->de[h][k]; int re = D->cu[K][7]; del[r][p][dk[h] + k] = D->tam[K] == re && re == std::min<int>(3, T->cnt[h][7]) ? 1 : 0; } } }
  // qué sale del mazo tras el descarte: lo que no está en las manos de quienes dan mus ni entre lo tirado
  void composicion(int r) {
    double e[4][8] = {{0}}, tira[RO][8] = {{0}}; for (int q = 0; q <= r; q++) for (int p = 0; p < 4; p++) { double t = 0, x[8] = {0}, y[8] = {0}; for (int h = 0; h < NH; h++) { const double w = P[q][p][h] * mu[q][p][h]; if (w < 1e-12) continue; t += w; for (int k = 0; k < 8; k++) x[k] += w * T->cnt[h][k]; for (int k = 0; k < D->nde[h]; k++) { const double z = w * del[q][p][dk[h] + k]; if (z > 0) for (int c = 0; c < 8; c++) y[c] += z * (T->cnt[h][c] - D->cu[D->de[h][k]][c]); } } for (int k = 0; k < 8; k++) { if (q == r) e[p][k] = x[k] / t; tira[q][k] += y[k] / t; } }
    double t = 0, pide = 0; for (int k = 0; k < 8; k++) { double z = CNT[k]; for (int p = 0; p < 4; p++) z -= e[p][k]; for (int q = 0; q < r; q++) z -= tira[q][k]; mazo[r][k] = std::max(.02, z); t += mazo[r][k]; pide += tira[r][k]; }
    if (r > 0 && t < pide) for (int k = 0; k < 8; k++) for (int q = 0; q < r; q++) mazo[r][k] += tira[q][k]; // se acaba el mazo: se baraja lo tirado
  }
  void reparte(int r) { // P de la ronda r+1 a partir de la r
    composicion(r); static float pr[494]; const int s = std::min(r + 1, RO - 1); if (s == r) return;
    for (int p = 0; p < 4; p++) { memset(Pn[s][p], 0, sizeof Pn[s][p]); memset(P[s][p], 0, sizeof P[s][p]); }
    for (int h = 0; h < NH; h++) { D->salen(*T, mazo[r], h, pr); for (int p = 0; p < 4; p++) { const float w = P[r][p][h] * mu[r][p][h]; if (w < 1e-12) continue; for (int k = 0; k < D->nde[h]; k++) { const float z = w * del[r][p][dk[h] + k]; if (z < 1e-12) continue; const int K = D->de[h][k], n = 4 - D->tam[K]; const i16 *o = &D->sale[D->ini[K]]; for (int i = 0; i < NP[n]; i++) Pn[s][p][n][o[i]] += z * pr[PI[n] + i]; } } }
    for (int p = 0; p < 4; p++) { double t = 0; for (int n = 1; n <= 4; n++) { double y = 0; for (int h = 0; h < NH; h++) y += Pn[s][p][n][h]; pn[s][p][n] = y; t += y; } for (int n = 1; n <= 4; n++) { for (int h = 0; h < NH; h++) { P[s][p][h] += Pn[s][p][n][h] / t; if (pn[s][p][n] > 0) Pn[s][p][n][h] /= pn[s][p][n]; } pn[s][p][n] /= t; } }
  }
  void creencias(int r, int c, float (*x)[NH]) const { for (int j = 0; j < 4; j++) { double t = 0; for (int h = 0; h < NH; h++) t += x[j][h] = P[r][j][h] * (j < c ? mu[r][j][h] : j == c ? 1 - mu[r][j][h] : 1) + 1e-9f * T->prob[h]; for (int h = 0; h < NH; h++) x[j][h] /= t; } }
  void contexto(int r, int c, int it, bool grad) {
    Mesa &m = *A; float x[4][NH]; creencias(r, c, x); const int g = J.corrido ? c : 0; // en la primera mano de la partida es mano quien corta
    for (int j = 0; j < 4; j++) memcpy(m.b[(j - g + 4) & 3], x[j], sizeof x[j]); if (J.corrido) m.M.pon(g & 1 ? b : a, g & 1 ? a : b, W); m.creencias(); for (int i = 0; i < NS; i++) { m.R[i] = R[r][c][i].data(); m.hay[i] = hay[r][c][i]; m.reloj[i] = reloj[r][c][i]; }
    if (!hg[r][c]) m.utilInicial(); else { memcpy(m.gN, gN[r][c].data(), sizeof m.gN); memcpy(m.gD, gD[r][c].data(), sizeof m.gD); }
    m.resuelve(it, 40 - std::max(a, b)); static float v[4][NH], n[4][NH][4], o[4][NH]; m.valora(v, n, o, grad); if (grad) { memcpy(gN[r][c].data(), m.gN, sizeof m.gN); memcpy(gD[r][c].data(), m.gD, sizeof m.gD); hg[r][c] = true; }
    { double t = 0; for (int j = 0; j < 4; j++) for (int h = 0; h < NH; h++) t += m.b[j][h] * v[j][h]; const float d = (t - 2) / 4; for (int j = 0; j < 4; j++) for (int h = 0; h < NH; h++) v[j][h] = std::min(1.f, std::max(0.f, v[j][h] - d)); } // lo que gana una pareja lo pierde la otra: se reparte lo que se desvía
    for (int i = 0; i < NS; i++) { hay[r][c][i] = m.hay[i]; reloj[r][c][i] = m.reloj[i]; } for (int j = 0; j < 4; j++) { const int k = (j - g + 4) & 3; memcpy(V[r][c][j], v[k], sizeof v[k]); memcpy(net[r][c][j], n[k], sizeof n[k]); memcpy(ord[r][c][j], o[k], sizeof o[k]); }
  }
  // fase del mus: de la última ronda a la primera
  void mus(float amort) {
    static float pr[494]; cambio = 0; static float mb[4][NH]; const float la = J.lamC * esc, ld = J.lamD * esc;
    for (int r = RO - 1; r >= 0; r--) { composicion(r); const int s = std::min(r + 1, RO - 1);
      for (int j = 0; j < 4; j++) for (int h = 0; h < NH; h++) { double u = 0, t = 0; for (int y = 0; y < NH; y++) { const double w = P[r][j][y] * T->rem[h][y]; t += w; u += w * mu[r][j][y]; } mb[j][h] = u / t; }
      for (int rep = 0; rep < (r == RO - 1 ? 4 : 1); rep++) {
        if (r == RO - 1 && rep == 0 && X[r][0][0] == 0) for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { V2[r][p][h] = 0; for (int c = 0; c < 4; c++) V2[r][p][h] += .25f * V[r][c][p][h]; }
        for (int h = 0; h < NH; h++) { D->salen(*T, mazo[r], h, pr); for (int p = 0; p < 4; p++) { double mx = -1; const int nk = D->nde[h]; float *vv = &vd[r][p][dk[h]], *dl = &del[r][p][dk[h]]; for (int k = 0; k < nk; k++) { const int K = D->de[h][k], n = 4 - D->tam[K]; const i16 *o = &D->sale[D->ini[K]]; double t = 0; for (int i = 0; i < NP[n]; i++) t += pr[PI[n] + i] * V2[s][p][o[i]]; vv[k] = t; mx = std::max(mx, t); } double z = 0, x = 0; static double w[16]; for (int k = 0; k < nk; k++) z += w[k] = std::exp((vv[k] - mx) / ld + ld0[dk[h] + k]); for (int k = 0; k < nk; k++) { dl[k] = (1 - amort) * w[k] / z + amort * dl[k]; x += w[k] / z * vv[k]; } X[r][p][h] = x; } }
        for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { double m = 1, v = 0; for (int c = p + 1; c < 4; c++) { v += m * (1 - mb[c][h]) * V[r][c][p][h]; m *= mb[c][h]; } EM[r][p][h] = v + m * X[r][p][h]; EC[r][p][h] = V[r][p][p][h];
          const float n = 1 / (1 + std::exp(std::min(60.f, std::max(-60.f, lc0[h] + (EC[r][p][h] - EM[r][p][h]) / la)))); if (rep == (r == RO - 1 ? 3 : 0)) { cambio += T->prob[h] * std::fabs(n - mu[r][p][h]) / (4 * RO); mu[r][p][h] = (1 - amort) * n + amort * mu[r][p][h]; }
          m = 1; v = 0; for (int c = 0; c < p; c++) { v += m * (1 - mb[c][h]) * V[r][c][p][h]; m *= mb[c][h]; } V2[r][p][h] = v + m * (n * EM[r][p][h] + (1 - n) * EC[r][p][h]); }
      }
    }
  }
  double gana() const { double t = 0; for (int h = 0; h < NH; h++) t += T->prob[h] * (V2[0][0][h] + V2[0][2][h] - V2[0][1][h] - V2[0][3][h]); return .5 + .25 * t; }
  void pon(int a_, int b_, const float *w) { a = a_; b = b_; W = w; Mesa &m = *A; m.T = T; m.L = L; m.C = J.C; m.lamT = J.lamE; m.M.pon(a, b, W); m.ms = std::max(a, b) >= 30 ? MS : 1; m.opciones(40 - std::max(a, b)); esc = std::min(m.M.u, TOPE); }
  void resuelve(bool tibio, bool habla) {
    for (int p = 0; p < 4; p++) memcpy(P[0][p], T->prob, sizeof T->prob); memset(X, 0, sizeof X); for (int r = 0; r < RO; r++) for (int c = 0; c < 4; c++) hg[r][c] = false;
    for (int e = 0; e < J.vueltas; e++) { for (int r = 0; r + 1 < RO; r++) reparte(r); for (int r = 0; r < RO; r++) for (int c = 0; c < 4; c++) contexto(r, c, !tibio && !e ? J.it0 : J.it1, true); mus(!tibio && !e ? 0 : 1 - 2.f / (e + (tibio ? 4 : 3))); if (habla) { printf("  vuelta %d W %.5f cambio %.4f t=%.0f |", e, gana(), cambio, reloj_()); resumen(); } }
  }
  // frecuencia de corte por posición en cada ronda y prob. de que haya mus
  void frec(int r, double *f, double *hayMus) const { double m = 1; for (int p = 0; p < 4; p++) { double x = 0; for (int h = 0; h < NH; h++) x += P[r][p][h] * (1 - mu[r][p][h]); f[p] = x; m *= 1 - x; } *hayMus = m; }
  void resumen() const { for (int r = 0; r < RO; r++) { double f[4], m; frec(r, f, &m); printf(" r%d %2.0f %2.0f %2.0f %2.0f mus %2.0f%%", r, 100 * f[0], 100 * f[1], 100 * f[2], 100 * f[3], 100 * m); } printf("\n"); }
};
}
