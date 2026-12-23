import * as THREE from 'three';
// Street dirt in a few draw calls. Usage:
//   const D = await Decals.load('./', { weather, lite: LITE });  scene.add(D.group);
// 'mul' decals (stains, leaks, cracks, repairs) scale the light already on the surface, so they need no light map and never glow in shade.
// 'lit' decals (covers, litter, leaves, stickers, gutter dirt) are ordinary lit cut-outs; pass the page's weather() so shade under canopies and the arch is right.
export const Decals = {
  async load(base = './', { weather = null, lite = false, strength = 1 } = {}) {
    const get = f => fetch(base + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
    const [spec, place, map] = await Promise.all([get('decals.json'), get('placements.json'), new THREE.TextureLoader().loadAsync(base + 'decals.webp')]);
    map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = lite ? 2 : 8;
    if (lite) { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(map.image, 0, 0, 1024, 1024); map.image = c; }
    return build(spec, place.decals || place, map, { weather, strength });
  },
};
// how much duller cut-outs should be deep under the bridge, where the baked light is lower than the page's sky estimate
const dim = ([x, y, z]) => x > -6 && x < 7.8 && y < 8 ? 1 - .62 * Math.max(0, Math.min(1, (9 - z) / 5)) * Math.max(0, Math.min(1, (z + 23) / 5)) : 1;
export function build(spec, list, map, { weather = null, strength = 1 } = {}) {
  const mk = () => ({ p: [], n: [], u: [], a: [], c: [], i: [] }), B = { mul: mk(), lit: mk() };
  const P = new THREE.Vector3(), N = new THREE.Vector3(), U = new THREE.Vector3(), R = new THREE.Vector3(), q = new THREE.Vector3();
  for (const [name, pos, nor, up, [w, h], op = 1, grid] of list) {
    const d = spec.decals[name]; if (!d) { console.warn('no decal', name); continue; }
    const b = B[d.kind], [u0, v0, u1, v1] = d.uv; P.fromArray(pos); N.fromArray(nor).normalize(); U.fromArray(up); U.addScaledVector(N, -U.dot(N)).normalize(); R.crossVectors(U, N).normalize();
    const cell = (pts, nn, ua, va, ub, vb) => { const k = b.p.length / 3; for (const o of pts) b.p.push(o.x, o.y, o.z); for (const o of nn) b.n.push(o.x, o.y, o.z); b.u.push(ua, va, ub, va, ub, vb, ua, vb); for (let j = 0; j < 4; j++) { b.a.push(op); const g = d.kind === 'mul' ? d.gain || 1 : dim(pos); b.c.push(g, g, g); } b.i.push(k, k + 3, k + 2, k, k + 2, k + 1); };
    if (grid) { // follows a curved wall: rows from the top, points already on the surface
      const [nu, nv, xyz] = grid, at = (i, j) => new THREE.Vector3().fromArray(xyz, (j * (nu + 1) + i) * 3);
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], f = new THREE.Vector3().crossVectors(c[3].clone().sub(c[0]), c[1].clone().sub(c[0])).normalize(); cell(c, [f, f, f, f], u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv, u0 + (u1 - u0) * (i + 1) / nu, v0 + (v1 - v0) * (j + 1) / nv); }
      continue;
    }
    const reps = d.tile ? Math.max(1, h / d.m[1]) : 1; // strips repeat along their height
    for (let k = 0; k < reps; k++) { const f0 = k / reps, f1 = Math.min(1, (k + 1) / reps), part = Math.min(1, reps - k), y0 = h / 2 - h * f0, y1 = h / 2 - h * f1, at = (x, y) => q.copy(P).addScaledVector(R, x).addScaledVector(U, y).clone(); cell([at(-w / 2, y0), at(w / 2, y0), at(w / 2, y1), at(-w / 2, y1)], [N, N, N, N], u0, v0, u1, v0 + (v1 - v0) * part); }
  }
  const geo = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('fade', new THREE.Float32BufferAttribute(b.a, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); g.computeBoundingSphere(); return g; };
  const off = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 };
  // result = 2 * factor/2 * what is there: under 1 darkens, over 1 lightens
  const mul = new THREE.ShaderMaterial({ ...off, name: 'decal_mul', fog: true, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, strength: { value: strength } }]),
    vertexShader: 'attribute float fade; attribute vec3 color; varying vec2 vU; varying float vA; varying float vG;\n#include <common>\n#include <fog_pars_vertex>\nvoid main(){ vU=uv; vA=fade; vG=color.r; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `uniform sampler2D map; uniform float strength; varying vec2 vU; varying float vA; varying float vG;\n#include <common>\n#include <fog_pars_fragment>\nvoid main(){ vec4 t=texture2D(map,vU); float a=t.a*vA*strength; if(a<.004) discard; vec3 f=mix(vec3(1.),t.rgb*2.*vG,clamp(a,0.,1.));
#ifdef USE_FOG
  f=mix(f,vec3(1.),smoothstep(fogNear,fogFar,vFogDepth));
#endif
  gl_FragColor=vec4(f,1.);\n#include <colorspace_fragment>\n  gl_FragColor.rgb*=.5; }` });
  mul.uniforms.map.value = map;
  const lit = new THREE.MeshStandardMaterial({ ...off, name: 'decal_lit', map, roughness: .85, metalness: 0, envMapIntensity: .9, vertexColors: true, polygonOffsetUnits: -5 });
  if (weather) weather(lit, 'plain');
  const inner = lit.onBeforeCompile; lit.onBeforeCompile = (s, r) => { inner?.call(lit, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fade; varying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade=fade;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=vFade; if(diffuseColor.a<.01) discard;'); };
  lit.customProgramCacheKey = () => 'decal_lit' + (weather ? 'w' : '');
  const group = new THREE.Group(); group.name = 'decals'; const M = new THREE.Mesh(geo(B.mul), mul), L = new THREE.Mesh(geo(B.lit), lit);
  M.renderOrder = -2; L.renderOrder = -1; M.castShadow = L.castShadow = M.receiveShadow = false; L.receiveShadow = true; for (const m of [M, L]) { m.matrixAutoUpdate = false; m.raycast = () => {}; group.add(m); }
  return { group, mul: M, lit: L, count: list.length, strength: v => mul.uniforms.strength.value = v, dispose() { M.geometry.dispose(); L.geometry.dispose(); mul.dispose(); lit.dispose(); map.dispose(); } };
}
