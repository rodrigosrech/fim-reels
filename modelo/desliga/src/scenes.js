// ===================================================== «Desliga»: the 2D film, from the cut to the fim. part and after it =====================================================
const GY = 1250;
// ---------- props ----------
function bookmark(x, y, s, fill = 0, lw = 12) {          // the save icon: a ribbon with a notch; fill 0…1 rises from the bottom
  const w = s * .62, h = s;
  const path = () => { g.beginPath(); g.moveTo(x - w / 2, y - h / 2 + w * .14); g.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + w * .14, y - h / 2); g.lineTo(x + w / 2 - w * .14, y - h / 2);
    g.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + w * .14); g.lineTo(x + w / 2, y + h / 2); g.lineTo(x, y + h / 2 - w * .42); g.lineTo(x - w / 2, y + h / 2); g.closePath(); };
  g.save(); pen(lw); glow(1); g.fillStyle = C.paper; path(); g.fill(); g.stroke(); noGlow();
  if (fill > 0) { g.save(); path(); g.clip(); g.fillStyle = C.ink; g.fillRect(x - w, y + h / 2 - h * 1.05 * fill, w * 2, h * 1.1); g.restore(); }
  g.restore();
}
function pauseIcon(x, y, s, a = 1) { if (a <= 0) return; g.save(); g.globalAlpha = a; pen(10); glow(1); g.fillStyle = C.ink; rr(x - s * .36, y - s / 2, s * .24, s, 8); g.fill(); rr(x + s * .12, y - s / 2, s * .24, s, 8); g.fill(); g.restore(); }
function bedFrame(hx, my, len, o = {}) {                // headboard at hx, mattress top at my, length len
  g.save(); pen(10); glow(.7); g.fillStyle = C.paper;
  rr(hx - 26, my - 250, 30, 250 + 150, 12); g.fill(); g.stroke();                 // headboard
  rr(hx + 4, my, len, 74, 18); g.fill(); g.stroke();                                // mattress
  line(hx + 30, my + 74, hx + 30, my + 150); line(hx + len - 20, my + 74, hx + len - 20, my + 150);   // legs
  g.beginPath(); g.ellipse(hx + 120, my - 22, 96, 28, 0, 0, TAU); g.fill(); g.stroke();             // pillow
  g.restore();
}
const LIE_P = { pf: 1, ra: .95, rb: 1.6, la: .8, lb: 1.75, head: .22, lean: 0, lfx: .02, rfx: -.02 };
// someone lying in bed with the phone over the face (the rig turned onto its back: head to the left, face up); returns the phone and head on screen
function bedFig(t, o) {
  const S = o.S ?? 560, hx = o.hx ?? 230, my = o.my ?? 1060, len = o.len ?? 720, fx = hx + 30 + S * .97, py = my - 16;
  bedFrame(hx, my, len);
  g.save(); g.translate(fx, py); g.rotate(-Math.PI / 2); const j = hero(0, 0, S, o.p ?? LIE_P); g.restore();
  const sc = q => [fx + q[1], py - q[0]];
  const hand = sc(j.aR[1]), head = sc(j.Hd);
  // the duvet, from the chest down: a black shape with a glowing edge over the body
  const x0 = fx - S * .58, x1 = hx + len + 26, top = my - S * .11;
  g.save(); pen(10); glow(.8); g.fillStyle = C.paper; g.beginPath(); g.moveTo(x0 - 10, my + 60); g.lineTo(x0 - 10, top + 30);
  g.quadraticCurveTo(x0 - 6, top, x0 + 40, top - 4); g.bezierCurveTo(x0 + S * .3, top - 10, x0 + S * .45, top + 18, fx - S * .18, top - 12);
  g.quadraticCurveTo(fx - 20, top - 26, fx + 10, top + 6); g.quadraticCurveTo(x1, top + 10, x1, my + 30); g.lineTo(x1, my + 110); g.lineTo(x0 - 10, my + 110); g.closePath(); g.fill(); g.stroke(); g.restore();
  // the phone over the face, and its light falling on the face
  let ph = null;
  if (o.phone !== false) {
    const pc = o.phoneAt ? o.phoneAt(hand) : [hand[0] - 6, hand[1] - 22], on = o.on ?? 1;
    if (on > 0) { g.save(); g.globalAlpha = .1 * on * (o.lit ?? 1); g.fillStyle = C.ink; g.beginPath(); g.moveTo(pc[0] - 58, pc[1] + 8); g.lineTo(pc[0] + 58, pc[1] + 8); g.lineTo(head[0] + 70, head[1] + 20); g.lineTo(head[0] - 80, head[1] + 10); g.closePath(); g.fill(); g.restore(); }
    g.save(); g.translate(pc[0], pc[1]); g.rotate(o.phoneRot ?? -.08); pen(8); glow(1.3 * Math.max(.2, on)); g.fillStyle = C.paper; rr(-62, -10, 124, 20, 8); g.fill(); g.stroke();
    if (on > 0) { g.globalAlpha = on; g.fillStyle = C.ink; rr(-52, 4, 104, 5, 2); g.fill(); }
    g.restore(); ph = pc;
  }
  return { ph, head, hand, j, fx, py };
}
function bigPhoneFeed(t, x, y, w, h, t0, k = 1, o = {}) {     // a big phone over the scene: the feed scrolls, a thumb flicks it
  const a = pop(t, t0, 13, .5) * k; if (a <= .01) return;
  g.save(); g.translate(x, y); g.scale(a, a); g.translate(-x, -y);
  const off = Math.max(0, t - t0) * (o.speed ?? 760), ch = h * .4;
  phone(x, y, w, h, { lit: 1, lw: 12, screen: (x0, y0) => { for (let i = -1; i < 4; i++) { const yy = y0 + ch * .9 + i * ch - off % ch; card(x, yy, w * .76, ch * .84, ((i + Math.floor(off / ch)) % 4 + 4) % 4, 1, 7); } } });
  g.restore();
  if (o.thumb !== false) thumb(x + w * .45, y + h * .5 - 70 * Math.abs(Math.sin((t - t0) * 7.6)), 180, -.5, { lw: 12 });
}
function digital(t, s, x, y, size, a = 1, o = {}) { g.save(); g.fontVariantNumeric = 'tabular-nums'; text(s, x, y, { size, w: 500, align: 'center', track: -.02 * size, a, col: o.col ?? C.ink, pass: o.pass }); g.restore(); }
function clockAt(t, h0, m0, rate, t0) { const m = Math.floor(m0 + Math.max(0, t - t0) * rate), hh = (h0 + Math.floor(m / 60)) % 24, mm = m % 60; return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); }
function moonWin(x, y, a = 1) { g.save(); g.globalAlpha = a; pen(8); glow(.6); g.strokeRect(x - 90, y - 110, 180, 220); line(x, y - 110, x, y + 110); line(x - 90, y, x + 90, y); noGlow();
  g.fillStyle = C.ink; glow(1.4); g.beginPath(); g.arc(x + 38, y - 56, 26, 0, TAU); g.fill(); g.fillStyle = C.paper; noGlow(); g.beginPath(); g.arc(x + 50, y - 64, 22, 0, TAU); g.fill(); g.restore(); }
