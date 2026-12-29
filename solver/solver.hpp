// Mus GTO · CFR de Monte Carlo (muestreo externo) sobre el juego abstraído, sin señas.
// En cada lance se puede pasar, envidar 2, 5 o 10 o echar un órdago; al envite se responde no quiero, quiero, cinco más u órdago.
#pragma once
#include "mus.hpp"
#include <memory>

enum { LG = 0, LC = 1, LP = 2, LJ = 3, LT = 4 };       // grande, chica, pares, juego, punto
static const int AMT[3] = {2, 5, 10};
// desenlaces de un lance: paso; querido z; querido z con cinco más; no querido (lado); subida no querida (lado, z); órdago querido
enum { PASO = 0, ACC = 1, ACR = 4, REF = 7, RRF = 9, ORD = 15, NCODE = 16 };
static const int NCTX = 9;                             // quién corta (4) x {primeras cartas, tras descarte} + jugada obligada
// nodos, en entradas {R,S}: abrir (5), responder a envite (4), a cinco más (2), a órdago tras envite (2), a órdago de salida (2)
static inline int nO(int i) { return i * 5; }
static inline int nE(int i, int z, int k) { return 20 + ((i * 3 + z) * 2 + k) * 4; }
static inline int nR(int i, int z, int k, int m) { return 116 + (((i * 3 + z) * 2 + k) * 2 + m) * 2; }
static inline int nX(int i, int z, int k, int m) { return 212 + (((i * 3 + z) * 2 + k) * 2 + m) * 2; }
static inline int nD(int i, int k) { return 308 + (i * 2 + k) * 2; }
static const size_t NENT = 324, BLK = NENT * 2;

struct Classes {                                       // clase de información por lance
  int16_t k[5][NH], fila[5][NH]; int n[5], nf[5]; int8_t pat[16];
  Classes() {
    int gi[8][8][8], m = 0; for (int a = 7; a >= 0; a--) for (int b = a; b >= 0; b--) for (int c = b; c >= 0; c--) { if (a == 7 && b == 7) gi[a][b][c] = m++; else { gi[a][b][c] = m; if (c == 0) m++; } }
    int ci[8][8][8], q = 0; for (int a = 0; a < 8; a++) for (int b = a; b < 8; b++) for (int c = b; c < 8; c++) { if (a == 0 && b == 0) ci[a][b][c] = q++; else { ci[a][b][c] = q; if (c == 7) q++; } }
    nf[LG] = m; nf[LC] = q; std::vector<int> ps; for (int h = 0; h < NH; h++) if (T.p[h] && std::find(ps.begin(), ps.end(), T.p[h]) == ps.end()) ps.push_back(T.p[h]);
    std::sort(ps.rbegin(), ps.rend()); nf[LP] = ps.size(); nf[LJ] = 8; nf[LT] = 27;
    for (int h = 0; h < NH; h++) { const uint8_t *c = T.c[h]; int b = T.j[h] == 0 ? 0 : T.j[h] == 8 ? 2 : 1;
      fila[LG][h] = gi[c[0]][c[1]][c[2]]; fila[LC][h] = ci[c[3]][c[2]][c[1]]; fila[LP][h] = T.p[h] ? (int)(std::find(ps.begin(), ps.end(), T.p[h]) - ps.begin()) : -1; fila[LJ][h] = T.j[h] ? 8 - T.j[h] : -1; fila[LT][h] = T.pt[h] <= 30 ? 30 - T.pt[h] : -1;
      k[LG][h] = fila[LG][h] * 3 + b; k[LC][h] = fila[LC][h] * 3 + b; k[LP][h] = T.p[h] ? fila[LP][h] * 3 + b : 0; k[LJ][h] = T.j[h] ? fila[LJ][h] : 0; k[LT][h] = T.pt[h] <= 30 ? fila[LT][h] : 0; }
    n[LG] = m * 3; n[LC] = q * 3; n[LP] = nf[LP] * 3; n[LJ] = 8; n[LT] = 27; int z = 0; for (int p = 0; p < 16; p++) pat[p] = ((p & 5) && (p & 10)) ? z++ : -1;
  }
};
static const Classes K;

