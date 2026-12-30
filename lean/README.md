# Comprobaciones con Lean

[Lean](https://lean-lang.org) es un lenguaje para escribir demostraciones que comprueba el ordenador, paso a paso. Aquí están las que sostienen los números de la web. No queda ninguna por terminar (no hay ningún `sorry`) y solo usan los axiomas habituales: al final de cada fichero, `#print axioms` los enseña.

| Fichero | Qué demuestra |
| --- | --- |
| `Mus/SinMus.lean` | Entre jugadores perfectos no hay mus (`no_hay_mus`). Si solo se corta cuando se gana más de `k` tantos, el mus vuelve y a nadie le cuesta más de `k` (`mus_con_motivo`). |
| `Mus/Costumbre.lean` | Lo que se pierde, como mucho, por partir de la costumbre de la mesa (`pierde_poco`), y que esos fallos solo se suman a lo largo de la mano (`Mano.no_gana_mas`). |
| `Mus/Envite.lean` | Cuándo querer un envite de cualquier cantidad (`cuando_querer`), cuántos faroles y cuánta defensa pide cada tamaño, por qué con la mejor mano conviene envidar más, y cuándo compensa el mus negro. |
| `Mus/Cartas.lean` | Las 330 manos y sus 91 390 maneras de salir, cuántas llevan pares, medias, duples, juego y 31, y que con dos ases no hay juego. |
| `Mus/Juego.lean` | Una solución del programa de la web, comprobada con todas las cartas contadas: en el lance de juego entre la mano y un rival, nadie gana más de 2 centésimas de tanto cambiando de estrategia (29 con la costumbre de la mesa). |

Para comprobarlo todo, con [elan](https://github.com/leanprover/elan) instalado:

```
cd lean
lake exe cache get
lake build
```
