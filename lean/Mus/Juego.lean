import Mathlib
import Mus.Cartas

/-!
# Una solución del programa, comprobada

El lance de juego entre la mano y un rival, los dos con juego, contado con todas las cartas. Se puede envidar 2,
y a un envite se contesta «no quiero», «quiero» o «cinco más». Los tantos son los de la pareja mano: quien gana se
apunta lo envidado y lo que vale su juego (3 la 31 y 2 los demás). Si no se quiere, 1 (o 2 tras «cinco más») y su juego.

Las tablas de abajo las ha escrito el mismo programa que juega en la web, redondeadas a milésimas. Lean comprueba que
nadie, juegue como juegue, puede sacarles más que unas centésimas de tanto: son un equilibrio de Nash con ese margen.
-/

open Finset

namespace Mus.Juego

/-- Juegos de mejor a peor. -/
def juegos : List ℕ := [31, 32, 40, 37, 36, 35, 34, 33]

/-- Maneras de que la mano lleve el juego `i` y el rival el `j`, con las cartas que quedan. -/
def reparto : List (List ℤ) :=
  [[40803840, 13520640, 7134400, 10046400, 10133760, 10133760, 13802880, 9811200],
    [13520640, 3734640, 2642640, 3144960, 3319680, 3144960, 4761120, 2620800],
    [7134400, 2642640, 900900, 1601600, 1601600, 1601600, 2322320, 1921920],
    [10046400, 3144960, 1601600, 1921920, 2562560, 2562560, 3086720, 2096640],
    [10133760, 3319680, 1601600, 2562560, 1921920, 2562560, 3610880, 2096640],
    [10133760, 3144960, 1601600, 2562560, 2562560, 1921920, 3610880, 2795520],
    [13802880, 4761120, 2322320, 3086720, 3610880, 3610880, 4084080, 3319680],
    [9811200, 2620800, 1921920, 2096640, 2096640, 2795520, 3319680, 1572480]]

def w (i j : Fin 8) : ℤ := (reparto.getD i []).getD j 0

/-- La misma cuenta, mano a mano, con la baraja entera. -/
def cuenta (i j : Fin 8) : ℕ :=
  ((manos.filter fun h => suma h == juegos.getD i 0).map fun h =>
    formas h * ((manos.filter fun k => suma k == juegos.getD j 0).map fun k =>
      (List.zipWith Nat.choose (List.zipWith (· - ·) naipes h) k).prod).sum).sum

set_option maxRecDepth 100000 in
theorem reparto_bien : ∀ i j, w i j = cuenta i j := by decide +kernel

def vale (i : Fin 8) : ℤ := if i = 0 then 3 else 2

/-- Tantos para la mano si se enseña con `n` envidados. A iguales, gana la mano. -/
def ensena (n : ℤ) (i j : Fin 8) : ℤ := if i ≤ j then n + vale i else -(n + vale j)

/-- Lo que saca la mano con el juego `i` contra el `j`. `m`: pasar o envidar 2; `a`: qué hace si le envidan (no quiero,
quiero, cinco más); `c`: si le suben (no quiero, quiero). Del rival, `r`: pasar o envidar 2; `s`: si le suben; `t`: si le envidan. -/
def pago {R : Type*} [CommRing R] (i j : Fin 8) (m : Fin 2 → R) (a : Fin 3 → R) (c : Fin 2 → R)
    (r : Fin 2 → R) (s : Fin 2 → R) (t : Fin 3 → R) : R :=
  m 0 * (r 0 * (ensena 0 i j : R) + r 1 * (a 0 * ((-(1 + vale j) : ℤ) : R) + a 1 * (ensena 2 i j : R) +
      a 2 * (s 0 * ((2 + vale i : ℤ) : R) + s 1 * (ensena 7 i j : R)))) +
  m 1 * (t 0 * ((1 + vale i : ℤ) : R) + t 1 * (ensena 2 i j : R) +
      t 2 * (c 0 * ((-(2 + vale j) : ℤ) : R) + c 1 * (ensena 7 i j : R)))