// a la grande y a la chica se recuerda quién cortó y cuándo; en pares, juego y punto, solo qué pareja cortó o si ya hubo descarte
static inline int nctx(int L) { return L < 2 ? NCTX : 3; }
static inline int cx(int L, int c) { return L < 2 ? c : c >= 4 ? 2 : c & 1; }
struct Strat {
  std::vector<float> A; size_t off[6]; std::vector<float> CR, CS;
  Strat() { size_t n = 0; for (int L = 0; L < 5; L++) { off[L] = n; n += (size_t)nctx(L) * ((L == LP || L == LJ) ? 9 : 1) * K.n[L] * BLK; } off[5] = n; A.assign(n, 0); CR.assign(2 * 4 * NH * 2, 0); CS = CR; }
  inline size_t at(int L, int c, int pat, int h) const { const int ctx = cx(L, c); size_t m = (L == LP || L == LJ) ? (size_t)ctx * 9 + K.pat[pat] : ctx; return off[L] + (m * K.n[L] + K.k[L][h]) * BLK; }
};
struct Lance { int L, pat; bool bet; uint8_t act; int w; int v0, v1; };
static inline void setupLances(const int *h, Lance *ln) {
  int bg = -1, bc = -1, bp = -1, bj = -1, bt = -1, wg = 0, wc = 0, wp = 0, wj = 0, wt = 0, pp = 0, pj = 0, vp[2] = {0, 0}, vj[2] = {0, 0};
  for (int k = 0; k < 4; k++) {
    int x = h[k], t = 3 - k, v;
    v = T.g[x] * 4 + t; if (v > bg) { bg = v; wg = k; }
    v = T.ch[x] * 4 + t; if (v > bc) { bc = v; wc = k; }
    if (T.p[x]) { pp |= 1 << k; vp[k & 1] += T.pv[x]; v = T.p[x] * 4 + t; if (v > bp) { bp = v; wp = k; } }
    if (T.j[x]) { pj |= 1 << k; vj[k & 1] += T.jv[x]; v = T.j[x] * 4 + t; if (v > bj) { bj = v; wj = k; } }
    v = T.pt[x] * 4 + t; if (v > bt) { bt = v; wt = k; }
  }
  ln[0] = {LG, 0, true, 15, wg & 1, 0, 0}; ln[1] = {LC, 0, true, 15, wc & 1, 0, 0};
  ln[2] = {LP, pp, (pp & 5) && (pp & 10), (uint8_t)pp, pp ? wp & 1 : -1, vp[0], vp[1]};
  if (pj) ln[3] = {LJ, pj, (pj & 5) && (pj & 10), (uint8_t)pj, wj & 1, vj[0], vj[1]}; else ln[3] = {LT, 0, true, 15, wt & 1, 1, 1};
}
// tanteo: las negadas se apuntan en el momento; el resto al final y por orden de lances. 1/0 si alguien llega a 40, -1 si sigue
static inline int tally(const Lance *ln, const int *cd, int &a, int &b) {
  for (int L = 0; L < 4; L++) { int c = cd[L]; if (c < REF) continue; if (c == ORD) return ln[L].w == 0;
    int side, n; if (c < RRF) { side = c - REF; n = 1; } else { side = (c - RRF) / 3; n = AMT[(c - RRF) % 3]; }
    if (side) { b += n; if (b >= 40) return 0; } else { a += n; if (a >= 40) return 1; } }
  for (int L = 0; L < 4; L++) { int c = cd[L], side, e; const Lance &l = ln[L]; int st = c == PASO ? 0 : c < ACR ? AMT[c - ACC] : c < REF ? AMT[c - ACR] + 5 : -1;
    if (L < 2) { if (st < 0) continue; side = l.w; e = st ? st : 1; }
    else { if (l.w < 0) continue; if (st < 0) { side = c < RRF ? c - REF : (c - RRF) / 3; e = side ? l.v1 : l.v0; } else { side = l.w; e = (side ? l.v1 : l.v0) + st; } }
    if (side) { b += e; if (b >= 40) return 0; } else { a += e; if (a >= 40) return 1; } }
  return -1;
}
// acumulador para la web: por lance, posición, fila de fuerza, situación de los demás y nodo -> valor y frecuencia de cada acción
struct Bets { std::vector<double> d; int off[5], fil[5]; // nodo: 0 abrir(5) | 1-3 le envidan 2,5,10 (4) | 4 le echan órdago (2) | 5-7 envidó y le suben cinco más (2) | 8-10 envidó y le echan órdago (2)
  static constexpr int NV = 11 * (5 + 5 + 1);
  Bets() { int n = 0; for (int L = 0; L < 5; L++) { off[L] = n; fil[L] = K.nf[L]; n += K.nf[L] * ((L == LP || L == LJ) ? 4 : 1); } d.assign((size_t)n * 4 * NV, 0); }
  int rows() const { return (int)(d.size() / (4 * NV)); }
  inline double *at(int L, int p, int h, int act, int nodo) { int s = 0; if (L == LP || L == LJ) s = ((act >> ((p + 2) & 3) & 1) ? 2 : 0) + (((act >> ((p + 1) & 3) & 1) && (act >> ((p + 3) & 3) & 1)) ? 1 : 0); return &d[((size_t)(off[L] + K.fila[L][h] * ((L == LP || L == LJ) ? 4 : 1) + s) * 4 + p) * NV + nodo * 11]; }
  void add(const Bets &o) { for (size_t i = 0; i < d.size(); i++) d[i] += o.d[i]; }
};
struct Playout {
  Strat *st; RNG *rng; const float (*Wn)[40]; int A0, B0; bool avg, train; float eps = 0, kap = 160; Bets *bets = nullptr; float iw = 1; bool rec = false; // kap: cuánto castiga el temblor cada error; iw y rec: al medir, peso de la situación y nodo que se apunta
  std::vector<double> *VA = nullptr;
  int h[4], ctx, q; Lance ln[4]; int code[4]; float *BL[4]; float uc[NCODE]; int uh; int curL;
  inline float finalValue(const int *cd) const { int a = A0, b = B0, r = tally(ln, cd, a, b); return r >= 0 ? (float)r : Wn[a][b]; }
  inline void blocks(int L) { for (int k = 0; k < 4; k++) if (ln[L].act >> k & 1) BL[k] = &st->A[st->at(ln[L].L, ctx, ln[L].pat, h[k])]; }
  inline void sigma(int k, int node, int n, float *s) const {
    const float *x = BL[k] + node * 2;
    if (avg) { float t = 0; for (int i = 0; i < n; i++) t += x[i * 2 + 1]; if (t > 1e-9f) { t = 1 / t; for (int i = 0; i < n; i++) s[i] = x[i * 2 + 1] * t; return; } }
    float t = 0; for (int i = 0; i < n; i++) { s[i] = x[i * 2] > 0 ? x[i * 2] : 0; t += s[i]; }
    if (t > 1e-12f) { t = 1 / t; for (int i = 0; i < n; i++) s[i] *= t; } else for (int i = 0; i < n; i++) s[i] = 1.f / n;
  }
  // temblor: de vez en cuando se prueba otra acción, tanto más cuanto menos cuesta; así las respuestas a jugadas raras se aprenden contra quien las haría
  inline void soft(int k, int node, int n, float *w) const { const float *x = BL[k] + node * 2; float t = 0, m = -1e30f, z = 0; for (int i = 0; i < n; i++) { t += x[i * 2 + 1]; m = std::max(m, x[i * 2]); } float c = kap / std::max(t, 1.f); for (int i = 0; i < n; i++) z += w[i] = std::exp(c * (x[i * 2] - m)) + 1e-4f; z = 1 / z; for (int i = 0; i < n; i++) w[i] *= z; }
  inline int pick(int k, int node, const float *s, int n) { float u = rng->uni(); if (eps > 0) { if (u < eps) { float w[5]; soft(k, node, n, w); s = w; u = rng->uni(); for (int i = 0; i < n - 1; i++) { if (u < w[i]) return i; u -= w[i]; } return n - 1; } u = (u - eps) / (1 - eps); } for (int i = 0; i < n - 1; i++) { if (u < s[i]) return i; u -= s[i]; } return n - 1; }
  static inline int opp(int i, int k) { return (i + (k ? 3 : 1)) & 3; }
  inline bool on(int L, int p) const { return ln[L].act >> p & 1; }
  int sampleLance(int L) {
    if (!ln[L].bet) return PASO; blocks(L); float s[5];
    for (int i = 0; i < 4; i++) { if (!on(L, i)) continue; sigma(i, nO(i), 5, s); int a = pick(i, nO(i), s, 5); if (a == 0) continue;
      if (a == 4) { for (int k = 0; k < 2; k++) { int j = opp(i, k); if (!on(L, j)) continue; sigma(j, nD(i, k), 2, s); if (pick(j, nD(i, k), s, 2)) return ORD; } return REF + (i & 1); }
      int z = a - 1; for (int k = 0; k < 2; k++) { int j = opp(i, k); if (!on(L, j)) continue; sigma(j, nE(i, z, k), 4, s); int b = pick(j, nE(i, z, k), s, 4); if (b == 0) continue; if (b == 1) return ACC + z;
        for (int m = 0; m < 2; m++) { int r = m ? (i + 2) & 3 : i; if (!on(L, r)) continue; int nn = b == 2 ? nR(i, z, k, m) : nX(i, z, k, m); sigma(r, nn, 2, s); if (pick(r, nn, s, 2)) return b == 2 ? ACR + z : ORD; }
        return RRF + (j & 1) * 3 + z; }
      return REF + (i & 1); }
    return PASO;
  }
  inline float U(int c) { if (!(uh >> c & 1)) { int cd[4] = {code[0], code[1], code[2], code[3]}; cd[curL] = c; uc[c] = finalValue(cd); uh |= 1 << c; } return (q & 1) ? 1 - uc[c] : uc[c]; }
  inline float nodeEv(int node, int n, const float *s, const float *v, float reach, int tipo) {
    float ev = 0; for (int i = 0; i < n; i++) ev += s[i] * v[i];
    if (train) { float *x = BL[q] + node * 2; for (int i = 0; i < n; i++) { x[i * 2] += v[i] - ev; x[i * 2 + 1] += reach * s[i]; } }
    else { if (bets && tipo >= 0) { double w = (double)reach * iw; double *d = bets->at(ln[curL].L, q, h[q], ln[curL].act, tipo); for (int i = 0; i < n; i++) { d[i] += w * v[i]; d[5 + i] += w * s[i]; } d[10] += w; }
      if (VA) { size_t o = (size_t)(BL[q] - st->A.data()) + node * 2; for (int i = 0; i < n; i++) { (*VA)[o + i * 2] += reach * v[i]; (*VA)[o + i * 2 + 1] += reach; } } }
    return ev;
  }
  float respRaise(int i, int z, int k, int m, bool ord, float reach) { // la pareja que envidó contesta a cinco más o a órdago
    for (; m < 2; m++) { int r = m ? (i + 2) & 3 : i; if (!on(curL, r)) continue; int nd = ord ? nX(i, z, k, m) : nR(i, z, k, m), ok = ord ? (int)ORD : ACR + z; float s[2]; sigma(r, nd, 2, s);
      if (r != q) { if (pick(r, nd, s, 2)) return U(ok); continue; }
      const bool r0 = rec; rec = false; float v[2]; v[1] = U(ok); v[0] = respRaise(i, z, k, m + 1, ord, reach * s[0]); return nodeEv(nd, 2, s, v, reach, r0 ? (ord ? 8 : 5) + z : -1); }
    return U(RRF + (opp(i, k) & 1) * 3 + z);
  }
  float respE(int i, int z, int k, float reach) {
    for (; k < 2; k++) { int j = opp(i, k); if (!on(curL, j)) continue; int nd = nE(i, z, k); float s[4]; sigma(j, nd, 4, s);
      if (j != q) { int b = pick(j, nd, s, 4); if (b == 0) continue; if (b == 1) return U(ACC + z); return respRaise(i, z, k, 0, b == 3, reach); }
      const bool r0 = rec; rec = false; float v[4]; v[0] = respE(i, z, k + 1, reach * s[0]); v[1] = U(ACC + z); v[2] = respRaise(i, z, k, 0, false, reach * s[2]); v[3] = respRaise(i, z, k, 0, true, reach * s[3]); return nodeEv(nd, 4, s, v, reach, r0 ? 1 + z : -1); }
    return U(REF + (i & 1));
  }
  float respD(int i, int k, float reach) {
    for (; k < 2; k++) { int j = opp(i, k); if (!on(curL, j)) continue; int nd = nD(i, k); float s[2]; sigma(j, nd, 2, s);
      if (j != q) { if (pick(j, nd, s, 2)) return U(ORD); continue; }
      const bool r0 = rec; rec = false; float v[2]; v[1] = U(ORD); v[0] = respD(i, k + 1, reach * s[0]); return nodeEv(nd, 2, s, v, reach, r0 ? 4 : -1); }
    return U(REF + (i & 1));
  }
  float open(int i, float reach) {
    for (; i < 4; i++) { if (!on(curL, i)) continue; float s[5]; sigma(i, nO(i), 5, s);
      if (i != q) { int a = pick(i, nO(i), s, 5); if (a == 0) continue; return a == 4 ? respD(i, 0, reach) : respE(i, a - 1, 0, reach); }
      const bool r0 = rec; rec = false; float v[5]; v[0] = open(i + 1, reach * s[0]); for (int z = 0; z < 3; z++) v[1 + z] = respE(i, z, 0, reach * s[1 + z]); v[4] = respD(i, 0, reach * s[4]); return nodeEv(nO(i), 5, s, v, reach, r0 ? 0 : -1); }
    return U(PASO);
  }
  inline void dist(int k, int node, int n, float *w) const { float s[5]; sigma(k, node, n, s); if (eps <= 0) { memcpy(w, s, n * 4); return; } soft(k, node, n, w); for (int i = 0; i < n; i++) w[i] = (1 - eps) * s[i] + eps * w[i]; }
  // mide cada decisión de envite poniendo a cada jugador en ella, con el peso de que los demás hayan llegado hasta ahí
  void measure(int mask) {
    const int L = curL; float o[4][5]; for (int i = 0; i < 4; i++) if (on(L, i)) dist(i, nO(i), 5, o[i]);
    for (q = 0; q < 4; q++) { if (!on(L, q) || !(mask >> q & 1)) continue;
      float w = 1; for (int j = 0; j < q; j++) if (on(L, j)) w *= o[j][0]; iw = w; rec = true; open(q, 1.f);
      { int z = rng->below(3), k = rng->below(2), t = rng->below(2), j = opp(q, k); if (on(L, j)) { float d[4], y = w * o[q][1 + z]; // él envidó y le suben
          if (k && on(L, opp(q, 0))) { dist(opp(q, 0), nE(q, z, 0), 4, d); y *= d[0]; } dist(j, nE(q, z, k), 4, d); iw = y * d[2 + t]; rec = true; respRaise(q, z, k, 0, t, 1.f); } }
      int i = opp(q, rng->below(2)), a = 1 + rng->below(4); if (!on(L, i)) continue;
      w = o[i][a]; for (int j = 0; j < i; j++) if (on(L, j)) w *= o[j][0];
      const int k = opp(i, 0) == q ? 0 : 1; if (k) { int j = opp(i, 0); if (on(L, j)) { float d[4]; if (a == 4) dist(j, nD(i, 0), 2, d); else dist(j, nE(i, a - 1, 0), 4, d); w *= d[0]; } }
      iw = w; rec = true; if (a == 4) respD(i, k, 1.f); else respE(i, a - 1, k, 1.f);
    }
    rec = false;
  }
  // juega los lances: actualiza (o mide) a los jugadores de la máscara y devuelve el valor para la pareja de q0
  float run(int ctx_, int mask, int q0, int solo = -1) {
    ctx = ctx_; setupLances(h, ln); for (int L = 0; L < 4; L++) code[L] = sampleLance(L);
    float base = finalValue(code), val = base; int a = A0, b = B0;
    for (int L = 0; L < 4; L++) {
      if (ln[L].bet && (solo < 0 || solo == L)) { curL = L; uh = 0; blocks(L); if (bets) measure(mask); else for (q = 0; q < 4; q++) if ((mask >> q & 1) && on(L, q)) { float v = open(0, 1.f); if (q == q0) val += ((q & 1) ? 1 - v : v) - base; } }
      int c = code[L]; if (c == ORD) break; if (c >= REF) { int s, n; if (c < RRF) { s = c - REF; n = 1; } else { s = (c - RRF) / 3; n = AMT[(c - RRF) % 3]; } if (s) b += n; else a += n; if (a >= 40 || b >= 40) break; }
    }
    return (q0 & 1) ? 1 - val : val;
  }
};
struct Acc { std::vector<double> cut, dif, dif2, n, later, laterN, all, v, vN, dl, ca;
  Acc() { size_t m = 3 * 4 * NH; cut.assign(m, 0); dif = dif2 = n = later = laterN = all = v = vN = dl = ca = cut; }
  void add(const Acc &o) { auto f = [](std::vector<double> &x, const std::vector<double> &y) { for (size_t i = 0; i < x.size(); i++) x[i] += y[i]; }; f(cut, o.cut); f(dif, o.dif); f(dif2, o.dif2); f(n, o.n); f(later, o.later); f(laterN, o.laterN); f(all, o.all); f(v, o.v); f(vN, o.vN); f(dl, o.dl); f(ca, o.ca); }
};
struct Out { Lance ln[4]; int cd[4]; };
struct State {
  bool corrido = false; float eps = 0.02f; int a = 0, b = 0; Strat st; float Wn[40][40];
  std::vector<float> V2, V3, X, X1; std::vector<uint8_t> dm, dm1; std::vector<int16_t> nat; // valor al empezar la 2.a y la 3.a ronda; valor y descarte óptimos si hay mus
  static const Discards &D() { static Discards d; return d; }
  State() { V2.assign(4 * NH, .5f); V3 = X = X1 = V2; dm.assign(4 * NH, 15); dm1 = dm;
    nat.resize(1 << 16); double c = 0; int h = 0; for (int i = 0; i < (1 << 16); i++) { while (h < NH - 1 && c + T.prob[h] < (i + .5) / (1 << 16)) { c += T.prob[h]; h++; } nat[i] = h; } }
  float kap = 160; // el temblor se mide en tantos: a cada marcador, lo que vale uno
  void setW(const double *W) { for (int x = 0; x < 40; x++) for (int y = 0; y < 40; y++) Wn[x][y] = (float)(1 - W[y * 40 + x]); double u = ((a < 39 ? W[(a + 1) * 40 + b] : 1.0) - (b < 39 ? W[a * 40 + b + 1] : 0.0)) / 2; kap = (float)(2.5 / std::max(.01, u)); }
  void best(const std::vector<float> &V, std::vector<float> &x, std::vector<uint8_t> &m) { const Discards &d = D();
    for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { float best = -1; int bm = 15; for (auto &o : d.v[h]) { float e = 0; for (auto &q : o.d) e += q.p * V[p * NH + q.to]; if (e > best) { best = e; bm = o.mask; } } x[p * NH + h] = best; m[p * NH + h] = bm; } }
  void discards() { best(V3, X1, dm1); best(V2, X, dm); }
  inline void cutS(int r, int p, int h, bool avg, float *s) const {
    size_t i = ((size_t)(r * 4 + p) * NH + h) * 2; if (avg) { float t = st.CS[i] + st.CS[i + 1]; if (t > 1e-9f) { s[0] = st.CS[i] / t; s[1] = 1 - s[0]; return; } }
    float x = st.CR[i] > 0 ? st.CR[i] : 0, y = st.CR[i + 1] > 0 ? st.CR[i + 1] : 0, t = x + y; if (t > 1e-12f) { s[0] = x / t; s[1] = y / t; } else s[0] = s[1] = .5f;
  }
  inline int handFrom(uint8_t *dk, int &n, RNG &g) { int id = 0; for (int k = 0; k < 4; k++) { int x = g.below(n); id = id * 8 + dk[x]; dk[x] = dk[--n]; } return T.id[id]; }
  inline int redraw(int h, int m, uint8_t *dk, int &n, RNG &g) { int id = 0; for (int k = 0; k < 4; k++) { int c = T.c[h][k]; if (m >> k & 1) { int x = g.below(n); c = dk[x]; dk[x] = dk[--n]; } id = id * 8 + c; } return T.id[id]; }
  // con «es mano quien corta» (art. 6) se rotan los asientos al jugar los lances
  inline float play(int p, int r, int q, const int *hh, Playout &P) { if (!corrido) { memcpy(P.h, hh, 16); return P.run(p + 4 * r, 1 << q, q); } for (int k = 0; k < 4; k++) P.h[k] = hh[(p + k) & 3]; int z = (q - p) & 3; return P.run(p + 4 * r, 1 << z, z); }
  // r: ronda (0 primeras cartas, 1 tras un descarte, 2 tras dos: se juega). forced: los anteriores han dado mus
  void pass(int r, int q, Playout &P, Acc &ac, bool train, bool avg, bool forced) {
    RNG &g = *P.rng; uint8_t dk[40]; int hh[4]; float s[2]; int hq = (g.next() >> 63) ? (int)g.below(NH) : nat[g.next() >> 48];
    for (int tries = 0;; tries++) { memcpy(dk, T.deck[hq], 36); int n = 36; hh[q] = hq; const bool lax = tries >= cap[r][q];
      for (int p = 0; p < 4; p++) if (p != q) hh[p] = handFrom(dk, n, g);
      bool ok = true;
      if (r >= 1) { for (int p = 0; p < 4 && ok; p++) if (p != q) { cutS(0, p, hh[p], avg, s); if (g.uni() < s[0]) ok = lax; } if (!ok) continue; for (int p = 0; p < 4; p++) if (p != q) hh[p] = redraw(hh[p], dm[p * NH + hh[p]], dk, n, g); }
      if (r == 2) { for (int p = 0; p < 4 && ok; p++) if (p != q) { cutS(1, p, hh[p], avg, s); if (g.uni() < s[0]) ok = (tries & 7) == 7; } if (!ok) continue;
        for (int p = 0; p < 4; p++) if (p != q) { int m = dm1[p * NH + hh[p]]; if (n < __builtin_popcount(m)) break; hh[p] = redraw(hh[p], m, dk, n, g); }
        size_t I = (size_t)(8 + q) * NH + hq; memcpy(P.h, hh, 16); ac.v[I] += P.run(8, 1 << q, q); ac.vN[I]++; return; }
      if (forced) for (int p = 0; p < q && ok; p++) { cutS(r, p, hh[p], avg, s); if (g.uni() < s[0]) ok = lax; }
      if (ok) break; }
    size_t I = (size_t)(r * 4 + q) * NH + hq; float sq[2] = {0, 1}, vc = 0;
    for (int p = forced ? q : 0; p < 4; p++) {
      if (p == q) { cutS(r, q, hq, avg, sq); vc = play(q, r, q, hh, P); continue; }
      cutS(r, p, hh[p], avg, s);
      if (g.uni() < s[0]) { float vm = play(p, r, q, hh, P); if (p < q) { ac.v[I] += vm; ac.vN[I]++; return; } ac.later[I] += vm; ac.laterN[I]++; ac.dl[I] += vc - vm; finish(I, vc, vm, sq, ac, train, forced); return; }
    }
    ac.all[I]++; ac.ca[I] += vc; finish(I, vc, (r ? X1 : X)[q * NH + hq], sq, ac, train, forced);
  }
  inline void finish(size_t I, float vc, float vm, const float *s, Acc &ac, bool train, bool forced) {
    float ev = s[0] * vc + s[1] * vm, d = vc - vm; ac.cut[I] += vc; ac.dif[I] += d; ac.dif2[I] += d * d; ac.n[I]++; if (!forced) { ac.v[I] += ev; ac.vN[I]++; }
    if (train) { st.CR[I * 2] += vc - ev; st.CR[I * 2 + 1] += vm - ev; st.CS[I * 2] += s[0]; st.CS[I * 2 + 1] += s[1]; }
  }
  // reparte, resuelve el mus con las estrategias y deja las manos listas en P.h; devuelve el contexto
  int deal(Playout &P, bool avg, int *rounds = nullptr, int *cut = nullptr) {
    RNG &g = *P.rng; uint8_t dk[40]; int hh[4], n = 40; float s[2]; for (int r = 0, m = 0; r < 8; r++) for (int k = 0; k < CNT[r]; k++) dk[m++] = r;
    for (int p = 0; p < 4; p++) hh[p] = handFrom(dk, n, g); int cutter = -1, r = 0;
    for (;; r++) { if (r == 2) { cutter = 0; break; } for (int p = 0; p < 4 && cutter < 0; p++) { cutS(r, p, hh[p], avg, s); float c = s[0]; if (P.eps > 0) c = c * (1 - P.eps) + P.eps * .5f; if (g.uni() < c) cutter = p; } if (cutter >= 0) break;
      const uint8_t *M = r ? dm1.data() : dm.data(); int need = 0; for (int p = 0; p < 4; p++) need += __builtin_popcount(M[p * NH + hh[p]]);
      if (n < need) { n = 0; int c[8]; memcpy(c, CNT, sizeof c); for (int p = 0; p < 4; p++) for (int k = 0; k < 4; k++) c[T.c[hh[p]][k]]--; for (int x = 0; x < 8; x++) for (int k = 0; k < c[x]; k++) dk[n++] = x; }
      for (int p = 0; p < 4; p++) hh[p] = redraw(hh[p], M[p * NH + hh[p]], dk, n, g); }
    if (rounds) *rounds = r; if (cut) *cut = cutter; for (int k = 0; k < 4; k++) P.h[k] = corrido && r < 2 ? hh[(cutter + k) & 3] : hh[k]; return r == 2 ? 8 : cutter + 4 * r;
  }
  int cap[3][4] = {{80, 80, 80, 80}, {80, 80, 80, 80}, {80, 80, 80, 80}};
  void caps(bool avg) { double m[4]; for (int p = 0; p < 4; p++) { m[p] = 0; for (int h = 0; h < NH; h++) { float s[2]; cutS(0, p, h, avg, s); m[p] += T.prob[h] * s[1]; } }
    for (int q = 0; q < 4; q++) { double a = 1, f = 1; for (int p = 0; p < 4; p++) { if (p != q) a *= m[p]; if (p < q) f *= m[p]; } cap[1][q] = a < .01 ? 1 : (int)std::min(80.0, 6 / a); cap[2][q] = cap[1][q]; cap[0][q] = f < .01 ? 20 : (int)std::min(80.0, 6 / f); } }
  static inline bool conJuego(const int *h) { const bool a = T.j[h[0]] || T.j[h[2]], b = T.j[h[1]] || T.j[h[3]]; return a == b; } // se envida a juego o al punto
  static inline int conPares(const int *h) { if (!((T.p[h[0]] || T.p[h[2]]) && (T.p[h[1]] || T.p[h[3]]))) return 0; int m = 0; for (int k = 0; k < 4; k++) if (T.p[h[k]] >= 100) m |= 1 << k; return m; } // quién lleva medias o duples
  // n4: manos completas (aprenden los cuatro), más un refuerzo de lo que sale poco: juego y punto, y medias y duples; n1/nf: decisión de cortar; n2: rondas tras el descarte
  void runPasses(size_t n4, size_t n1, size_t nf, size_t n2, uint64_t seed, bool train, bool avg, Acc &out, int nth, Bets *bets = nullptr) {
    caps(avg); std::vector<Acc> ac(nth); std::vector<std::unique_ptr<Bets>> bt(nth); std::vector<std::thread> th;
    for (int t = 0; t < nth; t++) th.emplace_back([&, t] {
      RNG g(seed * 1000003 + t); Playout P; P.st = &st; P.rng = &g; P.Wn = Wn; P.A0 = a; P.B0 = b; P.avg = avg; P.train = train; P.kap = kap; P.eps = train ? eps : 0.f; if (bets) { bt[t] = std::make_unique<Bets>(); P.eps = eps; }
      P.bets = bets ? bt[t].get() : nullptr; for (size_t i = 0; i < n4 / nth; i++) { int c = deal(P, avg); P.run(c, 15, 0); }
      for (size_t i = 0; i < n4 / nth; i++) { int c; do c = deal(P, avg); while (!conJuego(P.h)); P.run(c, 15, 0, 3); }
      for (size_t i = 0; i < n4 / 2 / nth; i++) { int c, m; do { c = deal(P, avg); m = conPares(P.h); } while (!m); P.run(c, m, 0, 2); }
      P.bets = nullptr; if (!train) P.eps = 0;
      for (size_t i = 0; i < n1 / nth; i++) pass(0, i & 3, P, ac[t], train, avg, false);
      for (size_t i = 0; i < nf / nth; i++) pass(0, 1 + i % 3, P, ac[t], train, avg, true);
      for (size_t i = 0; i < n2 / nth; i++) pass(1, i & 3, P, ac[t], train, avg, false);
      for (size_t i = 0; i < n2 / 3 / nth; i++) pass(2, i & 3, P, ac[t], train, avg, false); });
    for (auto &x : th) x.join(); for (auto &x : ac) out.add(x); if (bets) for (auto &x : bt) bets->add(*x);
  }
  void hand(Playout &P, Out &o, int *rounds = nullptr, int *cut = nullptr) { P.avg = true; P.train = false; P.eps = 0; P.ctx = deal(P, true, rounds, cut); setupLances(P.h, P.ln); for (int L = 0; L < 4; L++) o.cd[L] = P.sampleLance(L); memcpy(o.ln, P.ln, sizeof o.ln); }
  void updV2(const Acc &ac, float w) { for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) for (int r = 1; r < 3; r++) { size_t I = (size_t)(4 * r + p) * NH + h; auto &V = r == 1 ? V2 : V3; if (ac.vN[I] > 0) { float x = ac.v[I] / ac.vN[I]; V[p * NH + h] += w * (x - V[p * NH + h]); } } }
  double winProb(const Acc &ac) const { double t = 0; for (int p = 0; p < 4; p++) { double s = 0; for (int h = 0; h < NH; h++) { size_t I = (size_t)p * NH + h; s += T.prob[h] * (ac.vN[I] > 0 ? ac.v[I] / ac.vN[I] : .5); } t += (p & 1) ? 1 - s : s; } return t / 4; }
  void discount(float r, float s) { float *x = st.A.data(); size_t n = st.A.size(); for (size_t i = 0; i < n; i += 2) { x[i] *= r; x[i + 1] *= s; } for (auto &y : st.CR) y *= r; for (auto &y : st.CS) y *= s; }
  void resetAvg() { float *x = st.A.data(); size_t n = st.A.size(); for (size_t i = 1; i < n; i += 2) x[i] = 0; std::fill(st.CS.begin(), st.CS.end(), 0.f); }
};
