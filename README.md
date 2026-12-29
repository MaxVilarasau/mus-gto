# Mus GTO

El equilibrio de Nash aplicado al mus, a 40 tantos y con 8 reyes. Un proyecto de Max Vilarasau Serra.

**Web:** https://maxvilarasau.github.io/mus-gto/

## Qué hay aquí

- `index.html`: qué es el proyecto y por qué en el mus no existe un GTO puro.
- `recursos.html`, `reglas.html`, `gto.html`: las reglas de La Federación de Mus (reglamento, versión 7) y la teoría, con los rangos de las 330 manos y cuánto envidar en cada lance.
- `jugar.html`: el entrenador. Cuatro cartas, un sitio y un marcador; se juega la mano entera y el modelo puntúa el corte, el descarte y cada envite.
- `mas.html`: aviso, preguntas, contacto y créditos.
- `assets/`: estilos, baraja en SVG (`naipes.js`), motor (`motor.js`) y tablas del modelo (`datos/`).
- `solver/`: el programa en C++ que calcula las tablas.

Es una web estática, sin dependencias ni compilación. Para verla en local:

```
python3 -m http.server
```

## Rehacer los cálculos

```
cd solver
g++ -O3 -march=native -ffast-math -std=c++20 -pthread main.cpp -o main
./main ../raw 0.5          # unos 50 minutos con dos núcleos; se puede parar y reanudar
g++ -O3 -march=native -std=c++20 -pthread fuerza.cpp -o fuerza
./fuerza ../assets/datos/fuerza.bin 40000
python3 empaquetar.py ../raw ../assets/datos
```

El número final es la escala de muestras: 0.5 es la de la web; con más sale más preciso y con 0.05 basta para probar.

## El modelo, en corto

CFR de Monte Carlo con muestreo externo sobre un mus simplificado: sin señas, envites de 2, 5 o 10 tantos u órdago (que se pueden subir una vez, cinco más u órdago), y dos descartes como máximo. Se resuelven 100 marcadores, de 39 a 39 hacia atrás, y el resto se interpola. Los límites están contados en la página de GTO.

## Créditos

La baraja está redibujada a partir de los pliegos de Francisco de Cisneros (Sevilla y Toledo, siglos XVI y XVII, dominio público). Tipografías: Ibarra Real Nova y Archivo, con licencia SIL Open Font (ver `assets/fuentes`).

Proyecto independiente, sin relación con La Federación de Mus.
