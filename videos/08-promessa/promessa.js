// «Promessa quebrada» (fim., Criativo 08): the page. A minidocumentary in a vertical frame, his voice as the narration:
//   archive film of the 1900s–1960s (public domain, out/footage/, made by tools/footage.py from footage.json) in a 4:3 film window with
//   its perforations; real headlines and real numbers as editorial cards, each with its outlet, date or source; a world map (Natural Earth);
//   reconstructions in 3D with the clay dummies (stage.js) for what no film shows (his friends, the mouse, the club of today, the table today).
//   On top, all film long, the clip's title (a native reel's); at the bottom, the captions word by word. The fim. comes at the end, as his answer.
// One shot per image: SHOTS below. render(t) may return a promise (the archive frames load on demand), the renderer awaits it.
import * as THREE from 'three';
import * as St from './stage.js';
const { renderer, scene, camera, post, host, girl, extras, PHONES, podPhone, mouse, lever, tower, TOWER_PH, setCrowd, clubLights, screen, setPlace } = St;
const V3 = St.V, C3 = St.C, PI = Math.PI;

// ============================================================ time ============================================================
const T0 = k => TL[k].t, T1 = k => TL[k].t + TL[k].d, wd = (k, s, n = 0) => w_(k, s, n);
const END = TL_END, TOTAL = TL_TOTAL;
function tc(k, i) {
  const L = TL[k], s = L.w, f = letters(s.slice(0, i)) / Math.max(1, letters(s)), segs = []; let a = .03;
  for (const [p0, p1] of L.p) { segs.push([a, p0]); a = p1; } segs.push([a, L.d - .08]);
  let want = f * segs.reduce((q, [x, y]) => q + Math.max(0, y - x), 0);
  for (const [x, y] of segs) { const l = Math.max(0, y - x); if (want <= l) return L.t + x + want; want -= l; }
  return L.t + L.d;
}
const norm = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
function wordTimes(k) {
  const sp = TL[k].w, st = TL[k].s.split(/\s+/).filter(Boolean), spT = [], re = /\S+/g; let m;
  while ((m = re.exec(sp))) spT.push({ w: norm(m[0]), i: m.index });
  let j = 0; const out = [];
  st.forEach((tok, n) => {
    const nt = norm(tok), next = st[n + 1] ? norm(st[n + 1]) : null;
    if (/\d/.test(nt)) { out.push(spT[j] ? spT[j].i : sp.length); j++; if (next === null) j = spT.length; else while (j < spT.length && spT[j].w !== next) j++; }
    else { let jj = j; while (jj < spT.length && spT[jj].w !== nt) jj++; if (jj < spT.length) j = jj; out.push(spT[j] ? spT[j].i : sp.length); j++; }
  });
  return st.map((s, n) => ({ s, t: tc(k, out[n]) }));
}

// ============================================================ captions (a native reel's, word by word) ============================================================
const CAP = { size: 48, lh: 64, y: 1430, maxW: 900 };
const capFont = () => `700 ${CAP.size}px Montserrat`;
function buildCaps() {
  g.save(); g.font = capFont(); const sp = g.measureText(' ').width; const out = [];
  Object.keys(TL).forEach(k => {
    const ws = wordTimes(k); let cur = [];
    const lines = c => { let n = 1, lw = 0; c.forEach(w => { const x = g.measureText(w.s).width; if (lw + x > CAP.maxW && lw > 0) { n++; lw = 0; } lw += x + sp; }); return n; };
    ws.forEach(w => {
      const prev = cur.at(-1);
      if (prev && ((/[.?!:]$/.test(prev.s) && cur.length >= 3) || (/,$/.test(prev.s) && cur.length >= 6) || lines([...cur, w]) > 2)) { out.push({ k, words: cur }); cur = []; }
      cur.push(w);
    });
    if (cur.length) out.push({ k, words: cur });
  });
  out.forEach((c, i) => { c.t0 = c.words[0].t - .1; const nx = out[i + 1]; c.t1 = nx && nx.k === c.k ? nx.words[0].t - .1 : Math.min(T1(c.k) + .45, nx ? nx.words[0].t - .1 : END); });
  g.restore(); return out;
}
let CAPS = [];
function captions(t) {
  const c = CAPS.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  g.save(); g.font = capFont(); g.textBaseline = 'middle';
  const sp = g.measureText(' ').width, ws = c.words.map(w => g.measureText(w.s).width), lines = [[]]; let lw = 0;
  c.words.forEach((w, i) => { if (lw + ws[i] > CAP.maxW && lines.at(-1).length) { lines.push([]); lw = 0; } lines.at(-1).push(i); lw += ws[i] + sp; });
  const a = ss(seg(t, c.t0, c.t0 + .08));
  lines.forEach((ln, li) => {
    const tw = ln.reduce((q, i) => q + ws[i], 0) + sp * (ln.length - 1); let x = 540 - tw / 2; const y = CAP.y + li * CAP.lh;
    ln.forEach(i => {
      const w = c.words[i], on = t >= w.t - .04;
      g.globalAlpha = a; g.fillStyle = on ? C.offwhite : 'rgba(174,168,151,.75)'; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 12;
      g.fillText(w.s, x, y); x += ws[i] + sp;
    });
    if (TXT) TXT.push({ id: 'cap', text: ln.map(i => c.words[i].s).join(' '), x0: 540 - tw / 2, y0: y - 30, x1: 540 + tw / 2, y1: y + 30, pass: true });
  });
  g.restore();
}

// ============================================================ the title on top (the clip's own text, all film long) ============================================================
const TITLE = ['A VERDADE MAIS SOMBRIA', 'SOBRE O ALGORITMO DOS', 'APPS DE NAMORO'];
function titleBar(t) {
  const a = 1 - ss(seg(t, T0('l21') - .45, T0('l21') - .05)); if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.font = '800 44px Montserrat'; g.textAlign = 'center'; g.textBaseline = 'middle';
  TITLE.forEach((s, i) => {
    const w = g.measureText(s).width + 36, y = 196 + i * 62;
    g.fillStyle = C.offwhite; rr(540 - w / 2, y - 31, w, 62, i === 0 ? 14 : 10); g.fill();
    g.fillStyle = C.carvao; g.fillText(s, 540, y + 2);
    if (TXT && a > .5) TXT.push({ id: 'title' + i, text: s, x0: 540 - w / 2, y0: y - 31, x1: 540 + w / 2, y1: y + 31, pass: true });
  });
  g.restore();
}

