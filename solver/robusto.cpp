// Mus GTO · cuánto cambia el consejo de cortar o dar mus si en los lances se juega de otra manera. Resuelve un tanteo en ocho mesas y guarda, para cada una, los tantos que
// gana cortar con cada mano en cada sitio (4 x 330 números). Las mesas: la de siempre; sin fijarse en lo que han dicho los demás; con más y con menos apego a la costumbre;
// envidando más y menos, y queriendo más y menos. Uso: ./robusto carpeta_resultados salida.bin [a b]
#include "corrige.hpp"
using namespace mus;
static Tablas T; static Descartes D; static Lance L; static Mesa A; static Modelo M; static float W[1600];
int main(int argc, char **argv) {
  const int a = argc > 4 ? atoi(argv[3]) : 0, b = argc > 4 ? atoi(argv[4]) : 0; T.init(); D.init(T); FILE *f = fopen((std::string(argv[1]) + "/W.txt").c_str(), "r"); for (int i = 0; i < 1600; i++) if (fscanf(f, "%f", W + i) != 1) return 1; fclose(f); FILE *o = fopen(argv[2], "wb");
  for (int v = 0; v < 8; v++) { Ajustes J; J.vueltas = 6; J.it0 = 50; J.it1 = 20; J.cuantas = 300000; if (v == 1) J.lamE = 100; if (v == 2) J.lamE = .8f; if (v == 3) J.lamE = .2f; if (v == 4 || v == 5) for (float &x : J.C.envida) x *= v == 4 ? 1.7f : .55f; if (v == 6) J.C.paga2 *= 1.3f; if (v == 7) J.C.paga2 *= .72f;
    M = Modelo(); M.J = J; M.init(T, D, L, A); M.pon(a, b, W); M.resuelve(false, false); for (int p = 0; p < 4; p++) for (int h = 0; h < NH; h++) { const float x = (M.EC[0][p][h] - M.EM[0][p][h]) / M.esc; fwrite(&x, 4, 1, o); } fflush(o); }
  fclose(o);
}
