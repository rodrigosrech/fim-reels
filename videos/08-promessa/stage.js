// «Promessa quebrada» (fim., Criativo 08) — the reconstruction stage: the 3D of the documentary. A dark studio floor under top lights,
// the clay dummies of C07 (now a pool of them, each posed by numbers) and four sets far apart on x:
//   POD   the podcast corner: a stool, a boom mic, a little round table with a phone (its screen cracks at the end)
//   LAB   the experiment box: a glass cage on a table, a lab mouse, a lever
//   CLUB  a club floor: dummies standing still, phones up, a tower of phones in the middle (the panopticon)
//   TABLE a dinner table, four dummies on their phones
// Units: metres; the floor is y = 0; +z toward the camera. Rendered at 24 fps, ssaa 1 (the agreed lighter 3D).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makePost } from '/core/three/post.js';

export const W = 1080, H = 1920;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
// the fim. palette: Carvão ground, the off-white dummies, muted accents only (amber, Perda, sage); no blue, no saturated light
export const C = {
  bg: '#141311', floor: '#26231f', fig: '#ece8df', eye: '#171614', metal: '#8a857a', dark: '#2b2a2e', wood: '#6b5440', woodD: '#4f3e30',
  ink: '#f2eee6', stone: '#aea897', graphite: '#7b776b', line: '#3d3a35', surface: '#2a2824', loss: '#e2876f', gain: '#93c99b', amber: '#e8c57a',
};
export const POD = V(0, 0, 0), LAB = V(30, 0, 0), CLUB = V(60, 0, 0), TABLE = V(90, 0, 0);

export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
export const scene = new THREE.Scene(); scene.background = new THREE.Color(C.bg);
scene.fog = new THREE.Fog(C.bg, 7, 19);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .14;
export const camera = new THREE.PerspectiveCamera(30, W / H, .03, 120);
export const post = makePost(renderer, scene, camera, W, H, { ssaa: 1, ao: true, aoRadius: .18, aoThickness: .35, aoScale: 1.2, aoAmt: .8 });
post.bloom.strength = .12; post.bloom.threshold = .95;
post.vig.uniforms.amt.value = .42; post.vig.uniforms.warm.value = .02; post.vig.uniforms.contrast.value = .1; post.vig.uniforms.sat.value = .92;

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .78, ...o });
const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const add = (m, parent = scene) => { shade(m); parent.add(m); return m; };
export const rbox = (w, h, d, r, mat, x, y, z, parent) => { const m = add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), mat), parent); m.position.set(x, y, z); return m; };
export const cyl = (r0, r1, h, mat, x, y, z, parent, s = 24) => { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, s), mat), parent); m.position.set(x, y, z); return m; };
const sph = (r, mat, x, y, z, parent) => { const m = add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat), parent); m.position.set(x, y, z); return m; };
const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, x: c.getContext('2d'), t }; };

