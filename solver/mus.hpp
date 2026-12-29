// Mus GTO · reglas y tablas de manos (40 naipes, 8 reyes, 8 ases)
// Rangos: 0=A(1,2) 1=4 2=5 3=6 4=7 5=Sota 6=Caballo 7=Rey(12,3)
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <thread>
#include <vector>

static const int CNT[8] = {8, 4, 4, 4, 4, 4, 4, 8};
static const int PTS[8] = {1, 4, 5, 6, 7, 10, 10, 10};
static const int NH = 330;

struct RNG {
  uint64_t a, b;
  explicit RNG(uint64_t seed) {
    uint64_t z = seed * 0x9E3779B97F4A7C15ULL + 0x1234567;
    auto sm = [&] { z += 0x9E3779B97F4A7C15ULL; uint64_t x = z; x = (x ^ (x >> 30)) * 0xBF58476D1CE4E5B9ULL; x = (x ^ (x >> 27)) * 0x94D049BB133111EBULL; return x ^ (x >> 31); };
    a = sm(); b = sm();
  }
  inline uint64_t next() { uint64_t s0 = a, s1 = b, r = s0 + s1; s1 ^= s0; a = ((s0 << 24) | (s0 >> 40)) ^ s1 ^ (s1 << 16); b = (s1 << 37) | (s1 >> 27); return r; }
  inline uint32_t below(uint32_t n) { return (uint32_t)(((next() >> 32) * (uint64_t)n) >> 32); }
  inline float uni() { return (float)(next() >> 40) * 0x1p-24f; }
};

struct Tables {
  uint8_t c[NH][4];      // cartas ordenadas de mayor a menor
  uint8_t cnt[NH][8];
  int16_t id[4096];      // cualquier orden de 4 rangos -> mano
  int g[NH], ch[NH], p[NH], j[NH], pt[NH]; // fuerza en grande, chica, pares, juego, punto
  uint8_t pv[NH], jv[NH];                  // tantos de pares y de juego
  double prob[NH];                         // probabilidad en el reparto
  uint8_t deck[NH][36];                    // baraja sin esa mano
  static int comb(int n, int k) { if (k < 0 || k > n) return 0; int r = 1; for (int i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; }
  Tables() {
    int n = 0;
    for (int a = 7; a >= 0; a--) for (int b = a; b >= 0; b--) for (int d = b; d >= 0; d--) for (int e = d; e >= 0; e--) {
      c[n][0] = a; c[n][1] = b; c[n][2] = d; c[n][3] = e; n++;
    }
    for (int h = 0; h < NH; h++) {
      memset(cnt[h], 0, 8);
      int s = 0;
      for (int k = 0; k < 4; k++) { cnt[h][c[h][k]]++; s += PTS[c[h][k]]; }
      int pr[4] = {0, 1, 2, 3};
      do { id[c[h][pr[0]] * 512 + c[h][pr[1]] * 64 + c[h][pr[2]] * 8 + c[h][pr[3]]] = h; } while (std::next_permutation(pr, pr + 4));
      g[h] = c[h][0] * 512 + c[h][1] * 64 + c[h][2] * 8 + c[h][3];
      ch[h] = 4095 - (c[h][3] * 512 + c[h][2] * 64 + c[h][1] * 8 + c[h][0]);
      std::vector<int> two, three, four;
      for (int r = 7; r >= 0; r--) { if (cnt[h][r] == 4) four.push_back(r); else if (cnt[h][r] == 3) three.push_back(r); else if (cnt[h][r] == 2) two.push_back(r); }
      p[h] = 0; pv[h] = 0;
      if (four.size()) { p[h] = 200 + four[0] * 8 + four[0]; pv[h] = 3; }
      else if (two.size() == 2) { p[h] = 200 + two[0] * 8 + two[1]; pv[h] = 3; }
      else if (three.size()) { p[h] = 100 + three[0]; pv[h] = 2; }
      else if (two.size() == 1) { p[h] = 1 + two[0]; pv[h] = 1; }
      j[h] = 0; jv[h] = 0; pt[h] = s;
      if (s >= 31) {
        static const int ord[8] = {33, 34, 35, 36, 37, 40, 32, 31};
        for (int k = 0; k < 8; k++) if (ord[k] == s) j[h] = k + 1;
        jv[h] = s == 31 ? 3 : 2;
      }
      double w = 1; for (int r = 0; r < 8; r++) w *= comb(CNT[r], cnt[h][r]);
      prob[h] = w / 91390.0;
      int m = 0; for (int r = 0; r < 8; r++) for (int k = 0; k < CNT[r] - cnt[h][r]; k++) deck[h][m++] = r;
    }
  }
};
static const Tables T;
static const char *RN = "A4567SCR";
static inline std::string hname(int h) { std::string s; for (int k = 0; k < 4; k++) s += RN[T.c[h][k]]; return s; }

// Descartes: para cada mano, cada subconjunto de cartas que se tiran y la distribución exacta de la mano resultante
struct Draw { int16_t to; float p; };
struct Disc { uint8_t mask; uint8_t n; std::vector<Draw> d; };
struct Discards {
  std::vector<Disc> v[NH];
  Discards() {
    for (int h = 0; h < NH; h++) {
      std::vector<int> seen;
      for (int mask = 1; mask < 16; mask++) {
        int keep[4], nk = 0, key = 1;
        for (int k = 0; k < 4; k++) if (!(mask >> k & 1)) { keep[nk++] = T.c[h][k]; key = key * 9 + T.c[h][k] + 1; }
        if (std::find(seen.begin(), seen.end(), key) != seen.end()) continue;
        seen.push_back(key);
        int n = 4 - nk, left[8];
        for (int r = 0; r < 8; r++) left[r] = CNT[r] - T.cnt[h][r];
        double tot = Tables::comb(36, n);
        Disc D; D.mask = mask; D.n = n;
        int m[8];
        auto rec = [&](auto &&self, int r, int rem, double w) -> void {
          if (w == 0) return;
          if (r == 8) { if (rem) return; int all[4], q = 0; for (int i = 0; i < nk; i++) all[q++] = keep[i]; for (int i = 0; i < 8; i++) for (int t = 0; t < m[i]; t++) all[q++] = i;
            D.d.push_back({T.id[all[0] * 512 + all[1] * 64 + all[2] * 8 + all[3]], (float)(w / tot)}); return; }
          for (int t = 0; t <= rem && t <= left[r]; t++) { m[r] = t; self(self, r + 1, rem - t, w * Tables::comb(left[r], t)); }
        };
        rec(rec, 0, n, 1.0);
        v[h].push_back(std::move(D));
      }
    }
  }
};