function zz(t, x, y, t0, a = 1) {                         // "z z z" rising from the head
  for (let i = 0; i < 3; i++) { const u = ((t - t0) * .8 + i / 3) % 1; if (t < t0) continue;
    text('z', x + 30 * i + 20 * u, y - 140 * u, { size: 48 + 14 * i, serif: true, it: true, a: a * Math.sin(Math.PI * u), pass: true }); }
}
function battery(x, y, lv, a = 1) {
  g.save(); g.globalAlpha = a; pen(10); glow(.9); g.fillStyle = C.paper; rr(x - 110, y - 52, 220, 104, 18); g.fill(); g.stroke(); g.fillStyle = C.ink; rr(x + 112, y - 20, 16, 40, 5); g.fill(); noGlow();
  g.fillStyle = lv < .08 ? C.perda : C.ink; if (lv > .005) { rr(x - 94, y - 36, Math.max(10, 188 * lv), 72, 10); g.fill(); } g.restore();
}
function checkbox(x, y, s, on, a = 1) { g.save(); g.globalAlpha = a; pen(9); glow(.9); g.fillStyle = C.paper; rr(x - s / 2, y - s / 2, s, s, 12); g.fill(); g.stroke(); if (on > 0) { g.globalAlpha = a * on; pen(12); check(x, y, s * .34); g.stroke(); } g.restore(); }
function powerBtn(x, y, r, press = 0) {
  const k = 1 - .08 * press; g.save(); g.translate(x, y); g.scale(k, k); pen(12); glow(1 + press); g.fillStyle = C.paper; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
  pen(14); g.beginPath(); g.arc(0, 0, r * .45, -Math.PI / 2 + .75, -Math.PI / 2 - .75 + TAU); g.stroke(); line(0, -r * .58, 0, -r * .12); g.restore();
}
function noSign(x, y, r, a) {                             // a "not here" sign drawn over something
  if (a <= 0) return; g.save(); g.lineCap = 'round'; pen(16, C.ink);
  g.beginPath(); g.arc(x, y, r, -Math.PI * .75, -Math.PI * .75 + TAU * Math.min(1, a * 1.4)); g.stroke();
  const u = clamp(a * 1.4 - .4); if (u > 0) line(x - r * .7, y - r * .7, x - r * .7 + r * 1.4 * u, y - r * .7 + r * 1.4 * u); g.restore();
}
function gift(x, y, s, lid = 0, a = 1) {
  if (a <= .01) return; g.save(); g.translate(x, y); g.scale(a, a); pen(10); glow(1); g.fillStyle = C.paper;
  rr(-s / 2, -s * .3, s, s * .7, 12); g.fill(); g.stroke(); line(0, -s * .3, 0, s * .4);
  g.save(); g.translate(0, -s * .3 - 80 * lid); g.rotate(-.5 * lid); rr(-s * .56, -s * .2, s * 1.12, s * .2, 10); g.fill(); g.stroke(); line(0, -s * .2, 0, 0);
  g.beginPath(); g.ellipse(-s * .16, -s * .3, s * .16, s * .09, -.4, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(s * .16, -s * .3, s * .16, s * .09, .4, 0, TAU); g.stroke(); g.restore();
  g.restore();
}
function alarmClock(x, y, s, ring = 0, t = 0) {
  const sh = ring * Math.sin(t * 60) * .08; g.save(); g.translate(x, y); g.rotate(sh); pen(11); glow(1.1); g.fillStyle = C.paper;
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * s * .38, -s * .44, s * .2, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); }
  line(-s * .3, s * .46, -s * .4, s * .6); line(s * .3, s * .46, s * .4, s * .6);
  g.beginPath(); g.arc(0, 0, s * .5, 0, TAU); g.fill(); g.stroke(); pen(10); line(0, 0, 0, -s * .3); line(0, 0, s * .2, 0); g.restore();
  if (ring > 0) { g.save(); g.globalAlpha = ring; pen(8); glow(.8); for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(x, y, s * (.72 + .18 * k), sx > 0 ? -.5 : Math.PI - .5 + 0, sx > 0 ? .1 : Math.PI + .1); g.stroke(); } g.restore(); }
}
function bigText(t, s, x, y, tin, tout = 1e9, o = {}) {   // a heavy centred word that stamps in
  const a = (o.pop ? pop(t, tin, 18, .45) : eo(seg(t, tin, tin + .25))) * (1 - seg(t, tout, tout + .2)); if (a <= .01) return;
  g.save(); g.translate(x, y); const k = o.pop ? lerp(1.18, 1, clamp(a)) * a : 1; g.scale(k || .01, k || .01);
  const sz = o.size ?? 150; text(s, 0, 0, { size: sz, serif: !o.sans, w: 500, it: o.it, align: 'center', track: -.02 * sz, a: clamp(a), col: o.col ?? C.ink, pass: o.pass }); g.restore();
}