// ============================================================ the floor and the lights ============================================================
const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 60), std(C.floor, { roughness: .9 })); floor.rotation.x = -Math.PI / 2; floor.position.set(45, 0, 0); floor.receiveShadow = true; scene.add(floor);
export const hemi = new THREE.HemisphereLight(0x8a8a90, 0x16140f, .35); scene.add(hemi);
export const key = new THREE.SpotLight(0xfff0dc, 40, 14, .55, .55, 1.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; key.shadow.radius = 4;
scene.add(key, key.target);
export const fill = new THREE.DirectionalLight(0xffe8d0, .35); scene.add(fill, fill.target);
export const rim = new THREE.PointLight(0xe2876f, 1.2, 6, 2); scene.add(rim);
// the top light over the set being filmed (a reconstruction under a single light), the fill from the front, a warm rim behind
export function setPlace(P, o = {}) {
  key.position.set(P.x + (o.kx ?? .4), o.ky ?? 4.6, P.z + (o.kz ?? .9)); key.target.position.set(P.x + (o.tx ?? 0), 0, P.z + (o.tz ?? 0));
  key.angle = o.angle ?? .55; key.intensity = o.key ?? 40; key.color.setHex(o.keyC ?? 0xfff0dc);
  fill.position.set(P.x - 2, 2.5, P.z + 6); fill.target.position.set(P.x, .8, P.z); fill.intensity = o.fill ?? .35;
  rim.position.set(P.x + (o.rx ?? 1.6), o.ry ?? 1.6, P.z + (o.rz ?? -1.6)); rim.intensity = o.rim ?? 1.2; rim.color.setHex(o.rimC ?? 0xe2876f);
  hemi.intensity = o.hemi ?? .35; renderer.toneMappingExposure = o.exp ?? 1.1;
}

// ============================================================ the dummies ============================================================
// makeFig(): one clay dummy (C07's figure, now one per call). fig.pose(o) places it from a few numbers. Its own frame faces +z, origin under the hips.
//   o.root (world), o.yaw, o.hy (hip height), o.legs 'sit' | 'stand' (o.step: the walking phase, o.stride), o.lean (> 0 back, < 0 forward),
//   o.R / o.L (world point the wrist reaches, else at rest), o.look (world point the face turns to, else o.pitch), o.eyes (0 shut … 1), o.big
const A_UP = .2, A_LO = .25;
function ik(S, T, pole, up = A_UP, lo = A_LO) {
  const d = T.clone().sub(S), L = d.length(), u = d.clone().divideScalar(Math.max(L, 1e-6));
  if (L >= up + lo - 1e-4) return S.clone().addScaledVector(u, L * up / (up + lo));
  const x = (L * L + up * up - lo * lo) / (2 * L), h = Math.sqrt(Math.max(0, up * up - x * x));
  const p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
  return S.clone().addScaledVector(u, x).addScaledVector(p, h);
}
export const FIGS = [];
export function makeFig(color = C.fig, o = {}) {
  const g = new THREE.Group(); scene.add(g);
  const figM = std(color, { roughness: .55 }), eyeM = std(C.eye, { roughness: .3 });
  const ball = (r, m = figM) => add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m), g);
  const limb = r => add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 16, 1, true), figM), g);
  const setLimb = (m, a, b) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(1, L, 1); };
  const head = ball(.17);
  const torso = add(new THREE.Mesh(new THREE.CapsuleGeometry(.05, .26, 6, 16), figM), g);
  const eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.017, 14, 10), eyeM); e.scale.set(1, 1.25, .5); e.position.set(s * .056, .022, .163); head.add(e); return e; });
  const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(.004, .026, 4, 8), eyeM); mouth.rotation.z = Math.PI / 2; mouth.position.set(0, -.048, .165); head.add(mouth);
  if (o.bun) { const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 14), figM); b.position.set(0, .1, -.15); shade(b); head.add(b); }
  if (o.phones) {           // the podcast headphones: a band over the head, two cups
    const hm = std('#2b2a2e', { roughness: .45, metalness: .2 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(.185, .014, 10, 40, Math.PI), hm); band.position.set(0, .0, -.01); shade(band); head.add(band);
    for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .05, 24), hm); cup.rotation.z = Math.PI / 2; cup.position.set(s * .175, -.01, -.01); shade(cup); head.add(cup); }
  }
  const LB = {}; for (const k of ['upR', 'loR', 'upL', 'loL', 'thR', 'shR', 'thL', 'shL', 'neck']) LB[k] = limb(k === 'neck' ? .03 : .031);
  const JB = {}; for (const k of ['sR', 'sL', 'eR', 'eL', 'hR', 'hL', 'hipR', 'hipL', 'kR', 'kL']) JB[k] = ball(k[0] === 'h' && k.length === 2 ? .037 : .034);
  const feet = [ball(.04), ball(.04)]; feet.forEach(f => f.scale.set(.9, .6, 1.5));
  function pose(o) {
    g.visible = true;
    const stand = o.legs === 'stand', hy = o.hy ?? (stand ? .86 : .5), yaw = o.yaw ?? 0, root = o.root, lean = o.lean ?? 0;
    const P = {
      hipR: V(-.07, hy, 0), hipL: V(.07, hy, 0), kR: V(-.085, hy + .01, .36), kL: V(.085, hy + .01, .35), aR: V(-.09, .08, .41), aL: V(.095, .08, .39),
      chest: V(0, hy + .31, .02), sR: V(-.1, hy + .35, .03), sL: V(.1, hy + .35, .03), neck: V(0, hy + .41, .05), head: V(0, hy + .57, .09),
      eR: V(-.15, hy + .17, .1), eL: V(.15, hy + .17, .1), wR: V(-.1, hy + .06, .3), wL: V(.1, hy + .06, .3),
    };
    if (stand) {             // standing; o.step walks (one stride per unit of phase), the ankles swing, the knees bend a little
      const ph = (o.step ?? 0) * Math.PI * 2, st = o.stride ?? 0, sw = o.sway ?? 0;
      for (const [s, k, a, sg] of [[-1, 'kR', 'aR', 1], [1, 'kL', 'aL', -1]]) {
        const f = Math.sin(ph) * sg * st, lift = Math.max(0, Math.cos(ph) * sg) * st * .5;
        P[a] = V(s * .085, .07 + lift * .4, f + .02);
        P[k] = V(s * .085, hy * .5 + lift * .2, f * .5 + .05 + lift * .3);
      }
      P.eR = V(-.15, hy + .1, .03); P.eL = V(.15, hy + .1, .03); P.wR = V(-.16, hy - .1, .06); P.wL = V(.16, hy - .1, .06);
      if (sw) for (const k of ['chest', 'sR', 'sL', 'neck', 'head', 'eR', 'eL', 'wR', 'wL']) P[k].x += sw;
    }
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), hipC = V(0, hy, 0);
    const ql = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -lean);
    const upper = new Set(['chest', 'sR', 'sL', 'eR', 'eL', 'wR', 'wL', 'neck', 'head']);
    const J = {}; for (const k in P) { const v = P[k].clone(); if (upper.has(k) && lean) v.sub(hipC).applyQuaternion(ql).add(hipC); J[k] = v.applyQuaternion(q).add(root); }
    const hipW = hipC.clone().applyQuaternion(q).add(root), side = V(1, 0, 0).applyQuaternion(q);
    for (const [k, sh, el, wr, sg] of [['R', 'sR', 'eR', 'wR', -1], ['L', 'sL', 'eL', 'wL', 1]]) {
      if (!o[k]) continue;
      J[wr] = o[k].clone(); J[el] = ik(J[sh], J[wr], V(0, -1, 0).addScaledVector(side, sg * .8).add(o['pole' + k] || V(0, 0, 0)));
    }
    if (stand) for (const [hp, kn, an] of [['hipR', 'kR', 'aR'], ['hipL', 'kL', 'aL']]) J[kn] = ik(J[hp], J[an], J.side ?? V(0, 0, 1).applyQuaternion(q), .43, .43);
    torso.position.copy(J.chest).lerp(hipW, .45);
    torso.quaternion.setFromUnitVectors(V(0, 1, 0), J.chest.clone().sub(hipW).normalize());
    setLimb(LB.neck, J.neck, J.head.clone().lerp(J.neck, .55));
    head.position.copy(J.head);
    if (o.look) { head.up.set(0, 1, 0).applyQuaternion(ql).applyQuaternion(q); head.lookAt(o.look); if (o.roll) head.rotateZ(o.roll); }
    else head.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((o.pitch ?? .1) - lean, 0, o.roll ?? 0, 'YXZ')));
    const op = o.eyes ?? 1, big = o.big ?? 0;
    eyes.forEach(e => e.scale.set(1 + .2 * big, 1.25 * Math.max(.08, op) * (1 + .35 * big), .5));
    for (const [s, e, w, h, u, l] of [['sR', 'eR', 'wR', 'hR', 'upR', 'loR'], ['sL', 'eL', 'wL', 'hL', 'upL', 'loL']]) {
      JB[s].position.copy(J[s]); JB[e].position.copy(J[e]); JB[h].position.copy(J[w]); setLimb(LB[u], J[s], J[e]); setLimb(LB[l], J[e], J[w]);
    }
    for (const [hp, kn, an, th, sh, i] of [['hipR', 'kR', 'aR', 'thR', 'shR', 0], ['hipL', 'kL', 'aL', 'thL', 'shL', 1]]) {
      JB[hp].position.copy(J[hp]); JB[kn].position.copy(J[kn]); setLimb(LB[th], J[hp], J[kn]); setLimb(LB[sh], J[kn], J[an]);
      feet[i].position.copy(J[an]); feet[i].quaternion.copy(q); feet[i].position.add(V(0, -.035, .04).applyQuaternion(q));
    }
    J.side = side; J.fwd = V(0, 0, 1).applyQuaternion(q);
    return J;
  }
  const F = { g, pose, head, eyes, mat: figM, hide() { g.visible = false; } };
  FIGS.push(F); return F;
}
// the people: the interviewee (headphones), the girl (a bun), seven more
export const host = makeFig(C.fig, { phones: true });
export const girl = makeFig(C.fig, { bun: true });
export const extras = [...Array(7)].map(() => makeFig(C.fig));
export const hideFigs = () => FIGS.forEach(f => f.hide());

