/* Mus GTO. Frases: una suelta en grande y un buscador para el resto */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), todas = [...document.querySelectorAll('.dichos > div')], llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), tx = todas.map(e => llano(e.textContent));
  let antes = -1;
  function otra() { let i; do { i = Math.floor(Math.random() * todas.length); } while (i === antes || todas[i].querySelector('dt').textContent.length > 74); antes = i; const g = todas[i].closest('article').dataset.tono || ''; const d = $('#dicho'); d.className = 'dice ' + g; d.textContent = todas[i].querySelector('dt').textContent; void d.offsetWidth; d.classList.add('sale'); $('#que').textContent = todas[i].querySelector('dd').textContent; }
  $('#otra').addEventListener('click', otra);
  $('#busca').addEventListener('input', e => { const q = llano(e.target.value.trim()); let n = 0; todas.forEach((d, i) => { const si = tx[i].includes(q); d.hidden = !si; n += si; }); document.querySelectorAll('article[data-tono]').forEach(a => { a.hidden = ![...a.querySelectorAll('.dichos > div')].some(d => !d.hidden); }); $('#ninguna').hidden = n > 0; });
})();
