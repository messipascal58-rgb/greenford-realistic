import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// Loads clutter.json and draws every kind of thing as one instanced mesh per material.
//   const C = await clutter('./', { weather, env: streetEnv, skip: LITE ? ['pigeon', 'cable_run'] : [] }); scene.add(C.group); segs.push(...C.segs)
// loader: optional (name) => Promise<gltf>, for pages that ship their GLBs packed as text.
export async function clutter(base = './', { weather = null, env = null, skip = [], loader = null } = {}) {
  const { items } = await fetch(base + 'clutter.json').then(r => r.json()), group = new THREE.Group(), segs = []; group.name = 'clutter';
  const L = new GLTFLoader(), get = loader || (n => L.loadAsync(`${base}clutter/${n}.glb`)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3();
  await Promise.all([...new Set(items.map(i => i.m))].filter(n => !skip.includes(n)).map(async name => {
    const g = (await get(name)).scene; g.updateMatrixWorld(true); const mats = new Map();
    g.traverse(q => { if (!q.isMesh) return; let part = q; while (part.parent && part.parent !== g) part = part.parent;
      const list = items.filter(i => i.m === name && (!i.node || i.node === part.name)); if (!list.length) return;
      const m = q.material; if (!mats.has(m)) { mats.set(m, 1); m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; if (m.map) m.map.anisotropy = 4; if (weather) weather(m, 'plain'); if (env && /chrome|sc_body|sc_lamp/.test(m.name)) m.envMap = env; }
      const I = new THREE.InstancedMesh(q.geometry, m, list.length); list.forEach((i, k) => I.setMatrixAt(k, M.compose(P.fromArray(i.p), Q.setFromAxisAngle(Y, i.r), S.setScalar(i.s || 1)).multiply(q.matrixWorld)));
      I.castShadow = !/cable|alarm|cctv/.test(name); I.receiveShadow = true; I.computeBoundingSphere(); group.add(I); });
  }));
  for (const i of items) if (i.solid && !skip.includes(i.m)) { const [x, y, z] = i.p, [a, b] = i.solid; segs.push([x - a, z - b, x + a, z - b, -1, 3], [x + a, z - b, x + a, z + b, -1, 3], [x + a, z + b, x - a, z + b, -1, 3], [x - a, z + b, x - a, z - b, -1, 3]); }
  return { group, segs };
}