// ============================================================ phones ============================================================
// a phone whose screen is a canvas (drawn each frame by the page); a pool of them for the club and the table
export function makePhone(parent = scene, s = 1, texW = 160, texH = 320) {
  const g = new THREE.Group(); parent.add(g);
  rbox(.088 * s, .17 * s, .012 * s, .008 * s, std('#34353c', { roughness: .32, metalness: .45 }), 0, 0, 0, g);
  const T = canvasTex(texW, texH);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.08 * s, .158 * s), new THREE.MeshBasicMaterial({ map: T.t, toneMapped: false })); scr.position.z = .0065 * s; g.add(scr);
  // the camera lens on the back (what films you)
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.009 * s, 18), new THREE.MeshBasicMaterial({ color: '#0b0b0b' })); lens.position.set(-.025 * s, .06 * s, -.0066 * s); lens.rotation.y = Math.PI; g.add(lens);
  return { g, T, scr, lens };
}
export const PHONES = [...Array(9)].map(() => makePhone(scene, 1, 96, 192));
export function screen(T, mode, t = 0, o = {}) {      // 'rec' (the camera view: a dim frame, a REC dot), 'scroll' (a feed, muted), 'off'
  const { c, x } = T, w = c.width, h = c.height;
  if (mode === 'off') { x.fillStyle = '#060606'; x.fillRect(0, 0, w, h); }
  else if (mode === 'rec') {
    x.fillStyle = '#2c2a27'; x.fillRect(0, 0, w, h); x.fillStyle = '#4a4640'; x.fillRect(0, h * .55, w, h * .45);
    x.strokeStyle = 'rgba(242,238,230,.7)'; x.lineWidth = 2; x.strokeRect(8, 8, w - 16, h - 16);
    if (Math.floor(t * 2 + (o.ph ?? 0)) % 2 === 0) { x.fillStyle = C.loss; x.beginPath(); x.arc(w / 2, 26, 9, 0, 7); x.fill(); }
  } else {
    x.fillStyle = '#1b1a18'; x.fillRect(0, 0, w, h);
    const step = 84, off = (t * (o.speed ?? 90)) % step;
    for (let i = -1; i < 4; i++) { x.fillStyle = ['#8e6a5e', '#7d7a63', '#5f6b62', '#8a7350'][(i + 40 + Math.floor(t * (o.speed ?? 90) / step)) % 4]; x.fillRect(8, i * step - off + 10, w - 16, 70); }
  }
  T.t.needsUpdate = true;
}

