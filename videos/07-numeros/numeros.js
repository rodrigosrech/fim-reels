// «Números» (fim., Criativo 07): the page. The whole film is 3D (world.js) under a 2D layer (#c, the globals of rig.js and film.js):
// the captions of a native reel (Montserrat, each word lights up as it is said), the number tags over the objects, the fim. app on the
// big phone's own screen (design system v7), the comment field, the wordmark end card. One shot per image: SHOTS below.
import * as THREE from 'three';
import * as Wo from './world.js';
const { renderer, scene, camera, post, room, fig, phone, phoneL, card, CARD0, drawer, lid, lapScreenM, lapL, chair, CHAIR, guitar, GUITAR_REST,
  BED, LAPTOP, JACKET, skyM, shadeM, lampL, win, key, hemi, setPlace, pose, drawFeed, drawOff, POSTS, feedW, FEED_X, appW, appPhone, APP_X,
  roadW, ROAD, ROAD_X, lightPeople, roadGlow, PHONE_DESK, buildRoad } = Wo;
const V3 = Wo.V, C3 = Wo.C, PI = Math.PI;

// ============================================================ time ============================================================
const T0 = k => TL[k].t, T1 = k => TL[k].t + TL[k].d, wd = (k, s, n = 0) => w_(k, s, n);
const END = TL_END, TOTAL = TL_TOTAL;
// a point in a line's spoken text (character i) → seconds: the letters spread over the speech, the pauses skipped (as w_)
function tc(k, i) {
  const L = TL[k], s = L.w, f = letters(s.slice(0, i)) / Math.max(1, letters(s)), segs = []; let a = .03;
  for (const [p0, p1] of L.p) { segs.push([a, p0]); a = p1; } segs.push([a, L.d - .08]);
  let want = f * segs.reduce((q, [x, y]) => q + Math.max(0, y - x), 0);
  for (const [x, y] of segs) { const l = Math.max(0, y - x); if (want <= l) return L.t + x + want; want -= l; }
  return L.t + L.d;
}
const norm = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
// each subtitle word (digits as written on screen) → when it is said (the spoken text has the numbers in words)
function wordTimes(k) {
  const sp = TL[k].w, st = TL[k].s.split(/\s+/).filter(Boolean), spT = [], re = /\S+/g; let m;
  while ((m = re.exec(sp))) spT.push({ w: norm(m[0]), i: m.index });
  let j = 0; const out = [];
  st.forEach((tok, n) => {
    const nt = norm(tok), next = st[n + 1] ? norm(st[n + 1]) : null;
    if (/\d/.test(nt)) { out.push(spT[j] ? spT[j].i : sp.length); j++; if (next === null) j = spT.length; else while (j < spT.length && spT[j].w !== next) j++; }
    else { let jj = j; while (jj < spT.length && spT[jj].w !== nt) jj++; if (jj < spT.length) j = jj; out.push(spT[j] ? spT[j].i : sp.length); j++; }
  });
  return st.map((s, n) => ({ s, t: tc(k, out[n]), num: /\d/.test(s) }));
}

// ============================================================ captions (a native reel's) ============================================================
const CAP = { size: 46, lh: 62, y: 430, maxW: 860 };
const capFont = () => `700 ${CAP.size}px Montserrat`;
function buildCaps() {
  g.save(); g.font = capFont(); const sp = g.measureText(' ').width; const out = [];
  const ids = Object.keys(TL);
  ids.forEach((k, li) => {
    const ws = wordTimes(k); let cur = [];
    const lines = c => { let n = 1, lw = 0; c.forEach(w => { const x = g.measureText(w.s).width; if (lw + x > CAP.maxW && lw > 0) { n++; lw = 0; } lw += x + sp; }); return n; };
    ws.forEach((w, i) => {
      const prev = cur.at(-1);
      if (prev && ((/[.?!:]$/.test(prev.s) && cur.length >= 3) || (/,$/.test(prev.s) && cur.length >= 6) || lines([...cur, w]) > 2)) { out.push({ k, words: cur }); cur = []; }
      cur.push(w);
    });
    if (cur.length) out.push({ k, words: cur });
  });
  out.forEach((c, i) => {
    c.t0 = c.words[0].t - .1; const nx = out[i + 1];
    c.t1 = nx && nx.k === c.k ? nx.words[0].t - .1 : Math.min(T1(c.k) + .45, nx ? nx.words[0].t - .1 : END);
  });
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
      g.globalAlpha = a; g.fillStyle = on ? (w.num ? C3.amber : C3.ink) : C3.graphite; g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 14;
      g.fillText(w.s, x, y); x += ws[i] + sp;
    });
  });
  g.restore();
}

// ============================================================ the number tags ============================================================
const fmt = n => Math.round(n).toLocaleString('pt-BR');
const tagCol = n => n >= 100 ? C3.ink : n >= 10 ? C3.amber : C3.loss;
const tagPop = u => u <= 0 ? 0 : 1 - Math.exp(-7 * u) * Math.cos(13 * u);
function project(p) { const v = p.clone().project(camera); return { x: (v.x + 1) / 2 * 1080, y: (1 - v.y) / 2 * 1920, z: v.z, d: camera.position.distanceTo(p) }; }
// a balloon with a pointer at (x, y); o.strike 0…1 (a Perda line through it), o.ghost (only its outline), o.sub (a small word under the number)
function tag(x, y, s, col, sc, a, o = {}) {
  if (a <= .01 || sc <= .01) return;
  g.save(); g.globalAlpha = clamp(a); g.translate(x, y); g.scale(sc, sc);
  g.font = '800 46px Montserrat'; const w = Math.max(64, g.measureText(s).width + 40), h = o.sub ? 92 : 64;
  g.beginPath(); g.roundRect(-w / 2, -h - 14, w, h, 16); g.moveTo(-11, -14); g.lineTo(0, 0); g.lineTo(11, -14);
  g.shadowColor = col; g.shadowBlur = o.ghost ? 4 : 10;
  if (!o.ghost) { g.fillStyle = 'rgba(36,34,31,.94)'; g.fill(); }
  g.lineWidth = 3.5; g.strokeStyle = col; g.stroke(); g.shadowBlur = 0;
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (!o.ghost) { g.shadowColor = col; g.shadowBlur = 10; }
  g.fillText(s, 0, -h / 2 - 12 - (o.sub ? 12 : 0));
  if (o.sub) { g.shadowBlur = 0; g.font = '600 24px Montserrat'; g.fillStyle = C3.stone; g.fillText(o.sub, 0, -34); }
  if (o.strike > 0) { g.shadowBlur = 0; g.strokeStyle = C3.loss; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-w / 2 - 6, -h / 2 - 14); g.lineTo(-w / 2 - 6 + (w + 12) * o.strike, -h / 2 - 14); g.stroke(); }
  g.restore();
  if (TXT && a > .5 && !o.noText) { const k = sc; TXT.push({ id: o.id ?? s, text: s, x0: x - w / 2 * k, y0: y - (h + 14) * k, x1: x + w / 2 * k, y1: y - 14 * k, pass: o.pass ?? true }); }
}
// a tag over a point of the world: it pops at t0, floats a little, scales with distance (dRef: the distance at which it is 1×)
function tagW(t, p, s, col, t0, o = {}) {
  const q = project(p); if (q.z > 1 || t < t0) return;
  const k = (o.k ?? 1) * tagPop(t - t0) * clamp(Math.pow((o.dRef ?? 13) / q.d, .35), .55, o.max ?? 1.6) * (o.mul ?? 1);
  const a = clamp((t - t0) * 8) * (o.a ?? 1);
  tag(clamp(q.x + (o.dx ?? 0), 120, 960), q.y + 4 * Math.sin(t * 2 + (o.ph ?? 0)), s, col, k, a, o);   // never off the sides
}

