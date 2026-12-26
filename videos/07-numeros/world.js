// «Números» — the 3D world: renderer + post, the palette, the bedroom diorama (cut open, floating in the dark), the clay stick figure,
// the props that move (laptop lid, phone, gym card, drawer, guitar), and three places outside the room, far from it:
// the feed inside the phone (FEED_X), the fim. phone (APP_X) and the Harvard road of years (ROAD_X).
// Units: metres. The room's floor is y = 0; +z is toward the camera of the wide shot.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makePost } from '/core/three/post.js';

export const W = 1080, H = 1920;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
// the fim. palette with a few accents (approved 26/12: "nem 8 nem 80"): Carvão ground, muted terracotta / sage / mustard, an amber lamp,
// a cool window; only the feed on the phone is saturated
export const C = {
  bg: '#171614', wall: '#353a46', floor: '#4a433a', rug: '#5f7d68', wood: '#7a5f45', woodD: '#5c4634', bedFrame: '#5e4836', sheet: '#e6e1d7',
  duvet: '#b0604c', pillow: '#ece7dd', fig: '#ece8df', eye: '#171614', metal: '#8a857a', shade: '#ffd8a0', guitar: '#b9824e', shoes: '#ece8df',
  jacket: '#c79a45', mug: '#ece8df', poster: '#d6a84e', chair: '#4b5262', sole: '#b0604c', card: '#e2876f',
  ink: '#f2eee6', stone: '#aea897', graphite: '#7b776b', line: '#3d3a35', surface: '#2a2824', loss: '#e2876f', gain: '#93c99b', amber: '#e8c57a',
  feed: ['#ff5a7a', '#ffb347', '#35d6ff', '#7b5cff', '#5ff2c4', '#ff7b3d'],
};
export const FEED_X = 60, APP_X = 120, ROAD_X = -90;

export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1.5); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
export const scene = new THREE.Scene(); scene.background = new THREE.Color(C.bg);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .2;
export const camera = new THREE.PerspectiveCamera(32, W / H, .03, 160);
export const post = makePost(renderer, scene, camera, W, H, { ssaa: 1.5, ao: true, aoRadius: .18, aoThickness: .35, aoScale: 1.3, aoAmt: .85 });
post.bloom.strength = .28; post.bloom.threshold = .92;
post.vig.uniforms.amt.value = .32; post.vig.uniforms.warm.value = .02; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.sat.value = 1.0;

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .78, ...o });
const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const add = (m, parent = scene) => { shade(m); parent.add(m); return m; };
export const rbox = (w, h, d, r, mat, x, y, z, parent) => { const m = add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), mat), parent); m.position.set(x, y, z); return m; };
const TAU5 = Math.PI * 2 / 5;
const cyl = (r0, r1, h, mat, x, y, z, parent, s = 28) => { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, s), mat), parent); m.position.set(x, y, z); return m; };
const canvasTex = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, x: c.getContext('2d'), t }; };

// ============================================================ the room ============================================================
export const room = new THREE.Group(); scene.add(room);
const wallM = std(C.wall, { roughness: .92 }), woodM = std(C.wood), woodD = std(C.woodD);
rbox(3.5, .2, 2.9, .03, std(C.floor, { roughness: .85 }), -.05, -.1, -.05, room);
rbox(1.95, .016, 1.4, .008, std(C.rug, { roughness: 1 }), .32, .008, .12, room);
const WX0 = .2, WX1 = 1.02, WY0 = .98, WY1 = 1.72, BZ = -1.45;                     // the window in the back wall
rbox(1.85 + .1, 2.25, .1, .02, wallM, (-1.8 + WX0) / 2, 1.125, BZ, room);
rbox(1.68 - WX1, 2.25, .1, .02, wallM, (WX1 + 1.68) / 2, 1.125, BZ, room);
rbox(WX1 - WX0, WY0, .1, .01, wallM, (WX0 + WX1) / 2, WY0 / 2, BZ, room);
rbox(WX1 - WX0, 2.25 - WY1, .1, .01, wallM, (WX0 + WX1) / 2, (WY1 + 2.25) / 2, BZ, room);
export const leftWall = rbox(.1, 2.25, 2.9, .02, wallM, -1.8, 1.125, -.05, room);
const frameM = std('#e9e6df', { roughness: .6 });
for (const [w, h, x, y] of [[WX1 - WX0 + .08, .05, (WX0 + WX1) / 2, WY0 - .02], [WX1 - WX0 + .08, .05, (WX0 + WX1) / 2, WY1 + .02], [.05, WY1 - WY0, WX0 - .02, (WY0 + WY1) / 2], [.05, WY1 - WY0, WX1 + .02, (WY0 + WY1) / 2]])
  rbox(w, h, .12, .01, frameM, x, y, BZ + .02, room);