// ===== the cut · l03 "Você vai salvar, não precisa ouvir agora." — the save icon from the hook lands, fills; a pause sign next to it
const T_PAUSE3 = w_('l03', 'não precisa') - .08;
scene('save', T_CUT, (t, sc) => {
  const sh = Math.exp(-(t - T_CUT) * 14) * 18; g.translate(sh * Math.sin(t * 80), sh * Math.cos(t * 67));
  const mv = eio(seg(t, T_PAUSE3 - .25, T_PAUSE3 + .2)), bx = lerp(540, 360, mv), by = 760, s = lerp(330, 260, mv);
  bookmark(bx, by, s, 1, 14);
  g.save(); g.globalAlpha = 1 - seg(t, T_CUT, T_CUT + .5); pen(8); glow(1); circle(540, 760, 180 + 420 * eo(seg(t, T_CUT, T_CUT + .5))); g.stroke(); g.restore();
  pauseIcon(740, 760, 210 * pop(t, T_PAUSE3, 15, .45), clamp(pop(t, T_PAUSE3, 15, .45)));
  label(t, 'Salvo', bx, by + s * .5 + 90, T_CUT + .15, 1e9, { size: 34 });
});
sfx(T_CUT, 'cut'); sfx(T_PAUSE3, 'pop');

// ===== l04–l05 · in bed, scrolling; it gets later and later; he wants to sleep; he tries to put it down and it springs back
const T_DORMIR4 = w_('l04', 'quer dormir') - .1, T_TRY = w_('l05', 'não consegue') - .15, T_BACK = w_('l05', 'sair do celular') + .05;
scene('bed', t_('l04') - LEAD, (t, sc) => {
  moonWin(180, 300, 1);
  const tm = clockAt(t, 1, 47, 9, sc.t0 + .3); digital(t, tm, 860, 330, 96, 1, { pass: true });
  bigPhoneFeed(t, 540, 620, 250, 440, sc.t0 + .25, 1 - ss(seg(t, T_TRY - .2, T_TRY + .1)) + ss(seg(t, T_BACK, T_BACK + .2)), { thumb: false });
  const down = ss(seg(t, T_TRY, T_TRY + .45)) * (1 - eo(seg(t, T_BACK, T_BACK + .22)));
  const p = setP(idle(7, t), LIE_P); p.ra = lerp(.95, .25, down); p.rb = lerp(1.6, .2, down); p.la = lerp(.8, .3, down); p.lb = lerp(1.75, .2, down); p.head = lerp(.22, -.05, down);
  const B = bedFig(t, { p, my: 1080, on: 1 - .7 * down });
  zz(t, B.head[0] - 30, B.head[1] - 60, T_DORMIR4, (1 - seg(t, T_TRY + .6, T_TRY + .9)) * seg(t, T_DORMIR4, T_DORMIR4 + .2));
  // the rubber band: the phone wants to stay in the hand
  if (down > .05) { g.save(); pen(5, C.mute); g.setLineDash([10, 12]); line(B.head[0] + 40, B.head[1] - 120, B.ph[0], B.ph[1]); g.restore(); }
}, null);
sfx(t_('l04') + .2, 'pop'); for (let k = 0; k < 9; k++) { const tk = t_('l04') + .4 + k * .41; if (tk < T_TRY - .2 || tk > T_BACK + .25) sfx(tk, 'flick', { k }); }
sfx(T_DORMIR4, 'zz'); sfx(T_TRY + .05, 'stretch', { d: T_BACK - T_TRY }); sfx(T_BACK, 'boing');

