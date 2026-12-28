import * as THREE from 'three';
// Drivable and background vehicles. Fronts face -X, y up, origin on the ground.
//   const V = await loadVehicles(packed, { base: 'vehicles/', onMaterial: m => weather(m, 'plain'), env });
//   const car = await V.spawn('car_hatch', 'carblue'); scene.add(car.root); car.steer(.3); car.door(1)
//   const fleet = new Fleet(V, { scene }); const h = await fleet.add('car_suv', 'cargrey'); fleet.move(h, x, y, z, heading, { spin, steer, brake }); fleet.update(camera)
export const COLOURS = { carblue: [.02, .07, .26], carsilver: [.42, .43, .44], cargrey: [.09, .10, .115], carred: [.30, .015, .02], carwhite: [.72, .72, .70], carblack: [.012, .013, .016], green: [.03, .10, .07], navy: [.02, .035, .10], busred: [.42, .012, .012], cream: [.62, .56, .42], orange: [.62, .17, .02], teal: [.02, .16, .17], lime: [.22, .46, .02], yellow: [.68, .44, .01], purple: [.10, .015, .22], electric: [.01, .10, .55], gunmetal: [.045, .05, .055], champagne: [.40, .33, .22] };
const RATIO = 13; // steering wheel turns per road-wheel turn
const rgb = c => Array.isArray(c) ? c : COLOURS[c] || new THREE.Color(c ?? 0x555a60).toArray();
const flat = g => { // plain (not interleaved) copies, so geometries can share one batch
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], n = a.count, s = a.itemSize, A = new a.array.constructor(n * s); const src = a.isInterleavedBufferAttribute ? a.data.array : a.array, st = a.isInterleavedBufferAttribute ? a.data.stride : s, of = a.isInterleavedBufferAttribute ? a.offset : 0; for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) A[i * s + j] = src[i * st + of + j]; o.setAttribute(k, new THREE.BufferAttribute(A, s, a.normalized)); }
  o.setIndex(g.index.clone()); o.computeBoundingSphere(); o.computeBoundingBox(); return o; };