// ============================================================ the archive: frames on demand, the film window ============================================================
const FILM = { x: 40, y: 540, w: 1000, h: 750 };
let FOOT = {};
const IMC = new Map(); let NEED = [];
const pad = i => String(i).padStart(4, '0');
let NOLOAD = false;
function fimg(id, i, pre = false) {
  const F = FOOT[id]; if (!F) return null; i = clamp(i, 0, F.n - 1) | 0;
  const key = id + '/' + i, hit = IMC.get(key);
  if (hit && hit.img) { hit.used = performance.now(); return hit.img; }
  if (NOLOAD) return null;
  if (!hit) {
    const im = new Image(); const o = { img: null, used: performance.now() }; IMC.set(key, o);
    o.p = new Promise(r => { im.onload = () => { o.img = im; r(); }; im.onerror = () => { IMC.delete(key); r(); }; }); im.src = `out/footage/${id}/${pad(i + 1)}.jpg`;
    if (IMC.size > 60) { const old = [...IMC.entries()].filter(([, v]) => v.img).sort((a, b) => a[1].used - b[1].used).slice(0, IMC.size - 50); old.forEach(([k]) => IMC.delete(k)); }
  }
  if (!pre) NEED.push(IMC.get(key)?.p);
  return null;
}
const hash = n => { let x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
// a clip in the film window. u: seconds into the shot; o.from: seconds into the clip; o.speed; o.freeze (seconds into the shot it stops);
// o.push [s0, s1] over o.pushD seconds; o.year, o.film (the chip); o.dim 0…1 (under a card); o.roll 0…1 (the film slips off and stops)
function archive(t, id, t0, o = {}) {
  const F = FOOT[id] || { n: 1, fps: 24 }, u = t - t0, uu = o.freeze != null ? Math.min(u, o.freeze) : u;
  const fi = Math.floor(((o.from ?? 0) + uu * (o.speed ?? 1)) * 24 + 1e-6), running = o.freeze == null || u < o.freeze;
  const R = o.rect ?? FILM;
  // the strip: a dark band, the perforations on both sides (they run while the film runs)
  g.save(); g.fillStyle = '#0d0c0a'; g.fillRect(R.x - 40, R.y - 30, R.w + 80, R.h + 60);
  const off = ((running ? fi : Math.floor((o.from ?? 0) * 24 + (o.freeze ?? 0) * 24)) * 13) % 52;
  g.fillStyle = '#25231f';
  for (let y = R.y - 30 - off; y < R.y + R.h + 30; y += 52) { if (y + 26 < R.y - 30) continue; rr(R.x - 30, y, 16, 26, 4); g.fill(); rr(R.x + R.w + 14, y, 16, 26, 4); g.fill(); }
  g.restore();
  const roll = o.roll ?? 0, wx = running ? (hash(fi) - .5) * 2.4 : 0, wy = running ? (hash(fi + 7) - .5) * 3 : 0;
  const k = o.push ? lerp(o.push[0], o.push[1], ss(clamp(u / (o.pushD ?? 4)))) : 1;
  g.save(); rr(R.x, R.y, R.w, R.h, 8); g.clip();
  g.fillStyle = '#121110'; g.fillRect(R.x, R.y, R.w, R.h);
  const draw = img => {
    const sw = img.width, sh = img.height, cr = o.crop ?? 1, s = Math.max(R.w / sw, R.h / sh) * k * cr;
    const dx = R.x + R.w / 2 - sw * s / 2 + wx + (o.panX ?? 0) * u, dy = R.y + R.h / 2 - sh * s / 2 + wy + roll * R.h * 1.3;
    g.filter = F.color ? 'saturate(.72) contrast(1.05) sepia(.12) brightness(.97)' : 'grayscale(1) contrast(1.1) brightness(.95)';
    g.drawImage(img, dx, dy, sw * s, sh * s);
    if (roll > 0) g.drawImage(img, dx, dy - R.h * 1.3 - 26, sw * s, sh * s);   // the next frame coming down, the frame line between
    g.filter = 'none';
  };
  const img = fimg(id, fi);
  if (img) draw(img); else { g.fillStyle = '#3a3733'; g.fillRect(R.x, R.y, R.w, R.h); }
  if (img && running) for (let j = 1; j <= 4; j++) fimg(id, fi + j, true);
  if (roll > 0) { g.fillStyle = '#060606'; g.fillRect(R.x, R.y + roll * R.h * 1.3 - 26, R.w, 26); }
  // the grade: a warm soft light, a flicker, the vignette of an old lens, a hair of dust now and then
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(214,168,110,.22)'; g.fillRect(R.x, R.y, R.w, R.h); g.globalCompositeOperation = 'source-over';
  if (running) { g.fillStyle = `rgba(0,0,0,${.03 + hash(fi + 3) * .05})`; g.fillRect(R.x, R.y, R.w, R.h); }
  const vg = g.createRadialGradient(R.x + R.w / 2, R.y + R.h / 2, R.h * .38, R.x + R.w / 2, R.y + R.h / 2, R.w * .72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(R.x, R.y, R.w, R.h);
  if (running && hash(fi + 11) > .82) { g.strokeStyle = 'rgba(240,236,226,.35)'; g.lineWidth = 1.5; const hx = R.x + hash(fi + 13) * R.w, hy = R.y + hash(fi + 17) * R.h; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + 30, hy + 10, hx + 18 + hash(fi) * 30, hy + 40); g.stroke(); }
  if (o.dim) { g.fillStyle = `rgba(16,15,13,${.62 * o.dim})`; g.fillRect(R.x, R.y, R.w, R.h); }
  g.restore();
  if (!o.noChip) chip(t, `ARQUIVO · ${F.film ?? ''}${F.year ? ', ' + F.year : ''}`, R.x + 4, R.y - 44, o.chipA ?? 1);
}
function chip(t, s, x, y, a = 1) { text(s.toUpperCase(), x, y, { size: 22, w: 600, col: C.pedra, track: 2.5, a, pass: true, id: 'chip' }); }
// the 3D's frame: a dark top and bottom so the title and the captions read; the reconstruction chip
function frame3D(t) {
  let gr = g.createLinearGradient(0, 0, 0, 470); gr.addColorStop(0, 'rgba(20,19,17,.88)'); gr.addColorStop(1, 'rgba(20,19,17,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 470);
  gr = g.createLinearGradient(0, 1250, 0, 1920); gr.addColorStop(0, 'rgba(20,19,17,0)'); gr.addColorStop(.45, 'rgba(20,19,17,.8)'); gr.addColorStop(1, 'rgba(20,19,17,.92)'); g.fillStyle = gr; g.fillRect(0, 1250, 1080, 670);
  chip(t, 'RECONSTITUIÇÃO', 44, 452);
}
function ground() { g.fillStyle = C.carvao; g.fillRect(0, 0, 1080, 1920); }

// ============================================================ cards: headlines, numbers, the stamp, words ============================================================
// parts: [[text, colour], …] on one line (Newsreader), centred or from x
function runs(parts, x, y, size, a, id, o = {}) {
  g.save(); g.globalAlpha = clamp(a); g.font = `${o.it ? 'italic ' : ''}400 ${size}px Newsreader`; g.textBaseline = 'alphabetic'; g.letterSpacing = (o.track ?? -size * .015) + 'px';
  const ws = parts.map(([s]) => g.measureText(s).width), tw = ws.reduce((p, q) => p + q, 0); let cx = o.center ? x - tw / 2 : x;
  const x0 = cx; parts.forEach(([s, col], i) => { g.fillStyle = col ?? C.offwhite; g.fillText(s, cx, y); cx += ws[i]; });
  g.restore();
  if (TXT && a > .5) TXT.push({ id, text: parts.map(p => p[0]).join(''), x0, y0: y - size * .78, x1: x0 + tw, y1: y + size * .22, pass: o.pass ?? false });
  return tw;
}
// a headline as it ran: outlet and date on top (Inter), the headline (Newsreader), the key number in Perda. No logo, no page print.
function headline(t, tin, tout, H) {
  const a = eo(seg(t, tin, tin + .3)) * (1 - ss(seg(t, tout - .25, tout))); if (a <= 0) return;
  const lh = H.size * 1.18, h = 120 + H.lines.length * lh + 24, y = (H.y ?? 760) + 26 * (1 - eo(seg(t, tin, tin + .3))), x = 64, w = 952;
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(42,40,36,.97)'; rr(x, y, w, h, 18); g.fill(); g.strokeStyle = C.linha; g.lineWidth = 2; g.stroke();
  g.fillStyle = C.linha; g.fillRect(x + 40, y + 84, w - 80, 2); g.restore();
  text(H.outlet.toUpperCase(), x + 40, y + 60, { size: 24, w: 600, col: C.pedra, track: 2.5, a, id: 'hl-outlet' + H.id });
  text(H.date, x + w - 40, y + 60, { size: 24, w: 500, col: C.pedra, align: 'right', a, id: 'hl-date' + H.id, pass: true });
  H.lines.forEach((ln, i) => runs(ln, x + 40, y + 84 + 30 + (i + 1) * lh - lh * .25, H.size, a, 'hl' + H.id + i));
}
// a number card: the number (Newsreader, Perda), what it counts, its source
function statCard(t, tin, tout, S) {
  const a = eo(seg(t, tin, tin + .3)) * (1 - ss(seg(t, tout - .25, tout))); if (a <= 0) return;
  const y = S.y + 22 * (1 - eo(seg(t, tin, tin + .3))), h = S.h;
  g.save(); g.globalAlpha = a * .96; g.fillStyle = C.superficie; rr(64, y, 952, h, 18); g.fill(); g.globalAlpha = a; g.strokeStyle = C.linha; g.lineWidth = 2; g.stroke(); g.restore();
  runs([[S.num, C.perda]], 104, y + 150, 150, a, 'stat-n' + S.id, { pass: true });
  S.lines.forEach((ln, i) => runs([[ln]], S.lx ?? 104, y + (S.ly ?? 228) + i * 54, 44, a * eo(seg(t, tin + .15, tin + .45)), 'stat' + S.id + i));
  text(S.src, 104, y + h - 34, { size: 22, w: 500, col: C.pedra, a, id: 'stat-src' + S.id, pass: true });
}
// the stamp: a Perda frame and a word, slammed once (no bounce), a little tilted
function stamp(t, tAt, x, y, rot = -.12, s = 'VENDIDO', sz = 70) {
  if (t < tAt) return; const u = seg(t, tAt, tAt + .12), k = lerp(1.28, 1, eo(u)), a = eo(u) * .94;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.globalAlpha = a;
  g.font = `700 ${sz}px Inter`; g.letterSpacing = '8px'; const w = g.measureText(s).width + 56, h = sz * 1.45;
  g.strokeStyle = C.perda; g.lineWidth = 7; rr(-w / 2, -h / 2, w, h, 10); g.stroke(); g.lineWidth = 2.5; rr(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20, 6); g.stroke();
  g.fillStyle = C.perda; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 4, 4);
  g.restore();
  if (TXT && a > .5) TXT.push({ id: 'stamp' + tAt.toFixed(2), text: s, x0: x - 170, y0: y - 60, x1: x + 170, y1: y + 60, pass: false });
}
// words that land one by one on the word that says them, stacked; o.strike (time): a Perda line through them all
function wordStack(t, items, x, y0, o = {}) {
  const size = o.size ?? 72, lh = size * 1.12, a0 = o.a ?? 1;
  items.forEach((it, i) => {
    const a = eo(seg(t, it.t - .04, it.t + .18)) * a0; if (a <= 0) return;
    const y = y0 + i * lh + 14 * (1 - eo(seg(t, it.t - .04, it.t + .2)));
    g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 18; const w = runs([[it.s, it.col ?? C.offwhite]], x, y, size, a, 'word' + it.s, { it: o.it }); g.restore();
    if (o.strike != null && t > o.strike + i * .07) { const st = eo(seg(t, o.strike + i * .07, o.strike + i * .07 + .22)); g.save(); g.strokeStyle = C.perda; g.lineWidth = 6; g.lineCap = 'round'; g.globalAlpha = a; g.beginPath(); g.moveTo(x - 6, y - size * .3); g.lineTo(x - 6 + (w + 12) * st, y - size * .3); g.stroke(); g.restore(); }
  });
}

// ============================================================ the world map (Natural Earth 1:110m) ============================================================
let MAPP = null;
function mapPaths() { if (MAPP) return MAPP; MAPP = WORLD.polys.map(p => { const P = new Path2D(); for (let i = 0; i < p.p.length; i += 2) i ? P.lineTo(p.p[i], p.p[i + 1]) : P.moveTo(p.p[i], p.p[i + 1]); P.closePath(); return { P, r: p.r, i: p.i }; }); return MAPP; }
// lit: {W, E, A} 0…1 per region; kor: 0…1 (Korea in Perda, a ring)
function worldMap(x, y, w, a, lit, kor = 0) {
  const k = w / WORLD.w; g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(k, k);
  for (const p of mapPaths()) {
    const L = p.i === 'KOR' ? Math.max(kor, lit[p.r] ?? 0) : (lit[p.r] ?? 0);
    g.fillStyle = p.i === 'KOR' && kor > .5 ? C.perda : mix('#2A2824', '#7B776B', L); g.fill(p.P);
    g.strokeStyle = mix('#3D3A35', '#AEA897', L * .6); g.lineWidth = 1 / k; g.stroke(p.P);
  }
  g.restore();
}
const KOR_XY = () => { const P = WORLD.polys.find(p => p.i === 'KOR').p; let sx = 0, sy = 0; for (let i = 0; i < P.length; i += 2) { sx += P[i]; sy += P[i + 1]; } return [sx / (P.length / 2), sy / (P.length / 2)]; };

// ============================================================ a phone in 2D (the dating app, the ads) ============================================================
const PH2 = { x: 325, y: 500, w: 430, h: 860 };
function phone2D(t, draw, o = {}) {
  const P = o.rect ?? PH2;
  g.save(); g.fillStyle = C.preto; rr(P.x - 14, P.y - 14, P.w + 28, P.h + 28, 58); g.fill(); g.strokeStyle = C.linha; g.lineWidth = 3; g.stroke();
  rr(P.x, P.y, P.w, P.h, 46); g.clip(); g.fillStyle = C.carvao; g.fillRect(P.x, P.y, P.w, P.h);
  draw(P); g.restore();
  g.save(); g.fillStyle = C.preto; rr(P.x + P.w / 2 - 60, P.y + 12, 120, 30, 15); g.fill(); g.restore();
}
// the dating app: one profile card after another (a silhouette, no face, no name), swiped away, forever; the heart and the cross
function datingFeed(t, t0, P, o = {}) {
  const per = o.per ?? .62, u = Math.max(0, t - t0), n = Math.floor(u / per), f = (u % per) / per;
  const cx = P.x + P.w / 2, cw = P.w - 56, ch = P.h * .66, cy = P.y + 90;
  for (let j = 2; j >= 0; j--) {
    const idx = n + j, out = j === 0 ? eio(seg(f, .45, 1)) : 0, dir = (hash(idx) > .5 ? 1 : -1);
    const s = 1 - j * .04 + (j > 0 ? .04 * eio(seg(f, .45, 1)) : 0);
    g.save(); g.translate(cx + dir * out * P.w * 1.1, cy + ch / 2 + j * 14 - (j > 0 ? 14 * eio(seg(f, .45, 1)) : 0)); g.rotate(dir * out * .35); g.scale(s, s);
    g.fillStyle = mix('#2A2824', '#37342F', hash(idx + 5)); rr(-cw / 2, -ch / 2, cw, ch, 26); g.fill();
    g.fillStyle = mix('#5a554d', '#7B776B', hash(idx + 9)); circle(0, -ch * .12, cw * .16); g.fill();
    g.beginPath(); g.ellipse(0, ch * .2, cw * .3, ch * .17, 0, PI, 0); g.fill();
    g.fillStyle = C.linha; rr(-cw / 2 + 28, ch / 2 - 92, cw * .5, 22, 11); g.fill(); rr(-cw / 2 + 28, ch / 2 - 56, cw * .32, 18, 9); g.fill();
    g.restore();
  }
  const by = P.y + P.h - 110, press = bell(f, .25, .55);
  g.save(); g.lineWidth = 4; g.strokeStyle = C.grafite; circle(cx - 80, by, 40); g.stroke(); cross(cx - 80, by, 13);
  g.strokeStyle = C.offwhite; g.fillStyle = press > .1 ? 'rgba(226,135,111,' + (.5 * press) + ')' : 'rgba(0,0,0,0)'; circle(cx + 80, by, 40 * (1 - .08 * press)); g.fill(); g.stroke(); pen(4, C.offwhite); heart(cx + 80, by + 2, 17); g.stroke(); g.restore();
}
// the ads: the feed of the app, every other card "Patrocinado"
function adsFeed(t, t0, P, speed = 260) {
  const u = Math.max(0, t - t0), step = 300, off = (u * speed) % step, n0 = Math.floor(u * speed / step);
  for (let i = -1; i < 4; i++) {
    const y = P.y + 70 + i * step - off, idx = i + n0, ad = idx % 2 === 0;
    g.fillStyle = ad ? '#37342F' : C.superficie; rr(P.x + 22, y, P.w - 44, step - 26, 22); g.fill();
    if (ad) { g.save(); g.font = '600 20px Inter'; g.letterSpacing = '1.5px'; g.fillStyle = C.pedra; g.fillText('PATROCINADO', P.x + 44, y + 40); g.restore();
      g.fillStyle = mix('#7B776B', '#AEA897', hash(idx)); rr(P.x + 44, y + 62, P.w - 88, step - 150, 14); g.fill(); g.fillStyle = C.offwhite; rr(P.x + 44, y + step - 74, 120, 34, 17); g.fill(); }
    else { g.fillStyle = C.grafite; circle(P.x + 70, y + 56, 24); g.fill(); g.fillStyle = C.linha; rr(P.x + 108, y + 46, 150, 18, 9); g.fill(); rr(P.x + 44, y + 98, P.w - 88, step - 150, 14); g.fill(); }
  }
  if (TXT) TXT.push({ id: 'ads', text: 'PATROCINADO', x0: P.x + 44, y0: P.y + 90, x1: P.x + 200, y1: P.y + 116, pass: true });
}

// ============================================================ the 3D: sets, camera, tags ============================================================
function use3D(set) {
  St.pod.visible = set === 'pod'; St.lab.visible = mouse.visible = lever.visible = set === 'lab';
  St.club.visible = tower.visible = set === 'club'; clubLights.forEach(l => { l.visible = set === 'club'; });
  St.table.visible = set === 'table'; St.hideAll();
}
function orbit(c) {
  camera.position.copy(c.T).add(V3(Math.sin(c.az) * Math.cos(c.el), Math.sin(c.el), Math.cos(c.az) * Math.cos(c.el)).multiplyScalar(c.d));
  camera.fov = c.fov ?? 30; camera.updateProjectionMatrix(); camera.lookAt(c.T); camera.updateMatrixWorld();
  post.dof.focus = c.d; post.dof.aper = c.aper ?? 14; post.dof.maxCoc = c.coc ?? 8;
}
const CK = (T, az, el, d, fov = 30, aper = 14, coc = 8) => ({ T, az, el, d, fov, aper, coc });
const camLerp = (A, B, u) => ({ T: A.T.clone().lerp(B.T, u), az: lerp(A.az, B.az, u), el: lerp(A.el, B.el, u), d: lerpZ(A.d, B.d, u), fov: lerp(A.fov, B.fov, u), aper: lerp(A.aper, B.aper, u), coc: lerp(A.coc, B.coc, u) });
function track(t, K, ease = eio) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) return camLerp(K[i - 1][1], K[i][1], ease(seg(t, K[i - 1][0], K[i][0])));
  return K.at(-1)[1];
}
function project(p) { const v = p.clone().project(camera); return { x: (v.x + 1) / 2 * 1080, y: (1 - v.y) / 2 * 1920, z: v.z, d: camera.position.distanceTo(p) }; }
const loc = (root, yaw, x, y, z) => V3(x, y, z).applyAxisAngle(V3(0, 1, 0), yaw).add(root);
// a number over a point of the world (no glow: a dark balloon, an off-white or Perda outline)
function tagAt(t, p, s, col, t0, o = {}) {
  const q = project(p); if (q.z > 1 || t < t0) return;
  const u = eo(seg(t, t0, t0 + .16)), k = (o.k ?? 1) * lerp(.7, 1, u), a = u * (o.a ?? 1); if (a <= .01) return;
  const x = q.x, y = q.y;
  g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(k, k);
  g.font = '800 46px Montserrat'; const w = Math.max(64, g.measureText(s).width + 40), h = 64;
  g.beginPath(); g.roundRect(-w / 2, -h - 14, w, h, 16); g.moveTo(-11, -14); g.lineTo(0, 0); g.lineTo(11, -14);
  g.fillStyle = 'rgba(36,34,31,.94)'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = col; g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, -h / 2 - 12);
  g.restore();
  if (TXT && a > .5) TXT.push({ id: o.id ?? s, text: s, x0: x - w / 2 * k, y0: y - (h + 14) * k, x1: x + w / 2 * k, y1: y - 14 * k, pass: o.pass ?? true });
}
function recDot(t, p, ph = 0) { const q = project(p); if (q.z > 1) return; if (Math.floor(t * 2 + ph) % 2) return; g.save(); g.fillStyle = C.perda; circle(q.x, q.y, 7); g.fill(); g.restore(); }