// ===== l06 · "se não é o caso de agora, não escuta agora. Salva, aí depois você volta" — pause; the thumb taps save; it loops back later
const T_NAO6 = w_('l06', 'não escuta') - .1, T_SALVA6 = w_('l06', 'salva') - .08, T_DEPOIS6 = w_('l06', 'depois') - .1, T_VOLTA6 = w_('l06', 'volta') - .1;
scene('later', t_('l06') - LEAD, (t, sc) => {
  const k = 1 - .35 * eio(seg(t, T_DEPOIS6 - .1, T_DEPOIS6 + .4)), px = lerp(540, 330, eio(seg(t, T_DEPOIS6 - .1, T_DEPOIS6 + .4)));
  g.save(); g.translate(px, 760); g.scale(k, k); g.translate(-540, -760);
  phone(540, 760, 380, 680, { lit: 1, lw: 12, screen: () => { card(540, 690, 280, 380, 0, 1, 8); } });
  pauseIcon(540, 690, 120, pop(t, T_NAO6, 15, .45));
  const sv = pop(t, T_SALVA6 + .12, 16, .45); bookmark(640, 990, 90, clamp(sv), 8);
  if (t > T_SALVA6 - .35 && t < T_SALVA6 + .5) { const u = seg(t, T_SALVA6 - .35, T_SALVA6); thumb(700, 1150 - 120 * eo(u) + 40 * seg(t, T_SALVA6, T_SALVA6 + .3), 210, -.35, { lw: 12, sq: .2 * bell(t, T_SALVA6 - .05, T_SALVA6 + .15) }); }
  g.restore();
  // later: an arc leaves the phone and comes back to it
  const ar = eio(seg(t, T_DEPOIS6, T_VOLTA6 + .3));
  if (ar > 0) { g.save(); pen(10); glow(1); g.setLineDash([2, 22]); g.lineCap = 'round'; g.beginPath(); const n = Math.round(60 * ar);
    for (let i = 0; i <= n; i++) { const u = i / 60, a = Math.PI * .95 - u * Math.PI * 1.9; const x = 620 + 260 * Math.cos(a) + 120, y = 760 - 300 * Math.sin(a) * .9; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
    if (ar > .97) { g.save(); pen(10); glow(1); const x = 620 + 260 * Math.cos(-Math.PI * .95) + 120, y = 760 + 300 * Math.sin(Math.PI * .95) * .9; g.beginPath(); g.moveTo(x - 10, y - 34); g.lineTo(x - 34, y + 4); g.lineTo(x + 8, y + 22); g.stroke(); g.restore(); } }
  label(t, 'Depois', 860, 380, T_DEPOIS6 + .1, 1e9, { size: 38 });
});
sfx(T_NAO6, 'pop'); sfx(T_SALVA6, 'tap'); sfx(T_SALVA6 + .12, 'save'); sfx(T_DEPOIS6, 'whoosh', { d: T_VOLTA6 + .3 - T_DEPOIS6 }); sfx(T_VOLTA6 + .3, 'pop');

// ===== l07 · "Então, eu vou esperar vocês tomarem a decisão." — he waits, foot tapping; an hourglass; the silent beat ticks
const T_DEC = w_('l07', 'decisão') - .05, T_SL = t_('l08') - LEAD;
scene('wait', t_('l07') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const p = setP(idle(17, t), { pf: 1, head: .12, ra: .22, rb: 1.75, la: .12, lb: 1.85, lean: -.03 });          // arms folded
  p.rfy = .03 * Math.max(0, Math.sin((t - sc.t0) * 12)); hero(330, GY, 560, p);
  // the hourglass: it turns over, the sand runs
  const fl = eio(seg(t, sc.t0 + .1, sc.t0 + .55)), sand = seg(t, sc.t0 + .5, T_SL + .1);
  g.save(); g.translate(760, 800); g.rotate(Math.PI * (1 - fl)); pen(11); glow(1); g.fillStyle = C.paper;
  line(-120, -200, 120, -200); line(-120, 200, 120, 200);
  g.beginPath(); g.moveTo(-100, -200); g.quadraticCurveTo(-100, -40, -10, 0); g.quadraticCurveTo(-100, 40, -100, 200); g.lineTo(100, 200); g.quadraticCurveTo(100, 40, 10, 0); g.quadraticCurveTo(100, -40, 100, -200); g.closePath(); g.fill(); g.stroke(); noGlow();
  if (fl > .98) { g.fillStyle = C.ink; const top = 140 * (1 - sand), bot = 140 * sand;
    g.beginPath(); g.moveTo(-80 * (top / 140), -20 - top); g.lineTo(80 * (top / 140), -20 - top); g.lineTo(0, -12); g.closePath(); if (top > 2) g.fill();
    g.beginPath(); g.moveTo(-84, 188); g.lineTo(84, 188); g.lineTo(0, 188 - bot); g.closePath(); if (bot > 2) g.fill(); line(0, -8, 0, 188 - bot); }
  g.restore();
  label(t, 'A decisão é *sua.*', 540, 320, T_DEC - 1.0, 1e9, { size: 76, serif: true });
});
for (let k = 0; sc_tick(k) < T_SL - .05; k++) sfx(sc_tick(k), 'tick', { k });
function sc_tick(k) { return t_('l07') + .2 + k * .32; }

// ===== l08–l09 · "Agora sim … se liga. Se liga." / "Por que você está fazendo isso com a sua vida?" — back in bed, closer; two jolts; why?
const T_SL1 = w_('l08', 'se liga') - .04, T_SL2 = w_('l08', 'se liga', 1) - .04, T_WHY = t_('l09') - .05;
scene('seliga', T_SL, (t, sc) => {
  const jolt = Math.exp(-Math.max(0, t - T_SL1) * 16) * (t > T_SL1 ? 1 : 0) + Math.exp(-Math.max(0, t - T_SL2) * 16) * (t > T_SL2 ? 1.3 : 0);
  g.translate(22 * jolt * Math.sin(t * 90), 16 * jolt * Math.cos(t * 71));
  const z = 1 + .12 * eio(seg(t, sc.t0, T_SL1)); g.translate(540, 1000); g.scale(z, z); g.translate(-540, -1000);
  digital(t, clockAt(t, 2, 58, 6, sc.t0), 820, 330, 96, 1, { pass: true });
  moonWin(170, 320);
  const p = setP(idle(9, t), LIE_P); p.head += .25 * jolt;
  const B = bedFig(t, { p, my: 1080 });
  g.save(); g.globalAlpha = .35 * jolt; g.fillStyle = C.ink; g.fillRect(-100, -100, 1300, 2200); g.restore();
  bigText(t, 'Se *liga.*', 540, 610, T_SL1, T_WHY - .1, { pop: true, size: 170, pass: true });
  bigText(t, 'Por *quê?*', 540, 610, T_WHY, 1e9, { pop: true, size: 170, pass: true });
});
sfx(T_SL1, 'hit'); sfx(T_SL2, 'hit', { k: 1 }); sfx(T_WHY, 'pop');

