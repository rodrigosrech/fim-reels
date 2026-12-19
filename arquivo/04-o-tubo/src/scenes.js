// ===================================================== the coil (2D): a clear tube, 1.5 turns; in at the bottom, out at the top, pointing back =====================================================
// geometry: the entry stub from the left at the bottom of the loop, 1.5 turns drifting right (P px per radian), the exit stub bending toward `to`
function coilGeo(cx, cy, R, o = {}) {
  const P = o.P ?? 9, turns = o.turns ?? 1.5, inL = o.inL ?? 170, outL = o.outL ?? 150, pts = [];
  for (let i = 0; i <= 10; i++) pts.push([cx - inL + inL * i / 10, cy + R]);
  const N = Math.round(150 * turns), iTurn = pts.length - 1 + 150;
  for (let i = 1; i <= N; i++) { const th = i / N * turns * TAU; pts.push([cx + R * Math.sin(th) + P * th, cy + R * Math.cos(th)]); }
  // the exit: straight on along the top until clear of the loop, then a bend down toward `to`
  const E = pts[pts.length - 1], to = o.to ?? [E[0] - 300, E[1]], S1 = [cx - R - (o.clear ?? 40), E[1]];
  for (let i = 1; i <= 16; i++) pts.push([lerp(E[0], S1[0], i / 16), E[1]]);
  const Q = [S1[0] - 60, S1[1]], d = V.norm(V.sub(to, Q)), B2 = [Q[0] + d[0] * outL, Q[1] + d[1] * outL];
  for (let i = 1; i <= 14; i++) { const u = i / 14, s = 1 - u; pts.push([s * s * S1[0] + 2 * s * u * Q[0] + u * u * B2[0], s * s * S1[1] + 2 * s * u * Q[1] + u * u * B2[1]]); }
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, L: cum[cum.length - 1], iTurn, sIn: cum[10], sTurn: cum[iTurn], cx, cy, R, P, end: pts[pts.length - 1], dir: d, tw: o.tw ?? 26 };
}
// a point and heading at arc length s
function coilAt(G, s) {
  s = clamp(s, 0, G.L); let lo = 0, hi = G.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (G.cum[m] <= s) lo = m; else hi = m; }
  const A = G.pts[lo], B = G.pts[hi], u = (s - G.cum[lo]) / Math.max(1e-6, G.cum[hi] - G.cum[lo]);
  return { p: [lerp(A[0], B[0], u), lerp(A[1], B[1], u)], ang: Math.atan2(B[1] - A[1], B[0] - A[0]) };
}
// the tube: a hollow glowing pipe (an ink stroke, a black core); the second turn drawn over the first; a lab stand under the loop.
// o.draw ∈ [0, 1]: drawn up to that share of its length; o.a: opacity
function coil(G, o = {}) {
  const a = o.a ?? 1; if (a <= 0) return;
  g.save(); g.globalAlpha *= a;
  if (!o.noStand) {
    const sx = G.cx + G.P * Math.PI, sy = G.cy + G.R + G.tw, gy = o.gy ?? GY;
    pen(10, C.mute); glow(.5); line(sx, sy, sx, gy); line(sx - 90, gy, sx + 90, gy); noGlow();
  }
  const n = Math.round((G.pts.length - 1) * (o.draw ?? 1));
  const strokePart = (i0, i1) => {
    if (i1 <= i0) return; g.beginPath(); g.moveTo(...G.pts[i0]); for (let i = i0 + 1; i <= i1; i++) g.lineTo(...G.pts[i]);
    g.lineCap = 'butt'; g.lineJoin = 'round';
    g.strokeStyle = C.ink; g.lineWidth = 2 * G.tw + 9; glow(.9); g.stroke(); noGlow();
    g.strokeStyle = C.paper; g.lineWidth = 2 * G.tw - 9; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.stroke();
  };
  strokePart(0, Math.min(n, G.iTurn + 2)); strokePart(G.iTurn, n);
  // the two open ends: thin ellipses across the tube
  for (const i of [0, n]) {
    if (n < 2) continue; const j = Math.max(1, Math.min(G.pts.length - 1, i === 0 ? 1 : i)), A = G.pts[j - 1], B = G.pts[j], q = Math.atan2(B[1] - A[1], B[0] - A[0]);
    g.save(); g.translate(...G.pts[i]); g.rotate(q); pen(6); glow(.8); g.beginPath(); g.ellipse(0, 0, G.tw * .28, G.tw + 4, 0, 0, TAU); g.stroke(); g.restore();
  }
  g.restore();
}
// a bullet inside or out of the tube at arc length s (beyond L: flying on along the exit direction)
function bulletAt(G, s, size = 26, a = 1) {
  if (a <= 0) return null;
  let p, ang; if (s <= G.L) ({ p, ang } = coilAt(G, s)); else { p = [G.end[0] + G.dir[0] * (s - G.L), G.end[1] + G.dir[1] * (s - G.L)]; ang = Math.atan2(G.dir[1], G.dir[0]); }
  g.save(); g.globalAlpha *= a; bulletSide(p[0], p[1], size, ang); g.restore(); return p;
}
// a position on the first full turn (the shots that circle for years), u in laps (wrapped)
const lapS = (G, u) => G.sIn + ((u % 1) + 1) % 1 * (G.sTurn - G.sIn);
// the gun in his right hand, along the forearm (forearm angle a + b; π/2 = pointing right)
const gunIn = (j, p, s = 118, extra = 0) => { const hd = j.aR[1]; return gun(hd[0] - 4, hd[1] + 6, s, -.04 + (Math.PI / 2 - (p.ra + p.rb)) + extra); };