// ============================================================ shots ============================================================
const SHOTS = [];
// 2D layers that ride over a shot (cards over the 3D)
const OVER = {};
function shot2d(id, draw) { (OVER[id] = OVER[id] || []).push(draw); }
const shot = (id, t0, draw, kind = '2d') => SHOTS.push({ id, t0, draw, kind });
const LINE = {};
const idle = (t, ph = 0) => .006 * Math.sin(t * 2.1 + ph);
const SITH = { root: V3(0, 0, 0), hy: .62, yaw: .12 };
const hostSit = (t, o = {}) => host.pose({ ...SITH, legs: 'sit', lean: (o.lean ?? -.04) + idle(t), R: loc(SITH.root, SITH.yaw, -.11, .66, .32), L: loc(SITH.root, SITH.yaw, .11, .66, .32), look: o.look, pitch: o.pitch ?? .05, eyes: o.eyes ?? 1, big: o.big ?? 0 });

// ---------- 1 · l01: the interviewee at the mic; behind him, his friends in the dark: a zero over each ----------
{
  const tNen = wd('l01', 'nenhum') - .15, tZero = wd('l01', 'zero') - .02, tNing = wd('l01', 'ninguém') - .05;
  LINE.pod1 = { tNen, tZero, tNing };
  const FR = [-.84, -.42, 0, .42, .84];
  shot('pod1', 0, t => {
    use3D('pod'); setPlace(St.POD, { kx: .2, kz: .4, angle: .75, key: 46, tz: -.6, rim: 1.4 });
    hostSit(t, { look: t < tNen + .6 ? V3(-.3, 1.15, 2.5) : V3(.6, 1.2, 3) });
    const dimF = seg(t, tNing, tNing + .5);
    FR.forEach((x, i) => extras[i].pose({ root: V3(x, 0, -1.7 - (i % 2) * .35), legs: 'stand', yaw: -x * .1, lean: idle(t, i) - .02, look: V3(x * .5, 1.4, 4), pitch: 0 }));
    orbit(track(t, [[0, CK(V3(0, 1.02, .1), .6, .05, 3.0, 30, 12, 6)], [tNen, CK(V3(0, 1.02, .05), .52, .05, 3.3, 30, 12, 6)], [tZero - .05, CK(V3(0, 1.1, -.85), .2, .06, 6.4, 30, 6, 4)], [T1('l01') + .2, CK(V3(0, 1.1, -.85), .16, .07, 6.8, 30, 6, 4)]]));
    FR.forEach((x, i) => tagAt(t, V3(x, 1.86, -1.7 - (i % 2) * .35), '0', C.perda, tZero + i * .07, { a: 1 - .45 * dimF, id: 'zero' + i }));
  }, '3d');
  sfx(0, 'open'); sfx(tNen, 'reveal'); FR.forEach((_, i) => sfx(tZero + i * .07, 'tag', { k: i })); sfx(tNing, 'low');
}