// ===== l10–l11 · tomorrow: the alarm at 07:00, the sun; he sits on the edge of the bed; the battery: sono · cansado · um lixo
const T_AMANHA = w_('l10', 'amanhã') - .1, T_ARR = w_('l10', 'arrependido') - .1;
const T_B = [w_('l11', 'com sono'), w_('l11', 'cansado'), w_('l11', 'um lixo')].map(x => x - .08);
scene('morning', t_('l10') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  // the window: the sun comes up
  const su = eo(seg(t, sc.t0, sc.t0 + 1.2)); g.save(); pen(8); glow(.6); g.strokeRect(80, 230, 240, 290); line(200, 230, 200, 520); line(80, 375, 320, 375); g.beginPath(); g.rect(80, 230, 240, 290); g.clip();
  g.fillStyle = C.ink; glow(1.6); g.beginPath(); g.arc(200, 560 - 200 * su, 60, 0, TAU); g.fill(); g.restore();
  alarmClock(830, 1060, 150, (t > sc.t0 + .2 && t < T_B[0] - .2) ? 1 : 0, t); digital(t, '07:00', 830, 900, 64, 1, { pass: true });
  // the bed behind, him sitting on its edge, slumped
  g.save(); pen(10); glow(.6); g.fillStyle = C.paper; rr(150, 1060, 560, 70, 16); g.fill(); g.stroke(); line(170, 1130, 170, GY); line(690, 1130, 690, GY); g.restore();
  const slump = seg(t, T_B[0], T_B[2] + .5);
  const p = setP(idle(23, t), { pf: 1, hy: .22, lean: .1 + .25 * slump, head: .25 + .45 * slump, ra: .25, rb: .5, la: .15, lb: .45, lfx: .26, rfx: .3, bend: .02 + .04 * slump });
  const j = hero(430, GY, 560, p);
  label(t, 'Amanhã', 540, 300, T_AMANHA, 1e9, { size: 38 });
  if (t > T_ARR) { const a = ss(seg(t, T_ARR, T_ARR + .3)); g.save(); g.globalAlpha = a; pen(6); glow(.6); g.beginPath(); g.moveTo(j.Hd[0] + 50, j.Hd[1] - 60); g.quadraticCurveTo(j.Hd[0] + 66, j.Hd[1] - 30, j.Hd[0] + 50, j.Hd[1] - 18); g.quadraticCurveTo(j.Hd[0] + 34, j.Hd[1] - 30, j.Hd[0] + 50, j.Hd[1] - 60); g.stroke(); g.restore(); }
  // the battery over his head
  const lv = t < T_B[0] ? .55 : t < T_B[1] ? lerp(.55, .3, eo(seg(t, T_B[0], T_B[0] + .3))) : t < T_B[2] ? lerp(.3, .12, eo(seg(t, T_B[1], T_B[1] + .3))) : lerp(.12, .02, eo(seg(t, T_B[2], T_B[2] + .3)));
  const ba = ss(seg(t, T_B[0] - .4, T_B[0] - .1)), blink = t > T_B[2] + .3 ? .55 + .45 * Math.cos((t - T_B[2]) * 12) : 1;
  battery(540, 640, lv, ba * blink);
  ['com sono', 'cansado', 'um lixo'].forEach((s, i) => { const a = pop(t, T_B[i], 15, .45) * (i < 2 ? 1 - seg(t, T_B[i + 1] - .05, T_B[i + 1] + .1) : 1); if (a > .01) text(s, 540, 505, { size: 84, serif: true, it: true, track: -1.7, align: 'center', a: clamp(a), col: i === 2 ? C.perda : C.ink, pass: true }); });
});
sfx(t_('l10') + .1, 'alarm', { d: T_B[0] - .3 - t_('l10') }); sfx(T_ARR, 'pop'); T_B.forEach((x, i) => sfx(x, 'batt', { i }));

// ===== l12 · "se sentindo uma pessoa incompetente, de não conseguir fazer uma tarefa simples, que é o quê? Largar o celular e dormir." — one item, never ticked
const T_INC = w_('l12', 'incompetente') - .1, T_TAR = w_('l12', 'tarefa simples') - .1, T_LARG = w_('l12', 'largar') - .08;
scene('task', t_('l12') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const sh = 1 - .3 * eio(seg(t, T_INC, T_INC + .5));
  hero(200, GY, 560 * sh, setP(idle(31, t), { pf: 1, head: .35, lean: .08, ra: .3, rb: .35, la: .2, lb: .3, flip: 0 }));
  const ca = pop(t, T_TAR, 13, .5); if (ca > .01) {
    g.save(); g.translate(640, 760); g.scale(ca, ca); pen(11); glow(1); g.fillStyle = C.paper; rr(-300, -330, 600, 660, 36); g.fill(); g.stroke(); line(-220, -200, 220, -200); g.restore(); }
  label(t, 'Tarefa simples', 640, 520, T_TAR + .03, 1e9, { size: 34 });
  const ia = ss(seg(t, T_LARG - .7, T_LARG - .4));
  checkbox(440, 700, 90, 0, ia * (t > T_LARG + .6 ? .5 + .5 * Math.cos((t - T_LARG) * 9) : 1));
  hud(t, 'largar o celular', 520, 690, { size: 46, w: 500, track: -.5 }, T_LARG - .7); hud(t, 'e dormir', 520, 752, { size: 46, w: 500, track: -.5 }, T_LARG - .25);   // on "que é o quê?": the answer
  if (t > T_TAR) for (let i = 0; i < 3; i++) { const a = ss(seg(t, T_LARG + .3 + i * .1, T_LARG + .6 + i * .1)); g.save(); g.globalAlpha = a * .5; pen(8, C.tint); rr(380, 860 + i * 90, 400, 34, 17); g.stroke(); g.restore(); }
});
sfx(T_INC, 'shrink'); sfx(T_TAR, 'pop'); sfx(T_LARG, 'write');

// ===== l13 · "É muito difícil desligar e dormir? Não é, né?" — one press: the button, then sleep
const T_DES13 = w_('l13', 'desligar') - .06, T_DOR13 = w_('l13', 'dormir') - .06, T_NE = w_('l13', 'não é') - .05;
scene('easy', T_DES13 - .4, (t, sc) => {                     // the task card stays through "É muito difícil"
  const pr = bell(t, T_DES13 - .05, T_DES13 + .2), off = seg(t, T_DES13, T_DES13 + .15);
  powerBtn(540, 700, 190, pr);
  if (t < T_DES13 + .25) { const u = seg(t, sc.t0, T_DES13); thumb(640, 1000 - 120 * eo(u), 230, -.4, { lw: 12, sq: .25 * pr }); }
  const ma = pop(t, T_DOR13, 15, .45); if (ma > .01) { g.save(); g.translate(540, 700); g.scale(ma, ma); g.fillStyle = C.ink; glow(1.6); g.beginPath(); g.arc(250, -230, 60, 0, TAU); g.fill(); noGlow(); g.fillStyle = C.paper; g.beginPath(); g.arc(276, -250, 52, 0, TAU); g.fill(); g.restore(); zz(t, 760, 450, T_DOR13 + .1, ma); }
  bigText(t, 'Não é, *né?*', 540, 1080, T_NE, 1e9, { pop: true, size: 130, pass: true });
  if (off > 0) { g.save(); g.globalAlpha = .07 * (1 - seg(t, T_DES13 + .15, T_DES13 + .6)); g.fillStyle = C.ink; g.fillRect(0, 0, 1080, 1920); g.restore(); }
});
sfx(T_DES13, 'click'); sfx(T_DOR13, 'zz'); sfx(T_NE, 'pop');

