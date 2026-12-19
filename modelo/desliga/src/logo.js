// ===== (no words) · the design system's signature motion: the dot left by the phone going off flies up; the ∞ turns like an endless loader
// (a dash of 18% running round, 1.5 s a turn) and is cut (0.35 s): the loop opens, and the dot lands in the opening. The symbol stays alone;
// the end card (main.js, drawEnd) cuts to the wordmark alone: symbol and wordmark are never side by side.
const T_LG = e_('l24') + .15, T_DRAW = T_LG + .1, T_DOTL = T_LG + .8, T_CUTL = T_DOTL - .35, T_FIMW = T_END + .06;
const LG = { cx: 540, cy: 800, w: 640 };
scene('logo', T_LG, (t, sc) => {
  const ap = ss(seg(t, T_DRAW, T_DRAW + .2)), cut = seg(t, T_CUTL, T_DOTL);
  if (cut < 1) symLoader(LG.cx, LG.cy, LG.w, t, T_DRAW, { a: ap, cut });
  else symbol(LG.cx, LG.cy, LG.w, { dotK: 1 });                                   // landed: the symbol, whole (its own dot)
  if (t < T_DOTL) { const [dx, dy, dr] = symDot(LG.cx, LG.cy, LG.w);
    const m = eio(seg(t, T_LG + .2, T_DOTL)), x = lerp(540, dx, m), y = lerp(760, dy, m) - 110 * Math.sin(Math.PI * m);
    dot(x, y, lerp(19, dr, m)); }
});
SCN[SCN.length - 1].noDrift = true;
sfx(T_DRAW, 'whirl2', { d: .75 }); sfx(T_DOTL, 'period'); sfx(T_FIMW, 'letter', { i: 0 }); sfx(T_FIMW + .09, 'letter', { i: 1 }); sfx(T_FIMW + .18, 'letter', { i: 2 });