// ---------- 2 · l02: babies on parade (1950), a flash; they dim away ----------
{
  const t0 = T0('l02') - .08;
  shot('babies', t0, t => { ground(); archive(t, 'babies', t0, { push: [1.02, 1.1], pushD: 1.3, dim: seg(t, T1('l02') - .3, T0('l03') - .1) }); }, '2d');
  sfx(t0, 'cut', { k: 0 });
}

// ---------- 3 · l03: the mouse alone in the glass box; the lever ----------
{
  const t0 = T0('l03') - .1, tMal = wd('l03', 'maltratar') - .1, tFil = wd('l03', 'filhote'), tSer = wd('l03', 'tipo') - .05;
  LINE.lab = { tMal, tSer };
  shot('lab', t0, t => {
    use3D('lab'); setPlace(St.LAB, { kx: .1, kz: .2, angle: .42, key: 34, keyC: 0xf0f0ea, rim: .5, rimC: 0xaea897, hemi: .25, exp: 1.06 });
    const B = St.BOX, base = V3(St.LAB.x, B.y + .012, 0), lv = V3(St.LAB.x - B.w / 2 + .12, B.y + .012, -B.d / 2 + .1);
    const go = eio(seg(t, t0 + .4, tMal + .5)), press = [tMal + .7, tFil - .1, tFil + .45, tSer + .3].reduce((q, s) => q + bell(t, s, s + .32), 0);
    const P = V3(St.LAB.x + .12, B.y + .012, .06).lerp(lv, go);
    const LV = lever.position; mouse.position.copy(P); mouse.rotation.set(-.55 * press * go, Math.atan2(LV.x - P.x, LV.z - P.z) * go + (1 - go) * (-.6 + .2 * Math.sin(t * 3)), 0, 'YXZ');
    mouse.position.y += .03 * press * go;
    lever.rotation.x = .35 * press * go;
    const tg = V3(St.LAB.x - .12, B.y + .1, -.08);
    orbit(track(t, [[t0, CK(V3(St.LAB.x, B.y + .16, 0), -.55, .3, 3.0, 30, 10, 5)], [tMal, CK(V3(St.LAB.x - .05, B.y + .14, -.03), -.62, .26, 2.5, 30, 12, 6)], [tSer, CK(V3(St.LAB.x - .17, B.y + .1, -.1), -.75, .2, 1.75, 30, 14, 7)], [T1('l03') + .2, CK(V3(St.LAB.x - .18, B.y + .1, -.11), -.78, .19, 1.6, 30, 14, 7)]]));
  }, '3d');
  sfx(t0, 'lab'); [tMal + .7, tFil - .1, tFil + .45, tSer + .3].forEach((x, i) => sfx(x + .12, 'lever', { k: i }));
}

// ---------- 4 · l04–l06: plenty (Design for Dreaming, 1956); the headline; the map: everywhere ----------
{
  const t0 = T0('l04') - .1, tNing = wd('l04', 'e ninguém') - .12, tMap = T0('l05') - .05, tOc = wd('l05', 'ocidente') - .1, tOr = wd('l05', 'oriente') - .1, tTodo = wd('l05', 'todo lugar') - .1;
  const tNum = tTodo + .55, tKor = tNum + 1.1, tOut = p_('l06', 1) - .1, tFood = wd('l04', 'as pessoas') - .1;
  LINE.plenty = { tNing, tMap, tOut };
  const HL = { id: 'ibge', outlet: 'Agência Brasil', date: '10/12/2025', size: 54, lines: [[['Número de nascimentos cai '], ['5,8%', C.perda], [' em']], [['2024; sexto recuo consecutivo']]] };
  shot('plenty', t0, t => {
    ground();
    const up = eio(seg(t, tMap - .1, tMap + .45));
    const dimA = Math.max(seg(t, tNing - .1, tNing + .3) * .85, up);
    if (t < tFood) archive(t, 'dfd_cars', t0, { push: [1.0, 1.05], pushD: 2 });
    else if (t < tMap + .4) archive(t, 'dfd_food', tFood, { push: [1.0, 1.07], pushD: 4, dim: dimA, chipA: 1 - up });
    if (up > 0) { const a = up; g.save(); g.fillStyle = `rgba(23,22,20,${a})`; g.fillRect(0, 440, 1080, 900); g.restore();
      const lit = { W: eo(seg(t, tOc, tOc + .35)), E: eo(seg(t, tOr, tOr + .35)), A: eo(seg(t, tTodo, tTodo + .35)) };
      if (t > tTodo) { lit.W = lit.E = Math.max(lit.W, lit.E); }
      worldMap(40, 770, 1000, a, lit, eo(seg(t, tKor, tKor + .3)));
      // the numbers: children per woman in the world, 1990 → 2024; South Korea, 2023
      const na = eo(seg(t, tNum, tNum + .3)) * a;
      text('FILHOS POR MULHER', 64, 1206, { size: 24, w: 600, col: C.pedra, track: 2.5, a: na, id: 'map-lab' });
      const nw = runs([['3,31 ', C.pedra], ['→ ', C.pedra], ['2,25', C.perda]], 64, 1294, 76, na, 'map-num');
      text('no mundo, de 1990 a 2024', 64 + nw + 28, 1284, { size: 32, w: 500, col: C.offwhite, a: na, id: 'map-years' });
      const ka = eo(seg(t, tKor, tKor + .3)) * a;
      if (ka > 0) { const [kx, ky] = KOR_XY(), X = 40 + kx, Y = 770 + ky; g.save(); g.globalAlpha = ka; g.strokeStyle = C.perda; g.lineWidth = 3; circle(X, Y, 16); g.stroke();
        g.beginPath(); g.moveTo(X, Y - 18); g.lineTo(X, 716); g.stroke(); g.restore();
        const w = runs([['Coreia do Sul, 2023: ', C.offwhite], ['0,72', C.perda]], 0, -100, 40, 0, 'x0');
        runs([['Coreia do Sul, 2023: ', C.offwhite], ['0,72', C.perda]], Math.min(X + 30, 1016) - w, 700, 40, ka, 'kor');
      }
      text('Fontes: ONU, World Population Prospects 2024 · Statistics Korea, 2024', 64, 1342, { size: 20, w: 500, col: C.pedra, a: na, pass: true, id: 'map-src' });
    }
    headline(t, tNing, tMap + 2.9, { ...HL, y: lerp(760, 466, up) });
  }, '2d');
  sfx(t0, 'cut', { k: 1 }); sfx(tFood, 'cut', { k: 1.5 }); sfx(tNing, 'card'); sfx(tMap, 'map'); [tOc, tOr, tTodo].forEach((x, i) => sfx(x, 'region', { k: i })); sfx(tNum, 'num'); sfx(tKor, 'tag', { k: 4, low: 1 });
}