// ============================================================ moods ============================================================
const MOODS = {
  dawn: { sky: '#7f93b8', win: 0xb8c6e0, winI: 7, lamp: 2.3, shade: .95, key: .8, keyC: 0xfff2e2, hemi: .6, exp: 1.12 },
  night: { sky: '#243049', win: 0x8291b8, winI: 3.4, lamp: 3.0, shade: 1.15, key: .5, keyC: 0xffe6cc, hemi: .45, exp: 1.14 },
  morning: { sky: '#f4d6a6', win: 0xffdcb0, winI: 12, lamp: 0, shade: .12, key: 1.0, keyC: 0xfff0dc, hemi: .72, exp: 1.06 },
  dark: { sky: '#7f93b8', win: 0xb8c6e0, winI: 7, lamp: 2.3, shade: .95, key: .8, keyC: 0xfff2e2, hemi: .6, exp: 1.12 },
};
function mood(m, u = 0, m2 = null) {
  const A = MOODS[m], B = m2 ? MOODS[m2] : A, L = (x, y) => lerp(x, y, u);
  skyM.color.set(A.sky).lerp(new THREE.Color(B.sky), u); win.color.setHex(A.win).lerp(new THREE.Color(B.win), u); win.intensity = L(A.winI, B.winI);
  lampL.intensity = L(A.lamp, B.lamp); shadeM.emissiveIntensity = L(A.shade, B.shade); key.intensity = L(A.key, B.key);
  key.color.setHex(A.keyC).lerp(new THREE.Color(B.keyC), u); hemi.intensity = L(A.hemi, B.hemi); renderer.toneMappingExposure = L(A.exp, B.exp);
}
function worlds(w) {
  room.visible = w === 'room'; Wo.leftWall.visible = true; fig.visible = w === 'room'; phone.g.visible = w === 'room'; phoneL.visible = w === 'room';
  feedW.visible = w === 'feed'; appW.visible = w === 'app'; roadW.visible = w === 'road';
  scene.background.set(C3.bg);
}

// ============================================================ the camera ============================================================
function orbit(c) {
  camera.position.copy(c.T).add(V3(Math.sin(c.az) * Math.cos(c.el), Math.sin(c.el), Math.cos(c.az) * Math.cos(c.el)).multiplyScalar(c.d));
  camera.fov = c.fov ?? 30; camera.updateProjectionMatrix(); camera.lookAt(c.T); camera.updateMatrixWorld();
  post.dof.focus = c.d; post.dof.aper = c.aper ?? 14; post.dof.maxCoc = c.coc ?? 8;
}
const CK = (T, az, el, d, fov = 30, aper = 14, coc = 8) => ({ T, az, el, d, fov, aper, coc });
const camLerp = (A, B, u) => ({ T: A.T.clone().lerp(B.T, u), az: lerp(A.az, B.az, u), el: lerp(A.el, B.el, u), d: lerpZ(A.d, B.d, u), fov: lerp(A.fov, B.fov, u), aper: lerp(A.aper, B.aper, u), coc: lerp(A.coc, B.coc, u) });
// keys [[t, cam], …]: eased from one to the next (ease: eio by default; 'lin' for a steady drift)
function track(t, K, ease = eio) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) return camLerp(K[i - 1][1], K[i][1], ease(seg(t, K[i - 1][0], K[i][0])));
  return K.at(-1)[1];
}
const WIDE = CK(V3(0, .6, -.2), .78, .5, 12.6, 32, 5, 3);

// ============================================================ the room's props ============================================================
const LID_SHUT = -PI / 2, LID_OPEN = .22;
const lidTop = () => V3(lid.position.x - .24 * Math.sin(lid.rotation.z), lid.position.y + .24 * Math.cos(lid.rotation.z), lid.position.z);
function setLaptop(u) {           // u: how open (0 shut … 1 open); the screen lights as it opens
  lid.rotation.z = lerp(LID_SHUT, LID_OPEN, u); const on = seg(u, .45, 1);
  lapScreenM.color.set('#0c0f12').lerp(new THREE.Color('#bcd6e4'), on); lapL.intensity = .45 * on;
}
function phoneAt(p, look, feedT, k = 1) {
  phone.g.position.copy(p); phone.g.up.set(0, 1, 0); phone.g.lookAt(look);
  phoneL.position.copy(p).add(look.clone().sub(p).setLength(.08)); phoneL.intensity = .22 * k;
  if (feedT == null) drawOff(phone.T); else drawFeed(phone.T, feedT, 260, k);
}
function phoneDesk() { phone.g.position.copy(PHONE_DESK.p); phone.g.rotation.copy(PHONE_DESK.r); drawOff(phone.T); phoneL.intensity = 0; }
function resetRoom() {
  setLaptop(0); chair.rotation.y = 0; drawer.position.x = -1.42; card.visible = true; card.position.copy(CARD0); card.rotation.set(0, .25, 0);
  guitar.position.copy(GUITAR_REST.p); guitar.rotation.copy(GUITAR_REST.r); phoneDesk();
}
const SEAT = { root: V3(CHAIR.x, 0, CHAIR.z), hy: .5 };
const seatYaw = () => chair.rotation.y - PI / 2;           // the figure turns with the chair
const BEDP = { root: V3(.53, 0, BED.z), hy: .52, yaw: PI / 2 };
function headOf(o) { return pose({ ...o, R: null, L: null }).head.clone(); }

// the anchors of the tags in the room
const A = {
  laptop: V3(LAPTOP.x - .1, 1.16, LAPTOP.z), jacket: V3(JACKET.x, 1.6, JACKET.z + .05), bed: V3(BED.x + .35, .72, BED.z - .05),
  guitar: V3(1.34, 1.13, -.06), card: () => card.position.clone().add(V3(0, .1, 0)), phone: () => phone.g.position.clone().add(V3(0, .16, 0)),
  mug: V3(-1.28, .98, .38), shoes: V3(.5, .26, .42), lamp: V3(-.64, .98, -1.2), poster: V3(-1.7, 1.86, -.9),
};
const ROOM_TAGS = [            // the numbers of the room (l03–l06), and where they go on the "?" moments
  { id: 'bed', at: () => A.bed, n: 4092 }, { id: 'laptop', at: () => A.laptop, n: 312 }, { id: 'jacket', at: () => A.jacket, n: 24 },
  { id: 'guitar', at: () => A.guitar, n: 1 }, { id: 'shoes', at: () => A.shoes, n: 0 },
  { id: 'lamp', at: () => A.lamp, n: 0 }, { id: 'card', at: A.card, n: 7 }, { id: 'phone', at: A.phone, n: 1423500 },
];

// ============================================================ the shots ============================================================
const SHOTS = [];
const shot = (id, t0, draw) => SHOTS.push({ id, t0, draw });
const LINE = {};
function figIdle(t) { return .006 * Math.sin(t * 2.1); }

// ---------- 1 · l01–l02: he wakes up; the room floats in the dark; a number over every object ----------
{
  const tOpen = .5, tSit0 = 1.05, tSit1 = 1.95, tScr0 = 2.05, tScr1 = 3.35, tOut0 = wd('l01', 'cada') - .45, tOut1 = wd('l01', 'número') + .35;
  const tQ = wd('l01', 'número') - .15, tPreco = wd('l02', 'preço'), tIdade = wd('l02', 'idade'), tQuantas = wd('l02', 'quantas');
  LINE.wake = { tQ, tPreco, tIdade, tQuantas };
  shot('wake', 0, t => {
    worlds('room'); mood('dawn'); resetRoom(); setPlace(0, 0, 0, 2.6);
    const L = lerp(1.5, .12, eio(seg(t, tSit0, tSit1)));
    const base = { ...BEDP, legs: 'out', lean: L, eyes: t < tOpen ? 0 : Math.abs(t - 2.9) < .07 ? .1 : 1 };
    const H = headOf(base), hx = lerp(.4, .5, seg(t, tSit0, tSit1));
    const sc = ss(seg(t, tScr0, tScr0 + .3)) * (1 - ss(seg(t, tScr1 - .3, tScr1)));
    const R = V3(hx, .53, BED.z + .2).lerp(H.clone().add(V3(.02 * Math.sin(t * 30), .15, .09)), sc);
    const look = t < tSit1 ? null : V3(2.2, lerp(.9, 1.4, seg(t, tQ, tQ + .6)), BED.z + 1.6);
    pose({ ...base, R, L: V3(hx, .53, BED.z - .2), look, pitch: .1 + .25 * sc });
    const close0 = CK(V3(.08, .7, BED.z), .62, .44, 2.1, 30, 22, 10), close1 = CK(V3(.5, .98, BED.z), .62, .3, 2.25, 30, 20, 9);
    const drift = seg(t, tOut1, T0('l03'));
    orbit(track(t, [[0, close0], [tSit0, close0], [tSit1 + .2, close1], [tOut0, close1], [tOut1, WIDE],
      [T0('l03'), CK(V3(0, .62, -.25), .58, .42, 11.2, 32, 5, 3)]]));
    // the tags: "?" over everything; "R$" on the laptop at "preço", "anos" on the guitar at "idade", struck; they pulse at "quantas vezes"
    ROOM_TAGS.forEach((o, i) => {
      if (o.id === 'card') return;
      let s = '?', strike = 0;
      if (o.id === 'laptop' && t > tPreco - .05 && t < tIdade - .1) { s = 'R$'; strike = eo(seg(t, tPreco + .3, tPreco + .55)); }
      if (o.id === 'guitar' && t > tIdade - .05 && t < tQuantas - .1) { s = 'anos'; strike = eo(seg(t, tIdade + .3, tIdade + .55)); }
      const pulse = 1 + .18 * bell(t, tQuantas, tQuantas + .45);
      tagW(t, o.at(), s, s === '?' ? C3.ink : C3.ink, tQ + i * .08, { id: 'q' + o.id + s, ph: i, mul: pulse, strike });
    });
  });
  sfx(tOpen, 'blink'); sfx(tSit0, 'rise', { d: tSit1 - tSit0 }); sfx(tOut0, 'whoosh', { d: tOut1 - tOut0 });
  ROOM_TAGS.filter(o => o.id !== 'card').forEach((o, i) => sfx(tQ + i * .08, 'tag', { k: i, soft: 1 }));
  sfx(tPreco, 'tag', { k: 2 }); sfx(tPreco + .3, 'strike'); sfx(tIdade, 'tag', { k: 4 }); sfx(tIdade + .3, 'strike'); sfx(tQuantas, 'pulse');
}