const GY = 1250, SHX = 190, SHS = 560;
const SHOOT_P = { pf: 1, ra: 1.57, rb: 0, la: 1.38, lb: .22, head: .08, lean: -.04, lfx: -.08, rfx: .12 };
const J0 = joints({ x: SHX, gy: GY, S: SHS }, setP(rest(), SHOOT_P));
const M0 = (() => { const hd = J0.aR[1], ang = -.04 + (Math.PI / 2 - (SHOOT_P.ra + SHOOT_P.rb)), s = 118, x = hd[0] - 4, y = hd[1] + 6;
  return [x + Math.cos(ang) * s * 1.02 + Math.sin(ang) * s * .28, y + Math.sin(ang) * s * 1.02 - Math.cos(ang) * s * .28]; })();
const CR = 200, CCX = 700, CCY = M0[1] - CR;
const COIL = coilGeo(CCX, CCY, CR, { P: 9, inL: CCX - M0[0] - 40, outL: 150, to: [J0.Sh[0] + 10, J0.Sh[1] - 20] });

// ===================================================== the cut: the same set-up, now drawn =====================================================
// ===== (after the graze) + l02 · "Mas não é a bala que te machuca." — the bullet drops behind him and rolls; he looks at it; it is nothing
const T_TINK = T_CUT + .55, T_LOOKB = w_('l02', 'bala') - .25;
scene('cut', T_CUT, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  coil(COIL);
  const p = P_(sc, t), j = hero(SHX, GY, SHS, p);
  gunIn(j, p);
  // the graze: a flash on the shoulder, fading; a small scratch stays
  const fl = 1 - seg(t, T_CUT, T_CUT + .45); burst(j.Sh[0] + 6, j.Sh[1] - 14, 16, 16 + 60 * eo(seg(t, T_CUT, T_CUT + .25)), 9, fl, .3);
  g.save(); pen(5, C.mute); for (let k = 0; k < 3; k++) line(j.Sh[0] - 14 + k * 10, j.Sh[1] - 22 - k * 3, j.Sh[0] - 4 + k * 10, j.Sh[1] - 34 - k * 3); g.restore();
  // the bullet: on past him, down to the floor, a bounce, a roll; then it lies there
  const u = seg(t, T_CUT, T_TINK), x0 = j.Sh[0] - 20, y0 = j.Sh[1] - 26;
  let bx, by, ang;
  if (t < T_TINK) { bx = lerp(x0, 120, u); by = lerp(y0, GY - 12, u * u); ang = Math.PI + .9 * u; }
  else { const v = seg(t, T_TINK, T_TINK + 1.1), b = Math.abs(Math.sin(Math.PI * seg(t, T_TINK, T_TINK + .3))) * (1 - seg(t, T_TINK, T_TINK + .3)) * 40; bx = 120 - 70 * eo(v); by = GY - 12 - b; ang = Math.PI + .9 + 9 * eo(v); }
  bulletSide(bx, by, 24, ang);
}, t => {
  const p = setP(rest(), SHOOT_P);
  const fl = popS(t - T_CUT, 9, .35);                                              // the flinch: shoulder back, head away
  setP(p, { lean: -.04 - .09 * Math.max(0, fl) * (1 - seg(t, T_CUT + .6, T_CUT + 1.2)), head: .08 - .25 * seg(t, T_CUT, T_CUT + .2) * (1 - seg(t, T_CUT + .5, T_CUT + 1)) });
  const lower = eio(seg(t, T_CUT + .9, T_CUT + 1.9)); setP(p, { ra: lerp(1.57, .5, lower), rb: lerp(0, .15, lower), la: lerp(1.38, -.3, lower), lb: lerp(.22, .3, lower) });
  if (t > T_LOOKB) setP(p, { head: .55 * eio(seg(t, T_LOOKB, T_LOOKB + .5)), lean: .06 });     // he looks down at it
  return p;
});
sfx(T_CUT, 'cut'); sfx(T_TINK, 'tink'); sfx(T_TINK + .3, 'tink', { small: 1 });