// ---------- 5 · l06–l07: the prom (1946, 1961): everybody dancing ----------
{
  const t0 = p_('l06', 1) - .1, t1 = T0('l07') - .08, tCut = wd('l07', 'ninguém dança') - .1;
  LINE.prom = { t0, t1, tCut };
  shot('prom46', t0, t => { ground(); archive(t, 'jprom', t0, { push: [1.0, 1.05], pushD: 3 }); }, '2d');
  shot('prom61', t1, t => { ground(); archive(t, 'prom61', t1, { push: [1.02, 1.07], pushD: 3 }); }, '2d');
  sfx(t0, 'cut', { k: 2 }); sfx(t1, 'cut', { k: 3 });
}

// ---------- 6 · l07–l10: the club of today: nobody dances; phones up; the boy and the girl; everything watched ----------
{
  const t0 = wd('l07', 'ninguém dança') - .1, tGrav = wd('l08', 'gravado') - .25, tSe2 = p_('l09', 0) - .05, tErr = wd('l09', 'errado') - .1, tGrav2 = wd('l09', 'gravado', 1) - .15;
  const tVig = T0('l10') - .1, tEnd = T0('l11') - .12;
  LINE.club = { t0, tGrav, tSe2, tErr, tGrav2, tVig };
  const NEAR = [[-1.15, .35, .5], [1.2, .2, -.6], [-.55, -.5, .2], [.65, -.45, -.3], [1.75, -.9, -.9], [-1.8, -.7, .9]];
  const BOY0 = V3(St.CLUB.x - .95, 0, 1.05), BOY1 = V3(St.CLUB.x - .22, 0, .78), GIRL = V3(St.CLUB.x + .3, 0, .72);
  shot('club', t0, t => {
    use3D('club'); setPlace(St.CLUB, { kx: .3, kz: 1.2, angle: .6, key: 22, keyC: 0xffe6cc, tz: .4, rim: 2.2, rimC: 0xe2876f, hemi: .22, exp: 1.12, fill: .25 });
    clubLights.forEach((l, i) => { l.target.position.set(St.CLUB.x + 1.8 * Math.sin(t * .5 + i * 2.1), 0, .3 + 1.2 * Math.cos(t * .4 + i)); l.intensity = 14; });
    const up = eio(seg(t, tGrav, tGrav + .7)), boyP = BOY0.clone().lerp(BOY1, eio(seg(t, tSe2, tErr - .1))), walking = t > tSe2 && t < tErr - .1;
    const turn = t > tGrav2 - .1 ? eio(seg(t, tGrav2 - .1, tGrav2 + .5)) : 0;
    setCrowd(up, turn > .5 ? boyP : null, t);
    // the near ones: standing still, phones up in front of their faces from "gravado"; on the second "gravado" they turn to him
    NEAR.forEach(([x, z, yaw], i) => {
      const root = V3(St.CLUB.x + x, 0, z), f = extras[i + 1], yw = lerp(yaw, Math.atan2(boyP.x - root.x, boyP.z - root.z), turn);
      const head = loc(root, yw, 0, 1.43, .09), u = clamp(up * 1.5 - i * .1), ph = PHONES[i];
      const hp = loc(root, yw, 0, lerp(1.0, 1.42, u), lerp(.25, .34, u));
      f.pose({ root, legs: 'stand', yaw: yw, lean: idle(t, i), R: hp.clone().add(loc(V3(0, 0, 0), yw, -.04, -.06, 0)), L: hp.clone().add(loc(V3(0, 0, 0), yw, .04, -.06, 0)), look: u > .3 ? hp : null, pitch: u > .3 ? 0 : .18 - .1 * i % .2 });
      ph.g.visible = true; ph.g.position.copy(hp); ph.g.rotation.set(0, yw + PI, 0); screen(ph.T, u > .5 ? 'rec' : 'scroll', t, { ph: i * .37 });
    });
    // the boy walks to her; she turns away; he stops
    const yawB = Math.atan2(GIRL.x - boyP.x, GIRL.z - boyP.z);
    extras[0].pose({ root: boyP, legs: 'stand', yaw: yawB, step: walking ? (t - tSe2) * 1.6 : 0, stride: walking ? .14 : 0, lean: -.02, look: t > tGrav2 + .2 ? V3(St.CLUB.x - .2, 1.3, 3) : V3(GIRL.x, 1.4, GIRL.z), big: bell(t, tGrav2, tGrav2 + 2.2) });
    const away = eio(seg(t, tErr, tErr + .5));
    girl.pose({ root: GIRL, legs: 'stand', yaw: lerp(-1.9, .9, away), lean: idle(t, 3), look: away > .5 ? null : boyP.clone().add(V3(0, 1.45, 0)) });
    // the tower of phones: lit from "Tudo é vigiado"
    const lit = t > tVig - .05;
    TOWER_PH.forEach((o, i) => screen(o.p.T, lit ? 'rec' : 'off', t, { ph: i * .21 }));
    orbit(track(t, [[t0, CK(V3(St.CLUB.x, 1.2, 0), .1, .1, 9.5, 30, 5, 3)], [tGrav, CK(V3(St.CLUB.x, 1.25, .1), .06, .09, 8.4, 30, 5, 3)], [tSe2, CK(V3(St.CLUB.x - .32, 1.5, .75), .18, .06, 5.8, 30, 7, 4)], [tGrav2 + .3, CK(V3(St.CLUB.x - .3, 1.52, .75), .22, .07, 5.2, 30, 7, 4)],
      [tVig, CK(V3(St.CLUB.x, 1.9, -.4), .05, .3, 11, 30, 4, 3)], [tEnd, CK(V3(St.CLUB.x, 2.2, -.4), .02, .5, 12.5, 30, 4, 3)]]));
    // REC dots over the near phones, a view counter over the boy after it goes wrong
    if (up > .5) NEAR.forEach((_, i) => recDot(t, PHONES[i].g.position.clone().add(V3(0, .1, 0)), i * .37));
    if (t > tGrav2) { const q = project(boyP.clone().add(V3(0, 1.95, 0))), n = Math.round(12480 * eio(seg(t, tGrav2, tGrav2 + 2))); const s = n.toLocaleString('pt-BR');
      g.save(); g.globalAlpha = eo(seg(t, tGrav2, tGrav2 + .2)) * (1 - seg(t, tVig + .3, tVig + .6)); g.fillStyle = 'rgba(36,34,31,.94)'; g.font = '700 40px Inter'; const w = g.measureText(s).width + 96; rr(q.x - w / 2, q.y - 34, w, 68, 34); g.fill();
      pen(4, C.offwhite); g.beginPath(); g.ellipse(q.x - w / 2 + 40, q.y, 18, 11, 0, 0, TAU); g.stroke(); circle(q.x - w / 2 + 40, q.y, 5); g.fillStyle = C.offwhite; g.fill(); g.fillText(s, q.x - w / 2 + 70, q.y + 14); g.restore();
      if (TXT) TXT.push({ id: 'views', text: '12.480', x0: q.x - 100, y0: q.y - 34, x1: q.x + 100, y1: q.y + 34, pass: true }); }
  }, '3d');
  // the number: 49% of Gen Z hold back on the dance floor
  shot2d('club', t => statCard(t, wd('l09', 'você tem') - .2, tGrav2 + .1, { id: 'gz', y: 470, h: 330, num: '49%', lx: 420, ly: 96, lines: ['da geração Z se seguram', 'na pista de dança, por', 'medo de serem filmados'], src: 'Pesquisa LifeStance Health/Dynata · EUA · jul. 2026' }));
  sfx(t0, 'club'); sfx(tGrav, 'rec'); sfx(wd('l09', 'você tem') - .2, 'card'); sfx(tErr, 'turn'); sfx(tGrav2, 'rec', { k: 1 }); sfx(tGrav2 + .1, 'counter', { d: 2 }); sfx(tVig, 'tower');
}

