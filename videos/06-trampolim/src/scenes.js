// ===================================================== «Trampolim»: the 2D film, from the cut on "você" to the fim. part and after it =====================================================
const GY = 1250;
// ---------- props ----------
function bigPhoneFeed(t, x, y, w, h, t0, k = 1, o = {}) {     // a big phone over the scene: the feed scrolls, a thumb flicks it
  const a = pop(t, t0, 13, .5) * k; if (a <= .01) return;
  g.save(); g.translate(x, y); g.scale(a, a); g.translate(-x, -y);
  const off = Math.max(0, t - t0) * (o.speed ?? 760), ch = h * .4;
  phone(x, y, w, h, { lit: 1, lw: 12, screen: (x0, y0) => { for (let i = -1; i < 4; i++) { const yy = y0 + ch * .9 + i * ch - off % ch; card(x, yy, w * .76, ch * .84, ((i + Math.floor(off / ch)) % 4 + 4) % 4, 1, 7); } } });
  g.restore();
  if (o.thumb !== false) thumb(x + w * .45, y + h * .5 - 70 * Math.abs(Math.sin((t - t0) * 7.6)), 180, -.5, { lw: 12 });
}
function digital(t, s, x, y, size, a = 1, o = {}) { g.save(); g.fontVariantNumeric = 'tabular-nums'; text(s, x, y, { size, w: 500, align: 'center', track: -.02 * size, a, col: o.col ?? C.ink, pass: o.pass }); g.restore(); }
function bigText(t, s, x, y, tin, tout = 1e9, o = {}) {   // a heavy centred word that stamps in
  const a = (o.pop ? pop(t, tin, 18, .45) : eo(seg(t, tin, tin + .25))) * (1 - seg(t, tout, tout + .2)); if (a <= .01) return;
  g.save(); g.translate(x, y); const k = o.pop ? lerp(1.18, 1, clamp(a)) * a : 1; g.scale(k || .01, k || .01);
  const sz = o.size ?? 150; text(s, 0, 0, { size: sz, serif: !o.sans, w: 500, it: o.it, align: 'center', track: -.02 * sz, a: clamp(a), col: o.col ?? C.ink, pass: o.pass }); g.restore();
}
function sofa(x0, x1, seat, col = C.ink) {                 // a sofa seen from the side-front: back, seat cushion, two arms, short legs
  g.save(); pen(10, col); g.fillStyle = C.paper;
  rr(x0, seat - 190, x1 - x0, 150, 30); g.fill(); g.stroke();                    // back
  rr(x0, seat, x1 - x0, 80, 22); g.fill(); g.stroke();                           // seat
  rr(x0 - 34, seat - 70, 70, 150, 26); g.fill(); g.stroke(); rr(x1 - 36, seat - 70, 70, 150, 26); g.fill(); g.stroke();   // arms
  line(x0 + 20, seat + 80, x0 + 20, GY); line(x1 - 20, seat + 80, x1 - 20, GY);
  g.restore();
}
function house(x, y, s, col) {
  g.save(); pen(10, col); g.fillStyle = C.paper;
  g.beginPath(); g.moveTo(x - s * .5, y + s * .45); g.lineTo(x - s * .5, y - s * .05); g.lineTo(x, y - s * .5); g.lineTo(x + s * .5, y - s * .05); g.lineTo(x + s * .5, y + s * .45); g.closePath(); g.fill(); g.stroke();
  rr(x - s * .12, y + s * .1, s * .24, s * .35, 8); g.stroke(); rr(x + s * .22, y + s * .02, s * .16, s * .14, 6); g.stroke();
  g.restore();
}
function gradCap(x, y, s, col) {                           // the graduation cap: a board, the crown, a tassel
  g.save(); pen(10, col); g.fillStyle = C.paper;
  g.beginPath(); g.moveTo(x, y - s * .32); g.lineTo(x + s * .56, y - s * .08); g.lineTo(x, y + s * .16); g.lineTo(x - s * .56, y - s * .08); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x - s * .32, y + .02 * s); g.lineTo(x - s * .32, y + s * .3); g.quadraticCurveTo(x, y + s * .46, x + s * .32, y + s * .3); g.lineTo(x + s * .32, y + .02 * s); g.stroke();
  line(x + s * .4, y - s * .02, x + s * .4, y + s * .28); dot(x + s * .4, y + s * .32, 12, col);
  g.restore();
}
function arrow(x, y0, y1, lw, col = C.ink, a = 1) {       // a heavy straight arrow from y0 to y1 (down if y1 > y0)
  if (a <= .01) return; const d = Math.sign(y1 - y0) || 1, hs = lw * 2.4;
  g.save(); g.globalAlpha *= a; pen(lw, col); line(x, y0, x, y1 - d * hs * .6);
  g.fillStyle = col; g.beginPath(); g.moveTo(x - hs, y1 - d * hs * 1.3); g.lineTo(x + hs, y1 - d * hs * 1.3); g.lineTo(x, y1); g.closePath(); g.fill(); g.restore();
}
// the trampoline, side view: a frame on two legs, a spring at each end, the mat sagging by `sag` px in the middle (negative: bulging up)
const TR2 = { x0: 190, x1: 890, y: 1010, m0: 270, m1: 810 };
const matY = (x, sag) => { const r = Math.abs(x - 540) / ((TR2.m1 - TR2.m0) / 2), a = .22; return TR2.y + sag * clamp((Math.sqrt(1 + a * a) - Math.sqrt(r * r + a * a)) / (Math.sqrt(1 + a * a) - a)); };
function trampoline2D(sag) {
  g.save(); pen(10); g.fillStyle = C.paper;
  line(TR2.x0, TR2.y, TR2.x0 + 40, TR2.y); line(TR2.x1 - 40, TR2.y, TR2.x1, TR2.y);                  // the frame's two ends
  line(TR2.x0 + 20, TR2.y, TR2.x0 - 20, GY); line(TR2.x1 - 20, TR2.y, TR2.x1 + 20, GY);              // legs
  line(TR2.x0 + 20, TR2.y + 60, TR2.x1 - 20, TR2.y + 60);                                             // the frame's far rail (under the mat, at rest)
  pen(6, C.mute); for (const [a, b] of [[TR2.x0 + 40, TR2.m0], [TR2.m1, TR2.x1 - 40]]) {                  // the springs: zigzags, stretching as it sags
    g.beginPath(); const n = 7; for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n); i ? g.lineTo(x, TR2.y + (i % 2 ? -12 : 12) * (i < n ? 1 : 0)) : g.moveTo(x, TR2.y); } g.stroke(); }
  pen(12); g.beginPath(); for (let i = 0; i <= 60; i++) { const x = lerp(TR2.m0, TR2.m1, i / 60), y = matY(x, sag); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.restore();
}

