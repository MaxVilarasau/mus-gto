# Mus GTO

El equilibrio de Nash aplicado al mus, a 40 tantos y con 8 reyes. Un proyecto de Max Vilarasau Serra.

**Web:** https://maxvilarasau.github.io/mus-gto/

## Qué hay aquí

- `index.html`: qué es el proyecto y por qué en el mus no existe un GTO puro.
- `recursos.html`, `reglas.html`, `gto.html`: las reglas de La Federación de Mus (reglamento, versión 7) y la teoría, con los rangos de las 330 manos, qué cartas guardar y cuánto envidar en cada lance.
- `jugar.html`: el entrenador. Enseña una situación (sitio, tanteo, lo que han dicho los demás, los mus que van y las cartas) y pide una sola decisión: mus, corto o cuánto se envida, con qué cartas quedarse o qué contestar en un lance. La nota cuenta los cuatro lances.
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

Un equilibrio que parte de la costumbre de la mesa. Cada jugador empieza haciendo lo habitual (cuándo se corta, qué se tira, con qué se envida) y se aparta según lo que gana: cada opción pesa `costumbre × exp(valor / λ)`, con λ de 0,4 tantos en los envites, 1 al cortar y 0,18 al descartar. La costumbre es un supuesto, y está entera en `solver/nucleo.hpp` y `solver/descartes.hpp`.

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
./main ../raw rejilla      # unas dos horas; se puede parar, reanudar y lanzar varias veces a la vez
./main ../raw repasa       # una hora más: los tanteos en los que puede haber órdagos, decidiendo con la media de las vueltas
./main ../raw primera      # la primera mano de la partida
python3 empaquetar.py ../raw ../assets/datos
```

Si se para a medias, hay que borrar antes de seguir los ficheros `.mio` de la carpeta y, en el repaso, el `.repasado` del tanteo que se quedó a medias. `W0.txt` es una primera estimación de lo que vale cada tanteo.

Otros programas de la carpeta:

- `comprueba.cpp`: compara las tablas publicadas con manos nuevas.
- `mazo.cpp`: lo que vale cada descarte según las cartas que quedan, jugado con cartas de verdad.
- `ases.cpp`: la pregunta de los ases, lance a lance.
- `cert.cpp`: la solución que comprueba Lean.
- `fuerza.cpp`: `assets/datos/fuerza.bin`.
- `compila.sh`: genera `mus.wasm` con Zig (`pip install ziglang`).

## Créditos

La baraja es la que B. P. Grimaud imprimió en París hacia 1860 (dominio público), digitalizada a partir de los escaneos de la Biblioteca Nacional de Francia. Fuente: [gallica.bnf.fr / BnF](https://gallica.bnf.fr/ark:/12148/btv1b10513825g). La BnF permite el uso no comercial citando la fuente; para uno comercial pide una licencia. Tipografía: Ibarra Real Nova, con licencia SIL Open Font (ver `assets/fuentes`).

Proyecto independiente, sin relación con La Federación de Mus.
