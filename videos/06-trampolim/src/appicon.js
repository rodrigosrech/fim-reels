// an app, as the design system shows it: a 44-unit seal in Superfície (radius 12), its initials in Newsreader italic ("Ig", "Yt"); never the network's logo
function seal(x, y, s, sigla) {
  g.save(); g.fillStyle = C.superficie; rr(x - s / 2, y - s / 2, s, s, s * 12 / 44); g.fill(); g.restore();
  text(sigla, x, y + s * .15, { size: s * 20 / 44, serif: true, it: true, align: 'center', col: C.offwhite, pass: true });
}
