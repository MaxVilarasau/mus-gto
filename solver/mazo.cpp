// Mus GTO · lo que vale de verdad cada descarte según las cartas que quedan en el mazo. Juega manos normales y, cada vez que los cuatro dan mus y alguien
// lleva una de las manos de la lista, repite la situación con las dos opciones y las mismas cartas por salir. Sirve para comprobar las curvas de la página.
// Uso: ./mazo carpeta_resultados salida.json [manos]
#include "corrige.hpp"
using namespace mus;
static Tablas T; static Descartes D; static Lance L; static Mesa A; static Modelo M; static float W[1600];
struct Caso { const char *mano, *una, *otra; int h, K[2]; };
static Caso C[] = {{"RC54", "RC", "R"}, {"RS54", "RS", "R"}, {"CS54", "CS", "nada"}, {"RR71", "RR1", "RR"}, {"R741", "R74", "R"}, {"RS74", "R74", "RS"}, {"R711", "R11", "R"}, {"7411", "11", "nada"}, {"RCS1", "RCS", "R"}, {"RRC1", "RRC", "RR"}};
static const int NC = sizeof C / sizeof C[0], REP = 16; static double sm[NC][4][4][25][3]; static Azar g2(4242); static bool dentro = false; // caso, mus que van (3: baraja nueva), sitio, cartas que quedan
static void mira(Simulador &S, int r) {
  if (dentro) return; dentro = true; static std::unique_ptr<Simulador> X; if (!X) X = std::make_unique<Simulador>(S);
  for (int i = 0; i < NC; i++) for (int p = 0; p < 4; p++) if (S.h[p] == C[i].h) {
    double d = 0; for (int k = 0; k < REP; k++) { double v[2]; const uint64_t sem = g2.sig(); for (int o = 0; o < 2; o++) { memcpy(X->mazo, S.mazo, sizeof S.mazo); X->nm = S.nm; memcpy(X->tira, S.tira, sizeof S.tira); X->nt = S.nt; memcpy(X->m, S.m, sizeof S.m); memcpy(X->h, S.h, sizeof S.h); X->e = S.e; X->nueva = S.nueva; X->mira = nullptr;
        Azar g(sem); for (int x = X->nm - 1; x > 0; x--) std::swap(X->mazo[x], X->mazo[g.n(x + 1)]); v[o] = X->desde(g, r, true, nullptr, p, C[i].K[o], -1, nullptr); if (p & 1) v[o] = 1 - v[o]; } d += v[0] - v[1]; }
    d /= REP * M.esc; double *x = sm[i][S.e == 6 ? 3 : std::min(r, 2)][p][S.nm]; x[0]++; x[1] += d; x[2] += d * d; }
  dentro = false; }
int main(int argc, char **argv) {
  const int N = argc > 3 ? atoi(argv[3]) : 4000000; T.init(); D.init(T); FILE *f = fopen((std::string(argv[1]) + "/W.txt").c_str(), "r"); for (int i = 0; i < 1600; i++) if (fscanf(f, "%f", W + i) != 1) return 1; fclose(f);
  for (Caso &c : C) { int x[4]; for (int k = 0; k < 4; k++) x[k] = std::string("14567SCR").find(c.mano[k]); c.h = T.id[x[0] * 512 + x[1] * 64 + x[2] * 8 + x[3]]; for (int o = 0; o < 2; o++) { c.K[o] = -1; for (int k = 0; k < D.nde[c.h]; k++) if (nomK(D, D.de[c.h][k]) == (o ? c.otra : c.una)) c.K[o] = D.de[c.h][k]; if (c.K[o] < 0) { fprintf(stderr, "no se puede guardar %s con %s\n", o ? c.otra : c.una, c.mano); return 1; } } }
  M.J.vueltas = 8; M.init(T, D, L, A); M.pon(0, 0, W); M.resuelve(false, false); auto S = std::make_unique<Simulador>(M); S->mira = mira; Azar g(77); for (int i = 0; i < N; i++) S->una(g, nullptr);
  f = fopen(argv[2], "w"); fprintf(f, "["); for (int i = 0; i < NC; i++) { fprintf(f, "%s{\"mano\":\"%s\",\"una\":\"%s\",\"otra\":\"%s\",\"casos\":[", i ? ",\n" : "", C[i].mano, C[i].una, C[i].otra); bool pr = true; // cada caso: sitio, mus que van, cartas que quedan, veces, ventaja en tantos de la primera opción y su error
    for (int p = 0; p < 4; p++) for (int r = 0; r < 4; r++) for (int n = 0; n < 25; n++) { const double *x = sm[i][r][p][n]; if (x[0] < 20) continue; const double m = x[1] / x[0]; fprintf(f, "%s[%d,%d,%d,%.0f,%.3f,%.3f]", pr ? "" : ",", p, r, n, x[0], m, std::sqrt(std::max(0., x[2] / x[0] - m * m) / x[0])); pr = false; } fprintf(f, "]}"); }
  fprintf(f, "]\n"); fclose(f);
}
