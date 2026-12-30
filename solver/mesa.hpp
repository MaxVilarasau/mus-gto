// Mus GTO · mesa. De lo que se cree de cada mano a los cinco lances resueltos y a lo que vale cada mano con el marcador que sea.
// Como el núcleo, sin biblioteca estándar: sirve igual para el programa que para la página.
#pragma once
#include "nucleo.hpp"
namespace mus {
enum { S0 = 0, SG = 0, SC = 1, SP = 2, SJ = 11, ST = 20, NS = 21 };                  // soluciones de un reparto: grande, chica, pares y juego según quién tiene, punto
struct Salida { float N[2][KP], D[2][KP], V[2][8]; };                                // tantos por enseñar, por negadas (41: órdago) y lo que queda por apuntar tras una negada
EN void cero(void *p, int n) { char *c = (char *)p; for (int i = 0; i < n; i++) c[i] = 0; }

struct Marcador {
  int mx[2], my[2]; float fin[2][40][40], u;                                         // por pareja: lo que le falta, lo que le falta al rival y probabilidad de ganar tras la mano; u: lo que vale un tanto
  float vale(int p, int x, int y) const { return x >= mx[p] ? 1 : y >= my[p] ? 0 : fin[p][x][y]; }
  // W[x*40+y]: prob. de ganar de la pareja mano con x tantos contra y. Al acabar la mano es mano la otra pareja
  void pon(int a, int b, const float *W) {
    mx[0] = my[1] = 40 - a; my[0] = mx[1] = 40 - b; for (int x = 0; x < mx[0]; x++) for (int y = 0; y < my[0]; y++) { fin[0][x][y] = 1 - W[(b + y) * 40 + a + x]; fin[1][y][x] = W[(b + y) * 40 + a + x]; }
    u = .25f * (vale(0, 1, 0) - vale(0, 0, 1) + vale(1, 1, 0) - vale(1, 0, 1)); }
};
struct Lista { int n; struct { i8 l, k; float p; } e[2 * KP + 16]; void mete(int l, int k, float p) { if (p > 1e-9f) { e[n].l = l; e[n].k = k; e[n].p = p; n++; } } };
typedef float Tab[40][40];

// Tanteo de una mano: las negadas se apuntan en el momento; lo demás, al final y por orden de lances
struct Tanteo {
  int mx, my; float n[4]; Lista Nl[4], Dl[4], Vl[2][2];                              // por lance: prob. de que se enseñe, tantos si se enseña, negadas y valores pendientes de pares y juego
  float V, gN[4][2][KP], gD[4][2][KP];                                               // resultado y lo que valdría cada desenlace de cada lance
  static void conv(const Tab &B, Tab &R, const Lista &l, int mx, int my) {
    for (int x = 0; x < mx; x++) for (int y = 0; y < my; y++) R[x][y] = 0;
    for (int i = 0; i < l.n; i++) { const float p = l.e[i].p; const int k = l.e[i].k;
      if (l.e[i].l == 0) { const int t = k >= mx ? 0 : mx - k; for (int x = 0; x < t; x++) { const float *b = B[x + k]; float *r = R[x]; for (int y = 0; y < my; y++) r[y] += p * b[y]; } for (int x = t; x < mx; x++) { float *r = R[x]; for (int y = 0; y < my; y++) r[y] += p; } }
      else if (k < my) for (int x = 0; x < mx; x++) { const float *b = B[x] + k; float *r = R[x]; for (int y = 0; y < my - k; y++) r[y] += p * b[y]; } }
  }
  static void avanza(const Tab &F, Tab &R, const Lista &l, int mx, int my, float esc) { // R += lo que llega; lo que pasa de 40 se pierde (ya hay ganador)
    for (int i = 0; i < l.n; i++) { const float p = l.e[i].p * esc; const int k = l.e[i].k;
      if (l.e[i].l == 0) { for (int x = 0; x + k < mx; x++) { const float *f = F[x]; float *r = R[x + k]; for (int y = 0; y < my; y++) r[y] += p * f[y]; } }
      else if (k < my) for (int x = 0; x < mx; x++) { const float *f = F[x]; float *r = R[x] + k; for (int y = 0; y < my - k; y++) r[y] += p * f[y]; } } }
  static float punta(const Tab &F, const Tab &B, int l, int k, int mx, int my) { // suma de F por B tras apuntar k tantos a un lado
    float t = 0; if (l == 0) { for (int x = 0; x < mx; x++) { const float *f = F[x]; if (x + k < mx) { const float *b = B[x + k]; for (int y = 0; y < my; y++) t += f[y] * b[y]; } else for (int y = 0; y < my; y++) t += f[y]; } }
    else for (int x = 0; x < mx; x++) { const float *f = F[x], *b = B[x] + k; for (int y = 0; y + k < my; y++) t += f[y] * b[y]; } return t; }
  static float masa(const Tab &F, int mx, int my) { float t = 0; for (int x = 0; x < mx; x++) for (int y = 0; y < my; y++) t += F[x][y]; return t; }
  static void nada(Tab &F, int mx, int my) { for (int x = 0; x < mx; x++) for (int y = 0; y < my; y++) F[x][y] = 0; }