// ===== l03 · "O que machuca de verdade é saber exatamente o que fazer e mesmo assim fazer o contrário." — the sign says one way; he walks the other
const T_SIGN = w_('l03', 'saber') - .15, T_TURN = w_('l03', 'contrário') - .35;
function arrowSign(x, y, w, h, s, a) {
  if (a <= 0) return; g.save(); g.translate(x, y); g.scale(a, a); pen(10); glow(.9); g.fillStyle = C.paper;
  g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2 - h * .45, -h / 2); g.lineTo(w / 2, 0); g.lineTo(w / 2 - h * .45, h / 2); g.lineTo(-w / 2, h / 2); g.closePath(); g.fill(); g.stroke(); g.restore();
  text(s, x - h * .2, y + 18, { size: 52, w: 600, align: 'center', a: clamp(a) });
}
const X_KNOW = 400;
scene('know', t_('l03') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const sa = pop(t, T_SIGN, 13, .5);
  pen(12); glow(.7); if (sa > .01) line(600, GY, 600, GY - 760 * clamp(sa)); noGlow();
  arrowSign(640, GY - 690, 470, 120, 'o que fazer', sa);
  const st = seg(t, T_TURN + .25, T_TURN + 3.2);
  hero(X_KNOW - 760 * st, GY, 520, P_(sc, t), { flip: t > T_TURN + .12 });
}, t => {
  if (t > T_TURN + .25) return walkPose((t - T_TURN) * 8.5, 1);
  return setP(idle(31, t), { pf: 1, head: -.3 * seg(t, T_SIGN, T_SIGN + .4) });
});
sfx(T_SIGN, 'pop'); sfx(T_TURN + .1, 'turn'); for (let k = 0; k < 7; k++) sfx(T_TURN + .4 + k * .37, 'step', { i: k });

// ===== l04 · "Você sabe que devia estudar. Você rola o feed." — the books wait under the lamp; he scrolls
const T_BOOK = w_('l04', 'estudar') - .2, T_ROLA = p_('l04', 0) - .05;
function books(x, y, a) {
  if (a <= 0) return; g.save(); g.globalAlpha *= a; pen(9); glow(.8); g.fillStyle = C.paper;
  [[0, 0, 220, 46], [12, -46, 196, 44], [-6, -90, 210, 42]].forEach(([dx, dy, w, h]) => { rr(x + dx - w / 2, y + dy - h, w, h, 8); g.fill(); g.stroke(); });
  g.beginPath(); g.moveTo(x - 120, y - 150); g.quadraticCurveTo(x - 60, y - 175, x, y - 150); g.quadraticCurveTo(x + 60, y - 175, x + 120, y - 150); g.lineTo(x + 120, y - 135); g.lineTo(x - 120, y - 135); g.closePath(); g.fill(); g.stroke();
  g.restore();
}
function lamp(x, y, on, a = 1) {
  if (a <= 0) return; g.save(); g.globalAlpha *= a;
  if (on > 0) { g.save(); g.globalAlpha *= .16 * on; g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(x - 30, y - 250); g.lineTo(x + 30, y - 250); g.lineTo(x + 170, y); g.lineTo(x - 190, y); g.closePath(); g.fill(); g.restore(); }
  pen(9); glow(.8); line(x + 120, y, x + 120, y - 230); line(x + 120, y - 230, x + 20, y - 260); g.fillStyle = C.paper;
  g.beginPath(); g.moveTo(x - 50, y - 230); g.lineTo(x + 40, y - 290); g.lineTo(x + 70, y - 250); g.closePath(); g.fill(); g.stroke(); line(x + 60, y, x + 180, y);
  g.restore();
}
scene('study', t_('l04') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  // the desk with the books and the lamp (right); the lamp goes out when he starts to scroll
  const ba = pop(t, T_BOOK, 13, .5), dim = 1 - .7 * ss(seg(t, T_ROLA, T_ROLA + .8));
  g.save(); g.globalAlpha = dim; pen(10); glow(.7); line(600, 900, 1040, 900); line(640, 900, 640, GY); line(1000, 900, 1000, GY); noGlow();
  lamp(900, 900, 1 - seg(t, T_ROLA, T_ROLA + .8)); books(760, 900, ba); g.restore();
  label(t, 'ESTUDAR', 790, 600, T_BOOK, 1e9, { size: 34, track: 8, col: C.mute });
  // him, on the floor with the phone (left); a big phone over him: the feed runs
  const p = P_(sc, t), j = hero(250, GY, 470, p);
  const hp = j.aR[1]; phone(hp[0] + 16, hp[1] - 34, 70, 124, { lit: 1, lw: 7 });
  const fa = pop(t, T_ROLA, 13, .5);
  if (fa > .01) {
    g.save(); g.translate(300, 560); g.scale(fa, fa); g.translate(-300, -560);
    const off = Math.max(0, t - T_ROLA) * 820;
    phone(300, 560, 300, 520, { lit: 1, lw: 12, screen: (x0, y0, w, h) => { for (let i = -1; i < 4; i++) { const y = y0 + 150 + i * 210 - off % 210; card(300, y, 230, 180, ((i + Math.floor(off / 210)) % 4 + 4) % 4, 1, 7); } } });
    g.restore();
    thumb(430, 830 - 60 * Math.abs(Math.sin((t - T_ROLA) * 7.6)), 190, -.5, { lw: 12 });
  }
}, t => setP(idle(41, t), { pf: 1, hy: .2, lean: .18, head: .32, ra: 1.15, rb: 1.1, la: .9, lb: 1.2, lfx: .22, rfx: .3, lfy: 0, rfy: 0 }));
sfx(T_BOOK, 'book'); sfx(T_ROLA, 'pop'); for (let k = 0; k < 5; k++) sfx(T_ROLA + .25 + k * .41, 'flick', { k });