// ============================================================ POD: the podcast corner ============================================================
export const pod = new THREE.Group(); pod.position.copy(POD); scene.add(pod);
const darkM = std(C.dark, { roughness: .5, metalness: .25 }), woodM = std(C.wood), woodDM = std(C.woodD);
cyl(.2, .2, .04, woodM, 0, .58, 0, pod, 32); cyl(.02, .02, .56, darkM, 0, .29, 0, pod); cyl(.18, .18, .02, darkM, 0, .01, 0, pod, 32);        // the stool
// the little round table in front of him (right), the phone lying on it
export const PODTABLE = V(.55, .62, .45);
cyl(.26, .26, .03, woodM, PODTABLE.x, PODTABLE.y - .015, PODTABLE.z, pod, 40); cyl(.025, .025, .6, darkM, PODTABLE.x, .3, PODTABLE.z, pod); cyl(.16, .16, .02, darkM, PODTABLE.x, .01, PODTABLE.z, pod, 32);
export const podPhone = makePhone(pod, 1, 320, 640); podPhone.g.position.set(PODTABLE.x - .05, PODTABLE.y + .008, PODTABLE.z + .02); podPhone.g.rotation.set(-Math.PI / 2, 0, .5);
// the boom mic: a stand at the left, an arm reaching to his mouth, the mic and its foam
{ cyl(.15, .15, .02, darkM, -.55, .01, .25, pod, 30); cyl(.012, .012, 1.3, darkM, -.55, .66, .25, pod);
  const arm = cyl(.01, .01, .6, darkM, -.29, 1.24, .3, pod); arm.rotation.z = Math.PI / 2 - .12;
  const mic = cyl(.03, .03, .14, darkM, -.03, 1.15, .33, pod, 24); mic.rotation.x = .25; mic.rotation.z = -.15;
  sph(.04, std('#3a3936', { roughness: 1 }), -.01, 1.2, .335, pod); }