// ===== the cut · "…é você." — the hit: the screen shakes, rings burst out, the word stamps in
scene('voce', T_CUT, (t, sc) => {
  const sh = Math.exp(-(t - T_CUT) * 8) * 34; g.translate(sh * Math.sin(t * 83), sh * Math.cos(t * 71));
  for (let k = 0; k < 3; k++) { const u = eo(seg(t, T_CUT + k * .07, T_CUT + .8 + k * .07)); if (u <= 0 || u >= 1) continue;
    g.save(); g.globalAlpha = (1 - u) * .9; pen(12 - 3 * k); circle(540, 740, 140 + 700 * u); g.stroke(); g.restore(); }
  const k = lerp(1.4, 1, eo(seg(t, T_CUT, T_CUT + .16)));
  g.save(); g.translate(540, 840); g.scale(k, k); text('*você.*', 0, 0, { size: 320, serif: true, align: 'center', track: -6.4, pass: true }); g.restore();
});

// ===== l03 · "Todo ano você dizia que esse ia ser o seu ano." — the years flip, and every year he raises his fist
const T_Y0 = t_('l03') + .05, T_Y1 = e_('l03') - .1, NY = 6;
const yearAt = t => clamp(Math.floor(seg(t, T_Y0, T_Y1) * NY), 0, NY - 1);
scene('anos', t_('l03') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const k = yearAt(t), tk = T_Y0 + k * (T_Y1 - T_Y0) / NY, u = eo(seg(t, tk, tk + .14));
  g.save(); g.beginPath(); g.rect(0, 300, 1080, 230); g.clip();
  if (k > 0 && u < 1) digital(t, String(2020 + k), 540, 480 - 120 * u, 190, clamp(1 - 2.2 * u), { pass: true });
  digital(t, String(2021 + k), 540, 480 + 120 * (1 - u), 190, k === 0 ? eo(seg(t, sc.t0, sc.t0 + .2)) : clamp(2 * u - .6), { pass: true });
  g.restore();
  hud(t, '“esse vai ser o *meu ano.*”', 540, 650, { size: 68, serif: true, align: 'center', track: -1.4, pass: true }, sc.t0 + .15);
  hero(540, GY, 520, P_(sc, t));
}, t => {
  const k = yearAt(t), tk = T_Y0 + k * (T_Y1 - T_Y0) / NY, up = t >= T_Y0 && t - tk < .17;
  return setP(idle(5, t), up ? { ra: 2.7, rb: .45, la: -.5, lb: .2, head: -.1, hy: .015 } : { ra: 1.2, rb: 1.6, la: -.5, lb: .2, head: .02 });
});
for (let k = 0; k < NY; k++) sfx(T_Y0 + k * (T_Y1 - T_Y0) / NY, 'year', { k });

