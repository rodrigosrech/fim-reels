// fim. · "O centro" (Stick-figure Explainer, vertical 1080×1920)
// Rig: skeleton, even-hose figure, damped springs, handshakes, text. Adapted from the style's engine (styles/stick-explainer/demo),
// with one addition: `pf`, a profile amount (0 = facing the camera, legs apart; 1 = profile, legs together), so a figure can turn.
'use strict';
const W = 1080, H = 1920, CX = 540, CY = 780;           // camera centre on screen: the subject zone is y 230–1300, subtitles below
const cv = document.getElementById('c'), g = cv.getContext('2d');
const C = { paper: '#F3F0EA', ink: '#24242C', mute: '#9C978C', tint: '#E2DDD2', sig: '#FF5A1F', panel: '#E9E4DA', black: '#0E0E0E', off: '#F3EFE6' };
// fim. design system v7 (default): off-white lines on Carvão, one light, no glow, film grain on top. ?look=paper gives the style's paper look
const NIGHT = new URLSearchParams(location.search).get('look') !== 'paper';
// tokens: carvao #171614 (background), offwhite #F2EEE6 (the one light: lines, main text, the action), pedra #AEA897 (secondary text),
// grafite #7B776B (inactive, strong dividers; never text), linha #3D3A35 (dividers), superficie #2A2824 (cards, fields), preto #0D0D0B
// (text on the off-white button); perda #E2876F (what you lose: numbers and keywords only), ganho #93C99B (what stays or what you gain:
// numbers, keywords, checks). No blue, no bright red, no vibrant gradient. sig is no brand colour any more: it is the off-white.
if (NIGHT) Object.assign(C, { paper: '#171614', ink: '#F2EEE6', mute: '#AEA897', tint: '#3D3A35', panel: '#2A2824', off: '#F2EEE6', black: '#0D0D0B', sig: '#F2EEE6' });
Object.assign(C, { carvao: '#171614', offwhite: '#F2EEE6', pedra: '#AEA897', grafite: '#7B776B', linha: '#3D3A35', superficie: '#2A2824', elevado: '#37342F', preto: '#0D0D0B', perda: '#E2876F', ganho: '#93C99B' });
// type: Newsreader is the voice (titles, phrases: 400, the end of a phrase may go italic, −0.02em); Inter is the interface (400–600, never above)
const SERIF = 'Newsreader', SANS = 'Inter', EN = SANS;
// no bounce (design system: short transitions, no overshoot). The hook, a random reel, keeps its springs: renderFilm sets BOUNCE there.
let BOUNCE = true;
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a)), ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const bell = (t, a, b) => { const u = seg(t, a, b); return Math.sin(Math.PI * u) ** 2; };
const eo = x => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
const ei = x => { x = clamp(x); return x * x * x; };
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerpZ = (a, b, u) => Math.exp(lerp(Math.log(a), Math.log(b), u));
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hex(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
function mix(a, b, t) { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t)))).join(',') + ')'; }
const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], mul: (a, k) => [a[0] * k, a[1] * k],
  len: a => Math.hypot(a[0], a[1]), norm: a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; } };
const L2D = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
// step response of a damped spring, 0 → 1 with one overshoot (pop-ins, lifts)
function popS(tau, w = 17, z = .45) { if (tau <= 0) return 0; if (!BOUNCE) { z = Math.max(z, .86); w *= 1.12; } const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * tau) * (Math.cos(wd * tau) + z * w / wd * Math.sin(wd * tau)); }

