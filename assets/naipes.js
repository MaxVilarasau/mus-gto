/* Mus GTO. La baraja catalana que B. P. Grimaud imprimió en París hacia 1860, digitalizada a partir de los escaneos de la Biblioteca Nacional
   de Francia (dominio público). El dibujo es el original; el papel y las tintas están envejecidos. En naipes.html se cuenta cómo.
   carta(numero, palo): numero 1-7, 10 (sota), 11 (caballo), 12 (rey); palo 'o' oros, 'c' copas, 'e' espadas, 'b' bastos */
(function (g) {
  'use strict';
  const RAIZ = document.currentScript.src.replace(/[^/]*$/, '') + 'naipes/', V = '?v=11', NOMBRE = { 1: 'As', 2: 'Dos', 3: 'Tres', 4: 'Cuatro', 5: 'Cinco', 6: 'Seis', 7: 'Siete', 10: 'Sota', 11: 'Caballo', 12: 'Rey' }, PALO = { o: 'oros', c: 'copas', e: 'espadas', b: 'bastos' };
  const foto = (f, alt, w, h) => `<img class="naipe${alt ? '' : ' dorso'}" src="${RAIZ}${f}.webp${V}" width="${w}" height="${h}" alt="${alt}" draggable="false" decoding="sync">`, nombre = (n, p) => `${NOMBRE[n]} de ${PALO[p]}`;
  const TODAS = Object.keys(PALO).flatMap(p => Object.keys(NOMBRE).map(n => [+n, p]));
  g.Naipes = {
    TODAS, nombre, carta: (n, p) => foto(n + p, nombre(n, p), 340, 561), dorso: () => foto('dorso', '', 300, 495), grande: (n, p) => `${RAIZ}grandes/${n}${p}.webp${V}`,
    palo: p => `<img class="palo" src="${RAIZ}palo-${p}.webp${V}" width="96" height="96" alt="">`,
    // trae la baraja entera de antemano, para que las cartas no aparezcan a medias al repartir
    trae() { const pide = () => { for (const f of ['dorso', ...TODAS.map(([n, p]) => n + p)]) { const i = new Image(); i.src = `${RAIZ}${f}.webp${V}`; } }; g.requestIdleCallback ? requestIdleCallback(pide, { timeout: 1500 }) : setTimeout(pide, 300); },
  };
})(window);