rbox(WX1 - WX0 + .14, .03, .14, .01, frameM, (WX0 + WX1) / 2, WY0 - .055, BZ + .07, room);
for (let i = 0; i < 13; i++) { const s = rbox(WX1 - WX0 - .02, .008, .05, .003, frameM, (WX0 + WX1) / 2, WY0 + .04 + i * .054, BZ + .04, room); s.rotation.x = .5; }
export const skyM = new THREE.MeshBasicMaterial({ color: '#7f93b8' });
const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), skyM); sky.position.set((WX0 + WX1) / 2, 1.35, BZ - .35); room.add(sky);
rbox(.02, .42, .3, .008, std(C.poster), -1.74, 1.5, -.9, room);

// bed (along x, head at the left), nightstand + lamp
export const BED = { x: .58, z: -.86, x0: -.27, x1: 1.43, top: .47 };
rbox(1.7, .26, .98, .04, std(C.bedFrame), BED.x, .13, BED.z, room);
rbox(.07, .66, .98, .03, std(C.bedFrame), BED.x0 - .03, .33, BED.z, room);
rbox(1.65, .14, .92, .05, std(C.sheet, { roughness: .9 }), BED.x, .33, BED.z, room);
rbox(.32, .1, .56, .05, std(C.pillow, { roughness: .95 }), BED.x0 + .2, .44, BED.z, room);
export const duvet = rbox(1.18, .1, 1.0, .05, std(C.duvet, { roughness: .95 }), BED.x + .24, .43, BED.z, room);
rbox(.1, .11, 1.01, .05, std(C.sheet, { roughness: .9 }), BED.x - .35, .44, BED.z, room);
rbox(.34, .44, .32, .03, woodM, -.58, .22, -1.17, room);
rbox(.27, .012, .02, .004, woodD, -.58, .3, -1.005, room);
cyl(.055, .06, .025, std(C.metal, { metalness: .4, roughness: .4 }), -.64, .455, -1.2, room);
cyl(.012, .012, .24, std(C.metal, { metalness: .4, roughness: .4 }), -.64, .58, -1.2, room);
export const shadeM = new THREE.MeshStandardMaterial({ color: C.shade, emissive: C.shade, emissiveIntensity: .95, side: THREE.DoubleSide, roughness: .8 });
const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(.075, .125, .15, 36, 1, true), shadeM); lampShade.position.set(-.64, .73, -1.2); room.add(lampShade);
export const lampL = new THREE.PointLight(0xffb46a, 2.3, 3.2, 2); lampL.position.set(-.62, .68, -1.12); room.add(lampL);