/-- Parejas de manos posibles con juego en los dos lados. -/
def todas : ℤ := 320003460

/-- Tantos que saca la mano, de media. -/
noncomputable def media (m : Fin 8 → Fin 2 → ℝ) (a : Fin 8 → Fin 3 → ℝ) (c : Fin 8 → Fin 2 → ℝ)
    (r : Fin 8 → Fin 2 → ℝ) (s : Fin 8 → Fin 2 → ℝ) (t : Fin 8 → Fin 3 → ℝ) : ℝ :=
  (∑ i, ∑ j, (w i j : ℝ) * pago i j (m i) (a i) (c i) (r j) (s j) (t j)) / todas

/-- Frecuencias: no negativas y que suman 1. -/
def Frec {n : ℕ} (p : Fin n → ℝ) : Prop := (∀ k, 0 ≤ p k) ∧ ∑ k, p k = 1

/-- Lo que escribe el programa, en milésimas. -/
structure Solucion where
  (m a c r s t : List (List ℤ))

namespace Solucion

def fila {n : ℕ} (l : List (List ℤ)) (i : Fin 8) (k : Fin n) : ℤ := (l.getD i []).getD k 0
noncomputable def real {n : ℕ} (l : List (List ℤ)) (i : Fin 8) (k : Fin n) : ℝ := (fila l i k : ℝ) / 1000

def ocho (f : Fin 8 → ℤ) : ℤ := f 0 + f 1 + f 2 + f 3 + f 4 + f 5 + f 6 + f 7

variable (x : Solucion)

/- Lo que vale cada opción de la mano con el juego `i`, contra el rival del programa (por mil al cuadrado). -/
def P (i : Fin 8) : ℤ := ocho fun j => w i j * (1000 * fila (n := 2) x.r j 0 * ensena 0 i j)
def A0 (i : Fin 8) : ℤ := ocho fun j => w i j * (1000 * fila (n := 2) x.r j 1 * -(1 + vale j))
def A1 (i : Fin 8) : ℤ := ocho fun j => w i j * (1000 * fila (n := 2) x.r j 1 * ensena 2 i j)
def A2 (i : Fin 8) : ℤ := ocho fun j => w i j * (fila (n := 2) x.r j 1 *
  (fila (n := 2) x.s j 0 * (2 + vale i) + fila (n := 2) x.s j 1 * ensena 7 i j))
def T (i : Fin 8) : ℤ := ocho fun j => w i j * (1000 * (fila (n := 3) x.t j 0 * (1 + vale i) + fila (n := 3) x.t j 1 * ensena 2 i j))
def C0 (i : Fin 8) : ℤ := ocho fun j => w i j * (1000 * fila (n := 3) x.t j 2 * -(2 + vale j))
def C1 (i : Fin 8) : ℤ := ocho fun j => w i j * (1000 * fila (n := 3) x.t j 2 * ensena 7 i j)

/-- Lo más que puede sacar la mano, decida lo que decida en cada sitio. -/
def topeMano : ℤ := ocho fun i => max (x.P i + max (x.A0 i) (max (x.A1 i) (x.A2 i))) (x.T i + max (x.C0 i) (x.C1 i))

/- Lo mismo para el rival con el juego `j`, contra la mano del programa (por mil al cuadrado y al cubo). -/
def R0 (j : Fin 8) : ℤ := ocho fun i => w i j * (1000000 * fila (n := 2) x.m i 0 * ensena 0 i j)
def R1 (j : Fin 8) : ℤ := ocho fun i => w i j * (1000 * fila (n := 2) x.m i 0 *
  (fila (n := 3) x.a i 0 * -(1 + vale j) + fila (n := 3) x.a i 1 * ensena 2 i j))
