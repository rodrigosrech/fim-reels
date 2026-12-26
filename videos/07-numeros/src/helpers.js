const TL = window.TL, T_END = window.TL_END, T_TOTAL = window.TL_TOTAL;
const t_ = k => TL[k].t, e_ = k => TL[k].t + TL[k].d, d_ = k => TL[k].d;
// when a word is spoken inside a line: by the share of letters before it, counted on speech time only (pauses skipped)
const letters = s => s.toLowerCase().replace(/[^a-zà-ú0-9]/g, '').length;
function w_(k, word, n = 0) {
  const o = (window.WT || {})[k + '|' + word.toLowerCase() + '|' + n]; if (o != null) return TL[k].t + o;   // a word time measured on the take
  const L = TL[k], s = (L.w || L.s).toLowerCase(); let i = -1;
  for (let j = 0; j <= n; j++) i = s.indexOf(word.toLowerCase(), i + 1);
  if (i < 0 && word) throw new Error('w_: no "' + word + '" in ' + k);
  const f = i < 0 ? 0 : letters(s.slice(0, i)) / Math.max(1, letters(s));
  const segs = []; let a = .03;
  for (const [p0, p1] of L.p) { segs.push([a, p0]); a = p1; }
  segs.push([a, L.d - .08]);
  const tot = segs.reduce((q, [x, y]) => q + Math.max(0, y - x), 0); let want = f * tot;
  for (const [x, y] of segs) { const l = Math.max(0, y - x); if (want <= l) return L.t + x + want; want -= l; }
  return L.t + L.d;
}
// the end of the n-th pause inside a line (the start of the next phrase)
const p_ = (k, n = 0) => TL[k].p[n] ? TL[k].t + TL[k].p[n][1] : w_(k, '', 0);
let T_NOW = 0;
const SFX = [];
const sfx = (t, type, o = {}) => SFX.push({ t, type, ...o });

