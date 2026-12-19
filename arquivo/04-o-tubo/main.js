// fim. · "O tubo": the 3D hook (hook.js, under the 2D layer) until T_CUT, then the scene list → one film; the black end card; subtitles; sound events; the page contract.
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
  logo(540, 790, 230, 1);                                // the last shot already holds the logo in place: the cut to black keeps it
  const wF = measure('fim', 150, 600, -4);
  text('fim', 540 - (wF + 40) / 2, 1110, { size: 150, w: 600, col: C.off, track: -4, a: 1 });
  dot(540 - (wF + 40) / 2 + wF + 18, 1110 - 11, 11);
}

// ========================================================= subtitles: bottom-left, accent bar, no box (the hook has its own captions) =========================================================
function wrapLines(s, size, maxW) {
  const words = s.split(' '), out = []; let cur = '';
  for (const w of words) { const nx = cur ? cur + ' ' + w : w; if (measure(nx, size, 500) > maxW && cur) { out.push(cur); cur = w; } else cur = nx; }
  if (cur) out.push(cur); return out;
}
function drawSubs(t) {
  const s = window.CUES.find(c => t >= c.t0 && t < c.t1); if (!s || s.id === 'l01') return;
  const a = ss(seg(t, s.t0, s.t0 + .12)) * (1 - ss(seg(t, s.t1 - .12, s.t1)));
  const keep = TXT; TXT = null;
  const size = 44, lh = 56, lines = wrapLines(s.text, size, 820), y0 = 1452;
  g.save(); g.globalAlpha = a; g.fillStyle = C.sig; g.fillRect(96, y0 - 40, 4, lh * (lines.length - 1) + 54); g.restore();
  lines.forEach((ln, i) => text(ln, 122, y0 + i * lh, { size, w: 500, col: C.ink, a }));
  TXT = keep;
}

// ========================================================= the hook's captions: a random reel's, not fim.'s (Montserrat, white boxes; bold word captions) =========================================================
const MS = 'Montserrat';
function note_(id, s, x0, y0, x1, y1) { if (TXT) TXT.push({ id, text: s, x0, y0, x1, y1, pass: true }); }
function hookCaption(t) {
  g.save(); g.font = `700 54px ${MS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  HOOK_CAP.forEach((ln, i) => {
    const w = g.measureText(ln).width + 36, y = 290 + i * 74;
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(540 - w / 2, y - 34, w, 68, 12); g.fill();
    g.fillStyle = '#111111'; g.fillText(ln, 540, y + 2);
    note_('hookcap' + i, ln, 540 - w / 2, y - 34, 540 + w / 2, y + 34);
  });
  g.restore();
  // the spoken words, a chunk at a time, popping in
  let k = -1; HOOK_WORDS.forEach((c, i) => { if (t >= c[1]) k = i; }); if (k < 0) return;
  const [s, t0, hot] = HOOK_WORDS[k], sc = 1 + .18 * (1 - popS(t - t0, 22, .5));
  g.save(); g.translate(540, 1240); g.scale(sc, sc);
  g.font = `800 82px ${MS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 16; g.strokeStyle = '#000000'; g.strokeText(s, 0, 0);
  g.fillStyle = hot ? '#FFE01B' : '#ffffff'; g.fillText(s, 0, 0);
  const w = g.measureText(s).width; g.restore();
  note_('hookw' + k, s, 540 - w / 2, 1195, 540 + w / 2, 1285);
}

// ========================================================= the film =========================================================
let SKIP3D = false;
function renderFilm(T) {
  T_NOW = T;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; noGlow();
  if (T < T_CUT) {                                       // the 3D experiment: the 2D layer is clear but for the captions
    g.clearRect(0, 0, W, H);
    if (!SKIP3D) window.H3.frame(T);
    hookCaption(T);
    return;
  }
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
  E.push({ t: 0, type: 'scene', id: 'hook' }, { t: T_CUT, type: 'cut2d' });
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
window.TEXTS = t => { TXT = []; SKIP3D = true; try { window.render(t); } finally { SKIP3D = false; } const o = TXT; TXT = null; return o.filter(o => o.x1 > 0 && o.x0 < W && o.y1 > 0 && o.y0 < H); };
const hookReady = () => new Promise(r => { const k = () => window.H3 ? r() : setTimeout(k, 25); k(); });
Promise.all([600, 500, 800].map(w => document.fonts.load(`${w} 40px ${EN}`)).concat([700, 800].map(w => document.fonts.load(`${w} 40px ${MS}`))))
  .then(hookReady).then(() => { window.render(0); window.READY = true; });