// ---------- 2 · l03–l04: the laptop opens: 312; he blinks; it is still there ----------
{
  const tA = wd('l03', 'abre') - .15, tB = tA + .75, t312 = wd('l03', 'trezentos') - .05, tBl = wd('l04', 'pisca') + .05, tStill = wd('l04', 'continua');
  shot('desk', T0('l03') - .12, t => {
    worlds('room'); mood('dawn'); resetRoom(); setPlace(-1, 0, 0, 2);
    const u = eio(seg(t, tA, tB)); setLaptop(u);
    const base = { ...SEAT, yaw: seatYaw(), lean: -.2 - .05 * bell(t, tA, tB) };
    const tipR = lidTop().add(V3(.02, 0, -.09)), tipL = lidTop().add(V3(.02, 0, .09));
    const kb = s => V3(-1.36 + .006 * Math.sin(t * 17 + s), .815, LAPTOP.z + s * .09);
    const hold = ss(seg(t, tA - .35, tA)) * (1 - ss(seg(t, tA + .5, tA + .9)));
    const desk = s => V3(-1.2, .79, -.04 + s * .14);
    const R = (t < tA + .5 ? desk(-1) : kb(-1)).lerp(tipR, hold), Lw = (t < tA + .5 ? desk(1) : kb(1)).lerp(tipL, hold);
    const blink = Math.abs(t - tBl) < .07 || Math.abs(t - tBl - .32) < .06 ? .08 : 1, big = ss(seg(t, tBl + .45, tBl + .7));
    const look = t < t312 - .2 ? V3(-1.62, .95, LAPTOP.z) : V3(-1.62, 1.25, LAPTOP.z);
    pose({ ...base, R, L: Lw, look, eyes: blink, big });
    Wo.leftWall.visible = false;
    orbit(track(t, [[T0('l03') - .12, CK(V3(-1.3, 1.0, -.02), -.75, .2, 2.7, 30, 12, 6)], [T1('l03'), CK(V3(-1.3, 1.02, -.02), -.95, .16, 2.3, 30, 14, 7)],
      [T0('l04') + .05, CK(V3(-1.32, 1.12, -.06), -.9, .08, 1.7, 30, 16, 8)], [T0('l05'), CK(V3(-1.32, 1.12, -.06), -.98, .07, 1.55, 30, 16, 8)]]));
    tagW(t, A.laptop, '312', tagCol(312), t312, { dRef: 2.2, mul: 1 + .12 * bell(t, tStill, tStill + .4), pass: false });
  });
  sfx(tA, 'lid', { d: tB - tA }); sfx(t312, 'tag', { k: 5, big: 1 }); sfx(tBl, 'blink'); sfx(tBl + .32, 'blink'); sfx(tStill, 'pulse');
}

// ---------- 3 · l05: the favourite jacket 24, the bed 4.092 ----------
{
  const t24 = wd('l05', 'vinte') - .05, tMove = t24 + 1.7, t4092 = tMove + .3;   // each tag in frame long enough to read (readcheck)
  shot('jacket', T0('l05') - .1, t => {
    worlds('room'); mood('dawn'); resetRoom(); setLaptop(1); setPlace(0, 0, -.6, 2.4);
    const lk = V3(JACKET.x, 1.25, JACKET.z).lerp(V3(BED.x, .55, BED.z), eio(seg(t, tMove - .3, tMove + .3)));
    chair.rotation.y = lerp(0, -1.0, eio(seg(t, T0('l05') - .1, T0('l05') + .6)));
    pose({ ...SEAT, yaw: seatYaw(), lean: .02, look: lk, R: null, L: null });
    orbit(track(t, [[T0('l05') - .1, CK(V3(JACKET.x + .1, 1.42, JACKET.z + .3), .36, .12, 3.3, 30, 12, 6)], [tMove, CK(V3(JACKET.x + .2, 1.4, JACKET.z + .3), .32, .12, 3.1, 30, 12, 6)],
      [tMove + .4, CK(V3(BED.x + .25, .72, BED.z + .1), .52, .34, 3.1, 30, 12, 6)], [T0('l06') + .98, CK(V3(BED.x + .3, .72, BED.z + .1), .6, .36, 2.9, 30, 12, 6)]]));
    tagW(t, A.jacket, '24', tagCol(24), t24, { dRef: 2.2, pass: false, max: 1.3 });
    tagW(t, A.bed, '4.092', tagCol(4092), t4092, { dRef: 2.4, pass: false, max: 1.3 });
  });
  sfx(t24, 'tag', { k: 3, big: 1 }); sfx(t4092, 'tag', { k: 7, big: 1 });
}

// ---------- 4 · l06: the gym card, 7; seven more times, and it's over: into the drawer ----------
{
  const tSee = wd('l06', 'cartão') - .1, t7 = wd('l06', 'sete') - .05, t7b = wd('l06', 'sete', 1), tMais = wd('l06', 'mais'), tGrab = wd('l06', 'vezes', 1) - .1, tAcabou = wd('l06', 'acabou');
  const tOpen0 = tMais, tOpen1 = tMais + .35, tDrop = tGrab + .5, tShut0 = tAcabou - .05, tShut1 = tAcabou + .3;
  shot('card', T0('l06') + .98, t => {
    worlds('room'); mood('dawn'); resetRoom(); setLaptop(1); setPlace(-1, 0, -.3, 1.6);
    const dOpen = .22 * ss(seg(t, tOpen0, tOpen1)) * (1 - ss(seg(t, tShut0, tShut1)));
    drawer.position.x = -1.42 + dOpen;
    const base = { ...SEAT, yaw: seatYaw(), lean: -.18 - .12 * bell(t, tMais - .3, tDrop + .3) };
    const reach = ss(seg(t, tMais - .35, tGrab)), carry = ss(seg(t, tGrab + .05, tDrop)), back = ss(seg(t, tDrop + .1, tDrop + .55));
    const inDrawer = V3(-1.06, .735, -.42);
    let R = V3(-1.2, .79, -.18).lerp(CARD0.clone().add(V3(.02, .02, 0)), reach).add(V3(0, .12 * Math.sin(PI * reach), 0));
    if (t > tGrab) R = CARD0.clone().add(V3(.02, .02, 0)).lerp(inDrawer.clone().add(V3(0, .1, 0)), carry).lerp(V3(-1.2, .79, -.18), back);
    if (t > tGrab && t < tDrop + .05) { card.position.copy(R).add(V3(-.02, -.03, 0)); card.rotation.set(-.3 * bell(t, tGrab, tDrop), .25, 0); }
    else if (t >= tDrop + .05) { card.position.copy(inDrawer).add(V3(dOpen - .22, 0, 0)); card.rotation.set(0, .1, 0); }
    pose({ ...base, R, L: V3(-1.36, .815, LAPTOP.z + .09), look: t < tSee ? V3(-1.62, .95, LAPTOP.z) : card.position.clone() });
    orbit(track(t, [[T0('l06') - .1, CK(V3(-1.22, .84, -.3), 2.15, .5, 1.75, 30, 16, 8)], [T1('l06') + .3, CK(V3(-1.2, .82, -.32), 2.3, .46, 1.5, 30, 18, 9)]]));
    const shut = seg(t, tShut0, tShut1);
    tagW(t, A.card(), '7', tagCol(7), t7, { dRef: 1.4, max: 1.4, mul: 1 + .2 * bell(t, t7b, t7b + .4), a: 1 - shut, pass: false });
  });
  sfx(t7, 'tag', { k: 0, big: 1, low: 1 }); sfx(t7b, 'pulse'); sfx(tOpen0, 'drawer', { d: .35 }); sfx(tDrop, 'drop', { d: .2 }); sfx(tShut0, 'drawer', { d: .35, shut: 1 });
}