def S0 (j : Fin 8) : ℤ := ocho fun i => w i j * (1000 * fila (n := 2) x.m i 0 * fila (n := 3) x.a i 2 * (2 + vale i))
def S1 (j : Fin 8) : ℤ := ocho fun i => w i j * (1000 * fila (n := 2) x.m i 0 * fila (n := 3) x.a i 2 * ensena 7 i j)
def T0 (j : Fin 8) : ℤ := ocho fun i => w i j * (1000000 * fila (n := 2) x.m i 1 * (1 + vale i))
def T1 (j : Fin 8) : ℤ := ocho fun i => w i j * (1000000 * fila (n := 2) x.m i 1 * ensena 2 i j)
def T2 (j : Fin 8) : ℤ := ocho fun i => w i j * (1000 * fila (n := 2) x.m i 1 *
  (fila (n := 2) x.c i 0 * -(2 + vale j) + fila (n := 2) x.c i 1 * ensena 7 i j))

/-- Lo menos en que puede dejar el rival a la mano. -/
def topeRival : ℤ := ocho fun j => min (x.R0 j) (x.R1 j + min (x.S0 j) (x.S1 j)) + min (x.T0 j) (min (x.T1 j) (x.T2 j))

/-- Tantos de la mano si los dos juegan como dice el programa (por mil a la cuarta). -/
def valor : ℤ := ocho fun i => fila (n := 2) x.m i 0 * (1000 * x.P i + fila (n := 3) x.a i 0 * x.A0 i +
    fila (n := 3) x.a i 1 * x.A1 i + fila (n := 3) x.a i 2 * x.A2 i) +
  fila (n := 2) x.m i 1 * (1000 * x.T i + fila (n := 2) x.c i 0 * x.C0 i + fila (n := 2) x.c i 1 * x.C1 i)

theorem ocho_eq (f : Fin 8 → ℤ) : ((ocho f : ℤ) : ℝ) = ∑ i, (f i : ℝ) := by
  rw [Fin.sum_univ_eight]; unfold ocho; push_cast; ring

/-- La media, ordenada por el juego de la mano. -/
theorem por_mano (m : Fin 8 → Fin 2 → ℝ) (a : Fin 8 → Fin 3 → ℝ) (c : Fin 8 → Fin 2 → ℝ) :
    media m a c (real x.r) (real x.s) (real x.t) = (∑ i, (m i 0 * ((x.P i : ℝ) + (a i 0 * x.A0 i + a i 1 * x.A1 i + a i 2 * x.A2 i)) +
      m i 1 * ((x.T i : ℝ) + (c i 0 * x.C0 i + c i 1 * x.C1 i)))) / (1000 ^ 2 * todas) := by
  unfold media
  rw [div_mul_eq_div_div]; congr 1; rw [Finset.sum_div]
  refine Finset.sum_congr rfl fun i _ => ?_
  simp only [P, A0, A1, A2, T, C0, C1, ocho_eq, Fin.sum_univ_eight, pago, real]
  push_cast; ring

/-- La media, ordenada por el juego del rival. -/
theorem por_rival (r : Fin 8 → Fin 2 → ℝ) (s : Fin 8 → Fin 2 → ℝ) (t : Fin 8 → Fin 3 → ℝ) :
    media (real x.m) (real x.a) (real x.c) r s t = (∑ j, (r j 0 * (x.R0 j : ℝ) + r j 1 * ((x.R1 j : ℝ) + (s j 0 * x.S0 j + s j 1 * x.S1 j)) +
      (t j 0 * (x.T0 j : ℝ) + t j 1 * x.T1 j + t j 2 * x.T2 j))) / (1000 ^ 3 * todas) := by
  unfold media
  rw [Finset.sum_comm, div_mul_eq_div_div]; congr 1; rw [Finset.sum_div]
  refine Finset.sum_congr rfl fun j _ => ?_
  simp only [R0, R1, S0, S1, T0, T1, T2, ocho_eq, Fin.sum_univ_eight, pago, real]
  push_cast; ring