// ===== l04 · "E já se passaram anos desde aquele corpo…, desde a casa…, desde os pais…, ou da volta por cima nos estudos…"
// each one is drawn as it is named, then it greys out (inactive) and its name is struck through, while the years count up
const T_P = [w_('l04', 'corpo'), w_('l04', 'casa'), w_('l04', 'pais'), w_('l04', 'estudos')].map(x => x - .12);
const CELLS = [[290, 700], [790, 700], [290, 1110], [790, 1110]], NAMES = ['corpo', 'casa', 'pais', 'estudos'];
scene('perdas', t_('l04') - LEAD, (t, sc) => {
  // the years that went by: a number in Perda, counting up
  const n = 1 + clamp(Math.floor(seg(t, t_('l04') + .3, e_('l04') - .4) * 5), 0, 4), na = eo(seg(t, sc.t0 + .1, sc.t0 + .4));
  if (na > 0) { g.save(); g.fontVariantNumeric = 'tabular-nums'; const s = '+' + n, w1 = measure(s, 120, 500, -2.4), w2 = measure(n > 1 ? ' anos' : ' ano', 64, 0, -1.3, true);
    text(s, 540 - (w1 + w2) / 2, 370, { size: 120, w: 500, track: -2.4, col: C.perda, a: na, pass: true }); text(n > 1 ? ' anos' : ' ano', 540 - (w1 + w2) / 2 + w1, 370, { size: 64, serif: true, track: -1.3, a: na, pass: true }); g.restore(); }
  CELLS.forEach(([x, y], i) => {
    const a = pop(t, T_P[i], 14, .5); if (a <= .01) return;
    const off = i < 3 ? T_P[i + 1] - .05 : e_('l04') - .2, dim = ss(seg(t, off, off + .45)), col = mix(C.ink, C.grafite, dim);
    g.save(); g.translate(x, y); g.scale(a, a); g.translate(-x, -y);
    if (i === 0) hero(x, y + 150, 330, setP(idle(3, t), { la: -1.45, lb: -1.65, ra: 1.45, rb: 1.65, head: -.05 }), { col });     // flexing
    else if (i === 1) house(x, y - 20, 270, col);
    else if (i === 2) { hero(x - 70, y + 150, 260, setP(idle(8, t), { la: -.3, lb: .1, ra: .4, rb: .1 }), { col }); hero(x + 70, y + 150, 245, setP(idle(11, t), { la: -.4, lb: .1, ra: .3, rb: .1 }), { col });
      g.save(); pen(9, col); heart(x, y - 150, 34); g.stroke(); g.restore(); }
    else gradCap(x, y - 10, 300, col);
    g.restore();
    const la = clamp(a); text(NAMES[i].toUpperCase(), x, y + 205, { size: 30, w: 600, align: 'center', track: 2.4, col: mix(C.pedra, C.grafite, dim), a: la, pass: true });
    const st = eo(seg(t, off + .1, off + .4)); if (st > 0) { const w = measure(NAMES[i].toUpperCase(), 30, 600, 2.4); g.save(); pen(6, C.perda); line(x - w / 2 - 12, y + 195, x - w / 2 - 12 + (w + 24) * st, y + 195); g.restore(); }
  });
});
T_P.forEach((x, i) => { sfx(x, 'item', { i }); sfx((i < 3 ? T_P[i + 1] - .05 : e_('l04') - .2) + .1, 'strike', { d: .3, i }); });
for (let k = 1; k < 5; k++) sfx(t_('l04') + .3 + k * (e_('l04') - .7 - t_('l04')) / 5, 'count', { k });