// ============================================================ LAB: the experiment box ============================================================
export const lab = new THREE.Group(); lab.position.copy(LAB); scene.add(lab);
rbox(1.3, .05, .8, .01, std('#3a3833', { roughness: .7 }), 0, .78, 0, lab);
for (const [x, z] of [[-.6, -.35], [.6, -.35], [-.6, .35], [.6, .35]]) rbox(.04, .76, .04, .01, darkM, x, .38, z, lab);
export const BOX = { w: .7, h: .42, d: .46, y: .805 };
{ const gl = new THREE.MeshStandardMaterial({ color: '#d9dcd6', transparent: true, opacity: .08, roughness: .1, metalness: 0, depthWrite: false });
  const box = new THREE.Mesh(new THREE.BoxGeometry(BOX.w, BOX.h, BOX.d), gl); box.position.set(0, BOX.y + BOX.h / 2, 0); lab.add(box);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(BOX.w, BOX.h, BOX.d)), new THREE.LineBasicMaterial({ color: '#cfcbc2', transparent: true, opacity: .55 }));
  edges.position.copy(box.position); lab.add(edges);
  rbox(BOX.w, .012, BOX.d, .004, std('#5a564d', { roughness: 1 }), 0, BOX.y + .006, 0, lab);           // the floor of the cage (bedding)
  rbox(.1, .14, .03, .01, std(C.metal, { metalness: .5, roughness: .4 }), -BOX.w / 2 + .06, BOX.y + .1, -BOX.d / 2 + .02, lab); }   // the lever's plate
export const lever = new THREE.Group(); lever.position.set(LAB.x - BOX.w / 2 + .06, BOX.y + .1, -BOX.d / 2 + .04); scene.add(lever);
rbox(.05, .012, .07, .004, std('#c9c4b8', { metalness: .3, roughness: .4 }), 0, 0, .03, lever);
// the mouse: a body, a head with ears and a pink-ish nose, a tail of a few balls
export const mouse = new THREE.Group(); scene.add(mouse);
{ const mm = std('#e4e0d6', { roughness: .8 }), pink = std('#d9a39a', { roughness: .7 });
  const body = sph(.06, mm, 0, .05, 0, mouse); body.scale.set(1, .8, 1.6);
  const hd = sph(.035, mm, 0, .065, .1, mouse); hd.scale.set(1, .95, 1.3);
  for (const s of [-1, 1]) { const e = sph(.022, pink, s * .028, .1, .085, mouse); e.scale.set(1, 1, .3); sph(.006, std(C.eye), s * .02, .075, .135, mouse); }
  sph(.008, pink, 0, .062, .145, mouse);
  for (let i = 0; i < 9; i++) sph(.008 - i * .0005, pink, Math.sin(i * .5) * .03, .03 - i * .002, -.1 - i * .022, mouse); }

