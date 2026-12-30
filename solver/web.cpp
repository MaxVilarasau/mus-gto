// Mus GTO · el mismo motor, para la página (WebAssembly). La página pone cartas y palabras; aquí se hacen todas las cuentas.
#include "mesa.hpp"
#include "descartes.hpp"
using namespace mus;
#define SALE(n) extern "C" __attribute__((export_name(#n))) 
extern "C" void *memset(void *p, int v, __SIZE_TYPE__ n) { char *c = (char *)p; while (n--) *c++ = (char)v; return p; }
extern "C" void *memcpy(void *d, const void *s, __SIZE_TYPE__ n) { char *a = (char *)d; const char *b = (const char *)s; while (n--) *a++ = *b++; return d; }
static const int RAN = 700;                                      // opciones distintas que caben en un árbol
static Tablas T; static Descartes D; static Lance L; static Mesa A; static float R[NS][340 * MC], RV[RAN * MC], ev[RAN * MC], W[1600], V[4][NH], val[4][MC], pm[495], pl[495], pr[330], ent[4][5][5][NH], toca[4][5][5], sale_[4][5][5], net[4][NH][4], monton[4][8], vd[16], mazo[8], Pn[4][5][NH], mu[4][NH];
static i16 zz[8], ss[8]; static u8 pz[8], ps[8]; static int faltan; // zz y ss: envites y subidas posibles; pz y ps: 1 si esa cantidad solo la usa quien se entrena
SALE(inicia) void inicia() { T.init(); D.init(T); A.T = &T; A.L = &L; A.C = COST; A.lamT = .4f; for (int i = 0; i < NS; i++) { A.R[i] = R[i]; A.hay[i] = false; A.reloj[i] = 0; } }
// quién habla en cada turno y la costumbre al descartar vienen con las tablas
SALE(orden) void orden(int a, int b, int c, int d) { ORDEN[0] = a; ORDEN[1] = b; ORDEN[2] = c; ORDEN[3] = d; }
SALE(habitos) void habitos(float r, float a2, float a, float aa, float c0, float c1, float s0, float s1, float p, float b) { DR = r; DA2 = a2; DA = a; DAA = aa; DC[0] = c0; DC[1] = c1; DS[0] = s0; DS[1] = s1; DP = p; DB = b; }
SALE(dir) void *dir(int k) { switch (k) { case 0: return W; case 1: return A.b; case 2: return V; case 3: return L.sig; case 4: return ev; case 5: return T.cl; case 6: return T.sb; case 7: return zz; case 8: return ss; case 9: return ent; case 10: return vd; case 11: return mazo; case 12: return Pn; case 13: return mu; case 14: return D.de; case 15: return D.nde; case 16: return D.cu; case 17: return T.prob; case 18: return val; case 19: return T.rem; case 20: return monton; case 21: return pz; case 22: return ps; case 23: return L.lp; case 24: return toca; case 25: return sale_; case 26: return net; } return 0; }
SALE(marcador) void marcador(int a, int b) { A.M.pon(a, b, W); faltan = 40 - (a > b ? a : b); A.ms = faltan <= 10 ? MS : 1; A.opciones(faltan); }
SALE(tanto) float tanto() { return A.M.u; }
SALE(cree) void cree(int solo) { A.creencias(solo); }
// los cinco lances de referencia con lo que se cree ahora. nuevo: olvida lo anterior
SALE(resuelve) void resuelve(int it, int nuevo, int vueltas) { if (nuevo) { for (int i = 0; i < NS; i++) A.hay[i] = false; A.utilInicial(); } for (int e = 0; e < vueltas; e++) { A.resuelve(it, faltan); A.valora(V, 0, 0, true); } }
// vuelve a resolver los lances que quedan, desde «l» (0 grande, 1 chica, 2 pares, 3 juego o punto), partiendo de lo que había
SALE(resto) void resto(int l, int it) { if (l <= 0) A.resuelveUna(SG, LG, 15, it, faltan); if (l <= 1) A.resuelveUna(SC, LC, 15, it, faltan); if (l <= 2) { A.sinEnvite(LP); for (int k = 0; k < 9; k++) A.resuelveUna(SP + k, LP, Mesa::quienes(k), it, faltan); } if (l <= 3) { A.sinEnvite(LJ); for (int k = 0; k < 9; k++) A.resuelveUna(SJ + k, LJ, Mesa::quienes(k), it, faltan); A.resuelveUna(ST, LT, 15, it, faltan); } }
// lo que vale cada mano y, en net, los tantos que deja de media en cada lance
SALE(valora) void valora() { A.valora(V, net, 0, false); }
SALE(clase) int clase(int l, int h) { return A.ci(l, h); }
// lance en directo: «jug» decide por su cuenta (sin costumbre) entre las cantidades de zz y ss
static int directo(int l, int on, int jug, int it, float lj) {
  L.R = RV; L.reloj = 0; L.b0 = .3f; L.bc = 3; for (int j = 0; j < 4; j++) L.lamJ[j] = 0; if (jug >= 0) { L.A.suelto(jug); L.lamJ[jug] = lj * (A.M.u < TOPE ? A.M.u : TOPE); }
  // los demás no echan órdagos lejos del final ni usan las cantidades de quien se entrena
  for (int x = 0; x < L.A.nn; x++) { Nodo &N = L.A.N[x]; if (N.pl == jug) continue; for (int a = 1; a < N.na; a++) { bool no = N.cant[a] == ORD && faltan > 15; if (N.cant[a] > 0) for (int k = 0; k < 8; k++) no |= N.tipo ? k < L.A.ns && ps[k] && ss[k] == N.cant[a] : k < L.A.nz && pz[k] && zz[k] == N.cant[a]; if (no) N.lr[a] = -1000; } }
  if (L.A.nr > RAN) return -1; A.pideArbol(l); A.valora(V, 0, 0, true, l); A.utiles(l, on); L.empieza(); L.aprende(it); L.mide(val, ev, 0);
  // y, para enseñarlo, lo que haría en su sitio alguien que siguiera la costumbre
  if (jug >= 0) { for (int x = 0; x < L.A.nn; x++) { Nodo &N = L.A.N[x]; if (N.pl != jug) continue; N.libre = false; for (int a = 0; a < N.na; a++) N.lr[a] = N.cant[a] == ORD && faltan > 15 ? -1000 : N.l0[a]; } L.previos(); }
  return L.A.nn; }