// ---------- 5 · l07–l09: the phone; its number never stops climbing; it is maths: 78 × 365 × 50 ----------
const PH_N = 1423500;
{
  const tLook = wd('l07', 'olha') - .25, tPick = tLook + .5, tSw0 = tPick + .1, tSw1 = tPick + .9, tC0 = wd('l07', 'subir') - .25, tC1 = wd('l08', 'vezes') - .05;
  const tConta = wd('l09', 'conta'), t78 = wd('l09', 'setenta') - .05, tDia = wd('l09', 'por dia') - .05, t50 = wd('l09', 'cinquenta') - .3, tIsso = wd('l09', 'dá isso') - .05;
  const tPesq = wd('l09', 'pesquisa') - .1, tDive0 = T0('l10') - .2, tDive1 = wd('l10', 'cada') - .1;
  LINE.phone = { tC0, tC1 };
  shot('phone', T0('l07') - .15, t => {
    worlds('room'); mood('dawn'); resetRoom(); setLaptop(1); setPlace(-.9, 0, 0, 2);
    card.visible = false;
    chair.rotation.y = lerp(0, PI / 2 - .12, eio(seg(t, tSw0, tSw1)));
    const yaw = seatYaw(), base = { ...SEAT, yaw, lean: -.06 };
    const H = headOf(base), fwd = V3(Math.sin(yaw), 0, Math.cos(yaw)), side = V3(Math.cos(yaw), 0, -Math.sin(yaw));
    const held = SEAT.root.clone().add(V3(0, .86 + figIdle(t), 0)).addScaledVector(fwd, .42);
    const up = seg(t, tC1 - .2, tC1 + .2);
    const pick = ss(seg(t, tLook, tPick)), lift = ss(seg(t, tPick, tSw1));
    const P = PHONE_DESK.p.clone().add(V3(0, .01, 0)).lerp(held, lift);
    const look = SEAT.root.clone().add(V3(0, 1.3, 0)).addScaledVector(fwd, 2.6).lerp(H, .72);
    if (t < tPick) phoneDesk(); else phoneAt(P, look, t, 1);
    const Lw = V3(-1.2, .79, .08).lerp(PHONE_DESK.p, pick), hands = s => P.clone().addScaledVector(side, s * .055).add(V3(0, -.05, 0));
    pose({ ...base, R: t < tPick ? V3(-1.2, .79, -.14) : hands(-1), L: t < tPick ? Lw : hands(1), look: t < tC1 ? P : P.clone().add(V3(0, .25 * up, 0)), big: ss(seg(t, tC0 + .4, tC0 + .9)) });
    const ph = P.clone();
    const dive = seg(t, tDive0, tDive1);
    orbit(track(t, [[T0('l07') - .15, CK(V3(CHAIR.x - .1, .92, CHAIR.z + .1), .45, .2, 2.6, 30, 12, 6)], [tSw1, CK(ph.clone().add(V3(0, .14, 0)), .12, .14, 1.9, 30, 14, 7)],
      [tC1, CK(ph.clone().add(V3(0, .14, 0)), .08, .12, 1.15, 30, 20, 9)], [tConta + .3, CK(ph.clone().add(V3(0, .5, 0)), .05, .04, 2.6, 30, 12, 6)],
      [tDive0 - .3, CK(ph.clone().add(V3(0, .46, 0)), .02, .04, 2.4, 30, 12, 6)], [tDive0, CK(ph.clone().add(V3(0, .2, 0)), .03, .1, 1.5, 30, 18, 8)],
      [tDive1, CK(ph.clone().add(look.clone().sub(ph).setLength(.006)), Math.atan2(look.x - ph.x, look.z - ph.z), Math.asin(clamp((look.y - ph.y) / look.distanceTo(ph), -1, 1)), .09, 30, 4, 2)]], x => dive > 0 && x > 0 ? ei(x) : eio(x)));
    // the counter: it climbs from "não para de subir" and lands on "vezes"; in l09 it moves up and the maths comes in under it
    if (t > tC0) {
      const q = project(ph.clone().add(V3(0, .16, 0)));
      const n = t > tC1 ? PH_N : PH_N * Math.pow(eo(seg(t, tC0, tC1)), 1.7);
      const shake = t > tC1 && t < tC1 + .35 ? 7 * Math.sin((t - tC1) * 80) * (1 - seg(t, tC1, tC1 + .35)) : 0, jit = t < tC1 ? 1.2 * Math.sin(t * 61) : 0;
      const up = eio(seg(t, tConta, tConta + .5)), fade = 1 - seg(t, tDive1 - .22, tDive1 - .02);
      const sa = up * fade;
      if (sa > 0) { g.save(); const gb = g.createLinearGradient(0, 600, 0, 1120); gb.addColorStop(0, 'rgba(23,22,20,0)'); gb.addColorStop(.25, `rgba(23,22,20,${.72 * sa})`);
        gb.addColorStop(.75, `rgba(23,22,20,${.72 * sa})`); gb.addColorStop(1, 'rgba(23,22,20,0)'); g.fillStyle = gb; g.fillRect(0, 600, 1080, 520); g.restore(); }
      const X = lerp(q.x, 540, up), Y = lerp(q.y, 1030, up), k = lerp(1.2 + .1 * tagPop(t - tC1) * (t > tC1), 1.3, up) * (up > 0 ? 1 : tagPop(t - tC0));
      tag(X + shake + jit, Y, fmt(n), C3.loss, k * (1 + .12 * bell(t, tIsso, tIsso + .45)), clamp((t - tC0) * 8) * fade, { id: 'counter', noText: t < tC1, pass: false });
      const eq = [[t78, '78', 'por dia'], [tDia + .1, '365', 'dias'], [t50, '50', 'anos']];
      const ex = [290, 540, 790], ey = 760;
      eq.forEach(([t0, s, sub], i) => { if (t < t0) return; tag(ex[i], ey + 4 * Math.sin(t * 2 + i), s, tagCol(+s), 1.12 * tagPop(t - t0), clamp((t - t0) * 8) * fade, { sub, id: 'eq' + s, pass: false }); });
      [[tDia + .1, 415, '×', ey - 52], [t50, 665, '×', ey - 52], [tIsso, 540, '=', ey + 108]].forEach(([t0, x, c, y]) => { if (t > t0) { g.save(); g.globalAlpha = clamp((t - t0) * 6) * fade; g.font = '800 52px Montserrat'; g.fillStyle = C3.stone; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, x, y); g.restore(); } });
      if (t > tPesq) text('Pesquisa Deloitte, Brasil, 2015', 540, ey + 48, { size: 26, w: 500, col: C.pedra, align: 'center', a: clamp((t - tPesq) * 5) * fade, id: 'fonte' });
    }
  });
  sfx(tPick, 'pick'); sfx(tSw0, 'swivel', { d: tSw1 - tSw0 }); sfx(tC0, 'count', { d: tC1 - tC0 }); sfx(tC1, 'counthit');
  sfx(tConta, 'pulse'); sfx(t78, 'eq', { k: 0 }); sfx(tDia + .1, 'eq', { k: 1 }); sfx(t50, 'eq', { k: 2 }); sfx(tIsso, 'equals'); sfx(tDive0, 'dive', { d: tDive1 - tDive0 });
}

