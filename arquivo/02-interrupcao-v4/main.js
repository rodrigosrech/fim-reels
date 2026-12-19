// fim. · "Interrupção de feed" (v4): scene list → one film; the black end card; subtitles; sound events; the page contract.
'use strict';
SCN.sort((a, b) => a.t0 - b.t0);
SCN.forEach((s, i) => { s.t1 = i < SCN.length - 1 ? SCN[i + 1].t0 : T_END; });
function buildSims() { SCN.forEach(s => { if (s.target) s.sim = simulate(s.target, s.t0 - .8, s.t1 + .1); }); }

// ========================================================= END: black, the logo =========================================================
function lemniscate(u, a) { const s = Math.sin(u), c = Math.cos(u), d = 1 + s * s; return [a * c / d, a * s * c / d]; }
function logo(cx, cy, A, a, lw = 30, k = 1) {         // the provisional mark: an infinity with a break, the dot out of the break
  const gap = .42, ug = -.5, u0 = ug + gap / 2, u1 = u0 + TAU - gap;
  g.save(); g.globalAlpha = a; g.strokeStyle = C.off; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; glow(1.2);
  g.beginPath(); for (let i = 0; i <= 200; i++) { const p = lemniscate(lerp(u0, u1, i / 200), A); i ? g.lineTo(cx + p[0], cy + p[1]) : g.moveTo(cx + p[0], cy + p[1]); } g.stroke();
  g.restore();
  const pg = lemniscate(ug, A), d = V.norm(V.sub(pg, [A * .62, 0]));
  g.save(); g.globalAlpha = a; dot(cx + pg[0] + d[0] * 44 * k, cy + pg[1] + d[1] * 44 * k, 19 * k); g.restore();
}
function drawEnd(t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  const a = 1;                                           // v4: the last shot already holds the logo in place: the cut to black keeps it
  if (a <= 0) return;
  logo(540, 790, 230, a);
  const ta = 1;
  const wF = measure('fim', 150, 600, -4);
  text('fim', 540 - (wF + 40) / 2, 1110, { size: 150, w: 600, col: C.off, track: -4, a: ta });
  g.save(); g.globalAlpha = ta; dot(540 - (wF + 40) / 2 + wF + 18, 1110 - 11, 11); g.restore();
}

// ========================================================= subtitles: bottom-left, accent bar, no box =========================================================
function wrapLines(s, size, maxW) {
  const words = s.split(' '), out = []; let cur = '';
  for (const w of words) { const nx = cur ? cur + ' ' + w : w; if (measure(nx, size, 500) > maxW && cur) { out.push(cur); cur = w; } else cur = nx; }
  if (cur) out.push(cur); return out;
}
function drawSubs(t) {
  const s = window.CUES.find(c => t >= c.t0 && t < c.t1); if (!s) return;
  const a = ss(seg(t, s.t0, s.t0 + .12)) * (1 - ss(seg(t, s.t1 - .12, s.t1)));
  const keep = TXT; TXT = null;
  const size = 44, lh = 56, lines = wrapLines(s.text, size, 820), y0 = 1452;
  g.save(); g.globalAlpha = a; g.fillStyle = C.sig; g.fillRect(96, y0 - 40, 4, lh * (lines.length - 1) + 54); g.restore();
  lines.forEach((ln, i) => text(ln, 122, y0 + i * lh, { size, w: 500, col: C.ink, a }));
  TXT = keep;
}

// ========================================================= the film =========================================================
function renderFilm(T) {
  T_NOW = T;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; noGlow();
  paper();
  if (T >= T_END) { drawEnd(T); drawSubs(T); return; }
  let sc = SCN[0]; for (const s of SCN) if (T >= s.t0) sc = s;
  const z = sc.noDrift ? 1 : 1 + .03 * seg(T, sc.t0, sc.t1);            // a slow push on every shot
  g.setTransform(z, 0, 0, z, 540 - 540 * z, 760 - 760 * z);
  g.save(); sc.draw(T, sc); g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0); noGlow(); g.globalAlpha = 1;
  drawSubs(T);
}

// ---------------- sound events (film seconds; mix.py reads them) ----------------
function events() {
  const E = SFX.slice();
  for (const s of SCN) E.push({ t: s.t0, type: 'scene', id: s.id });
  E.push({ t: T_END, type: 'black' }, { t: T_END + .12, type: 'logo' });
  for (const k in TL) E.push({ t: TL[k].t, type: 'vo', id: k, d: TL[k].d });
  return E.map(e => ({ ...e, t: +e.t.toFixed(3) })).sort((a, b) => a.t - b.t);
}

// ---------------- page contract ----------------
const QS = new URLSearchParams(location.search);
const FROM = +(QS.get('from') ?? 0), TO = +(QS.get('to') ?? T_TOTAL);
buildSims();
window.DUR = +(TO - FROM).toFixed(3);
window.render = t => renderFilm(FROM + t);
window.EV = events().filter(e => e.t >= FROM - 1e-6 && e.t <= TO + 1e-6).map(e => ({ ...e, t: +(e.t - FROM).toFixed(3) }));
window.TEXTS = t => { TXT = []; window.render(t); const o = TXT; TXT = null; return o.filter(o => o.x1 > 0 && o.x0 < W && o.y1 > 0 && o.y0 < H); };
Promise.all([document.fonts.load(`600 40px ${EN}`), document.fonts.load(`500 40px ${EN}`), document.fonts.load(`800 40px ${EN}`)]).then(() => { window.render(0); window.READY = true; });