theorem valor_eq : media (real x.m) (real x.a) (real x.c) (real x.r) (real x.s) (real x.t) = (x.valor : ℝ) / (1000 ^ 4 * todas) := by
  have h4 : (x.valor : ℝ) / (1000 ^ 4 * todas) = (x.valor / 1000 ^ 2) / (1000 ^ 2 * todas) := by
    rw [div_div]; congr 1; ring
  rw [h4, por_mano, valor, ocho_eq]
  congr 1; rw [Finset.sum_div]
  refine Finset.sum_congr rfl fun i _ => ?_
  simp only [real]; push_cast; ring

theorem dos {p : Fin 2 → ℝ} (h : Frec p) {u v b : ℝ} (hu : u ≤ b) (hv : v ≤ b) : p 0 * u + p 1 * v ≤ b := by
  have h1 := h.2; rw [Fin.sum_univ_two] at h1
  have hb : p 0 * b + p 1 * b = b := by rw [← add_mul, h1, one_mul]
  linarith [mul_le_mul_of_nonneg_left hu (h.1 0), mul_le_mul_of_nonneg_left hv (h.1 1)]

theorem tres {p : Fin 3 → ℝ} (h : Frec p) {u v z b : ℝ} (hu : u ≤ b) (hv : v ≤ b) (hz : z ≤ b) : p 0 * u + p 1 * v + p 2 * z ≤ b := by
  have h1 := h.2; rw [Fin.sum_univ_three] at h1
  have hb : p 0 * b + p 1 * b + p 2 * b = b := by rw [← add_mul, ← add_mul, h1, one_mul]
  linarith [mul_le_mul_of_nonneg_left hu (h.1 0), mul_le_mul_of_nonneg_left hv (h.1 1), mul_le_mul_of_nonneg_left hz (h.1 2)]

/-- La mano no pasa del tope, juegue como juegue. -/
theorem mano_no_pasa (m : Fin 8 → Fin 2 → ℝ) (a : Fin 8 → Fin 3 → ℝ) (c : Fin 8 → Fin 2 → ℝ)
    (hm : ∀ i, Frec (m i)) (ha : ∀ i, Frec (a i)) (hc : ∀ i, Frec (c i)) :
    media m a c (real x.r) (real x.s) (real x.t) ≤ (x.topeMano : ℝ) / (1000 ^ 2 * todas) := by
  rw [por_mano, topeMano, ocho_eq]
  refine div_le_div_of_nonneg_right (Finset.sum_le_sum fun i _ => ?_) (by norm_num [todas])
  push_cast
  refine dos (hm i) (le_max_of_le_left (add_le_add le_rfl (tres (ha i) ?_ ?_ ?_))) (le_max_of_le_right (add_le_add le_rfl (dos (hc i) ?_ ?_)))
  · exact le_max_left _ _
  · exact le_max_of_le_right (le_max_left _ _)
  · exact le_max_of_le_right (le_max_right _ _)
  · exact le_max_left _ _
  · exact le_max_right _ _

