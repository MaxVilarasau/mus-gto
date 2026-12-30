import Mathlib

/-!
# Las manos, contadas

Baraja de 40 naipes con ocho reyes y ocho ases. Una mano se describe por cuántas cartas lleva de cada valor:
as, cuatro, cinco, seis, siete, sota, caballo y rey. Las cuentas las hace el núcleo de Lean, sin programas de por medio.
-/

namespace Mus

/-- Naipes de cada valor: 8 ases, 4 de cada uno de los demás y 8 reyes. -/
def naipes : List ℕ := [8, 4, 4, 4, 4, 4, 4, 8]

/-- Lo que vale cada carta para el juego. -/
def puntos : List ℕ := [1, 4, 5, 6, 7, 10, 10, 10]

/-- Formas de repartir `n` cartas entre `k` valores. -/
def repartos : ℕ → ℕ → List (List ℕ)
  | 0, 0 => [[]]
  | 0, _ + 1 => []
  | k + 1, n => (List.range (n + 1)).flatMap fun c => (repartos k (n - c)).map fun r => c :: r

/-- Las manos de cuatro cartas. -/
def manos : List (List ℕ) := repartos 8 4

/-- De cuántas maneras sale una mano. -/
def formas (h : List ℕ) : ℕ := (List.zipWith Nat.choose naipes h).prod

/-- Suma de una mano para el juego. -/
def suma (h : List ℕ) : ℕ := (List.zipWith (· * ·) puntos h).sum

def parejas (h : List ℕ) : ℕ := h.countP (· == 2)
def esDuples (h : List ℕ) : Bool := parejas h == 2 || h.contains 4
def esMedias (h : List ℕ) : Bool := h.contains 3
def esPar (h : List ℕ) : Bool := parejas h == 1
def tieneJuego (h : List ℕ) : Bool := 31 ≤ suma h

/-- De cuántas maneras sale una mano que cumple `f`. -/
def cuantas (f : List ℕ → Bool) : ℕ := ((manos.filter f).map formas).sum

set_option maxRecDepth 100000 in
/-- Hay 330 manos distintas. -/
theorem manos_distintas : manos.length = 330 := by decide +kernel

set_option maxRecDepth 100000 in
/-- Y entre todas salen de 91 390 maneras, las mismas que hay de coger 4 cartas de 40. -/
theorem todas : cuantas (fun _ => true) = 91390 ∧ Nat.choose 40 4 = 91390 := by decide +kernel

set_option maxRecDepth 100000 in
/-- Un par sale de 43 776 maneras; medias, de 4 448; duples, de 3 486. -/
theorem pares_exactos : cuantas esPar = 43776 ∧ cuantas esMedias = 4448 ∧ cuantas esDuples = 3486 := by decide +kernel

set_option maxRecDepth 100000 in
/-- Hay juego en 24 444 maneras y 31 en 8 384. -/
theorem juego_exacto : cuantas tieneJuego = 24444 ∧ cuantas (fun h => suma h == 31) = 8384 := by decide +kernel

/-- **Con dos ases no hay juego**, salgan las que salgan: cuatro cartas con dos ases suman 22 como mucho. -/
theorem dos_ases_sin_juego (a c4 c5 c6 c7 s c r : ℕ) (h : a + c4 + c5 + c6 + c7 + s + c + r = 4) (ha : 2 ≤ a) :
    a + 4 * c4 + 5 * c5 + 6 * c6 + 7 * c7 + 10 * s + 10 * c + 10 * r ≤ 22 := by omega

/-- Con un as solo se llega a la 31 si las otras tres son figuras; no hay otro juego con ases. -/
theorem un_as_solo_31 (c4 c5 c6 c7 f : ℕ) (h : c4 + c5 + c6 + c7 + f = 3)
    (hj : 31 ≤ 1 + 4 * c4 + 5 * c5 + 6 * c6 + 7 * c7 + 10 * f) :
    f = 3 ∧ 1 + 4 * c4 + 5 * c5 + 6 * c6 + 7 * c7 + 10 * f = 31 := by omega

/-- De mano, con caballo, siete y cuatro en la mano (21), cualquier figura da la 31: quedan 15 en 36 cartas, 5 de cada 12. -/
theorem a_la_31_con_21 : 10 + 7 + 4 + 10 = 31 ∧ (((8 + 4 + 3 : ℕ) : ℚ) / 36 = 5 / 12) := by
  refine ⟨by norm_num, by norm_num⟩

end Mus

#print axioms Mus.manos_distintas
#print axioms Mus.todas
#print axioms Mus.pares_exactos
#print axioms Mus.juego_exacto
#print axioms Mus.dos_ases_sin_juego
#print axioms Mus.un_as_solo_31