export async function loadVehicles(packed, opts = {}) { const V = new Vehicles(packed, opts); await V.init(); return V; }
export class Vehicles {
  constructor(packed, { base = '', manifest = null, onMaterial = null, env = null, textures = null, anisotropy = 4 } = {}) { Object.assign(this, { packed, base, manifest, onMaterial, env, textures, anisotropy }); this.kits = {}; this.mats = {}; this.count = 0; }
  async init() {
    if (!this.manifest) this.manifest = await (await fetch(this.base + 'manifest.json')).json();
    if (!this.textures) { const L = new THREE.TextureLoader(); const get = async (f, n = 0) => { try { return await L.loadAsync(this.base + f); } catch (e) { if (n > 3) throw e; await new Promise(r => setTimeout(r, 800 * (n + 1))); return get(f, n + 1); } }; this.textures = await Promise.all(['atlas_c.jpg', 'atlas_m.jpg'].map(f => get(f))); }
    const [c, m] = this.textures; c.colorSpace = THREE.SRGBColorSpace; for (const t of [c, m]) { t.flipY = false; t.anisotropy = this.anisotropy; t.needsUpdate = true; }
  }
  // one shared set of materials for every vehicle
  mat(key, make) { if (this.mats[key]) return this.mats[key]; const m = make(); m.name = key.split(':')[0]; if (this.env && !m.isMeshBasicMaterial) m.envMap = this.env; if (!m.transparent && !m.isMeshBasicMaterial) { this.onMaterial?.(m); worldFix(m); } return this.mats[key] = m; }
  setEnv(t) { this.env = t; for (const k in this.mats) if (this.mats[k].isMeshStandardMaterial) { this.mats[k].envMap = t; this.mats[k].needsUpdate = true; } }
  trim() { const [c, m] = this.textures; return this.mat('TRIM', () => new THREE.MeshStandardMaterial({ map: c, roughnessMap: m, metalnessMap: m, roughness: 1, metalness: 1, vertexColors: true })); }
  cabin() { const [c, m] = this.textures; return this.mat('CABIN', () => new THREE.MeshStandardMaterial({ map: c, roughnessMap: m, metalnessMap: m, roughness: 1, metalness: 1, vertexColors: true, envMapIntensity: .8, side: THREE.DoubleSide })); }
  paint(c) { const v = rgb(c); return this.mat('PAINT:' + v.map(q => q.toFixed(3)), () => { const m = new THREE.MeshPhysicalMaterial({ roughness: .38, metalness: 0, clearcoat: 1, clearcoatRoughness: .035, vertexColors: true }); m.color.setRGB(...v); return m; }); }
  // glass: alpha is the tint only, reflections stay at full strength
  glass() { return this.mat('GLASS', () => new THREE.MeshStandardMaterial({ roughness: .03, metalness: 0, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); }
  lamp(kind, state) { // HEAD 0|1, BRAKE 0|1(tail)|2(brake), IND 0|1
    return this.mat(kind + ':' + state, () => { const C = { HEAD: [.86, .88, .90], BRAKE: [.40, .010, .012], IND: [.60, .22, .03] }[kind], E = { HEAD: [[.10, .10, .11], [5, 5, 4.7]], BRAKE: [[.03, 0, 0], [.30, .006, .006], [1.7, .012, .012]], IND: [[0, 0, 0], [2.6, .85, .02]] }[kind][state]; const m = new THREE.MeshStandardMaterial({ roughness: .12 }); m.color.setRGB(...C); m.emissive.setRGB(...E); return m; }); }
  screen() { return this.mat('SCREEN', () => new THREE.MeshStandardMaterial({ map: this.textures[0], emissiveMap: this.textures[0], emissive: 0xffffff, emissiveIntensity: .85, roughness: .18, color: 0x333333 })); }
  plate(i) { return this.mat('PLATE:' + (i & 3), () => { const t = this.textures[0].clone(); t.offset.set(0, (i & 3) * 56 / 1024); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: .3 }); }); }
  pick(n, colour, plate) { return n === 'PAINT' ? this.paint(colour) : n === 'TRIM' ? this.trim() : n === 'CABIN' ? this.cabin() : n === 'GLASS' ? this.glass() : n === 'SCREEN' ? this.screen() : n === 'PLATE' ? this.plate(plate) : this.lamp(n.startsWith('IND') ? 'IND' : n, 0); }
  async kit(kind) { this.got ||= new Set(); return this.kits[kind] ||= this.fetchKit(kind).then(k => { this.got.add(kind); return k; }, e => { delete this.kits[kind]; throw e; }); }
  async fetchKit(kind) { return (async () => {
    const info = this.manifest.vehicles[kind]; if (!info) throw Error('no vehicle ' + kind); const root = (await this.packed(this.base + info.file)).scene, get = n => root.getObjectByName(n); root.updateMatrixWorld(true);
    const prims = o => { const L = []; o?.traverse(q => { if (q.isMesh) L.push({ name: q.material.name, geometry: flat(q.geometry) }); }); return L; };
    const wheels = []; get('lod1').children.forEach(o => { if (o.name.startsWith('lod1_') && o.name !== 'lod1_body') wheels.push({ name: o.name.slice(5), p: o.position.clone(), flip: Math.abs(o.quaternion.y) > .5 }); });
    const w1 = get('lod1').children.find(o => o.name !== 'lod1_body'); return { kind, info, lod0: get('lod0'), l1: prims(get('lod1_body')), wheel: w1 ? prims(w1)[0].geometry : null, wheels, l2: prims(get('lod2')) }; })(); }
  async spawn(kind, colour, plate) { return new Vehicle(this, await this.kit(kind), colour ?? this.manifest.vehicles[kind]?.default_colour, plate ?? this.count++ & 3); }
}
// world position for shaders patched by the page (skinned, batched and instanced vertices)
function worldFix(m) { const prev = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); if (/varying vec3 vWP/.test(s.vertexShader)) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec4 vqW=vec4(transformed,1.);
  #ifdef USE_BATCHING
    vqW=batchingMatrix*vqW;
  #endif
  #ifdef USE_INSTANCING
    vqW=instanceMatrix*vqW;
  #endif
  vWP=(modelMatrix*vqW).xyz;`); }; m.customProgramCacheKey = () => (key ? key() : '') + 'veh'; }
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _c = new THREE.Color(), FLIP = new THREE.Matrix4().makeRotationY(Math.PI);
function wheelMatrix(out, w, spin, steer) { out.makeRotationY(/wheel_f/.test(w.name) ? steer : 0).multiply(_r.makeRotationZ(spin)); if (w.flip) out.multiply(FLIP); return out.setPosition(w.p); }
function bodyMatrix(out, info, pitch, roll) { const h = info.type === 'bike' ? 0 : .35; return out.makeRotationFromEuler(_e.set(roll, 0, pitch)).setPosition(_v.set(0, h, 0).applyEuler(_e).multiplyScalar(-1).add(_v2.set(0, h, 0))); } const _v2 = new THREE.Vector3();
class Vehicle {
  constructor(V, kit, colour, plate) { Object.assign(this, { V, kit, kind: kit.kind, info: kit.info, colour, plateNo: plate, root: new THREE.Group(), lod: -1, L: [], spin: 0, turn: 0, st: { brake: 0, lights: 0, ind: 0 } }); this.root.name = kit.kind; this.root.userData.vehicle = this; this.setLod(0); }
  setLod(n) { if (n === this.lod) return this; if (!this.L[n]) { const g = this.L[n] = n ? this.far(n) : this.near(); this.root.add(g); this.lod = n; this.repaint(); this.pose(); this.glow(); } this.lod = n; this.L.forEach((g, i) => { if (g) g.visible = i === n; }); this.pose(); this.glow(); return this; }
  near() { const src = this.kit.lod0, map = new Map(), g = src.clone(true), a = [], b = []; src.traverse(o => a.push(o)); g.traverse(o => b.push(o)); a.forEach((o, i) => map.set(o, b[i])); this.j = {}; this.m = {}; let sk;
    b.forEach((o, i) => { if (a[i].isSkinnedMesh) { sk ||= new THREE.Skeleton(a[i].skeleton.bones.map(x => map.get(x)), a[i].skeleton.boneInverses); o.bind(sk, a[i].bindMatrix); const n = a[i].material.name; o.userData.mat = n; this.m[n] = o; o.castShadow = /PAINT|TRIM/.test(n); o.receiveShadow = !/GLASS|HEAD|BRAKE|IND|SCREEN/.test(n); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, this.info.height / 2, 0), this.info.length * .62); o.boundingBox = new THREE.Box3(new THREE.Vector3(-this.info.length / 2, 0, -this.info.width / 2), new THREE.Vector3(this.info.length / 2, this.info.height, this.info.width / 2)); if (n === 'GLASS') o.renderOrder = 2; } else if (o.isBone || o.name) this.j[o.name] = o; }); return g; }
  far(n) { const g = new THREE.Group(), body = new THREE.Group(); body.name = 'body'; g.add(body); for (const p of n === 1 ? this.kit.l1 : this.kit.l2) { const q = new THREE.Mesh(p.geometry, null); q.userData.mat = p.name; q.castShadow = q.receiveShadow = true; body.add(q); } if (n === 1 && this.kit.wheel) { const w = this.w1 = new THREE.InstancedMesh(this.kit.wheel, this.V.trim(), this.kit.wheels.length); w.castShadow = w.receiveShadow = true; w.frustumCulled = false; g.add(w); } return g; }
  repaint(c) { if (c !== undefined) this.colour = c; this.L.forEach(g => g?.traverse(o => { if (o.userData.mat && !/HEAD|BRAKE|IND/.test(o.userData.mat)) o.material = this.V.pick(o.userData.mat, this.colour, this.plateNo); })); return this; }
  glow() { const { brake, lights, ind } = this.st, V = this.V; if (this.m) { const s = (n, m) => { if (this.m[n]) this.m[n].material = m; }; s('HEAD', V.lamp('HEAD', lights ? 1 : 0)); s('BRAKE', V.lamp('BRAKE', brake ? 2 : lights ? 1 : 0)); s('IND_L', V.lamp('IND', ind < 0 ? 1 : 0)); s('IND_R', V.lamp('IND', ind > 0 ? 1 : 0)); }
    if (this.lod > 0 && (this.cards || brake || lights || ind)) { this.cards ||= (() => { const c = new Cards(12); this.root.add(c.mesh); return c; })(); this.cards.begin(); this.cards.put(this.info, _m.identity(), this.st); this.cards.end(); } if (this.cards) this.cards.mesh.visible = this.lod > 0; }
  pose() { const J = this.j, S = this.steerAngle = this.turn; if (J) { for (const n of ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr', 'wheel_f', 'wheel_r', 'wheel_ml', 'wheel_mr']) if (J[n]) J[n].rotation.z = this.spin; for (const n of ['hub_fl', 'hub_fr']) if (J[n]) J[n].rotation.y = S; if (J.steer) J.steer.rotation.z = S * (this.info.steering_ratio || RATIO); if (J.bars) J.bars.rotation.z = S; if (J.cranks) { const k = this.crank || 0; J.cranks.rotation.z = k; for (const n of ['pedal_l', 'pedal_r']) if (J[n]) J[n].rotation.z = -k; } }
    if (this.lod === 1 && this.w1) { this.kit.wheels.forEach((w, i) => this.w1.setMatrixAt(i, wheelMatrix(_m, w, this.spin, S))); this.w1.instanceMatrix.needsUpdate = true; } }
  /** spinDelta: metres travelled / wheel radius (positive forwards). steerAngle: road-wheel angle in radians, positive left */
  wheels(spinDelta = 0, steerAngle = this.turn) { this.spin = (this.spin + spinDelta) % (Math.PI * 2); this.turn = steerAngle; this.pose(); return this; }
  steer(a) { this.turn = a; this.pose(); return this; }
  /** t 0..1; side 'r' (driver) or 'l' */
  door(t, side = 'r') { const a = (this.info.door_open_deg || 62) * Math.PI / 180 * t; if (this.j?.['door_f' + side]) this.j['door_f' + side].rotation.y = side === 'r' ? a : -a; return this; }
  brake(on) { this.st.brake = !!on; this.glow(); return this; }
  lights(on) { this.st.lights = !!on; this.glow(); return this; }
  /** -1 left, 0 off, 1 right; blink by calling it on a timer or pass the already blinking value */
  indicate(d) { this.st.ind = d; this.glow(); return this; }
  /** radians. pitch: nose down positive. roll: leaning left positive */
  roll(pitch = 0, roll = 0) { for (const b of [this.j?.body, this.L[1]?.children[0], this.L[2]?.children[0], ...(this.info.type === 'bike' && this.w1 ? [this.w1] : [])]) if (b) { bodyMatrix(_m, this.info, pitch, roll); b.position.setFromMatrixPosition(_m); b.quaternion.setFromRotationMatrix(_m); } return this; }
  /** bikes: side stand, 1 down, 0 folded back */
  stand(t) { if (this.j?.stand) this.j.stand.rotation.z = (1 - t) * 1.5; return this; }
  eye(v = new THREE.Vector3()) { v.set(...this.info.driver_eye); const b = this.j?.body; if (b) v.applyEuler(b.rotation).add(b.position); return this.root.localToWorld(v); }
}
let _gm; function glowMap() { if (_gm) return _gm; const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = (i % n + .5) / n * 2 - 1, y = ((i / n | 0) + .5) / n * 2 - 1, r = Math.min(1, x * x + y * y), v = 255 * (1 - r) ** 1.3; d.set([v, v, v, 255], i * 4); } _gm = new THREE.DataTexture(d, n, n); _gm.magFilter = _gm.minFilter = THREE.LinearFilter; _gm.needsUpdate = true; return _gm; }
// little glowing rectangles for lamps of far vehicles: one draw call for all of them
class Cards {
  constructor(max) { const m = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: true, polygonOffset: true, polygonOffsetFactor: -2, map: glowMap() }); const g = new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2); this.mesh = new THREE.InstancedMesh(g, m, max); this.mesh.setColorAt(0, _c.set(0)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.max = max; this.mesh.count = 0; this.col = { head: new THREE.Color(4, 4, 3.8), tail: new THREE.Color(.5, .01, .01), brake: new THREE.Color(2.2, .03, .03), ind: new THREE.Color(3, .95, .03) }; }
  begin() { this.n = 0; }
  put(info, M, st) { const L = info.lamps || {}, on = (k, c) => { for (const [x, y, z, w, h, f] of L[k] || []) { if (this.n >= this.max) return; _q2.setFromAxisAngle(_up, f < 0 ? Math.PI : 0); this.mesh.setMatrixAt(this.n, _m2.compose(_v.set(x, y, z), _q2, _s.set(1, h * 1.5, w * 1.25)).premultiply(M)); this.mesh.setColorAt(this.n++, this.col[c]); } }; if (st.lights) on('head', 'head'); if (st.brake) on('brake', 'brake'); else if (st.lights) on('brake', 'tail'); if (st.ind < 0) on('ind_l', 'ind'); if (st.ind > 0) on('ind_r', 'ind'); }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
}
const _m2 = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _s = new THREE.Vector3(), _p = new THREE.Vector3(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
/** Any number of vehicles: LOD1 and LOD2 of every kind go through two BatchedMeshes (paint, trim), lamps through one InstancedMesh,
 *  and the few nearest ones get full LOD0 models from a small pool. */
export class Fleet {
  constructor(V, { scene, max = 80, near = 13, mid = 48, far = 400, maxNear = 4, maxVerts = 160000, maxTris = 160000 } = {}) { Object.assign(this, { V, scene, max, near, mid, far, maxNear }); this.items = []; this.geo = {}; this.pool = {}; this.group = new THREE.Group(); this.group.name = 'fleet'; scene?.add(this.group);
    const mk = m => { const b = new THREE.BatchedMesh(max * 5, maxVerts, maxTris * 3, m); b.castShadow = b.receiveShadow = true; b.frustumCulled = false; b.sortObjects = false; b.perObjectFrustumCulled = true; this.group.add(b); return b; }; this.B = { PAINT: mk(V.paint([1, 1, 1])), TRIM: mk(V.trim()) }; this.cards = new Cards(max * 4); this.group.add(this.cards.mesh); }
  geom(k) { return this.geo[k.kind] ||= (() => { const f = L => L.map(p => [p.name, this.B[p.name].addGeometry(p.geometry)]); return { l1: f(k.l1), l2: f(k.l2), wheel: k.wheel ? this.B.TRIM.addGeometry(k.wheel) : -1 }; })(); }
  async add(kind, colour, { x = 0, y = 0, z = 0, heading = 0 } = {}) { const kit = await this.V.kit(kind); colour ??= kit.info.default_colour || 'cargrey'; const G = this.geom(kit), h = { kind, kit, info: kit.info, colour, x, y, z, heading, pitch: 0, roll: 0, spin: 0, steer: 0, visible: true, st: { brake: 0, lights: 0, ind: 0 }, ids: [], w: [], lod: -1, dirty: true, plate: this.items.length & 3 };
    for (const name of ['PAINT', 'TRIM']) { const g = G.l1.find(q => q[0] === name); if (!g) continue; const id = this.B[name].addInstance(g[1]); if (name === 'PAINT') this.B.PAINT.setColorAt(id, _c.setRGB(...rgb(colour))); else this.B.TRIM.setColorAt(id, _c.setRGB(1, 1, 1)); h.ids.push([name, id, g[1], G.l2.find(q => q[0] === name)?.[1]]); }
    if (kit.wheel) for (const w of kit.wheels) { const id = this.B.TRIM.addInstance(G.wheel); this.B.TRIM.setColorAt(id, _c.setRGB(1, 1, 1)); h.w.push([w, id]); } this.items.push(h); return h; }
  move(h, x, y, z, heading, s) { h.x = x; h.y = y; h.z = z; h.heading = heading; h.dirty = true; if (s) { if (s.spin) h.spin = (h.spin + s.spin) % 6.283185; if (s.steer !== undefined) h.steer = s.steer; if (s.crank !== undefined) h.crank = s.crank; if (s.pitch !== undefined) h.pitch = s.pitch; if (s.roll !== undefined) h.roll = s.roll; if (s.visible !== undefined) h.visible = s.visible; if (s.brake !== undefined) h.st.brake = s.brake; if (s.lights !== undefined) h.st.lights = s.lights; if (s.indicate !== undefined) h.st.ind = s.indicate; } }
  /** takes a vehicle out (for instance to drive it): returns a full Vehicle standing at the same place */
  async take(h) { const v = await this.V.spawn(h.kind, h.colour, h.plate); v.root.position.set(h.x, h.y, h.z); v.root.rotation.y = h.heading; v.wheels(h.spin, h.steer); this.remove(h); return v; }
  remove(h) { this.drop(h); for (const [n, id] of h.ids) this.B[n].deleteInstance(id); for (const [, id] of h.w) this.B.TRIM.deleteInstance(id); this.items = this.items.filter(q => q !== h); }
  drop(h) { if (h.v) { h.v.root.visible = false; (this.pool[h.kind] ||= []).push(h.v); h.v = null; } }
  full(h) { const p = this.pool[h.kind]?.pop(); h.v = p || new Vehicle(this.V, h.kit, h.colour, h.plate); if (!p) this.group.add(h.v.root); h.v.plateNo = h.plate; h.v.repaint(h.colour); h.v.root.visible = true; h.dirty = true; }
  update(camera) { camera.getWorldPosition(_p); const L = this.items, k = camera.isPerspectiveCamera ? Math.tan(camera.fov * Math.PI / 360) / Math.tan(Math.PI / 6) : 1; for (const h of L) h.d = Math.hypot(h.x - _p.x, h.y - _p.y, h.z - _p.z) * k - h.info.length * .25;
    const nearest = L.filter(h => h.visible && h.d < this.near + (h.lod === 0 ? 1.5 : 0)).sort((a, b) => a.d - b.d).slice(0, this.maxNear); this.cards.begin();
    for (const h of L) { const n = !h.visible || h.d > this.far ? 3 : nearest.includes(h) ? 0 : h.d < this.mid + (h.lod === 1 ? 3 : 0) ? 1 : 2;
      if (n !== h.lod) { if (h.lod === 0) this.drop(h); if (n === 0) this.full(h); if (n === 1 || n === 2) for (const [m, id, g1, g2] of h.ids) this.B[m].setGeometryIdAt(id, n === 1 ? g1 : g2 ?? g1); for (const [m, id] of h.ids) this.B[m].setVisibleAt(id, n === 1 || n === 2); for (const [, id] of h.w) this.B.TRIM.setVisibleAt(id, n === 1); h.lod = n; h.dirty = true; }
      if (n === 3) continue; if (h.dirty || !h.M) { h.dirty = false; (h.M ||= new THREE.Matrix4()).makeRotationY(h.heading).setPosition(h.x, h.y, h.z);
        if (n === 0) { const v = h.v; v.root.position.set(h.x, h.y, h.z); v.root.rotation.y = h.heading; v.spin = h.spin; v.turn = h.steer; v.crank = h.crank || 0; v.pose(); v.roll(h.pitch, h.roll); const s = v.st; if (s.brake !== h.st.brake || s.lights !== h.st.lights || s.ind !== h.st.ind) { Object.assign(s, h.st); v.glow(); } }
        else { _bm.copy(h.M); if (h.pitch || h.roll) _bm.multiply(bodyMatrix(_m, h.info, h.pitch, h.roll)); for (const [m, id] of h.ids) this.B[m].setMatrixAt(id, _bm); if (n === 1) for (const [w, id] of h.w) this.B.TRIM.setMatrixAt(id, wheelMatrix(_m, w, h.spin, h.steer).premultiply(h.info.type === 'bike' ? _bm : h.M)); } }
      if (n && (h.st.brake || h.st.lights || h.st.ind)) this.cards.put(h.info, h.M, h.st); } this.cards.end(); }
}
const _bm = new THREE.Matrix4();
