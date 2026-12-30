import Mathlib

/-!
# Por qué dos parejas perfectas casi nunca se dan mus

`Ω` son los repartos posibles y `p ω` lo probable que es cada uno. `g ω` es lo que gana la pareja
mano si hay mus en vez de cortar; lo que gana una pareja lo pierde la otra.
Un jugador de la pareja mano ve `iA ω` y da mus con probabilidad `a`; uno de la otra ve `iB ω` y lo da
con probabilidad `b`. `r ω` es la probabilidad de que los otros dos también lo den.
-/

open Finset

namespace Mus

variable {Ω I J : Type*} [Fintype Ω] [Fintype I] [Fintype J] [DecidableEq I] [DecidableEq J]

/-- Repartos en los que hay mus, sumados según lo que ve un jugador. -/
theorem suma_por_lo_que_ve (i : Ω → I) (a : I → ℝ) (f : Ω → ℝ) :
    ∑ ω, a (i ω) * f ω = ∑ x, a x * ∑ ω with i ω = x, f ω := by
  classical
  rw [← Finset.sum_fiberwise (s := (Finset.univ : Finset Ω)) (g := i) (f := fun ω => a (i ω) * f ω)]
  refine Finset.sum_congr rfl fun x _ => ?_
  rw [Finset.mul_sum]
  refine Finset.sum_congr rfl fun ω hω => ?_
  rw [(Finset.mem_filter.mp hω).2]

/-- **No hay mus entre perfectos.** Si cada uno da mus solo cuando, sabiendo lo que ve y que los demás
lo dan, espera ganar al menos `c > 0`, la probabilidad de que haya mus es cero. -/
theorem no_hay_mus (p g r : Ω → ℝ) (iA : Ω → I) (iB : Ω → J) (a : I → ℝ) (b : J → ℝ) (c : ℝ)
    (hc : 0 < c) (hp : ∀ ω, 0 ≤ p ω) (hr : ∀ ω, 0 ≤ r ω) (ha : ∀ i, 0 ≤ a i) (hb : ∀ j, 0 ≤ b j)
    (hA : ∀ i, 0 < a i → c * ∑ ω with iA ω = i, p ω * r ω * b (iB ω) ≤
      ∑ ω with iA ω = i, p ω * r ω * b (iB ω) * g ω)
    (hB : ∀ j, 0 < b j → c * ∑ ω with iB ω = j, p ω * r ω * a (iA ω) ≤
      ∑ ω with iB ω = j, p ω * r ω * a (iA ω) * (-g ω)) :
    ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) = 0 := by
  classical
  have h1 : c * ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) ≤ ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) * g ω := by
    have e1 : ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) = ∑ ω, a (iA ω) * (p ω * r ω * b (iB ω)) :=
      Finset.sum_congr rfl fun ω _ => by ring
    have e2 : ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) * g ω = ∑ ω, a (iA ω) * (p ω * r ω * b (iB ω) * g ω) :=
      Finset.sum_congr rfl fun ω _ => by ring
    rw [e1, e2, suma_por_lo_que_ve iA a fun ω => p ω * r ω * b (iB ω),
      suma_por_lo_que_ve iA a fun ω => p ω * r ω * b (iB ω) * g ω, Finset.mul_sum]
    refine Finset.sum_le_sum fun i _ => ?_
    rcases (ha i).lt_or_eq with h | h
    · calc c * (a i * ∑ ω with iA ω = i, p ω * r ω * b (iB ω))
          = a i * (c * ∑ ω with iA ω = i, p ω * r ω * b (iB ω)) := by ring
        _ ≤ _ := mul_le_mul_of_nonneg_left (hA i h) (ha i)
    · rw [← h]; simp
  have h2 : c * ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) ≤ -∑ ω, p ω * r ω * a (iA ω) * b (iB ω) * g ω := by
    have e1 : ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) = ∑ ω, b (iB ω) * (p ω * r ω * a (iA ω)) :=
      Finset.sum_congr rfl fun ω _ => by ring
    have e2 : -∑ ω, p ω * r ω * a (iA ω) * b (iB ω) * g ω = ∑ ω, b (iB ω) * (p ω * r ω * a (iA ω) * (-g ω)) := by
      rw [← Finset.sum_neg_distrib]; exact Finset.sum_congr rfl fun ω _ => by ring
    rw [e1, e2, suma_por_lo_que_ve iB b fun ω => p ω * r ω * a (iA ω),
      suma_por_lo_que_ve iB b fun ω => p ω * r ω * a (iA ω) * (-g ω), Finset.mul_sum]
    refine Finset.sum_le_sum fun j _ => ?_
    rcases (hb j).lt_or_eq with h | h
    · calc c * (b j * ∑ ω with iB ω = j, p ω * r ω * a (iA ω))
          = b j * (c * ∑ ω with iB ω = j, p ω * r ω * a (iA ω)) := by ring
        _ ≤ _ := mul_le_mul_of_nonneg_left (hB j h) (hb j)
    · rw [← h]; simp
  have h0 : 0 ≤ ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) :=
    Finset.sum_nonneg fun ω _ => mul_nonneg (mul_nonneg (mul_nonneg (hp ω) (hr ω)) (ha _)) (hb _)
  nlinarith

