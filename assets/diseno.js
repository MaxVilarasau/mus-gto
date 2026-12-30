/* Mus GTO. Página del diseño: la baraja, carta a carta, y una lupa para verlas de cerca */
(function () {
  'use strict';
  const L = [...document.querySelectorAll('.galeria a')], d = document.querySelector('#lupa'), img = d.querySelector('img'), pie = d.querySelector('p'); if (!d.showModal) return; let i = 0;
  const pon = k => { i = (k + L.length) % L.length; const a = L[i], t = a.querySelector('img').alt; img.style.backgroundImage = `url("${a.querySelector('img').src}")`; img.src = a.href; img.alt = t; pie.textContent = t; };
  L.forEach((a, k) => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); pon(k); d.showModal(); }));
  d.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) return +b.dataset.ir ? pon(i + +b.dataset.ir) : d.close(); if (e.target === d) d.close(); });
  d.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); pon(i + (e.key === 'ArrowLeft' ? -1 : 1)); } });
  d.addEventListener('close', () => { img.removeAttribute('src'); L[i].focus({ preventScroll: true }); });
})();