// ===== l05 · "E mesmo assim, você continua enrolando." — on the sofa, the thumb flicking a feed that never ends
const T_ENR = w_('l05', 'enrolando') - .1;
scene('sofa', t_('l05') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  sofa(110, 560, 1120);
  const j = hero(330, GY, 540, setP(idle(5, t), { ...PHONE_P, hy: .18, lfx: .26, rfx: .3, head: .42, lean: .08 }));
  const hp = j.aR[1]; phone(hp[0] + 14, hp[1] - 30, 64, 112, { lit: 1, lw: 7 });
  bigPhoneFeed(t, 790, 760, 300, 540, sc.t0 + .05, 1, { speed: 1250 });
  bigText(t, '*enrolando.*', 540, 330, T_ENR, 1e9, { pop: true, size: 128, pass: true });
});
for (let k = 0; k < 4; k++) sfx(t_('l05') + .1 + k * .42, 'flick', { k }); sfx(T_ENR, 'pop');

// ===================================================== (the fim. part, l06–l08, is in ad.js) =====================================================

// ===== l09 · "Mas não deixa isso continuar." — the phone turns face down and lies still
const T_FLIP = w_('l09', 'continuar') - .15;
scene('virar', t_('l09') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const u = eio(seg(t, T_FLIP, T_FLIP + .32)), down = eo(seg(t, T_FLIP + .25, T_FLIP + .5));
  const y = lerp(720, 1000, down), sx = Math.abs(Math.cos(Math.PI * u)) || .01, sy = lerp(1, .32, down);
  g.save(); g.translate(540, y); g.scale(sx, sy); g.translate(-540, -y);
  if (u < .5) phone(540, y, 380, 680, { lit: 1, lw: 12, screen: (x0, y0, w, h) => { const off = (t - sc.t0) * 900, ch = h * .4; for (let i = -1; i < 4; i++) card(540, y0 + ch * .9 + i * ch - off % ch, w * .76, ch * .84, ((i + Math.floor(off / ch)) % 4 + 4) % 4, 1, 7); } });
  else phoneBack(540, y, 380, 680, 12);
  g.restore();
  if (down > 0) { g.save(); pen(8, C.tint); line(200, 1000 + 680 * .32 / 2 + 8, 880, 1000 + 680 * .32 / 2 + 8); g.restore(); }       // the table under it
});
sfx(T_FLIP, 'turn', { d: .32 }); sfx(T_FLIP + .5, 'thud');

