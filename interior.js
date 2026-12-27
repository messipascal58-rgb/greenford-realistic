import * as THREE from 'three';
// Rooms with real depth behind the shop glass, in two draw calls. Each room is one picture plus a depth picture; the shader walks the view ray through it.
//   const I = await interior('./', { weather, lite: LITE }); scene.add(I.group);     I.level(.8) sets how bright the shops are
export async function interior(base = './', { weather = null, lite = false, level = 1 } = {}) {
  const TL = new THREE.TextureLoader(), [J, col, dep, gls] = await Promise.all([fetch(base + 'interior.json').then(r => r.json()), TL.loadAsync(base + 'rooms.webp'), TL.loadAsync(base + 'rooms_depth.png'), TL.loadAsync(base + 'glass.webp')]);
  for (const t of [col, dep, gls]) { t.flipY = false; t.generateMipmaps = t !== dep; t.minFilter = t === dep ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter; if (t === dep) t.magFilter = THREE.NearestFilter; } col.colorSpace = gls.colorSpace = THREE.SRGBColorSpace; col.anisotropy = 4; gls.anisotropy = lite ? 2 : 8;
  const RW = J.room[0], F = (a, n) => new THREE.Float32BufferAttribute(a, n), geo = shops => { const p = [], rp = [], ax = [], sc = [], cell = [], cellB = [], ix = [];
  for (const s of shops) { const k = J.rooms.indexOf(s.room), O = new THREE.Vector3(...s.origin), X = new THREE.Vector3(...s.right), N = new THREE.Vector3(...s.out), sx = RW / s.width * (s.flip ? -1 : 1), sy = J.room[1] / s.height, v = new THREE.Vector3();
    for (const q of s.panes) { const b = p.length / 3; for (const c of q.corners) { p.push(...c); v.set(...c).sub(O); rp.push(v.dot(X) * sx, v.y * sy, Math.max(0, -v.dot(N))); ax.push(X.x, X.z); sc.push(sx, sy); cell.push(...J.cells[k][0]); cellB.push(...J.cells[k][1]); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', F(p, 3)); g.setAttribute('rp', F(rp, 3)); g.setAttribute('ax', F(ax, 2)); g.setAttribute('sc', F(sc, 2)); g.setAttribute('cell', F(cell, 4)); g.setAttribute('cellB', F(cellB, 4)); g.setIndex(ix); g.computeBoundingSphere(); return g; }, g = geo(J.shops);
  const m = new THREE.ShaderMaterial({ name: 'interior_rooms', fog: true, side: THREE.DoubleSide, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, dmap: { value: null }, level: { value: level } }]), defines: { STEPS: lite ? 16 : 32, RW: RW.toFixed(3), RH: J.room[1].toFixed(4), RD: J.room[2].toFixed(3), NEAR: J.near.toFixed(3), DMAX: J.depth.toFixed(3) },
    vertexShader: `attribute vec3 rp; attribute vec2 ax, sc; attribute vec4 cell, cellB; varying vec3 vP, vD; varying vec4 vC, vB;
#include <common>
#include <fog_pars_vertex>
void main(){ vP=rp; vC=cell; vB=cellB; vec4 w=modelMatrix*vec4(position,1.); vec3 d=w.xyz-cameraPosition; vec3 X=vec3(ax.x,0.,ax.y), N=vec3(-ax.y,0.,ax.x); vD=vec3(dot(d,X)*sc.x,d.y*sc.y,-dot(d,N)); vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `varying vec3 vP, vD; varying vec4 vC, vB; uniform sampler2D map, dmap; uniform float level;
#include <common>
#include <fog_pars_fragment>
vec2 pic(vec3 q){ float s=NEAR/(NEAR+q.z); return vec2(.5+q.x*s/RW,.5-(q.y-RH*.5)*s/RH); }
vec2 at(vec4 c,vec2 u){ return c.xy+c.zw*clamp(u,vec2(.006,.010),vec2(.994,.990)); }
float deep(vec4 c,vec3 q){ return textureLod(dmap,at(c,pic(q)),0.).r*DMAX; }
void main(){
  if(vD.z<=0.) discard; // seen from inside the shop: nothing there, so you look out at the street
  vec3 d=normalize(vD); d.z=max(d.z,.02); vec3 o=vP; float t=(RD+.02-o.z)/d.z; // to the back wall, or the side walls, floor or ceiling if they come first
  if(abs(d.x)>1e-4) t=min(t,(sign(d.x)*RW*.5-o.x)/d.x); if(abs(d.y)>1e-4) t=min(t,((d.y>0.?RH:0.)-o.y)/d.y); t=max(t,0.);
  float a=0.,b=t,thick=max(.16,d.z*t/float(STEPS)*1.15); bool hit=false;
  // first the full picture: a thing is only hit if the ray has just gone into it, so the ray can also pass behind it
  for(int i=0;i<STEPS;i++){ float q=(float(i)+.6)/float(STEPS)*t; vec3 r=o+d*q; float z=deep(vC,r); if(z<=r.z&&r.z-z<thick&&z>=o.z-.03){ b=q; hit=true; break; } a=q; }
  vec4 C=vC; if(hit){ for(int i=0;i<5;i++){ float q=(a+b)*.5; vec3 r=o+d*q; if(deep(vC,r)<=r.z) b=q; else a=q; } }
  else { vec3 r=o+d*t; if(deep(vC,r)<r.z-.22){ C=vB; a=0.; b=t; // what lies behind near things comes from the cleared room
    for(int i=0;i<STEPS/2;i++){ float q=(float(i)+.6)/float(STEPS/2)*t; r=o+d*q; if(deep(vB,r)<=r.z){ b=q; break; } a=q; } for(int i=0;i<4;i++){ float q=(a+b)*.5; r=o+d*q; if(deep(vB,r)<=r.z) b=q; else a=q; } } }
  vec2 k=.72*C.zw/vec2(RW,RH), gx=dFdx(vP.xy)*k, gy=dFdy(vP.xy)*k, uv=at(C,pic(o+d*b)); vec3 c=textureGrad(map,uv,gx,gy).rgb;
  float film=.94+.06*fract(sin(dot(floor(vP.xy*3.),vec2(41.3,17.7)))*913.7); c*=level*film*mix(1.12,.80,clamp((o+d*b).z/RD,0.,1.));
  gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` }); m.uniforms.map.value = col; m.uniforms.dmap.value = dep;
  const rooms = new THREE.Mesh(g, m), group = new THREE.Group(); group.name = 'interiors'; group.add(rooms);
  // posters, opening hours and lettering, just inside the glass
  const P = [], U = [], NN = [], I = []; for (const [n, c, out, [w, h], rot] of J.glass.stickers) { const [u0, v0, u1, v1] = J.glass.items[n].uv, N = new THREE.Vector3(...out), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3().crossVectors(Y, N).normalize(), C = new THREE.Vector3(...c), cr = Math.cos(rot), sr = Math.sin(rot), b = P.length / 3; for (const [x, y, u, v] of [[-1, -1, u0, v1], [1, -1, u1, v1], [1, 1, u1, v0], [-1, 1, u0, v0]]) { const a = x * w / 2, e = y * h / 2, q = C.clone().addScaledVector(X, a * cr - e * sr).addScaledVector(Y, a * sr + e * cr); P.push(q.x, q.y, q.z); U.push(u, v); NN.push(...out); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', F(P, 3)); G.setAttribute('normal', F(NN, 3)); G.setAttribute('uv', F(U, 2)); G.setIndex(I); const M = new THREE.MeshStandardMaterial({ name: 'on_glass', map: gls, transparent: true, depthWrite: false, roughness: .55, alphaTest: .02 }); if (weather) weather(M, 'plain'); const K = new THREE.Mesh(G, M); K.renderOrder = -1; K.receiveShadow = true; group.add(K);
  return { group, panes: L => { const q = new THREE.Mesh(geo(L), m); q.name = 'shop windows'; return q; }, rooms, stickers: K, level: v => m.uniforms.level.value = v, data: J };
}