// desk on the left wall: laptop, mug, the gym card, a drawer under the top
export const DESK = { x: -1.42, top: .76 };
rbox(.62, .05, 1.3, .015, woodM, DESK.x, DESK.top, -.08, room);
for (const [x, z] of [[-1.68, -.68], [-1.68, .52], [-1.16, -.68], [-1.16, .52]]) rbox(.04, .74, .04, .01, woodD, x, .37, z, room);
export const drawer = new THREE.Group(); drawer.position.set(-1.42, .66, -.42); room.add(drawer);
rbox(.5, .12, .36, .012, woodM, 0, 0, 0, drawer); rbox(.012, .02, .12, .004, std(C.metal, { metalness: .5, roughness: .4 }), .26, 0, 0, drawer);
const lapM = std('#c9ccd3', { metalness: .5, roughness: .35 });
export const LAPTOP = V(-1.42, .795, -.02);
rbox(.25, .018, .36, .006, lapM, LAPTOP.x, LAPTOP.y, LAPTOP.z, room);
export const lid = new THREE.Group(); lid.position.set(LAPTOP.x - .125, LAPTOP.y + .005, LAPTOP.z); room.add(lid);
rbox(.012, .24, .36, .004, lapM, 0, .12, 0, lid);
export const lapScreenM = new THREE.MeshBasicMaterial({ color: '#bcd6e4' });
const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(.33, .21), lapScreenM); lapScreen.rotation.y = Math.PI / 2; lapScreen.position.set(.0075, .125, 0); lid.add(lapScreen);
export const lapL = new THREE.PointLight(0x9fc4d8, .45, 1.8, 2); lapL.position.set(-1.25, .98, -.02); room.add(lapL);
const mugM = std(C.mug, { roughness: .5 }); cyl(.036, .032, .085, mugM, -1.28, .828, .38, room);
const handle = add(new THREE.Mesh(new THREE.TorusGeometry(.024, .007, 10, 20), mugM), room); handle.position.set(-1.238, .833, .38);
export const card = new THREE.Group(); room.add(card);
rbox(.085, .004, .054, .003, std(C.card, { roughness: .5 }), 0, 0, 0, card);
const stripe = new THREE.Mesh(new THREE.PlaneGeometry(.085, .01), std('#2a2824')); stripe.rotation.x = -Math.PI / 2; stripe.position.set(0, .0025, -.012); card.add(stripe);
export const CARD0 = V(-1.3, .787, -.4);
// an office chair that swivels (chair.rotation.y): at 0 the seat faces the desk (−x)
const chairM = std(C.chair), darkM = std('#26252a', { roughness: .5 });
export const CHAIR = V(-.95, .46, -.04);
export const chair = new THREE.Group(); chair.position.set(CHAIR.x, 0, CHAIR.z); room.add(chair);
rbox(.44, .06, .44, .025, chairM, 0, CHAIR.y, 0, chair);
rbox(.06, .46, .42, .025, chairM, .23, .74, 0, chair);
cyl(.022, .022, .36, darkM, 0, .26, 0, chair);
for (let i = 0; i < 5; i++) { const a = i * TAU5, b = rbox(.26, .03, .04, .012, darkM, Math.cos(a) * .12, .06, Math.sin(a) * .12, chair); b.rotation.y = -a;
  const w = add(new THREE.Mesh(new THREE.SphereGeometry(.024, 14, 10), darkM), chair); w.position.set(Math.cos(a) * .24, .024, Math.sin(a) * .24); }
// the favourite jacket hangs on a hook on the back wall, left of the nightstand
const jacketM = std(C.jacket, { roughness: .95 });
const JX = -1.2, JZ = BZ + .14;
rbox(.03, .03, .08, .01, std(C.metal, { metalness: .5, roughness: .4 }), JX, 1.5, BZ + .08, room);
// a zip-up jacket on a hanger: the body, the sleeves hanging, the collar, a dark zip, two pockets, a hood behind
{ const jg = new THREE.Group(); jg.position.set(JX, 0, JZ); room.add(jg); const zipM = std('#3a2f22', { roughness: .6 });
  rbox(.38, .48, .09, .06, jacketM, 0, 1.2, 0, jg);
  for (const x of [-1, 1]) { const sl = rbox(.085, .46, .08, .04, jacketM, x * .215, 1.17, .005, jg); sl.rotation.z = x * .1;
    rbox(.07, .05, .07, .025, std('#a98238', { roughness: .95 }), x * .238, .935, .01, jg);
    rbox(.08, .012, .01, .004, zipM, x * .09, 1.1, .049, jg); }
  rbox(.42, .06, .1, .03, jacketM, 0, 1.43, .002, jg);
  const hood = rbox(.26, .16, .07, .06, std('#b48a3c', { roughness: .95 }), 0, 1.47, -.035, jg); hood.rotation.x = -.2;
  rbox(.012, .44, .012, .004, zipM, 0, 1.2, .048, jg);
  const hanger = new THREE.Mesh(new THREE.TorusGeometry(.03, .005, 8, 18, Math.PI * 1.4), std(C.metal, { metalness: .6, roughness: .35 })); hanger.position.set(0, 1.52, .0); hanger.rotation.z = -.5; jg.add(hanger); }
