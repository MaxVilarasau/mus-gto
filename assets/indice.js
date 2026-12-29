/* Marca en el índice lateral la sección que se está leyendo */
(function () { const enl = [...document.querySelectorAll('.indice-pag a')]; if (!enl.length || !('IntersectionObserver' in window)) return;
  const ob = new IntersectionObserver(v => v.forEach(x => { if (x.isIntersecting) enl.forEach(a => a.classList.toggle('aqui', a.hash === '#' + x.target.id)); }), { rootMargin: '-15% 0px -70% 0px' }); enl.forEach(a => { const s = document.querySelector(a.hash); if (s) ob.observe(s); }); })();