// ---------- 7 · l11: why: the interviewee; technology, social media, AI, algorithm ----------
{
  const t0 = T0('l11') - .12, W4 = [['Tecnologia.', wd('l11', 'tecnologia')], ['Rede social.', wd('l11', 'rede social')], ['IA.', wd('l11', 'é ia') + .1], ['Algoritmo.', wd('l11', 'algoritmo')]];
  const tOut = wd('l12', 'namoro') + .1;
  LINE.why = { t0, tOut, W4 };
  shot('why', t0, t => {
    use3D('pod'); setPlace(St.POD, { kx: -.3, kz: .5, angle: .5, key: 40, rim: 1.6 });
    hostSit(t, { look: V3(1.4, 1.2, 3), lean: -.06 });
    orbit(track(t, [[t0, CK(V3(-.3, 1.0, .1), -.45, .06, 3.2, 30, 12, 6)], [tOut, CK(V3(-.28, 1.02, .1), -.4, .05, 2.7, 30, 13, 6)]], x => x));
  }, '3d');
  shot2d('why', t => wordStack(t, W4.map(([s, x], i) => ({ s, t: x - .05, col: i === 3 ? C.perda : C.offwhite })), 64, 560, { size: 84 }));
  W4.forEach(([, x], i) => sfx(x - .05, 'word', { k: i }));
}

// ---------- 8 · l12–l13: dating, 1950 (What to Do on a Date): the call; the date; the app that wants you back ----------
{
  const t0 = wd('l12', 'namoro') + .1, tBike = T0('l13') - .1, tApp = p_('l13', 0) - .1, tHl = tApp + .6;
  LINE.date = { t0, tBike, tApp, tHl };
  shot('call', t0, t => { ground(); archive(t, 'dd_dial', t0, { push: [1.0, 1.06], pushD: 3 }); }, '2d');
  shot('bike', tBike, t => { ground(); archive(t, 'wtd_bike', tBike, { push: [1.04, 1.0], pushD: 2.4 }); }, '2d');
  shot('app', tApp, t => {
    ground();
    phone2D(t, P => datingFeed(t, tApp, P));
    g.save(); g.fillStyle = `rgba(23,22,20,${.35 * eo(seg(t, tHl, tHl + .3))})`; g.fillRect(0, 440, 1080, 960); g.restore();
    headline(t, tHl, wd('l14', 'namoro') - .25, { id: 'tinder', outlet: 'Olhar Digital', date: '15/02/2024', size: 54, y: 700, lines: [[['Tinder é processado sob acusação']], [['de '], ['viciar', C.perda], [' os usuários']]] });
  }, '2d');
  sfx(t0, 'cut', { k: 4 }); sfx(tBike, 'cut', { k: 5 }); sfx(tApp, 'phone'); sfx(tHl, 'card');
}

// ---------- 9 · l14: the rules of dating, sold: the title cards of 1950, stamped; then the ads ----------
{
  const t0 = wd('l14', 'namoro') - .25, tS1 = wd('l14', 'namoro') + .25, tS2 = wd('l14', 'convivência') + .3, tAds = p_('l14', 3) - .05, tEnd = T0('l15') - .12;
  LINE.sold = { t0, tS1, tS2, tAds };
  const RA = { x: 120, y: 472, w: 540, h: 405 }, RB = { x: 420, y: 962, w: 540, h: 405 };
  shot('sold', t0, t => {
    ground();
    const b = eo(seg(t, tS1 + .35, tS1 + .65));
    archive(t, 'dd_card', t0, { rect: RA, freeze: 0 });
    if (b > 0) { g.save(); g.globalAlpha = b; archive(t, 'dwyf_title', t0, { rect: RB, freeze: 0 }); g.restore(); }
    stamp(t, tS1, RA.x + RA.w / 2 + 40, RA.y + RA.h / 2 + 40, -.14);
    stamp(t, tS2, RB.x + RB.w / 2 - 30, RB.y + RB.h / 2 + 30, .1);
  }, '2d');
  shot('ads', tAds, t => { ground(); phone2D(t, P => adsFeed(t, tAds, P, lerp(260, 620, seg(t, wd('l14', 'empresas que'), tEnd)))); }, '2d');
  sfx(t0, 'paper'); sfx(tS1, 'stamp'); sfx(tS1 + .35, 'paper', { k: 1 }); sfx(tS2, 'stamp', { k: 1 }); sfx(tAds, 'phone', { k: 1 });
}

// ---------- 10 · l15–l16: the wild west (The Great Train Robbery, 1903) ----------
{
  const t0 = T0('l15') - .12, tB = p_('l15', 0) - .05, tB2 = wd('l15', 'que a gente tem') - .1, tC = T0('l16') - .1, tD = wd('l16', 'cada um') - .1, tE = wd('l16', 'tipo') - .1;
  LINE.west = { t0, tB, tB2, tC, tD, tE };
  [['gtr_a', t0], ['gtr_b', tB], ['gtr_b2', tB2], ['gtr_c', tC], ['gtr_d', tD], ['gtr_e', tE]].forEach(([id, ts], i) => {
    shot('west' + i, ts, t => { ground(); archive(t, id, ts, { push: [1.0, 1.05], pushD: 3.5 }); }, '2d');
    sfx(ts, 'cut', { k: 6 + i });
  });
}

// ---------- 11 · l17: the generations before (A Date With Your Family, 1950); mine (the table today); the train that runs loose ----------
{
  const t0 = T0('l17') - .12, tMin = wd('l17', 'e a minha') - .1, tLoose = wd('l17', 'as gerações', 1) - .1, tEnd = T0('l18') - .12;
  LINE.gens = { t0, tMin, tLoose };
  const tF2 = wd('l17', 'como sociedade') - .1;
  shot('family', t0, t => { ground(); archive(t, 'dwyf_table', t0, { push: [1.0, 1.05], pushD: 4 }); }, '2d');
  shot('family2', tF2, t => { ground(); archive(t, 'dwyf_table2', tF2, { push: [1.03, 1.0], pushD: 3 }); }, '2d');
  sfx(tF2, 'cut', { k: 11.5 });
  shot('today', tMin, t => {
    use3D('table'); setPlace(St.TABLE, { kx: .2, kz: .2, angle: .5, key: 26, keyC: 0xffe6cc, rim: 1.0, hemi: .2, exp: 1.12 });
    const SEATS = [[-.4, -.62, 0], [.4, -.62, 0], [-.4, .62, PI], [.4, .62, PI]];
    SEATS.forEach(([x, z, yaw], i) => {
      const root = V3(St.TABLE.x + x, 0, z), f = extras[i], hp = loc(root, yaw, 0, .86, .3), ph = PHONES[i];
      f.pose({ root, hy: .5, legs: 'sit', yaw, lean: -.12 + idle(t, i), R: hp.clone().add(loc(V3(0, 0, 0), yaw, -.04, -.03, 0)), L: hp.clone().add(loc(V3(0, 0, 0), yaw, .04, -.03, 0)), look: hp });
      ph.g.visible = true; ph.g.position.copy(hp); ph.g.rotation.set(-1.0, yaw, 0, 'YXZ'); screen(ph.T, 'scroll', t + i * 1.3, { speed: 70 + i * 15 });
    });
    orbit(track(t, [[tMin, CK(V3(St.TABLE.x, .8, 0), .95, .45, 5.8, 30, 6, 4)], [tLoose, CK(V3(St.TABLE.x, .82, 0), .85, .42, 5.2, 30, 7, 4)]], x => x));
  }, '3d');
  shot('loose', tLoose, t => { ground(); archive(t, 'gtr_loco', tLoose, { push: [1.0, 1.06], pushD: 4 }); }, '2d');
  sfx(t0, 'cut', { k: 11 }); sfx(tMin, 'today'); sfx(tLoose, 'cut', { k: 12 });
}

// ---------- 12 · l18–l19: the promise (1956: the future); democracy, freedom, happiness, growth; "E cadê isso?": the film slips and stops ----------
{
  const t0 = T0('l18') - .12, tB = wd('l18', 'vai ter') - .15, W4 = [['democracia', wd('l18', 'democracia')], ['liberdade', wd('l18', 'liberdade')], ['felicidade', wd('l18', 'felicidade')], ['crescimento econômico', wd('l18', 'crescimento')]];
  const tCad = T0('l19') - .05, tRoll = tCad + .1, tStop = T1('l19') + .1, tEnd = T0('l20') - .12;
  LINE.promise = { t0, tB, W4, tCad, tStop };
  shot('promise', t0, t => { ground(); archive(t, 'dfd_future', t0, { push: [1.0, 1.06], pushD: 4 }); }, '2d');
  shot('promise2', tB, t => {
    ground();
    const roll = t > tRoll ? Math.min(1, Math.pow(seg(t, tRoll, tStop), .7)) : 0, gone = seg(t, tStop, tStop + .25);
    if (gone < 1) { g.save(); g.globalAlpha = 1 - gone; archive(t, 'honey', tB, { push: [1.0, 1.05], pushD: 4, freeze: tRoll - tB, roll: roll * .55, chipA: 1 - roll }); g.restore(); }
    { const gb = g.createLinearGradient(0, 900, 0, 1290); gb.addColorStop(0, 'rgba(16,15,13,0)'); gb.addColorStop(1, 'rgba(16,15,13,.7)'); g.fillStyle = gb; g.fillRect(FILM.x, 900, FILM.w, 390); }
    wordStack(t, W4.map(([s, x]) => ({ s, t: x - .05 })), 76, 960, { size: 76, it: true, strike: tCad + .05 });
  }, '2d');
  W4.forEach(([, x], i) => sfx(x - .05, 'word', { k: i, up: 1 })); sfx(t0, 'cut', { k: 13 }); sfx(tB, 'cut', { k: 14 }); sfx(tRoll, 'roll'); sfx(tStop, 'stop');
}