// ===== l14 · "Não devia nem estar deitado na cama com ele, você não devia nem ter sentado com o celular na mão, deitado na cama…" — "no" over each
const T_N1 = w_('l14', 'deitado na cama') - .05, T_N2 = w_('l14', 'sentado') - .1, T_N3 = w_('l14', 'deitado na cama', 1) - .05;
scene('inbed', t_('l14') - LEAD, (t, sc) => {
  // first: the bed with the phone on the pillow (no one in it)
  const a1 = 1 - ss(seg(t, T_N2 - .3, T_N2 - .05));
  if (a1 > 0) { g.save(); g.globalAlpha = a1; bedFrame(170, 1000, 760); g.save(); g.translate(300, 960); g.rotate(-.1); phone(0, 0, 90, 150, { lit: 1, lw: 8 }); g.restore(); noSign(300, 960, 140, seg(t, T_N1, T_N1 + .4)); g.restore(); }
  if (t > T_N2 - .3) {
    const k2 = ss(seg(t, T_N2 - .3, T_N2 - .05)), lying = ss(seg(t, T_N3 - .35, T_N3 - .05));
    g.save(); g.globalAlpha = k2;
    if (lying < 1) { g.save(); g.globalAlpha = k2 * (1 - lying); pen(10); glow(.6); g.fillStyle = C.paper; rr(150, 1060, 600, 70, 16); g.fill(); g.stroke(); line(170, 1130, 170, GY); line(730, 1130, 730, GY); pen(6, C.tint); line(-40, GY, 1120, GY);
      const j = hero(430, GY, 560, setP(idle(5, t), { ...PHONE_P, hy: .22, lfx: .26, rfx: .3 })); const hp = j.aR[1]; phone(hp[0] + 16, hp[1] - 34, 70, 124, { lit: 1, lw: 7 });
      noSign(hp[0] + 16, hp[1] - 34, 120, seg(t, T_N2 + .1, T_N2 + .5)); g.restore(); }
    if (lying > 0) { g.save(); g.globalAlpha = k2 * lying; const B = bedFig(t, { p: setP(idle(9, t), LIE_P), my: 1060 }); noSign(B.ph[0], B.ph[1] + 30, 130, seg(t, T_N3, T_N3 + .4)); g.restore(); }
    g.restore();
  }
});
sfx(T_N1, 'cross'); sfx(T_N2 + .1, 'cross'); sfx(T_N3, 'cross');

// ===================================================== (the fim. part, l15–l17, is in ad.js) =====================================================

// ===== l18 · "Então você pode se fazer um favor. Não é me fazer: se fazer um favor." — a gift: not for me (crossed), for you (ticked)
const T_FAV = w_('l18', 'favor') - .1, T_ME = w_('l18', 'me fazer') - .08, T_SE = w_('l18', 'se fazer', 1) - .08;
scene('favor', t_('l18') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const toHim = eio(seg(t, T_SE, T_SE + .5));
  const gx = lerp(620, 420, toHim), gy = lerp(720, 940, toHim);
  const p = setP(idle(3, t), { pf: 1, head: .05, ra: lerp(.56, 1.25, toHim), rb: lerp(-.24, 1.0, toHim), la: lerp(-.56, 1.1, toHim), lb: lerp(.24, 1.1, toHim) });
  hero(300, GY, 560, p);
  gift(gx, gy, lerp(260, 200, toHim), 0, pop(t, T_FAV, 13, .5));
  const ma = ss(seg(t, T_ME, T_ME + .25)); if (ma > 0) { hud(t, 'pra mim', 830, 420, { size: 64, serif: true, align: 'center', track: -1.3, col: C.mute }, T_ME); const u = seg(t, T_ME + .3, T_ME + .55); if (u > 0) { g.save(); pen(7, C.mute); line(725, 400, 725 + 210 * u, 400); g.restore(); } }
  hud(t, 'pra *você*', 830, 530, { size: 76, serif: true, align: 'center', track: -1.5, col: C.ink }, T_ME);   // the two choices; "se fazer" underlines this one
  { const u = eio(seg(t, T_SE, T_SE + .3)); if (u > 0) { g.save(); pen(7, C.ink); line(830 - 140 * u, 566, 830 + 140 * u, 566); g.restore(); } }
});
sfx(T_FAV, 'gift'); sfx(T_ME + .3, 'cross'); sfx(T_SE, 'whoosh', { d: .5 }); sfx(T_SE + .45, 'pop');