static void base(int l) { L.T = &T; L.L = l; L.nk = T.nc[l]; L.ms = A.ms; L.n = A.nk(l); L.lam = A.lambda(); }
SALE(abre) int abre(int l, int on, int nz, int ns, int prof, int jug, int it, float lj) { base(l); L.A.monta(on, nz, zz, ns, ss, prof); L.A.costumbre(A.C, l, faltan); return directo(l, on, jug, it, lj); }
SALE(contesta) int contesta(int l, int on, int q, int pri, int no, int si, int ns, int prof, int jug, int it, float lj) { base(l); L.A.montaRespuesta(on, q, pri, no, si, ns, ss, prof); L.A.costumbre(A.C, l, faltan); return directo(l, on, jug, it, lj); }
SALE(nodo) int nodo(int x, int c, int a) { const Nodo &N = L.A.N[x]; switch (c) { case 0: return N.pl; case 1: return N.na; case 2: return N.tipo; case 3: return N.r0; case 4: return N.cant[a]; case 5: return N.hijo[a]; case 6: return N.si; case 7: return N.no; case 8: return N.base; } return 0; }
SALE(final_) int final_(int x, int c) { const Fin &F = L.A.F[-1 - x]; return c == 0 ? F.tipo : c == 1 ? F.lado : F.st; }
SALE(fija) void fija(int l, int on, int tipo, int lado, int st) { A.fija(l, on, tipo, lado, st); }
SALE(sinenvite) void sinenvite(int l) { A.sinEnvite(l); }
// Descarte. mazo: qué queda en el mazo; monton: lo tirado por los demás, por si se acaba. Si «p» pide n cartas, toca[p][n][d] es la prob. de que d le salgan del mazo
// y ent[p][n][d], ya multiplicado por ella, lo que vale cada mano que le puede quedar
SALE(descarte) int descarte(int p, int h) {
  D.delMazo(T, mazo, h, pm); for (int k = 0; k < D.nde[h]; k++) { const int K = D.de[h][k], n = 4 - D.tam[K]; const i16 *o = &D.sale[D.ini[K]]; float t = 0, z = 0; bool hecho = false;
    for (int d = 0; d <= n; d++) { if (toca[p][n][d] <= 0) continue; if (d < n && !hecho) { D.delMonton(T, monton[p], h, K, pl); hecho = true; } D.mezcla(n, d, pm, pl, pr); const float *u = ent[p][n][d]; for (int i = 0; i < NP[n]; i++) t += pr[i] * u[o[i]]; z += toca[p][n][d]; } vd[k] = z > 0 ? t / z : 0; } return D.nde[h]; }
// manos tras el descarte según cuántas pide cada uno: Pn[p][n]. Entra b (lo que se cree antes), mu (prob. de dar mus) y sale_[p][n][d]: cuántas le han salido del mazo, si se sabe
SALE(reparte) void reparte(float ld) {
  for (int p = 0; p < 4; p++) for (int n = 0; n < 5; n++) for (int h = 0; h < NH; h++) Pn[p][n][h] = 0;
  for (int h = 0; h < NH; h++) for (int p = 0; p < 4; p++) { const float w = A.b[p][h] * mu[p][h]; if (w < 1e-10f) continue; const int nk = descarte(p, h); float mx = -1, c[16], z = 0; for (int k = 0; k < nk; k++) mx = vd[k] > mx ? vd[k] : mx; for (int k = 0; k < nk; k++) z += c[k] = costDescarte(D.cu[D.de[h][k]], T.cnt[h]) * expf_((vd[k] - mx) / ld);
    for (int k = 0; k < nk; k++) { const float y = w * c[k] / z; if (y < 1e-12f) continue; const int K = D.de[h][k], n = 4 - D.tam[K]; const i16 *o = &D.sale[D.ini[K]]; bool hecho = false;
      for (int d = 0; d <= n; d++) { const float g = sale_[p][n][d]; if (g <= 0) continue; if (d < n && !hecho) { D.delMonton(T, monton[p], h, K, pl); hecho = true; } D.mezcla(n, d, pm, pl, pr); for (int i = 0; i < NP[n]; i++) Pn[p][n][o[i]] += g * y * pr[i]; } } } }
