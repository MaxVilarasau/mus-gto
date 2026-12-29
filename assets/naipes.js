/* Mus GTO. Baraja redibujada para esta web a partir de los pliegos xilográficos de Francisco de Cisneros
   (Sevilla y Toledo, siglos XVI y XVII, dominio público). El color y los números de las esquinas son añadidos.
   carta(numero, palo): numero 1-7, 10 (sota), 11 (caballo), 12 (rey); palo 'o' oros, 'c' copas, 'e' espadas, 'b' bastos */
(function (g) {
  'use strict';
  const T = '#1c1813', ORO = '#eeb033', ORO2 = '#cf8a1c', ROJO = '#c8321f', ROJO2 = '#93200f', AZUL = '#2b7c86', AZUL2 = '#1a5560', CIELO = '#9fd0cf', VERDE = '#5f933c', VERDE2 = '#3c6a24', PIEL = '#f3cda6', PELO = '#a8672a', BL = '#fffdf6';
  const NOMBRE = { 1: 'as', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete', 10: 'sota', 11: 'caballo', 12: 'rey' };
  const PALO = { o: 'oros', c: 'copas', e: 'espadas', b: 'bastos' };
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const G = (s, w = 2) => `<g stroke="${T}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${s}</g>`;
  const L = (d, w = 1.2) => `<path d="${d}" fill="none" stroke="${T}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // --- palos, centrados en 0,0
  // moneda: corona de triángulos y cruz en el centro, como en la lámina de Sevilla
  const oro = G(`<circle r="28" fill="${ORO}"/><circle r="23.200" fill="${ROJO}" stroke-width="1.300"/>`) +
    `<g fill="${ORO}" stroke="${T}" stroke-width="1.100" stroke-linejoin="round">${rep(10, i => `<path d="M0-12.500L6.800-21.800A23 23 0 0 0-6.800-21.800Z" transform="rotate(${i * 36})"/>`)}</g>` +
    G(`<circle r="12.300" fill="${BL}" stroke-width="1.700"/>`) + `<g fill="${AZUL}" stroke="${T}" stroke-width="1"><path d="M-1.700-8.600L-3.200-10H3.200L1.700-8.600V-1.700H8.600L10-3.200V3.200L8.600 1.700H1.700V8.600L3.200 10H-3.200L-1.700 8.600V1.700H-8.600L-10 3.200V-3.200L-8.600-1.700H-1.700Z"/></g>` +
    `<g fill="${T}">${rep(20, i => `<circle r="1.050" cy="-25.600" transform="rotate(${i * 18})"/>`)}</g>`;
  // copa agallonada con labio de rombos
  const copa = G(`<path d="M-17 33C-15 27-8 25-5 21H5C8 25 15 27 17 33Z" fill="${ORO}"/><ellipse cy="17.500" rx="6.800" ry="4" fill="${AZUL}"/><path d="M-24-15C-24 4-14 14.500 0 14.500S24 4 24-15Z" fill="${ROJO}"/>`) +
    `<g fill="${ORO}" stroke="${T}" stroke-width="1.200">${[-15.5, -8, 0, 8, 15.5].map((x, i) => `<path d="M${x} -9C${x - 4.4} -9 ${x * .75 - 3.6} 6 ${x * .42} ${[6.5, 10.5, 12, 10.5, 6.5][i]}C${x * .75 + 3.6} 6 ${x + 4.4} -9 ${x} -9Z"/>`).join('')}</g>` +
    G(`<path d="M-27-27C-18-30.500 18-30.500 27-27L25-13.500C16-10.500-16-10.500-25-13.500Z" fill="${AZUL}"/>`) + `<g fill="${ORO}" stroke="${T}" stroke-width="1">${[-17, -5.7, 5.7, 17].map(x => `<path d="M${x}-25L${x + 4.200}-20L${x}-15L${x - 4.200}-20Z"/>`).join('')}</g>` + L('M-12 29.500H12', 1.1);
  // espada de pomo anillado y guarda en pico
  const espada = G(`<path d="M-6 25V-51L0-63L6-51V25Z" fill="${CIELO}"/>`) + `<path d="M0-61L5-50.500V25H0Z" fill="${AZUL}"/>` + L('M-6 25V-51L0-63L6-51V25', 2) + L('M-2-50V22M2-50V22', 1.1) +
    G(`<circle cx="-13" cy="29" r="3.800" fill="${ORO}"/><circle cx="13" cy="29" r="3.800" fill="${ORO}"/><path d="M-11 25L0 18L11 25L8.500 34H-8.500Z" fill="${ORO}"/><path d="M-5.500 34H5.500L8 49H-8Z" fill="${ROJO}"/><circle cx="-8.500" cy="55" r="3.300" fill="${ORO}"/><circle cx="8.500" cy="55" r="3.300" fill="${ORO}"/><circle cy="55.500" r="7.500" fill="${ORO}"/>`, 1.8) + G(`<circle cy="55.500" r="2.700" fill="${BL}"/>`, 1.3) + L('M-6 39H6M-6.800 44H6.800', 1.2);
  // basto: garrote con el corte arriba, nudos cortados y hojas
  const nudo = (x, y, d, e = 1) => G(`<path d="M${x} ${y - 6 * e}L${x + d * 7 * e} ${y - 8 * e}L${x + d * 8 * e} ${y + 3 * e}L${x} ${y + 6 * e}Z" fill="${VERDE}"/><ellipse cx="${x + d * 7.600 * e}" cy="${y - 2.500 * e}" rx="${2.900 * e}" ry="${5.600 * e}" fill="${ORO}" transform="rotate(${-d * 6} ${x + d * 7.600 * e} ${y - 2.500 * e})"/>`, 1.700) + `<ellipse cx="${x + d * 7.600 * e}" cy="${y - 2.500 * e}" rx="${1.100 * e}" ry="${2.500 * e}" fill="none" stroke="${T}" stroke-width=".9"/>`;
  const hoja = (x, y, r, e = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${e})">${G(`<path d="M0 0C3-9 12-13 23-11C20-1 10 5 0 0Z" fill="#9cc254"/>`, 1.600)}${L('M1-.5C8-4 14-7 21-10M8-4L9-8.500M13-6.500L16-3.500', 1)}</g>`;
  const basto = hoja(9, -37, -22) + hoja(-9, 6, 196, .9) + nudo(-11.500, -20, -1) + nudo(11, 2, 1) + nudo(-9, 30, -1, .8) +
    G(`<path d="M-5.500 60C-6 45-9 32-11 14C-13.500-6-14-28-13.500-50L13.500-50C14-30 13-8 11 12C9 30 6.500 45 5.500 60C2 63-2 63-5.500 60Z" fill="${VERDE}"/>`) + `<path d="M5-49H12.500C13-30 12-8 10 12C8 30 5.500 45 4.600 60C3 61.500 1 61.800 0 61.800C3 40 6 20 6.500 0C7-18 6.500-34 5-49Z" fill="${VERDE2}"/>` +
    G(`<ellipse cy="-50.500" rx="13.500" ry="5.600" fill="${ORO}"/><path d="M-7 46C-3 48 3 48 7 46L5.500 60C2 63-2 63-5.500 60Z" fill="${ROJO}"/>`) + L('M-7.500-50.500A7.500 2.900 0 1 0 7.500-50.500A7.500 2.900 0 1 0-7.500-50.500M-2.500-50.500A2.500 1 0 1 0 2.500-50.500', 1.1) + L('M-8-40C-9-30-7-20-9-10M-3-38C-2-26-4-14-2-2M-7 2C-6 14-5 24-4 36M0 8C0 18 0 28 0 40M2-24C1-18 2-12 1-8', 1.3);

  // --- figuras en coordenadas de la carta (200 x 330). --a, --b, --c cambian con el palo
  const A = 'var(--a)', B = 'var(--b)', C = 'var(--c)';
  const cara = (x, y) => `<g transform="translate(${x} ${y})">${G(`<path d="M-19-22C-21-10-20 2-16 11C-12 20-5 25 1 25C10 25 18 17 20 4C21-6 21-14 20-22Z" fill="${PIEL}"/>`, 1.9)}<path d="M9 22C16 17 20 8 20-4L20-14C15-6 14 10 9 22Z" fill="#dba274" opacity=".75"/><circle cx="10" cy="8" r="4.300" fill="#e58a68" opacity=".55"/>${G(`<path d="M-15-3C-12-6.500-7-6.500-4.500-3C-7-.4-12-.4-15-3Z" fill="#fff"/><path d="M3-3C6-6.800 12-6.800 15-3C12-.2 6-.2 3-3Z" fill="#fff"/>`, 1.2)}<circle cx="-10.300" cy="-3.200" r="2.100" fill="${T}"/><circle cx="7.600" cy="-3.200" r="2.200" fill="${T}"/>${L('M-16.500-9C-13-12.500-7-12.500-4-9.500M2-9.500C6-13 13-13 16.500-9', 2)}${L('M-1.500-8C-3-1-6 5-8 8.500C-7 11.500-3.500 11.500-1 10.500', 1.5)}<path d="M-7.500 16C-4.500 14-1 14.500 0 15C2 14.300 4.500 15 6 16.500C2 20-4 19.800-7.500 16Z" fill="${ROJO}" stroke="${T}" stroke-width="1"/></g>`;
  const mano = (x, y, r = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${G(`<path d="M-8 7C-11 0-10-7-4-9.500C2-12 9-9 9.500-2C10 3 8 7 5 9Z" fill="${PIEL}"/>`, 1.7)}${L('M-9-1H-2.500M-9.500 3H-3M-7.500-5.500H-2', 1.2)}</g>`;
  const armino = p => p.map(([x, y, r = 0]) => `<path d="M${x} ${y}l2.600 7.500h-5.200z" transform="rotate(${r} ${x} ${y})" fill="${T}"/>`).join('');
  const pluma = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})">${G(`<path d="M0 0C8-16 26-26 48-22C52-12 40 2 22 6C12 8 4 6 0 0Z" fill="${C}"/>`, 1.8)}${L('M2-1C14-10 28-16 44-18M12-7L10-14M19-11L18-18.500M27-14L28-22M17-9L22-2M25-13L31-6M33-15.500L39-10', 1.2)}</g>`;

  const sota = `${G(`<path d="M126 112C146 118 160 140 164 172C168 204 172 232 178 256L132 262C132 222 128 170 120 130Z" fill="${B}"/><path d="M133 262C133 232 131 200 127 172L140 170C146 204 150 234 152 259Z" fill="${BL}"/>`)}${L('M130 184L141 180M131 194L143 190M132 204L145 200M132.500 214L146.500 210M133 224L148 220M133 234L149.500 230M133.500 244L151 240M133.500 254L152 250', 1.2)}
    ${G(`<path d="M62 196C62 222 58 254 58 286L76 288C82 260 88 230 94 206Z" fill="${C}"/><path d="M98 206C102 232 110 262 120 288L138 284C134 252 132 222 130 196Z" fill="${C}"/><path d="M59 284C52 290 42 294 34 304C46 310 66 308 78 302L77 286Z" fill="${A}"/><path d="M120 286C122 294 122 300 124 306C138 310 154 308 164 302C158 294 146 288 137 282Z" fill="${A}"/>`)}${L('M70 210C68 232 66 256 66 280M120 208C124 232 128 256 130 278', 1.2)}
    ${G(`<path d="M58 212C70 218 82 218 92 212L91 220C80 226 68 226 58 220Z" fill="${ORO}"/><path d="M101 212C112 218 124 217 133 211L134 219C124 225 112 226 103 220Z" fill="${ORO}"/>`, 1.6)}
    ${G(`<path d="M70 158C52 166 46 192 54 212C68 220 86 218 96 208L98 158Z" fill="${BL}"/><path d="M126 158C146 166 150 192 138 211C124 219 108 218 98 208L97 158Z" fill="${BL}"/>`)}<g fill="${A}" stroke="${T}" stroke-width="1.200"><path d="M70 160C60 172 56 194 61 214L70 217C66 196 70 174 78 160Z"/><path d="M84 160C80 178 79 198 82 216L91 212C90 194 90 176 92 160Z"/><path d="M104 160C104 178 104 198 106 213L115 217C114 198 112 178 111 160Z"/><path d="M120 160C126 178 128 198 125 216L135 212C140 194 136 172 127 160Z"/></g>
    ${G(`<path d="M58 110C62 130 66 146 68 162H130C132 146 136 130 142 112C128 102 116 100 100 100S72 102 58 110Z" fill="${A}"/><path d="M80 101L98 150L120 101Z" fill="${BL}"/><path d="M70 104L82 100L99 152L92 162H86C82 140 76 118 70 104Z" fill="${B}"/><path d="M130 104L118 100L99 152L106 162H112C116 140 124 118 130 104Z" fill="${B}"/>`)}${L('M77 112L82 110M80 121L85 119M83 130L88 128M86 139L91 137M123 112L118 110M120 121L115 119M117 130L112 128M114 139L109 137', 1.8)}${L('M94 108L106 108M96 116L104 116M97 124L103 124', 1.1)}
    ${G(`<path d="M66 154H132L133 167H65Z" fill="${ORO}"/><path d="M92 151H107V170H92Z" fill="${ROJO}"/>`, 1.8)}
    ${G(`<path d="M142 110C158 116 168 132 164 148C160 162 146 170 132 168L130 156C140 156 146 150 144 142C142 134 136 128 130 122Z" fill="${A}"/>`)}${L('M150 122L144 130M158 132L148 138M160 144L149 145M154 155L146 149', 1.4)}${mano(127, 162, 200, .95)}
    ${G(`<path d="M58 108C44 112 30 124 28 140C36 150 50 150 58 142C62 136 64 126 64 116Z" fill="${A}"/><path d="M28 140C22 132 22 120 28 112L42 116C40 122 42 128 46 132C42 140 36 144 28 140Z" fill="${B}"/>`)}${L('M50 114L46 124M58 118L53 130', 1.4)}${mano(34, 108, 88, 1)}
    ${G(`<path d="M84 90V104C92 112 108 112 116 104V90Z" fill="${PIEL}"/><path d="M76 98C84 106 114 106 124 98L128 106C116 116 84 116 72 106Z" fill="${BL}"/>`, 1.8)}${L('M82 104V110M90 107V113M99 108V114M108 107V113M117 104V110', 1.1)}
    ${G(`<path d="M80 50C70 60 68 80 72 92C76 100 86 98 86 90L84 60Z" fill="${PELO}"/><path d="M118 50C132 58 136 80 130 94C126 101 116 98 116 90L118 60Z" fill="${PELO}"/>`)}${L('M77 60C74 70 74 82 78 92M81 58C79 70 79 82 82 91M123 58C128 70 128 82 124 93M119.500 60C122 70 122 82 120 91', 1.2)}
    ${cara(100, 74)}${G(`<path d="M80 52C90 58 110 58 120 52L118 46H82Z" fill="${PELO}"/>`, 1.6)}${pluma(118, 40, -4)}
    ${G(`<path d="M82 42C82 24 92 17 102 17S121 24 121 42Z" fill="${A}"/><path d="M62 54L72 36C90 42 112 42 130 36L142 54C122 46 82 46 62 54Z" fill="${B}"/>`)}${L('M92 24C90 30 90 34 90 39M110 23C113 29 113 34 113 39', 1.2)}
    ${G(`<path d="M40 301C58 283 88 287 104 297C119 305 142 302 160 286L168 299C147 318 117 317 98 309C82 302 62 301 50 313Z" fill="${BL}"/>`, 1.6)}`;

  const rey = `${G(`<path d="M48 116C32 150 20 220 16 304H184C180 220 168 150 152 116Z" fill="${A}"/>`)}${L('M34 176C30 210 27 250 26 296M44 160C40 200 37 250 36 298M166 176C170 210 173 250 174 296M156 160C160 200 163 250 164 298', 1.2)}
    ${G(`<path d="M66 116C58 170 52 240 50 304H150C148 240 142 170 134 116Z" fill="${B}"/><path d="M58 116C50 170 44 240 42 304H60C62 240 66 176 74 120Z" fill="${BL}"/><path d="M142 116C150 170 156 240 158 304H140C138 240 134 176 126 120Z" fill="${BL}"/>`)}${armino([[62, 140], [57, 162], [60, 184], [53, 206], [57, 228], [50, 250], [55, 272], [138, 140], [143, 162], [140, 184], [147, 206], [143, 228], [150, 250], [145, 272]])}
    ${G(`<path d="M88 118C86 180 84 244 83 304H117C116 244 114 180 112 118Z" fill="${ORO}"/>`, 1.8)}<g stroke="${T}" stroke-width="1.300" stroke-linejoin="round">${[178, 208, 238, 268].map((y, i) => `<path d="M100 ${y - 12}L111 ${y}L100 ${y + 12}L89 ${y}Z" fill="${i % 2 ? AZUL : ROJO}"/><circle cx="100" cy="${y}" r="3" fill="${BL}"/>`).join('')}</g>${L('M70 196L82 192M69 220L82 216M68 244L81 240M67 268L80 264M130 196L118 192M131 220L118 216M132 244L119 240M133 268L120 264', 1.3)}
    ${G(`<path d="M42 290H158L160 306H40Z" fill="${BL}"/>`, 1.8)}${armino([[52, 294], [70, 294], [88, 294], [106, 294], [124, 294], [142, 294]])}
    ${G(`<path d="M140 124C160 132 168 156 160 176C152 192 134 196 120 190L120 176C132 178 140 170 138 160Z" fill="${A}"/><path d="M122 174C116 176 112 182 114 192L128 193L130 176Z" fill="${ORO}"/>`)}${L('M150 138L142 148M158 152L146 158M158 168L146 166', 1.4)}${mano(110, 183, 190, .95)}
    ${G(`<path d="M60 124C44 126 30 134 26 150C34 160 50 158 62 148Z" fill="${A}"/><path d="M26 150C20 142 20 128 26 118L42 121C40 128 42 134 46 138C42 148 34 154 26 150Z" fill="${ORO}"/>`)}${L('M50 130L46 142M58 130L55 144', 1.4)}${mano(33, 114, 88, 1)}
    ${G(`<path d="M46 124C48 110 66 102 100 102S152 110 154 124C156 134 146 142 136 140C124 132 114 132 100 146C86 132 76 132 64 140C54 142 44 134 46 124Z" fill="${BL}"/>`)}${armino([[58, 116, 14], [72, 111, 8], [70, 124, 8], [86, 109], [90, 122], [114, 109], [110, 122], [128, 111, -8], [130, 124, -8], [142, 116, -14]])}
    ${G(`<path d="M78 54C64 66 62 90 68 108C74 118 88 114 88 104L84 62Z" fill="${PELO}"/><path d="M122 54C136 66 138 90 132 108C126 118 112 114 112 104L118 62Z" fill="${PELO}"/>`)}${L('M74 68C70 82 71 96 76 109M79 66C76 80 77 94 81 108M126 68C130 82 129 96 124 109M121 66C124 80 123 94 119 108', 1.2)}
    ${cara(100, 78)}${G(`<path d="M80 82C80 104 88 126 100 134C113 126 121 104 121 80C116 86 112 87 109 88C106 86 96 86 91 88C87 88 83 86 80 82Z" fill="${PELO}"/><path d="M92 92.500C96 90.500 99 91 100 91.700C102 90.800 105 91.200 107 93C103 97 96 97 92 92.500Z" fill="${ROJO}"/>`, 1.7)}${L('M88 96C90 108 94 118 99 126M94 100C96 108 98 116 100 122M106 100C105 108 103 116 101 122M113 95C111 108 107 118 102 126', 1.2)}
    ${G(`<path d="M68 50L62 20C67 24 73 26 78 24L82 12C86 20 92 22 96 18L100 6L104 18C108 22 114 20 118 12L122 24C127 26 133 24 138 20L132 50Z" fill="${ORO}"/>`)}${G(`<path d="M66 46C86 52 114 52 134 46L132 60C114 66 86 66 68 60Z" fill="${ROJO}"/>`)}<g fill="${ORO}" stroke="${T}" stroke-width="1.300"><circle cx="62" cy="17" r="3.600"/><circle cx="82" cy="9.500" r="3.600"/><circle cx="118" cy="9.500" r="3.600"/><circle cx="138" cy="17" r="3.600"/><path d="M78 51L83 56L78 60L73 56Z"/><path d="M122 51L127 56L122 60L117 56Z"/></g>${G(`<path d="M100 50.500L107 56.500L100 62.500L93 56.500Z" fill="${CIELO}"/>`, 1.4)}${L('M74 36C78 40 82 40 85 34M92 38C97 42 103 42 108 38M126 36C122 40 118 40 115 34', 1.3)}`;

  const caballo = `${G(`<path d="M44 190C24 192 16 214 22 238C24 252 20 262 14 270C32 270 42 254 40 236C39 222 44 214 54 210Z" fill="${PELO}"/>`)}${L('M40 198C28 206 26 222 30 240M46 204C36 212 34 226 35 246', 1.2)}
    ${G(`<path d="M58 226C50 244 46 258 54 272L46 296H64L70 270C68 254 78 244 84 232Z" fill="${BL}"/><path d="M84 230C82 246 80 258 86 270L84 296H101L102 266C98 252 106 240 110 230Z" fill="#e9e2d2"/><path d="M118 228C122 246 124 258 122 270L124 296H141L138 266C140 250 144 238 148 224Z" fill="#e9e2d2"/><path d="M136 214C150 220 164 226 176 226C180 236 174 246 164 250L160 268L146 266L150 244C142 240 134 236 128 230Z" fill="${BL}"/>`)}
    <g fill="${T}"><path d="M46 296H64L66 308H42Z"/><path d="M84 296H101L103 308H81Z"/><path d="M124 296H141L144 308H122Z"/><path d="M146 266L160 268L158 280L143 277Z"/></g>
    ${G(`<path d="M112 200C112 170 126 142 148 130C152 128 158 128 162 132L184 164C188 170 186 178 178 179L160 176C158 196 154 214 142 226C130 232 116 222 112 200Z" fill="${BL}"/>`)}${L('M160 176C154 170 150 162 150 154M168 168C172 170 176 170 179 169', 1.4)}
    ${G(`<path d="M148 130C138 128 128 134 122 144C112 156 106 174 106 192L116 194C118 176 124 160 134 150C140 144 146 138 152 136Z" fill="${PELO}"/><path d="M146 131L144 114L156 126Z" fill="${BL}"/><path d="M155 128L158 113L165 129Z" fill="${BL}"/>`)}${L('M140 134C130 142 122 156 118 176M146 135C138 142 130 152 126 164M131 138C122 148 114 164 112 184', 1.2)}<circle cx="162" cy="146" r="2.700" fill="${T}"/><path d="M157 140C160 138 164 138 167 141" fill="none" stroke="${T}" stroke-width="1.600" stroke-linecap="round"/><circle cx="180" cy="171" r="1.600" fill="${T}"/>
    <g fill="none" stroke-linecap="round"><path d="M150 154L176 158M168 141L163 176" stroke="${T}" stroke-width="5.600"/><path d="M150 154L176 158M168 141L163 176" stroke="${ROJO}" stroke-width="3"/></g>
    ${G(`<path d="M46 190C44 178 58 172 76 172H118C132 174 140 186 146 206C148 218 146 226 142 232C112 242 74 242 48 232C42 220 46 204 46 190Z" fill="${B}"/><path d="M45 220C74 230 114 230 147 219C147 224 145 229 142 233C112 243 74 243 48 233C46 229 45 225 45 220Z" fill="${ORO}"/>`)}${L('M54 226V233H62V228H70V236H78V230H86V237H94V231H102V237H110V230H118V235H126V228H134V232', 1.5)}<g fill="${ORO}" stroke="${T}" stroke-width="1">${[[62, 200], [78, 208], [122, 206], [134, 198], [60, 186]].map(([x, y]) => `<path d="M${x} ${y - 5}L${x + 4} ${y}L${x} ${y + 5}L${x - 4} ${y}Z"/>`).join('')}</g>
    ${G(`<path d="M84 186H110L108 226L118 250L104 258H92L90 244Z" fill="${C}"/><path d="M90 242L104 238L120 254L108 262H88Z" fill="${T}"/>`)}${L('M97 192L97 236', 1.2)}
    ${G(`<path d="M66 118C62 146 60 170 62 194C80 204 108 204 126 194C130 170 130 146 126 118C116 108 78 108 66 118Z" fill="${A}"/>`)}${L('M74 164C72 176 71 186 72 197M84 166C83 178 82 190 83 200M96 167V202M108 166C109 178 110 190 109 200M118 164C120 176 121 186 120 196', 1.4)}
    ${G(`<path d="M63 158H129L130 169H62Z" fill="${ORO}"/>`, 1.7)}${G(`<path d="M88 112H106L103 158H91Z" fill="${BL}"/>`, 1.6)}${L('M91 122H104M91.500 131H103.500M92 140H103M92 149H102.500', 1.1)}
    ${G(`<path d="M126 118C142 124 150 140 146 156C142 168 128 174 116 170L116 158C126 158 130 152 128 144Z" fill="${A}"/>`)}${L('M136 130L130 138M144 142L133 146M142 156L132 153', 1.4)}${mano(114, 165, 190, .9)}<path d="M112 166C126 172 146 168 164 172" fill="none" stroke="${T}" stroke-width="4.600"/><path d="M112 166C126 172 146 168 164 172" fill="none" stroke="${ROJO}" stroke-width="2.200"/>
    ${G(`<path d="M66 118C52 118 36 126 32 142C40 152 56 150 68 140Z" fill="${A}"/><path d="M32 142C26 134 26 122 32 112L47 115C45 122 47 127 51 131C47 141 40 146 32 142Z" fill="${B}"/>`)}${L('M54 124L51 135M62 122L60 136', 1.4)}${mano(38, 108, 88, 1)}
    ${G(`<path d="M81 96V110C88 118 104 118 111 110V96Z" fill="${PIEL}"/><path d="M73 104C81 112 110 112 119 104L122 112C112 121 80 121 69 112Z" fill="${BL}"/>`, 1.8)}${L('M79 109V115M87 112V118M96 113V119M105 112V118M113 109V115', 1.1)}
    ${G(`<path d="M76 54C66 64 64 86 68 98C72 106 82 104 82 96L80 64Z" fill="${PELO}"/><path d="M114 54C128 62 132 86 126 100C122 107 112 104 112 96L114 64Z" fill="${PELO}"/>`)}${L('M73 64C70 76 70 88 74 98M77 62C75 74 75 88 78 97M119 62C124 76 124 88 120 99M115.500 64C118 76 118 88 116 97', 1.2)}
    ${cara(96, 80)}${G(`<path d="M76 58C86 64 106 64 116 58L114 52H78Z" fill="${PELO}"/>`, 1.6)}${pluma(116, 44, 0)}
    ${G(`<path d="M80 48C80 31 88 25 97 25S114 31 114 48Z" fill="${B}"/><path d="M50 58C54 46 74 42 96 44C118 42 138 46 142 58C126 52 66 52 50 58Z" fill="${A}"/>`)}${L('M80 45C90 41 104 41 114 45', 1.2)}`;

  const palos = { o: oro, c: copa, e: espada, b: basto };
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.keys(palos).map(k => `<g id="mg-${k}">${palos[k]}</g>`).join('')}
    <g id="mg-f12"><g transform="translate(6 17) scale(.94)">${rey}</g></g><g id="mg-f10"><g transform="translate(0 -1)">${sota}</g></g><g id="mg-f11">${caballo}</g><path id="mg-cinta" d="M53 306C68 291 88 293 103 302C120 310 142 307 160 293" fill="none"/>
    <pattern id="mg-reja" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 0L22 22M22 0L0 22" stroke="${ROJO}" stroke-width="1.800"/><g fill="${ROJO}"><path id="mg-flor" d="M11-3.800C13-1.800 13-1.800 14.800 0C13 1.800 13 1.800 11 3.800C9 1.800 9 1.800 7.200 0C9-1.800 9-1.800 11-3.800Z"/><use href="#mg-flor" y="22"/><use href="#mg-flor" x="-11" y="11"/><use href="#mg-flor" x="11" y="11"/></g></pattern>
  </defs></svg>`;
  const COL = { o: [ROJO, AZUL, ORO], c: [AZUL, ROJO, ORO], e: [ORO, AZUL, ROJO], b: [VERDE, ROJO, ORO] };
  const u = (p, x, y, s, r = 0) => `<use href="#mg-${p}" transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''} scale(${s})"/>`;
  function pintas(n, x0, x1, y) { // el marco se interrumpe: oros 0, copas 1, espadas 2, bastos 3
    const w = x1 - x0, cs = n === 0 ? [] : n === 1 ? [.5] : n === 2 ? [.38, .62] : [.28, .5, .72]; let d = '', x = x0; cs.forEach(c => { d += `M${x} ${y}H${x0 + w * c - 4.500}`; x = x0 + w * c + 4.500; }); return d + `M${x} ${y}H${x1}`;
  }
  const NP = { o: 0, c: 1, e: 2, b: 3 };
  const cinta = (y, t, s = 15) => `<g transform="translate(0 ${y})">${G(`<path d="M22-10L36-14V8L22 14L29 2Z" fill="${ROJO2}"/><path d="M178-10L164-14V8L178 14L171 2Z" fill="${ROJO2}"/><path d="M30-13C70-20 130-20 170-13V10C130 3 70 3 30 10Z" fill="${BL}"/>`, 1.7)}<text x="100" y="1" text-anchor="middle" class="rotulo" font-size="${s}" fill="${T}">${t}</text></g>`;
  function numerales(n, p) {
    if (p === 'e') {
      if (n === 1) return u(p, 100, 158, 1.95) + cinta(168, 'ORDAGO', 17);
      if (n === 2) return u(p, 58, 165, 1.9) + u(p, 142, 165, 1.9, 180) + `<text class="rotulo" font-size="13.500" letter-spacing="1.500" fill="${T}" text-anchor="middle" transform="translate(95.500 165) rotate(90)">CON LICENCIA DE NASH</text>`;
      if (n === 3) return u(p, 47, 165, 1.7, 180) + u(p, 100, 165, 1.7) + u(p, 153, 165, 1.7, 180);
      if (n === 4) return u(p, 62, 92, 1.06) + u(p, 138, 92, 1.06, 180) + u(p, 62, 238, 1.06, 180) + u(p, 138, 238, 1.06);
      if (n === 5) return u(p, 50, 92, 1.06) + u(p, 150, 92, 1.06, 180) + u(p, 50, 238, 1.06, 180) + u(p, 150, 238, 1.06) + u(p, 100, 165, 1.35);
      if (n === 6) return u(p, 47, 92, 1.06) + u(p, 100, 92, 1.06, 180) + u(p, 153, 92, 1.06) + u(p, 47, 238, 1.06, 180) + u(p, 100, 238, 1.06) + u(p, 153, 238, 1.06, 180);
      return u(p, 47, 86, .92) + u(p, 100, 86, .92, 180) + u(p, 153, 86, .92) + u(p, 47, 244, .92, 180) + u(p, 100, 244, .92) + u(p, 153, 244, .92, 180) + u(p, 100, 165, 1.02, 90);
    }
    if (p === 'b') {
      if (n === 1) return u(p, 100, 165, 2.05);
      if (n === 2) return u(p, 62, 165, 1.62) + u(p, 142, 165, 1.62);
      if (n === 3) return u(p, 50, 178, 1.12) + u(p, 100, 150, 1.12) + u(p, 151, 178, 1.12);
      if (n === 4) return u(p, 62, 92, 1.04) + u(p, 138, 92, 1.04) + u(p, 62, 238, 1.04) + u(p, 138, 238, 1.04);
      if (n === 5) return u(p, 50, 92, 1) + u(p, 148, 92, 1) + u(p, 50, 238, 1) + u(p, 148, 238, 1) + u(p, 100, 165, 1);
      if (n === 6) return [50, 102, 154].map(x => u(p, x, 98, .92) + u(p, x, 240, .92)).join('');
      return [48, 100, 152].map(x => u(p, x, 84, .88) + u(p, x, 246, .88)).join('') + u(p, 100, 165, .9, 90);
    }
    if (p === 'c' && n === 1) return `<g transform="translate(100 176) scale(2.350)"><use href="#mg-c"/>${G(`<path d="M-24-28C-22-42-12-47 0-47S22-42 24-28C16-31-16-31-24-28Z" fill="${ROJO}"/>`, 1.3)}<g fill="${ORO}" stroke="${T}" stroke-width=".9">${[-15, -7.500, 0, 7.500, 15].map(x => `<path d="M${x} -30.500C${x - 4} -31 ${x * .6 - 3} -44 ${x * .35} -45.500C${x * .6 + 3} -44 ${x + 4} -31 ${x} -30.500Z"/>`).join('')}</g>${G(`<path d="M-6-47H6L4.500-51H-4.500Z" fill="${AZUL}"/><circle cx="-4.200" cy="-54" r="3.100" fill="${ORO}"/><circle cx="4.200" cy="-54" r="3.100" fill="${ORO}"/><circle cy="-58.500" r="3.300" fill="${ORO}"/>`, 1.1)}</g>`;
    if (p === 'o' && n === 1) return u(p, 100, 156, 2.550) + cinta(268, 'MVS GTO', 17);
    const s = p === 'o' ? 1.04 : 1; // oros y copas
    if (n === 2) return u(p, 100, 92, 1.5) + u(p, 100, 238, 1.5);
    if (n === 3) return u(p, 100, 72, 1.2) + u(p, 100, 165, 1.2) + u(p, 100, 258, 1.2);
    if (n === 4) return u(p, 58, 90, 1.16) + u(p, 142, 90, 1.16) + u(p, 58, 240, 1.16) + u(p, 142, 240, 1.16);
    if (n === 5) return u(p, 56, 84, s) + u(p, 144, 84, s) + u(p, 100, 165, s) + u(p, 56, 246, s) + u(p, 144, 246, s);
    if (n === 6) return [80, 165, 250].map(y => u(p, 60, y, s) + u(p, 140, y, s)).join('');
    return [80, 250].map(y => u(p, 62, y, .94) + u(p, 138, y, .94)).join('') + [44, 100, 156].map(x => u(p, x, 165, .9)).join('');
  }
  function figura(n, p) {
    const [a, b, c] = COL[p], y = { 12: 92, 10: 77, 11: 78 }[n], x = { 12: 40, 10: 39, 11: 42 }[n], largo = p === 'e' || p === 'b';
    const s = largo ? u(p, x - 3, y + (n === 12 ? 0 : 5), .6, -3) : u(p, x, y, p === 'o' ? .8 : .78);
    const f = `<g style="--a:${a};--b:${b};--c:${c}"><use href="#mg-f${n}"/></g>`; const t = n === 10 ? `<text class="rotulo" font-size="13" letter-spacing="1.200" fill="${T}"><textPath href="#mg-cinta" startOffset="43%" text-anchor="middle">EN MADRID</textPath></text>` : '';
    return (largo ? s + f : f + s) + t;
  }
  function carta(n, p, cls = '') {
    const k = NP[p];
    return `<svg class="naipe ${cls}" viewBox="0 0 200 330" role="img" aria-label="${NOMBRE[n]} de ${PALO[p]}"><rect x="1" y="1" width="198" height="328" rx="11" fill="${BL}" stroke="rgba(0,0,0,.3)"/>${n >= 10 ? figura(n, p) : numerales(n, p)}<path d="${pintas(k, 10, 190, 10)}${pintas(k, 10, 190, 320)}M10 10V320M190 10V320" fill="none" stroke="${T}" stroke-width="2"/>
      <g class="indice" fill="${T}"><text x="16" y="41">${n}</text><text transform="translate(184 289) rotate(180)">${n}</text></g></svg>`;
  }
  function dorso(cls = '') {
    return `<svg class="naipe dorso ${cls}" viewBox="0 0 200 330" role="img" aria-label="carta boca abajo"><rect x="1" y="1" width="198" height="328" rx="11" fill="${BL}" stroke="rgba(0,0,0,.3)"/><rect x="12" y="11" width="176" height="308" fill="url(#mg-reja)" stroke="${ROJO}" stroke-width="3"/></svg>`;
  }
  const palo = (p, cls = '') => { const l = p === 'e' || p === 'b'; return `<svg class="palo ${cls}" viewBox="${l ? '-46 -46 92 92' : '-32 -33 64 68'}" aria-hidden="true"><use href="#mg-${p}"${l ? ` transform="rotate(${p === 'e' ? 45 : 40}) scale(${p === 'e' ? .84 : .82})"` : ''}/></svg>`; };
  const defs = () => { if (!document.getElementById('mg-o')) document.body.insertAdjacentHTML('afterbegin', DEFS); };
  g.Naipes = { carta, dorso, palo, defs, DEFS, NOMBRE, PALO, pintas };
})(typeof window !== 'undefined' ? window : globalThis);
