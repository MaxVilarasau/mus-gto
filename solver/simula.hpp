// Simulador: reparte cartas de verdad, juega la mano entera con las estrategias del modelo y tantea por orden. Sirve para comprobar el modelo.
#pragma once
#include "modelo.hpp"
namespace mus {
struct Jugado { i8 tipo, lado; i16 st; };                       // tipo: 0 se enseña, 1 negado, 2 sin envite
struct Simulador {
  Modelo &M; const Tablas &T; std::vector<float> sg[RO][4][NS]; Arbol ar[10]; float cum[2][36];
  Simulador(Modelo &m) : M(m), T(*m.T) {
    Mesa &A = *M.A; for (int k = 0; k < 10; k++) ar[k].monta(k == 9 ? 15 : Mesa::quienes(k), A.nz, A.z, A.ns, A.s, A.prof);
    for (int r = 0; r < RO; r++) for (int c = 0; c < 4; c++) { float x[4][NH]; M.mediaRonda(r, c, x); memcpy(A.b, x, sizeof x); A.creencias(); for (int i = 0; i < NS; i++) { const int l = i == SG ? LG : i == SC ? LC : i == ST ? LT : i < SJ ? LP : LJ, on = i < 2 || i == ST ? 15 : Mesa::quienes((i - 2) % 9); A.R[i] = M.R[r][c][i].data(); A.reloj[i] = 0; A.M.pon(M.a, M.b, M.W); A.utilInicial(); A.carga(i, l, on, 40 - std::max(M.a, M.b)); M.L->inicio(); M.L->suave(-1); const int nr = M.L->A.nr; sg[r][c][i].resize(nr * MC); for (int k = 4; k < nr; k++) memcpy(&sg[r][c][i][k * MC], M.L->sig[k], MC * 4); } } }
  int mazo[40], nm, tira[64], nt, m[4][4]; i16 h[4]; int fc, fr, e, em[42], nq[42]; i16 hm[42][4]; bool nueva; Jugado uj[4]; // fc y fr: quién cortó y en qué ronda. em, nq y hm: estado, cartas del mazo y manos en cada ronda; nueva: ya se ha vuelto a barajar
  void (*mira)(Simulador &, int) = nullptr;                                         // se llama cuando los cuatro han dado mus, antes de tirar
  static int rango(int c) { return c < 8 ? 7 : c < 16 ? 0 : 1 + (c - 16) / 4; }
  i16 ident(const int *c) const { int r[4]; for (int k = 0; k < 4; k++) r[k] = rango(c[k]); std::sort(r, r + 4, std::greater<int>()); return T.id[r[0] * 512 + r[1] * 64 + r[2] * 8 + r[3]]; }
  void baraja(Azar &g) { for (int i = 0; i < 40; i++) mazo[i] = i; for (int i = 39; i > 0; i--) std::swap(mazo[i], mazo[g.n(i + 1)]); nm = 40; nt = 0; }
  int roba(Azar &g) { if (!nm) { nueva = true; nm = nt; memcpy(mazo, tira, nt * 4); nt = 0; for (int i = nm - 1; i > 0; i--) std::swap(mazo[i], mazo[g.n(i + 1)]); } return mazo[--nm]; }
  void descarta(int p, int K, Azar &g) { int q[8]; for (int r = 0; r < 8; r++) q[r] = M.D->cu[K][r]; int v = 0, c[4]; for (int k = 0; k < 4; k++) { const int r = rango(m[p][k]); if (q[r] > 0) { q[r]--; c[v++] = m[p][k]; } else tira[nt++] = m[p][k]; } memcpy(m[p], c, v * 4); for (int k = v; k < 4; k++) m[p][k] = -1; }
  int elige(int e, int p, Azar &g) { const i16 *de = M.D->de[h[p]]; const int nd = M.D->nde[h[p]]; const float *d = &M.del[e][p][M.dk[h[p]]]; float u = g.u(); for (int k = 0; k + 1 < nd; k++) { if (u < d[k]) return de[k]; u -= d[k]; } return de[nd - 1]; }
  // juega un lance: quién se lo lleva y por cuánto
  Jugado lance(int r, int c, int l, Azar &g, double *abre) {
    int on = 0; for (int p = 0; p < 4; p++) if (T.cl[l][h[p]] >= 0) on |= 1 << p; if (l == LT) on = 15; const int gana = mejor(l, on); if (l < 2 || l == LT || Mesa::patron(on) >= 0) {
      const int i = l == LG ? SG : l == LC ? SC : l == LT ? ST : (l == LP ? SP : SJ) + Mesa::patron(on); const Arbol &A = ar[l < 2 || l == LT ? 9 : Mesa::patron(on)]; const float *s = sg[r][c][i].data(); int x = 0; bool hab = false;
      while (x >= 0) { const Nodo &N = A.N[x]; const int k = M.A->ci(l, h[N.pl]); float u = g.u(); int a = 0; for (; a + 1 < N.na; a++) { const float p = s[(N.r0 + a) * MC + k]; if (u < p) break; u -= p; } if (a && !hab) { hab = true; if (abre) abre[l] += 1; } x = N.hijo[a]; }
      const Fin &F = A.F[-1 - x]; if (F.tipo) return {1, F.lado, F.st}; return {0, (i8)gana, F.st}; }
    return {2, (i8)(on ? gana : -1), 0}; }
  int mejor(int l, int on) const { int b = 1 << 20, g = -1; for (int p = 0; p < 4; p++) if (on >> p & 1) { const int k = l == LG ? 4095 - T.g[h[p]] : l == LC ? 4095 - T.ch[h[p]] : T.cl[l][h[p]]; if (k < b) { b = k; g = p & 1; } } return g; }
  // tanteo exacto: 1/0 si gana o pierde el juego la pareja mano en esta mano; -1 si sigue
  int tantea(const Jugado *j, int &a, int &b, double *neto = nullptr) const {
    int va[4] = {0}, vb[4] = {0}; bool hj = false; for (int p = 0; p < 4; p++) { (p & 1 ? vb : va)[2] += T.pv[h[p]]; (p & 1 ? vb : va)[3] += T.jv[h[p]]; hj |= T.jv[h[p]] > 0; } if (!hj) va[3] = vb[3] = 1;
    for (int l = 0; l < 4; l++) { if (j[l].tipo == 0 && j[l].st == ORD) return j[l].lado == 0; if (j[l].tipo == 1) { (j[l].lado ? b : a) += j[l].st; if (neto) neto[l] += j[l].lado ? -j[l].st : j[l].st; if (a >= 40) return 1; if (b >= 40) return 0; } }
    for (int l = 0; l < 4; l++) { if (j[l].lado < 0) continue; int e = l < 2 ? (j[l].tipo == 1 ? 0 : j[l].st ? j[l].st : 1) : (j[l].lado ? vb : va)[l] + (j[l].tipo == 0 ? j[l].st : 0); (j[l].lado ? b : a) += e; if (neto) neto[l] += j[l].lado ? -e : e; if (a >= 40) return 1; if (b >= 40) return 0; } return -1; }
  struct Res { double v, v2, mus1, corta[4], env[5], hab[5], ord, n, ta, tb, rondas, fin; };
  // forz: si no es nulo, obliga a la posición fp a guardar K en el primer descarte (y reparte su mano fh)
  double una(Azar &g, Res *R, int fp = -1, int fh = -1, int fK = -1, int fcorta = -1, double *neto = nullptr) {
    baraja(g); if (fp >= 0) { int c[8]; for (int r = 0; r < 8; r++) c[r] = T.cnt[fh][r]; int v = 0; for (int i = 39; i >= 0 && v < 4; i--) { const int r = rango(mazo[i]); if (c[r]) { c[r]--; m[fp][v++] = mazo[i]; mazo[i] = mazo[--nm]; } } for (int i = nm - 1; i > 0; i--) std::swap(mazo[i], mazo[g.n(i + 1)]); }
    for (int p = 0; p < 4; p++) { if (p != fp) for (int k = 0; k < 4; k++) m[p][k] = mazo[--nm]; h[p] = ident(m[p]); }
    nueva = false; e = 0; return desde(g, 0, false, R, fp, fK, fcorta, neto);
  }
  // sigue la mano desde la ronda r. dado: los cuatro acaban de dar mus y falta tirar
  double desde(Azar &g, int r, bool dado, Res *R, int fp, int fK, int fcorta, double *neto) {
    const int r0 = r; int c = -1; while (true) { if (!dado) { em[r] = e; nq[r] = nm; memcpy(hm[r], h, sizeof h); for (int i = 0; i < 4 && c < 0; i++) { const int p = M.turno(i); bool corta = g.u() >= M.mu[e][p][h[p]]; if (fp >= 0 && r == r0 && fcorta >= 0) { if (p == fp) corta = fcorta > 0; else if (corta && (i < M.turno(fp) || (fcorta == 0 && fK >= 0))) return -1; } if (corta) c = p; } if (c >= 0) break; if (mira) mira(*this, r); } dado = false;
      // se tira y se sirve de una vez a cada uno, empezando por la mano; si se acaba el mazo, se baraja todo lo tirado
      const int n0 = nm; int pedidas = 0; for (int p = 0; p < 4; p++) { descarta(p, p == fp && r == r0 && fK >= 0 ? fK : elige(e, p, g), g); for (int k = 0; k < 4; k++) pedidas += m[p][k] < 0; } for (int p = 0; p < 4; p++) for (int k = 0; k < 4; k++) if (m[p][k] < 0) m[p][k] = roba(g); for (int p = 0; p < 4; p++) h[p] = ident(m[p]); e = destino(e, n0, pedidas); if (++r > 40) { c = 3; break; } }
    const bool gira = M.J.corrido && c; if (gira) { i16 z[4]; for (int p = 0; p < 4; p++) z[(p - c + 4) & 3] = h[p]; memcpy(h, z, sizeof h); } // en la primera mano de la partida es mano quien corta
    fc = c; fr = r; const int q = RONDA[e]; Jugado j[4]; bool hj = false; for (int p = 0; p < 4; p++) hj |= T.jv[h[p]] > 0; int a = M.a, b = M.b; bool ya = false; double ab[5] = {0}; for (int l = 0; l < 4; l++) { const int L = l == 3 && !hj ? LT : l; if (ya) { j[l] = {2, -1, 0}; continue; } j[l] = lance(q, c, L, g, ab); if (j[l].tipo == 0 && j[l].st == ORD) ya = true; if (R) { R->hab[L]++; R->env[L] += ab[L]; } }
    memcpy(uj, j, sizeof j); const int t = tantea(j, a, b, neto); double v = t >= 0 ? t : 1 - M.W[b * 40 + a]; if (gira && c & 1) { v = 1 - v; if (neto) for (int l = 0; l < 4; l++) neto[l] = -neto[l]; } if (R) { R->n++; R->v += v; R->v2 += v * v; if (r) R->mus1++; else R->corta[c]++; R->rondas += r; R->ord += ya; R->fin += t >= 0; if (t < 0) { R->ta += a - M.a; R->tb += b - M.b; } } return v;
  }
};
}