// ---------- 6 · l10: inside the phone: every profile has a number ----------
const PROF = [{ i: 4, n: 3650, kind: 'star' }, { i: 8, n: 2920, kind: 'ball' }, { i: 12, n: 1095, kind: 'heart' }];
{
  const t0 = wd('l10', 'cada') - .1, tI = wd('l10', 'influencer') - .15, tI$ = wd('l10', 'três mil') - .05, tJ = wd('l10', 'jogador') - .15, tJ$ = wd('l10', 'dois mil') - .05;
  const tE = wd('l10', 'do ex') - .1, tE$ = wd('l10', 'mil e noventa') - .05;
  const KEYS = [[t0, -2.2], [tI, PROF[0].i], [tJ - .35, PROF[0].i], [tJ, PROF[1].i], [tE - .35, PROF[1].i], [tE, PROF[2].i], [T1('l10') + .6, PROF[2].i + .25]];
  const scrollAt = t => { for (let i = 1; i < KEYS.length; i++) if (t < KEYS[i][0]) return lerp(KEYS[i - 1][1], KEYS[i][1], (i === 1 ? eo : eio)(seg(t, KEYS[i - 1][0], KEYS[i][0]))); return KEYS.at(-1)[1]; };
  const RAND = [412, 88, 1200, 640, 0, 233, 970, 51, 0, 1730, 305, 77, 0, 860];
  LINE.feed = { tI$, tJ$, tE$ };
  shot('feed', t0, t => {
    worlds('feed'); setPlace(FEED_X, .6, 0, 2.4); mood('dawn');
    const S = scrollAt(t);
    POSTS.forEach((m, i) => {
      const d = i - S, prof = PROF.find(p => p.i === i), focus = prof ? 1 - clamp(Math.abs(d) * 2.5) : 0;
      m.position.set(.05 * Math.sin(i * 1.7), 1.0 - d * .66, -.28 * d * d); m.rotation.set(.32 * d, -.08 * d, 0); m.scale.setScalar(1 + .1 * focus);
      m.visible = Math.abs(d) < 3.2;
    });
    orbit(CK(V3(FEED_X, 1.14, 0), .32 - .12 * seg(t, t0, T1('l10')), .06, 3.1, 32, 8, 5));
    POSTS.forEach((m, i) => {
      const d = i - S; if (Math.abs(d) > 1.6) return; const prof = PROF.find(p => p.i === i), p = m.position.clone().add(V3(FEED_X, .33, 0));
      if (prof) { const tt = [tI, tJ, tE][PROF.indexOf(prof)] - .03; tagW(t, p, fmt(prof.n), C3.loss, tt, { dRef: 3.1, max: 1.5, k: 1.25, pass: false, a: 1 - clamp((Math.abs(d) - .6) * 3) }); }
      else if (RAND[i]) tagW(t, p, fmt(RAND[i]), C3.loss, t0 + .05, { dRef: 3.1, max: 1, k: .8, a: .75 * (1 - clamp((Math.abs(d) - .5) * 2)), ph: i });
    });
  });
  sfx(t0, 'scroll', { d: tI - t0 }); [tI, tJ, tE].forEach((x, i) => sfx(x, 'stop', { k: i })); [tI, tJ, tE].forEach((x, i) => sfx(x - .03, 'tag', { k: 6 + i, big: 1, low: 1 }));
  sfx(tJ - .35, 'scroll', { d: .35 }); sfx(tE - .35, 'scroll', { d: .35 });
}

// ---------- 7 · l11: the screen goes dark ----------
{
  const tOff = wd('l11', 'apaga') - .05, tCut = wd('l11', 'reflexo') - .15;
  LINE.off = { tOff };
  shot('dark', T0('l11') - .1, t => {
    worlds('room'); mood('dawn'); resetRoom(); setLaptop(1); card.visible = false; setPlace(-.9, 0, 0, 2);
    chair.rotation.y = PI / 2 - .12;
    const yaw = seatYaw(), base = { ...SEAT, yaw, lean: -.12 }, fwd = V3(Math.sin(yaw), 0, Math.cos(yaw)), side = V3(Math.cos(yaw), 0, -Math.sin(yaw));
    const H = headOf(base), P = SEAT.root.clone().add(V3(0, .86, 0)).addScaledVector(fwd, .42);
    phoneAt(P, P.clone().add(V3(0, 1, 0)).lerp(H, .45), t < tOff ? t : null, t < tOff ? 1 : 0);
    pose({ ...base, R: P.clone().addScaledVector(side, -.055).add(V3(0, -.05, 0)), L: P.clone().addScaledVector(side, .055).add(V3(0, -.05, 0)), look: P });
    const az = Math.atan2(fwd.x, fwd.z) + .25;
    orbit(CK(P.clone().add(V3(0, .08, 0)).lerp(H, .25), az, .62, 1.05 - .1 * seg(t, T0('l11'), tCut), 30, 18, 9));
  });
  sfx(tOff, 'off');
}

// ---------- 8 · l11–l12: his reflection in the black screen; over him, the smallest number of all ----------
{
  const t0 = wd('l11', 'reflexo') - .15, t1 = wd('l11', 'número') - .05, tMenor = wd('l11', 'menor'), tOut = wd('l12', 'outros') - .25, tVoce = wd('l12', 'começar') - .1, tPra = wd('l12', 'pra você') - .05;
  shot('reflex', t0, t => {
    worlds('room'); mood('dawn'); resetRoom(); setLaptop(1); card.visible = false; setPlace(-.9, 0, 0, 2);
    chair.rotation.y = PI / 2 - .12;
    const yaw = seatYaw(), base = { ...SEAT, yaw, lean: -.12 }, fwd = V3(Math.sin(yaw), 0, Math.cos(yaw)), side = V3(Math.cos(yaw), 0, -Math.sin(yaw));
    const H = headOf(base), P = SEAT.root.clone().add(V3(0, .86, 0)).addScaledVector(fwd, .42);
    phoneAt(P, H, null, 0); phone.g.visible = false;
    // he looks into the black screen (the camera), at his own reflection; on "olhar pra você" his eyes open wide
    const Tg = H.clone().add(V3(0, .06, 0)), F = Tg.clone().addScaledVector(fwd, 1.45).add(V3(0, -.1, 0)), dir = F.clone().sub(Tg);
    pose({ ...base, R: P.clone().addScaledVector(side, -.055).add(V3(0, -.05, 0)), L: P.clone().addScaledVector(side, .055).add(V3(0, -.05, 0)), look: F, eyes: Math.abs(t - tVoce - .2) < .06 ? .1 : 1, big: ss(seg(t, tPra, tPra + .3)) });
    const az = Math.atan2(dir.x, dir.z), el = Math.asin(clamp(dir.y / dir.length(), -1, 1)), dd = dir.length();
    orbit(track(t, [[t0, CK(Tg, az, el, dd, 34, 8, 5)], [tVoce, CK(Tg, az, el, dd * .88, 34, 10, 6)], [T1('l12') + .3, CK(Tg, az, el, dd * .72, 34, 12, 7)]]));
    REFLECT = 1;
    tagW(t, H.clone().add(V3(0, .25, 0)), '1', C3.loss, t1, { dRef: 1.4, k: .95, max: 1, mul: 1 + .25 * bell(t, tMenor, tMenor + .4) + .3 * bell(t, tPra, tPra + .5), pass: false, id: 'self' });
    // the profiles' numbers, huge, over him ("o perfil dos outros"), and gone on "olhar pra você"
    const big = [[3650, 270, 760], [2920, 540, 690], [1095, 810, 760]];
    big.forEach(([n, x, y], i) => { const t0b = tOut + i * .12; if (t < t0b) return; const a = clamp((t - t0b) * 8) * (1 - seg(t, tVoce, tVoce + .4));
      tag(x, y + 6 * Math.sin(t * 2 + i), fmt(n), C3.loss, 1.15 * tagPop(t - t0b) * (1 - .3 * seg(t, tVoce, tVoce + .4)), a, { id: 'big' + n }); });
  });
  sfx(t1, 'tag', { k: 9, tiny: 1 }); sfx(tMenor, 'pulse', { soft: 1 }); [0, 1, 2].forEach(i => sfx(tOut + i * .12, 'tag', { k: 6 + i, big: 1, low: 1 })); sfx(tVoce, 'fade', { d: .4 }); sfx(tPra, 'tag', { k: 9, tiny: 1 });
}
let REFLECT = 0;
function reflectGlass(t) {          // looking up from the black screen: a dark glass, its edge, a faint sheen
  g.save(); g.fillStyle = 'rgba(6,7,9,.42)'; g.fillRect(0, 0, 1080, 1920);
  const gr = g.createLinearGradient(0, 300, 1080, 1500); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.48, 'rgba(255,255,255,.05)'); gr.addColorStop(.52, 'rgba(255,255,255,.0)');
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
  g.beginPath(); g.rect(0, 0, 1080, 1920); g.roundRect(36, 160, 1008, 1700, 110); g.fillStyle = '#050505'; g.fill('evenodd');
  g.strokeStyle = 'rgba(242,238,230,.10)'; g.lineWidth = 3; g.beginPath(); g.roundRect(36, 160, 1008, 1700, 110); g.stroke();
  g.restore();
}