export const JACKET = V(JX, 1.55, JZ);

// guitar against the back wall, right of the bed; sneakers on the rug
export const guitar = new THREE.Group(); room.add(guitar);
const gM = std(C.guitar, { roughness: .45 }), gD = std('#2a1c12', { roughness: .5 });
const gb1 = add(new THREE.Mesh(new THREE.SphereGeometry(.17, 32, 20), gM), guitar); gb1.scale.set(1, 1.05, .32); gb1.position.set(0, .2, 0);
const gb2 = add(new THREE.Mesh(new THREE.SphereGeometry(.13, 32, 20), gM), guitar); gb2.scale.set(1, 1.05, .32); gb2.position.set(0, .43, 0);
const hole = new THREE.Mesh(new THREE.CircleGeometry(.04, 24), std('#120c08')); hole.position.set(0, .32, .056); guitar.add(hole);
rbox(.045, .5, .03, .008, gD, 0, .78, .01, guitar); rbox(.07, .12, .03, .01, gD, 0, 1.08, .01, guitar);
// the guitar rests on a stand in the front-right corner (GUITAR_REST); the film moves it to his lap
guitar.scale.setScalar(.86);
export const GUITAR_REST = { p: V(1.4, .03, .02), r: new THREE.Euler(-.2, -.35, 0, 'YXZ') };
guitar.position.copy(GUITAR_REST.p); guitar.rotation.copy(GUITAR_REST.r);
{ const st = new THREE.Group(); st.position.set(1.4, 0, .02); st.rotation.y = -.35; room.add(st); const sM = std('#26252a', { roughness: .5 });
  rbox(.34, .03, .26, .01, sM, 0, .015, -.04, st); rbox(.3, .05, .05, .015, sM, 0, .07, .06, st);
  const pole = rbox(.025, .8, .025, .008, sM, 0, .42, -.2, st); pole.rotation.x = -.2; rbox(.12, .025, .05, .01, sM, 0, .8, -.27, st); }
const shoeM = std(C.shoes, { roughness: .7 }), soleM = std(C.sole);
for (const [x, z, r] of [[.42, .42, .35], [.6, .38, .05]]) {
  const s = rbox(.1, .07, .21, .035, shoeM, x, .045, z, room); s.rotation.y = r; const so = rbox(.105, .02, .215, .008, soleM, x, .01, z, room); so.rotation.y = r;
}

// lights: the hemisphere everywhere; the key follows the place being filmed (setPlace); the window, the lamp and a warm rim live in the room
export const hemi = new THREE.HemisphereLight(0x8a8f9e, 0x1c1a17, .6); scene.add(hemi);
export const key = new THREE.DirectionalLight(0xfff2e2, .8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 18 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02; key.shadow.radius = 5;
scene.add(key, key.target);
export function setPlace(x, y = 0, z = 0, span = 3) {
  key.position.set(x + 3.5, y + 6.5, z + 5.5); key.target.position.set(x, y + .4, z - .4);
  Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); key.shadow.camera.updateProjectionMatrix();
}
export const win = new THREE.SpotLight(0xb8c6e0, 7, 7, .42, .7, 1.6); win.position.set(.6, 2.2, -3.5); win.target.position.set(.5, 0, .0);
win.castShadow = true; win.shadow.mapSize.set(1024, 1024); win.shadow.bias = -.0004; win.shadow.radius = 3; room.add(win, win.target);
const rim = new THREE.PointLight(0xe2876f, .9, 4.5, 2); rim.position.set(2.2, 1.4, .2); room.add(rim);