// ===== l05 · "Você sabe que devia ir embora. Você fica." — the door is open, he stands and takes a step; then he sits back down; the door swings shut
const T_DOOR = w_('l05', 'ir embora') - .3, T_FICA = p_('l05', 0) - .05;
function door(x, y, w, h, open, light) {
  if (light > 0) { g.save(); g.globalAlpha = .12 * light; g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w * open, y - h); g.lineTo(x - 260 * open, y + 40); g.lineTo(x - 520 * open, y + 40); g.closePath(); g.fill(); g.restore(); }
  pen(12); glow(.8); g.strokeRect(x - 14, y - h - 14, w + 28, h + 14); noGlow();
  if (light > 0) { g.save(); g.globalAlpha = .3 * light; g.fillStyle = '#FFFFFF'; g.fillRect(x, y - h, w * open, h); g.restore(); }
  const lw2 = w * (1 - open * .82); g.save(); pen(10); glow(.8); g.fillStyle = C.paper; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + lw2, y - h + 30 * open); g.lineTo(x + lw2, y - 30 * open); g.lineTo(x, y); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = C.ink; circle(x + lw2 - 26 * (1 - open * .6), y - h / 2, 9); g.fill(); g.restore();
}
function chair(x, y) { g.save(); pen(10); glow(.7); line(x - 70, y - 380, x - 70, y); line(x - 70, y - 110, x + 80, y - 110); line(x + 80, y - 110, x + 80, y); g.restore(); }
scene('leave', t_('l05') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const op = 1 - ss(seg(t, T_FICA + .5, T_FICA + 1.3));
  door(780, GY, 220, 600, .9 * op, op);
  label(t, 'SAÍDA', 890, GY - 660, T_DOOR, 1e9, { size: 34, track: 8, col: C.mute });
  chair(300, GY);
  hero(lerp(330, 470, eio(seg(t, T_DOOR, T_DOOR + .7))) - 140 * eio(seg(t, T_FICA, T_FICA + .5)), GY, 520, P_(sc, t));
}, t => {
  const p = setP(idle(51, t), { pf: 1, head: -.05, hy: .17, lean: .05, ra: .35, rb: .9, la: .2, lb: .9, lfx: .24, rfx: .3 });          // sitting
  const up = seg(t, T_DOOR - .2, T_DOOR + .1) * (1 - seg(t, T_FICA, T_FICA + .4));
  if (up > 0) { const w = walkPose((t - T_DOOR) * 8, .8); for (const k of KEYS) p[k] = lerp(p[k], w[k], up); }
  return p;
});
sfx(T_DOOR, 'door'); sfx(T_DOOR + .15, 'step', { i: 0 }); sfx(T_DOOR + .5, 'step', { i: 1 }); sfx(T_FICA + .4, 'sit'); sfx(T_FICA + 1.25, 'doorclose');