// ---------- 9 · l13–l15: fim. — on the big phone, alone in the dark ----------
const APP = { w: 720, h: 1440 };
{
  const tFim = wd('l13', 'fim') - .1, tChips = [wd('l13', 'reels'), wd('l13', 'shorts'), wd('l13', 'para você')].map(x => x - .1);
  const tApps = [wd('l13', 'instagram'), wd('l13', 'youtube'), wd('l13', 'tiktok'), wd('l13', 'facebook')].map(x => x - .12);
  const tSwap = T0('l14') - .15, tCk = [wd('l14', 'direct'), wd('l14', 'amigos'), wd('l14', 'segue') - .1].map(x => x - .05), tSai = wd('l14', 'sai') - .05;
  const tCom = T0('l15') - .05, tType = tCom + .3, tSend = wd('l15', 'aqui') - .05, tDM = wd('l15', 'que a gente') - .05;
  LINE.app = { tFim, tSwap, tSend, tDM };
  shot('app', T0('l13') - .12, t => {
    worlds('app'); setPlace(APP_X, 1, 0, 2); mood('dawn');
    const sw = t - (T0('l13') - .12);
    appPhone.g.rotation.set(-.04, lerp(-.42, .2, eio(seg(t, T0('l13') - .12, T1('l15') + .5))), .03 * Math.sin(sw * .6));
    appPhone.g.position.set(0, 1 + .02 * Math.sin(sw * 1.1), 0);
    orbit(CK(V3(APP_X, 1.25, 0), .05, .05, 3.95, 30, 6, 3));
    appScreen(t, { tFim, tChips, tApps, tSwap, tCk, tSai, tCom, tType, tSend, tDM });
  });
  sfx(tFim, 'fimpop'); tChips.forEach((x, i) => { sfx(x, 'chip', { k: i }); sfx(x + .3, 'strike'); }); tApps.forEach((x, i) => sfx(x, 'seal', { k: i }));
  sfx(tSwap, 'swap'); tCk.forEach((x, i) => sfx(x, 'check', { k: i })); sfx(tSai, 'drop', { d: .6 });
  [0, 1, 2].forEach(i => sfx(tType + i * .13, 'key', { i })); sfx(tSend, 'send'); sfx(tDM, 'arrive');
}
// the app's screen (design system v7: Carvão, off-white, Inter for the interface, Newsreader for the phrase, Perda/Ganho only on the marks)
function appScreen(t, K) {
  const T = appPhone.T, x = T.x, Wd = APP.w, Hd = APP.h, k = Wd / 540;
  if (T.c.width !== Wd) { T.c.width = Wd; T.c.height = Hd; }
  const boxes = [];
  const say = (s, X, Y, o) => {                 // text on the screen, and its box for the reading check
    x.save(); x.globalAlpha = clamp(o.a ?? 1); x.fillStyle = o.col ?? C.offwhite; x.font = o.font; x.textAlign = o.align ?? 'left'; x.textBaseline = 'alphabetic'; x.letterSpacing = (o.track ?? 0) + 'px';
    const w = x.measureText(s).width, x0 = (o.align === 'center') ? X - w / 2 : X; x.fillText(s, X, Y); x.restore();
    if ((o.a ?? 1) > .5) boxes.push({ id: o.id ?? s, text: s, u0: x0, v0: Y - o.size * .8, u1: x0 + w, v1: Y + o.size * .25, pass: o.pass ?? false });
    return w;
  };
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = C.carvao; x.fillRect(0, 0, Wd, Hd);
  // before "fim": the same loud feed as his phone, sliding away
  const away = eio(seg(t, K.tFim - .55, K.tFim - .05));
  if (away < 1) { x.save(); x.translate(0, -Hd * away); for (let i = 0; i < 5; i++) { x.fillStyle = C3.feed[i % C3.feed.length]; x.beginPath(); x.roundRect(40, 60 + i * 300 - (t * 500) % 300, Wd - 80, 250, 26); x.fill(); } x.restore(); }
  // the wordmark: written in, left to right, on "fim"; it stays at the top
  const rev = eo(seg(t, K.tFim - .25, K.tFim + .25));
  if (rev > 0) { const ww = 300, kk = ww / 832, cx = Wd / 2, cy = 200; x.save(); x.fillStyle = C.offwhite; x.translate(cx - 416 * kk, cy - 213.5 * kk); x.scale(kk, kk);
    x.save(); x.beginPath(); x.rect(-20, -20, 20 + 745 * rev, 470); x.clip(); x.fill(bpath('wf', BRAND.word.f + BRAND.word.i + BRAND.word.m), 'evenodd'); x.restore();
    if (rev > .98) x.fill(bpath('wd', BRAND.word.dot)); x.restore(); }
  // "tira": the three tabs, each struck as it is named; then where (the four apps, as seals with initials)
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
  // "fica": Direct, friends, who you follow — each with a check in Ganho; under them, the feed, which falls out on "Só sai o feed infinito"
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
      for (let i = 0; i < 4; i++) { x.fillStyle = C3.feed[(i + 1) % C3.feed.length]; x.beginPath(); x.roundRect(48 + i * 160, 860 + fall * 420 + (i % 2) * fall * 120, 140, 230, 18); x.fill(); } x.restore(); }
    x.restore();
  }
  // "Comenta FIM": the comment field at the bottom; FIM typed and sent; the Direct with the link of the waiting list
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
  T.t.needsUpdate = true;
  // the screen's boxes → the frame (the phone turns a little: project the four corners)
  if (TXT) {
    appPhone.scr.updateWorldMatrix(true, false);
    const sw = .08 * 10, sh = .158 * 10, toS = (u, v) => project(V3((u / Wd - .5) * sw, (.5 - v / Hd) * sh, 0).applyMatrix4(appPhone.scr.matrixWorld));
    for (const b of boxes) { const P = [toS(b.u0, b.v0), toS(b.u1, b.v0), toS(b.u0, b.v1), toS(b.u1, b.v1)];
      TXT.push({ id: b.id, text: b.text, x0: Math.min(...P.map(p => p.x)), y0: Math.min(...P.map(p => p.y)), x1: Math.max(...P.map(p => p.x)), y1: Math.max(...P.map(p => p.y)), pass: b.pass }); }
  }
}