// ============================================================ the figure ============================================================
const figM = std(C.fig, { roughness: .55 }), eyeM = std(C.eye, { roughness: .3 });
export const fig = new THREE.Group(); scene.add(fig);
const ball = (r, m = figM) => add(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), m), fig);
const limb = r => add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 20, 1, true), figM), fig);
const setLimb = (m, a, b) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(1, L, 1); };
export const head = ball(.17);
const torso = add(new THREE.Mesh(new THREE.CapsuleGeometry(.05, .26, 8, 20), figM), fig);
export const eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.017, 16, 12), eyeM); e.scale.set(1, 1.25, .5); e.position.set(s * .056, .022, .163); head.add(e); return e; });
const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(.004, .026, 4, 8), eyeM); mouth.rotation.z = Math.PI / 2; mouth.position.set(0, -.048, .165); head.add(mouth);
const LB = {}; for (const k of ['upR', 'loR', 'upL', 'loL', 'thR', 'shR', 'thL', 'shL', 'neck']) LB[k] = limb(k === 'neck' ? .03 : .031);
const JB = {}; for (const k of ['sR', 'sL', 'eR', 'eL', 'hR', 'hL', 'hipR', 'hipL', 'kR', 'kL']) JB[k] = ball(k[0] === 'h' && k.length === 2 ? .037 : .034);
const feet = [ball(.04), ball(.04)]; feet.forEach(f => f.scale.set(.9, .6, 1.5));
// pose(o): the figure from a few numbers. Its own frame faces +z, the origin under the hips.
//   o.root (world), o.yaw (turns +z toward the world), o.hy (hip height), o.legs 'sit' (knees bent, feet down) or 'out' (in bed),
//   o.lean (> 0 tips the upper body back, < 0 forward, about the hips), o.R / o.L (world point the wrist reaches, else at rest),
//   o.look (world point the face turns to, else straight ahead with o.pitch), o.eyes (0 shut … 1 open), o.big (eyes wide 0…1).
const A_UP = .2, A_LO = .25;
function ik(S, T, pole) {
  const d = T.clone().sub(S), L = d.length(), u = d.clone().divideScalar(Math.max(L, 1e-6));
  if (L >= A_UP + A_LO - 1e-4) return S.clone().addScaledVector(u, L * A_UP / (A_UP + A_LO));
  const x = (L * L + A_UP * A_UP - A_LO * A_LO) / (2 * L), h = Math.sqrt(Math.max(0, A_UP * A_UP - x * x));
  const p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
  return S.clone().addScaledVector(u, x).addScaledVector(p, h);
}
export function pose(o) {
  const hy = o.hy ?? .5, yaw = o.yaw ?? 0, root = o.root, lean = o.lean ?? 0;
  const P = {
    hipR: V(-.07, hy, 0), hipL: V(.07, hy, 0), kR: V(-.085, hy + .01, .36), kL: V(.085, hy + .01, .35), aR: V(-.09, .08, .41), aL: V(.095, .08, .39),
    chest: V(0, hy + .31, .02), sR: V(-.1, hy + .35, .03), sL: V(.1, hy + .35, .03), neck: V(0, hy + .41, .05), head: V(0, hy + .57, .09),
    eR: V(-.15, hy + .17, .1), eL: V(.15, hy + .17, .1), wR: V(-.1, hy + .06, .3), wL: V(.1, hy + .06, .3),
  };
  if (o.legs === 'out') { P.kR = V(-.08, hy, .38); P.kL = V(.08, hy, .38); P.aR = V(-.08, hy, .76); P.aL = V(.08, hy, .76); }
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), hipC = V(0, hy, 0);
  const ql = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -lean);
  const upper = new Set(['chest', 'sR', 'sL', 'eR', 'eL', 'wR', 'wL', 'neck', 'head']);
  const J = {}; for (const k in P) { const v = P[k].clone(); if (upper.has(k) && lean) v.sub(hipC).applyQuaternion(ql).add(hipC); J[k] = v.applyQuaternion(q).add(root); }
  const hipW = hipC.clone().applyQuaternion(q).add(root), side = V(1, 0, 0).applyQuaternion(q);
  for (const [k, sh, el, wr, sg] of [['R', 'sR', 'eR', 'wR', -1], ['L', 'sL', 'eL', 'wL', 1]]) {
    if (!o[k]) continue;
    J[wr] = o[k].clone(); J[el] = ik(J[sh], J[wr], V(0, -1, 0).addScaledVector(side, sg * .8).add(o['pole' + k] || V(0, 0, 0)));
  }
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
    feet[i].position.copy(J[an]); feet[i].quaternion.copy(q);
    if (o.legs === 'out') { feet[i].position.y += .03; feet[i].rotateX(-Math.PI / 2); } else feet[i].position.add(V(0, -.035, .04).applyQuaternion(q));
  }
  J.side = side; J.fwd = V(0, 0, 1).applyQuaternion(q);
  return J;
}
export const toWorld = (v, root, yaw) => v.clone().applyAxisAngle(V(0, 1, 0), yaw).add(root);

