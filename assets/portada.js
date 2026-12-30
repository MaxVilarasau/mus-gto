/* Portada: una mano de verdad, con la respuesta del modelo */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), mano = $('#mano'), preg = $('#pregunta'), acc = $('#acciones');
  // la primera mano está elegida; las siguientes salen de la baraja
  let sit = { m: [{ n: 12, p: 'c' }, { n: 3, p: 'e' }, { n: 7, p: 'b' }, { n: 6, p: 'o' }], pos: 3, nos: 23, ellos: 31 };
  const dicho = p => { const n = Motor.turno(p); return p === 0 ? 'Eres mano y hablas primero.' : p === 3 ? 'Eres postre y los otros tres han dado mus.' : p === 1 ? n === 2 ? 'Vas segundo y los dos contrarios han dado mus.' : 'Vas segundo y la mano ha dado mus.' : n === 1 ? 'Vas tercero y tu compañero, que es mano, ha dado mus.' : 'Vas tercero: tu compañero y el segundo han dado mus.'; };
  function pinta() {
    mano.innerHTML = sit.m.map(U.carta).join('');
    const t = sit.nos === sit.ellos ? `Vais a ${sit.nos} iguales.` : `Vais ${sit.nos} a ${sit.ellos}.`;
    preg.innerHTML = `<p>${t} ${dicho(sit.pos)}<br><strong>¿Qué dices?</strong></p>`;
    acc.innerHTML = '<button class="boton az dicho" data-v="mus">Mus</button><button class="boton ro dicho" data-v="corto">Envido</button>';
  }
  async function responde(v) {
    acc.querySelectorAll('button').forEach(b => { b.disabled = true; });
    try {
      const par = sit.pos % 2 === 0, t = await Motor.tablas(par ? sit.nos : sit.ellos, par ? sit.ellos : sit.nos), r = Motor.valorar(t, 0, sit.pos, U.rangos(sit.m), sit.nos, sit.ellos), L = v === 'corto' ? -r.tantos : r.tantos, igual = Math.abs(r.tantos) <= Motor.POCO;
      const mejor = r.dif > 0 ? 'envidar' : 'dar mus', a = Math.max(r.cortar, r.mus), b = Math.min(r.cortar, r.mus);
      let s; if (igual) s = `Las dos valen: con esta mano ganáis el juego el ${U.pct(a)} de las veces, y entre envidar y dar mus hay menos de medio tanto.`;
      else s = `${L <= 0 ? 'Bien dicho.' : 'El modelo no lo ve así.'} Lo mejor es ${mejor}: ganáis el juego el ${U.pct(a)} de las veces, frente al ${U.pct(b)} si ${r.dif > 0 ? 'das mus' : 'envidas'}. La diferencia equivale a ${U.tantos(r.tantos)}.`;
      if (r.dif <= 0 && !igual) s += r.mejor.guarda.length ? ` Guarda ${U.nombra(r.mejor.guarda)}.` : ' Y tira las cuatro.';
      preg.innerHTML = `<p>${s}</p>`;
      acc.innerHTML = '<button class="boton blanco" data-v="otra">Otra mano</button><a class="boton" href="jugar.html">Entrenar</a>'; acc.querySelector('button').focus({ preventScroll: true });
    } catch (e) { preg.innerHTML = `<p>${e.message}. Recarga la página para intentarlo otra vez.</p>`; acc.innerHTML = '<button class="boton blanco" onclick="location.reload()">Recargar</button>'; }
  }
  acc.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !b.dataset.v) return;
    if (b.dataset.v !== 'otra') return responde(b.dataset.v);
    const F = [[0, 0], [12, 9], [18, 25], [23, 31], [28, 28], [33, 29], [36, 30], [35, 37]], [x, y] = F[U.azar(F.length)]; sit = { m: U.reparte(), pos: U.azar(4), nos: x, ellos: y }; pinta();
  });
  pinta();
})();