// ===== l10 · "A sua vida é exatamente do jeito que você decidir hoje." — he gets up off the sofa; HOJE lands on its word
const T_JEITO = w_('l10', 'do jeito') - .1, T_DEC = w_('l10', 'decidir') - .1, T_HOJE = w_('l10', 'hoje') - .08;
const SIT_P = { pf: 1, hy: .18, lfx: .26, rfx: .3, ra: .35, rb: .5, la: .2, lb: .45, head: .3, lean: .08 };
scene('hoje', t_('l10') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  sofa(110, 560, 1120);
  g.save(); g.translate(170, 1065); g.rotate(-.05); phoneBack(0, 0, 110, 60, 6); g.restore();                           // the phone, face down, on the arm
  hero(330 + 120 * eio(seg(t, T_DEC + .1, T_DEC + .7)), GY, 540, P_(sc, t));
  hud(t, 'do jeito que você decidir', 540, 380, { size: 70, serif: true, align: 'center', track: -1.4, pass: true }, T_JEITO);
  bigText(t, '*hoje.*', 540, 560, T_HOJE, 1e9, { pop: true, size: 190, pass: true });
}, t => t < T_DEC ? setP(idle(6, t), SIT_P) : setP(idle(6, t), { pf: 0, hy: 0, lfx: 0, rfx: 0, ra: .35, rb: .1, la: -.35, lb: -.1, head: -.06, lean: -.02 }));
sfx(T_DEC, 'stand', { d: .6 }); sfx(T_HOJE, 'hit', { k: 0 });

// ===== l11 · "A física diz: se você empurrar uma cama elástica pra baixo com força suficiente, do jeito que a vida te puxou pra baixo,
// a força que ela faz de volta, essa é a sua volta por cima." — he pushes the mat down; "a vida" pushes him down to the limit;
// the force back grows; on "volta por cima" the mat throws him up and out of the frame
const T_EMP = w_('l11', 'empurrar') - .1, T_FS = w_('l11', 'força suficiente') - .1, T_VIDA = w_('l11', 'do jeito') - .1, T_PUX = w_('l11', 'puxou') + .25;
const T_FV = w_('l11', 'a força que ela') - .1, T_UP = w_('l11', 'volta por cima') - .06, T_ESSA = w_('l11', 'essa') - .06;
const SAG = t => {
  if (t < T_UP) return 210 * (.38 * ss(seg(t, T_EMP, T_FS + .3)) + .62 * ss(seg(t, T_VIDA, T_PUX))) * (1 + .015 * Math.sin(t * 40) * seg(t, T_PUX, T_PUX + .2));
  const u = t - T_UP, sn = .1; if (u < sn) return 210 * (1 - ei(u / sn));
  return -70 * Math.exp(-(u - sn) * 4) * Math.sin((u - sn) * 16);
};
scene('fisica', t_('l11') - LEAD, (t, sc) => {
  label(t, 'Física', 540, 262, sc.t0 + .1, 1e9, { size: 34, col: C.mute });
  const sag = SAG(t), fy = matY(540, Math.max(0, sag));
  trampoline2D(sag);
  // him: crouching more as it sinks; then thrown up, arms up, out of the top of the frame
  const fly = t > T_UP + .08 ? 2600 * ei(seg(t, T_UP + .08, T_UP + .75)) + 900 * seg(t, T_UP + .08, T_UP + .3) : 0;
  const k = clamp(sag / 210);
  const p = fly > 0 ? setP(idle(4, t), { ra: 2.85, rb: .1, la: -2.85, lb: -.1, head: -.12, hy: 0 }) : setP(idle(4, t), { hy: .04 + .14 * k, lean: .05 * k, head: .1 + .15 * k, ra: .5 + .5 * k, rb: -.3, la: -.5 - .5 * k, lb: .3, lfx: -.05, rfx: .05 });
  hero(540, fy - fly, 400, p);
  // "a vida": three heavy arrows pressing down on him
  const va = ss(seg(t, T_VIDA, T_VIDA + .3)) * (1 - ss(seg(t, T_FV, T_FV + .35))), push = eo(seg(t, T_VIDA, T_PUX));
  if (va > .01) { [400, 540, 680].forEach((x, i) => arrow(x, 330 + 70 * push, 470 + 120 * push - (i === 1 ? 0 : 40), 16, C.ink, va));
    text('*a vida*', 540, 312 + 70 * push, { size: 60, serif: true, align: 'center', track: -1.2, a: va, pass: true }); }
  // on "empurrar": one arrow, his own push
  const pa = ss(seg(t, T_EMP, T_EMP + .25)) * (1 - ss(seg(t, T_VIDA - .1, T_VIDA + .15))); if (pa > .01) arrow(540, 380, 520 + 30 * ss(seg(t, T_EMP, T_FS)), 14, C.ink, pa);
  // the force back: two arrows rising from the mat, either side of him
  const ua = ss(seg(t, T_FV, T_FV + .3)) * (1 - seg(t, T_UP, T_UP + .2)), grow = eo(seg(t, T_FV, T_UP));
  if (ua > .01) for (const x of [330, 750]) arrow(x, matY(x, Math.max(0, sag)) - 20, matY(x, Math.max(0, sag)) - 140 - 260 * grow, 16, C.ink, ua);
  // after he is gone: the words
  hud(t, 'a sua', 540, 600, { size: 90, serif: true, align: 'center', track: -1.8, pass: true }, T_UP + .15);
  bigText(t, '*volta por cima.*', 540, 740, T_UP + .25, 1e9, { pop: true, size: 128, col: C.ganho, pass: true });
});
sfx(T_EMP, 'push', { d: T_FS + .3 - T_EMP }); sfx(T_VIDA, 'press', { d: T_PUX - T_VIDA }); sfx(T_FV, 'rise', { d: T_UP - T_FV }); sfx(T_UP, 'launch');

