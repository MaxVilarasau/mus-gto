# Mus GTO

El equilibrio de Nash aplicado al mus, a 40 tantos y con 8 reyes. Un proyecto de Max Vilarasau Serra.

**Web:** https://maxvilarasau.github.io/mus-gto/

## Qué hay aquí

- `index.html`: qué es el proyecto y por qué en el mus no existe un GTO puro.
- `recursos.html`, `reglas.html`, `gto.html`: las reglas de La Federación de Mus (reglamento, versión 7) y la teoría, con los rangos de las 330 manos, qué cartas guardar y cuánto envidar en cada lance.
- `jugar.html`: el entrenador. Enseña una situación (sitio, tanteo, lo que han dicho los demás, los mus que van y las cartas) y pide una sola decisión: mus, corto o cuánto se envida, con qué cartas quedarse o qué contestar en un lance. Quien da mus elige también el descarte, y se puntúan las dos cosas. Cortar o dar mus se puntúa por las veces que se hace; lo demás, por los tantos que se pierden de media.
- `naipes.html`: la baraja de 1860, carta a carta, cómo se ha digitalizado y cómo sale de ella el aspecto de la web.
- `frases.html`: las frases célebres del mus y lo que quieren decir.
- `mas.html`: aviso, preguntas, contacto y créditos.
- `assets/`: estilos, la baraja (`naipes/`, `naipes.js`), tablas del modelo (`datos/`), el motor que las lee (`motor.js`) y el que resuelve los envites en directo (`obrero.js` y `mus.wasm`).
- `solver/`: el programa en C++ que calcula las tablas. El mismo código, compilado, es `mus.wasm`.
- `lean/`: las demostraciones, comprobadas con Lean. Tienen su propio [léeme](lean/README.md).

Es una web estática, sin dependencias ni compilación. Para verla en local:

```
python3 -m http.server
```

## El modelo, en corto

Un equilibrio que parte de la costumbre de la mesa. Cada jugador empieza haciendo lo habitual (cuándo se corta, qué se tira, con qué se envida) y se aparta según lo que gana: cada opción pesa `costumbre × exp(valor / λ)`, con λ de 0,4 tantos en los envites, 1 al cortar (y al menos un 1 % de probabilidad de ganar el juego, porque con el marcador ya decidido un tanto no vale nada) y 0,3 al descartar.

De costumbre se corta con treinta y una, con duples, con medias y con juego y pares, que son el 27 % de las manos. Si los cuatro hicieran justo eso habría mus de primeras el 28 % de las veces, como en las [partidas de Ludoteka](https://www.ludoteka.com/juegos/poker-texas-holdem/mus-8-reyes/estadisticas) a 8 reyes por parejas. Para dar mus con una de esas manos (el mus negro) la ventaja cuenta la mitad y, si a los otros les faltan más de cinco tantos, como mucho un tanto. Con las dos parejas a cinco tantos o menos del final, la costumbre pasa a mirar lo que vale la mano en ese tanteo (`costumbre`, en `modelo.hpp`). El descarte también está ajustado a Ludoteka (`descartes.hpp`); en los envites no hay datos públicos y es un supuesto (`nucleo.hpp`).

Para repartir y para los empates, los sitios van en orden: mano, segundo, tercero y postre. Al hablar se va por parejas: mano, tercero, segundo y postre (`ORDEN`, en `nucleo.hpp`).

- Los lances se resuelven con CFR sobre las 330 manos a la vez, sin muestreo (`nucleo.hpp`, `mesa.hpp`).
- El corte y el descarte, según los mus que van y las cartas que quedan en el mazo, con lo que cada uno deduce de los demás (`modelo.hpp`, `descartes.hpp`). Son siete estados: las primeras cartas; tras un mus, con muchas, normales o pocas cartas; tras dos, con pocas o casi ninguna, y con lo tirado vuelto a barajar.
- Qué hay en el mazo en cada estado se cuenta repartiendo cartas de verdad (`cuentaMazo`).
- Los números se ajustan jugando manos con cartas de verdad (`simula.hpp`, `corrige.hpp`).
- Se resuelven 100 tanteos, de 39 a 39 hacia atrás, y el resto se interpola (`main.cpp`).

Los límites están contados en la página de GTO.

## Rehacer los cálculos

```
cd solver
g++ -O3 -march=native -ffast-math -std=c++20 main.cpp -o main
mkdir -p ../raw && cp W0.txt ../raw/
./main ../raw todo         # unas tres horas en un núcleo; se puede parar, reanudar y lanzar varias veces a la vez
./main ../raw primera      # la primera mano de la partida
python3 empaquetar.py ../raw ../assets/datos
```

Si se para a medias, hay que borrar antes de seguir los ficheros `.mio` de la carpeta. `W0.txt` es una primera estimación de lo que vale cada tanteo.

Otros programas de la carpeta:

- `comprueba.cpp`: compara las tablas publicadas con manos nuevas.
- `contrasta.cpp`: cuenta en el modelo lo mismo que publica Ludoteka, para ponerlo al lado.
- `robusto.cpp`: mira cuánto cambia lo que se corta en otras siete mesas, en las que se envida y se quiere de otra manera.
- `mazo.cpp`: lo que vale cada descarte según las cartas que quedan, jugado con cartas de verdad.
- `ases.cpp`: la pregunta de los ases, lance a lance.
- `cert.cpp`: la solución que comprueba Lean.
- `compila.sh`: genera `mus.wasm` con Zig (`pip install ziglang`).

## Créditos

La baraja es la que B. P. Grimaud imprimió en París hacia 1860 (dominio público), digitalizada a partir de los escaneos de la Biblioteca Nacional de Francia. Fuente: [gallica.bnf.fr / BnF](https://gallica.bnf.fr/ark:/12148/btv1b10513825g). La BnF permite el uso no comercial citando la fuente; para uno comercial pide una licencia. Tipografía: Ibarra Real Nova, con licencia SIL Open Font (ver `assets/fuentes`).

Proyecto independiente, sin relación con La Federación de Mus.