// ---------------- drawing helpers (design system: flat off-white lines, no glow; glow() is kept as a no-op for the call sites) ----------------
function glow() {}
function noGlow() { g.shadowBlur = 0; g.shadowColor = 'rgba(0,0,0,0)'; }
function pen(lw, col = C.ink) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; }
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function circle(x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
function line(x0, y0, x1, y1) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
function heart(x, y, s) {               // a heart outline centred on (x, y), width ≈ 2s
  g.beginPath(); g.moveTo(x, y + s * .9);
  g.bezierCurveTo(x - s * 1.25, y + s * .05, x - s * .95, y - s * 1.05, x, y - s * .38);
  g.bezierCurveTo(x + s * .95, y - s * 1.05, x + s * 1.25, y + s * .05, x, y + s * .9); g.closePath();
}
function play(x, y, s) { g.beginPath(); g.moveTo(x - s * .45, y - s * .6); g.lineTo(x + s * .65, y); g.lineTo(x - s * .45, y + s * .6); g.closePath(); }
function check(x, y, s) { g.beginPath(); g.moveTo(x - s * .55, y); g.lineTo(x - s * .12, y + s * .45); g.lineTo(x + s * .65, y - s * .5); g.stroke(); }
function cross(x, y, s) { line(x - s, y - s, x + s, y + s); line(x + s, y - s, x - s, y + s); }
function dot(x, y, r, col = C.ink) { g.save(); g.fillStyle = col; circle(x, y, r); g.fill(); g.restore(); }
// a video card of the feed: a rounded frame with one icon (play, heart, meh line), a progress bar
function card(x, y, w, h, kind, a = 1, lw = 7) {
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a; pen(lw); glow(.6);
  g.fillStyle = C.paper; rr(x - w / 2, y - h / 2, w, h, Math.min(w, h) * .12); g.fill(); g.stroke();
  const s = Math.min(w, h) * .2;
  if (kind === 0) { play(x, y - h * .06, s); g.stroke(); }
  else if (kind === 1) { heart(x, y - h * .06, s); g.stroke(); }
  else if (kind === 2) { line(x - s, y - h * .06, x + s, y - h * .06); }
  else { circle(x - s * .9, y - h * .06, s * .22); g.stroke(); circle(x, y - h * .06, s * .22); g.stroke(); circle(x + s * .9, y - h * .06, s * .22); g.stroke(); }
  g.lineWidth = lw * .6; line(x - w * .36, y + h * .34, x + w * .36, y + h * .34);
  g.restore();
}
// the phone: a rounded body; `screen(x0, y0, w, h)` draws the screen content, clipped
function phone(x, y, w, h, o = {}) {
  const lw = o.lw ?? Math.max(6, w * .035), r = w * .16;
  g.save(); pen(lw); glow(o.glow ?? 1);
  g.fillStyle = C.paper; rr(x - w / 2, y - h / 2, w, h, r); g.fill(); g.stroke(); noGlow();
  if (o.lit) { g.save(); g.globalAlpha = o.lit; g.fillStyle = 'rgba(255,255,255,.07)'; rr(x - w / 2 + lw, y - h / 2 + lw, w - 2 * lw, h - 2 * lw, r * .8); g.fill(); g.restore(); }
  if (o.screen) { g.save(); rr(x - w / 2 + lw * .5, y - h / 2 + lw * .5, w - lw, h - lw, r * .85); g.clip(); o.screen(x - w / 2, y - h / 2, w, h); g.restore(); }
  pen(lw * .7); line(x - w * .12, y - h / 2 + h * .045, x + w * .12, y - h / 2 + h * .045);
  g.restore();
}
// the back of the phone (face down): a darker slab with a camera
function phoneBack(x, y, w, h, lw) {
  g.save(); pen(lw, C.mute); g.fillStyle = C.panel; rr(x - w / 2, y - h / 2, w, h, w * .16); g.fill(); g.stroke();
  pen(lw * .7, C.mute); rr(x - w * .38, y - h * .44, w * .3, w * .3, w * .08); g.stroke(); circle(x - w * .23, y - h * .44 + w * .15, w * .07); g.stroke();
  g.restore();
}
// the thumb ("dedão"): a capsule with a nail; base at (x, y), pointing along ang (0 = up)
function thumb(x, y, s, ang = 0, o = {}) {
  const w = s * .5, lw = o.lw ?? Math.max(8, s * .035);
  g.save(); g.translate(x, y); g.rotate(ang); if (o.sq) g.scale(1 + o.sq * .5, 1 - o.sq);
  pen(lw); glow(1.2); g.fillStyle = C.paper;
  rr(-w / 2, -s, w, s * 1.25, w / 2); g.fill(); g.stroke(); noGlow();
  pen(lw * .7); rr(-w * .3, -s * .94, w * .6, s * .32, w * .26); g.stroke();                 // the nail
  g.lineWidth = lw * .5; g.beginPath(); g.moveTo(-w * .22, -s * .38); g.quadraticCurveTo(0, -s * .34, w * .22, -s * .38); g.stroke();   // knuckle
  g.beginPath(); g.moveTo(-w * .16, -s * .31); g.quadraticCurveTo(0, -s * .28, w * .16, -s * .31); g.stroke();
  g.restore();
}
// an arm-length helper: the hand of a pose (screen coordinates), for props held in the hand
function handOf(f, p, side = 'R') { const j = joints(f, p); return (side === 'R' ? j.aR : j.aL)[1]; }
function hero(x, gy, S, p, o = {}) {
  g.save(); if (o.flip) { g.translate(x, 0); g.scale(-1, 1); g.translate(-x, 0); }
  const j = figure({ x, gy, S, lwk: o.lwk, noL: o.noL, noR: o.noR, col: o.col }, p); g.restore();
  if (o.flip) for (const k of ['Hp', 'N', 'Sh', 'Hd']) j[k] = [2 * x - j[k][0], j[k][1]];
  if (o.flip) { j.aL = j.aL.map(q => [2 * x - q[0], q[1]]); j.aR = j.aR.map(q => [2 * x - q[0], q[1]]); }
  return j;
}
// a simple 2-bone arm solve in the figure's own frame: angles (a, b) that put the hand at P (relative to the shoulder, in units of S)
function armTo(P, side) {
  const L1 = GEO.upper, L2 = GEO.fore; let d = Math.hypot(P[0], P[1]); d = Math.min(d, (L1 + L2) * .999);
  const th = Math.atan2(P[0], P[1]), al = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const a = th + (side === 'L' ? al : -al);
  const E = [L1 * Math.sin(a), L1 * Math.cos(a)], F = [P[0] - E[0], P[1] - E[1]];
  return [a, Math.atan2(F[0], F[1]) - a];
}
const pop = (t, t0, w = 17, z = .45) => popS(t - t0, w, z);
const fadeIO = (t, a, b, k = .3) => ss(seg(t, a, a + k)) * (1 - ss(seg(t, b - k, b)));
function title(t, lines, x, y, tin, tout, o = {}) {      // a title in Newsreader 400, line by line ('*' toggles italic)
  const size = o.size ?? 100, lh = o.lh ?? size * 1.02;
  lines.forEach((s, i) => {
    const a = eo(seg(t, tin + i * .12, tin + i * .12 + .38)) * (1 - seg(t, tout, tout + .25)); if (a <= 0) return;
    const dy = 18 * (1 - eo(seg(t, tin + i * .12, tin + i * .12 + .45)));
    text(s, x, y + i * lh + dy, { size, serif: true, track: -.02 * size, a, col: o.col ?? C.ink, align: o.align ?? 'left', pass: o.pass });
  });
}
// a rótulo: Inter 600, caps, +8% tracking (o.serif: a phrase in Newsreader instead, as written)
function label(t, s, x, y, tin, tout, o = {}) {
  const size = o.size ?? 34;
  if (o.serif) hud(t, s, x, y, { size, serif: true, it: o.it, track: -.02 * size, col: o.col ?? C.ink, align: o.align ?? 'center', pass: o.pass }, tin, tout, o.dy ?? 10);
  else hud(t, s.toUpperCase(), x, y, { size, w: 600, track: .08 * size, col: o.col ?? C.ink, align: o.align ?? 'center', pass: o.pass }, tin, tout, o.dy ?? 10);
}
function confetti(t, t0, x, y, n = 46, seed = 3) {
  if (t < t0) return; const r = mulberry(seed), u = t - t0; g.save();
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (r() - .5) * 2.4, v = 700 + 900 * r(), sp = (r() - .5) * 14, sz = 10 + 12 * r();
    const px = x + Math.cos(a) * v * u * .9, py = y + Math.sin(a) * v * u + 900 * u * u;
    const al = 1 - seg(u, 1.2 + r(), 2.2 + r()); if (al <= 0) continue;
    g.globalAlpha = al; g.translate(px, py); g.rotate(sp * u); g.fillStyle = i % 3 ? C.ink : C.mute; g.fillRect(-sz / 2, -sz / 4, sz, sz / 2); g.setTransform(1, 0, 0, 1, 0, 0);
  }
  g.restore();
}