// ===== l06 · "Você sabe que devia começar. Você espera a segunda-feira." — the "começar" box stays empty; the calendar flips to Monday… and on
const T_COM6 = w_('l06', 'começar') - .2, T_WAIT = p_('l06', 0) - .05, T_SEG = w_('l06', 'segunda') - .1, T_END6 = t_('l07') - LEAD;
const DIAS = ['QUI', 'SEX', 'SÁB', 'DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM', 'SEG'];
const T_ON6 = e_('l06') - .05;                                      // Monday holds until the line ends, then the days keep going
const dayAt = t => t < T_SEG ? Math.min(4, Math.floor(seg(t, T_WAIT + .2, T_SEG) * 4 + 1e-6)) : t < T_ON6 ? 4 : Math.min(DIAS.length - 1, 5 + Math.floor((t - T_ON6) / .2));
scene('monday', t_('l06') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const ca = pop(t, T_COM6, 13, .5);
  if (ca > .01) { g.save(); g.translate(300, 470); g.scale(ca, ca); pen(10); glow(.8); g.fillStyle = C.paper; rr(-200, -70, 400, 140, 26); g.fill(); g.stroke(); rr(-160, -30, 60, 60, 12); g.stroke(); g.restore();
    text('começar', 230, 486, { size: 52, w: 600, a: clamp(ca), id: 'começar' }); }
  const pa = pop(t, T_WAIT, 13, .5);
  if (pa > .01) {
    const k = dayAt(t);
    g.save(); g.translate(770, 520); g.scale(pa, pa); pen(10); glow(.8); g.fillStyle = C.paper; rr(-170, -170, 340, 360, 30); g.fill(); g.stroke(); line(-170, -80, 170, -80);
    for (const rx of [-90, 0, 90]) { g.fillStyle = C.paper; circle(rx, -170, 14); g.fill(); g.stroke(); } g.restore();
    text(DIAS[k], 770, 640, { size: 110, w: 800, align: 'center', a: clamp(pa), id: 'dia', pass: true });
    if (k === 4 && t >= T_SEG) { const ra = pop(t, T_SEG, 15, .5); if (ra > .01) { g.save(); pen(8); glow(1); g.beginPath(); g.ellipse(770, 600, 150 * ra, 90 * ra, -.08, 0, TAU); g.stroke(); g.restore(); } }
  }
  chair(430, GY);
  hero(470, GY, 500, P_(sc, t));
}, t => setP(idle(61, t), { pf: 1, hy: .17, lean: .03, head: -.25, ra: .35, rb: .9, la: .2, lb: .9, lfx: .24, rfx: .3, rfy: Math.max(0, Math.sin(t * 9)) * .03 }));
sfx(T_COM6, 'pop'); sfx(T_WAIT, 'pop', { small: 1 });
(() => { let last = 0; for (let t = T_WAIT; t < T_END6; t += 1 / 120) { const k = dayAt(t); if (k !== last) { sfx(t, k === 4 ? 'flipseg' : 'flip', { k }); last = k; } } })();
sfx(T_SEG, 'ring');

// ===== l07 · "E cada 'depois' é mais um tiro dentro do tubo." — three shots, each one a "depois", into the tube; they stay in, going round
const T_SH = [w_('l07', 'cada') - .1, w_('l07', 'depois') + .15, w_('l07', 'tiro') - .05];
const FLY = .45, VTUBE = 700;                                       // seconds from the muzzle to the coil's mouth; speed inside (px/s)
function circling(t, t0) {                                          // arc length of a shot that stays in the tube: the entry stub, then laps of the first turn
  const a = t - t0 - FLY; if (a < 0) return null; const s = a * VTUBE;
  return s < COIL.sIn ? s : lapS(COIL, (s - COIL.sIn) / (COIL.sTurn - COIL.sIn));
}
scene('shots', t_('l07') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  coil(COIL);
  const p = P_(sc, t), j = hero(SHX, GY, SHS, p);
  const rec = Math.max(...T_SH.map(t0 => bell(t, t0, t0 + .3)));
  const M = gunIn(j, p, 118, -.12 * rec);
  T_SH.forEach((t0, i) => {
    if (t < t0) return;
    burst(M[0] + 26, M[1], 16, 16 + 60 * eo(seg(t, t0, t0 + .18)), 9, 1 - seg(t, t0, t0 + .3), .2);
    const a = t - t0;
    if (a < FLY) { const x = lerp(M[0] + 30, COIL.pts[0][0], a / FLY); bulletSide(x, M[1], 26); }
    else { const s = circling(t, t0); if (s !== null) bulletAt(COIL, s, 26); }
    if (i === T_SH.length - 1 || t < T_SH[i + 1]) hud(t, 'depois', M[0] - 30, M[1] - 96, { size: 50, w: 600, align: 'center', pass: true }, t0 + .02, i === T_SH.length - 1 ? t0 + .9 : T_SH[i + 1] - .05, 8);
  });
}, t => setP(rest(), SHOOT_P));
T_SH.forEach((t0, i) => { sfx(t0, 'shot', { i }); sfx(t0 + FLY, 'loop', { i }); });

