import Mathlib

/-!
# El precio de un envite

Los tantos se cuentan a favor de quien contesta. Si no quiere, paga `k` (1, o lo que ya estaba en juego)
y el rival se apunta además `b`, lo que valen sus pares o su juego (0 en grande y chica).
Si quiere `n`, gana `n + a` con probabilidad `p` y pierde `n + b` el resto de las veces.
-/

namespace Mus

/-- Lo que saca quien quiere un envite de `n`. -/
def quiero (p n a b : ℝ) : ℝ := p * (n + a) - (1 - p) * (n + b)

/-- Lo que saca quien no lo quiere. -/
def noQuiero (k b : ℝ) : ℝ := -(k + b)

/-- **Cuándo querer.** Vale para cualquier cantidad: basta ganar `(n - k) / (2 n + a + b)` de las veces. -/
theorem cuando_querer (p n k a b : ℝ) (hn : 0 < n) (ha : 0 ≤ a) (hb : 0 ≤ b) :
    noQuiero k b ≤ quiero p n a b ↔ (n - k) / (2 * n + a + b) ≤ p := by
  have h : 0 < 2 * n + a + b := by linarith
  unfold noQuiero quiero
  rw [div_le_iff₀ h]
  constructor <;> intro h' <;> nlinarith

/-- Para querer nunca hace falta ganar la mitad de las veces. -/
theorem menos_de_la_mitad (n k a b : ℝ) (hn : 0 < n) (hk : 0 < k) (ha : 0 ≤ a) (hb : 0 ≤ b) :
    (n - k) / (2 * n + a + b) < 1 / 2 := by
  rw [div_lt_div_iff₀ (by linarith) (by norm_num)]; linarith

/-- A la grande: 1 de cada 4 para un envite de 2; 2 de cada 5 para uno de 5; 45 de cada 100 para uno de 10. -/
theorem precios_a_la_grande :
    ((2 : ℚ) - 1) / (2 * 2) = 1 / 4 ∧ ((5 : ℚ) - 1) / (2 * 5) = 2 / 5 ∧ ((10 : ℚ) - 1) / (2 * 10) = 9 / 20 := by
  norm_num

/-- Lo que saca quien envida `n` a la grande cuando el rival quiere con frecuencia `d`, llevando la mejor mano. -/
def conLaMejor (n d : ℝ) : ℝ := d * n + (1 - d) * 1

/-- Lo mismo con la peor: un farol. -/
def deFarol (n d : ℝ) : ℝ := d * (-n) + (1 - d) * 1

/-- **Cuántos faroles.** Si `(n - 1) / (2 n)` de los envites son faroles, al rival le da igual querer que no. -/
theorem faroles (n : ℝ) (hn : 0 < n) :
    quiero ((n - 1) / (2 * n)) n 0 0 = noQuiero 1 0 := by
  unfold quiero noQuiero; field_simp; ring

/-- **Cuánto hay que querer.** Si se quiere `2 / (n + 1)` de las veces, un farol no gana nada frente a pasar y perder el tanto. -/
theorem defensa (n : ℝ) (hn : 0 < n) : deFarol n (2 / (n + 1)) = -1 := by
  have : n + 1 ≠ 0 := by linarith
  unfold deFarol; field_simp; ring

/-- Lo que se saca con la mejor mano contra quien se defiende así: `(3 n - 1) / (n + 1)`. -/
theorem lo_que_saca_la_mejor (n : ℝ) (hn : 0 < n) : conLaMejor n (2 / (n + 1)) = (3 * n - 1) / (n + 1) := by
  have : n + 1 ≠ 0 := by linarith
  unfold conLaMejor; field_simp; ring

/-- **Con la mejor mano, cuanto más, mejor**: lo que se saca crece con el envite, pero nunca llega a 3 tantos. -/
theorem cuanto_mas_mejor (m n : ℝ) (hm : 0 < m) (hmn : m < n) :
    (3 * m - 1) / (m + 1) < (3 * n - 1) / (n + 1) ∧ (3 * n - 1) / (n + 1) < 3 := by
  constructor
  · rw [div_lt_div_iff₀ (by linarith) (by linarith)]; nlinarith
  · rw [div_lt_iff₀ (by linarith)]; linarith

/-- Con una mano que gana seguro, un envite más grande solo compensa si no espanta demasiado: pasar de `m` a `n`
sale a cuenta justo cuando la frecuencia con que quieren no baja de `(m - 1) / (n - 1)` de lo que era. -/
theorem cuando_subir (m n d e : ℝ) (hn : 1 < n) (_hd : 0 ≤ d) :
    conLaMejor m d ≤ conLaMejor n e ↔ d * ((m - 1) / (n - 1)) ≤ e := by
  have h : 0 < n - 1 := by linarith
  unfold conLaMejor
  rw [mul_div_assoc', div_le_iff₀ h]
  constructor <;> intro h' <;> nlinarith

/-- **Cortar o dar mus, con prisa por los rivales.** Quien da mus con una mano ya hecha saca `x` si corta otro
(probabilidad `q`) y `y` si no corta nadie y tiene que tirarla; cortando saca `c`. El mus negro sale a cuenta
justo cuando `c ≤ q x + (1 - q) y`: hace falta que los rivales corten bastante y que pagarle a escondidas valga más. -/
theorem mus_negro (c x y q : ℝ) (hxy : y < x) :
    c ≤ q * x + (1 - q) * y ↔ (c - y) / (x - y) ≤ q := by
  have h : 0 < x - y := by linarith
  rw [div_le_iff₀ h]; constructor <;> intro h' <;> nlinarith

/-- Sin más valor por esconderse (`x ≤ c`) y perdiendo al tirarla (`y < c`), nunca compensa. -/
theorem mus_negro_no (c x y q : ℝ) (hx : x ≤ c) (hy : y < c) (hq0 : 0 ≤ q) (hq1 : q < 1) :
    q * x + (1 - q) * y < c := by nlinarith

end Mus

#print axioms Mus.cuando_querer
#print axioms Mus.menos_de_la_mitad
#print axioms Mus.faroles
#print axioms Mus.defensa
#print axioms Mus.lo_que_saca_la_mejor
#print axioms Mus.cuanto_mas_mejor
#print axioms Mus.cuando_subir
#print axioms Mus.mus_negro
#print axioms Mus.mus_negro_no