/-- **Con motivo, sí.** Si se da mus siempre que no se pierdan más de `k` (o sea, si solo se corta
cuando cortar gana más de `k`), el mus vuelve y a ninguna pareja le cuesta más de `k` por cada mus. -/
theorem mus_con_motivo (p g r : Ω → ℝ) (iA : Ω → I) (iB : Ω → J) (a : I → ℝ) (b : J → ℝ) (k : ℝ)
    (ha : ∀ i, 0 ≤ a i) (hb : ∀ j, 0 ≤ b j)
    (hA : ∀ i, 0 < a i → -k * ∑ ω with iA ω = i, p ω * r ω * b (iB ω) ≤
      ∑ ω with iA ω = i, p ω * r ω * b (iB ω) * g ω)
    (hB : ∀ j, 0 < b j → -k * ∑ ω with iB ω = j, p ω * r ω * a (iA ω) ≤
      ∑ ω with iB ω = j, p ω * r ω * a (iA ω) * (-g ω)) :
    |∑ ω, p ω * r ω * a (iA ω) * b (iB ω) * g ω| ≤ k * ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) := by
  classical
  have h1 : -k * ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) ≤ ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) * g ω := by
    have e1 : ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) = ∑ ω, a (iA ω) * (p ω * r ω * b (iB ω)) :=
      Finset.sum_congr rfl fun ω _ => by ring
    have e2 : ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) * g ω = ∑ ω, a (iA ω) * (p ω * r ω * b (iB ω) * g ω) :=
      Finset.sum_congr rfl fun ω _ => by ring
    rw [e1, e2, suma_por_lo_que_ve iA a fun ω => p ω * r ω * b (iB ω),
      suma_por_lo_que_ve iA a fun ω => p ω * r ω * b (iB ω) * g ω, Finset.mul_sum]
    refine Finset.sum_le_sum fun i _ => ?_
    rcases (ha i).lt_or_eq with h | h
    · calc -k * (a i * ∑ ω with iA ω = i, p ω * r ω * b (iB ω))
          = a i * (-k * ∑ ω with iA ω = i, p ω * r ω * b (iB ω)) := by ring
        _ ≤ _ := mul_le_mul_of_nonneg_left (hA i h) (ha i)
    · rw [← h]; simp
  have h2 : -k * ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) ≤ -∑ ω, p ω * r ω * a (iA ω) * b (iB ω) * g ω := by
    have e1 : ∑ ω, p ω * r ω * a (iA ω) * b (iB ω) = ∑ ω, b (iB ω) * (p ω * r ω * a (iA ω)) :=
      Finset.sum_congr rfl fun ω _ => by ring
    have e2 : -∑ ω, p ω * r ω * a (iA ω) * b (iB ω) * g ω = ∑ ω, b (iB ω) * (p ω * r ω * a (iA ω) * (-g ω)) := by
      rw [← Finset.sum_neg_distrib]; exact Finset.sum_congr rfl fun ω _ => by ring
    rw [e1, e2, suma_por_lo_que_ve iB b fun ω => p ω * r ω * a (iA ω),
      suma_por_lo_que_ve iB b fun ω => p ω * r ω * a (iA ω) * (-g ω), Finset.mul_sum]
    refine Finset.sum_le_sum fun j _ => ?_
    rcases (hb j).lt_or_eq with h | h
    · calc -k * (b j * ∑ ω with iB ω = j, p ω * r ω * a (iA ω))
          = b j * (-k * ∑ ω with iB ω = j, p ω * r ω * a (iA ω)) := by ring
        _ ≤ _ := mul_le_mul_of_nonneg_left (hB j h) (hb j)
    · rw [← h]; simp
  rw [abs_le]; constructor <;> linarith

end Mus

#print axioms Mus.no_hay_mus
#print axioms Mus.mus_con_motivo