// ============================================================ the phone (in the room and, big, in the app place) ============================================================
function makePhone(parent, s = 1, texW = 160, texH = 320) {
  const g = new THREE.Group(); parent.add(g);
  rbox(.088 * s, .17 * s, .012 * s, .008 * s, std('#34353c', { roughness: .32, metalness: .45 }), 0, 0, 0, g);
  const T = canvasTex(texW, texH);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.08 * s, .158 * s), new THREE.MeshBasicMaterial({ map: T.t, toneMapped: false })); scr.position.z = .0065 * s; g.add(scr);
  return { g, T, scr };
}
export const phone = makePhone(scene);
export const PHONE_DESK = { p: V(-1.24, .787, .16), r: new THREE.Euler(-Math.PI / 2, 0, .3) };
export const phoneL = new THREE.PointLight(0xffc8d8, .22, .5, 2); scene.add(phoneL);
// the feed on a screen: saturated tiles scrolling up (the only loud colour in the room)
export function drawFeed(T, t, speed = 260, k = 1) {
  const { c, x } = T, w = c.width, h = c.height, s = w / 160;
  x.fillStyle = '#141210'; x.fillRect(0, 0, w, h);
  const step = 140 * s, off = (t * speed * s) % step, n0 = Math.floor(t * speed * s / step);
  for (let i = -1; i < Math.ceil(h / step) + 1; i++) {
    const y = i * step - off + 20 * s, col = C.feed[((i + n0) % C.feed.length + C.feed.length) % C.feed.length];
    x.globalAlpha = k; x.fillStyle = col; x.beginPath(); x.roundRect(10 * s, y, 140 * s, 118 * s, 10 * s); x.fill();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(14 * s, y + 124 * s, 90 * s, 6 * s); x.globalAlpha = 1;
  }
  T.t.needsUpdate = true;
}
export function drawOff(T) { const { c, x } = T; x.fillStyle = '#050505'; x.fillRect(0, 0, c.width, c.height); T.t.needsUpdate = true; }