/-- Y el rival no la baja de su tope. -/
theorem rival_no_baja (r : Fin 8 → Fin 2 → ℝ) (s : Fin 8 → Fin 2 → ℝ) (t : Fin 8 → Fin 3 → ℝ)
    (hr : ∀ i, Frec (r i)) (hs : ∀ i, Frec (s i)) (ht : ∀ i, Frec (t i)) :
    (x.topeRival : ℝ) / (1000 ^ 3 * todas) ≤ media (real x.m) (real x.a) (real x.c) r s t := by
  rw [por_rival, topeRival, ocho_eq]
  refine div_le_div_of_nonneg_right (Finset.sum_le_sum fun j _ => ?_) (by norm_num [todas])
  push_cast
  have menos2 : ∀ {p : Fin 2 → ℝ}, Frec p → ∀ {u v b : ℝ}, b ≤ u → b ≤ v → b ≤ p 0 * u + p 1 * v := by
    intro p h u v b hu hv; have := dos h (neg_le_neg hu) (neg_le_neg hv); linarith
  have menos3 : ∀ {p : Fin 3 → ℝ}, Frec p → ∀ {u v z b : ℝ}, b ≤ u → b ≤ v → b ≤ z → b ≤ p 0 * u + p 1 * v + p 2 * z := by
    intro p h u v z b hu hv hz; have := tres h (neg_le_neg hu) (neg_le_neg hv) (neg_le_neg hz); linarith
  refine add_le_add (menos2 (hr j) (min_le_left _ _) ((min_le_right _ _).trans (add_le_add le_rfl (menos2 (hs j) ?_ ?_)))) (menos3 (ht j) ?_ ?_ ?_)
  · exact min_le_left _ _
  · exact min_le_right _ _
  · exact min_le_left _ _
  · exact (min_le_right _ _).trans (min_le_left _ _)
  · exact (min_le_right _ _).trans (min_le_right _ _)

/-- Equilibrio de Nash con un margen de `e` tantos: ni la mano ni el rival ganan más de `e` cambiando de estrategia, sea cual sea la nueva. -/
def Equilibrio (e : ℝ) : Prop :=
  (∀ m a c, (∀ i, Frec (m i)) → (∀ i, Frec (a i)) → (∀ i, Frec (c i)) →
    media m a c (real x.r) (real x.s) (real x.t) ≤ media (real x.m) (real x.a) (real x.c) (real x.r) (real x.s) (real x.t) + e) ∧
  (∀ r s t, (∀ i, Frec (r i)) → (∀ i, Frec (s i)) → (∀ i, Frec (t i)) →
    media (real x.m) (real x.a) (real x.c) (real x.r) (real x.s) (real x.t) - e ≤ media (real x.m) (real x.a) (real x.c) r s t)

/-- La comprobación en números enteros: margen de `e` centésimas de tanto. -/
def pasa (e : ℤ) : Prop :=
  100 * (1000 * 1000 * x.topeMano) ≤ 100 * x.valor + e * (1000 * 1000 * 1000 * 1000 * todas) ∧
  100 * x.valor ≤ 100 * (1000 * x.topeRival) + e * (1000 * 1000 * 1000 * 1000 * todas)

instance (e : ℤ) : Decidable (x.pasa e) := inferInstanceAs (Decidable (_ ∧ _))

