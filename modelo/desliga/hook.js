// «Desliga» — the 3D hook: 01:47, a dark bedroom; the crash-test dummy (the one from «O tubo») lies in bed scrolling, lit only by the phone over its face.
// It must look like a random late-night 3D reel: a handheld push-in, the screen's light changing colour with every swipe, a native caption on top.
// Units: metres. The bed runs along x (head at −x); +y up; the camera is on the +z side. The dummy is posed standing (facing +x, y up) and the
// whole group is turned onto its back: standing (x, y, z) → lying (−y, x, z) + the group's position.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { clamp, seg, eio, eo, ss, lerp } from '/core/lib.js';

export const W = 1080, H = 1920;
export const HOOK = { CUT: 4.6 };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function makeHook(stage) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1.5); renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070c');
  const camera = new THREE.PerspectiveCamera(40, W / H, .05, 40);
  const post = makePost(renderer, scene, camera, W, H, { ssaa: 1.5, ao: true, aoRadius: .12, aoThickness: .3, aoScale: 1.2, aoAmt: .6 });
  post.bloom.strength = .5; post.bloom.threshold = .6;
  post.vig.uniforms.amt.value = .45; post.vig.uniforms.warm.value = 0; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.sat.value = 1.0;
  post.dof.focus = 1.6; post.dof.aper = 16; post.dof.maxCoc = 9;
  const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const add = m => { shade(m); scene.add(m); return m; };
  const std = (color, roughness = .85, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });

  // —— the room: floor, the wall behind the headboard, the back wall, a window's moonlight ——
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 12), std('#2a2522', .9))); floor.rotation.x = -Math.PI / 2;
  const wallH = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 6), std('#3b4250', .95))); wallH.position.set(-1.25, 3, 0); wallH.rotation.y = Math.PI / 2;
  const wallB = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 6), std('#343a46', .95))); wallB.position.set(0, 3, -1.1);
  const moon = new THREE.DirectionalLight(0x8ea6ff, .6); moon.position.set(1.5, 3.2, 2.4); moon.target.position.set(-.4, .6, 0);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: .5, far: 9 }); moon.shadow.radius = 6; moon.shadow.bias = -.0005;
  scene.add(moon, moon.target);
  scene.add(new THREE.HemisphereLight(0x27324d, 0x0a0908, .3));

  // —— the bed: frame, headboard, mattress, pillow ——
  add(new THREE.Mesh(new THREE.BoxGeometry(2.12, .32, 1.5), std('#3a2a20', .7))).position.set(.04, .2, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(.07, .95, 1.56), std('#3f2e23', .7))).position.set(-1.1, .62, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(2.0, .22, 1.4), std('#c9ccd3', .95))).position.set(.04, .47, 0);
  const pil = add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), std('#d8dbe2', .95))); pil.scale.set(.24, .075, .34); pil.position.set(-.78, .63, 0);

  // —— the duvet: a heightfield over the body from the chest down, hanging over the edges, soft folds ——
  const DG = new THREE.PlaneGeometry(1.7, 1.64, 130, 110); DG.rotateX(-Math.PI / 2);
  const pos = DG.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + .37, z = pos.getZ(i), az = Math.abs(z), along = clamp((x + .4) / 1.4);    // covers x from −.33 (chest) to 1.22
    const bw = lerp(.24, .14, along), body = .34 * Math.exp(-(z * z) / (2 * bw * bw)) * (1 - .6 * along) * ss(seg(x, -.62, -.18));
    const feet = .06 * Math.exp(-Math.pow((x - .98) / .08, 2)) * (Math.exp(-Math.pow((z - .1) / .06, 2)) + Math.exp(-Math.pow((z + .1) / .06, 2)));
    const folds = .008 * Math.sin(z * 23 + x * 7) * Math.sin(x * 11) + .006 * Math.sin(z * 9 - x * 17);
    let y = .6 + body + feet + folds;
    if (az > .68) y -= Math.pow((az - .68) / .12, 2) * .3;
    pos.setXYZ(i, x, y, z);
  }
  DG.computeVertexNormals();
  add(new THREE.Mesh(DG, std('#4d6290', .92)));

  // —— the crash-test dummy (as in «O tubo») ——
  const yel = std('#e7b41f', .42), blk = std('#26272a', .5);
  const dummy = new THREE.Group(); scene.add(dummy);
  dummy.rotation.z = Math.PI / 2; dummy.position.set(.95, .755, 0);
  const ball = (r, mat, sx = 1, sy = 1, sz = 1) => { const m = shade(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), mat)); m.scale.set(sx, sy, sz); dummy.add(m); return m; };
  const limb = (r0, r1, mat = yel) => { const m = shade(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 28, 1, true), mat)); dummy.add(m); return m; };
  const setLimb = (m, a, b) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(1, L, 1); };
  const P = {
    torso: shade(new THREE.Mesh(new THREE.CapsuleGeometry(.135, .26, 10, 28), yel)), neck: limb(.045, .04, blk), head: ball(.112, yel, .92, 1.13, .96),
    sR: ball(.068, blk), sL: ball(.068, blk), eR: ball(.052, blk), eL: ball(.052, blk), hR: ball(.046, yel, 1.15, .9, .8), hL: ball(.046, yel, 1.15, .9, .8),
    upR: limb(.052, .045), upL: limb(.052, .045), loR: limb(.045, .037), loL: limb(.045, .037),
  };
  P.torso.scale.set(1.25, 1, .82); dummy.add(P.torso);
  const markTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#e7b41f'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.fillStyle = '#16171a';
    for (const a of [0, Math.PI]) { x.beginPath(); x.moveTo(128, 128); x.arc(128, 128, 124, a, a + Math.PI / 2); x.fill(); }
    x.lineWidth = 8; x.strokeStyle = '#16171a'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const markM = new THREE.MeshStandardMaterial({ map: markTex, roughness: .45, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 });
  const markHead = new THREE.Mesh(new THREE.CircleGeometry(.055 / .96, 40), markM); P.head.add(markHead); markHead.position.set(0, .008 / 1.13, .1135);

  // —— the phone, held in front of the face (standing frame): screen toward the face (−x), the feed on a canvas ——
  const phone = new THREE.Group(); dummy.add(phone);
  shade(phone.add(new THREE.Mesh(new THREE.BoxGeometry(.009, .152, .074), std('#121318', .35, { metalness: .5 }))).children[0]);
  const fc = document.createElement('canvas'); fc.width = 256; fc.height = 512; const fx = fc.getContext('2d');
  const feedTex = new THREE.CanvasTexture(fc); feedTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.068, .146), new THREE.MeshBasicMaterial({ map: feedTex, toneMapped: false }));
  screen.rotation.y = -Math.PI / 2; screen.position.x = -.0047; phone.add(screen);
  const spot = new THREE.SpotLight(0xbcd4ff, .2, 1.6, .9, 1, 2); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0006; spot.shadow.radius = 5;
  scene.add(spot, spot.target);
  const spill = new THREE.PointLight(0xbcd4ff, .04, 1.4, 2); scene.add(spill);
  const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(.34); scene.add(halo);
  const VIDS = ['#4f86ff', '#ff6a8a', '#ffb347', '#38d6c0', '#b07cff', '#ff8a3d', '#5fa8ff', '#ff5d6c'];
  const swipeT = k => .35 + k * .62;                                       // a swipe every 0.62 s
  function feed(t) {
    let k = 0; while (swipeT(k + 1) <= t) k++;
    const u = t < swipeT(0) ? 1 : eo(seg(t, swipeT(k), swipeT(k) + .16)), off = (1 - u) * 512;
    for (const [j, dy] of [[k, -off], [k - 1, -off + 512]]) {
      const c = VIDS[(j + 8) % 8]; const gr = fx.createLinearGradient(0, dy, 0, dy + 512); gr.addColorStop(0, c); gr.addColorStop(1, '#0b0d14');
      fx.fillStyle = gr; fx.fillRect(0, dy, 256, 512);
      fx.fillStyle = 'rgba(255,255,255,.85)'; fx.beginPath(); fx.arc(90, dy + 250 + 30 * Math.sin(j * 1.7), 50, 0, 7); fx.fill();
      fx.fillStyle = 'rgba(255,255,255,.55)'; fx.fillRect(28, dy + 420, 150, 12); fx.fillRect(28, dy + 442, 100, 10);
      for (let q = 0; q < 4; q++) { fx.beginPath(); fx.arc(226, dy + 300 + q * 46, 11, 0, 7); fx.fill(); }
    }
    feedTex.needsUpdate = true;
    return { col: new THREE.Color(VIDS[(k + 8) % 8]).lerp(new THREE.Color('#ffffff'), .5), flick: t < swipeT(0) ? 0 : 1 - seg(t, swipeT(k), swipeT(k) + .12) };
  }

  // —— the nightstand and the clock: 01:47, on the camera's side by the headboard ——
  add(new THREE.Mesh(new THREE.BoxGeometry(.44, .68, .44), std('#3a2a20', .7))).position.set(-.95, .34, -.98);       // behind the bed, seen over it
  const cc = document.createElement('canvas'); cc.width = 256; cc.height = 96; const cx = cc.getContext('2d');
  const clockTex = new THREE.CanvasTexture(cc); clockTex.colorSpace = THREE.SRGBColorSpace;
  const clock = add(new THREE.Mesh(new THREE.BoxGeometry(.27, .1, .08), std('#0c0c0f', .5))); clock.position.set(-.95, .73, -.95); clock.rotation.set(-.3, .32, 0, 'YXZ');
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.25, .085), new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false })); face.position.z = .0401; clock.add(face);
  const clockL = new THREE.PointLight(0xff3b2f, .02, .8, 2); clockL.position.set(-.92, .76, -.86); scene.add(clockL);
  cx.fillStyle = '#060607'; cx.fillRect(0, 0, 256, 96); cx.font = '700 78px Montserrat'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#ff3b2f'; cx.fillText('01:47', 128, 52); clockTex.needsUpdate = true;

  // —— the pose (standing frame): back on the bed, upper arms by the ribs, forearms up, the phone over the face ——
  function pose(t, flick) {
    const br = .004 * Math.sin(t * 1.9);
    return {
      chest: V(.03 + br, 1.26, 0), neck: V(.04 + br, 1.5, 0), head: V(.06 + br, 1.645, 0),
      sR: V(.03 + br, 1.43, .19), sL: V(.03 + br, 1.43, -.19), eR: V(-.02, 1.2, .25), eL: V(-.02, 1.2, -.25),
      wR: V(.3 + .004 * flick, 1.49, .065), wL: V(.3, 1.49, -.065), ph: V(.33 + .004 * flick, 1.55 + .003 * flick, 0),
    };
  }
  function placeDummy(t, flick) {
    const J = pose(t, flick);
    P.torso.position.copy(J.chest).add(V(0, -.02, 0)); P.torso.rotation.set(0, 0, -.05);
    setLimb(P.neck, J.neck.clone().add(V(0, -.04, 0)), J.head.clone().add(V(0, -.06, 0)));
    P.head.position.copy(J.head); P.head.rotation.set(0, 0, .15);
    for (const [s, e, w, h, up, lo] of [['sR', 'eR', 'wR', 'hR', 'upR', 'loR'], ['sL', 'eL', 'wL', 'hL', 'upL', 'loL']]) {
      P[s].position.copy(J[s]); P[e].position.copy(J[e]); P[h].position.copy(J[w]); setLimb(P[up], J[s], J[e]); setLimb(P[lo], J[e], J[w]);
    }
    phone.position.copy(J.ph); phone.rotation.set(0, 0, -.35 + .02 * Math.sin(t * .7));
  }

  const noAO = [screen, face, halo];
  const aoRender = post.dof.ao.render.bind(post.dof.ao);
  post.dof.ao.render = (...a) => { const v = noAO.map(o => o.visible); noAO.forEach(o => o.visible = false); aoRender(...a); noAO.forEach((o, i) => o.visible = v[i]); };
  function frame(t) {
    const { col, flick } = feed(t);
    placeDummy(t, flick); dummy.updateMatrixWorld(true);
    const sp = screen.getWorldPosition(V(0, 0, 0)), hd = P.head.getWorldPosition(V(0, 0, 0));
    spot.position.copy(sp).lerp(hd, .08); spot.target.position.copy(hd); spot.color.copy(col); spot.intensity = .22 + .06 * flick;
    spill.position.copy(sp); spill.color.copy(col);
    halo.position.copy(sp).lerp(hd, .3); halo.material.color.copy(col); halo.material.opacity = .45 + .15 * flick;
    // the camera: a phone filming from the side of the bed, handheld, pushing in
    const u = eio(seg(t, 0, HOOK.CUT)), j = .006;
    camera.position.set(lerp(.15, 0, u) + j * Math.sin(t * 1.3) + j * .5 * Math.sin(t * 3.1), lerp(2.25, 1.95, u) + j * Math.cos(t * 1.7), lerp(2.35, 1.9, u));
    const look = V(lerp(-.5, -.58, u), lerp(.9, .94, u), lerp(.1, .05, u));
    camera.lookAt(look); camera.rotation.z += .012 * Math.sin(t * .9); camera.fov = lerp(40, 35, u); camera.updateProjectionMatrix();
    post.dof.focus = camera.position.distanceTo(hd);
    post.composer.render();
  }
  return { frame, renderer, camera, scene };
}