// ============================================================ the feed inside the phone ============================================================
export const feedW = new THREE.Group(); feedW.position.set(FEED_X, 0, 0); scene.add(feedW);
export const POSTS = [];
for (let i = 0; i < 14; i++) {
  const T = canvasTex(360, 560), x = T.x, col = C.feed[i % C.feed.length], col2 = C.feed[(i + 2) % C.feed.length];
  x.fillStyle = '#1e1c19'; x.beginPath(); x.roundRect(0, 0, 360, 560, 28); x.fill();
  const gr = x.createLinearGradient(0, 90, 360, 470); gr.addColorStop(0, col); gr.addColorStop(1, col2); x.fillStyle = gr; x.fillRect(16, 92, 328, 380);
  x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.arc(180, 282, 70, 0, 7); x.fill();
  x.fillStyle = '#3d3a35'; x.beginPath(); x.arc(52, 46, 28, 0, 7); x.fill();                      // a faceless avatar: head and shoulders
  x.fillStyle = '#aea897'; x.beginPath(); x.arc(52, 39, 10, 0, 7); x.fill(); x.beginPath(); x.ellipse(52, 66, 17, 11, 0, Math.PI, 0); x.fill();
  x.fillStyle = 'rgba(242,238,230,.75)'; x.fillRect(94, 34, 130, 12); x.fillStyle = 'rgba(242,238,230,.35)'; x.fillRect(94, 54, 80, 9);
  for (let k = 0; k < 3; k++) { x.fillStyle = 'rgba(242,238,230,.5)'; x.beginPath(); x.arc(40 + k * 52, 512, 14, 0, 7); x.fill(); }
  const m = new THREE.Mesh(new RoundedBoxGeometry(.36, .56, .02, 3, .02), [std('#1e1c19'), std('#1e1c19'), std('#1e1c19'), std('#1e1c19'),
    new THREE.MeshStandardMaterial({ map: T.t, roughness: .6, emissive: '#ffffff', emissiveMap: T.t, emissiveIntensity: .35 }), std('#1e1c19')]);
  m.castShadow = true; feedW.add(m); POSTS.push(m);
}

// ============================================================ the fim. phone: big, alone in the dark ============================================================
export const appW = new THREE.Group(); appW.position.set(APP_X, 0, 0); scene.add(appW);
export const appPhone = makePhone(appW, 10, 720, 1440);
appPhone.g.position.set(0, 1, 0);

// ============================================================ Harvard: a road of years, people along it ============================================================
export const roadW = new THREE.Group(); roadW.position.set(ROAD_X, 0, 0); scene.add(roadW);
export const ROAD = { len: 44, y0: 1938, y1: 2025 };
export function buildRoad() {
  const T = canvasTex(256, 4096), x = T.x;
  x.fillStyle = '#6f6656'; x.fillRect(0, 0, 256, 4096);
  for (let i = 0; i < 4096; i += 64) { x.fillStyle = i % 128 ? '#bcae93' : '#b1a387'; x.fillRect(8, i + 4, 240, 56); }
  x.font = '700 30px Montserrat'; x.fillStyle = '#2a2824'; x.textAlign = 'left';
  for (let yr = 1940; yr <= 2020; yr += 10) { const v = (yr - ROAD.y0) / (ROAD.y1 - ROAD.y0); const py = 4096 * (1 - v); x.save(); x.translate(20, py); x.fillText(String(yr), 0, 0); x.restore(); }
  T.t.wrapS = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(new RoundedBoxGeometry(.7, .06, ROAD.len, 3, .02), std('#6f6656'));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(.66, ROAD.len), new THREE.MeshStandardMaterial({ map: T.t, roughness: .7 }));
  top.rotation.x = -Math.PI / 2; top.position.y = .031; m.add(top); m.position.set(0, -.03, -ROAD.len / 2); m.receiveShadow = true; roadW.add(m);
  for (let side = -1; side <= 1; side += 2) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, ROAD.len), std('#2f3a33', { roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(side * 1.55, -.005, -ROAD.len / 2); gr.receiveShadow = true; roadW.add(gr); }
}
// people: instanced heads and bodies; some stand in groups (they light up), some alone
export const PEOPLE = [];
{
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let z = -1; z > -ROAD.len + 1; z -= 1.15) {
    for (const side of [-1, 1]) {
      const grp = rnd() < .5, n = grp ? 2 + Math.floor(rnd() * 3) : 1, cx = side * (.75 + rnd() * .9), cz = z - rnd() * .6;
      for (let i = 0; i < n; i++) PEOPLE.push({ x: cx + (i - (n - 1) / 2) * .17 + (rnd() - .5) * .04, z: cz + (rnd() - .5) * .12, grp, age: -z / ROAD.len, s: .85 + rnd() * .2, ph: rnd() * 6 });
    }
  }
}
export const personHeads = new THREE.InstancedMesh(new THREE.SphereGeometry(.095, 20, 14), std(C.fig, { roughness: .55 }), PEOPLE.length);
export const personBodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.062, .2, 6, 14), std(C.fig, { roughness: .55 }), PEOPLE.length);
for (const m of [personHeads, personBodies]) { m.castShadow = true; m.receiveShadow = true; roadW.add(m); }
{
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  PEOPLE.forEach((p, i) => {
    const stoop = .12 * p.age;                                          // older down the road: a little stooped
    q.setFromAxisAngle(V(1, 0, 0), stoop); s.setScalar(p.s);
    M.compose(V(p.x, .17 * p.s, p.z), q, s); personBodies.setMatrixAt(i, M);
    M.compose(V(p.x, .43 * p.s - .02 * p.age, p.z + .05 * p.age), q, s); personHeads.setMatrixAt(i, M);
    personHeads.setColorAt(i, new THREE.Color(C.fig)); personBodies.setColorAt(i, new THREE.Color(C.fig));
  });
}
export function lightPeople(u) {           // u 0→1: the ones in groups warm up, the ones alone fade to graphite
  const warm = new THREE.Color('#ffd9a0'), base = new THREE.Color(C.fig), dim = new THREE.Color('#5f5b53'), c = new THREE.Color();
  PEOPLE.forEach((p, i) => { c.copy(base).lerp(p.grp ? warm : dim, u); personHeads.setColorAt(i, c); personBodies.setColorAt(i, c); });
  personHeads.instanceColor.needsUpdate = personBodies.instanceColor.needsUpdate = true;
  personHeads.material.emissive = new THREE.Color('#000000');
}
export const roadGlow = new THREE.PointLight(0xffc27a, 0, 6, 2); roadW.add(roadGlow);