// ---------- 10 · l16–l17: the old guitar in the corner has 1; on Friday he picks it up ----------
{
  const t1 = wd('l16', 'um') - .05, tPega = wd('l17', 'pega') - .3, tLap = tPega + .85, tAc = wd('l17', 'acorde') - .05, tHor = wd('l17', 'horrível'), tCont = wd('l17', 'continua') - .1;
  const SITB = { root: V3(1.0, 0, -.5), hy: .47, yaw: -.12 };
  const LAP = { p: V3(.73, .56, -.27), r: new THREE.Euler(.05, .08, -1.22, 'YXZ') };
  const tMas = wd('l17', 'Mas', 1) - .08, strums = [tAc, tMas, tCont, Math.min(tCont + .42, T1('l17') + .02)];
  LINE.guitar = { t1, tAc, tCont, strums };
  shot('guitar', T0('l16') - .12, t => {
    worlds('room'); mood('night', seg(t, T0('l16'), T1('l16')) * .4, 'night'); resetRoom(); setLaptop(0); card.visible = false; setPlace(1, 0, -.3, 1.8);
    phone.g.visible = false;
    const pk = eio(seg(t, tPega, tLap));
    guitar.position.copy(GUITAR_REST.p).lerp(LAP.p, pk);
    guitar.quaternion.copy(new THREE.Quaternion().setFromEuler(GUITAR_REST.r)).slerp(new THREE.Quaternion().setFromEuler(LAP.r), pk);
    const along = (y, z = .06) => V3(0, y * .86, z * .86).applyQuaternion(guitar.quaternion).add(guitar.position);
    const sp = strums.reduce((q, s) => q + (t > s - .06 && t < s + .14 ? Math.sin(PI * seg(t, s - .06, s + .14)) : 0), 0);
    const reachG = ss(seg(t, tPega - .4, tPega));
    const inLap = ss(seg(t, tPega + .35, tLap));
    const R = V3(.92, .5, -.34).lerp(along(.32, .12).add(V3(0, .06 - .13 * sp, 0)), inLap);
    const Lw = t < tPega ? V3(1.08, .5, -.34).lerp(along(.62, .05), reachG) : along(lerp(.62, .78, inLap), .05);
    const wince = Math.abs(t - tHor - .1) < .35 ? .25 : 1;
    const lean = -.08 - .35 * bell(t, tPega - .4, tLap);
    pose({ ...SITB, lean, R, L: Lw, look: t < tPega - .3 ? A.guitar.clone().add(V3(0, -.45, 0)) : t < tAc ? along(.55) : along(.6).lerp(V3(.2, 1.3, 2.2), .15 * seg(t, tCont, tCont + .5)), eyes: wince, roll: Math.abs(t - tHor - .1) < .35 ? .12 * Math.sin((t - tHor) * 18) : 0 });
    orbit(track(t, [[T0('l16') - .12, CK(V3(1.22, .86, -.2), -.42, .22, 3.5, 30, 10, 5)], [T1('l16'), CK(V3(1.22, .88, -.2), -.34, .2, 3.0, 30, 12, 6)],
      [tLap, CK(V3(1.08, .92, -.28), -.22, .15, 2.6, 30, 14, 7)], [T1('l17') + .3, CK(V3(1.06, .94, -.28), -.14, .13, 2.4, 30, 14, 7)]]));
    // the tag: 1, Perda; it rides with the guitar; on "continua" it counts up with each strum and turns Ganho
    const n = 1 + strums.slice(1).filter(s => t > s).length, col = n > 1 ? C3.gain : C3.loss, tg = along(.85, 0).add(V3(0, .26, 0));
    const at = t < tPega ? A.guitar : A.guitar.clone().lerp(tg, pk);
    tagW(t, at, String(n), col, t1, { dRef: 2.3, max: 1.4, id: 'g' + n, pass: n > 1, mul: 1 + .2 * strums.slice(1).reduce((q, s) => q + bell(t, s, s + .35), 0) });
  });
  sfx(t1, 'tag', { k: 9, low: 1 }); sfx(tPega, 'pick', { guitar: 1 }); sfx(tAc, 'strum', { bad: 1 }); strums.slice(1).forEach((s, i) => { sfx(s, 'strum', { k: i }); sfx(s + .02, 'gain', { k: i }); });
}

// ---------- 11 · l18: Harvard: a road of years, people along it; the ones who walk together light up ----------
{
  const t0 = T0('l18') - .12, t85 = wd('l18', 'oitenta') - .05, tVelh = wd('l18', 'velhice'), tDin = wd('l18', 'dinheiro') - .05, tSta = wd('l18', 'status') - .05, tTal = wd('l18', 'talento') - .05;
  const tCom = wd('l18', 'com quem') - .1, tEnd = T0('l19') - .12;
  LINE.road = { t85, tCom };
  shot('road', t0, t => {
    worlds('road'); mood('dawn');
    const z = lerp(-1.2, -30, Math.pow(seg(t, t0, tCom), .95)) + lerp(0, -4, eo(seg(t, tCom, tEnd)));
    setPlace(ROAD_X, 0, z - 1.5, 4);
    const warm = eo(seg(t, tCom, tCom + 1.1)), dim = (seg(t, tDin, tDin + .3) + seg(t, tSta, tSta + .3) + seg(t, tTal, tTal + .3)) / 3;
    lightPeople(warm); roadGlow.position.set(0, 1.4, z - 2); roadGlow.intensity = 3 * warm;
    personDim(dim * (1 - warm));
    orbit(camLerp(CK(V3(ROAD_X, .45, z - 1.2), .42, .3, 3.2, 36, 8, 5), CK(V3(ROAD_X, .3, z - 3.5), .35, .62, 7.5, 36, 4, 3), eio(seg(t, tCom - .2, tEnd))));
    tagW(t, V3(ROAD_X, 1.25, z - 2.2), '85 anos', C3.amber, t85, { dRef: 3.2, k: 1.1, max: 1.3, a: 1 - seg(t, tVelh, tVelh + .4), pass: false });
  });
  sfx(t0, 'road'); sfx(t85, 'tag', { k: 4, big: 1 }); [tDin, tSta, tTal].forEach((x, i) => sfx(x, 'dim', { k: i })); sfx(tCom, 'warm', { d: 1.1 });
}
function personDim(u) {                  // before the answer: the ones alone fade a little on each "nem…"
  if (u <= 0) return;
  const c = new THREE.Color(), base = new THREE.Color(C3.fig), dim = new THREE.Color('#5f5b53');
  Wo.PEOPLE.forEach((p, i) => { if (p.grp) return; c.copy(base).lerp(dim, u); Wo.personHeads.setColorAt(i, c); Wo.personBodies.setColorAt(i, c); });
  Wo.personHeads.instanceColor.needsUpdate = Wo.personBodies.instanceColor.needsUpdate = true;
}

// ---------- 12 · l19–l20: a year later, morning; the numbers are gone; they were always there; most are smaller than you think ----------
{
  const t0 = T0('l19') - .12, tAc = wd('l19', 'acorda') - .1, tSum = wd('l19', 'sumiram'), tSemp = wd('l19', 'sempre') - .05;
  const tNb = wd('l19', 'notebook') - .1, tRoupa = wd('l19', 'roupas') - .1, tCel = wd('l19', 'celular') - .1, tMai = T0('l20') - .05, tMen = wd('l20', 'menor') - .1;
  LINE.morning = { tSemp, tMai, tMen };
  shot('morning', t0, t => {
    worlds('room'); mood('morning'); resetRoom(); setPlace(0, 0, -.4, 2.6);
    const L = lerp(1.5, .12, eio(seg(t, tAc, tAc + .8)));
    const base = { ...BEDP, legs: 'out', lean: L };
    const H = headOf(base), fwd = V3(1, 0, 0);
    const hold = ss(seg(t, tCel - .5, tCel));
    const P = V3(.74, .5, BED.z - .26).lerp(H.clone().add(V3(.28, -.3, .02)), hold);
    phone.g.visible = true; if (hold > 0) phoneAt(P, H, null, 0); else { phone.g.position.copy(P); phone.g.rotation.set(-PI / 2, 0, .4); drawOff(phone.T); }
    pose({ ...base, R: hold > 0 ? P.clone().add(V3(-.02, -.05, .05)) : V3(.45, .53, BED.z + .2), L: hold > 0 ? P.clone().add(V3(-.02, -.05, -.05)) : V3(.45, .53, BED.z - .2),
      look: t < tAc + .6 ? null : t < tCel ? V3(2.2, 1.1, BED.z + 1.2) : P, eyes: t < tAc ? 0 : 1 });
    orbit(track(t, [[t0, CK(V3(.2, .55, BED.z), .8, .78, 2.5, 30, 14, 7)], [tAc + .1, CK(V3(.24, .6, BED.z), .76, .7, 2.4, 30, 14, 7)], [tAc + .9, CK(V3(.42, .8, BED.z), .64, .38, 2.2, 30, 18, 8)], [tSemp - .3, CK(V3(.45, .85, BED.z), .7, .34, 2.4, 30, 18, 8)],
      [tSemp + 1.2, CK(V3(0, .6, -.25), .6, .46, 11.2, 32, 5, 3)], [tMai, CK(V3(0, .6, -.25), .5, .44, 10.6, 32, 5, 3)], [T0('l21'), CK(V3(0, .6, -.25), .42, .44, 10.2, 32, 5, 3)]]));
    // "eles sempre estiveram lá": ghosts of the tags, a flash each; the notebook, the clothes, the phone in his hand
    const ghosts = [['laptop', '312', tNb], ['jacket', '24', tRoupa], ['bed', '4.092', tSemp + .15], ['guitar', '1', tSemp + .3], ['phone', '1.423.500', tCel]];
    if (t < tMai) ghosts.forEach(([id, s, tg], i) => { const o = ROOM_TAGS.find(o => o.id === id), a = bell(t, tg, tg + 1.4) * .9;
      if (a > .02) tagW(t, o.at(), s, C3.stone, tg, { ghost: 1, a, ph: i, id: 'ghost' + id }); });
    // l20: they all come back, and get small
    if (t >= tMai) {
      const sh = 1 - .55 * eio(seg(t, tMen, tMen + .8));
      [['laptop', 312], ['jacket', 24], ['bed', 4092], ['guitar', 3], ['phone', PH_N], ['mug', 0], ['shoes', 0]].forEach(([id, n], i) => {
        if (!n) return; const o = ROOM_TAGS.find(o => o.id === id); tagW(t, o.at(), fmt(n), n === 3 ? C3.gain : id === 'phone' ? C3.loss : tagCol(n), tMai + i * .07, { mul: sh, ph: i, id: 'back' + id }); });
    }
  });
  sfx(tAc, 'wake'); [tNb, tRoupa, tSemp + .15, tSemp + .3, tCel].forEach((x, i) => sfx(x, 'ghost', { k: i })); sfx(tMai, 'tag', { k: 2, soft: 1 }); sfx(tMen, 'shrink', { d: .8 });
}