// ===== l08 · "Psicólogos mediram isso." — a clipboard: a chart draws itself
const T_CLIP = t_('l08') - .05;
scene('psych', t_('l08') - LEAD, (t, sc) => {
  const a = pop(t, T_CLIP, 13, .5); if (a <= .01) return;
  g.save(); g.translate(540, 780); g.scale(a, a); pen(12); glow(.9); g.fillStyle = C.paper; rr(-260, -340, 520, 680, 34); g.fill(); g.stroke();
  g.fillStyle = C.paper; rr(-110, -380, 220, 90, 24); g.fill(); g.stroke(); noGlow();
  const d = seg(t, T_CLIP + .3, T_CLIP + 1.1); pen(9);
  [[-150, .5], [-50, .8], [50, .45], [150, .9]].forEach(([x, h], i) => { const v = ss(seg(d, i * .2, i * .2 + .4)); if (v > 0) line(x, 220, x, 220 - 360 * h * v); });
  pen(7, C.mute); line(-210, 236, 210, 236);
  g.restore();
  label(t, 'PSICÓLOGOS', 540, 330, T_CLIP + .1, 1e9, { size: 34, track: 8 });
});
sfx(T_CLIP, 'pop'); for (let i = 0; i < 4; i++) sfx(T_CLIP + .3 + i * .2, 'tick', { i });

// ===== l09 · "Quase metade das pessoas que planejavam agir nunca agiu." — 16 people with a plan; on "agir" some go; 7 stay where they were
const T_PLAN = w_('l09', 'planejavam') - .15, T_GO9 = w_('l09', 'agir') - .1, T_NUNCA = p_('l09', 1) - .05;
const PPL = (() => { const r = mulberry(9), o = []; for (let row = 0; row < 2; row++) for (let c = 0; c < 8; c++) o.push({ row, c, x: 110 + c * 118 + row * 52, gy: 930 + row * 280, stay: false, d: r() * .45 }); return o; })();
(() => { const r = mulberry(5), idx = PPL.map((_, i) => i).sort(() => r() - .5).slice(0, 7); idx.forEach(i => PPL[i].stay = true); })();
function note(x, y, s, a, droop = 0) { if (a <= 0) return; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(droop * .5); pen(5); glow(.6); g.fillStyle = C.paper; rr(-s / 2, -s * .65, s, s * 1.3, 6); g.fill(); g.stroke(); pen(3.5, C.mute); for (let k = 0; k < 3; k++) line(-s * .3, -s * .3 + k * s * .3, s * .3, -s * .3 + k * s * .3); g.restore(); }
scene('half', t_('l09') - LEAD, (t, sc) => {
  PPL.forEach((e, i) => {
    const t0 = T_GO9 + e.d, go = e.stay ? 0 : seg(t, t0, t0 + 2.4), x = e.x + 950 * ei(go);
    const dim = e.stay ? ss(seg(t, T_NUNCA, T_NUNCA + .5)) : 0;
    const still = setP(idle(i + 70, t, 1.2), { pf: 0, head: .25 * dim, lean: .05 * dim });
    const p = e.stay ? still : blendP(still, walkPose((t - t0) * 10 + i, .9), ss(seg(t, t0 - .15, t0 + .15)));
    g.save(); g.globalAlpha = 1 - .55 * dim; hero(x, e.gy, 200, p); note(x + 34, e.gy - 230, 34, pop(t, T_PLAN + i * .03, 15, .45), dim); g.restore();
  });
  hud(t, 'quase metade', 540, 420, { size: 72, w: 800, align: 'center', track: 1 }, T_GO9 - .25, 1e9, 10);
});
sfx(T_PLAN, 'notes'); sfx(T_GO9, 'go'); sfx(T_NUNCA, 'stay');