// the three profiles the voice names get a sign on their picture (no faces, no names): a ring light, a ball, a broken heart
export function featurePosts(PROF) {
  for (const { i, kind } of PROF) {
    const m = POSTS[i], c = m.material[4].map.image, x = c.getContext('2d');
    x.save(); x.beginPath(); x.rect(16, 92, 328, 380); x.clip();
    const gr = x.createLinearGradient(0, 92, 0, 472), col = { star: ['#ff5a7a', '#ffb347'], ball: ['#35d6ff', '#5ff2c4'], heart: ['#7b5cff', '#ff5a7a'] }[kind];
    gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); x.fillStyle = gr; x.fillRect(16, 92, 328, 380);
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.fillStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 12; x.lineCap = 'round'; x.lineJoin = 'round';
    if (kind === 'star') { x.beginPath(); x.arc(180, 270, 96, 0, 7); x.stroke(); x.beginPath(); x.arc(180, 270, 46, 0, 7); x.fill(); x.fillRect(174, 366, 12, 90); }
    if (kind === 'ball') { x.beginPath(); x.arc(180, 282, 92, 0, 7); x.stroke(); x.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; x.lineTo(180 + 34 * Math.cos(a), 282 + 34 * Math.sin(a)); } x.closePath(); x.fill();
      for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; x.beginPath(); x.moveTo(180 + 34 * Math.cos(a), 282 + 34 * Math.sin(a)); x.lineTo(180 + 92 * Math.cos(a), 282 + 92 * Math.sin(a)); x.stroke(); } }
    if (kind === 'heart') { const hp = (dx, side) => { x.beginPath(); x.moveTo(180 + dx, 360); if (side < 0) { x.bezierCurveTo(60 + dx, 290, 80 + dx, 180, 172 + dx, 220); x.lineTo(150 + dx, 262); x.lineTo(190 + dx, 300); x.lineTo(166 + dx, 340); }
        else { x.moveTo(180 + dx, 360); x.bezierCurveTo(300 + dx, 290, 280 + dx, 180, 188 + dx, 220); x.lineTo(166 + dx, 262); x.lineTo(206 + dx, 300); x.lineTo(182 + dx, 340); } x.closePath(); x.fill(); };
      hp(-10, -1); hp(10, 1); }
    x.restore(); m.material[4].map.needsUpdate = true;
  }
}