// ---------- 13 · l21: the room, small in the dark; which object would you be afraid to see the number of; comment FIM ----------
{
  const t0 = T0('l21') - .12, tObj = wd('l21', 'objeto') - .1, tHoje = wd('l21', 'hoje') - .1, tCom = wd('l21', 'comentários') - .25, tFim = wd('l21', 'fim') - .1, tSend = tFim + .62;
  LINE.out = { tCom, tFim, tSend };
  shot('out', t0, t => {
    worlds('room'); mood('morning', eo(seg(t, t0, END)), 'dawn'); resetRoom(); setPlace(0, 0, -.2, 2.6);
    pose({ ...BEDP, legs: 'out', lean: .12, R: V3(.45, .53, BED.z + .2), L: V3(.45, .53, BED.z - .2), look: V3(2.2, 1.0, BED.z + 1.6) });
    phone.g.position.set(.74, .5, BED.z - .26); phone.g.rotation.set(-PI / 2, 0, .4); drawOff(phone.T);
    orbit(track(t, [[t0, CK(V3(0, .6, -.25), .42, .44, 10.2, 32, 5, 3)], [END, CK(V3(0, .9, -.25), .25, .4, 24, 32, 3, 2)]], x => eio(x)));
    ROOM_TAGS.forEach((o, i) => { if (o.id === 'card' || o.id === 'phone') return; tagW(t, o.at(), '?', C3.ink, tObj + i * .08, { ph: i, mul: 1 + .15 * bell(t, tHoje, tHoje + .45), dRef: 13, id: 'q2' + o.id }); });
    commentField(t, tCom, tFim, tSend);
  });
  ROOM_TAGS.filter(o => o.id !== 'card' && o.id !== 'phone').forEach((o, i) => sfx(tObj + i * .08, 'tag', { k: i, soft: 1 })); sfx(tHoje, 'pulse');
  sfx(tCom, 'pop'); [0, 1, 2].forEach(i => sfx(tFim + i * .13, 'key', { i })); sfx(tSend, 'send');
}
// the comment field, in the design system (Inter, Superfície, Grafite lines), at the bottom of the frame
function commentField(t, tIn, tType, tSend) {
  const a = eo(seg(t, tIn, tIn + .35)); if (a <= 0) return;
  const y = 1640 + 50 * (1 - a), sent = t > tSend;
  g.save(); g.globalAlpha = a; g.fillStyle = C.superficie; rr(72, y, 936, 128, 64); g.fill(); pen(5, C.grafite); circle(146, y + 64, 36); g.stroke();
  const n = clamp(Math.floor((t - tType) / .13) + 1, 0, 3), lit = t > tType + .3 && !sent;
  g.fillStyle = lit ? C.offwhite : 'rgba(0,0,0,0)'; circle(934, y + 64, 40); g.fill(); pen(6, lit ? C.carvao : C.grafite);
  g.beginPath(); g.moveTo(914, y + 64); g.lineTo(954, y + 64); g.moveTo(936, y + 46); g.lineTo(954, y + 64); g.lineTo(936, y + 82); g.stroke(); g.restore();
  if (n === 0 && !sent) text('Adicione um comentário…', 206, y + 76, { size: 36, w: 500, col: C.grafite, a, pass: true, id: 'ph' });
  else if (!sent) { g.save(); g.globalAlpha = a; g.fillStyle = C.offwhite; g.font = '600 56px Inter'; g.fillText('FIM'.slice(0, n), 206, y + 84); g.restore(); if (TXT) TXT.push({ id: 'fim-typed2', text: 'FIM', x0: 206, y0: y + 40, x1: 330, y1: y + 96, pass: true }); }
  const pa = eo(seg(t, tSend, tSend + .3));
  if (pa > 0) { g.save(); g.globalAlpha = pa; pen(5, C.grafite); circle(132, y - 84 + 16 * (1 - pa), 30); g.stroke(); g.restore(); text('FIM', 186, y - 62 + 16 * (1 - pa), { size: 60, w: 600, a: pa, id: 'FIM2' });
    const h = eo(seg(t, tSend + .45, tSend + .7)); if (h > .01) { g.save(); g.globalAlpha = h; pen(5, C.offwhite); heart(960, y - 84, 22); g.stroke(); g.restore(); } }
}

// ---------- 14 · the end card: Carvão, the wordmark alone ----------
shot('end', END, t => {
  worlds('none'); orbit(WIDE);
});
sfx(END, 'black'); sfx(END + .12, 'logo');

// ============================================================ grain (the design system's), the end card ============================================================
let GRAIN = null;
function makeGrain() {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='390' height='693'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch' seed='3'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return img.decode().then(() => { const c = document.createElement('canvas'); c.width = 390; c.height = 693; c.getContext('2d').drawImage(img, 0, 0); GRAIN = c; });
}
function grain(a = .7) { if (!GRAIN) return; g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = a; g.drawImage(GRAIN, 0, 0, 1080, 1920); g.restore(); }

// ============================================================ a frame ============================================================
SHOTS.sort((a, b) => a.t0 - b.t0);
let SKIP3D = false;
const NOGL = new URLSearchParams(location.search).get('nogl') === '1';   // the reading check: the text boxes come from the camera maths, the picture isn't needed
function frame(t) {
  const i = SHOTS.findLastIndex(s => s.t0 <= t + 1e-9), sh = SHOTS[Math.max(0, i)];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920);
  REFLECT = 0;
  if (sh.id === 'end') {
    if (!SKIP3D) { g.fillStyle = C.carvao; g.fillRect(0, 0, 1080, 1920); }
    else { g.fillStyle = C.carvao; g.fillRect(0, 0, 1080, 1920); }
    const u = t - END; wordmark(540, 900, 440, { rev: eo(seg(u, .25, .75)), dotK: eo(seg(u, .72, .9)) }); grain(.7);
    return;
  }
  sh.draw(t);
  if (!SKIP3D && !NOGL) post.composer.render();
  if (REFLECT && !QS.get('noglass')) reflectGlass(t);
  captions(t);
}

// ============================================================ the page contract ============================================================
function events() {
  const E = SFX.slice();
  for (const s of SHOTS) E.push({ t: s.t0, type: 'scene', id: s.id });
  for (const k in TL) E.push({ t: TL[k].t, type: 'vo', id: k, d: TL[k].d });
  return E.map(e => ({ ...e, t: +e.t.toFixed(3) })).sort((a, b) => a.t - b.t);
}
const QS = new URLSearchParams(location.search);
const FROM = +(QS.get('from') ?? 0), TO = +(QS.get('to') ?? TOTAL);
window.DUR = +(TO - FROM).toFixed(3);
window.render = t => frame(FROM + t);
window.EV = events().filter(e => e.t >= FROM - 1e-6 && e.t <= TO + 1e-6).map(e => ({ ...e, t: +(e.t - FROM).toFixed(3) }));
window.TEXTS = t => { TXT = []; SKIP3D = true; try { window.render(t); } finally { SKIP3D = false; } const o = TXT; TXT = null; return o.filter(o => o.x1 > 0 && o.x0 < 1080 && o.y1 > 0 && o.y0 < 1920); };
window.SHOTS = SHOTS.map(s => ({ id: s.id, t0: s.t0 })); window.LINE = LINE;
Promise.all(['400 40px Newsreader', 'italic 400 40px Newsreader', '500 40px Inter', '600 40px Inter', '600 40px Montserrat', '700 40px Montserrat', '800 40px Montserrat'].map(f => document.fonts.load(f)).concat([makeGrain()]))
  .then(() => { buildRoad(); Wo.featurePosts?.(PROF); CAPS = buildCaps(); window.render(0); window.READY = true; });