// ===== l10 + l11 · "Os tiros não te acertam hoje." "Eles ficam girando em silêncio por anos." — many shots lap the tube; he is fine; the years go by
const T_HOJE = w_('l10', 'hoje') - .15, T_ANOS = t_('l11') - .05, T_ANOS1 = e_('l11') + .3;
const HX = 190, HGY = GY + 60, HS = 400;
const J1 = joints({ x: HX, gy: HGY, S: HS }, setP(rest(), { pf: 1 }));
const BIG = coilGeo(610, 640, 250, { P: 11, inL: 200, outL: 130, tw: 30, to: [J1.Sh[0], J1.Sh[1] + 30] });
// the laps: a phase that speeds up by half over the years (integrated, so the bullets never jump)
const lapPh = t => { const D = T_ANOS1 - T_ANOS, a = Math.max(0, Math.min(t, T_ANOS1) - T_ANOS); return t + .5 * (a * a / (2 * D) + Math.max(0, t - T_ANOS1)); };
const NB = 9, LAPS = [...Array(NB)].map((_, i) => ({ u0: i / NB + .03 * Math.sin(i * 7), v: .3 + .05 * ((i * 5) % 3) }));
const lapOf = (b, t) => lapS(BIG, b.u0 + b.v * lapPh(t));
scene('circle', t_('l10') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, HGY, 1120, HGY);
  coil(BIG, { gy: HGY });
  LAPS.forEach(b => bulletAt(BIG, lapOf(b, t), 24));
  hero(HX, HGY, HS, P_(sc, t));
  label(t, 'HOJE', HX, 880, t_('l10') + .1, T_ANOS - .1, { size: 34, track: 8, col: C.mute });
  const ya = eo(seg(t, T_ANOS, T_ANOS + .35));
  if (ya > 0) { const y = Math.min(2026, 2019 + Math.floor(seg(t, T_ANOS + .2, T_ANOS1 - .3) * 7.999)); text(String(y), 540, 290, { size: 120, w: 800, align: 'center', track: -2, a: ya, id: 'ano', pass: true }); }
}, t => {
  const age = seg(t, T_ANOS, T_ANOS1);                                                // he slumps a little over the years
  return setP(idle(101, t), { pf: 1, head: .05 + .35 * age, lean: .02 + .14 * age, bend: .03 * age, ra: .3, rb: .3, la: .2, lb: .3 });
});
sfx(T_HOJE, 'pop', { small: 1 }); for (let k = 1; k <= 7; k++) sfx(lerp(T_ANOS + .2, T_ANOS1 - .3, k / 8), 'year', { k });

// ===== l12 · "E aí voltam todos de uma vez, em forma de: 'eu podia ter'." — they all come out at once and hit him; he goes down; the words
const T_OUT = w_('l12', 'voltam') - .2, T_HIT12 = w_('l12', 'vez') + .05, T_PODIA = p_('l12', 1) - .1;
const S_HIT = BIG.L + Math.hypot(J1.Sh[0] - BIG.end[0], J1.Sh[1] + 30 - BIG.end[1]) - 20;
scene('back', t_('l12') - LEAD, (t, sc) => {
  const sh = t > T_HIT12 ? 16 * Math.exp(-(t - T_HIT12) * 6) * Math.sin((t - T_HIT12) * 60) : 0; g.translate(sh, sh * .4);
  pen(6, C.tint); line(-40, HGY, 1120, HGY);
  coil(BIG, { gy: HGY, a: 1 - ss(seg(t, T_HIT12 + .3, T_HIT12 + 1)) });
  const p = P_(sc, t), j = hero(HX, HGY, HS, p);
  // until T_OUT they keep lapping; then each one runs on through the last half turn and out, straight at him, all arriving together
  LAPS.forEach((b, i) => {
    const s0 = lapOf(b, T_OUT), tA = T_HIT12 + i * .035;
    if (t < T_OUT) { bulletAt(BIG, lapOf(b, t), 24); return; }
    if (t >= tA) return;
    const u = seg(t, T_OUT, tA); bulletAt(BIG, s0 + (S_HIT - s0) * (.35 * u + .65 * u * u), 24);
  });
  if (t > T_HIT12) { const ha = 1 - seg(t, T_HIT12, T_HIT12 + .5); burst(j.Sh[0], j.Sh[1] - 10, 30, 30 + 170 * eo(seg(t, T_HIT12, T_HIT12 + .3)), 14, ha, .1); }
  const TW = measure('EU PODIA', 130, 800, -2);
  title(t, ['EU PODIA', 'TER'], 540 - TW / 2, 330, T_PODIA, 1e9, { size: 130 });
}, t => {
  const p = setP(idle(121, t), { pf: 1, head: .4, lean: .16, bend: .03, ra: .3, rb: .3, la: .2, lb: .3 });
  const down = eio(seg(t, T_HIT12, T_HIT12 + .45));                                 // knocked to his knees
  return setP(p, { hy: .22 * down, lean: .16 + .26 * down, head: .4 + .22 * down, ra: lerp(.3, .5, down), rb: lerp(.3, .2, down), la: lerp(.2, .8, down), lb: lerp(.3, 1.1, down), lfx: .12 * down, rfx: -.18 * down });
});
sfx(T_OUT, 'swarm', { d: T_HIT12 - T_OUT }); sfx(T_HIT12, 'hit'); sfx(T_PODIA, 'podia');