// ============================================================ CLUB: the dance floor, the tower of phones ============================================================
export const club = new THREE.Group(); club.position.copy(CLUB); scene.add(club);
export const clubLights = [0xe8c57a, 0xe2876f, 0xcfa98a].map((c, i) => { const l = new THREE.SpotLight(c, 18, 12, .32, .6, 1.4); l.position.set(CLUB.x + (i - 1) * 2.2, 4.2, -1.2); l.target.position.set(CLUB.x, 0, 0); scene.add(l, l.target); return l; });
// the crowd behind: simple instanced dummies (a head, a body), standing still
export const CROWD = [];
{ let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  while (CROWD.length < 46) { const a = rnd() * Math.PI * 2, r = 1.5 + rnd() * 3.2, z = Math.sin(a) * r * .8 - .6; if (z > -.2) continue; CROWD.push({ x: Math.cos(a) * r, z, s: .9 + rnd() * .15, yaw: rnd() * 6, ph: rnd() * 6 }); } }
export const crowdHeads = new THREE.InstancedMesh(new THREE.SphereGeometry(.17, 18, 12), std(C.fig, { roughness: .55 }), CROWD.length);
export const crowdBodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.11, .72, 6, 12), std(C.fig, { roughness: .55 }), CROWD.length);
export const crowdPhones = new THREE.InstancedMesh(new THREE.BoxGeometry(.088, .17, .012), new THREE.MeshBasicMaterial({ color: '#d8d2c4', toneMapped: false }), CROWD.length);
for (const m of [crowdHeads, crowdBodies]) { m.castShadow = true; m.receiveShadow = true; club.add(m); }
club.add(crowdPhones);
// up 0…1: the phones rise in front of the faces (each with its own delay); face (a world point): they turn to it
export function setCrowd(up = 0, face = null, t = 0) {
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = V(1, 1, 1), hid = V(0, 0, 0);
  CROWD.forEach((p, i) => {
    let yaw = p.yaw; if (face) yaw = Math.atan2(face.x - CLUB.x - p.x, face.z - p.z);
    q.setFromAxisAngle(V(0, 1, 0), yaw); const sc = V(p.s, p.s, p.s);
    M.compose(V(p.x, .55 * p.s, p.z), q, sc); crowdBodies.setMatrixAt(i, M);
    M.compose(V(p.x, 1.34 * p.s + .005 * Math.sin(t * 1.3 + p.ph), p.z), q, sc); crowdHeads.setMatrixAt(i, M);
    const u = clamp01((up * 1.6) - (i % 7) * .09), f = V(Math.sin(yaw), 0, Math.cos(yaw));
    if (u > 0) { M.compose(V(p.x + f.x * .32, (1.0 + .45 * u) * p.s, p.z + f.z * .32), q, V(1.2 * u, 1.2 * u, 1.2 * u)); } else M.compose(V(p.x, -5, p.z), q, hid);
    crowdPhones.setMatrixAt(i, M);
  });
  crowdHeads.instanceMatrix.needsUpdate = crowdBodies.instanceMatrix.needsUpdate = crowdPhones.instanceMatrix.needsUpdate = true;
}
const clamp01 = x => Math.max(0, Math.min(1, x));
// the tower: a pole in the middle of the floor, rings of phones all around it, every lens facing out
export const tower = new THREE.Group(); tower.position.set(CLUB.x, 0, -.4); scene.add(tower);
export const TOWER_PH = [];
{ cyl(.05, .07, 3.4, darkM, 0, 1.7, 0, tower, 20);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + r * .4, p = makePhone(tower, 1.6, 64, 128);
    p.g.position.set(Math.sin(a) * .16, 1.6 + r * .45, Math.cos(a) * .16); p.g.rotation.y = a; TOWER_PH.push({ p, a, r }); } }

// ============================================================ TABLE: dinner, today ============================================================
export const table = new THREE.Group(); table.position.copy(TABLE); scene.add(table);
rbox(1.5, .05, .9, .02, woodM, 0, .74, 0, table);
for (const [x, z] of [[-.68, -.38], [.68, -.38], [-.68, .38], [.68, .38]]) rbox(.05, .72, .05, .01, woodDM, x, .36, z, table);
for (const [x, z] of [[-.4, 0], [.4, 0]]) { cyl(.11, .1, .015, std('#e9e5dc', { roughness: .4 }), x, .775, z * .9 - .2, table, 30); cyl(.11, .1, .015, std('#e9e5dc', { roughness: .4 }), x, .775, .2, table, 30); }
for (const [x, z] of [[-.4, -.62], [.4, -.62], [-.4, .62], [.4, .62]]) { rbox(.4, .05, .4, .015, woodDM, x, .46, z, table); }

export function hideAll() { hideFigs(); PHONES.forEach(p => { p.g.visible = false; }); }
