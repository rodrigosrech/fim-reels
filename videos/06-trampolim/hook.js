// «Trampolim» — the 3D hook: a crash-test dummy (the one from «O tubo») fires at an "indestructible" trampoline standing on its edge.
// In slow motion the bullet sinks the mat into a deep cone, the springs stretch; on "voltar" the mat snaps back and throws the bullet back,
// straight at the camera; as "você" ends it reaches the lens: the hard cut to 2D. It must look like a random "experiment" reel: bright studio,
// slow motion, a native caption on top. Nothing of the fim. look.
// Units: metres. The dummy faces +x; +z is toward the camera. The mat lies in the y–z plane; the bullet pushes it toward +x.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makePost } from '/core/three/post.js';
import { clamp, seg, eio, eo, ei, ss, lerp, hash } from '/core/lib.js';

export const W = 1080, H = 1920;
// times (s): FIRE on "atirar"; HIT the bullet meets the mat; DEEP the deepest point; LAUNCH on "voltar"; CUT as "você" ends (hooktimes.js sets them)
export const HOOK = { FIRE: .9, HIT: 1.3, DEEP: 3.0, LAUNCH: 3.6, CUT: 5.4 };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function makeHook(stage) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1.5); renderer.setSize(W, H);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const BG = new THREE.Color('#aeb2b4');
  scene.background = BG; scene.fog = new THREE.Fog(BG, 10, 22);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;
  const camera = new THREE.PerspectiveCamera(30, W / H, .02, 80);
  const post = makePost(renderer, scene, camera, W, H, { ssaa: 1.5, ao: true, aoRadius: .22, aoThickness: .4, aoScale: 1.4, aoAmt: .75 });
  post.bloom.strength = .3; post.bloom.threshold = 1.05;
  post.vig.uniforms.amt.value = .18; post.vig.uniforms.warm.value = .05; post.vig.uniforms.contrast.value = .1; post.vig.uniforms.sat.value = 1.02;
  post.dof.focus = 3.3; post.dof.aper = 26; post.dof.maxCoc = 10;
  const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const add = m => { shade(m); scene.add(m); return m; };

  // —— studio: floor, light ——
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#b3b6b7', roughness: .9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-2.2, 5.5, 4.2); key.target.position.set(0, 1, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 15 });
  key.shadow.bias = -.0004; key.shadow.normalBias = .015; key.shadow.radius = 4;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9c9c, .8));
  const rim = new THREE.DirectionalLight(0xffffff, .9); rim.position.set(2.5, 3, -4); scene.add(rim);
  const flashL = new THREE.PointLight(0xffc37a, 0, 3, 2); scene.add(flashL);

  // —— the crash-test dummy (as in «O tubo»), aiming with both hands ——
  const yel = new THREE.MeshStandardMaterial({ color: '#e7b41f', roughness: .42 });
  const blk = new THREE.MeshStandardMaterial({ color: '#26272a', roughness: .5 });
  const gunM = new THREE.MeshStandardMaterial({ color: '#1b1c1f', roughness: .32, metalness: .6 });
  const dummy = new THREE.Group(); scene.add(dummy);
  const ball = (r, mat, sx = 1, sy = 1, sz = 1) => { const m = shade(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), mat)); m.scale.set(sx, sy, sz); dummy.add(m); return m; };
  const limb = (r0, r1, mat = yel) => { const m = shade(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 28, 1, true), mat)); dummy.add(m); return m; };
  const setLimb = (m, a, b) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(1, L, 1); };
  const P = {
    torso: shade(new THREE.Mesh(new THREE.CapsuleGeometry(.135, .26, 10, 28), yel)), belly: shade(new THREE.Mesh(new THREE.CapsuleGeometry(.1, .08, 8, 24), blk)),
    pelvis: ball(.15, yel, 1, .72, 1.05), neck: limb(.045, .04, blk), head: ball(.112, yel, .92, 1.13, .96),
    sR: ball(.068, blk), sL: ball(.068, blk), eR: ball(.052, blk), eL: ball(.052, blk), hR: ball(.046, yel, 1.15, .9, .8), hL: ball(.046, yel, 1.15, .9, .8),
    upR: limb(.052, .045), upL: limb(.052, .045), loR: limb(.045, .037), loL: limb(.045, .037),
    hipR: ball(.075, blk), hipL: ball(.075, blk), kR: ball(.062, blk), kL: ball(.062, blk), aR: ball(.05, blk), aL: ball(.05, blk),
    thR: limb(.078, .062), thL: limb(.078, .062), shR: limb(.06, .047), shL: limb(.06, .047), fR: ball(.07, blk, 1.9, .62, 1), fL: ball(.07, blk, 1.9, .62, 1),
  };
  P.torso.scale.set(1.25, 1, .82); P.belly.scale.set(1.15, 1, .8); dummy.add(P.torso, P.belly);
  const markTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#e7b41f'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.fillStyle = '#16171a';
    for (const a of [0, Math.PI]) { x.beginPath(); x.moveTo(128, 128); x.arc(128, 128, 124, a, a + Math.PI / 2); x.fill(); }
    x.lineWidth = 8; x.strokeStyle = '#16171a'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const markM = new THREE.MeshStandardMaterial({ map: markTex, roughness: .45, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 });
  const markHead = new THREE.Mesh(new THREE.CircleGeometry(.055 / .96, 40), markM); P.head.add(markHead); markHead.position.set(0, .008 / 1.13, .1135);
  const gun = new THREE.Group(); dummy.add(gun);
  const box = (sx, sy, sz, x, y, z, rz = 0) => { const m = shade(new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), gunM)); m.position.set(x, y, z); m.rotation.z = rz; gun.add(m); return m; };
  box(.19, .036, .028, .095, .04, 0); box(.04, .115, .026, .012, -.025, 0, .28); box(.05, .012, .02, .055, .008, 0);
  const muzzleLocal = V(.19, .043, 0);

  const X0 = -1.05;
  function pose(t) {
    const k = t > HOOK.FIRE ? Math.exp(-(t - HOOK.FIRE) * 9) * seg(t, HOOK.FIRE, HOOK.FIRE + .03) : 0;     // the recoil: the hands kick up
    const br = .004 * Math.sin(t * 2.1);
    return {
      hip: V(X0, .95, 0), hipR: V(X0 - .05, .93, .1), hipL: V(X0 + .05, .93, -.1),
      kR: V(X0 - .06, .52, .12), kL: V(X0 + .1, .53, -.11), aR: V(X0 - .12, .09, .13), aL: V(X0 + .1, .09, -.12),
      chest: V(X0 + .03 - .02 * k, 1.26 + br, 0), sR: V(X0 + .03 - .03 * k, 1.43 + br, .19), sL: V(X0 + .03 - .03 * k, 1.43 + br, -.19),
      neck: V(X0 + .04, 1.5 + br, 0), head: V(X0 + .06 - .015 * k, 1.645 + br, 0),
      eR: V(X0 + .31 - .05 * k, 1.44 + br + .02 * k, .14), wR: V(X0 + .57 - .06 * k, 1.47 + br + .07 * k, .07),
      eL: V(X0 + .23 - .05 * k, 1.33 + br + .02 * k, -.12), wL: V(X0 + .53 - .06 * k, 1.44 + br + .07 * k, .03), k,
    };
  }
  function placeDummy(t) {
    const J = pose(t), k = J.k;
    P.pelvis.position.copy(J.hip).add(V(0, .02, 0));
    P.torso.position.copy(J.chest).add(V(0, -.02, 0)); P.torso.rotation.set(0, 0, -.05 + .04 * k);
    P.belly.position.copy(J.hip).lerp(J.chest, .45); P.belly.rotation.z = -.03;
    setLimb(P.neck, J.neck.clone().add(V(0, -.04, 0)), J.head.clone().add(V(0, -.06, 0)));
    P.head.position.copy(J.head); P.head.rotation.set(0, 0, -.12 + .06 * k);
    for (const [s, e, w, h, up, lo] of [['sR', 'eR', 'wR', 'hR', 'upR', 'loR'], ['sL', 'eL', 'wL', 'hL', 'upL', 'loL']]) {
      P[s].position.copy(J[s]); P[e].position.copy(J[e]); P[h].position.copy(J[w]).add(V(.03, 0, 0)); setLimb(P[up], J[s], J[e]); setLimb(P[lo], J[e], J[w]);
    }
    for (const [hp, kn, an, th, sh, ft] of [['hipR', 'kR', 'aR', 'thR', 'shR', 'fR'], ['hipL', 'kL', 'aL', 'thL', 'shL', 'fL']]) {
      P[hp].position.copy(J[hp]); P[kn].position.copy(J[kn]); P[an].position.copy(J[an]); setLimb(P[th], J[hp], J[kn]); setLimb(P[sh], J[kn], J[an]);
      P[ft].position.copy(J[an]).add(V(.06, -.045, 0));
    }
    gun.position.copy(J.wR).add(V(.02, .02, 0)); gun.rotation.set(0, 0, .02 + .35 * k);
    return gun.localToWorld(muzzleLocal.clone());
  }

  // —— the trampoline, standing on its edge: a steel ring, 48 springs, a dark woven mat, an A-frame stand ——
  const muzzle0 = placeDummy(0);
  const TX = .95, TY = muzzle0.y, TZ = muzzle0.z;          // the mat's centre: on the line of fire
  const RF = .6, RM0 = .47, DMAX = .5;                     // ring radius, mat radius at rest, deepest cone
  const steel = new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: .3, metalness: .85 });
  const ring = add(new THREE.Mesh(new THREE.TorusGeometry(RF, .028, 16, 120), steel)); ring.position.set(TX, TY, TZ); ring.rotation.y = Math.PI / 2;
  const pad = add(new THREE.Mesh(new THREE.TorusGeometry(RF + .045, .022, 12, 120), new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: .6 }))); pad.position.copy(ring.position); pad.rotation.y = Math.PI / 2;
  for (const sz of [-1, 1]) {                               // the stand: two legs from the bottom of the ring to the floor, splayed toward ±z, and feet
    const a = V(TX, TY - RF * .96, TZ + sz * .16), b = V(TX, 0, TZ + sz * .62);
    const leg = add(new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1, 16), steel)); setLimb(leg, a, b);
    add(new THREE.Mesh(new THREE.BoxGeometry(.5, .03, .09), new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: .6 }))).position.set(TX, .015, TZ + sz * .62);
  }
  // the mat: a woven texture (tight dark weave, a faint sheen), a ring geometry so it can be pushed into a cone
  const weave = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#1d1f22'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { const o = (i + j) % 2; x.fillStyle = o ? '#2b2e33' : '#232529'; x.fillRect(i * 8 + (o ? 0 : 1), j * 8 + (o ? 1 : 0), o ? 8 : 6, o ? 6 : 8); }
    x.strokeStyle = '#e7b41f'; x.lineWidth = 10; x.beginPath(); x.arc(256, 256, 120, 0, 7); x.stroke();          // a yellow target ring on the mat
    x.fillStyle = '#e7b41f'; x.beginPath(); x.arc(256, 256, 18, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const MG = new THREE.RingGeometry(.0005, RM0, 120, 56); MG.rotateY(Math.PI / 2);         // in the y–z plane; +x is away from the dummy
  const base = MG.attributes.position.array.slice();
  const uv = MG.attributes.uv; for (let i = 0; i < uv.count; i++) { const y = base[i * 3 + 1], z = base[i * 3 + 2]; uv.setXY(i, .5 - z / (2 * RM0), .5 + y / (2 * RM0)); }
  const matM = new THREE.MeshStandardMaterial({ map: weave, roughness: .38, metalness: .55, side: THREE.DoubleSide });
  const mat = add(new THREE.Mesh(MG, matM)); mat.position.set(TX, TY, TZ);
  const NS = 48, springs = [];
  const springM = new THREE.MeshStandardMaterial({ color: '#c3c7cc', roughness: .25, metalness: .9 });
  const coilTex = (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 128; const x = c.getContext('2d');
    for (let j = 0; j < 128; j += 8) { x.fillStyle = '#ffffff'; x.fillRect(0, j, 16, 5); x.fillStyle = '#5c6066'; x.fillRect(0, j + 5, 16, 3); }
    const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t; })();
  springM.map = coilTex;
  for (let i = 0; i < NS; i++) { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, 1, 10, 1, true), springM)); springs.push({ m, a: i / NS * Math.PI * 2 }); }
  // the mat's shape: depth D along +x (a cone with a rounded tip when pushed; a shallow dome when it overshoots back toward −x); its edge pulls in as it stretches
  const A_ = .05;
  function shapeMat(D) {
    const re = RM0 - .07 * clamp(D / DMAX), k = re / RM0, top = Math.sqrt(re * re + A_ * A_) - A_;
    const p = MG.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const y = base[i + 1] * k, z = base[i + 2] * k, r = Math.hypot(y, z);
      const f = D >= 0 ? (Math.sqrt(re * re + A_ * A_) - Math.sqrt(r * r + A_ * A_)) / top : 1 - (r / re) * (r / re);
      p[i] = D * clamp(f); p[i + 1] = y; p[i + 2] = z;
    }
    MG.attributes.position.needsUpdate = true; MG.computeVertexNormals();
    springs.forEach(({ m, a }) => setLimb(m, V(TX, TY + Math.sin(a) * (RF - .02), TZ + Math.cos(a) * (RF - .02)), V(TX, TY + Math.sin(a) * re, TZ + Math.cos(a) * re)));
  }
  // the mat's depth over time: still → the bullet sinks it slowly (slow motion) → the deepest point, quivering → the snap back on "voltar",
  // an overshoot toward the shooter, then it rings down
  function depth(t) {
    if (t < HOOK.HIT) return 0;
    if (t < HOOK.DEEP) return DMAX * (1 - Math.pow(1 - seg(t, HOOK.HIT, HOOK.DEEP), 2.2));
    if (t < HOOK.LAUNCH) return DMAX * (1 + .012 * Math.sin((t - HOOK.DEEP) * 40));
    const u = t - HOOK.LAUNCH, snap = .12;
    if (u < snap) return DMAX * (1 - ei(u / snap));
    const v = u - snap; return -.13 * Math.exp(-v * 3.2) * Math.sin(v * 13);
  }

  // —— the bullet, its tracer, the muzzle flash, the sparks on the mat ——
  const brass = new THREE.MeshStandardMaterial({ color: '#c8964a', roughness: .25, metalness: .9 });
  const bullet = new THREE.Group(); scene.add(bullet);
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(.0085, .0085, .02, 24), brass); bb.rotation.z = Math.PI / 2; bullet.add(bb);
  const bt = new THREE.Mesh(new THREE.SphereGeometry(.0085, 24, 14), brass); bt.scale.set(1.6, 1, 1); bt.position.x = .01; bullet.add(bt);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,220,160,.8)'); g.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const spr = (op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff0dc, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); s.renderOrder = 3; scene.add(s); return s; };
  const TR = [...Array(30)].map(() => spr());
  const flash = spr(); flash.material.color.set(0xffd49a);
  const sparks = [...Array(22)].map((_, i) => ({ s: spr(), d: V(-.3 - hash(i) * .7, hash(i + 9) * 2 - 1, hash(i + 21) * 2 - 1).normalize(), v: .5 + hash(i + 40) * 1.1 }));
  const hit = spr(); hit.material.color.set(0xffe2b0);

  // the camera's last place: in front of the mat, a little off the line of fire; the bullet is thrown back at it
  const CAMF = V(TX - 2.5, TY + .1, TZ + .75), LOOKF = V(TX, TY - .02, TZ - .05);
  const P_HIT = V(TX, TY, TZ);
  const AIMF = CAMF.clone().add(V(.004, -.007, -.012));          // just beside the lens: on the way in the bullet is seen a little from the side
  // the bullet's place over time
  function bulletAt(t) {
    if (t < HOOK.FIRE) return null;
    if (t < HOOK.HIT) { const u = seg(t, HOOK.FIRE, HOOK.HIT); return { p: muzzle0.clone().lerp(P_HIT, u), d: V(1, 0, 0), s: 1 }; }
    if (t < HOOK.LAUNCH + .12) return { p: V(TX + Math.max(0, depth(t)) - .012, TY, TZ), d: V(1, 0, 0), s: 0 };
    // thrown back: from the mat toward the lens, slowing (slow motion) and reaching it on the cut
    const u = seg(t, HOOK.LAUNCH + .12, HOOK.CUT), q = 1 - Math.pow(1 - u, 1.15), dir = AIMF.clone().sub(P_HIT).normalize();
    const p = P_HIT.clone().lerp(AIMF, q * .975); return { p, d: dir, s: 2, dir };
  }
  const noAO = [flash, hit, ...TR, ...sparks.map(o => o.s)];
  const aoRender = post.dof.ao.render.bind(post.dof.ao);
  post.dof.ao.render = (...a) => { const v = noAO.map(o => o.visible); noAO.forEach(o => o.visible = false); aoRender(...a); noAO.forEach((o, i) => o.visible = v[i]); };

  function frame(t) {
    const muzzle = placeDummy(t);
    const D = depth(t); shapeMat(D);
    // the camera: wide on the set-up → follows the bullet in → beside the mat while it stretches (a slow orbit) → swings in front of it,
    // where the bullet comes back at the lens
    const sh = t > HOOK.HIT ? Math.exp(-(t - HOOK.HIT) * 10) : 0, sh2 = t > HOOK.LAUNCH ? Math.exp(-(t - HOOK.LAUNCH) * 12) : 0;
    const K = [[0, [-2.9, 1.85, 8.0], [-.02, 1.22, 0], 30], [HOOK.FIRE, [-2.7, 1.82, 7.6], [.05, 1.28, 0], 30], [HOOK.HIT, [-.45, 1.68, 3.3], [.75, 1.45, 0], 30],
               [HOOK.DEEP, [TX + 1.2, TY + .25, 1.75], [TX + .15, TY - .05, TZ], 32], [HOOK.LAUNCH, [TX + 1.25, TY + .22, 1.55], [TX + .1, TY - .03, TZ], 32],
               [HOOK.LAUNCH + .5, [CAMF.x - .45, CAMF.y + .04, CAMF.z + .15], [LOOKF.x, LOOKF.y, LOOKF.z], 34], [HOOK.CUT, [CAMF.x, CAMF.y, CAMF.z], [LOOKF.x, LOOKF.y, LOOKF.z], 34]];
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const [ta, pa, la, fa] = K[i], [tb, pb, lb, fb] = K[i + 1], u = eio(seg(t, ta, tb));
    const j = .004, shk = .02 * sh + .03 * sh2;
    camera.position.set(lerp(pa[0], pb[0], u) + j * Math.sin(t * 1.3) + shk * Math.sin(t * 90), lerp(pa[1], pb[1], u) + j * Math.cos(t * 1.7) + shk * Math.cos(t * 77), lerp(pa[2], pb[2], u));
    const look = V(lerp(la[0], lb[0], u), lerp(la[1], lb[1], u), lerp(la[2], lb[2], u));
    camera.lookAt(look); camera.fov = lerp(fa, fb, u); camera.updateProjectionMatrix();
    const B = bulletAt(t);
    bullet.visible = !!B && B.s !== 0;
    if (B) { bullet.position.copy(B.p); bullet.quaternion.setFromUnitVectors(V(1, 0, 0), B.d); bullet.rotateX(t * 30); }
    post.dof.focus = B && B.s === 2 ? camera.position.distanceTo(B.p) : camera.position.distanceTo(look);
    post.dof.aper = B && B.s === 2 ? lerp(26, 32, seg(t, HOOK.LAUNCH + .4, HOOK.CUT)) : 26;
    // the tracer: behind the bullet, along its path
    TR.forEach((sp, i) => {
      const ti = t - i * .006 * (B && B.s === 2 ? 2.2 : 1); const Bi = bulletAt(ti);
      sp.visible = !!B && B.s !== 0 && !!Bi && Bi.s === B.s && (B.s !== 2 || (i % 3 === 0 && Bi.p.distanceTo(camera.position) > .45)); if (!sp.visible) return;
      sp.position.copy(Bi.p); const f = 1 - i / TR.length; sp.scale.setScalar((.03 * f + .006) * (B.s === 2 ? .35 : 1)); sp.material.opacity = (B.s === 2 ? .5 : .8) * f * f;
    });
    const fl = t >= HOOK.FIRE ? Math.exp(-(t - HOOK.FIRE) * 9) * (t < HOOK.FIRE + .5 ? 1 : 0) : 0;
    flash.visible = fl > .01; flash.position.copy(muzzle).add(V(.03, 0, 0)); flash.scale.setScalar(.12 + .3 * fl); flash.material.opacity = fl;
    flashL.position.copy(muzzle); flashL.intensity = 6 * fl;
    const hitP = V(TX - .02, TY, TZ);
    sparks.forEach(({ s: sp, d, v }) => { const a = t - HOOK.HIT; sp.visible = a > 0 && a < .5; if (!sp.visible) return; sp.position.copy(hitP).addScaledVector(d, v * a * .5).add(V(0, -1.2 * a * a, 0)); sp.scale.setScalar(.035 * (1 - a / .5) + .006); sp.material.opacity = 1 - a / .5; });
    const ha = t - HOOK.HIT, hf = ha > 0 ? Math.exp(-ha * 9) : 0, la_ = t - HOOK.LAUNCH, lf = la_ > 0 ? Math.exp(-la_ * 11) : 0;
    hit.visible = hf + lf > .01; hit.position.copy(V(TX + Math.max(0, D) - .03, TY, TZ)); hit.scale.setScalar(.05 + .2 * Math.max(hf, lf)); hit.material.opacity = Math.max(hf, lf);
    post.composer.render();
  }
  return { frame, renderer, camera, scene };
}