// ===== l13 · "E só volta porque foi você que atirou." — on his knees; the gun is still in his hand; it lights up
const T_GUN = w_('l13', 'você') - .15;
const KNEEL = { pf: 1, hy: .22, lean: .36, head: .5, bend: .03, ra: .75, rb: .8, la: .8, lb: 1.1, lfx: .12, rfx: -.18 };
scene('fired', t_('l13') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const p = P_(sc, t), j = hero(520, GY, 760, p);
  const ga = ss(seg(t, T_GUN, T_GUN + .4));
  const M = gunIn(j, p, 150);
  if (ga > 0) { const c = [(j.aR[1][0] + M[0]) / 2, (j.aR[1][1] + M[1]) / 2]; g.save(); g.globalAlpha = ga * .9; pen(6); glow(1.6); circle(c[0], c[1], 150 + 8 * Math.sin(t * 5)); g.stroke(); g.restore(); }
}, t => setP(idle(131, t), KNEEL));
sfx(T_GUN, 'glint');

// ===== l14 · "Então para de atirar no tubo e começa 2027 da forma certa." — he lets the gun fall and stands up; the tube is gone; 2026 turns 2027
const T_DROP = w_('l14', 'para') - .1, T_UP = T_DROP + .7, T_YR = w_('l14', 'começa') - .15, T_ROLL = w_('l14', 'sete') - .3;
scene('stop', t_('l14') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const op = seg(t, T_DROP + .3, T_DROP + 1.2);
  coil(COIL, { a: 1 - op, draw: 1 - .5 * eo(op) });
  const p = P_(sc, t), j = hero(SHX + 40, GY, SHS, p);
  // the gun: falls from his hand to the floor and lies there
  const hd = j.aR[1], f = seg(t, T_DROP, T_DROP + .4);
  if (t < T_DROP) gunIn(j, p);
  else { const a0 = -.04 + (Math.PI / 2 - (KNEEL.ra + KNEEL.rb)); gun(lerp(hd[0], hd[0] + 70, f), lerp(hd[1] + 6, GY - 22, f * f), 118, lerp(a0, .02, f) + (f < 1 ? 0 : .03 * Math.exp(-(t - T_DROP - .4) * 9) * Math.sin((t - T_DROP) * 50))); }
  // the year
  const a = eo(seg(t, T_YR, T_YR + .4)), dy = 18 * (1 - eo(seg(t, T_YR, T_YR + .45))), base = 440 + dy, size = 220;
  if (a > 0) {
    const w202 = text('202', 300, base, { size, w: 800, track: -6, a, id: '2027' });
    const roll = eio(seg(t, T_ROLL, T_ROLL + .4));
    g.save(); g.beginPath(); g.rect(300 + w202 - 10, base - size * .85, size * .75, size * .95); g.clip();
    text('6', 300 + w202, base - roll * size * .98, { size, w: 800, track: -6, a, pass: true });
    text('7', 300 + w202, base + (1 - roll) * size * .98, { size, w: 800, track: -6, a, pass: true });
    g.restore();
  }
}, t => {
  const p = setP(idle(141, t), KNEEL);
  const up = eio(seg(t, T_UP, T_UP + .9));
  return setP(p, { hy: lerp(.22, 0, up), lean: lerp(.36, -.02, up), head: lerp(.5, -.05, up), ra: lerp(.75, .5, up), rb: lerp(.8, -.25, up), la: lerp(.8, -.45, up), lb: lerp(1.1, .25, up), lfx: lerp(.12, 0, up), rfx: lerp(-.18, 0, up) });
});
sfx(T_DROP + .4, 'clank'); sfx(T_UP, 'rise', { d: .9 }); sfx(T_DROP + .3, 'crack', { d: .9 }); sfx(T_YR, 'pop'); sfx(T_ROLL, 'roll');
