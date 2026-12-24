// Shared-animation crowd loader for the Greenford street. three.js r180.
//   import { loadPeople } from './people.js';
//   const crowd = await loadPeople(packed, manifest, { onMaterial: m => weather(m, 'person') });
//   const p = await crowd.spawn(3); scene.add(p.root); p.play('walk_a'); ... p.mixer.update(dt); p.root.position.x += p.walkSpeed('walk_a') * dt;
// packed(file) -> Promise<gltf>. manifest: the parsed manifest.json, or a URL (default 'manifest.json').
// People face +X at rotation.y = 0. Clip names carry no suffix here: 'walk_a' becomes walk_a_m or walk_a_f.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const PHONE = new Set(['walk_phone', 'phone_stand', 'sit_phone']);
const HAND = 'L_UpperArm L_Forearm L_Hand'.split(' ');

export async function loadPeople(packed, manifest = 'manifest.json', opts = {}) {
  if (typeof manifest === 'string') manifest = await (await fetch(manifest)).json();
  const list = manifest.people, files = new Map(), clips = new Map(), cut = new Map();
  let anims = null;
  const loadAnims = () => anims ??= packed(manifest.anims || 'anims.glb').then(g => { for (const c of g.animations) clips.set(c.name, c); }, e => { anims = null; throw e; });
  const loadFile = i => {
    if (!files.has(i)) files.set(i, packed(list[i].file).then(g => prepare(g, opts), e => { files.delete(i); throw e; }));
    return files.get(i);
  };

  // clip for one person: seated clips are fitted to a real seat height, a carrying arm swings less
  function clipFor(i, name) {
    const P = list[i], full = name + P.clipSuffix, src = clips.get(full); if (!src) return null;
    const info = manifest.clips[full] || {}, seat = info.seat != null, carry = P.carry === 'L' && !seat;
    if (!seat && !carry) return src;
    const key = i + full; if (cut.has(key)) return cut.get(key);
    const c = src.clone(); c.name = full;
    if (seat) fitSeat(c, (manifest.seatHeight / P.scale) - info.seat, manifest.thigh[P.clipSuffix]);
    if (carry) for (const n of HAND) calm(track(c, n + '.quaternion'), .75);
    cut.set(key, c); return c;
  }

  async function spawn(index) {
    const i = ((index % list.length) + list.length) % list.length, P = list[i];
    const [, src] = await Promise.all([loadAnims(), loadFile(i)]);
    const root = clone(src), near = [], far = []; let phone = null, bag = null;
    // clone() gives every mesh its own skeleton: share one, so the bones are worked out and uploaded once
    let sk = null; const get = n => root.getObjectByName(n);
    for (const [n, a] of [['lod0', near], ['lod1', far]]) get(n)?.traverse(o => { if (o.isSkinnedMesh) { a.push(o); if (!sk) sk = o.skeleton; else if (o.skeleton !== sk) { o.skeleton.dispose(); o.skeleton = sk; } } });
    phone = get('phone'); bag = get('bag');
    if (bag) hangUpright(bag, root);
    const mixer = new THREE.AnimationMixer(root), actions = new Map(); let cur = null, curName = '', level = 0, forced = null;
    const seated = () => curName.startsWith('sit');
    const show = () => {
      for (const o of near) o.visible = level === 0; for (const o of far) o.visible = level === 1;
      if (phone) phone.visible = (forced ?? PHONE.has(curName)) && level === 0;
      if (bag) bag.visible = !seated() && level < 2;
    };
    const api = {
      root, mixer, index: i, info: P,
      /** cross-fade to a clip; returns the AnimationAction (or null if there is no such clip) */
      play(name, fade = .3) {
        if (name === curName && cur?.isRunning()) return cur;
        let a = actions.get(name);
        if (!a) { const c = clipFor(i, name); if (!c) { console.warn('people: no clip', name); return null; } a = mixer.clipAction(c); actions.set(name, a); }
        const once = manifest.clips[name + P.clipSuffix]?.loop === false;
        a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.enabled = true; a.setEffectiveTimeScale(1).setEffectiveWeight(1);
        if (cur && cur !== a && fade > 0) { cur.fadeOut(fade); a.fadeIn(fade); } else if (cur && cur !== a) cur.stop();
        a.play(); cur = a; curName = name; show(); return a;
      },
      /** 0 near, 1 far (beyond about 25 m), 2 hidden */
      setLod(n) { if (n !== level) { level = n; root.visible = n < 2; show(); } },
      /** true / false forces the phone; phone(null) goes back to automatic (shown for the *_phone clips) */
      phone(b) { forced = b; show(); },
      /** metres a second at which the feet do not slide, at the root's present scale */
      walkSpeed(name = curName) { return (manifest.clips[name + P.clipSuffix]?.speed || 0) * P.scale * root.scale.x; },
      /** quarter turn on the spot, dir 1 = left, -1 = right; resolves once the root has taken over the new heading */
      turn(dir, then = 'idle_a') {
        const n = dir > 0 ? 'turn_left' : 'turn_right', q = manifest.clips[n + P.clipSuffix], a = api.play(n, .15); if (!a) return Promise.resolve();
        return new Promise(res => { const f = e => { if (e.action !== a) return; mixer.removeEventListener('finished', f);
          const [x, , z] = q.shift, k = P.scale * root.scale.x, y = root.rotation.y, c = Math.cos(y), s = Math.sin(y);
          root.position.x += (x * c + z * s) * k; root.position.z += (z * c - x * s) * k; root.rotation.y += q.yaw * Math.PI / 180; a.stop(); cur = null; api.play(then, 0); res(); }; mixer.addEventListener('finished', f); });
      },
      dispose() { mixer.stopAllAction(); mixer.uncacheRoot(root); sk?.dispose(); root.removeFromParent(); },
    };
    show(); api.play('idle_a', 0); return api;
  }
  return { spawn, count: list.length, people: list, manifest, preload: i => Promise.all([loadAnims(), loadFile(i)]), names: () => [...new Set(Object.keys(manifest.clips).map(k => k.slice(0, -2)))] };
}

