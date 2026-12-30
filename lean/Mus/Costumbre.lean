import Mathlib

/-!
# Cuánto se pierde por seguir la costumbre

En cada decisión, el modelo parte de lo que se suele hacer en la mesa (`t x`, la costumbre) y se aparta
de ahí según lo que valga cada opción (`v x`): `s x = t x · exp (v x / l) / Z`.
`l` son los tantos que hace falta ganar para salirse de la costumbre.
-/

open Finset Real

namespace Mus

variable {A : Type*} [Fintype A]

/-- Lo que suma todo, para repartir. -/
noncomputable def total (t v : A → ℝ) (l : ℝ) : ℝ := ∑ x, t x * exp (v x / l)

/-- Con qué frecuencia se hace cada cosa. -/
noncomputable def juega (t v : A → ℝ) (l : ℝ) (x : A) : ℝ := t x * exp (v x / l) / total t v l

theorem total_pos [Nonempty A] (t v : A → ℝ) (l : ℝ) (ht : ∀ x, 0 < t x) : 0 < total t v l :=
  Finset.sum_pos (fun x _ => mul_pos (ht x) (exp_pos _)) Finset.univ_nonempty

theorem juega_pos [Nonempty A] (t v : A → ℝ) (l : ℝ) (ht : ∀ x, 0 < t x) (x : A) : 0 < juega t v l x :=
  div_pos (mul_pos (ht x) (exp_pos _)) (total_pos t v l ht)

theorem juega_suma [Nonempty A] (t v : A → ℝ) (l : ℝ) (ht : ∀ x, 0 < t x) : ∑ x, juega t v l x = 1 := by
  unfold juega; rw [← Finset.sum_div]; exact div_self (total_pos t v l ht).ne'

