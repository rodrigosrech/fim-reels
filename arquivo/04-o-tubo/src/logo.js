// ===== (no words) · the tube comes back as one open loop with a bullet going round; the loop bends into the infinity with a break;
// the bullet leaves through the break and becomes the orange dot: the logo, where the end card has it
const T_LG = e_('l17') + .35, T_MORPH = T_LG + .75, T_DOTL = T_MORPH + .55, T_FIMW = T_LG + 1.45;
const LG = { cx: 540, cy: 790, A: 230, ug: -.5, gap: .42 };
// point f ∈ [0, 1] along the loop, morphing from an open ring (m = 0) to the logo's open lemniscate (m = 1); the break sits at the same place in both
function loopPt(f, m) {
  const u0 = LG.ug + LG.gap / 2, q = lemniscate(lerp(u0, u0 + TAU - LG.gap, f), LG.A);
  const pb = lemniscate(LG.ug, LG.A), phb = Math.atan2(pb[1], pb[0]), gp = .42, ph = phb + gp / 2 + f * (TAU - gp), R = 210;
  return [LG.cx + lerp(R * Math.cos(ph), q[0], m), LG.cy + lerp(R * Math.sin(ph), q[1], m)];
}
scene('logo', T_LG, (t, sc) => {
  const dr = eo(seg(t, T_LG, T_LG + .45)), m = eio(seg(t, T_MORPH, T_MORPH + .6));
  g.save(); pen(lerp(22, 30, m), C.off); glow(1.2); g.beginPath();
  const n = Math.max(2, Math.round(240 * dr)); for (let i = 0; i <= n; i++) { const q = loopPt(i / 240, m); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); g.restore();
  // the bullet: round the loop once, out through the break, then the dot
  const pb = lemniscate(LG.ug, LG.A), d = V.norm(V.sub(pb, [LG.A * .62, 0])), Dp = [LG.cx + pb[0] + d[0] * 44, LG.cy + pb[1] + d[1] * 44];
  const fb = ei(seg(t, T_LG + .15, T_DOTL - .1));
  if (t < T_DOTL - .1) { const A = loopPt(Math.max(0, fb - .01), m), B = loopPt(Math.min(1, fb + .01), m); bulletSide((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 20, Math.atan2(B[1] - A[1], B[0] - A[0])); }
  else if (t < T_DOTL) { const E = loopPt(1, m), u = seg(t, T_DOTL - .1, T_DOTL); bulletSide(lerp(E[0], Dp[0], u), lerp(E[1], Dp[1], u), 20 * (1 - .5 * u), Math.atan2(Dp[1] - E[1], Dp[0] - E[0])); }
  else { dot(Dp[0], Dp[1], 19 * popS(t - T_DOTL, 16, .5)); g.save(); g.globalAlpha = 1 - seg(t, T_DOTL, T_DOTL + .5); pen(5); glow(1.2); circle(Dp[0], Dp[1], 24 + 90 * eo(seg(t, T_DOTL, T_DOTL + .5))); g.stroke(); g.restore(); }
  const ta = ss(seg(t, T_FIMW, T_FIMW + .4));
  if (ta > 0) { const wF = measure('fim', 150, 600, -4); text('fim', 540 - (wF + 40) / 2, 1110, { size: 150, w: 600, col: C.off, track: -4, a: ta }); g.save(); g.globalAlpha = ta; dot(540 - (wF + 40) / 2 + wF + 18, 1110 - 11, 11); g.restore(); }
});
SCN[SCN.length - 1].noDrift = true;
sfx(T_LG, 'pop'); sfx(T_LG + .15, 'whirl2', { d: T_DOTL - T_LG - .25 }); sfx(T_MORPH, 'fold', { d: .6 }); sfx(T_DOTL, 'period'); sfx(T_FIMW, 'letter', { i: 0 }); sfx(T_FIMW + .09, 'letter', { i: 1 }); sfx(T_FIMW + .18, 'letter', { i: 2 });