  void prepara(const Salida *S, bool junto) {
    for (int m = 0; m < 4; m++) { Nl[m].n = Dl[m].n = 0; const Salida &s = S[m]; float t = 0; for (int l = 0; l < 2; l++) for (int k = 0; k <= 40; k++) t += s.N[l][k];
      if (junto) { n[m] = 1; float z[2][KP]; for (int l = 0; l < 2; l++) { for (int k = 0; k < KP; k++) z[l][k] = s.N[l][k]; z[l][41] += s.D[l][41]; for (int k = 0; k <= 40; k++) if (s.D[l][k] > 0) { if (m < 2) z[l][k] += s.D[l][k]; else for (int v = 0; v < 8; v++) z[l][k + v > 40 ? 40 : k + v] += s.D[l][k] * s.V[l][v]; } for (int k = 0; k < KP; k++) Nl[m].mete(l, k, z[l][k]); } }
      else { n[m] = t; const float it = t > 1e-9f ? 1 / t : 0; for (int l = 0; l < 2; l++) { for (int k = 0; k <= 40; k++) Nl[m].mete(l, k, s.N[l][k] * it); for (int k = 0; k < KP; k++) Dl[m].mete(l, k, s.D[l][k]); if (m >= 2) { Vl[m - 2][l].n = 0; for (int v = 0; v < 8; v++) Vl[m - 2][l].mete(l, v, s.V[l][v]); } } } }
  }
  // lejos del final: todo seguido, por orden de lances
  void lejos(const Tab &fin, const Salida *S, const bool (*pide)[KP], bool grad) {
    static Tab B[4], F[4]; prepara(S, true); conv(fin, B[3], Nl[3], mx, my); conv(B[3], B[2], Nl[2], mx, my); conv(B[2], B[1], Nl[1], mx, my);
    V = 0; for (int i = 0; i < Nl[0].n; i++) { const int k = Nl[0].e[i].k; V += Nl[0].e[i].p * (Nl[0].e[i].l ? (k >= my ? 0 : B[1][0][k]) : (k >= mx ? 1 : B[1][k][0])); } if (!grad) return;
    nada(F[0], mx, my); F[0][0][0] = 1; for (int m = 1; m < 4; m++) { nada(F[m], mx, my); avanza(F[m - 1], F[m], Nl[m - 1], mx, my, 1); }
    for (int m = 0; m < 4; m++) { const float t = masa(F[m], mx, my), it = t > 0 ? 1 / t : 0; const Tab &b = m == 3 ? fin : B[m + 1];
      for (int l = 0; l < 2; l++) for (int k = 0; k <= 40; k++) if (pide[m][k]) gN[m][l][k] = it * punta(F[m], b, l, k, mx, my);
      for (int l = 0; l < 2; l++) for (int k = 0; k <= 40; k++) if (pide[m][k]) { if (m < 2) gD[m][l][k] = gN[m][l][k]; else { float s = 0, w = 0; for (int v = 0; v < 8; v++) { const int kk = k + v > 40 ? 40 : k + v; if (S[m].V[l][v] > 0 && pide[m][kk]) { s += S[m].V[l][v] * gN[m][l][kk]; w += S[m].V[l][v]; } } gD[m][l][k] = w > 0 ? s / w : gN[m][l][k]; } } }
  }
  // cerca del final: en dos tiempos, primero las negadas y luego lo que se enseña. Estado: qué lances se han negado y a favor de quién
  void cerca(const Tab &fin, const Salida *S, const bool (*pide)[KP], bool grad) {
    static Tab BJ[3], BP[3][3], BC[2][3][3], BG[2][2][3][3], A3[2][2][3], A2[2][2], A1[2]; prepara(S, false); const int c = mx * my; (void)c;
    auto copia = [&](const Tab &a, Tab &b) { for (int x = 0; x < mx; x++) for (int y = 0; y < my; y++) b[x][y] = a[x][y]; };
    conv(fin, BJ[0], Nl[3], mx, my); for (int l = 0; l < 2; l++) conv(fin, BJ[1 + l], Vl[1][l], mx, my);
    for (int j = 0; j < 3; j++) { conv(BJ[j], BP[0][j], Nl[2], mx, my); for (int l = 0; l < 2; l++) conv(BJ[j], BP[1 + l][j], Vl[0][l], mx, my); }
    for (int p = 0; p < 3; p++) for (int j = 0; j < 3; j++) { conv(BP[p][j], BC[0][p][j], Nl[1], mx, my); copia(BP[p][j], BC[1][p][j]); }
    for (int q = 0; q < 2; q++) for (int p = 0; p < 3; p++) for (int j = 0; j < 3; j++) { conv(BC[q][p][j], BG[0][q][p][j], Nl[0], mx, my); copia(BC[q][p][j], BG[1][q][p][j]); }
    // antes de las negadas de cada lance: R = n·(se enseña) + suma de negadas
    auto antes = [&](Tab &R, const Tab &en, const Tab *n0, const Tab *n1, int m) { const float w = n[m]; for (int x = 0; x < mx; x++) for (int y = 0; y < my; y++) R[x][y] = w * en[x][y];
      for (int i = 0; i < Dl[m].n; i++) { const float p = Dl[m].e[i].p; const int k = Dl[m].e[i].k, l = Dl[m].e[i].l; const Tab &B = l ? *n1 : *n0;
        if (l == 0) { for (int x = 0; x < mx; x++) { float *r = R[x]; if (x + k < mx) { const float *b = B[x + k]; for (int y = 0; y < my; y++) r[y] += p * b[y]; } else for (int y = 0; y < my; y++) r[y] += p; } }
        else if (k < my) for (int x = 0; x < mx; x++) { float *r = R[x]; const float *b = B[x] + k; for (int y = 0; y < my - k; y++) r[y] += p * b[y]; } } };
    for (int g = 0; g < 2; g++) for (int q = 0; q < 2; q++) for (int p = 0; p < 3; p++) antes(A3[g][q][p], BG[g][q][p][0], &BG[g][q][p][1], &BG[g][q][p][2], 3);
    for (int g = 0; g < 2; g++) for (int q = 0; q < 2; q++) antes(A2[g][q], A3[g][q][0], &A3[g][q][1], &A3[g][q][2], 2);
    for (int g = 0; g < 2; g++) antes(A1[g], A2[g][0], &A2[g][1], &A2[g][1], 1);
    V = n[0] * A1[0][0][0]; for (int i = 0; i < Dl[0].n; i++) { const int k = Dl[0].e[i].k; V += Dl[0].e[i].p * (Dl[0].e[i].l ? (k >= my ? 0 : A1[1][0][k]) : (k >= mx ? 1 : A1[1][k][0])); }
    if (!grad) return;
    static Tab F1[2], F2[2][2], F3[2][2][3], F4[2][2][3][3], H1[2][3][3], H2[3][3], H3[3], Z; nada(Z, mx, my); Z[0][0] = 1;
    auto suma = [&](const Tab &a, Tab &b, float w) { for (int x = 0; x < mx; x++) for (int y = 0; y < my; y++) b[x][y] += w * a[x][y]; };
    auto sale = [&](const Tab &F, Tab &en, Tab &n0, Tab &n1, int m) { suma(F, en, n[m]); Lista a, b; a.n = b.n = 0; for (int i = 0; i < Dl[m].n; i++) (Dl[m].e[i].l ? b : a).mete(Dl[m].e[i].l, Dl[m].e[i].k, Dl[m].e[i].p); avanza(F, n0, a, mx, my, 1); avanza(F, n1, b, mx, my, 1); };
    for (int g = 0; g < 2; g++) { nada(F1[g], mx, my); for (int q = 0; q < 2; q++) { nada(F2[g][q], mx, my); for (int p = 0; p < 3; p++) { nada(F3[g][q][p], mx, my); for (int j = 0; j < 3; j++) nada(F4[g][q][p][j], mx, my); } } }
    sale(Z, F1[0], F1[1], F1[1], 0); for (int g = 0; g < 2; g++) sale(F1[g], F2[g][0], F2[g][1], F2[g][1], 1); for (int g = 0; g < 2; g++) for (int q = 0; q < 2; q++) sale(F2[g][q], F3[g][q][0], F3[g][q][1], F3[g][q][2], 2);
    for (int g = 0; g < 2; g++) for (int q = 0; q < 2; q++) for (int p = 0; p < 3; p++) sale(F3[g][q][p], F4[g][q][p][0], F4[g][q][p][1], F4[g][q][p][2], 3);
    float ma[4] = {1, 0, 0, 0}, VN[4] = {A1[0][0][0], 0, 0, 0}; auto junta = [&](const Tab &F, const Tab &B) { float t = 0; for (int x = 0; x < mx; x++) for (int y = 0; y < my; y++) t += F[x][y] * B[x][y]; return t; };
    for (int g = 0; g < 2; g++) { ma[1] += masa(F1[g], mx, my); VN[1] += junta(F1[g], A2[g][0]); for (int q = 0; q < 2; q++) { ma[2] += masa(F2[g][q], mx, my); VN[2] += junta(F2[g][q], A3[g][q][0]); for (int p = 0; p < 3; p++) { ma[3] += masa(F3[g][q][p], mx, my); VN[3] += junta(F3[g][q][p], BG[g][q][p][0]); } } }
    // negadas
    for (int l = 0; l < 2; l++) for (int k = 0; k <= 40; k++) { if (pide[0][k]) gD[0][l][k] = punta(Z, A1[1], l, k, mx, my); if (pide[1][k]) { float t = 0; for (int g = 0; g < 2; g++) t += punta(F1[g], A2[g][1], l, k, mx, my); gD[1][l][k] = t / ma[1]; }
      if (pide[2][k]) { float t = 0; for (int g = 0; g < 2; g++) for (int q = 0; q < 2; q++) t += punta(F2[g][q], A3[g][q][1 + l], l, k, mx, my); gD[2][l][k] = t / ma[2]; }
      if (pide[3][k]) { float t = 0; for (int g = 0; g < 2; g++) for (int q = 0; q < 2; q++) for (int p = 0; p < 3; p++) t += punta(F3[g][q][p], BG[g][q][p][1 + l], l, k, mx, my); gD[3][l][k] = t / ma[3]; } }
    // lo que se enseña: G(l,k) más lo que ya no depende de este lance
    for (int q = 0; q < 2; q++) for (int p = 0; p < 3; p++) for (int j = 0; j < 3; j++) { nada(H1[q][p][j], mx, my); avanza(F4[0][q][p][j], H1[q][p][j], Nl[0], mx, my, 1); suma(F4[1][q][p][j], H1[q][p][j], 1); }
    for (int p = 0; p < 3; p++) for (int j = 0; j < 3; j++) { nada(H2[p][j], mx, my); avanza(H1[0][p][j], H2[p][j], Nl[1], mx, my, 1); suma(H1[1][p][j], H2[p][j], 1); }
    for (int j = 0; j < 3; j++) { nada(H3[j], mx, my); avanza(H2[0][j], H3[j], Nl[2], mx, my, 1); for (int l = 0; l < 2; l++) avanza(H2[1 + l][j], H3[j], Vl[0][l], mx, my, 1); }
    for (int m = 0; m < 4; m++) { const float w = ma[m] * n[m], iw = w > 1e-9f ? 1 / w : 0; float s = 0; auto G = [&](int l, int k) { float t = 0;
        if (m == 0) { for (int q = 0; q < 2; q++) for (int p = 0; p < 3; p++) for (int j = 0; j < 3; j++) t += punta(F4[0][q][p][j], BC[q][p][j], l, k, mx, my); } else if (m == 1) { for (int p = 0; p < 3; p++) for (int j = 0; j < 3; j++) t += punta(H1[0][p][j], BP[p][j], l, k, mx, my); }
        else if (m == 2) { for (int j = 0; j < 3; j++) t += punta(H2[0][j], BJ[j], l, k, mx, my); } else t = punta(H3[0], fin, l, k, mx, my); return t * iw; };
      for (int i = 0; i < Nl[m].n; i++) s += Nl[m].e[i].p * G(Nl[m].e[i].l, Nl[m].e[i].k); const float co = VN[m] / ma[m] - s;
      for (int l = 0; l < 2; l++) for (int k = 0; k <= 40; k++) if (pide[m][k]) gN[m][l][k] = iw > 0 ? co + G(l, k) : gD[m][l][k]; }
  }
  void cuenta(const Marcador &M, int pareja, const Salida *S, const bool (*pide)[KP], bool grad) { mx = M.mx[pareja]; my = M.my[pareja]; if (mx * my > 270 || (mx > 20 && my > 20)) lejos(M.fin[pareja], S, pide, grad); else cerca(M.fin[pareja], S, pide, grad); }
};

static const float TOPE = .03f;                                                       // cerca del final el tanto se dispara: ahí se afina más
struct Mesa {
  const Tablas *T; Lance *L; Marcador M; Costumbre C; float lamT;                    // lamT: tantos que hace falta ganar para salirse de la costumbre
  float b[4][NH]; i16 z[8], s[8]; int nz, ns, prof;                                  // lo que se cree de cada uno; envites y subidas posibles
  float *R[NS]; int reloj[NS]; bool hay[NS];                                         // exponentes de cada solución (para seguir desde ahí)
  float BL[5][4][NG][MC], peso[5][4], qp[4][NH][4], qj[4][NH][4];                    // creencias por clases; prob. de que otro tenga pares (o juego) de cada valor, vista desde mi mano
  float gN[5][4][2][KP][MC], gD[5][4][2][KP][MC], Pv[4][2][MC][8], Pd[4][2][MC][8]; bool pide[4][KP], util;
  Salida sg[4][MC], sc[4][MC], st[4][MC], sp[16][4][52 * MS + 1], sj[16][4][8 * MS + 1]; int ms; Tanteo TT; float pm[4 * MC * 2 * 2 * KP];
  static int patron(int on) { const int a = on & 5, c = on & 10; if (!a || !c) return -1; return (a == 1 ? 0 : a == 4 ? 1 : 2) * 3 + (c == 2 ? 0 : c == 8 ? 1 : 2); }
  static int quienes(int p) { static const int A[3] = {1, 4, 5}, B[3] = {2, 8, 10}; return A[p / 3] | B[p % 3]; }
  int ci(int l, int h) const { return T->cl[l][h] < 0 ? -1 : ms == 1 ? T->cl[l][h] : T->cl[l][h] * 3 + T->sb[l][h]; }
  int nk(int l) const { return T->nc[l] * ms; }
  float lambda() const { return lamT * (M.u < TOPE ? M.u : TOPE); }

