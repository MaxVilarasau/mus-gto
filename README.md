# Mus GTO

El equilibrio de Nash aplicado al mus, a 40 tantos y con 8 reyes. Un proyecto de Max Vilarasau Serra.

**Web:** https://maxvilarasau.github.io/mus-gto/

## Qué hay aquí

- `index.html`: qué es el proyecto y por qué en el mus no existe un GTO puro.
- `recursos.html`, `reglas.html`, `gto.html`: las reglas de La Federación de Mus (reglamento, versión 7) y la teoría, con los rangos de las 330 manos, qué cartas guardar y cuánto envidar en cada lance.
- `jugar.html`: el entrenador. Cuatro cartas, un sitio y un marcador; se juega la mano entera, con el envite que se quiera, y el modelo puntúa cada decisión.
- `mas.html`: aviso, preguntas, contacto y créditos.
- `assets/`: estilos, baraja en SVG (`naipes.js`), tablas del modelo (`datos/`), el motor que las lee (`motor.js`) y el que resuelve los envites en directo (`obrero.js` y `mus.wasm`).
- `solver/`: el programa en C++ que calcula las tablas. El mismo código, compilado, es `mus.wasm`.
- `lean/`: las demostraciones, comprobadas con Lean. Tienen su propio [léeme](lean/README.md).

Es una web estática, sin dependencias ni compilación. Para verla en local:

```
python3 -m http.server
```

## El modelo, en corto

Un equilibrio que parte de la costumbre de la mesa. Cada jugador empieza haciendo lo habitual (cuándo se corta, qué se tira, con qué se envida) y se aparta según lo que gana: cada opción pesa `costumbre × exp(valor / λ)`, con λ de 0,4 tantos en los envites, 1 al cortar y 0,18 al descartar. La costumbre es un supuesto, y está entera en `solver/nucleo.hpp` y `solver/descartes.hpp`.

- Los lances se resuelven con CFR sobre las 330 manos a la vez, sin muestreo (`nucleo.hpp`, `mesa.hpp`).
- El corte y el descarte, por rondas, con lo que cada uno deduce de los demás (`modelo.hpp`, `descartes.hpp`).
- Los números se ajustan jugando manos con cartas de verdad (`simula.hpp`, `corrige.hpp`).
- Se resuelven 100 marcadores, de 39 a 39 hacia atrás, y el resto se interpola (`main.cpp`).

Los límites están contados en la página de GTO.

## Rehacer los cálculos

```
cd solver
g++ -O3 -march=native -ffast-math -std=c++20 main.cpp -o main
mkdir -p ../raw && cp W0.txt ../raw/
./main ../raw rejilla      # unos 80 minutos; se puede parar, reanudar y lanzar varias veces a la vez
./main ../raw primera      # la primera mano de la partida
python3 empaquetar.py ../raw ../assets/datos
```

Si se para a medias, hay que borrar los ficheros `.mio` de la carpeta antes de seguir. `W0.txt` es una primera estimación de lo que vale cada marcador.

Otros programas de la carpeta:

- `comprueba.cpp`: compara las tablas publicadas con manos nuevas.
- `ases.cpp`: la pregunta de los ases, lance a lance.
- `cert.cpp`: la solución que comprueba Lean.
- `fuerza.cpp`: `assets/datos/fuerza.bin`.
- `compila.sh`: genera `mus.wasm` con Zig (`pip install ziglang`).

## Créditos

La baraja está redibujada a partir de los pliegos de Francisco de Cisneros (Sevilla y Toledo, siglos XVI y XVII, dominio público). Tipografías: Ibarra Real Nova y Archivo, con licencia SIL Open Font (ver `assets/fuentes`).

Proyecto independiente, sin relación con La Federación de Mus.