// ===== l19 · "Desliga isso aqui, nem precisa acabar de ouvir o que eu tô falando." — this very video, unfinished; the screen goes off
const T_OFF19 = w_('l19', 'falando') + .15;                        // the thumb is on the button from "desliga"; it presses as the line ends
scene('off', t_('l19') - LEAD, (t, sc) => {
  const off = seg(t, T_OFF19, T_OFF19 + .3);
  phone(540, 760, 400, 720, { lit: 1 - off, lw: 12, screen: (x0, y0, w, h) => {
    if (off >= 1) return; g.save(); const sy = 1 - eio(off) * .98; g.translate(540, 760); g.scale(1, sy); g.translate(-540, -760);
    g.globalAlpha = 1; const j = hero(540, 880, 300, setP(idle(2, t), { pf: 0, ra: .9, rb: .6, la: -.56, lb: .24 }), { lwk: .7 });
    pen(7); line(400, 1040, 680, 1040); g.fillStyle = C.ink; rr(400, 1030, 280 * .62, 20, 10); g.fill(); g.beginPath(); g.arc(400 + 280 * .62, 1040, 16, 0, TAU); g.fill();
    g.restore(); } });
  if (off > 0 && off < 1) { g.save(); g.globalAlpha = 1 - off; pen(8); glow(2); line(380, 760, 700, 760); g.restore(); }
  if (t < T_OFF19 + .4) { const u = seg(t, T_OFF19 - .25, T_OFF19); thumb(985 - 22 * eo(u), 664 + 6 * Math.sin(t * 3), 200, -1.35, { lw: 12, sq: .2 * bell(t, T_OFF19 - .1, T_OFF19 + .15) }); g.save(); pen(12); glow(1); g.fillStyle = C.paper; rr(752 - 20 * eo(u), 560, 40, 120, 16); g.fill(); g.stroke(); g.restore(); }
  label(t, 'nem precisa *acabar.*', 540, 1262, T_OFF19 + .1, 1e9, { size: 64, serif: true });
});
sfx(T_OFF19, 'off');

// ===== l20 · "Desliga isso aqui agora, toma vergonha na cara, bota seu despertador, vê aí a hora que você precisa acordar, tá?" — the alarm is set
const T_VERG = w_('l20', 'vergonha') - .1, T_DESP = w_('l20', 'despertador') - .1, T_HORA = w_('l20', 'a hora') - .1;
scene('alarm', t_('l20') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  const p = setP(idle(12, t), { pf: 1, hy: .22, lean: .05, head: .25, ra: 1.0, rb: 1.3, la: .8, lb: 1.5, lfx: .26, rfx: .3 });
  g.save(); pen(10); glow(.6); g.fillStyle = C.paper; rr(80, 1060, 470, 70, 16); g.fill(); g.stroke(); line(100, 1130, 100, GY); line(530, 1130, 530, GY); g.restore();
  const j = hero(330, GY, 540, p);
  if (t > T_VERG) { const a = ss(seg(t, T_VERG, T_VERG + .2)) * (1 - seg(t, T_DESP, T_DESP + .3)); g.save(); g.globalAlpha = a; pen(5, C.mute); for (let i = 0; i < 3; i++) line(j.Hd[0] + 4 + i * 14, j.Hd[1] + 18, j.Hd[0] + 14 + i * 14, j.Hd[1] + 6); g.restore(); }
  // the phone, big: the alarm screen; the time rolls to 07:00, the switch goes on
  const pa = pop(t, T_DESP - .1, 13, .5); if (pa > .01) {
    g.save(); g.translate(780, 700); g.scale(pa, pa); g.translate(-780, -700);
    phone(780, 700, 360, 640, { lit: 1, lw: 12, screen: () => {
      const r = eio(seg(t, T_HORA, T_HORA + .6)), hh = Math.round(lerp(5, 7, r));
      digital(t, String(hh).padStart(2, '0') + ':00', 780, 690, 96, 1, { pass: true });
      const on = eio(seg(t, T_HORA + .7, T_HORA + .9)); g.save(); pen(8); glow(.8); rr(700, 800, 160, 70, 35); g.stroke(); g.fillStyle = C.ink; g.beginPath(); g.arc(735 + 90 * on, 835, 24, 0, TAU); g.fill(); g.restore();
      alarmClock(780, 520, 90, 0, t); } });
    g.restore();
  }
  label(t, 'Despertador', 780, 300, T_DESP, 1e9, { size: 34 });
});
sfx(T_VERG, 'pop'); sfx(T_DESP - .1, 'pop'); sfx(T_HORA, 'roll', { d: .6 }); sfx(T_HORA + .75, 'set');

// ===== l21 · "Calcula aí seu tempo de sono … pelo menos umas 7, 8 horas … pra conseguir viver, fazer as suas coisas" — 23:00 → 07:00 on a dial; the day's things light up
const T_CALC = t_('l21') + .1, T_SETE = w_('l21', 'sete') - .08, T_OITO = w_('l21', 'oito') - .08, T_VIVER = w_('l21', 'viver') - .1, T_COISAS = w_('l21', 'suas coisas') - .1;
scene('hours', t_('l21') - LEAD, (t, sc) => {
  const R = 250, cx = 540, cy = 640, sw = eio(seg(t, T_CALC, T_OITO + .2)), ang = h => -Math.PI / 2 + h / 12 * TAU;
  g.save(); pen(10); glow(1); g.fillStyle = C.paper; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill(); g.stroke();
  for (let h = 0; h < 12; h++) { const a = ang(h); pen(h % 3 ? 5 : 9); line(cx + Math.cos(a) * (R - 30), cy + Math.sin(a) * (R - 30), cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8)); } g.restore();
  if (sw > 0) { const h1 = lerp(11, 11 + (t < T_OITO ? 7 * seg(t, T_CALC, T_SETE + .2) : lerp(7, 8, seg(t, T_OITO, T_OITO + .2))), clamp(sw * 4)); g.save(); g.lineCap = 'round'; pen(26, C.ink); g.beginPath(); g.arc(cx, cy, R + 40, ang(11), ang(h1)); g.stroke(); g.restore();
  }
  const hn = t < T_SETE ? null : t < T_OITO ? '7 h' : '8 h';
  if (hn) { g.save(); g.fontVariantNumeric = 'tabular-nums'; bigText(t, hn, cx, cy + 44, t < T_OITO ? T_SETE : T_OITO, 1e9, { pop: true, size: 136, sans: true, col: C.ganho, pass: true }); g.restore(); }
  hud(t, '23:00', cx - 300, cy - 300, { size: 40, w: 500, align: 'center', col: C.mute }, T_CALC + .2, 1e9, 10); hud(t, '07:00', cx + 300, cy - 300, { size: 40, w: 500, align: 'center', col: C.mute }, T_SETE, 1e9, 10);
  label(t, 'Tempo de sono', cx, cy + R + 110, T_CALC + .2, 1e9, { size: 34, col: C.mute });
  // the day's things: work, study, run, people (they light up on "viver… fazer as suas coisas")
  [[180, 0], [400, 1], [680, 2], [900, 3]].forEach(([x, k], i) => { const a = pop(t, T_VIVER + i * .22, 15, .45); if (a <= .01) return; g.save(); g.translate(x, 1180); g.scale(a, a); pen(9); glow(1); g.fillStyle = C.paper;
    if (k === 0) { rr(-60, -40, 120, 86, 12); g.fill(); g.stroke(); rr(-24, -62, 48, 24, 8); g.stroke(); }
    else if (k === 1) { g.beginPath(); g.moveTo(-64, -40); g.lineTo(0, -26); g.lineTo(64, -40); g.lineTo(64, 44); g.lineTo(0, 58); g.lineTo(-64, 44); g.closePath(); g.fill(); g.stroke(); line(0, -26, 0, 58); }
    else if (k === 2) { heart(0, 4, 56); g.stroke(); }
    else { circle(-28, -24, 22); g.stroke(); circle(28, -24, 22); g.stroke(); g.beginPath(); g.arc(-28, 46, 40, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(28, 46, 40, Math.PI, 0); g.stroke(); }
    g.restore(); });
});
sfx(T_CALC, 'sweep', { d: T_OITO + .2 - T_CALC }); sfx(T_SETE, 'pop'); sfx(T_OITO, 'pop', { k: 1 }); for (let i = 0; i < 4; i++) sfx(T_VIVER + i * .22, 'pop', { k: 2 + i });

