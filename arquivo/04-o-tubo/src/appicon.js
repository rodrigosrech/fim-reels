function appIcon(x, y, s, glyph = 0) {
  g.save(); g.translate(x, y); pen(Math.max(6, s * .06)); glow(.9); g.fillStyle = C.paper;
  rr(-s / 2, -s / 2, s, s, s * .26); g.fill(); g.stroke();
  pen(Math.max(5, s * .05));
  if (glyph === 0) { for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { circle(dx * s * .14, dy * s * .14, s * .07); g.stroke(); } }
  if (glyph === 1) { circle(0, 0, s * .2); g.stroke(); }
  if (glyph === 2) { g.beginPath(); g.moveTo(0, -s * .22); g.lineTo(s * .22, s * .17); g.lineTo(-s * .22, s * .17); g.closePath(); g.stroke(); }
  if (glyph === 3) { g.beginPath(); g.moveTo(0, -s * .24); g.lineTo(s * .22, 0); g.lineTo(0, s * .24); g.lineTo(-s * .22, 0); g.closePath(); g.stroke(); }
  if (glyph === 4) { circle(-s * .08, 0, s * .15); g.stroke(); circle(s * .08, 0, s * .15); g.stroke(); }
  g.restore();
}
