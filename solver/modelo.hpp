// Mus GTO · modelo de la mano entera: cortar o dar mus, qué descartar y lo que vale cada mano según quién corta, cuántos mus van y cuántas cartas quedan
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
static std::string nomK(const Descartes &D, int k) { std::string s; for (int r = 7; r >= 0; r--) for (int j = 0; j < D.cu[k][r]; j++) s += "14567SCR"[r]; return s.empty() ? "nada" : s; }
static double reloj_() { static auto t0 = std::chrono::steady_clock::now(); return std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); }
static std::string nombre(const Tablas &T, int h) { std::string s; for (int k = 0; k < 4; k++) s += "14567SCR"[T.c[h][k]]; return s; }

struct Azar { uint64_t s; Azar(uint64_t x) : s(x * 0x9E3779B97F4A7C15ull + 1) {} uint64_t sig() { uint64_t z = (s += 0x9E3779B97F4A7C15ull); z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ull; z = (z ^ (z >> 27)) * 0x94D049BB133111EBull; return z ^ (z >> 31); } float u() { return (sig() >> 40) * (1.f / 16777216.f); } int n(int k) { return (int)((sig() >> 32) * (uint64_t)k >> 32); } };
struct Ajustes { float lamE = .4f, lamC = 1, lamD = .30f; Costumbre C = COST; int it0 = 80, it1 = 24, it2 = 16, vueltas = 7, fino = 3, cuantas = 1000000; bool corrido = false; }; // cuántos tantos hay que ganar para salirse de la costumbre al envidar, al cortar y al descartar
// La costumbre se deja cuando compensa, con una excepción: dar mus con una mano de cortar (el mus negro) sólo sale a cuenta mientras nadie se lo espera. Ahí la ventaja cuenta la mitad y, mientras a los
// otros les falten más de cinco tantos, como mucho un tanto. l: costumbre, en logit; d: tantos que gana cortar, partidos por lamC; lejos: si a los otros les falta. Y lo contrario: de cuánto se corta, la ventaja
static inline float empuja(float d, float l, bool lejos) { return l > 0 && d < 0 ? std::max(.5f * d, lejos ? -1.f : -99.f) : d; }
static inline float deshace(float x, float l, bool lejos) { return l > 0 && x < 0 ? 2 * std::max(x, lejos ? -1.f : -99.f) : x; }
// Los envites se resuelven una vez por ronda (primeras cartas, un mus, dos y mazo rebarajado); lo que vale cada mano, el corte y el descarte, en cada uno de los siete estados
struct Modelo {
  const Tablas *T; const Descartes *D; Lance *L; Mesa *A; Ajustes J; int a, b; const float *W; float esc;
  std::vector<float> R[RO][4][NS]; int reloj[RO][4][NS]; bool hay[RO][4][NS]; std::vector<float> gN[RO][4], gD[RO][4]; bool hg[RO][4];
  float P[NE][4][NH], mu[NE][4][NH], V[NE][4][4][NH], V2[NE][4][NH], EC[NE][4][NH], EM[NE][4][NH], EC0[NE][4][NH], EM0[NE][4][NH], X[NE][4][NH], net[RO][4][4][NH][4], ord[RO][4][4][NH];
  float llega[NE], quedan[NE][25], mazo[NE][8], monton[NE][4][8], antes[NE][8]; Servicio Sv[NE]; // EC0 y EM0: lo mismo antes de corregirlo con manos jugadas. llega: prob. de pasar por ese estado; quedan: cartas en el mazo; mazo: qué hay en él; antes: lo ya tirado; monton: lo que se barajaría, visto por cada uno
  std::vector<float> del[NE][4], vd[NE][4], ld0; float lc0[NE][4][NH], lcJ[NE][4][NH]; float pesoR = 0; int dk[NH];          // del: prob. de guardar cada K; vd: lo que vale
  float mEC[NE][4][NH], mEM[NE][4][NH], mV2[NE][4][NH]; int medias = 0; // lo mismo, en media de las últimas vueltas; medias: cuántas van
  double cambio, kap[NE]; int cuantas = 0; static const int NGR = 25; bool medido = false; double mMazo[NE][8], mAntes[NE][8], mQuedan[NE][25], mLlega[NE], mMus[NE], mTodos[NE], mGr[NE][4][NGR]; int grupo(int h) const { return T->cnt[h][7] * 5 + T->cnt[h][0]; } // lo mismo, contado con cartas de verdad cuando han dado mus los cuatro
  void init(const Tablas &t, const Descartes &d, Lance &l, Mesa &m) { T = &t; D = &d; L = &l; A = &m; int n = 0; for (int h = 0; h < NH; h++) { dk[h] = n; n += (int)d.nde[h]; }
    for (int r = 0; r < RO; r++) for (int c = 0; c < 4; c++) { for (int i = 0; i < NS; i++) { R[r][c][i].assign(340 * MC, 0); hay[r][c][i] = false; reloj[r][c][i] = 0; } gN[r][c].assign(5 * 4 * 2 * KP * MC, 0); gD[r][c] = gN[r][c]; hg[r][c] = false; }
    ld0.assign(n, 0); for (int h = 0; h < NH; h++) { for (int e = 0; e < NE; e++) for (int p = 0; p < 4; p++) { const double t = costCorte(*T, h, J.corrido ? -1 : p, RONDA[e]); lcJ[e][p][h] = lc0[e][p][h] = std::log(t / (1 - t)); } double z = 0; for (int k = 0; k < D->nde[h]; k++) z += ld0[dk[h] + k] = costDescarte(D->cu[D->de[h][k]], T->cnt[h]); for (int k = 0; k < D->nde[h]; k++) ld0[dk[h] + k] = std::log(ld0[dk[h] + k] / z); }
    for (int e = 0; e < NE; e++) for (int p = 0; p < 4; p++) { del[e][p].assign(n, 0); vd[e][p] = del[e][p]; for (int h = 0; h < NH; h++) { mu[e][p][h] = 1 / (1 + std::exp(lc0[e][p][h])); for (int k = 0; k < D->nde[h]; k++) { const int K = D->de[h][k]; int re = D->cu[K][7]; del[e][p][dk[h] + k] = D->tam[K] == re && re == std::min<int>(3, T->cnt[h][7]) ? 1 : 0; } } } }
  // con el juego casi decidido un tanto no vale nada y cualquier diferencia parecería enorme: para salirse de la costumbre al cortar hace falta, al menos, un 1 % de probabilidad de ganar el juego
  float unidad() const { return J.lamC * std::max(esc, .01f); }
  bool lejos(int p) const { return (p & 1 ? a : b) <= 34; } // a la otra pareja aún le faltan más de cinco tantos
  int turno(int i) const { return J.corrido ? i : ORDEN[i]; } // quién habla en el turno i y en qué turno habla cada sitio. En la primera mano de la partida aún no hay mano: se habla uno detrás de otro
  double da(int e, int p) const { double t = 0; for (int h = 0; h < NH; h++) t += P[e][p][h] * mu[e][p][h]; return t; } // prob. de que p dé mus
  // qué pide cada uno, qué queda en el mazo y qué se ha tirado, si en el estado e dan mus los cuatro
  void composicion(int e, double (*tira)[5][8] = nullptr) {
    double en[8] = {0}, y[4][8] = {{0}}; Servicio &S = Sv[e]; for (int p = 0; p < 4; p++) { double t = 0, x[8] = {0}, n[5] = {0}, z5[5][8] = {{0}}; for (int h = 0; h < NH; h++) { const double w = P[e][p][h] * mu[e][p][h]; if (w < 1e-12) continue; t += w; for (int k = 0; k < 8; k++) x[k] += w * T->cnt[h][k]; for (int k = 0; k < D->nde[h]; k++) { const double z = w * del[e][p][dk[h] + k]; if (z <= 0) continue; const int K = D->de[h][k], c4 = 4 - D->tam[K]; n[c4] += z; for (int c = 0; c < 8; c++) z5[c4][c] += z * (T->cnt[h][c] - D->cu[K][c]); } }
      for (int k = 0; k < 8; k++) { en[k] += x[k] / t; for (int c = 1; c < 5; c++) y[p][k] += z5[c][k] / t; } S.pide[p][0] = 0; for (int c = 1; c < 5; c++) { S.pide[p][c] = n[c] / t; if (tira) for (int k = 0; k < 8; k++) tira[p][c][k] = n[c] > 0 ? z5[c][k] / n[c] : 0; } }
    if (medido && mMus[e] > 150) { for (int k = 0; k < 8; k++) { mazo[e][k] = mMazo[e][k]; antes[e][k] = mAntes[e][k]; } for (int n = 0; n < 25; n++) quedan[e][n] = mQuedan[e][n]; } else for (int k = 0; k < 8; k++) mazo[e][k] = std::max(.02, CNT[k] - en[k] - antes[e][k]);
    for (int k = 0; k < 8; k++) { for (int p = 0; p < 4; p++) { monton[e][p][k] = antes[e][k]; for (int j = 0; j < 4; j++) if (j != p) monton[e][p][k] += y[j][k]; } }
    S.cuenta(e, quedan[e]); kap[e] = 1; if (medido && mTodos[e] > 60) kap[e] = std::cbrt(std::min(1.1, std::max(.3, mTodos[e] / (mLlega[e] * cuantas) / (da(e, 0) * da(e, 1) * da(e, 2) * da(e, 3))))); // si unos no tienen reyes, los tienen otros: que den mus todos es más raro de lo que saldría por separado
  }
  // de las primeras cartas en adelante: con qué manos se llega a cada estado
  void propaga() {
    static double tira[4][5][8], np[NE][4][NH], nq[NE][25], na[NE][8]; static float pm[495], pl[495], o[330], nue[4][5][5][NH]; memset(np, 0, sizeof np); memset(nq, 0, sizeof nq); memset(na, 0, sizeof na); double ll[NE] = {1};
    memset(quedan, 0, sizeof quedan); memset(antes, 0, sizeof antes); quedan[0][24] = 1; for (int p = 0; p < 4; p++) memcpy(P[0][p], T->prob, sizeof T->prob);
    for (int e = 0; e < NE; e++) {
      if (e) { if (ll[e] < 1e-9) { ll[e] = 0; memcpy(P[e], P[e - 1], sizeof P[e]); quedan[e][e < 4 ? 13 : e < 6 ? 4 : 24] = 1; memcpy(antes[e], antes[e - 1], sizeof antes[e]); if (e == 6) memset(antes[e], 0, sizeof antes[e]); }
        else { for (int p = 0; p < 4; p++) { double t = 0; for (int h = 0; h < NH; h++) t += np[e][p][h]; for (int h = 0; h < NH; h++) P[e][p][h] = np[e][p][h] / t; if (medido) ajusta(e, p); } if (e == 6) quedan[e][24] = 1; else { for (int n = 0; n < 25; n++) quedan[e][n] = nq[e][n] / ll[e]; for (int k = 0; k < 8; k++) antes[e][k] = na[e][k] / ll[e]; } } }
      llega[e] = ll[e]; composicion(e, tira); if (e == NE - 1) break; const Servicio &S = Sv[e]; double sig = ll[e]; for (int p = 0; p < 4; p++) sig *= da(e, p); if (sig <= 0) continue;
      // mano nueva según cuántas pide y cuántas le salen del mazo
      const bool corto = S.seg[6] > 1e-9f && e; memset(nue, 0, sizeof nue);
      for (int h = 0; h < NH; h++) { D->delMazo(*T, mazo[e], h, pm); for (int p = 0; p < 4; p++) { const float w = P[e][p][h] * mu[e][p][h]; if (w < 1e-12f) continue; for (int k = 0; k < D->nde[h]; k++) { const float z = w * del[e][p][dk[h] + k]; if (z < 1e-12f) continue; const int K = D->de[h][k], n = 4 - D->tam[K]; const i16 *s = &D->sale[D->ini[K]]; if (corto) D->delMonton(*T, monton[e][p], h, K, pl);
        for (int d = corto ? 0 : n; d <= n; d++) { float q = 0; for (int x = 0; x < NE; x++) q += S.Q[p][n][d][x]; if (q <= 0) continue; D->mezcla(n, d, pm, pl, o); for (int i = 0; i < NP[n]; i++) nue[p][n][d][s[i]] += z * o[i]; } } } }
      for (int p = 0; p < 4; p++) for (int n = 1; n < 5; n++) for (int d = 0; d <= n; d++) { float t = 0; for (int h = 0; h < NH; h++) t += nue[p][n][d][h]; if (t <= 0) continue; for (int x = e + 1; x < NE; x++) { const double q = sig * S.pide[p][n] * S.Q[p][n][d][x]; if (q > 0) for (int h = 0; h < NH; h++) np[x][p][h] += q * nue[p][n][d][h] / t; } }
      for (int x = e + 1; x < NE; x++) { ll[x] += sig * S.seg[x]; }
      for (int N = 0; N < 25; N++) { if (quedan[e][N] <= 0) continue; int n[4]; for (n[0] = 1; n[0] < 5; n[0]++) for (n[1] = 1; n[1] < 5; n[1]++) for (n[2] = 1; n[2] < 5; n[2]++) for (n[3] = 1; n[3] < 5; n[3]++) { double w = sig * quedan[e][N]; int s = 0; for (int p = 0; p < 4; p++) { w *= S.pide[p][n[p]]; s += n[p]; } const int x = destino(e, N, s); if (x == 6) continue; nq[x][N - s] += w; for (int k = 0; k < 8; k++) { double y = antes[e][k]; for (int p = 0; p < 4; p++) y += tira[p][n[p]][k]; na[x][k] += w * y; } } }
    }
  }
  // reparte cartas de verdad y juega solo la fase del mus: qué queda en el mazo y qué se ha tirado en cada estado cuando los cuatro dan mus
  void cuentaMazo(int N, uint64_t sem, bool sigue) { // sigue: suma a lo contado antes, a mitad de peso, para que los estados raros tengan bastantes manos
    Azar g(sem); const double f = sigue && medido ? .5 : 0; for (int e = 0; e < NE; e++) { const double y = mMus[e] * f, z = mLlega[e] * cuantas * f; for (int k = 0; k < 8; k++) { mMazo[e][k] = f ? mMazo[e][k] * y : 0; mAntes[e][k] = f ? mAntes[e][k] * y : 0; } for (int n = 0; n < 25; n++) mQuedan[e][n] = f ? mQuedan[e][n] * y : 0; for (int p = 0; p < 4; p++) for (int k = 0; k < NGR; k++) mGr[e][p][k] = f ? mGr[e][p][k] * z : 0; mMus[e] = f ? y : 0; mLlega[e] = f ? z : 0; mTodos[e] = f ? mTodos[e] * f : 0; } cuantas = f ? N + (int)(cuantas * f) : N; u8 z[40], ti[40], m[4][4]; const auto rg = [](int c) { return c < 8 ? 7 : c < 16 ? 0 : 1 + (c - 16) / 4; }; u8 todo[40]; for (int i = 0; i < 40; i++) todo[i] = rg(i);
    for (int i = 0; i < N; i++) { memcpy(z, todo, 40); int nm = 40, nt = 0, e = 0; const auto roba = [&]() { if (!nm) { nm = nt; memcpy(z, ti, nt); nt = 0; } const int k = g.n(nm); const u8 c = z[k]; z[k] = z[--nm]; return c; }; for (int p = 0; p < 4; p++) for (int k = 0; k < 4; k++) m[p][k] = roba();
      for (int r = 0; r < 12; r++) { mLlega[e]++; int h[4]; bool todos = true; for (int p = 0; p < 4; p++) { h[p] = T->id[m[p][0] * 512 + m[p][1] * 64 + m[p][2] * 8 + m[p][3]]; mGr[e][p][grupo(h[p])]++; todos &= g.u() < mu[e][p][h[p]]; }
        mTodos[e] += todos; if (todos || e == NE - 1) { mMus[e]++; mQuedan[e][nm]++; for (int k = 0; k < nm; k++) mMazo[e][z[k]]++; for (int k = 0; k < nt; k++) mAntes[e][ti[k]]++; } if (!todos) break; // tras barajar casi nadie vuelve a dar mus: se cuenta al llegar
        const int n0 = nm; int pe = 0, v[4]; for (int p = 0; p < 4; p++) { const int nd = D->nde[h[p]]; const float *d = &del[e][p][dk[h[p]]]; float u = g.u(); int k = 0; for (; k + 1 < nd; k++) { if (u < d[k]) break; u -= d[k]; } const u8 *K = D->cu[D->de[h[p]][k]]; int q[8]; for (int x = 0; x < 8; x++) q[x] = K[x]; v[p] = 0; for (int x = 0; x < 4; x++) { const u8 c = m[p][x]; if (q[c] > 0) { q[c]--; m[p][v[p]++] = c; } else ti[nt++] = c; } pe += 4 - v[p]; }
        for (int p = 0; p < 4; p++) for (int k = v[p]; k < 4; k++) m[p][k] = roba(); e = destino(e, n0, pe); } }
    for (int e = 0; e < NE; e++) if (mMus[e] > 0) { for (int k = 0; k < 8; k++) { mMazo[e][k] = std::max(1e-3, mMazo[e][k] / mMus[e]); mAntes[e][k] /= mMus[e]; } for (int n = 0; n < 25; n++) mQuedan[e][n] /= mMus[e]; } for (int e = 0; e < NE; e++) { for (int p = 0; p < 4; p++) for (int k = 0; k < NGR; k++) mGr[e][p][k] /= std::max(1., mLlega[e]); mLlega[e] /= cuantas; } medido = true;
  }
  // las cuentas suponen que lo de cada uno no depende de lo de los demás; aquí se ajusta cuántos reyes y ases se llevan de verdad
  void ajusta(int e, int p) { double t[NGR] = {0}, z = 0; for (int h = 0; h < NH; h++) t[grupo(h)] += P[e][p][h]; const double n = mLlega[e] * cuantas; for (int h = 0; h < NH; h++) { const int k = grupo(h); const double x = mGr[e][p][k] * n; z += P[e][p][h] *= t[k] > 0 ? (x + 20 * t[k]) / (n * t[k] + 20 * t[k]) : 1; } for (int h = 0; h < NH; h++) P[e][p][h] /= z; }
  // lo que se cree de cada uno en el estado e si corta c
  void creencias(int e, int c, float (*x)[NH]) const { for (int j = 0; j < 4; j++) { double t = 0; for (int h = 0; h < NH; h++) t += x[j][h] = P[e][j][h] * (turno(j) < turno(c) ? mu[e][j][h] : j == c ? 1 - mu[e][j][h] : 1) + 1e-9f * T->prob[h]; for (int h = 0; h < NH; h++) x[j][h] /= t; } }
  double corta(int e, int c) const { double m = llega[e] + 1e-12; for (int i = 0; i < turno(c); i++) m *= da(e, turno(i)); return m * (1 - da(e, c) + 1e-9); }
  void mediaRonda(int r, int c, float (*x)[NH]) const { static float y[4][NH]; double t = 0; for (int j = 0; j < 4; j++) for (int h = 0; h < NH; h++) x[j][h] = 0; for (int e = 0; e < NE; e++) if (RONDA[e] == r) { const double w = corta(e, c); t += w; creencias(e, c, y); for (int j = 0; j < 4; j++) for (int h = 0; h < NH; h++) x[j][h] += w * y[j][h]; } for (int j = 0; j < 4; j++) for (int h = 0; h < NH; h++) x[j][h] /= t; }
  void pon(const float (*x)[NH], int c) { Mesa &m = *A; const int g = J.corrido ? c : 0; for (int j = 0; j < 4; j++) memcpy(m.b[(j - g + 4) & 3], x[j], sizeof x[j]); if (J.corrido) m.M.pon(g & 1 ? b : a, g & 1 ? a : b, W); m.creencias(); } // en la primera mano de la partida es mano quien corta
  void cuadra(float (*v)[NH]) { const Mesa &m = *A; double t = 0; for (int j = 0; j < 4; j++) for (int h = 0; h < NH; h++) t += m.b[j][h] * v[j][h]; const float d = (t - 2) / 4; for (int j = 0; j < 4; j++) for (int h = 0; h < NH; h++) v[j][h] = std::min(1.f, std::max(0.f, v[j][h] - d)); } // lo que gana una pareja lo pierde la otra: se reparte lo que se desvía
  void contexto(int r, int c, int it, bool fino) {
    Mesa &m = *A; static float x[4][NH], v[4][NH], n[4][NH][4], o[4][NH]; mediaRonda(r, c, x); const int g = J.corrido ? c : 0; pon(x, c); for (int i = 0; i < NS; i++) { m.R[i] = R[r][c][i].data(); m.hay[i] = hay[r][c][i]; m.reloj[i] = reloj[r][c][i]; }
    if (!hg[r][c]) m.utilInicial(); else { memcpy(m.gN, gN[r][c].data(), sizeof m.gN); memcpy(m.gD, gD[r][c].data(), sizeof m.gD); }
    m.resuelve(it, 40 - std::max(a, b)); m.valora(v, n, o, true); memcpy(gN[r][c].data(), m.gN, sizeof m.gN); memcpy(gD[r][c].data(), m.gD, sizeof m.gD); hg[r][c] = true; cuadra(v);
    for (int i = 0; i < NS; i++) { hay[r][c][i] = m.hay[i]; reloj[r][c][i] = m.reloj[i]; } for (int j = 0; j < 4; j++) { const int k = (j - g + 4) & 3; memcpy(net[r][c][j], n[k], sizeof n[k]); memcpy(ord[r][c][j], o[k], sizeof o[k]); }
    int ne = 0; for (int e = 0; e < NE; e++) ne += RONDA[e] == r; for (int e = 0; e < NE; e++) if (RONDA[e] == r) { if (fino && ne > 1) { creencias(e, c, x); pon(x, c); m.resuelve(0, 40 - std::max(a, b)); m.valora(v, nullptr, nullptr, false); cuadra(v); } for (int j = 0; j < 4; j++) memcpy(V[e][c][j], v[(j - g + 4) & 3], sizeof v[0]); } // los mismos envites, con lo que se cree en cada estado
  }
  // lo que vale cada descarte en el estado e: vd, y X con lo que se hace en la mesa
  void descartes(int e, float amort) {
    static float pm[495], pl[495], o[330], U[4][5][5][NH]; const Servicio &S = Sv[e]; const float ld = J.lamD * esc; bool usa[4][5][5];
    for (int p = 0; p < 4; p++) for (int n = 1; n < 5; n++) for (int d = 0; d <= n; d++) { float q = 0; for (int x = 0; x < NE; x++) q += S.Q[p][n][d][x]; if (!(usa[p][n][d] = q > 1e-7f)) continue; float *u = U[p][n][d]; for (int h = 0; h < NH; h++) u[h] = 0; for (int x = 0; x < NE; x++) { const float y = S.Q[p][n][d][x]; if (y > 0) for (int h = 0; h < NH; h++) u[h] += y * V2[x][p][h]; } }
    for (int h = 0; h < NH; h++) { D->delMazo(*T, mazo[e], h, pm); for (int p = 0; p < 4; p++) { double mx = -1; const int nk = D->nde[h]; float *vv = &vd[e][p][dk[h]], *dl = &del[e][p][dk[h]];
      for (int k = 0; k < nk; k++) { const int K = D->de[h][k], n = 4 - D->tam[K]; const i16 *s = &D->sale[D->ini[K]]; double t = 0, z = 0; bool hecho = false; for (int d = 0; d <= n; d++) { if (!usa[p][n][d]) continue; if (d < n && !hecho) { D->delMonton(*T, monton[e][p], h, K, pl); hecho = true; } D->mezcla(n, d, pm, pl, o); const float *u = U[p][n][d]; for (int i = 0; i < NP[n]; i++) t += o[i] * u[s[i]]; for (int x = 0; x < NE; x++) z += S.Q[p][n][d][x]; } vv[k] = t / z; mx = std::max(mx, t / z); }
      double z = 0, x = 0; static double w[16]; for (int k = 0; k < nk; k++) z += w[k] = std::exp((vv[k] - mx) / ld + ld0[dk[h] + k]); for (int k = 0; k < nk; k++) { dl[k] = (1 - amort) * w[k] / z + amort * dl[k]; x += w[k] / z * vv[k]; } X[e][p][h] = x; } }
  }
  // De costumbre se corta por la jugada: treinta y una, duples, medias, juego con pares. Pero cuando a las dos parejas les falta muy poco, los últimos lances ya no se cuentan y unos duples bajos no valen nada:
  // ahí la costumbre pasa poco a poco a mirar lo que vale la mano en ese tanteo, y se corta con una de cada cuatro, las mejores
  void costumbre(int e) {
    for (int p = 0; p < 4; p++) { if (pesoR <= 0) { memcpy(lc0[e][p], lcJ[e][p], sizeof lc0[e][p]); continue; } static const float UMBRAL[3] = {.27f, .21f, .18f}; const float *v = medias ? mEC[e][p] : V[e][p][p]; std::array<int, NH> o; for (int h = 0; h < NH; h++) o[h] = h; std::sort(o.begin(), o.end(), [&](int x, int y) { return v[x] > v[y]; });
      double ac = 0; for (int h : o) { const float q = ac + T->prob[h] / 2, l = std::min(5.3f, std::max(-5.5f, (UMBRAL[std::min(RONDA[e], 2)] - q) / .035f)); ac += T->prob[h]; lc0[e][p][h] = (1 - pesoR) * lcJ[e][p][h] + pesoR * l; } } }
  // fase del mus: del último estado al primero. El de baraja nueva se repite
  void mus(float amort) {
    cambio = 0; static float mb[4][NH]; const float la = unidad();
    for (int e = NE - 1; e >= 0; e--) { composicion(e); costumbre(e); const bool fin = e == NE - 1;
      for (int j = 0; j < 4; j++) for (int h = 0; h < NH; h++) { double u = 0, t = 0; for (int y = 0; y < NH; y++) { const double w = P[e][j][y] * T->rem[h][y]; t += w; u += w * mu[e][j][y]; } mb[j][h] = std::min(1., u / t * kap[e]); }
      if (fin && X[e][0][0] == 0) for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { V2[e][p][h] = 0; for (int c = 0; c < 4; c++) V2[e][p][h] += .25f * V[e][c][p][h]; }
      for (int rep = 0; rep < (fin ? 4 : 1); rep++) { descartes(e, amort);
        for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { double m = 1, v = 0; for (int i = turno(p) + 1; i < 4; i++) { const int c = turno(i); v += m * (1 - mb[c][h]) * V[e][c][p][h]; m *= mb[c][h]; } EM[e][p][h] = v + m * X[e][p][h]; EC[e][p][h] = V[e][p][p][h]; const bool ya = rep == (fin ? 3 : 0); float dc = EC[e][p][h] - EM[e][p][h];
          if (medias) { const float g = 1.f / (medias + PESO0), x = mEC[e][p][h] + g * (EC[e][p][h] - mEC[e][p][h]), y = mEM[e][p][h] + g * (EM[e][p][h] - mEM[e][p][h]); dc = x - y; if (ya) mEC[e][p][h] = x, mEM[e][p][h] = y; }
          const float n = 1 / (1 + std::exp(std::min(60.f, std::max(-60.f, lc0[e][p][h] + empuja(dc / la, lc0[e][p][h], lejos(p)))))); if (ya) { cambio += T->prob[h] * std::fabs(n - mu[e][p][h]) / (4 * NE); mu[e][p][h] = medias ? n : (1 - amort) * n + amort * mu[e][p][h]; }
          m = 1; v = 0; for (int i = 0; i < turno(p); i++) { const int c = turno(i); v += m * (1 - mb[c][h]) * V[e][c][p][h]; m *= mb[c][h]; } V2[e][p][h] = v + m * (n * EM[e][p][h] + (1 - n) * EC[e][p][h]); if (medias && ya) mV2[e][p][h] += (V2[e][p][h] - mV2[e][p][h]) / (medias + PESO0); }
      }
    }
  }
  double gana() const { double t = 0; for (int h = 0; h < NH; h++) t += T->prob[h] * (V2[0][0][h] + V2[0][2][h] - V2[0][1][h] - V2[0][3][h]); return .5 + .25 * t; }
  void pon(int a_, int b_, const float *w) { a = a_; b = b_; W = w; Mesa &m = *A; m.T = T; m.L = L; m.C = J.C; m.lamT = J.lamE; m.M.pon(a, b, W); m.ms = std::max(a, b) >= 30 ? MS : 1; m.opciones(40 - std::max(a, b)); esc = std::min(m.M.u, TOPE); static const float PR[6] = {0, .1f, .2f, .35f, .6f, 1}; pesoR = J.corrido || std::min(a, b) < 35 ? 0 : PR[std::min(a, b) - 34]; }
  void resuelve(bool tibio, bool habla) {
    memset(X, 0, sizeof X); medido = false; for (int r = 0; r < RO; r++) for (int c = 0; c < 4; c++) hg[r][c] = false;
    for (int e = 0; e < J.vueltas; e++) { if (e || tibio) cuentaMazo(J.cuantas, 1000 + e, e > (tibio ? 0 : 2)); propaga(); for (int r = 0; r < RO; r++) for (int c = 0; c < 4; c++) contexto(r, c, !tibio && !e ? J.it0 : J.it1, e >= J.vueltas - J.fino); mus(!tibio && !e ? 0 : 1 - 2.f / (e + (tibio ? 4 : 3))); if (habla) { printf("  vuelta %d W %.5f cambio %.4f t=%.0f |", e, gana(), cambio, reloj_()); resumen(); } }
  }
  // Cuando hay órdagos de por medio, los demás se creen el corte o no según cuántas veces se corte de verdad, y las vueltas se van a un lado y a otro. Se sigue desde donde está, decidiendo con la media de lo que ha salido hasta entonces
  static constexpr float PESO0 = 2; // lo que pesa el punto de partida
  void asienta(int n, bool habla) {
    const float la = unidad(); for (int e = 0; e < NE; e++) for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { const float f = std::min(.9999f, std::max(1e-4f, mu[e][p][h])), d = EC[e][p][h] - EM[e][p][h], m = 1 / (1 + std::exp(std::min(60.f, std::max(-60.f, lc0[e][p][h] + empuja(d / la, lc0[e][p][h], lejos(p)))))), v = (1 - f) * EC[e][p][h] + f * EM[e][p][h], di = std::fabs(m - f) < .03f ? d : la * deshace(std::log((1 - f) / f) - lc0[e][p][h], lc0[e][p][h], lejos(p)); mEC[e][p][h] = v + f * di; mEM[e][p][h] = v - (1 - f) * di; mV2[e][p][h] = V2[e][p][h]; }
    for (medias = 1; medias <= n; medias++) { cuentaMazo(J.cuantas, 5000 + medias, true); propaga(); for (int r = 0; r < RO; r++) for (int c = 0; c < 4; c++) contexto(r, c, J.it2, true); mus(1 - 2.f / (medias + 9)); if (habla) printf("  media %d W %.5f cambio %.4f t=%.0f\n", medias, gana(), cambio, reloj_()); }
  }
  // frecuencia de corte por posición en cada estado y prob. de que haya mus
  void frec(int e, double *f, double *hayMus) const { double m = 1; for (int p = 0; p < 4; p++) { f[p] = 1 - da(e, p); m *= 1 - f[p]; } *hayMus = m; }
  void resumen() const { for (int e = 0; e < NE; e++) { double f[4], m, n = 0; frec(e, f, &m); for (int k = 0; k < 25; k++) n += k * quedan[e][k]; printf(" e%d(%.3f, quedan %.1f) %2.0f %2.0f %2.0f %2.0f mus %2.0f%%", e, llega[e], n, 100 * f[0], 100 * f[1], 100 * f[2], 100 * f[3], 100 * m); } printf("\n"); }
};
}