// ---------------- paper: flat warm off-white, very fine matte grain, drawn once ----------------
let paperC = null;
function paper() {
  if (!paperC) {
    paperC = document.createElement('canvas'); paperC.width = W; paperC.height = H;
    const x = paperC.getContext('2d'); x.fillStyle = C.paper; x.fillRect(0, 0, W, H);
    if (NIGHT) {                                             // flat Carvão: the grain goes on top of the finished frame (grain())
    } else {
    const id = x.getImageData(0, 0, W, H), d = id.data, r = mulberry(11);
    for (let i = 0; i < d.length; i += 4) { const n = (r() + r() - 1) * 3.0; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    x.putImageData(id, 0, 0);
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(paperC, 0, 0);
}

// ---------------- skeleton (figure height = 1; angle a points along (sin a, cos a), 0 = down) ----------------
const GEO = { thigh: .215, shin: .215, hipH: .42, spine: .285, sh: .065, upper: .18, fore: .155, headR: .112, stance: .09 };
function rest() { return { hx: 0, hy: 0, lean: 0, bend: 0, head: 0, la: -.56, lb: .24, ra: .56, rb: -.24, lfx: 0, lfy: 0, rfx: 0, rfy: 0, hdx: 0, hdy: 0, pf: 0 }; }
const KEYS = Object.keys(rest());
const dirv = a => [Math.sin(a), Math.cos(a)];
function ik(Hp, F, L1, L2, side) {
  let dx = F[0] - Hp[0], dy = F[1] - Hp[1], d = Math.hypot(dx, dy); const m = (L1 + L2) * .9995;
  if (d > m) { F = [Hp[0] + dx / d * m, Hp[1] + dy / d * m]; dx = F[0] - Hp[0]; dy = F[1] - Hp[1]; d = m; }
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const px = Hp[0] + a * dx / d, py = Hp[1] + a * dy / d; let nx = -dy / d, ny = dx / d;
  if (nx * side < 0) { nx = -nx; ny = -ny; }
  return [[px + nx * h, py + ny * h], F];
}
function joints(f, p) {
  const S = f.S, bx = f.x, gy = f.gy;
  const Hp = [bx + p.hx * S, gy - (GEO.hipH - p.hy) * S];
  const sd = dirv(Math.PI - p.lean);
  const N = [Hp[0] + sd[0] * GEO.spine * S, Hp[1] + sd[1] * GEO.spine * S];
  const mid = [(Hp[0] + N[0]) / 2, (Hp[1] + N[1]) / 2], perp = [-sd[1], sd[0]];
  const Cc = [mid[0] + perp[0] * p.bend * S, mid[1] + perp[1] * p.bend * S];
  const u = 1 - GEO.sh / GEO.spine;
  const Sh = [(1 - u) * (1 - u) * Hp[0] + 2 * (1 - u) * u * Cc[0] + u * u * N[0], (1 - u) * (1 - u) * Hp[1] + 2 * (1 - u) * u * Cc[1] + u * u * N[1]];
  const lag = clamp(p.hdx / GEO.headR * .9, -.35, .35);
  const hd = dirv(Math.PI - (p.lean + p.head + lag)), hr = GEO.headR * S;
  const Hd = [N[0] + hd[0] * hr, N[1] + hd[1] * hr];
  const arm = (a, b) => { const e = dirv(a), E = [Sh[0] + e[0] * GEO.upper * S, Sh[1] + e[1] * GEO.upper * S]; const w = dirv(a + b); return [E, [E[0] + w[0] * GEO.fore * S, E[1] + w[1] * GEO.fore * S]]; };
  const pf = clamp(p.pf), st = GEO.stance * (1 - pf);
  const footL = [bx + (-st + p.lfx) * S, gy - p.lfy * S], footR = [bx + (st + p.rfx) * S, gy - p.rfy * S];
  const prof = pf > .5, kL = prof ? 1 : -1, kR = 1;
  return { Hp, N, Cc, Sh, Hd, aL: arm(p.la, p.lb), aR: arm(p.ra, p.rb),
    lL: ik(Hp, footL, GEO.thigh * S, GEO.shin * S, kL), lR: ik(Hp, footR, GEO.thigh * S, GEO.shin * S, kR) };
}
// even hose: each limb one quadratic curve (joint as control point, k = .8), one weight per figure
const FIG = { w: 8, head: 7.5, k: .8 };
if (NIGHT) { FIG.w = 24; FIG.head = 6; }                 // night: chunky limbs, solid head
function ctrl(A, B, E, k) { const m = [(A[0] + E[0]) / 2, (A[1] + E[1]) / 2]; return [B[0] + (B[0] - m[0]) * k, B[1] + (B[1] - m[1]) * k]; }
const qpt = (A, Q, E, t) => { const s = 1 - t; return [s * s * A[0] + 2 * s * t * Q[0] + t * t * E[0], s * s * A[1] + 2 * s * t * Q[1] + t * t * E[1]]; };
// f: {x, gy, S, col, fill, lws?, lwk?, noL, noR}; lws: weight scale (default √(S/380) clamped .6–1.05); lwk: extra factor (pop-in)
function lwScale(f) { return (f.lws ?? clamp(Math.sqrt(f.S / 380), .6, 1.05)) * (f.lwk ?? 1); }
function figure(f, p) {
  const S = f.S, j = joints(f, p), col = f.col || C.ink, fill = f.fill || C.paper, sc = lwScale(f);
  const w = Math.max(1.2, FIG.w * sc), hw = Math.max(1.2, FIG.head * sc);
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = w; g.beginPath();
  for (const [K, F] of [j.lL, j.lR]) { const Q = ctrl(j.Hp, K, F, FIG.k); g.moveTo(j.Hp[0], j.Hp[1]); g.quadraticCurveTo(Q[0], Q[1], F[0], F[1]); }
  g.moveTo(j.Hp[0], j.Hp[1]); g.quadraticCurveTo(j.Cc[0], j.Cc[1], j.N[0], j.N[1]);
  [j.aL, j.aR].forEach(([El, Hn], ai) => { if (ai === 0 && f.noL || ai === 1 && f.noR) return; const Q = ctrl(j.Sh, El, Hn, FIG.k); g.moveTo(j.Sh[0], j.Sh[1]); g.quadraticCurveTo(Q[0], Q[1], Hn[0], Hn[1]); });
  g.stroke();
  g.beginPath(); g.arc(j.Hd[0], j.Hd[1], GEO.headR * S, 0, TAU); g.fillStyle = NIGHT && fill === C.paper ? col : fill; g.fill();
  g.lineWidth = hw; g.beginPath(); g.arc(j.Hd[0], j.Hd[1], GEO.headR * S, 0, TAU); g.stroke();
  g.restore();
  return j;
}

// ---------------- springs: one damped spring per pose parameter, fixed step from a pre-roll (renders repeat exactly) ----------------
const SPR = { hx: [20, .8], hy: [24, .62], lean: [13, .6], bend: [12, .55], head: [9, .42],
  la: [13, .58], ra: [13, .58], lb: [9.5, .46], rb: [9.5, .46], lfx: [30, .85], lfy: [30, .85], rfx: [30, .85], rfy: [30, .85], pf: [14, .8] };
const HEADSPR = [16, .38];
function simulate(target, t0, t1, spr = SPR) {
  const dt = 1 / 1200, every = 5, out = [];
  const s = { p: { ...target(t0) }, v: {}, hp: null, hv: [0, 0] }; for (const k in s.p) s.v[k] = 0;
  const rigidHead = p => { const hy = GEO.hipH - p.hy, sp = GEO.spine, r = GEO.headR;
    return [p.hx + Math.sin(p.lean) * sp + Math.sin(p.lean + p.head) * r, hy + Math.cos(p.lean) * sp + Math.cos(p.lean + p.head) * r]; };
  let step = 0;
  for (let t = t0; t <= t1 + 1e-9; t += dt, step++) {
    if (step % every === 0) out.push({ ...s.p });
    const tg = target(t);
    for (const k in spr) { const [w, z] = spr[k]; const a = w * w * (tg[k] - s.p[k]) - 2 * z * w * s.v[k]; s.v[k] += a * dt; s.p[k] += s.v[k] * dt; }
    const R = rigidHead(s.p); if (!s.hp) s.hp = [...R];
    const [w, z] = HEADSPR;
    for (let q = 0; q < 2; q++) { const a = w * w * (R[q] - s.hp[q]) - 2 * z * w * s.hv[q]; s.hv[q] += a * dt; s.hp[q] += s.hv[q] * dt; }
    s.p.hdx = clamp(s.hp[0] - R[0], -.03, .03); s.p.hdy = clamp(s.hp[1] - R[1], -.03, .03);
  }
  return { t0, rate: 240, frames: out, at(t) { const f = (t - this.t0) * this.rate, i = clamp(Math.floor(f), 0, this.frames.length - 2), u = clamp(f - i);
    const A = this.frames[i], B = this.frames[i + 1], q = {}; for (const key of KEYS) q[key] = lerp(A[key], B[key], u); return q; } };
}

// ---------------- poses ----------------
const UP = { la: -2.25, lb: -.5, ra: 2.25, rb: .5 };
function idle(seed, t, k = 1) {
  const p = rest(), ph = seed * 1.93 + .4;
  p.hx += .004 * k * Math.sin(t * 1.25 + ph); p.lean += .012 * k * Math.sin(t * 1.05 + ph * 1.3);
  p.hy += .004 * k * (.5 + .5 * Math.sin(t * 2.1 + ph)); p.la -= .03 * k * Math.sin(t * 1.5 + ph); p.ra += .03 * k * Math.sin(t * 1.5 + ph + .7);
  p.head += .04 * k * Math.sin(t * .7 + ph * 2.1);
  return p;
}
function walkPose(ph, k = 1) {
  const p = rest(), A = .16 * k;
  p.pf = 1;
  p.lfx = A * Math.sin(ph); p.rfx = -A * Math.sin(ph);
  p.lfy = .045 * k * Math.max(0, Math.cos(ph)); p.rfy = .045 * k * Math.max(0, -Math.cos(ph));
  p.hy = .012 * k + .012 * k * Math.abs(Math.cos(ph)); p.lean = .07 * k; p.bend = -.01; p.head = .04;
  p.la = -.75 * k * Math.sin(ph); p.lb = .55 + .25 * Math.sin(ph); p.ra = .75 * k * Math.sin(ph); p.rb = .55 - .25 * Math.sin(ph);
  return p;
}
function setP(p, o) { for (const k in o) p[k] = o[k]; return p; }
function blendP(a, b, u) { const q = {}; for (const k of KEYS) q[k] = lerp(a[k], b[k], u); return q; }

// ---------------- handshakes (people may be rotated: joints in their own frame, mapped to the world) ----------------
function elbowD(Sh, Hn, L1, L2, down) {
  let dx = Hn[0] - Sh[0], dy = Hn[1] - Sh[1], d = Math.hypot(dx, dy) || 1e-6;
  if (d >= L1 + L2) return [Sh[0] + dx * L1 / (L1 + L2), Sh[1] + dy * L1 / (L1 + L2)];
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let nx = -dy / d, ny = dx / d; if (nx * down[0] + ny * down[1] < 0) { nx = -nx; ny = -ny; }
  return [Sh[0] + a * dx / d + nx * h, Sh[1] + a * dy / d + ny * h];
}
// a person: {x, y (feet), rot, S, appear, pose(T), col(T), fill(T), lws?, alpha?}
function wJ(e, T) {
  const sc = e.appear == null ? 1 : popS(T - e.appear); if (sc <= .01) return null;
  const S = e.S * sc, p = e.pose(T), j = joints({ x: 0, gy: 0, S }, p);
  const c = Math.cos(e.rot || 0), s = Math.sin(e.rot || 0), M = q => [e.x + c * q[0] - s * q[1], e.y + s * q[0] + c * q[1]];
  return { S, sc, p, Sh: M(j.Sh), aL: [M(j.aL[0]), M(j.aL[1])], aR: [M(j.aR[0]), M(j.aR[1])], head: M(j.Hd), hip: M(j.Hp), down: [-s, c] };
}
// link {a, b (indices: a's right hand holds b's left hand), c: clasp time, rel?: release time, sag(T)?, over?: [{t0,t1,col}]}
function linkGeoW(L, T, A, B) {
  const c = L.c;
  let r = seg(T, c - .3, c); r = r < .3 ? -.10 * Math.sin(Math.PI * r / .3) : ss((r - .3) / .7);
  if (L.rel != null) r = Math.min(r, 1 - ss(seg(T, L.rel, L.rel + .32)));
  const joined = T >= c && (L.rel == null || T < L.rel);
  const down = V.norm(V.add(A.down, B.down)), S = (A.S + B.S) / 2;
  const tc = T - c, bounce = tc > 0 && joined ? .045 * Math.exp(-tc * 6) * Math.sin(tc * 21) : 0;
  const mid = V.mul(V.add(A.Sh, B.Sh), .5), Pc = V.add(mid, V.mul(down, ((L.sag ? L.sag(T) : .17) + bounce) * S));
  const hi = L2D(A.aR[1], Pc, r), hj = L2D(B.aL[1], Pc, r);
  const Ei = elbowD(A.Sh, hi, GEO.upper * A.S, GEO.fore * A.S, down), Ej = elbowD(B.Sh, hj, GEO.upper * B.S, GEO.fore * B.S, down);
  let Qi = ctrl(A.Sh, Ei, hi, FIG.k), Qj = ctrl(B.Sh, Ej, hj, FIG.k);
  const jw = joined ? ss(seg(T, c, c + .14)) : 0;
  if (jw > 0) {
    const d = V.norm(V.sub(Qj, Qi)), li = V.len(V.sub(Pc, Qi)), lj = V.len(V.sub(Qj, Pc));
    Qi = L2D(Qi, V.sub(Pc, V.mul(d, li)), jw); Qj = L2D(Qj, V.add(Pc, V.mul(d, lj)), jw);
  }
  return { Si: A.Sh, Qi, hi, Sj: B.Sh, Qj, hj, Pc, joined };
}
const engaged = (L, T) => T >= L.c - .3 && (L.rel == null || T < L.rel + .32);
function lwOf(e, J) { return Math.max(1.2, FIG.w * (e.lws ?? clamp(Math.sqrt(J.S / 380), .6, 1.05)) * clamp(J.sc * 1.6)); }
function quadPts(A, Q, E, n = 16) { const o = []; for (let i = 0; i <= n; i++) o.push(qpt(A, Q, E, i / n)); return o; }
function polyLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
function strokePoly(P, upto) {
  g.beginPath(); g.moveTo(P[0][0], P[0][1]); let L = 0;
  for (let i = 1; i < P.length; i++) { const s = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (L + s >= upto) { const u = (upto - L) / s; g.lineTo(lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)); break; }
    g.lineTo(P[i][0], P[i][1]); L += s; }
  g.stroke();
}
function pathOf(G) { return quadPts(G.Si, G.Qi, G.hi).concat(quadPts(G.hj, G.Qj, G.Sj).slice(1)); }
function alongPath(pts, u) {
  const len = polyLen(pts); let L = 0, target = clamp(u) * len;
  for (let i = 1; i < pts.length; i++) { const s = V.len(V.sub(pts[i], pts[i - 1]));
    if (L + s >= target) { const k = (target - L) / (s || 1); return [L2D(pts[i - 1], pts[i], k), Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])]; }
    L += s; }
  const n = pts.length; return [pts[n - 1], Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0])];
}
// draw a group: links behind, runs on top of them, then the people (without the arms that hold hands)
function drawGroup(P, Ls, T, o = {}) {
  const J = P.map(e => wJ(e, T)), alpha = o.alpha ?? 1;
  if (alpha <= 0) return { J, G: [] };
  g.save(); g.globalAlpha *= alpha;
  const G = [];
  for (const L of Ls) {
    const A = J[L.a], B = J[L.b];
    if (!A || !B || !engaged(L, T)) continue;
    const geo = linkGeoW(L, T, A, B); G.push([L, geo]);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = P[L.a].col(T); g.lineWidth = lwOf(P[L.a], A);
    g.beginPath(); g.moveTo(geo.Si[0], geo.Si[1]); g.quadraticCurveTo(geo.Qi[0], geo.Qi[1], geo.hi[0], geo.hi[1]); g.stroke();
    g.strokeStyle = P[L.b].col(T); g.lineWidth = lwOf(P[L.b], B);
    g.beginPath(); g.moveTo(geo.hj[0], geo.hj[1]); g.quadraticCurveTo(geo.Qj[0], geo.Qj[1], geo.Sj[0], geo.Sj[1]); g.stroke();
  }
  for (const [L, geo] of G) {
    if (!geo.joined || !L.over) continue;
    const pts = pathOf(geo), len = polyLen(pts);
    for (const ov of L.over) {
      const f = seg(T, ov.t0, ov.t1); if (f <= 0) continue;
      const vis = 1 - seg(T, ov.f0 ?? 1e9, ov.f1 ?? 1e9 + 1); if (vis <= 0) continue;
      g.strokeStyle = ov.col || C.sig; g.globalAlpha = alpha * vis; g.lineWidth = lwOf(P[L.a], J[L.a]) + .6;
      strokePoly(ov.rev ? pts.slice().reverse() : pts, f * len);
      g.globalAlpha = alpha;
    }
  }
  P.forEach((e, i) => {
    const j = J[i]; if (!j) return;
    let noL = false, noR = false;
    for (const L of Ls) { if (!engaged(L, T) || !J[L.a] || !J[L.b]) continue; if (L.a === i) noR = true; if (L.b === i) noL = true; }
    g.save(); g.translate(e.x, e.y); g.rotate(e.rot || 0); if (e.flip) g.scale(-1, 1);
    if (e.alpha != null) g.globalAlpha *= clamp(e.alpha(T));
    figure({ x: 0, gy: 0, S: j.S, col: e.col(T), fill: e.fill(T), lwk: clamp(j.sc * 1.6) * (e.lwk ?? 1), lws: e.lws, noL, noR }, j.p);
    g.restore();
  });
  g.restore();
  return { J, G };
}
function envelope(x, y, w, ang, grey) {
  const h = w * .68;
  g.save(); g.translate(x, y); g.rotate(ang);
  g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = Math.max(2.5, w * .075);
  g.fillStyle = grey ? C.tint : C.paper; g.strokeStyle = grey ? C.mute : C.ink;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .08); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-w / 2 + w * .06, -h / 2 + h * .1); g.lineTo(0, h * .08); g.lineTo(w / 2 - w * .06, -h / 2 + h * .1); g.stroke();
  g.restore();
}

