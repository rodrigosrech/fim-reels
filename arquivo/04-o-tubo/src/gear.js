
// ===================================================== gear: the gun, the bullet, the sword, the target =====================================================
// a pistol in profile pointing right; (x, y) = the hand on the grip. Returns the muzzle (screen coordinates, no rotation)
function gun(x, y, s, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang); pen(Math.max(6, s * .07)); glow(.9); g.fillStyle = C.paper;
  rr(-s * .28, -s * .44, s * 1.3, s * .32, s * .07); g.fill(); g.stroke();                                  // slide and barrel
  g.beginPath(); g.moveTo(-s * .2, -s * .12); g.lineTo(s * .18, -s * .12); g.lineTo(s * .06, s * .55); g.lineTo(-s * .3, s * .5); g.closePath(); g.fill(); g.stroke();   // grip
  g.beginPath(); g.arc(s * .32, -s * .06, s * .15, 0, Math.PI * .95); g.stroke();                       // trigger guard
  g.restore();
  return [x + Math.cos(ang) * s * 1.02 - Math.sin(ang) * -s * .28, y + Math.sin(ang) * s * 1.02 + Math.cos(ang) * -s * .28];
}
// the bullet seen from the side, pointing right (x, y = its middle)
function bulletSide(x, y, s, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang); pen(Math.max(4, s * .1)); glow(1.1); g.fillStyle = C.paper;
  g.beginPath(); g.moveTo(-s, -s * .34); g.lineTo(s * .1, -s * .34); g.quadraticCurveTo(s * .86, -s * .3, s, 0); g.quadraticCurveTo(s * .86, s * .3, s * .1, s * .34); g.lineTo(-s, s * .34); g.closePath(); g.fill(); g.stroke();
  g.lineWidth *= .7; line(-s * .5, -s * .34, -s * .5, s * .34);
  g.restore();
}
// the bullet seen from behind (flying away from us, into the screen); split: the two halves, sep px apart
function bulletBack(x, y, r, split = 0, sep = 0, a = 1) {
  if (a <= 0 || r <= .5) return;
  g.save(); g.globalAlpha *= a; pen(Math.max(3, r * .12)); glow(1.1); g.fillStyle = C.paper;
  if (!split) { circle(x, y, r); g.fill(); g.stroke(); g.lineWidth *= .7; circle(x, y, r * .55); g.stroke(); }
  else for (const sd of [-1, 1]) {
    const cx = x + sd * sep;
    g.beginPath(); g.arc(cx, y, r, Math.PI / 2, Math.PI * 1.5, sd > 0); g.closePath(); g.fill(); g.stroke();
  }
  g.restore();
}
// a straight sword standing on its point's opposite end: vertical, tip up; (x, yb) = the bottom of the pommel. o.edge: seen edge-on (a thin line)
function sword(x, yb, L, o = {}) {
  const bw = o.edge ? L * .016 : L * .056, a = o.a ?? 1; if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.translate(x, yb); g.rotate(o.ang || 0); pen(Math.max(5, L * .011)); glow(1); g.fillStyle = C.paper;
  rr(-L * .022, -L * .2, L * .044, L * .17, L * .015); g.fill(); g.stroke();                                // grip
  circle(0, -L * .025, L * .03); g.fill(); g.stroke();                                                         // pommel
  rr(o.edge ? -L * .03 : -L * .12, -L * .245, o.edge ? L * .06 : L * .24, L * .045, L * .02); g.fill(); g.stroke();   // guard
  g.beginPath(); g.moveTo(-bw / 2, -L * .245); g.lineTo(-bw / 2, -L * .9); g.lineTo(0, -L); g.lineTo(bw / 2, -L * .9); g.lineTo(bw / 2, -L * .245); g.closePath(); g.fill(); g.stroke();
  if (!o.edge) { pen(Math.max(3, L * .005), C.mute); line(0, -L * .27, 0, -L * .88); }
  g.restore();
}
// the sword's stand: a small block it is clamped in
function swordStand(x, y, a = 1) { if (a <= 0) return; g.save(); g.globalAlpha *= a; pen(10); glow(.8); g.fillStyle = C.paper; g.beginPath(); g.moveTo(x - 110, y); g.lineTo(x - 70, y - 70); g.lineTo(x + 70, y - 70); g.lineTo(x + 110, y); g.closePath(); g.fill(); g.stroke(); g.restore(); }
// the target, face on: five rings; the centre is the innermost disc
function target(x, y, r, o = {}) {
  const a = o.a ?? 1; if (a <= 0 || r <= 1) return;
  g.save(); g.globalAlpha *= a; const col = o.dim ? C.tint : C.ink;
  pen(o.lw ?? Math.max(4, r * .026), col); if (!o.dim) glow(o.glow ?? .7); g.fillStyle = C.paper;
  circle(x, y, r); g.fill(); g.stroke(); noGlow();
  for (let k = 1; k < 5; k++) { circle(x, y, r * (1 - k * .19)); g.stroke(); }
  g.restore();
}
// the target from the side, on a stand: a narrow ellipse
function targetSide(x, y, r, gy) {
  g.save(); pen(10); glow(.8); g.fillStyle = C.paper;
  line(x - 40, y + r * .6, x - 70, gy); line(x + 20, y + r * .6, x + 50, gy);
  g.beginPath(); g.ellipse(x, y, r * .2, r, 0, 0, TAU); g.fill(); g.stroke();
  pen(5, C.mute); for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(x, y, r * .2 * (1 - k * .19), r * (1 - k * .19), 0, 0, TAU); g.stroke(); }
  g.restore();
}
// a bullet hole: dark, with a torn white rim
function hole(x, y, s, a = 1, seed = 1) {
  if (a <= 0) return; const r = mulberry(seed);
  g.save(); g.globalAlpha *= a; g.fillStyle = '#000'; pen(Math.max(3, s * .16)); glow(.9);
  g.beginPath(); for (let i = 0; i <= 14; i++) { const q = i / 14 * TAU, k = 1 + .28 * (r() - .5) * (i % 14 ? 1 : 0); i ? g.lineTo(x + Math.cos(q) * s * k, y + Math.sin(q) * s * k) : g.moveTo(x + Math.cos(q) * s, y + Math.sin(q) * s); }
  g.closePath(); g.fill(); g.stroke(); g.restore();
}
// a burst of short lines (impact, flash): white, never the accent
function burst(x, y, r0, r1, n, a, rot = 0) {
  if (a <= 0) return; g.save(); g.globalAlpha *= a; pen(7); glow(1.2);
  for (let i = 0; i < n; i++) { const q = rot + i / n * TAU; line(x + Math.cos(q) * r0, y + Math.sin(q) * r0, x + Math.cos(q) * r1, y + Math.sin(q) * r1); }
  g.restore();
}
// half of him: the figure clipped to one side of its centre line (side −1 left, +1 right), moved by off, scaled about the chest
function halfHero(x, gy, S, p, side, off = [0, 0], k = 1, a = 1) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; const cy = gy - S * .62;
  g.translate(off[0], off[1]); g.translate(x, cy); g.scale(k, k); g.translate(-x, -cy);
  g.beginPath(); if (side < 0) g.rect(x - 3000, -3000, 3000, 9000); else g.rect(x, -3000, 3000, 9000); g.clip();
  const j = hero(x, gy, S, p); g.restore(); return j;
}
// a little cloud (a thought, a worry): bumps around an ellipse
function cloud(x, y, w, h, a = 1, lw = 9) {
  if (a <= 0) return; g.save(); g.globalAlpha *= a; pen(lw); glow(.8); g.fillStyle = C.paper; g.beginPath();
  for (let i = 0; i <= 160; i++) { const q = i / 160 * TAU, k = 1 + .08 * Math.abs(Math.sin(q * 5)); const px = x + Math.cos(q) * w * k, py = y + Math.sin(q) * h * k; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.closePath(); g.fill(); g.stroke(); g.restore();
}
// a bell (a notification); badge: a small white circle with a number
function bellIcon(x, y, s, a = 1, swing = 0) {
  if (a <= 0) return; g.save(); g.globalAlpha *= a; g.translate(x, y - s * .9); g.rotate(swing); g.translate(0, s * .9);
  pen(Math.max(5, s * .08)); glow(1); g.fillStyle = C.paper;
  g.beginPath(); g.moveTo(-s * .75, s * .45); g.quadraticCurveTo(-s * .55, s * .2, -s * .55, -s * .2); g.quadraticCurveTo(-s * .5, -s * .85, 0, -s * .85); g.quadraticCurveTo(s * .5, -s * .85, s * .55, -s * .2); g.quadraticCurveTo(s * .55, s * .2, s * .75, s * .45); g.closePath(); g.fill(); g.stroke();
  circle(0, s * .6, s * .14); g.stroke(); circle(0, -s * .95, s * .08); g.stroke();
  g.restore();
}
// an object he juggles or that waits: kind 0 phone, 1 laptop, 2 bell, 3 envelope, 4 calendar
function thing(kind, x, y, s, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  if (kind === 0) phone(0, 0, s * .55, s, { lit: 1, lw: Math.max(5, s * .06) });
  else if (kind === 1) { pen(Math.max(5, s * .06)); glow(.8); g.fillStyle = C.paper; rr(-s * .5, -s * .38, s, s * .62, s * .06); g.fill(); g.stroke(); line(-s * .62, s * .3, s * .62, s * .3); pen(4, C.mute); line(-s * .3, s * .05, -s * .1, -s * .1); line(-s * .1, -s * .1, s * .1, 0); line(s * .1, 0, s * .32, -s * .2); }
  else if (kind === 2) bellIcon(0, 0, s * .5);
  else if (kind === 3) { g.save(); g.scale(1, 1); envelope(0, 0, s, 0, false); g.restore(); }
  g.restore();
}