// ===== l22 · "Então se faça esse favor aí." — the gift, in his hands, opens a little: light
const T_FAV22 = w_('l22', 'favor') - .1;
scene('favor2', t_('l22') - LEAD, (t, sc) => {
  pen(6, C.tint); line(-40, GY, 1120, GY);
  hero(360, GY, 600, setP(idle(4, t), { pf: 1, head: .45, ra: .8, rb: .75, la: .7, lb: .85 }));
  const lid = eo(seg(t, T_FAV22, T_FAV22 + .4)); gift(590, 1010, 220, lid, 1);
  if (lid > 0) { g.save(); g.globalAlpha = .4 * lid; g.fillStyle = C.ink; g.beginPath(); g.moveTo(500, 930); g.lineTo(680, 930); g.lineTo(800, 480); g.lineTo(380, 480); g.closePath(); g.fill(); g.restore(); }
});
sfx(T_FAV22, 'gift', { k: 1 });

// ===== l23 · "Se você ainda tá vendo isso aqui, você continua errando." — still in bed at 03:40, still scrolling
const T_ERR = w_('l23', 'continua') - .08;
scene('still', t_('l23') - LEAD, (t, sc) => {
  digital(t, clockAt(t, 3, 40, 2, sc.t0), 820, 330, 96, 1, { pass: true }); moonWin(170, 320);
  bedFig(t, { p: setP(idle(9, t), LIE_P), my: 1080 });
  bigText(t, 'Ainda *aqui?*', 540, 620, sc.t0 + .15, T_ERR - .05, { pop: true, size: 140, pass: true });
  bigText(t, '*Errando.*', 540, 620, T_ERR, 1e9, { pop: true, size: 170, col: C.perda, pass: true });
});
sfx(sc_still(), 'pop'); sfx(T_ERR, 'hit', { k: 2 });
function sc_still() { return t_('l23') - LEAD + .15; }

// ===== l24 · "Comenta FIM e desliga. O que você tá fazendo aqui ainda? Vai. Tchau." — FIM typed, sent; then the phone goes off: a line, a dot
const T_FIM24 = w_('l24', 'fim') - .12, T_DES24 = w_('l24', 'desliga') - .05, T_VAI = w_('l24', 'vai') - .05, T_TCHAU = w_('l24', 'tchau') - .05;
const T_DOT = e_('l24') + .05;
scene('bye', t_('l24') - LEAD, (t, sc) => {
  const off = seg(t, T_TCHAU, T_TCHAU + .35), cr = eio(seg(t, T_TCHAU, T_TCHAU + .2)), dt = eio(seg(t, T_TCHAU + .2, T_TCHAU + .4));
  if (off < 1) {
    g.save(); g.translate(540, 760); g.scale(1 - .96 * dt, 1 - .985 * cr); g.translate(-540, -760);
    phone(540, 760, 420, 760, { lit: 1, lw: 12, screen: () => {
      g.fillStyle = C.superficie; rr(370, 980, 340, 80, 40); g.fill(); text('FIM', 412, 1035, { size: 44, w: 600, a: ss(seg(t, T_FIM24, T_FIM24 + .2)), pass: true });
      const sent = pop(t, T_DES24 - .2, 15, .45); if (sent > .01) { g.save(); g.translate(540, 720); g.scale(sent, sent); g.fillStyle = C.offwhite; rr(-150, -60, 300, 120, 40); g.fill(); g.restore(); text('FIM', 540, 740, { size: 56, w: 600, align: 'center', col: C.preto, a: clamp(sent), pass: true }); }
      if (t > T_VAI) bigText(t, '*Vai.*', 540, 520, T_VAI, 1e9, { pop: true, size: 130, pass: true });
    } });
    g.restore();
  }
  if (t > T_TCHAU) { g.save(); pen(8); glow(2.5); g.globalAlpha = 1; if (dt < 1) line(540 - 190 * (1 - dt), 760, 540 + 190 * (1 - dt), 760); g.restore(); if (dt >= 1) dot(540, 760, 19); }
  label(t, 'Comenta', 540, 300, T_FIM24 - .1, T_TCHAU, { size: 38 });
});
sfx(T_FIM24, 'type'); sfx(T_DES24 - .2, 'send'); sfx(T_VAI, 'pop'); sfx(T_TCHAU, 'off', { k: 1 });