// ---------------- text (screen space). TXT collects what is visible, for window.TEXTS ----------------
let TXT = null;
// o.serif: Newsreader 400 (o.it: italic; a '*' in s toggles italic, "Se *liga.*"); else Inter, weight ≤ 600. track in px.
function fontOf(size, w, serif, it) { return serif ? `${it ? 'italic ' : ''}400 ${size}px ${SERIF}` : `${Math.min(600, w)} ${size}px ${SANS}`; }
function text(s, x, y, { size = 28, w = 500, col = C.ink, align = 'left', track = 0, a = 1, pass = false, id = null, serif = false, it = false } = {}) {
  if (a <= 0.003) return 0;
  const runs = []; s.split('*').forEach((r, i) => { if (r) runs.push([r, it !== (i % 2 === 1)]); });
  const plain = runs.map(r => r[0]).join('');
  g.save(); g.globalAlpha = clamp(a); g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.letterSpacing = track + 'px';
  const ws = runs.map(([r, ri]) => { g.font = fontOf(size, w, serif, ri); return g.measureText(r).width; }), tw = ws.reduce((p, q) => p + q, 0);
  const x0 = align === 'left' ? x : align === 'right' ? x - tw : x - tw / 2; let cx = x0;
  runs.forEach(([r, ri], i) => { g.font = fontOf(size, w, serif, ri); g.fillText(r, cx, y); cx += ws[i]; });
  if (TXT && a > .5) TXT.push({ id: id || plain, text: plain, x0, y0: y - size * .8, x1: x0 + tw, y1: y + size * .25, pass });
  g.restore();
  return tw;
}
function measure(s, size, w = 600, track = 0, serif = false, it = false) {
  g.save(); g.letterSpacing = track + 'px'; let m = 0; s.split('*').forEach((r, i) => { if (!r) return; g.font = fontOf(size, w, serif, it !== (i % 2 === 1)); m += g.measureText(r).width; }); g.restore(); return m;
}
// slides up while fading in (~.4 s), leaves by fading
function hud(T, s, x, y, o, tin, tout = 1e9, dy = 18) {
  const a = eo(seg(T, tin, tin + .38)) * (1 - seg(T, tout, tout + .3));
  if (a <= 0) return;
  text(s, x, y + dy * (1 - eo(seg(T, tin, tin + .45))), { ...o, a });
}