/-- **Si pasa la comprobación, es un equilibrio con ese margen**: ninguno de los dos gana más de `e` centésimas de tanto cambiando de estrategia. -/
theorem es_equilibrio (e : ℤ) (h : x.pasa e) : x.Equilibrio (e / 100) := by
  have ht : (0 : ℝ) < todas := by norm_num [todas]
  obtain ⟨h1, h2⟩ := h
  have h1' : 100 * (1000 * 1000 * (x.topeMano : ℝ)) ≤ 100 * x.valor + e * (1000 * 1000 * 1000 * 1000 * todas) := by exact_mod_cast h1
  have h2' : 100 * (x.valor : ℝ) ≤ 100 * (1000 * x.topeRival) + e * (1000 * 1000 * 1000 * 1000 * todas) := by exact_mod_cast h2
  constructor
  · intro m a c hm ha hc
    refine (x.mano_no_pasa m a c hm ha hc).trans ?_
    rw [valor_eq, div_add_div _ _ (by positivity) (by norm_num), div_le_div_iff₀ (by positivity) (by positivity)]
    nlinarith [mul_le_mul_of_nonneg_left h1' (by positivity : (0 : ℝ) ≤ 1000 ^ 2 * todas)]
  · intro r s t hr hs ht'
    refine le_trans ?_ (x.rival_no_baja r s t hr hs ht')
    rw [valor_eq, div_sub_div _ _ (by positivity) (by norm_num), div_le_div_iff₀ (by positivity) (by positivity)]
    nlinarith [mul_le_mul_of_nonneg_left h2' (by positivity : (0 : ℝ) ≤ 1000 ^ 3 * todas)]

end Solucion

/-- Resuelto sin costumbre, apurando. -/
def fino : Solucion where
  m := [[277, 723],
    [0, 1000],
    [17, 983],
    [185, 815],
    [903, 97],
    [950, 50],
    [937, 63],
    [134, 866]]
  a := [[0, 0, 1000],
    [0, 1000, 0],
    [0, 913, 87],
    [166, 808, 26],
    [399, 550, 51],
    [373, 522, 105],
    [339, 479, 182],
    [490, 7, 503]]
  c := [[0, 1000],
    [528, 472],
    [47, 953],
    [940, 60],
    [913, 87],
    [992, 8],
    [1000, 0],
    [1000, 0]]
  r := [[406, 594],
    [359, 641],
    [780, 220],
    [930, 70],
    [971, 29],
    [977, 23],
    [898, 102],
    [562, 438]]
  s := [[129, 871],
    [904, 96],
    [859, 141],
    [807, 193],
    [1000, 0],
    [1000, 0],
    [1000, 0],
    [1000, 0]]
  t := [[0, 1000, 0],
    [0, 1000, 0],
    [0, 1000, 0],
    [175, 825, 0],
    [408, 592, 0],
    [482, 518, 0],
    [742, 258, 0],
    [1000, 0, 0]]

/-- Resuelto con la costumbre de la mesa, como en la web. -/
def mesa : Solucion where
  m := [[352, 648],
    [728, 272],
    [902, 98],
    [921, 79],
    [923, 77],
    [878, 122],
    [752, 248],
    [531, 469]]
  a := [[0, 34, 966],
    [36, 887, 77],
    [99, 754, 147],
    [263, 624, 113],
    [486, 430, 84],
    [726, 222, 52],
    [914, 62, 24],
    [987, 3, 10]]
  c := [[0, 1000],
    [714, 286],
    [998, 2],
    [1000, 0],
    [1000, 0],
    [1000, 0],
    [1000, 0],
    [1000, 0]]
  r := [[421, 579],
    [863, 137],
    [938, 62],
    [957, 43],
    [952, 48],
    [907, 93],
    [732, 268],
    [584, 416]]
  s := [[384, 616],
    [996, 4],
    [1000, 0],
    [1000, 0],
    [1000, 0],
    [1000, 0],
    [1000, 0],
    [1000, 0]]
  t := [[0, 1000, 0],
    [77, 923, 0],
    [157, 843, 0],
    [397, 603, 0],
    [676, 324, 0],
    [898, 102, 0],
    [992, 8, 0],
    [1000, 0, 0]]

set_option maxRecDepth 100000 in
/-- Sin costumbre ninguna, el programa se queda a menos de 2 centésimas de tanto del equilibrio exacto. -/
theorem fino_pasa : fino.pasa 2 := by decide +kernel

set_option maxRecDepth 100000 in
/-- Con la costumbre de la mesa, a menos de 29 centésimas: lo que cuesta parecerse a una partida de verdad. -/
theorem mesa_pasa : mesa.pasa 29 := by decide +kernel

theorem fino_equilibrio : fino.Equilibrio (2 / 100) := by
  have h := fino.es_equilibrio 2 fino_pasa
  rwa [Int.cast_ofNat] at h
theorem mesa_equilibrio : mesa.Equilibrio (29 / 100) := by
  have h := mesa.es_equilibrio 29 mesa_pasa
  rwa [Int.cast_ofNat] at h

end Mus.Juego

#print axioms Mus.Juego.reparto_bien
#print axioms Mus.Juego.fino_equilibrio
#print axioms Mus.Juego.mesa_equilibrio