// ---------------- scenes: each starts on a cut just before its first line; its hero is simulated with springs from a pre-roll ----------------
const SCN = [];
const LEAD = .12;
function scene(id, t0, draw, target) { SCN.push({ id, t0, draw, target }); }
const P_ = (sc, t) => sc.sim ? sc.sim.at(t) : rest();
// a pose helper: arms holding a phone in front of the face (profile), looking at it
const PHONE_P = { pf: 1, ra: 1.0, rb: 1.55, la: .75, lb: 1.75, head: .3, lean: .03 };
// ---------------- the fim. logos (official paths, src/brand.js). Symbol and wordmark never side by side; at the end, the wordmark only ----------------
const BP = {};
function bpath(k, d) { return BP[k] || (BP[k] = new Path2D(d)); }
// the symbol alone, centred on (cx, cy), w wide; o.dotK scales its dot (0 = no dot yet), o.a alpha
function symbol(cx, cy, w, o = {}) {
  const S = BRAND.sym, k = w / 1000, a = o.a ?? 1; if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.fillStyle = o.col ?? C.ink; g.translate(cx - 500 * k, cy - 168 * k); g.scale(k, k);
  g.fill(bpath('so', S.outer + S.hole), 'evenodd');
  const dk = o.dotK ?? 1; if (dk > 0) { g.translate(S.dotC[0], S.dotC[1]); g.scale(dk, dk); g.translate(-S.dotC[0], -S.dotC[1]); g.fill(bpath('sd', S.dot)); }
  g.restore();
}
const symDot = (cx, cy, w) => { const k = w / 1000; return [cx - 500 * k + BRAND.sym.dotC[0] * k, cy - 168 * k + BRAND.sym.dotC[1] * k, BRAND.sym.dotR * k]; };
// the wordmark, centred on (cx, cy), w wide; o.rev: how much of f·ı·m is shown, left to right (0…1); o.dotK: the period's scale
function wordmark(cx, cy, w, o = {}) {
  const W_ = BRAND.word, k = w / 832, a = o.a ?? 1; if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.fillStyle = o.col ?? C.ink; g.translate(cx - 416 * k, cy - 213.5 * k); g.scale(k, k);
  const rv = o.rev ?? 1;
  if (rv > 0) { g.save(); if (rv < 1) { g.beginPath(); g.rect(-20, -20, 20 + 745 * rv, 470); g.clip(); } g.fill(bpath('wf', W_.f + W_.i + W_.m), 'evenodd'); g.restore(); }
  const dk = o.dotK ?? 1; if (dk > 0) { const b = W_.boxes[3], px = (b[0] + b[2]) / 2, py = (b[1] + b[3]) / 2; g.translate(px, py); g.scale(dk, dk); g.translate(-px, -py); g.fill(bpath('wd', W_.dot)); }
  g.restore();
}
// the ∞'s centre line (closed, through the opening): a point at fraction f, and a stretch [f0, f1] as a path
const SYML = (() => { const L = BRAND.sym.line, P = []; for (let i = 0; i < L.length; i += 2) P.push([L[i], L[i + 1]]); return P; })();
function symStretch(f0, f1) {                     // in symbol units; f may run past 1 (it wraps)
  const n = SYML.length, i0 = Math.floor(f0 * n), i1 = Math.ceil(f1 * n); g.beginPath();
  for (let i = i0; i <= i1; i++) { const q = SYML[((i % n) + n) % n]; i === i0 ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); }
}
// the signature motion: the ∞ as an endless loader (a dash of 18% running round, 1.5 s a turn, on a dim track); o.cut 0…1 opens it into the symbol
function symLoader(cx, cy, w, t, t0, o = {}) {
  const S = BRAND.sym, k = w / 1000, a = o.a ?? 1, cut = o.cut ?? 0; if (a <= 0) return;
  const gc = (S.gap[0] + S.gap[1]) / 2, gw = (S.gap[1] - S.gap[0]) / 2;
  g.save(); g.globalAlpha *= a; g.translate(cx - 500 * k, cy - 168 * k); g.scale(k, k);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 2 * S.half;
  const tr = 1 - seg(cut, .55, 1);                                        // the track hands over to the drawn symbol at the end of the cut
  if (tr > 0) { g.save(); g.globalAlpha *= tr; g.strokeStyle = mix(C.linha, C.offwhite, eo(cut));
    const o0 = gc + gw * eo(cut) * 1.05, o1 = gc - gw * eo(cut) * 1.05 + 1;   // the opening grows from its middle
    symStretch(o0, o1); g.stroke(); g.restore(); }
  const da = 1 - seg(cut, 0, .6); if (da > 0) { const ph = ((t - t0) / 1.5) % 1; g.save(); g.globalAlpha *= da; g.strokeStyle = C.offwhite; symStretch(ph, ph + .18); g.stroke(); g.restore(); }
  g.restore();
  if (cut > .55) symbol(cx, cy, w, { a: a * seg(cut, .55, 1), dotK: 0 });
}
function gauge(x, y, r, v, lab, t, tin) {           // a half-round meter; v ∈ [0, 1]
  const a = eo(seg(t, tin, tin + .4)); if (a <= 0) return;
  g.save(); g.globalAlpha = a; pen(10); glow(.8);
  g.beginPath(); g.arc(x, y, r, Math.PI, TAU); g.stroke();
  pen(6, C.mute); for (let k = 0; k <= 6; k++) { const q = Math.PI + Math.PI * k / 6; line(x + Math.cos(q) * r * .78, y + Math.sin(q) * r * .78, x + Math.cos(q) * r * .9, y + Math.sin(q) * r * .9); }
  const q = Math.PI + Math.PI * v; pen(10); line(x, y, x + Math.cos(q) * r * .8, y + Math.sin(q) * r * .8); g.fillStyle = C.ink; circle(x, y, 14); g.fill();
  g.restore();
  label(t, lab, x, y + 66, tin, 1e9, { size: 36, track: 5 });
}
// a brain: a lumpy outline and a few folds; o.face: two little eyes (o.shut: closed), o.sag: melting (squashed, wider)
function brainShape(x, y, s, o = {}) {
  const sag = o.sag ?? 0;
  g.save(); g.translate(x, y); g.scale(1 + .25 * sag, 1 - .35 * sag); pen(o.lw ?? 12); glow(o.glow ?? .9); g.fillStyle = C.paper;
  g.beginPath();
  for (let i = 0; i <= 120; i++) { const a = TAU * i / 120, r = 1 + .07 * Math.sin(9 * a) + .03 * Math.sin(17 * a); const px = Math.cos(a) * s * r, py = Math.sin(a) * s * .72 * r; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.closePath(); g.fill(); g.stroke(); noGlow();
  pen((o.lw ?? 12) * .65); g.beginPath(); g.moveTo(0, -s * .68); g.bezierCurveTo(-s * .1, -s * .2, s * .1, s * .2, 0, s * .66); g.stroke();
  for (const [sx, sy, k] of [[-.55, -.25, 1], [-.5, .22, -1], [.5, -.22, -1], [.55, .25, 1]]) {
    g.beginPath(); g.moveTo(sx * s - .18 * s, sy * s); g.bezierCurveTo(sx * s - .05 * s, sy * s - .14 * s * k, sx * s + .05 * s, sy * s + .14 * s * k, sx * s + .18 * s, sy * s); g.stroke();
  }
  if (o.face) {
    for (const sd of [-1, 1]) { const ex = sd * s * .3, ey = s * .05;
      if (o.shut) { pen(8); g.beginPath(); g.arc(ex, ey, s * .1, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      else { g.fillStyle = C.ink; circle(ex, ey, s * .07); g.fill(); } }
  }
  g.restore();
}
// a sound wave of "?" or "!" in a little speech bubble above a head
function bubble(t, s, x, y, tin, tout = 1e9) {
  const a = pop(t, tin, 15, .45) * (1 - seg(t, tout, tout + .25)); if (a <= .01) return;
  g.save(); g.translate(x, y); g.scale(a, a); pen(8); glow(.8); g.fillStyle = C.paper; rr(-62, -60, 124, 104, 34); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-14, 44); g.lineTo(-26, 78); g.lineTo(12, 44); g.stroke(); g.restore();
  text(s, x, y + 22 * a, { size: 70, serif: true, align: 'center', a: clamp(a), pass: true });
}
function starAt(x, y, r) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * .35 : r; i ? g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)) : g.moveTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); }