  void creencias(int solo = -1) {
    for (int l = 0; l < 5; l++) for (int j = 0; j < 4; j++) { if (solo >= 0 && l != solo) continue; peso[l][j] = 0; for (int h = 0; h < NH; h++) if (T->cl[l][h] >= 0) peso[l][j] += b[j][h];
      for (int g = 0; g < NG; g++) { float t = 0, *x = BL[l][j][g]; for (int k = 0; k < MC; k++) x[k] = 0; const float *w = T->wg[l][g]; for (int h = 0; h < NH; h++) if (T->cl[l][h] >= 0) { const float y = b[j][h] * w[h]; x[ci(l, h)] += y; t += y; } if (t > 0) for (int k = 0; k < nk(l); k++) x[k] /= t; } }
    if (solo >= 0) return;
    for (int j = 0; j < 4; j++) for (int h = 0; h < NH; h++) { float p[4] = {0}, q[4] = {0}; const float *r = T->rem[h]; for (int y = 0; y < NH; y++) { const float w = b[j][y] * r[y]; p[T->pv[y]] += w; q[T->jv[y]] += w; } const float t = p[0] + p[1] + p[2] + p[3], it = t > 0 ? 1 / t : 0; for (int v = 0; v < 4; v++) { qp[j][h][v] = p[v] * it; qj[j][h][v] = q[v] * it; } }
  }
  // al principio, cada lance vale por sí solo
  void utilInicial() { for (int l = 0; l < 5; l++) for (int q = 0; q < 4; q++) for (int e = 0; e < 2; e++) for (int k = 0; k < KP; k++) { const float v = k >= 41 ? 1 - e : e ? M.vale(q & 1, 0, k) : M.vale(q & 1, k, 0), w = l < 2 ? v : l == 4 ? (e ? M.vale(q & 1, 0, k + 1) : M.vale(q & 1, k + 1, 0)) : (e ? M.vale(q & 1, 0, k + 2) : M.vale(q & 1, k + 2, 0)); for (int c = 0; c < MC; c++) { gN[l][q][e][k][c] = v; gD[l][q][e][k][c] = w; } } util = true; }
  int vclase(int l, int c) const { if (l == LJ) return c == 0 ? 3 : 2; for (int h = 0; h < NH; h++) if (T->cl[LP][h] == c) return T->pv[h]; return 0; } // c: fuerza, sin montón
  static void pliega(const float *a, const float *c, float *o) { for (int i = 0; i < 8; i++) o[i] = 0; for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) o[i + j] += a[i] * c[j]; }
  // valor de pares o juego que se apunta cada lado: Pv si se enseña (el rival gana porque lleva algo mejor), Pd si se niega
  void valores(int l, int on, const int *vc) {
    const int n = nk(l); for (int q = 0; q < 4; q++) { if (!(on >> q & 1)) continue; const int p = (q + 2) & 3;
      for (int c = 0; c < n; c++) { const int g = T->gr[l][c / ms], f = c / ms; float mio[4] = {0}, su[4][4], me[4][4], pe[4][4], cm[4]; mio[vc[c]] = 1;
        for (int j = 0; j < 4; j++) { for (int v = 0; v < 4; v++) su[j][v] = me[j][v] = pe[j][v] = 0; cm[j] = 0; if (!(on >> j & 1)) { su[j][0] = me[j][0] = pe[j][0] = 1; continue; } const float *x = BL[l][j][g]; float a = 0, d = 0; for (int k = 0; k < n; k++) { su[j][vc[k]] += x[k]; if (k / ms < f || (k / ms == f && j < q)) { me[j][vc[k]] += x[k]; a += x[k]; } else { pe[j][vc[k]] += x[k]; d += x[k]; } } for (int v = 0; v < 4; v++) { me[j][v] = a > 1e-9f ? me[j][v] / a : su[j][v]; pe[j][v] = d > 1e-9f ? pe[j][v] / d : su[j][v]; } cm[j] = a; }
        pliega(mio, su[p], Pv[q][0][c]); for (int v = 0; v < 8; v++) Pd[q][0][c][v] = Pv[q][0][c][v]; const int j1 = (q + 1) & 3, j2 = (q + 3) & 3; pliega(su[j1], su[j2], Pd[q][1][c]);
        const float a = cm[j1], d = (1 - cm[j1]) * cm[j2], t = a + d; float x[8], y[8]; pliega(me[j1], su[j2], x); pliega(pe[j1], me[j2], y); for (int v = 0; v < 8; v++) Pv[q][1][c][v] = t > 1e-9f ? (a * x[v] + d * y[v]) / t : Pd[q][1][c][v]; } }
  }
  // qué se puede envidar en la mesa de referencia: lejos del final nadie echa un órdago
  void opciones(int faltan) { nz = 0; z[nz++] = 2; z[nz++] = 5; z[nz++] = 10; ns = 0; s[ns++] = 5; if (faltan <= 15) z[nz++] = s[ns++] = ORD; else s[ns++] = 10; prof = 1; }
  // monta el árbol y las utilidades de la solución «i» del lance «l» con los que juegan en «on»
  void carga(int i, int l, int on, float faltan) {
    Lance &A = *L; A.T = T; A.L = l; A.nk = T->nc[l]; A.ms = ms; A.n = nk(l); A.R = R[i]; A.lam = lambda(); A.b0 = .3f; A.bc = 3; A.reloj = reloj[i]; for (int j = 0; j < 4; j++) A.lamJ[j] = 0; A.A.monta(on, nz, z, ns, s, prof); A.A.costumbre(C, l, faltan); utiles(l, on);
  }
  void utiles(int l, int on) {
    Lance &A = *L; const int n = A.n; int vc[MC]; if (l == LP || l == LJ) { for (int c = 0; c < n; c++) vc[c] = c % ms ? vc[c - 1] : vclase(l, c / ms); valores(l, on, vc); }
    for (int j = 0; j < 4; j++) for (int g = 0; g < NG; g++) for (int k = 0; k < n; k++) A.B[j][g][k] = BL[l][j][g][k];
    bool ve[2][KP] = {{0}}; for (int t = 0; t < A.A.nt; t++) if (A.A.F[t].st != ORD) ve[A.A.F[t].tipo][A.A.F[t].st > 40 ? 40 : A.A.F[t].st] = true;
    for (int q = 0; q < 4; q++) for (int e = 0; e < 2; e++) for (int k = 0; k <= 40; k++) { if (ve[1][k]) for (int c = 0; c < n; c++) A.Ud[q][e][k][c] = gD[l][q][e][k][c];
      if (ve[0][k]) { float *o = A.Un[q][e][k]; if (l < 2) { const int kk = k ? k : 1; for (int c = 0; c < n; c++) o[c] = gN[l][q][e][kk][c]; } else if (l == LT) { const int kk = k + 1 > 40 ? 40 : k + 1; for (int c = 0; c < n; c++) o[c] = gN[l][q][e][kk][c]; }
        else for (int c = 0; c < n; c++) { float t = 0; if (on >> q & 1) for (int v = 0; v < 8; v++) t += Pv[q][e][c][v] * gN[l][q][e][k + v > 40 ? 40 : k + v][c]; o[c] = t; } } }
  }
  void aLista(int l, Salida *S, int q, bool vals) { // de lo medido a Salida, clase a clase
    const int n = nk(l); for (int c = 0; c < n; c++) { Salida &o = S[c]; cero(&o, sizeof o); float t = 0; const float *p = pm + (q * MC + c) * 4 * KP; for (int i = 0; i < 4 * KP; i++) t += p[i]; if (t <= 0) continue; const float it = 1 / t;
      for (int e = 0; e < 2; e++) { const float *en = p + e * KP, *ne = p + (2 + e) * KP; for (int k = 0; k < KP; k++) o.D[e][k] = ne[k] * it; for (int k = 0; k <= 40; k++) if (en[k] > 0) { if (l < 2) o.N[e][k ? k : 1] += en[k] * it; else if (l == LT) o.N[e][k + 1 > 40 ? 40 : k + 1] += en[k] * it; else for (int v = 0; v < 8; v++) o.N[e][k + v > 40 ? 40 : k + v] += en[k] * it * Pv[q][e][c][v]; }
        if (l == LT) o.V[e][1] = 1; else if (vals) for (int v = 0; v < 8; v++) o.V[e][v] = Pd[q][e][c][v]; } }
  }
  // juego, pares y punto cuestan más de asentar que grande y chica
  void resuelveUna(int i, int l, int on, int it, float faltan) {
    carga(i, l, on, faltan); if (!hay[i]) { L->empieza(); L->reloj = 0; hay[i] = true; } { const int tope = l < 2 ? 14 : l == LJ ? 100 : 60; if (L->reloj > tope) L->reloj = tope; } if (it) L->aprende(it * (l < 2 ? 1 : l == LJ ? 10 : l == LT ? 4 : 3)); reloj[i] = L->reloj; static float val[4][MC]; const int m = 4 * MC * 4 * KP; for (int k = 0; k < m; k++) pm[k] = 0; L->mide(val, 0, pm);
    for (int q = 0; q < 4; q++) if (on >> q & 1) aLista(l, l == LG ? sg[q] : l == LC ? sc[q] : l == LT ? st[q] : l == LP ? sp[on][q] : sj[on][q], q, true);
    if (l == LP || l == LJ) { const int n = nk(l); // quien no juega el lance lo ve como su compañero, en promedio
      for (int q = 0; q < 4; q++) if (!(on >> q & 1)) { const int p = (q + 2) & 3; Salida *S = l == LP ? sp[on][p] : sj[on][p], &o = l == LP ? sp[on][q][n] : sj[on][q][n]; media(o, S, BL[l][p][0], n); } }
  }
  static void media(Salida &o, const Salida *S, const float *w, int n) { cero(&o, sizeof o); float d[2] = {0, 0}; float *x = (float *)&o; for (int c = 0; c < n; c++) { const float *y = (const float *)&S[c]; for (int i = 0; i < 4 * KP; i++) x[i] += w[c] * y[i]; for (int e = 0; e < 2; e++) { float t = 0; for (int k = 0; k <= 40; k++) t += S[c].D[e][k]; t *= w[c]; d[e] += t; for (int v = 0; v < 8; v++) o.V[e][v] += t * S[c].V[e][v]; } } for (int e = 0; e < 2; e++) for (int v = 0; v < 8; v++) o.V[e][v] = d[e] > 0 ? o.V[e][v] / d[e] : v == 2; }
  // lances en los que solo tiene una pareja (o nadie): se apuntan sin envidar
  void sinEnvite(int l) { const int n = nk(l); int vc[MC]; for (int c = 0; c < n; c++) vc[c] = c % ms ? vc[c - 1] : vclase(l, c / ms); for (int on = 0; on < 16; on++) { if (patron(on) >= 0) continue; float ro[4][4]; for (int j = 0; j < 4; j++) { for (int v = 0; v < 4; v++) ro[j][v] = 0; if (on >> j & 1) for (int c = 0; c < n; c++) ro[j][vc[c]] += BL[l][j][0][c]; else ro[j][0] = 1; }
      for (int q = 0; q < 4; q++) for (int c = 0; c <= n; c++) { if ((on >> q & 1) != (c < n)) continue; Salida &o = l == LP ? sp[on][q][c] : sj[on][q][c]; cero(&o, sizeof o); if (!on) { o.N[0][0] = 1; continue; } const int e = (on >> q & 1) || (on >> ((q + 2) & 3) & 1) ? 0 : 1; float x[8], yo[4] = {0}; if (c < n) { yo[vc[c]] = 1; pliega(yo, ro[(q + 2) & 3], x); } else if (e == 0) pliega(ro[(q + 2) & 3], ro[q], x); else pliega(ro[(q + 1) & 3], ro[(q + 3) & 3], x); for (int v = 0; v < 8; v++) { o.N[e][v] = x[v]; o.V[e][v] = x[v]; } } } }
  void resuelve(int it, float faltan) {
    resuelveUna(SG, LG, 15, it, faltan); resuelveUna(SC, LC, 15, it, faltan); resuelveUna(ST, LT, 15, it, faltan); sinEnvite(LP); sinEnvite(LJ);
    for (int k = 0; k < 9; k++) { resuelveUna(SP + k, LP, quienes(k), it, faltan); resuelveUna(SJ + k, LJ, quienes(k), it, faltan); }
  }
  // los cuatro lances de una mano concreta: mezcla según quién puede tener pares y juego. Devuelve la prob. de que nadie tenga juego
  float arma(int q, int h, Salida *S) const {
    S[0] = sg[q][ci(LG, h)]; S[1] = sc[q][ci(LC, h)]; float nadie = 0; const int o[3] = {(q + 1) & 3, (q + 2) & 3, (q + 3) & 3};
    for (int l = 0; l < 2; l++) { Salida &x = S[2 + l]; cero(&x, sizeof x); float d[2] = {0, 0}; const int c = ci(LP + l, h), yo = c >= 0 ? 1 << q : 0, nada = nk(LP + l);
      for (int m = 0; m < 8; m++) { int on = yo; float p = 1; for (int i = 0; i < 3; i++) { const float n0 = (l ? qj : qp)[o[i]][h][0]; if (m >> i & 1) { on |= 1 << o[i]; p *= 1 - n0; } else p *= n0; } if (p < 1e-7f) continue; const bool pt = l && !on; if (pt) nadie = p;
        const Salida &y = pt ? st[q][ci(LT, h)] : l ? sj[on][q][c >= 0 ? c : nada] : sp[on][q][c >= 0 ? c : nada]; float *a = (float *)&x; const float *f = (const float *)&y; for (int i = 0; i < 4 * KP; i++) a[i] += p * f[i];
        for (int e = 0; e < 2; e++) { float t = 0; for (int k = 0; k <= 40; k++) t += y.D[e][k]; t *= p; d[e] += t; for (int v = 0; v < 8; v++) x.V[e][v] += t * y.V[e][v]; } }
      for (int e = 0; e < 2; e++) for (int v = 0; v < 8; v++) x.V[e][v] = d[e] > 1e-12f ? x.V[e][v] / d[e] : v == 2; }
    return nadie;
  }
  // lance ya jugado: se enseñará por «st» (tipo 0) o se negó y lo que valía ya está apuntado (tipo 1, a favor de «lado»)
  void fija(int l, int on, int tipo, int lado, int st_) {
    const int n = nk(l); int vc[MC]; Lance &A = *L; A.T = T; A.L = l; A.nk = T->nc[l]; A.ms = ms; A.n = n; A.A.on = on; A.A.nn = 0; A.A.nr = 4; for (int j = 0; j < 4; j++) { A.A.dueno[j] = j; for (int g = 0; g < NG; g++) for (int k = 0; k < n; k++) A.B[j][g][k] = BL[l][j][g][k]; }
    if (l == LP || l == LJ) { for (int c = 0; c < n; c++) vc[c] = c % ms ? vc[c - 1] : vclase(l, c / ms); valores(l, on, vc); } Fin F; F.tipo = 0; F.st = 0; for (int k = 0; k < 4; k++) F.ran[k] = k; if (!tipo) A.inicio();
    Salida *S[4]; for (int q = 0; q < 4; q++) S[q] = l == LG ? sg[q] : l == LC ? sc[q] : l == LT ? st[q] : l == LP ? sp[on][q] : sj[on][q];
    for (int q = 0; q < 4; q++) if (on >> q & 1) { float W[MC], Q[MC]; if (!tipo) A.gana(q, F, W, Q); for (int c = 0; c < n; c++) { Salida &o = S[q][c]; cero(&o, sizeof o); if (tipo) { const int e = lado == (q & 1) ? 0 : 1; o.D[e][0] = 1; if (l == LT) o.V[e][1] = 1; else if (l >= LP) for (int v = 0; v < 8; v++) o.V[e][v] = Pd[q][e][c][v]; continue; }
          const float w = Q[c] > 0 ? W[c] / Q[c] : .5f; for (int e = 0; e < 2; e++) { const float p = e ? 1 - w : w; if (l < 2) o.N[e][st_ ? st_ : 1] += p; else if (l == LT) o.N[e][st_ + 1 > 40 ? 40 : st_ + 1] += p; else for (int v = 0; v < 8; v++) o.N[e][st_ + v > 40 ? 40 : st_ + v] += p * Pv[q][e][c][v]; } } }
    if (l == LP || l == LJ) for (int q = 0; q < 4; q++) if (!(on >> q & 1)) media(S[q][n], S[(q + 2) & 3], BL[l][(q + 2) & 3][0], n);
  }
  // qué desenlaces necesita el árbol que hay montado, para el lance «l»
  void pideArbol(int l) { const int m = l > 3 ? 3 : l; for (int i = 0; i < 4; i++) for (int k = 0; k < KP; k++) pide[i][k] = false; const Arbol &A = L->A; for (int t = 0; t < A.nt; t++) { const int k = A.F[t].st; if (k == ORD) continue; if (m < 2) pide[m][k ? (k > 40 ? 40 : k) : 1] = true; else for (int v = 0; v < 7; v++) pide[m][k + v > 40 ? 40 : k + v] = true; } }
  static float neto(const Salida &s, int m) { float t = 0; for (int e = 0; e < 2; e++) { float x = 0, vm = 0; if (m >= 2) for (int v = 0; v < 8; v++) vm += v * s.V[e][v]; for (int k = 0; k <= 40; k++) x += k * s.N[e][k] + (k + vm) * s.D[e][k]; t += e ? -x : x; } return t; }
  void necesita() { for (int m = 0; m < 4; m++) for (int k = 0; k < KP; k++) pide[m][k] = false; Arbol &A = L->A; A.monta(15, nz, z, ns, s, prof); for (int t = 0; t < A.nt; t++) { const int k = A.F[t].st; if (k == ORD) continue; pide[0][k ? k : 1] = pide[1][k ? k : 1] = true; for (int v = 0; v < 7; v++) pide[2][k + v > 40 ? 40 : k + v] = pide[3][k + v > 40 ? 40 : k + v] = true; } }
  // valor de cada mano y, si se pide, lo que vale cada desenlace de cada lance para la próxima vuelta
  void valora(float (*V)[NH], float (*net)[NH][4], float (*ord)[NH], bool grad, int solo = -1) { // solo: lance del que se piden los desenlaces («pide» ya puesto)
    static float w[5][4][MC]; Salida S[4];
    if (grad) { if (solo < 0) necesita(); cero(w, sizeof w); for (int l = 0; l < 5; l++) for (int q = 0; q < 4; q++) for (int e = 0; e < 2; e++) for (int k = 0; k < KP; k++) if ((solo < 0 || l == solo) && pide[l > 3 ? 3 : l][k]) for (int c = 0; c < MC; c++) gN[l][q][e][k][c] = gD[l][q][e][k][c] = 0; }
    for (int q = 0; q < 4; q++) for (int h = 0; h < NH; h++) { const float nadie = arma(q, h, S); TT.cuenta(M, q & 1, S, pide, grad); V[q][h] = TT.V; if (net) for (int m = 0; m < 4; m++) net[q][h][m] = neto(S[m], m); if (ord) { ord[q][h] = 0; for (int m = 0; m < 4; m++) ord[q][h] += S[m].D[0][41] + S[m].D[1][41]; } if (!grad) continue;
      for (int l = 0; l < 5; l++) { const int c = ci(l, h), m = l > 3 ? 3 : l; if (c < 0 || (solo >= 0 && l != solo)) continue; const float y = (b[q][h] + 1e-9f * T->prob[h]) * (l == LT ? nadie + 1e-9f : 1); w[l][q][c] += y; for (int e = 0; e < 2; e++) for (int k = 0; k < KP; k++) if (pide[m][k]) { gN[l][q][e][k][c] += y * TT.gN[m][e][k]; gD[l][q][e][k][c] += y * TT.gD[m][e][k]; } } }
    if (grad) for (int l = 0; l < 5; l++) for (int q = 0; q < 4; q++) for (int c = 0; c < nk(l); c++) { if (solo >= 0 && l != solo) continue; const float it = w[l][q][c] > 0 ? 1 / w[l][q][c] : 0; for (int e = 0; e < 2; e++) for (int k = 0; k < KP; k++) if (pide[l > 3 ? 3 : l][k]) { gN[l][q][e][k][c] *= it; gD[l][q][e][k][c] *= it; } }
  }
};
}
