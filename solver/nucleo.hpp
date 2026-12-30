// Mus GTO · núcleo. Resuelve un lance entre cuatro con CFR exacto sobre las manos posibles de cada uno (sin muestreo).
// No usa la biblioteca estándar: es el mismo código en el programa y, compilado a WebAssembly, en la página.
#pragma once
typedef unsigned char u8; typedef signed char i8; typedef short i16;
#define EN static inline
namespace mus {
static const int NH = 330, MK = 120, MS = 3, MC = MK * MS, MA = 9, MXN = 700, MXT = 1100, MXR = 2300, NG = 4, ORD = 99, KP = 42; // MK: fuerzas distintas en un lance; MS: cuánto lleva en los demás lances (flojo, normal, fuerte)
enum { LG, LC, LP, LJ, LT };                                    // grande, chica, pares, juego, punto
// Se habla por parejas: la mano, su compañero (el tercero), el segundo y el postre. ORDEN[i] es el sitio que habla en el turno i; como es su propia inversa, también da el turno de cada sitio
static int ORDEN[4] = {0, 2, 1, 3};
static const int CNT[8] = {8, 4, 4, 4, 4, 4, 4, 8}, PTS[8] = {1, 4, 5, 6, 7, 10, 10, 10}; // 0 as, 1 cuatro, ... 5 sota, 6 caballo, 7 rey
EN int comb(int n, int k) { if (k < 0 || k > n) return 0; int r = 1; for (int i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; }

struct Tablas {
  u8 c[NH][4], cnt[NH][8], pv[NH], jv[NH], pts[NH]; int g[NH], ch[NH], p[NH], j[NH]; i16 id[4096]; float prob[NH];
  int nc[5]; i16 cl[5][NH]; u8 gr[5][MK], sb[5][NH]; float emp[5][MK], p0[5][MK], p1[5][MK]; // p0 y p1: parte de las manos del lance que hay por delante de la clase, sin contarla y contándola. clase de cada mano en cada lance (0 la mejor), grupo de la clase y prob. de que a igual clase gane el que va antes
  float rem[NH][NH], wg[5][NG][NH];                             // cuánto cambia la mano de otro al ver la mía: exacto y por grupos
  void init() {
    int n = 0; for (int a = 7; a >= 0; a--) for (int b = a; b >= 0; b--) for (int d = b; d >= 0; d--) for (int e = d; e >= 0; e--) { c[n][0] = a; c[n][1] = b; c[n][2] = d; c[n][3] = e; n++; }
    for (int h = 0; h < NH; h++) {
      int s = 0; for (int r = 0; r < 8; r++) cnt[h][r] = 0; for (int k = 0; k < 4; k++) { cnt[h][c[h][k]]++; s += PTS[c[h][k]]; } pts[h] = s;
      for (int w = 0; w < 4; w++) for (int x = 0; x < 4; x++) if (x != w) for (int y = 0; y < 4; y++) if (y != w && y != x) { int z = 6 - w - x - y; id[c[h][w] * 512 + c[h][x] * 64 + c[h][y] * 8 + c[h][z]] = h; }
      g[h] = c[h][0] * 512 + c[h][1] * 64 + c[h][2] * 8 + c[h][3]; ch[h] = 4095 - (c[h][3] * 512 + c[h][2] * 64 + c[h][1] * 8 + c[h][0]);
      int two[4], n2 = 0, th = -1, fo = -1; for (int r = 7; r >= 0; r--) { if (cnt[h][r] == 4) fo = r; else if (cnt[h][r] == 3) th = r; else if (cnt[h][r] == 2) two[n2++] = r; }
      if (fo >= 0) { p[h] = 200 + fo * 9; pv[h] = 3; } else if (n2 == 2) { p[h] = 200 + two[0] * 8 + two[1]; pv[h] = 3; } else if (th >= 0) { p[h] = 100 + th; pv[h] = 2; } else if (n2) { p[h] = 1 + two[0]; pv[h] = 1; } else p[h] = pv[h] = 0;
      static const int O[8] = {33, 34, 35, 36, 37, 40, 32, 31}; j[h] = jv[h] = 0; if (s >= 31) { for (int k = 0; k < 8; k++) if (O[k] == s) j[h] = k + 1; jv[h] = s == 31 ? 3 : 2; }
      float w = 1; for (int r = 0; r < 8; r++) w *= comb(CNT[r], cnt[h][r]); prob[h] = w / 91390.f;
    }
    // clases: grande y chica por las tres cartas que mandan; pares, juego y punto, exactas
    int ix[8][8][8], m = 0; for (int a = 7; a >= 0; a--) for (int b = a; b >= 0; b--) for (int d = b; d >= 0; d--) ix[a][b][d] = m++; for (int h = 0; h < NH; h++) cl[LG][h] = ix[c[h][0]][c[h][1]][c[h][2]]; nc[LG] = m;
    m = 0; for (int a = 0; a < 8; a++) for (int b = a; b < 8; b++) for (int d = b; d < 8; d++) ix[a][b][d] = m++; for (int h = 0; h < NH; h++) cl[LC][h] = ix[c[h][3]][c[h][2]][c[h][1]]; nc[LC] = m;
    m = 0; for (int v = 263; v > 0; v--) { bool hay = false; for (int h = 0; h < NH; h++) if (p[h] == v) { cl[LP][h] = m; hay = true; } if (hay) m++; } nc[LP] = m; for (int h = 0; h < NH; h++) { if (!p[h]) cl[LP][h] = -1; cl[LJ][h] = j[h] ? 8 - j[h] : -1; cl[LT][h] = pts[h] <= 30 ? 30 - pts[h] : -1; } nc[LJ] = 8; nc[LT] = 27;
    for (int L = 0; L < 5; L++) for (int k = 0; k < nc[L]; k++) { float t = 0, e = 0; int kr = 0, ka = 0, un = -1; for (int h = 0; h < NH; h++) if (cl[L][h] == k) { un = h; t += prob[h]; float x = 0; for (int f = 0; f < NH; f++) if (cl[L][f] == k && (L == LG ? g[f] == g[h] : L == LC ? ch[f] == ch[h] : true)) x += prob[f]; e += prob[h] * x; }
      emp[L][k] = t > 0 ? .5f + .5f * e / (t * t) : 1; if (un >= 0) { if (L == LG) for (int z = 0; z < 3; z++) kr += c[un][z] == 7; if (L == LC) for (int z = 1; z < 4; z++) ka += c[un][z] == 0; if (L == LP) kr = cnt[un][7] >= 2 ? cnt[un][7] - 1 : 0; }
      gr[L][k] = L == LG ? kr : L == LC ? ka : L == LP ? kr : L == LJ ? (k == 0 ? 0 : k == 1 ? 1 : k == 2 ? 2 : 3) : k < 4 ? 0 : k < 11 ? 1 : 2; }
    for (int L = 0; L < 5; L++) { float t = 0, a = 0, m[MK]; for (int k = 0; k < nc[L]; k++) { m[k] = 0; for (int h = 0; h < NH; h++) if (cl[L][h] == k) m[k] += prob[h]; t += m[k]; } for (int k = 0; k < nc[L]; k++) { p0[L][k] = a / t; a += m[k]; p1[L][k] = a / t; } }
    for (int x = 0; x < NH; x++) for (int y = 0; y < NH; y++) { float w = 1; for (int r = 0; r < 8; r++) w *= comb(CNT[r] - cnt[x][r], cnt[y][r]); rem[x][y] = w / 58905.f / prob[y]; }
    for (int L = 0; L < 5; L++) for (int q = 0; q < NG; q++) { float t = 0; for (int y = 0; y < NH; y++) wg[L][q][y] = 0; for (int x = 0; x < NH; x++) if (cl[L][x] >= 0 && gr[L][cl[L][x]] == q) { t += prob[x]; for (int y = 0; y < NH; y++) wg[L][q][y] += prob[x] * rem[x][y]; } for (int y = 0; y < NH; y++) wg[L][q][y] = t > 0 ? wg[L][q][y] / t : 1; }
    // a igual fuerza en un lance, tres montones según lo que se lleva en los otros (pesa más lo que antes se cuenta)
    static float ga[4][NH]; for (int h = 0; h < NH; h++) for (int L = 0; L < 4; L++) { float t = 0; for (int f = 0; f < NH; f++) { const int a = L == LG ? g[h] - g[f] : L == LC ? ch[h] - ch[f] : L == LP ? p[h] - p[f] : j[h] || j[f] ? j[h] - j[f] : pts[h] - pts[f]; t += prob[f] * (a > 0 ? 1 : a == 0 ? .5f : 0); } ga[L][h] = t * t * (L == LG ? 1.6f : L == LC ? 1.2f : L == LP ? 1 + pv[h] : 1.f + jv[h]); }
    for (int L = 0; L < 5; L++) for (int k = 0; k < nc[L]; k++) { int o[NH], m = 0; float z[NH], t = 0, a = 0; for (int h = 0; h < NH; h++) if (cl[L][h] == k) { z[h] = 0; for (int x = 0; x < 4; x++) if (x != (L > 3 ? 3 : L)) z[h] += ga[x][h]; int i = m++; while (i > 0 && z[o[i - 1]] > z[h]) { o[i] = o[i - 1]; i--; } o[i] = h; t += prob[h]; }
      const bool igual = m < 2 || z[o[m - 1]] - z[o[0]] < .25f; for (int i = 0; i < m; i++) { const float c = (a + .5f * prob[o[i]]) / t; a += prob[o[i]]; sb[L][o[i]] = igual ? 1 : c < .3333f ? 0 : c < .6667f ? 1 : 2; } }
  }
};

EN float expf_(float x) { if (x < -80) return 0; if (x > 80) x = 80; const float y = x * 1.44269504f; int i = (int)(y + (y < 0 ? -.5f : .5f)); const float f = (y - i) * .693147181f; const float p = 1 + f * (1 + f * (.5f + f * (.166666667f + f * (.0416666667f + f * (.00833333f + f * .00138889f))))); union { int i; float f; } u; u.i = (i + 127) << 23; return p * u.f; }
EN float logf_(float x) { if (x <= 1e-30f) return -69; union { float f; int i; } u; u.f = x; int e = ((u.i >> 23) & 255) - 127; u.i = (u.i & 0x7fffff) | 0x3f800000; float m = u.f; if (m > 1.41421356f) { m *= .5f; e++; } const float z = (m - 1) / (m + 1), y = z * z; return 2 * z * (1 + y * (.333333333f + y * (.2f + y * (.142857143f + y * .111111111f)))) + e * .693147181f; }
// costumbre de la mesa: con qué frecuencia se hace cada cosa, sin mirar el sitio, ni el tanteo, ni lo que han dicho los demás. De ahí solo se sale si se ganan tantos bastantes.
// Las cifras son medias entre todas las manos del lance: se envida sobre todo con lo mejor y alguna vez de farol, y se quiere con la parte buena. m: parte de las manos que hay por delante
struct Costumbre { float envida[5], paga2, sube, ordago; };     // envida: abrir (grande, chica, pares, juego, punto); paga2: querer un envite de 2; sube: subir en vez de querer; ordago: parte de lo anterior que es órdago
static const Costumbre COST = {{.07f, .04f, .12f, .20f, .05f}, .42f, .12f, .002f};

// Árbol de apuestas de un lance. Se abre por orden, primero la pareja de la mano; contesta la otra pareja, uno detrás de otro, y se puede subir «prof» veces.
static const float PICO = .14f, COLA = .35f, ALTO = 4.6f;
EN float brio(float a, float b) { if (b - a < .004f) return (COLA + ALTO * expf_(-(a + b) / 2 / PICO)) / (COLA + ALTO * PICO); return (COLA + ALTO * PICO * (expf_(-a / PICO) - expf_(-b / PICO)) / (b - a)) / (COLA + ALTO * PICO); } // cuánto más se envida, de media, con las manos entre a y b
EN float agrado(float a, float b, float m, float w) { if (b - a < .004f) return 1 / (1 + expf_(((a + b) / 2 - m) / w)); return 1 - w * (logf_(1 + expf_((b - m) / w)) - logf_(1 + expf_((a - m) / w))) / (b - a); } // cuánto se quiere, de media, entre a y b: sí por delante de m, no por detrás
struct Nodo { i8 pl, na, tipo, base; bool libre; i16 hijo[MA], ran[4], r0, si, no, cant[MA]; float lr[MA], l0[MA], su, pg; };  // tipo: 0 abre, 1 contesta. cant: tantos de cada opción (0 paso o no quiero, -1 quiero, 99 órdago)
struct Fin { i8 tipo, lado; i16 st, ran[4]; };                                       // tipo: 0 se enseñan, 1 no querido (lado: quién se lo apunta)
struct Arbol {
  int nn, nt, nr, on, nz, ns, prof; i16 z[8], s[8]; Nodo N[MXN]; Fin F[MXT]; i8 dueno[MXR];
  int fin(int tipo, int lado, int st, const i16 *ran) { Fin &f = F[nt]; f.tipo = tipo; f.lado = lado; f.st = st; for (int k = 0; k < 4; k++) f.ran[k] = ran[k]; return -1 - nt++; }
  int nuevo(int pl, int tipo, const i16 *ran, int na) { Nodo &n = N[nn]; n.pl = pl; n.tipo = tipo; n.na = na; for (int k = 0; k < 4; k++) n.ran[k] = ran[k]; n.r0 = nr; for (int k = 0; k < na; k++) dueno[nr + k] = pl; nr += na; return nn++; }
  int abre(int i, const i16 *ran) { // i: turno
    while (i < 4 && !(on >> ORDEN[i] & 1)) i++; if (i == 4) return fin(0, 0, 0, ran);
    const int p = ORDEN[i], me = nuevo(p, 0, ran, 1 + nz); i16 r[4]; for (int k = 0; k < 4; k++) r[k] = ran[k]; N[me].cant[0] = 0; N[me].si = N[me].no = 0; N[me].base = p;
    r[p] = N[me].r0; int h = abre(i + 1, r); N[me].hijo[0] = h;
    for (int x = 0; x < nz; x++) { r[p] = N[me].r0 + 1 + x; N[me].cant[1 + x] = z[x]; h = contesta(p, (p & 1) ^ 1, 0, 1, z[x], prof, r); N[me].hijo[1 + x] = h; }
    return me;
  }
  // q envidó o subió; contestan «pri» y luego su compañero. «no»: lo que se paga si no se quiere; «si»: lo que se juega si se quiere
  int contesta(int q, int pri, int k, int no, int si, int pf, const i16 *ran) {
    for (; k < 2; k++) if (on >> ((pri + 2 * k) & 3) & 1) break; if (k == 2) return fin(1, q & 1, no, ran);
    const int j = (pri + 2 * k) & 3, sub = pf > 0 && si != ORD ? ns : 0, me = nuevo(j, 1, ran, 2 + sub); i16 r[4]; for (int x = 0; x < 4; x++) r[x] = ran[x]; N[me].si = si; N[me].no = no; N[me].cant[0] = 0; N[me].cant[1] = -1; N[me].base = q;
    r[j] = N[me].r0; int h = contesta(q, pri, k + 1, no, si, pf, r); N[me].hijo[0] = h; r[j] = N[me].r0 + 1; h = fin(0, 0, si, r); N[me].hijo[1] = h;
    for (int x = 0; x < sub; x++) { r[j] = N[me].r0 + 2 + x; N[me].cant[2 + x] = s[x]; h = contesta(j, q, 0, si, s[x] == ORD ? ORD : si + s[x], pf - 1, r); N[me].hijo[2 + x] = h; }
    return me;
  }
  void monta(int on_, int nz_, const i16 *z_, int ns_, const i16 *s_, int prof_) { nn = nt = 0; nr = 4; on = on_; nz = nz_; ns = ns_; prof = prof_; for (int k = 0; k < nz; k++) z[k] = z_[k]; for (int k = 0; k < ns; k++) s[k] = s_[k]; i16 r[4] = {0, 1, 2, 3}; for (int k = 0; k < 4; k++) dueno[k] = k; abre(0, r); }
  // una cantidad vale lo que pesa su tramo: cuanto más grande, más rara
  static float raro(int t) { return 1.f / (t * (float)t); }
  void costumbre(const Costumbre &C, int lance, float faltan) { // faltan: tantos que le quedan a quien menos; cerca del final el órdago deja de ser raro
    for (int x = 0; x < nn; x++) { Nodo &N_ = N[x]; float r[MA], t = 0; const float od = C.ordago + .10f * (faltan < 14 ? (14 - faltan) / 14 : 0); const int k0 = N_.tipo ? 2 : 1; for (int a = k0; a < N_.na; a++) if (N_.cant[a] != ORD) t += raro(N_.cant[a]);
      float su = N_.tipo ? C.sube : C.envida[lance], pg = 0; if (N_.tipo) { const float nn_ = N_.si == ORD ? 24 : N_.si; pg = C.paga2 * __builtin_sqrtf(2.f / nn_) * (N_.no > 1 ? 1.25f : 1); if (N_.si == ORD) pg = .10f; if (N_.na == 2) su = 0; }
      bool ho = false; for (int a = k0; a < N_.na; a++) ho |= N_.cant[a] == ORD; for (int a = k0; a < N_.na; a++) r[a] = N_.cant[a] == ORD ? (t > 0 ? od : 1) : raro(N_.cant[a]) / t * (ho ? 1 - od : 1);
      if (N_.tipo) { r[1] = pg * (1 - su); for (int a = 2; a < N_.na; a++) r[a] *= pg * su; r[0] = 1 - pg; } else { for (int a = 1; a < N_.na; a++) r[a] *= su; r[0] = 1 - su; }
      N_.su = su; N_.pg = pg; N_.libre = false; for (int a = 0; a < N_.na; a++) N_.lr[a] = N_.l0[a] = logf_(r[a]); }
  }
  // quien no juega por costumbre (la persona que se entrena): todas las opciones parten igual
  void suelto(int j) { for (int x = 0; x < nn; x++) if (N[x].pl == j || j < 0) { N[x].libre = true; for (int a = 0; a < N[x].na; a++) N[x].lr[a] = -logf_((float)N[x].na); } }
  // subjuego: «q» acaba de subir de «no» a «si» y le toca contestar a la otra pareja
  void montaRespuesta(int on_, int q, int pri, int no, int si, int ns_, const i16 *s_, int prof_) { nn = nt = 0; nr = 4; on = on_; nz = 0; ns = ns_; prof = prof_; for (int k = 0; k < ns; k++) s[k] = s_[k]; i16 r[4] = {0, 1, 2, 3}; for (int k = 0; k < 4; k++) dueno[k] = k; contesta(q, pri, 0, no, si, prof_, r); }
};

// Resuelve un lance: cada uno con sus creencias sobre las cartas de los demás. Equilibrio con costumbre: cada opción pesa costumbre x exp(valor / lam).
struct Lance {
  const Tablas *T; Arbol A; int L, nk, ms, n;                    // nk fuerzas x ms montones = n clases
  float *R;                                                     // exponente de cada opción: [ranura - 4][clase]
  float B[4][NG][MC];                                           // manos de cada uno según el grupo de quien mira
  float Un[4][2][KP][MC], Ud[4][2][KP][MC];                     // prob. de ganar el juego si se enseña (Un) o se niega (Ud) por k tantos para cada lado (0 mi pareja), clase a clase
  float sig[MXR][MC], rr[MXR][NG][MK], cc[MXR][NG][MK], tot[MXR][NG], pi[MXR][MC]; u8 usa[NG];
  float lp[MXR][MK];                                            // costumbre de cada opción según la fuerza de la mano, en logaritmo
  float *ev, *pm;                                               // al medir: valor de cada opción [ranura - 4][clase]; tantos que salen [jugador][clase][enseñado o negado][lado][0..41]
  float lam, b0, bc, lamJ[4]; int reloj; enum { MIDE, APRENDE, MEJOR } modo; // lamJ: por jugador (0: el de todos). El paso se va acortando: al final manda la media de los valores
  void ranura(int r) { const int j = A.dueno[r]; for (int g = 0; g < NG; g++) { if (!usa[g]) continue; const float *b = B[j][g], *p = pi[r]; float *x = rr[r][g], *c = cc[r][g]; if (ms == 1) for (int s = 0; s < n; s++) x[s] = b[s] * p[s]; else for (int s = 0; s < nk; s++) x[s] = b[3 * s] * p[3 * s] + b[3 * s + 1] * p[3 * s + 1] + b[3 * s + 2] * p[3 * s + 2]; float a = 0; for (int s = nk - 1; s >= 0; s--) { c[s] = a; a += x[s]; } tot[r][g] = a; } }
  void inicio() { for (int g = 0; g < NG; g++) usa[g] = 0; for (int s = 0; s < nk; s++) usa[T->gr[L][s]] = 1; for (int j = 0; j < 4; j++) { for (int s = 0; s < n; s++) pi[j][s] = 1; if (A.on >> j & 1) ranura(j); } }
  // estrategia de la posición q (o de todas, -1) a partir de los exponentes, y con qué manos se llega a cada sitio
  void suave(int q) {
    for (int x = 0; x < A.nn; x++) { const Nodo &N = A.N[x]; if (q >= 0 && N.pl != q) continue; float m[MC], t[MC];
      for (int a = 0; a < N.na; a++) { const float *y = R + (N.r0 - 4 + a) * MC; if (!a) for (int s = 0; s < n; s++) m[s] = y[s]; else for (int s = 0; s < n; s++) m[s] = m[s] > y[s] ? m[s] : y[s]; }
      for (int s = 0; s < n; s++) t[s] = 0; for (int a = 0; a < N.na; a++) { const float *y = R + (N.r0 - 4 + a) * MC; float *o = sig[N.r0 + a]; for (int s = 0; s < n; s++) { o[s] = expf_(y[s] - m[s]); t[s] += o[s]; } }
      const float *pp = pi[N.ran[N.pl]]; for (int a = 0; a < N.na; a++) { float *sg = sig[N.r0 + a], *o = pi[N.r0 + a]; for (int s = 0; s < n; s++) { sg[s] /= t[s]; o[s] = pp[s] * sg[s]; } ranura(N.r0 + a); } }
  }
  // masa de las manos ajenas con la que gana mi pareja, clase a clase
  void gana(int q, const Fin &F, float *W_, float *Q_) {
    float Wk[MK], Qk[MK], *W = ms == 1 ? W_ : Wk, *Q = ms == 1 ? Q_ : Qk;
    const int p = (q + 2) & 3, j1 = (q + 1) & 3, j2 = (q + 3) & 3, m = q < p ? q : p; const bool hp = A.on >> p & 1, h1 = A.on >> j1 & 1, h2 = A.on >> j2 & 1; const float *e = T->emp[L];
    for (int g = 0; g < NG; g++) { if (!usa[g]) continue; const float *r1 = rr[F.ran[j1]][g], *c1 = cc[F.ran[j1]][g], *r2 = rr[F.ran[j2]][g], *c2 = cc[F.ran[j2]][g], *rp = rr[F.ran[p]][g], *cp = cc[F.ran[p]][g];
      const float t = (hp ? tot[F.ran[p]][g] : 1) * (h1 ? tot[F.ran[j1]][g] : 1) * (h2 ? tot[F.ran[j2]][g] : 1); float acc = 0;
      for (int s = 0; s < nk; s++) { const bool mia = T->gr[L][s] == g; const float es = e[s], fs = 1 - es;
        if (mia) { const float a1 = h1 ? c1[s] + r1[s] * (q < j1 ? es : fs) : 1, a2 = h2 ? c2[s] + r2[s] * (q < j2 ? es : fs) : 1; float w;
          if (hp) { const float b1 = h1 ? c1[s] + r1[s] * (m < j1 ? es : fs) : 1, b2 = h2 ? c2[s] + r2[s] * (m < j2 ? es : fs) : 1; w = cp[s] * a1 * a2 + rp[s] * b1 * b2 + acc; } else w = a1 * a2;
          W[s] = w; Q[s] = t; }
        if (hp) acc += rp[s] * (h1 ? c1[s] + r1[s] * (p < j1 ? es : fs) : 1) * (h2 ? c2[s] + r2[s] * (p < j2 ? es : fs) : 1); } }
    if (ms > 1) for (int s = 0; s < nk; s++) for (int x = 0; x < 3; x++) { W_[3 * s + x] = W[s]; Q_[3 * s + x] = Q[s]; }
  }
  void otros(int q, const i16 *ran, float *Q) { float t[NG]; for (int g = 0; g < NG; g++) { t[g] = 1; if (usa[g]) for (int j = 0; j < 4; j++) if (j != q && (A.on >> j & 1)) t[g] *= tot[ran[j]][g]; } for (int s = 0; s < n; s++) Q[s] = t[T->gr[L][s / ms]]; }
  inline void suma(int q, int s, int t, int l, int k, float x) { pm[(((q * MC + s) * 2 + t) * 2 + l) * KP + k] += x; }
  void final(int q, const Fin &F, float *v) {
    float W[MC], Q[MC]; const float *o = pi[F.ran[q]];
    if (F.tipo) { otros(q, F.ran, Q); const int l = F.lado == (q & 1) ? 0 : 1; const float *u = Ud[q][l][F.st]; for (int s = 0; s < n; s++) v[s] = Q[s] * u[s]; if (pm) for (int s = 0; s < n; s++) suma(q, s, 1, l, F.st, Q[s] * o[s]); return; }
    gana(q, F, W, Q); if (F.st == ORD) { for (int s = 0; s < n; s++) v[s] = W[s]; } else { const float *uw = Un[q][0][F.st], *ul = Un[q][1][F.st]; for (int s = 0; s < n; s++) v[s] = W[s] * uw[s] + (Q[s] - W[s]) * ul[s]; }
    if (pm) { const int t = F.st == ORD, k = t ? 41 : F.st; for (int s = 0; s < n; s++) { suma(q, s, t, 0, k, W[s] * o[s]); suma(q, s, t, 1, k, (Q[s] - W[s]) * o[s]); } }
  }
  void baja(int x, int q, float *v) {
    if (x < 0) { final(q, A.F[-1 - x], v); return; } const Nodo &N = A.N[x];
    if (N.pl != q) { float w[MC]; baja(N.hijo[0], q, v); for (int a = 1; a < N.na; a++) { baja(N.hijo[a], q, w); for (int s = 0; s < n; s++) v[s] += w[s]; } return; }
    float w[MA][MC], Q[MC]; for (int a = 0; a < N.na; a++) baja(N.hijo[a], q, w[a]); otros(q, N.ran, Q);
    if (modo == MEJOR) { for (int a = 0; a < N.na; a++) for (int s = 0; s < n; s++) if (!a || w[a][s] > v[s]) v[s] = w[a][s]; return; }
    for (int s = 0; s < n; s++) v[s] = 0; for (int a = 0; a < N.na; a++) { const float *sg = sig[N.r0 + a]; for (int s = 0; s < n; s++) v[s] += sg[s] * w[a][s]; }
    if (modo == APRENDE) { const float il = 1 / (lamJ[q] > 0 ? lamJ[q] : lam), bet = bc / (reloj + bc / b0); for (int a = 0; a < N.na; a++) { float *y = R + (N.r0 - 4 + a) * MC; const float *l = lp[N.r0 - 4 + a]; for (int s = 0; s < n; s++) y[s] += bet * (l[s / ms] + (Q[s] > 1e-20f ? w[a][s] / Q[s] : 0) * il - y[s]); } }
    else if (ev) for (int a = 0; a < N.na; a++) { float *e = ev + (N.r0 - 4 + a) * MC; for (int s = 0; s < n; s++) e[s] = Q[s] > 1e-20f ? w[a][s] / Q[s] : 0; }
  }
  // la costumbre de cada sitio del árbol, fuerza a fuerza
  void previos() {
    for (int x = 0; x < A.nn; x++) { const Nodo &N = A.N[x]; if (N.libre) { for (int a = 0; a < N.na; a++) for (int k = 0; k < nk; k++) lp[N.r0 - 4 + a][k] = N.lr[a]; continue; }
      if (!N.tipo) { for (int k = 0; k < nk; k++) { float e = N.su * brio(T->p0[L][k], T->p1[L][k]); if (e > .85f) e = .85f; const float si = logf_(e / N.su), no = logf_((1 - e) / (1 - N.su)); for (int a = 0; a < N.na; a++) lp[N.r0 - 4 + a][k] = N.lr[a] + (a ? si : no); } continue; }
      const float w = .4f * N.pg < .1f ? .4f * N.pg : .1f; float m0 = 0, m1 = 1; for (int i = 0; i < 18; i++) { const float m = (m0 + m1) / 2; if (agrado(0, 1, m, w) > N.pg) m1 = m; else m0 = m; } // con esta media
      float z = 0, y = 0; for (int i = 0; i < 40; i++) { const float q = agrado(i / 40.f, (i + 1) / 40.f, m0, w); z += q; y += q * brio(i / 40.f, (i + 1) / 40.f); } y /= z;
      for (int k = 0; k < nk; k++) { float q = k ? agrado(T->p0[L][k], T->p1[L][k], m0, w) : agrado(0, 0, m0, w); // con lo mejor posible nadie dice que no
        if (q < 1e-4f) q = 1e-4f; if (q > .995f) q = .995f; float e = N.su * brio(T->p0[L][k], T->p1[L][k]) / y; if (e > .7f) e = .7f;
        lp[N.r0 - 4][k] = N.lr[0] + logf_((1 - q) / (1 - N.pg)); lp[N.r0 - 3][k] = N.lr[1] + logf_(q * (1 - e) / (N.pg * (1 - N.su))); const float s = N.su > 0 ? logf_(q * e / (N.pg * N.su)) : 0; for (int a = 2; a < N.na; a++) lp[N.r0 - 4 + a][k] = N.lr[a] + s; } }
  }
  void empieza() { previos(); for (int x = 0; x < A.nn; x++) { const Nodo &N = A.N[x]; for (int a = 0; a < N.na; a++) { float *y = R + (N.r0 - 4 + a) * MC; for (int s = 0; s < n; s++) y[s] = lp[N.r0 - 4 + a][s / ms]; } } }
  void aprende(int it) { float v[MC]; pm = ev = 0; modo = APRENDE; previos(); inicio(); suave(-1); for (int t = 0; t < it; t++, reloj++) for (int q = 0; q < 4; q++) if (A.on >> q & 1) { baja(0, q, v); suave(q); } }
  // valor de cada clase; si se piden, el de cada opción y los tantos que salen
  void mide(float (*val)[MC], float *ev_, float *pm_, bool respuesta = false) { ev = ev_; pm = pm_; modo = respuesta ? MEJOR : MIDE; inicio(); suave(-1); for (int q = 0; q < 4; q++) if (A.on >> q & 1) baja(0, q, val[q]); ev = pm = 0; }
};
}
