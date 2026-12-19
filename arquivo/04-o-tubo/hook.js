// «O tubo» — the 3D hook: a crash-test dummy fires into a clear acrylic coil; the bullet goes round 1.5 turns, comes back and grazes his shoulder.
// It must look like a random "experiment" reel: bright studio, slow motion, a native caption on top. Nothing of the fim. look.
// Units: metres. The dummy faces +x; +z is his right side (toward the camera).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makePost } from '/core/three/post.js';
import { clamp, seg, eio, eo, ei, ss, lerp, hash } from '/core/lib.js';

export const W = 1080, H = 1920;
export const HOOK = { FIRE: .8, ENTER: 1.0, EXIT: 3.35, GRAZE: 4.35, CUT: 4.62 };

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
  const camera = new THREE.PerspectiveCamera(30, W / H, .05, 80);
  const post = makePost(renderer, scene, camera, W, H, { ssaa: 1.5, ao: true, aoRadius: .22, aoThickness: .4, aoScale: 1.4, aoAmt: .75 });
  post.bloom.strength = .3; post.bloom.threshold = 1.05;
  post.vig.uniforms.amt.value = .18; post.vig.uniforms.warm.value = .05; post.vig.uniforms.contrast.value = .1; post.vig.uniforms.sat.value = 1.02;
  post.dof.focus = 3.3; post.dof.aper = 26; post.dof.maxCoc = 10;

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

  // —— the crash-test dummy ——
  const yel = new THREE.MeshStandardMaterial({ color: '#e7b41f', roughness: .42 });
  const blk = new THREE.MeshStandardMaterial({ color: '#26272a', roughness: .5 });
  const gunM = new THREE.MeshStandardMaterial({ color: '#1b1c1f', roughness: .32, metalness: .6 });
  const dummy = new THREE.Group(); scene.add(dummy);
  const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const ball = (r, mat, sx = 1, sy = 1, sz = 1) => { const m = shade(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), mat)); m.scale.set(sx, sy, sz); dummy.add(m); return m; };
  const limbs = [];
  const limb = (r0, r1, mat = yel) => { const m = shade(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 28, 1, true), mat)); dummy.add(m); limbs.push(m); return m; };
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
  // the crash-test marker (a circle in black and yellow quarters) on the right side of the head and on the chest
  const markTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#e7b41f'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.fillStyle = '#16171a';
    for (const a of [0, Math.PI]) { x.beginPath(); x.moveTo(128, 128); x.arc(128, 128, 124, a, a + Math.PI / 2); x.fill(); }
    x.lineWidth = 8; x.strokeStyle = '#16171a'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const markM = new THREE.MeshStandardMaterial({ map: markTex, roughness: .45, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 });
  const markHead = new THREE.Mesh(new THREE.CircleGeometry(.055 / .96, 40), markM); P.head.add(markHead); markHead.position.set(0, .008 / 1.13, .1135);
  // the gun: slide, barrel, grip
  const gun = new THREE.Group(); dummy.add(gun);
  const box = (sx, sy, sz, x, y, z, rz = 0) => { const m = shade(new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), gunM)); m.position.set(x, y, z); m.rotation.z = rz; gun.add(m); return m; };
  box(.19, .036, .028, .095, .04, 0); box(.04, .115, .026, .012, -.025, 0, .28); box(.05, .012, .02, .055, .008, 0);
  const muzzleLocal = V(.19, .043, 0);
  // a scratch that appears on the shoulder after the graze
  const scratch = new THREE.Mesh(new THREE.PlaneGeometry(.09, .014), new THREE.MeshBasicMaterial({ color: '#3a2a18', transparent: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: -6 })); dummy.add(scratch);

  const X0 = -.95;
  function pose(t) {
    // the flinch after the graze: the right shoulder is pushed back, the body twists away, the head turns
    const k = eo(seg(t, HOOK.GRAZE, HOOK.GRAZE + .25)) * (1 - .35 * ss(seg(t, HOOK.GRAZE + .25, HOOK.GRAZE + .6)));
    const br = .004 * Math.sin(t * 2.1);   // breathing
    const J = {
      hip: V(X0, .95, 0), hipR: V(X0 - .05, .93, .1), hipL: V(X0 + .05, .93, -.1),
      kR: V(X0 - .06, .52, .12), kL: V(X0 + .1, .53, -.11), aR: V(X0 - .12, .09, .13), aL: V(X0 + .1, .09, -.12),
      chest: V(X0 + .03, 1.26 + br, 0), sR: V(X0 + .03 - .06 * k, 1.43 + br - .02 * k, .19), sL: V(X0 + .03 + .02 * k, 1.43 + br, -.19),
      neck: V(X0 + .04, 1.5 + br, 0), head: V(X0 + .06 - .02 * k, 1.645 + br, -.02 * k),
      eR: V(X0 + .31 - .05 * k, 1.44 + br - .03 * k, .14), wR: V(X0 + .57 - .04 * k, 1.47 + br - .03 * k, .07),
      eL: V(X0 + .23, 1.33 + br, -.12), wL: V(X0 + .53 - .04 * k, 1.44 + br - .03 * k, .03),
    };
    return { J, k };
  }
  function placeDummy(t) {
    const { J, k } = pose(t);
    P.pelvis.position.copy(J.hip).add(V(0, .02, 0));
    P.torso.position.copy(J.chest).add(V(0, -.02, 0)); P.torso.rotation.set(-.1 * k, 0, -.05 - .08 * k);
    P.belly.position.copy(J.hip).lerp(J.chest, .45); P.belly.rotation.z = -.03;
    setLimb(P.neck, J.neck.clone().add(V(0, -.04, 0)), J.head.clone().add(V(0, -.06, 0)));
    P.head.position.copy(J.head); P.head.rotation.set(0, -.5 * k, -.12 - .1 * k);
    for (const [s, e, w, h, up, lo] of [['sR', 'eR', 'wR', 'hR', 'upR', 'loR'], ['sL', 'eL', 'wL', 'hL', 'upL', 'loL']]) {
      P[s].position.copy(J[s]); P[e].position.copy(J[e]); P[h].position.copy(J[w]).add(V(.03, 0, 0)); setLimb(P[up], J[s], J[e]); setLimb(P[lo], J[e], J[w]);
    }
    for (const [hp, kn, an, th, sh, ft] of [['hipR', 'kR', 'aR', 'thR', 'shR', 'fR'], ['hipL', 'kL', 'aL', 'thL', 'shL', 'fL']]) {
      P[hp].position.copy(J[hp]); P[kn].position.copy(J[kn]); P[an].position.copy(J[an]); setLimb(P[th], J[hp], J[kn]); setLimb(P[sh], J[kn], J[an]);
      P[ft].position.copy(J[an]).add(V(.06, -.045, 0));
    }
    gun.position.copy(J.wR).add(V(.02, .02, 0)); gun.rotation.set(0, 0, .02 - .25 * k);
    scratch.position.copy(J.sR).add(V(-.01, .066, .02)); scratch.rotation.set(-Math.PI / 2, 0, .2);
    scratch.material.opacity = seg(t, HOOK.GRAZE, HOOK.GRAZE + .05) * .85;
    return gun.localToWorld(muzzleLocal.clone());
  }

  // —— the coil: clear acrylic, 1.5 turns, in on the bottom, out on the top pointing back at him ——
  const GY = 1.53, GZ = .07, R = .3, CX = .58, PITCH = .11;
  const TARGET = V(X0 + .02, 1.52, .262);           // just over the top of his right shoulder
  const pts = [V(.16, GY, GZ), V(.36, GY, GZ)];
  for (let i = 0; i <= 72; i++) { const th = i / 72 * 3 * Math.PI; pts.push(V(CX + R * Math.sin(th), GY + R - R * Math.cos(th), GZ + PITCH * th / (2 * Math.PI))); }
  const exitP = pts[pts.length - 1].clone();
  const A = V(.33, exitP.y - .06, exitP.z + .01), dirOut = TARGET.clone().sub(A).normalize();
  pts.push(V(.46, exitP.y - .012, exitP.z + .004), A, A.clone().addScaledVector(dirOut, .1));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const tubeR = .034;
  const acrylic = new THREE.MeshPhysicalMaterial({ color: '#d4ecf6', transparent: true, opacity: .34, roughness: .05, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 600, tubeR, 32, false), acrylic); tube.renderOrder = 2; scene.add(tube);
  const edgeM = new THREE.MeshStandardMaterial({ color: '#f4fbff', roughness: .2, transparent: true, opacity: .8 });
  for (const u of [0, 1]) { const p = curve.getPointAt(u), tg = curve.getTangentAt(u); const ring = new THREE.Mesh(new THREE.TorusGeometry(tubeR, .004, 10, 40), edgeM);
    ring.position.copy(p); ring.quaternion.setFromUnitVectors(V(0, 0, 1), tg); scene.add(ring); }
  // lab stand: base plate, rod behind the coil, an arm under the lower turns, two clamps
  const steel = new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: .3, metalness: .85 });
  const add = m => { shade(m); scene.add(m); return m; };
  add(new THREE.Mesh(new THREE.BoxGeometry(.42, .025, .3), new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: .6 }))).position.set(CX, .0125, -.1);
  const rodH = GY - tubeR - .02; const rod = add(new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, rodH, 20), steel)); rod.position.set(CX, rodH / 2, -.14);
  const arm = add(new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .42, 16), steel)); arm.rotation.x = Math.PI / 2; arm.position.set(CX, rodH, .05);
  for (const z of [GZ, GZ + PITCH]) { const c = add(new THREE.Mesh(new THREE.TorusGeometry(tubeR + .006, .007, 10, 30), steel)); c.position.set(CX, GY, z); c.rotation.y = Math.PI / 2; }
  // —— bullet, tracer, flash, sparks ——
  const brass = new THREE.MeshStandardMaterial({ color: '#c8964a', roughness: .25, metalness: .9 });
  const bullet = new THREE.Group(); scene.add(bullet);
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(.0085, .0085, .02, 20), brass); bb.rotation.z = Math.PI / 2; bullet.add(bb);
  const bt = new THREE.Mesh(new THREE.SphereGeometry(.0085, 20, 12), brass); bt.scale.set(1.6, 1, 1); bt.position.x = .01; bullet.add(bt);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,220,160,.8)'); g.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const spr = (op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff0dc, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); s.renderOrder = 3; scene.add(s); return s; };
  const TR = [...Array(34)].map(() => spr());
  const flash = spr(); flash.material.color.set(0xffd49a);
  const sparks = [...Array(24)].map((_, i) => ({ s: spr(), d: V(hash(i) - .7, hash(i + 9) * 1.2 - .2, hash(i + 21) - .4).normalize(), v: .6 + hash(i + 40) * 1.3 }));
  const hit = spr(); hit.material.color.set(0xffe2b0);

  // the bullet's distance along its path: air from the muzzle to the coil, the coil, the air back to the shoulder and past it
  const muzzle0 = placeDummy(0);
  const LA = muzzle0.distanceTo(curve.getPointAt(0)), LT = curve.getLength(), endP = curve.getPointAt(1), LB = endP.distanceTo(TARGET);
  function along(s) {
    if (s <= LA) { const u = s / LA; return { p: muzzle0.clone().lerp(curve.getPointAt(0), u), d: curve.getPointAt(0).sub(muzzle0).normalize() }; }
    if (s <= LA + LT) { const u = (s - LA) / LT; return { p: curve.getPointAt(u), d: curve.getTangentAt(u) }; }
    const d = TARGET.clone().sub(endP).normalize(); return { p: endP.clone().addScaledVector(d, s - LA - LT), d };
  }
  function dist(t) {
    if (t < HOOK.FIRE) return -1;
    if (t < HOOK.ENTER) return LA * seg(t, HOOK.FIRE, HOOK.ENTER);
    if (t < HOOK.EXIT) return LA + LT * seg(t, HOOK.ENTER, HOOK.EXIT);
    // out of the coil: it slows down (slow motion) as it reaches him, then keeps going behind him
    const u = seg(t, HOOK.EXIT, HOOK.GRAZE); return LA + LT + LB * (u * .55 + .45 * (1 - (1 - u) * (1 - u))) + Math.max(0, t - HOOK.GRAZE) * .9;
  }
  const grazeP = TARGET.clone();
  const noAO = [tube, flash, hit, ...TR, ...sparks.map(o => o.s)];
  const aoRender = post.dof.ao.render.bind(post.dof.ao);
  post.dof.ao.render = (...a) => { const v = noAO.map(o => o.visible); noAO.forEach(o => o.visible = false); aoRender(...a); noAO.forEach((o, i) => o.visible = v[i]); };

  function frame(t) {
    const muzzle = placeDummy(t);
    // camera (side view): wide on the whole set-up → push into the coil while the bullet goes round → follow it back to his shoulder → shake
    const sh = t > HOOK.GRAZE ? Math.exp(-(t - HOOK.GRAZE) * 12) : 0;
    const K = [[0, [-.12, 1.62, 7.4], [-.12, 1.52, 0], 30], [HOOK.FIRE, [-.1, 1.62, 7.2], [-.1, 1.52, 0], 30], [HOOK.EXIT - .3, [.5, 1.78, 4.4], [.5, 1.78, .1], 30],
               [HOOK.GRAZE - .05, [-.62, 1.6, 2.6], [-.78, 1.56, .12], 30], [HOOK.CUT, [-.7, 1.58, 2.35], [-.82, 1.55, .12], 28]];
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const [ta, pa, la, fa] = K[i], [tb, pb, lb, fb] = K[i + 1], u = eio(seg(t, ta, tb));
    camera.position.set(lerp(pa[0], pb[0], u) + .015 * sh * Math.sin(t * 90), lerp(pa[1], pb[1], u) + .012 * sh * Math.cos(t * 77), lerp(pa[2], pb[2], u));
    camera.lookAt(lerp(la[0], lb[0], u), lerp(la[1], lb[1], u), lerp(la[2], lb[2], u)); camera.fov = lerp(fa, fb, u); camera.updateProjectionMatrix();
    const look = V(lerp(la[0], lb[0], u), lerp(la[1], lb[1], u), lerp(la[2], lb[2], u));
    post.dof.focus = camera.position.distanceTo(look);
    const s = dist(t), vis = s >= 0;
    bullet.visible = vis;
    if (vis) { const { p, d } = along(s); bullet.position.copy(p); bullet.quaternion.setFromUnitVectors(V(1, 0, 0), d); }
    TR.forEach((sp, i) => { const si = s - i * .012; sp.visible = vis && si > 0; if (!sp.visible) return; const { p } = along(si); sp.position.copy(p); const f = 1 - i / TR.length; sp.scale.setScalar(.034 * f + .008); sp.material.opacity = .85 * f * f; });
    const fl = t >= HOOK.FIRE ? Math.exp(-(t - HOOK.FIRE) * 9) * (t < HOOK.FIRE + .5 ? 1 : 0) : 0;
    flash.visible = fl > .01; flash.position.copy(muzzle).add(V(.03, 0, 0)); flash.scale.setScalar(.12 + .3 * fl); flash.material.opacity = fl;
    flashL.position.copy(muzzle); flashL.intensity = 6 * fl;
    sparks.forEach(({ s: sp, d, v }) => { const a = t - HOOK.GRAZE; sp.visible = a > 0 && a < .45; if (!sp.visible) return; sp.position.copy(grazeP).addScaledVector(d, v * a * .55).add(V(0, -1.2 * a * a, 0)); sp.scale.setScalar(.04 * (1 - a / .45) + .008); sp.material.opacity = 1 - a / .45; });
    const ha = t - HOOK.GRAZE, hf = ha > 0 ? Math.exp(-ha * 10) : 0;
    hit.visible = hf > .01; hit.position.copy(grazeP); hit.scale.setScalar(.06 + .22 * hf); hit.material.opacity = hf;
    post.composer.render();
  }
  return { frame, renderer, camera, scene, curve };
}

// —— the native caption (looks like a random reel, not like fim.) ——
export function caption(ctx, t, lines, y0 = 300) {
  ctx.save(); ctx.scale(2, 2);
  ctx.font = '700 54px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lh = 74; lines.forEach((ln, i) => {
    const w = ctx.measureText(ln).width + 36, y = y0 + i * lh;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(540 - w / 2, y - 34, w, 68, 12); ctx.fill();
    ctx.fillStyle = '#111111'; ctx.fillText(ln, 540, y + 2);
  });
  ctx.restore();
}
