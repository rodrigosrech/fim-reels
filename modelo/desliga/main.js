// fim. · «Desliga»: the 3D hook (hook.js, under the 2D layer) until T_CUT, then the scene list → one film (design system v7: Carvão, off-white, film grain); the wordmark end card; subtitles; sound events; the page contract.
'use strict';
SCN.sort((a, b) => a.t0 - b.t0);
SCN.forEach((s, i) => { s.t1 = i < SCN.length - 1 ? SCN[i + 1].t0 : T_END; });
function buildSims() { SCN.forEach(s => { if (s.target) s.sim = simulate(s.target, s.t0 - .8, s.t1 + .1); }); }

// ========================================================= END: Carvão, the wordmark alone (design system: where the brand signs, only the wordmark) =========================================================
function drawEnd(t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  // the cut from the symbol: the wordmark comes in left to right (f · ı · m, a note each), then its period
  wordmark(540, 860, 440, { rev: eo(seg(t, T_FIMW - .04, T_FIMW + .24)), dotK: ss(seg(t, T_FIMW + .22, T_FIMW + .38)) });
}

// ========================================================= film grain: the design system's (feTurbulence fractalNoise 0.9, 2 octaves, no saturation, soft-light 0.7) =========================================================
// made at the size of a phone screen in CSS px (390 × 693) and laid over the 1080 × 1920 frame, so it reads as it does in the app; it stands still, as in the app
let GRAIN = null;
function makeGrain() {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='390' height='693'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch' seed='3'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return img.decode().then(() => { const c = document.createElement('canvas'); c.width = 390; c.height = 693; c.getContext('2d').drawImage(img, 0, 0); GRAIN = c; });
}
function grain() {
  if (!GRAIN || !NIGHT) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .7; g.imageSmoothingEnabled = true; g.drawImage(GRAIN, 0, 0, W, H); g.restore();
}

// ========================================================= subtitles: bottom-left, Inter 500, a Grafite bar, no box (the hook has its own captions) =========================================================
function wrapLines(s, size, maxW) {
  const words = s.split(' '), out = []; let cur = '';
  for (const w of words) { const nx = cur ? cur + ' ' + w : w; if (measure(nx, size, 500, -.2) > maxW && cur) { out.push(cur); cur = w; } else cur = nx; }
  if (cur) out.push(cur); return out;
}
function drawSubs(t) {
  const s = window.CUES.find(c => t >= c.t0 && t < c.t1); if (!s || s.id === 'l01' || s.id === 'l02') return;
  const a = ss(seg(t, s.t0, s.t0 + .12)) * (1 - ss(seg(t, s.t1 - .12, s.t1)));
  const keep = TXT; TXT = null;
  const size = 44, lh = 58, lines = wrapLines(s.text, size, 820), y0 = 1452;
  g.save(); g.globalAlpha = a; g.fillStyle = C.grafite; g.fillRect(96, y0 - 40, 4, lh * (lines.length - 1) + 54); g.restore();
  lines.forEach((ln, i) => text(ln, 122, y0 + i * lh, { size, w: 500, track: -.2, col: C.ink, a }));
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
  // "você vai salvar": the save icon pops over the picture and fills (the 2D film opens on the same icon, in the same place)
  const sv = t - HOOK_T.SAVE; if (sv > 0) { const k2 = popS(sv, 18, .45); g.save(); g.translate(540, 760); g.scale(k2, k2); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30;
    const w = 205, h = 330, f = clamp((sv - .12) / .2); g.beginPath(); g.moveTo(-w / 2, -h / 2 + 20); g.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + 20, -h / 2); g.lineTo(w / 2 - 20, -h / 2); g.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + 20); g.lineTo(w / 2, h / 2); g.lineTo(0, h / 2 - 86); g.lineTo(-w / 2, h / 2); g.closePath();
    g.fillStyle = `rgba(255,255,255,${.25 + .75 * f})`; g.fill(); g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.stroke(); g.restore(); }
}

// ========================================================= the film =========================================================
let SKIP3D = false;
function renderFilm(T) {
  T_NOW = T; BOUNCE = T < T_CUT;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; noGlow();
  if (T < T_CUT) {                                       // the 3D experiment: the 2D layer is clear but for the captions
    g.clearRect(0, 0, W, H);
    if (!SKIP3D) window.H3.frame(T);
    hookCaption(T);
    return;
  }
  paper();
  if (T >= T_END) { drawEnd(T); drawSubs(T); grain(); return; }
  let sc = SCN[0]; for (const s of SCN) if (T >= s.t0) sc = s;
  const z = sc.noDrift ? 1 : 1 + .03 * seg(T, sc.t0, sc.t1);            // a slow push on every shot
  g.setTransform(z, 0, 0, z, 540 - 540 * z, 760 - 760 * z);
  g.save(); sc.draw(T, sc); g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0); noGlow(); g.globalAlpha = 1;
  drawSubs(T);
  grain();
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
Promise.all([`400 40px ${SERIF}`, `italic 400 40px ${SERIF}`, `500 40px ${SANS}`, `600 40px ${SANS}`, `700 40px ${MS}`, `800 40px ${MS}`].map(f => document.fonts.load(f)).concat([makeGrain()]))
  .then(hookReady).then(() => { window.render(0); window.READY = true; });