// ---------- 13 · l20: the interviewee looks at us; the phone on his table cracks ----------
const CRACK = (() => { const L = [], r = mulberry(5); const c = [.58, .36]; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * .5; let x = c[0], y = c[1]; const pts = [[x, y]]; for (let j = 0; j < 5; j++) { x += Math.cos(a + (r() - .5) * .6) * (.06 + r() * .1); y += Math.sin(a + (r() - .5) * .6) * (.05 + r() * .09) * .55; pts.push([x, y]); } L.push(pts); } return L; })();
function drawCracks(x, c, w, h, u, col = 'rgba(230,226,218,.85)') {
  x.save(); x.strokeStyle = col; x.lineWidth = Math.max(1.5, w / 260); x.lineCap = 'round';
  CRACK.forEach(pts => { const n = Math.max(1, Math.floor(u * (pts.length - 1) + 1e-6)); x.beginPath(); pts.slice(0, n + 1).forEach(([px, py], j) => j ? x.lineTo(px * w, py * h) : x.moveTo(px * w, py * h)); x.stroke(); });
  x.restore();
}
{
  const t0 = T0('l20') - .12, tQ = wd('l20', 'quebrada') - .05, tEnd = T0('l21') - .2;
  LINE.broken = { t0, tQ };
  shot('broken', t0, t => {
    use3D('pod'); setPlace(St.POD, { kx: .3, kz: .5, angle: .62, key: 38, rim: 1.3 });
    hostSit(t, { look: camera.position.clone(), lean: -.03 });
    const T = podPhone.T, { c, x } = T; x.fillStyle = '#050505'; x.fillRect(0, 0, c.width, c.height);
    const u = eo(seg(t, tQ, tQ + .22)); if (u > 0) drawCracks(x, c, c.width, c.height, u); T.t.needsUpdate = true;
    orbit(track(t, [[t0, CK(V3(.05, 1.0, .15), .2, .1, 3.3, 30, 10, 5)], [tQ - .1, CK(V3(.15, .92, .2), .28, .18, 2.8, 30, 11, 6)], [tEnd, CK(V3(.48, .66, .46), .4, .7, 1.25, 30, 14, 7)]]));
  }, '3d');
  sfx(t0, 'pod'); sfx(tQ, 'crack');
}

// ---------- 14 · l21–l23: fim. — the cracked screen goes dark, the wordmark writes in; what it takes off, what stays; comment FIM ----------
const APP = { w: 720, h: 1440 };
const OC = document.createElement('canvas'); OC.width = APP.w; OC.height = APP.h;
const PHF = { x: 255, y: 250, w: 570, h: 1140 };          // the fim. phone on the frame (720×1440 screen at .6)
{
  const tFim = wd('l21', 'fim') - .1, tChips = [wd('l21', 'reels'), wd('l21', 'shorts'), wd('l21', 'para você')].map(x => x - .1);
  const tApps = [wd('l21', 'instagram'), wd('l21', 'youtube'), wd('l21', 'tiktok'), wd('l21', 'facebook')].map(x => x - .12);
  const tSwap = T0('l22') - .15, tCk = [wd('l22', 'direct'), wd('l22', 'amigos'), wd('l22', 'segue') - .1].map(x => x - .05), tSai = wd('l22', 'sai') - .05;
  const tCom = T0('l23') - .05, tType = tCom + .3, tSend = wd('l23', 'aqui') - .05, tDM = wd('l23', 'que a gente') - .05;
  LINE.app = { tFim, tSwap, tSend, tDM };
  const K = { tFim, tChips, tApps, tSwap, tCk, tSai, tCom, tType, tSend, tDM };
  shot('fim', T0('l21') - .2, t => {
    ground();
    const boxes = appScreen(t, K);
    phone2D(t, P => { g.drawImage(OC, P.x, P.y, P.w, P.h); }, { rect: PHF });
    if (TXT) { const k = PHF.w / APP.w; for (const b of boxes) TXT.push({ id: b.id, text: b.text, x0: PHF.x + b.u0 * k, y0: PHF.y + b.v0 * k, x1: PHF.x + b.u1 * k, y1: PHF.y + b.v1 * k, pass: b.pass }); }
  }, '2d');
  sfx(T0('l21') - .2, 'fimcut'); sfx(tFim, 'fimpop'); tChips.forEach((x, i) => { sfx(x, 'chip', { k: i }); sfx(x + .3, 'strike'); }); tApps.forEach((x, i) => sfx(x, 'seal', { k: i }));
  sfx(tSwap, 'swap'); tCk.forEach((x, i) => sfx(x, 'check', { k: i })); sfx(tSai, 'drop', { d: .6 });
  [0, 1, 2].forEach(i => sfx(tType + i * .13, 'key', { i })); sfx(tSend, 'send'); sfx(tDM, 'arrive');
}
// the app's screen (design system v7: Carvão, off-white, Inter for the interface, Newsreader for the phrase, Perda/Ganho only on the marks)
function appScreen(t, K) {
  const x = OC.getContext('2d'), Wd = APP.w, Hd = APP.h;
  const boxes = [];
  const say = (s, X, Y, o) => {
    x.save(); x.globalAlpha = clamp(o.a ?? 1); x.fillStyle = o.col ?? C.offwhite; x.font = o.font; x.textAlign = o.align ?? 'left'; x.textBaseline = 'alphabetic'; x.letterSpacing = (o.track ?? 0) + 'px';
    const w = x.measureText(s).width, x0 = (o.align === 'center') ? X - w / 2 : X; x.fillText(s, X, Y); x.restore();
    if ((o.a ?? 1) > .5) boxes.push({ id: o.id ?? s, text: s, u0: x0, v0: Y - o.size * .8, u1: x0 + w, v1: Y + o.size * .25, pass: o.pass ?? false });
    return w;
  };
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = C.carvao; x.fillRect(0, 0, Wd, Hd);
  // before "fim": his cracked black screen; the cracks fade as the wordmark comes
  const away = eio(seg(t, K.tFim - .5, K.tFim + .1));
  if (away < 1) { x.save(); x.globalAlpha = 1 - away; x.fillStyle = '#050505'; x.fillRect(0, 0, Wd, Hd); drawCracks(x, null, Wd, Hd, 1); x.restore(); }
  const rev = eo(seg(t, K.tFim - .25, K.tFim + .25));
  if (rev > 0) { const ww = 300, kk = ww / 832, cx = Wd / 2, cy = 200; x.save(); x.fillStyle = C.offwhite; x.translate(cx - 416 * kk, cy - 213.5 * kk); x.scale(kk, kk);
    x.save(); x.beginPath(); x.rect(-20, -20, 20 + 745 * rev, 470); x.clip(); x.fill(bpath('wf', BRAND.word.f + BRAND.word.i + BRAND.word.m), 'evenodd'); x.restore();
    if (rev > .98) x.fill(bpath('wd', BRAND.word.dot)); x.restore(); }
  const swap = eio(seg(t, K.tSwap, K.tSwap + .45));
  x.save(); x.translate(-Wd * swap, 0);
  if (swap < 1) {
    say('tira', 64, 400, { font: `italic 400 ${50}px Newsreader`, size: 50, col: C.pedra, a: ss(seg(t, K.tChips[0] - .3, K.tChips[0])), id: 'tira' });
    ['Reels', 'Shorts', 'Para você'].forEach((s, i) => {
      const a = eo(seg(t, K.tChips[i], K.tChips[i] + .25)); if (a <= 0) return; const y = 500 + i * 108, st = eo(seg(t, K.tChips[i] + .3, K.tChips[i] + .55));
      x.save(); x.globalAlpha = a; x.fillStyle = C.superficie; x.beginPath(); x.roundRect(48, y - 62, Wd - 96, 88, 22); x.fill(); x.restore();
      const w = say(s, 84, y, { font: '600 54px Inter', size: 54, col: st > .5 ? C.grafite : C.offwhite, a, id: 'tab' + s });
      if (st > 0) { x.save(); x.strokeStyle = C.perda; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(76, y - 16); x.lineTo(76 + (w + 18) * st, y - 16); x.stroke(); x.restore(); }
    });
    ['Ig', 'Yt', 'Tt', 'Fb'].forEach((s, i) => {
      const a = eo(seg(t, K.tApps[i], K.tApps[i] + .25)); if (a <= 0) return; const cx = 130 + i * 154, cy = 930;
      x.save(); x.globalAlpha = a; x.strokeStyle = C.grafite; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, 56, 0, TAU); x.stroke(); x.restore();
      say(s, cx, cy + 16, { font: 'italic 400 46px Newsreader', size: 46, align: 'center', a, pass: true, id: 'seal' + s });
    });
  }
  x.restore();
  if (swap > 0) {
    x.save(); x.translate(Wd * (1 - swap), 0);
    say('fica', 64, 400, { font: `italic 400 ${50}px Newsreader`, size: 50, col: C.pedra, a: swap, id: 'fica' });
    ['Direct', 'Amigos', 'Quem você segue'].forEach((s, i) => {
      const a = eo(seg(t, K.tCk[i], K.tCk[i] + .25)); if (a <= 0) return; const y = 500 + i * 108;
      x.save(); x.globalAlpha = a; x.fillStyle = C.superficie; x.beginPath(); x.roundRect(48, y - 62, Wd - 96, 88, 22); x.fill();
      x.strokeStyle = C.ganho; x.lineWidth = 6; x.lineCap = 'round'; x.lineJoin = 'round'; const c = Wd - 100; x.beginPath(); x.moveTo(c - 16, y - 18); x.lineTo(c - 4, y - 6); x.lineTo(c + 18, y - 30); x.stroke(); x.restore();
      say(s, 84, y, { font: '600 54px Inter', size: 54, a, id: 'keep' + s });
    });
    const fall = ei(seg(t, K.tSai, K.tSai + .6));
    if (fall < 1) { x.save(); x.beginPath(); x.rect(0, 830, Wd, 330); x.clip(); x.globalAlpha = 1 - fall;
      for (let i = 0; i < 4; i++) { x.fillStyle = ['#7B776B', '#5f5b53', '#8a857a', '#6b675e'][i]; x.beginPath(); x.roundRect(48 + i * 160, 860 + fall * 420 + (i % 2) * fall * 120, 140, 230, 18); x.fill(); } x.restore(); }
    x.restore();
  }
  const ca = eo(seg(t, K.tCom, K.tCom + .3));
  if (ca > 0) {
    const y0 = 1240 + 60 * (1 - ca);
    x.save(); x.globalAlpha = ca; x.fillStyle = C.superficie; x.beginPath(); x.roundRect(40, y0, Wd - 80, 112, 56); x.fill();
    x.strokeStyle = C.grafite; x.lineWidth = 4; x.beginPath(); x.arc(104, y0 + 56, 30, 0, TAU); x.stroke();
    const sent = t > K.tSend + .1, n = clamp(Math.floor((t - K.tType) / .13) + 1, 0, 3);
    x.fillStyle = (t > K.tType + .3 && !sent) ? C.offwhite : 'rgba(0,0,0,0)'; x.beginPath(); x.arc(Wd - 104, y0 + 56, 34, 0, TAU); x.fill();
    x.strokeStyle = (t > K.tType + .3 && !sent) ? C.carvao : C.grafite; x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(Wd - 122, y0 + 56); x.lineTo(Wd - 86, y0 + 56); x.moveTo(Wd - 102, y0 + 40); x.lineTo(Wd - 86, y0 + 56); x.lineTo(Wd - 102, y0 + 72); x.stroke(); x.restore();
    if (!sent && n > 0) { x.save(); x.fillStyle = C.offwhite; x.font = '600 52px Inter'; x.fillText('FIM'.slice(0, n), 160, y0 + 75); x.restore(); }
    if (!sent) boxes.push({ id: 'fim-typed', text: 'FIM', u0: 160, v0: y0 + 30, u1: 270, v1: y0 + 88, pass: true });
    const pa = eo(seg(t, K.tSend + .1, K.tSend + .4));
    if (pa > 0) { x.save(); x.globalAlpha = pa; x.strokeStyle = C.grafite; x.lineWidth = 4; x.beginPath(); x.arc(92, y0 - 64 + 14 * (1 - pa), 24, 0, TAU); x.stroke(); x.restore();
      say('FIM', 136, y0 - 46 + 14 * (1 - pa), { font: '600 52px Inter', size: 52, a: pa, id: 'FIM' }); }
    const da = eo(seg(t, K.tDM, K.tDM + .35));
    if (da > 0) { const y = 860 + 40 * (1 - da); x.save(); x.globalAlpha = da; x.fillStyle = C.superficie; x.beginPath(); x.roundRect(120, y, Wd - 168, 190, 44); x.fill(); x.restore();
      say('Direct', 128, y - 20, { font: '500 32px Inter', size: 32, col: C.pedra, a: da, pass: true, id: 'dm-label' });
      say('fila de espera', 176, y + 122, { font: '600 52px Inter', size: 52, a: da, id: 'fila' });
      x.save(); x.globalAlpha = da; x.strokeStyle = C.offwhite; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.roundRect(176, y + 34, 56, 32, 16); x.moveTo(212, y + 50); x.lineTo(232, y + 50); x.stroke(); x.beginPath(); x.roundRect(216, y + 34, 56, 32, 16); x.stroke(); x.restore(); }
  }
  return boxes;
}