// ===== (no words) · the comment field: FIM is typed and sent; the field closes into a dot (the dot the ∞ takes, logo.js)
const T_COMF = e_('l11') + .25, T_KEY = T_COMF + .3, T_SENDF = T_COMF + .78, T_SHUT = T_COMF + 1.0;
scene('comenta', T_COMF, (t, sc) => {
  const ap = eo(seg(t, T_COMF, T_COMF + .25)), sh = eio(seg(t, T_SHUT, T_SHUT + .32));
  title(t, ['Comenta'], 540, 610, T_COMF + .02, T_SHUT - .15, { size: 120, align: 'center' });
  const w = lerp(760, 38, sh), h = lerp(140, 38, sh);
  g.save(); g.globalAlpha = ap; g.fillStyle = sh > .9 ? C.ink : mix(C.superficie, C.offwhite, ss(seg(sh, .55, .9))); rr(540 - w / 2, 760 - h / 2, w, h, h / 2); g.fill(); g.restore();
  if (sh < .4) {
    const a = 1 - seg(sh, 0, .4), n = clamp(Math.floor((t - T_KEY) / .13) + 1, 0, 3), sent = t > T_SENDF;
    g.save(); g.globalAlpha = a * ap; pen(7, C.mute); circle(230, 760, 40); g.stroke();
    if (sent) { g.fillStyle = C.offwhite; circle(820, 760, 44); g.fill(); g.strokeStyle = C.preto; } else { pen(8, C.grafite); circle(820, 760, 44); g.stroke(); }
    pen(8, sent ? C.preto : C.grafite); g.beginPath(); g.moveTo(800, 760); g.lineTo(842, 760); g.moveTo(824, 742); g.lineTo(842, 760); g.lineTo(824, 778); g.stroke(); g.restore();
    if (n > 0) text('FIM'.slice(0, n), 300, 787, { size: 72, w: 600, track: 1, a: a * ap, pass: true });
  }
});
[0, 1, 2].forEach(i => sfx(T_KEY + i * .13, 'key', { i })); sfx(T_SENDF, 'send'); sfx(T_SHUT, 'shut', { d: .32 });