/-- **Pierde poco.** Frente a la mejor opción `x`, quien juega así deja de ganar como mucho
`l · log (1 / t x)` tantos: muy poco si la opción es corriente y algo más si casi nadie la hace. -/
theorem pierde_poco [Nonempty A] (t v : A → ℝ) (l : ℝ) (hl : 0 < l) (ht : ∀ x, 0 < t x)
    (h1 : ∑ x, t x = 1) (x : A) :
    v x - ∑ y, juega t v l y * v y ≤ l * log (1 / t x) := by
  have hZ := total_pos t v l ht
  have hs := juega_suma t v l ht
  -- cada valor, a partir de la frecuencia
  have hv : ∀ y, v y = l * (log (juega t v l y / t y) + log (total t v l)) := by
    intro y
    have : juega t v l y / t y = exp (v y / l) / total t v l := by
      unfold juega; field_simp [(ht y).ne']
    rw [this, log_div (exp_pos _).ne' hZ.ne', log_exp]; field_simp; ring
  -- desigualdad de Gibbs
  have gibbs : 0 ≤ ∑ y, juega t v l y * log (juega t v l y / t y) := by
    have : ∀ y, juega t v l y - t y ≤ juega t v l y * log (juega t v l y / t y) := by
      intro y
      have hj := juega_pos t v l ht y
      have := log_le_sub_one_of_pos (div_pos (ht y) hj)
      have e : log (juega t v l y / t y) = -log (t y / juega t v l y) := by rw [← log_inv, inv_div]
      rw [e]
      have : juega t v l y * log (t y / juega t v l y) ≤ juega t v l y * (t y / juega t v l y - 1) :=
        mul_le_mul_of_nonneg_left this hj.le
      have e2 : juega t v l y * (t y / juega t v l y - 1) = t y - juega t v l y := by field_simp
      linarith
    calc (0 : ℝ) = ∑ y, (juega t v l y - t y) := by rw [Finset.sum_sub_distrib, hs, h1]; ring
      _ ≤ _ := Finset.sum_le_sum fun y _ => this y
  have media : l * log (total t v l) ≤ ∑ y, juega t v l y * v y := by
    have : ∑ y, juega t v l y * v y = l * ∑ y, juega t v l y * log (juega t v l y / t y) + l * log (total t v l) := by
      calc ∑ y, juega t v l y * v y
          = ∑ y, (l * (juega t v l y * log (juega t v l y / t y)) + juega t v l y * (l * log (total t v l))) :=
            Finset.sum_congr rfl fun y _ => by conv_lhs => rw [hv y]
                                               ring
        _ = _ := by rw [Finset.sum_add_distrib, ← Finset.mul_sum, ← Finset.sum_mul, hs, one_mul]
    rw [this]; nlinarith
  have uno : t x * exp (v x / l) ≤ total t v l :=
    Finset.single_le_sum (f := fun y => t y * exp (v y / l)) (fun y _ => (mul_pos (ht y) (exp_pos _)).le) (Finset.mem_univ x)
  have lg : log (t x) + v x / l ≤ log (total t v l) := by
    have := log_le_log (mul_pos (ht x) (exp_pos _)) uno
    rwa [log_mul (ht x).ne' (exp_pos _).ne', log_exp] at this
  have : l * log (t x) + v x ≤ l * log (total t v l) := by
    have := mul_le_mul_of_nonneg_left lg hl.le
    have e : l * (log (t x) + v x / l) = l * log (t x) + v x := by field_simp
    linarith
  rw [one_div, log_inv]; linarith

/-- Una mano vista por un jugador, con la estrategia de los demás fija: lo que pasa sin él y lo que decide él. -/
inductive Mano
  | fin (v : ℝ)
  | pasa (n : ℕ) (p : Fin n → ℝ) (m : Fin n → Mano)
  | decide (n : ℕ) (s : Fin (n + 1) → ℝ) (m : Fin (n + 1) → Mano)

namespace Mano

/-- Lo que saca siguiendo su estrategia `s`. -/
noncomputable def vale : Mano → ℝ
  | fin v => v
  | pasa _ p m => ∑ i, p i * (m i).vale
  | decide _ s m => ∑ i, s i * (m i).vale

/-- Lo más que podría sacar. -/
noncomputable def tope : Mano → ℝ
  | fin v => v
  | pasa _ p m => ∑ i, p i * (m i).tope
  | decide _ _ m => Finset.univ.sup' Finset.univ_nonempty fun i => (m i).tope

/-- Decisiones que toma, como mucho, en una mano. -/
def decisiones : Mano → ℕ
  | fin _ => 0
  | pasa _ _ m => Finset.univ.sup fun i => (m i).decisiones
  | decide _ _ m => 1 + Finset.univ.sup fun i => (m i).decisiones

/-- En ninguna decisión suelta se deja de ganar más de `e`, y lo que pasa sin él son probabilidades. -/
def cumple (e : ℝ) : Mano → Prop
  | fin _ => True
  | pasa _ p m => (∀ i, 0 ≤ p i) ∧ ∑ i, p i = 1 ∧ ∀ i, (m i).cumple e
  | decide _ s m => (∀ i, (m i).vale ≤ ∑ j, s j * (m j).vale + e) ∧ ∀ i, (m i).cumple e

/-- **Los fallos solo se suman.** Si en cada decisión se deja de ganar `e` como mucho, cambiando de estrategia
de arriba abajo no se gana más de `e` por decisión. Con esto, el modelo es un equilibrio de Nash salvo ese margen. -/
theorem no_gana_mas (e : ℝ) (he : 0 ≤ e) : ∀ m : Mano, m.cumple e → m.tope ≤ m.vale + e * m.decisiones
  | fin v, _ => by simp [tope, vale, decisiones]
  | pasa n p m, h => by
      obtain ⟨h0, h1, h2⟩ := h
      simp only [tope, vale, decisiones]
      have : ∀ i, p i * (m i).tope ≤ p i * (m i).vale + p i * (e * ((Finset.univ.sup fun i => (m i).decisiones : ℕ) : ℝ)) := by
        intro i
        have hi := no_gana_mas e he (m i) (h2 i)
        have hd : ((m i).decisiones : ℝ) ≤ ((Finset.univ.sup fun i => (m i).decisiones : ℕ) : ℝ) :=
          Nat.cast_le.mpr (Finset.le_sup (f := fun i => (m i).decisiones) (Finset.mem_univ i))
        have : (m i).tope ≤ (m i).vale + e * ((Finset.univ.sup fun i => (m i).decisiones : ℕ) : ℝ) :=
          hi.trans (by nlinarith)
        nlinarith [mul_le_mul_of_nonneg_left this (h0 i)]
      calc ∑ i, p i * (m i).tope ≤ ∑ i, (p i * (m i).vale + p i * (e * _)) := Finset.sum_le_sum fun i _ => this i
        _ = _ := by rw [Finset.sum_add_distrib, ← Finset.sum_mul, h1, one_mul]
  | decide n s m, h => by
      obtain ⟨h1, h2⟩ := h
      simp only [tope, vale, decisiones]
      refine Finset.sup'_le _ _ fun i _ => ?_
      have hi := no_gana_mas e he (m i) (h2 i)
      have hd : ((m i).decisiones : ℝ) ≤ ((Finset.univ.sup fun i => (m i).decisiones : ℕ) : ℝ) :=
        Nat.cast_le.mpr (Finset.le_sup (f := fun i => (m i).decisiones) (Finset.mem_univ i))
      have := h1 i
      push_cast
      nlinarith

end Mano
end Mus

#print axioms Mus.pierde_poco
#print axioms Mus.Mano.no_gana_mas