// ---------- 15 · the end card: Carvão, the wordmark alone ----------
shot('end', END, t => { ground(); const u = t - END; wordmark(540, 900, 440, { rev: eo(seg(u, .25, .75)), dotK: eo(seg(u, .72, .9)) }); }, '2d');
sfx(END, 'black'); sfx(END + .12, 'logo');


// ============================================================ grain (the design system's) ============================================================
let GRAIN = null;
function makeGrain() {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='390' height='693'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch' seed='3'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return img.decode().then(() => { const c = document.createElement('canvas'); c.width = 390; c.height = 693; c.getContext('2d').drawImage(img, 0, 0); GRAIN = c; });
}
function grain(t, a = .6) { if (!GRAIN) return; const f = Math.floor(t * 24); g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = a; g.drawImage(GRAIN, -(f * 37) % 120, -(f * 53) % 160, 1200, 2080); g.restore(); }

// ============================================================ a frame ============================================================
SHOTS.sort((a, b) => a.t0 - b.t0);
let SKIP3D = false;
const QS = new URLSearchParams(location.search);
const NOGL = QS.get('nogl') === '1';
function frame(t) {
  const i = SHOTS.findLastIndex(s => s.t0 <= t + 1e-9), sh = SHOTS[Math.max(0, i)];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920);
  document.getElementById('stage').style.visibility = sh.kind === '3d' ? 'visible' : 'hidden';
  sh.draw(t);
  if (sh.kind === '3d') { if (!SKIP3D && !NOGL) post.composer.render(); frame3D(t); }
  (OVER[sh.id] || []).forEach(d => d(t));
  if (sh.id !== 'end') { titleBar(t); captions(t); }
  grain(t, sh.id === 'end' ? .7 : .5);
}

// ============================================================ the page contract ============================================================
function events() {
  const E = SFX.slice();
  for (const s of SHOTS) E.push({ t: s.t0, type: 'scene', id: s.id });
  for (const k in TL) E.push({ t: TL[k].t, type: 'vo', id: k, d: TL[k].d });
  return E.map(e => ({ ...e, t: +e.t.toFixed(3) })).sort((a, b) => a.t - b.t);
}
const FROM = +(QS.get('from') ?? 0), TO = +(QS.get('to') ?? TOTAL);
window.DUR = +(TO - FROM).toFixed(3);
window.render = t => {
  NEED = []; NOLOAD = NOGL; frame(FROM + t);
  const need = NEED.filter(Boolean); NEED = [];
  if (need.length) return Promise.all(need).then(() => { NOLOAD = true; frame(FROM + t); NOLOAD = false; });
};
window.EV = events().filter(e => e.t >= FROM - 1e-6 && e.t <= TO + 1e-6).map(e => ({ ...e, t: +(e.t - FROM).toFixed(3) }));
window.TEXTS = t => { TXT = []; SKIP3D = true; NOLOAD = true; try { frame(FROM + t); } finally { SKIP3D = false; NOLOAD = false; } const o = TXT; TXT = null; return o.filter(o => o.x1 > 0 && o.x0 < 1080 && o.y1 > 0 && o.y0 < 1920); };
window.SHOTS = SHOTS.map(s => ({ id: s.id, t0: s.t0 })); window.LINE = LINE;
Promise.all(['400 40px Newsreader', 'italic 400 40px Newsreader', '500 40px Inter', '600 40px Inter', '700 40px Inter', '700 40px Montserrat', '800 40px Montserrat'].map(f => document.fonts.load(f))
  .concat([makeGrain(), fetch('footage.json').then(r => r.json()).then(L => { for (const c of L) FOOT[c.id] = { n: Math.round(c.dur * 24), year: c.year, film: c.film, color: !!c.color }; })]))
  .then(() => { CAPS = buildCaps(); window.render(0); window.READY = true; });