function prepare(g, opts) {
  const root = g.scene.children.length === 1 ? g.scene.children[0] : g.scene; root.removeFromParent(); const seen = new Set();
  root.traverse(o => {
    if (o.name === 'phone') { o.scale.setScalar(1); o.visible = false; }
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = !o.isSkinnedMesh;
    if (/^(hair|glasses)$/.test(o.material.name)) o.castShadow = false; // the head below casts it; cards shadowing each other drew black lines
    if (o.isSkinnedMesh) { // one sphere round the whole person, so people out of view cost nothing
      o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.35); o.frustumCulled = true; o.computeBoundingSphere = () => {}; }
    for (const m of [].concat(o.material)) if (!seen.has(m)) { seen.add(m); if (m.map) m.map.anisotropy = 4; opts.onMaterial?.(m); }
  });
  return root;
}
const track = (c, n) => c.tracks.find(t => t.name === n);
const A = new THREE.Quaternion(), B = new THREE.Quaternion(), C = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
/** pull a rotation track toward its own average */
function calm(t, k) {
  if (!t) return; const v = t.values = t.values.slice(); let x = 0, y = 0, z = 0, w = 0;
  for (let i = 0; i < v.length; i += 4) { const s = v[i] * v[0] + v[i + 1] * v[1] + v[i + 2] * v[2] + v[i + 3] * v[3] < 0 ? -1 : 1; x += s * v[i]; y += s * v[i + 1]; z += s * v[i + 2]; w += s * v[i + 3]; }
  B.set(x, y, z, w).normalize(); for (let i = 0; i < v.length; i += 4) A.fromArray(v, i).slerp(B, k).toArray(v, i);
}
/** raise (or lower) the hips by h and tip the thighs so that the feet stay on the floor */
function fitSeat(c, h, thigh) {
  const p = track(c, 'Pelvis.position'), v = p.values = p.values.slice(); for (let i = 1; i < v.length; i += 3) v[i] += h;
  const hip = track(c, 'Pelvis.quaternion'), at = hip.createInterpolant(new Float32Array(4)), turn = A.clone(), un = A.clone(), pq = A.clone(), th = A.clone(), t0 = A.clone();
  const a = -Math.asin(Math.max(-.4, Math.min(.4, h / thigh))); turn.setFromAxisAngle(Z, a); un.copy(turn).invert();
  for (const s of 'LR') {
    const T = track(c, s + '_Thigh.quaternion'), K = track(c, s + '_Calf.quaternion'), old = T.values, tv = T.values = T.values.slice(), ti = T.createInterpolant(new Float32Array(4)), kv = K.values = K.values.slice(); ti.sampleValues = old;
    for (let i = 0; i < T.times.length; i++) { pq.fromArray(at.evaluate(T.times[i])); C.copy(pq).invert().multiply(turn).multiply(pq); th.fromArray(old, i * 4).premultiply(C).toArray(tv, i * 4); }
    for (let i = 0; i < K.times.length; i++) { pq.fromArray(at.evaluate(K.times[i])); t0.fromArray(ti.evaluate(K.times[i])); const g = pq.clone().multiply(t0); C.copy(g).invert().multiply(un).multiply(g); B.fromArray(kv, i * 4).premultiply(C).toArray(kv, i * 4); }
  }
}
/** a carried bag hangs straight down from the hand, with a little swing */
function hangUpright(bag, root) {
  const m = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), rq = new THREE.Quaternion(), rs = new THREE.Vector3(), last = new THREE.Vector3(); const tilt = new THREE.Quaternion(); let sw = 0, was = 0, first = true;
  bag.updateMatrixWorld = function () {
    this.updateMatrix(); m.multiplyMatrices(this.parent.matrixWorld, this.matrix).decompose(pos, q, s); root.matrixWorld.decompose(last, rq, rs);
    const fwd = pos.clone().sub(last).applyQuaternion(rq.clone().invert()).x; if (first) { was = fwd; first = false; } sw += ((fwd - was) * 6 - sw) * .12; was += (fwd - was) * .1;
    tilt.setFromAxisAngle(Z, Math.max(-.25, Math.min(.25, sw))); q.copy(rq).multiply(tilt); this.matrixWorld.compose(pos, q, s); this.matrixWorldNeedsUpdate = false; for (const c of this.children) c.updateMatrixWorld(true);
  };
}
export default loadPeople;
