import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { loadPeople } from './people.js';
import { interior } from './interior.js';
import { Decals } from './decals.js';
import { clutter } from './clutter.js';
import { Roam } from './roam.js';
import { Self } from './self.js';
import { Mover } from './move.js';
import { Controls, TOUCH } from './controls.js';
import { Combat, hold } from './combat.js';
import { Life } from './life.js';
import { Wheel } from './wheel.js';
import { MiniMap } from './map.js';
import { Shop, PRICE } from './shop.js';
import { icon } from './wheel.js';
import { tidy } from './landscape.js';
import { Quay, PLAN } from './quay.js';
import { Plots } from './plots.js';
import { Tower, onRoof } from './tower.js';
import { Jet } from './jet.js';
import { Match } from './match.js';
import { Jobs, Money } from './jobs.js';
import { Online, invited } from './online.js';
import { Drive } from './drive.js';
import { Green } from './green.js';
import { Crowd } from './npc.js';
import { ContactPass } from './look.js';
import { Street } from './street.js';
import { Line } from './line.js';
import { District, KEEP, trimFar, underlay, keepTree } from './district.js';
let district = null; const inKeep = (x, z) => x > KEEP.x0 && x < KEEP.x1 && z > KEEP.z0 && z < KEEP.z1;
import { Service, Sound, toLocal, toWorld } from './ride.js';

// Scene space: x = east along the viaduct, y = up, z = south. The model is made in Blender (x, y north, z up).
const $ = id => document.getElementById(id), go = $('go');
const COL = {"white": [0.8, 0.79, 0.75], "navy": [0.035, 0.05, 0.22], "black": [0.02, 0.02, 0.022], "dark": [0.07, 0.075, 0.085], "teal": [0.18, 0.42, 0.42], "steel": [0.42, 0.43, 0.44], "yellow": [0.8, 0.58, 0.1], "line": [0.72, 0.71, 0.68], "yline": [0.72, 0.55, 0.16], "kerb": [0.45, 0.44, 0.42], "shutter": [0.36, 0.37, 0.38], "frameblue": [0.05, 0.09, 0.17], "red": [0.52, 0.03, 0.03], "awnred": [0.5, 0.05, 0.05], "awngreen": [0.06, 0.26, 0.16], "postbox": [0.55, 0.02, 0.02], "wood": [0.24, 0.13, 0.07], "door": [0.05, 0.16, 0.13], "pvc": [0.86, 0.86, 0.85], "binblue": [0.03, 0.12, 0.42], "carblue": [0.02, 0.09, 0.36], "carsilver": [0.5, 0.52, 0.54], "cargrey": [0.1, 0.11, 0.13], "carred": [0.36, 0.02, 0.025], "carwhite": [0.8, 0.8, 0.8], "carblack": [0.015, 0.016, 0.02], "tyre": [0.02, 0.02, 0.02], "rim": [0.48, 0.49, 0.5], "lampw": [0.85, 0.85, 0.82], "lampr": [0.45, 0.01, 0.01], "lampa": [0.8, 0.3, 0.02], "bark": [0.16, 0.12, 0.09], "glassblock": [0.72, 0.78, 0.7], "glassdark": [0.02, 0.025, 0.03], "whitetile": [0.76, 0.76, 0.74], "tactile": [0.5, 0.43, 0.38], "darkgreen": [0.02, 0.085, 0.05], "rust": [0.16, 0.085, 0.05], "skin1": [0.52, 0.33, 0.23], "skin2": [0.22, 0.12, 0.075], "skin3": [0.62, 0.42, 0.31], "cloth1": [0.05, 0.07, 0.13], "cloth2": [0.3, 0.31, 0.33], "cloth3": [0.4, 0.08, 0.08], "cloth4": [0.62, 0.6, 0.55], "cloth5": [0.07, 0.2, 0.14], "cloth6": [0.55, 0.38, 0.1], "denim": [0.07, 0.11, 0.2], "chino": [0.33, 0.27, 0.19], "hair1": [0.025, 0.018, 0.014], "hair2": [0.12, 0.07, 0.035], "paper": [0.7, 0.68, 0.62], "shopwall": [0.55, 0.52, 0.46], "counter": [0.3, 0.18, 0.1], "bagblue": [0.05, 0.14, 0.4], "btgreen": [0.05, 0.13, 0.08], "trainwhite": [0.78, 0.79, 0.8], "trainblue": [0.03, 0.07, 0.3], "rail": [0.5, 0.47, 0.43], "railtop": [0.30, 0.26, 0.23], "dirt": [0.105, 0.08, 0.06], "water": [0.035, 0.05, 0.035], "glow": [1, 0.93, 0.78], "roofgrey": [0.3, 0.3, 0.31], "render": [0.7, 0.66, 0.58]};
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
// phones and tablets get smaller pictures, simpler shadows and fewer people and trains
const SMALL = new Set(["asphalt_c.jpg", "asphalt_n.jpg", "atlas_c.jpg", "atlas_m.jpg", "ballast_c.jpg", "ballast_n.jpg", "blockpave_c.jpg", "blockpave_n.jpg", "bluebrick_c.jpg", "bluebrick_n.jpg", "brownbrick_c.jpg", "brownbrick_n.jpg", "buffstone_c.jpg", "buffstone_n.jpg", "concrete_c.jpg", "concrete_n.jpg", "corrug_c.jpg", "corrug_n.jpg", "creamtile_c.jpg", "creamtile_n.jpg", "decals.webp", "floortile_c.jpg", "floortile_n.jpg", "glass.webp", "grass_c.jpg", "grass_n.jpg", "interior.jpg", "leaf.png", "light.jpg", "light2.jpg", "macro.jpg", "plants_bark_c.jpg", "plants_bark_n.jpg", "plants_leaf_c.webp", "plants_leaf_n.webp", "redbrick_c.jpg", "redbrick_n.jpg", "rooftile_c.jpg", "rooftile_n.jpg", "rooms.webp", "signs.jpg", "signs2.jpg", "signs3.jpg", "sky.jpg", "slabs_c.jpg", "slabs_n.jpg", "whitebrick_c.jpg", "whitebrick_n.jpg"]);
THREE.DefaultLoadingManager.setURLModifier(u => { if (!LITE) return u; const i = u.lastIndexOf('/') + 1, f = u.slice(i); return SMALL.has(f) ? u.slice(0, i) + 's_' + f.replace(/\.png$/, '.webp') : u; });
// houses at the edge of the station model that had no walls to bump into
const FARWALLS = [[20.2,92.2,31.8,92.2],[33.2,92.2,44.8,92.2],[46.2,92.2,57.8,92.2],[59.2,92.2,70.8,92.2],[20.8,84.45,23.7,84.45],[26.6,84.45,27.5,84.45],[33.8,84.45,36.7,84.45],[37.5,84.45,38.4,84.45],[41.3,84.45,44.2,84.45],[46.8,84.45,49.7,84.45],[50.5,84.45,51.4,84.45],[52.6,84.45,53.5,84.45],[54.3,84.45,57.2,84.45],[59.8,84.45,62.7,84.45],[63.5,84.45,64.4,84.45],[65.6,84.45,66.5,84.45],[67.3,84.45,70.2,84.45],[23.7,84.0,24.5,84.0],[25.4,84.0,26.6,84.0],[27.5,84.0,28.3,84.0],[36.7,84.0,37.5,84.0],[38.4,84.0,39.6,84.0],[40.5,84.0,41.3,84.0],[49.7,84.0,50.5,84.0],[51.4,84.0,52.6,84.0],[53.5,84.0,54.3,84.0],[62.7,84.0,63.5,84.0],[64.4,84.0,65.6,84.0],[66.5,84.0,67.3,84.0],[48.4,10.65,129.2,10.65],[-53.5,8.8,-46.5,8.8],[-3.68,99.81,4.2,101.63],[-1.07,88.51,7.02,90.37],[1.94,102.97,3.52,103.42],[-53.4,8.8,-53.4,10.65],[-46.6,8.8,-46.6,10.65],[20.2,84.0,20.2,92.2],[31.8,84.0,31.8,92.2],[33.2,84.0,33.2,92.2],[44.8,84.0,44.8,92.2],[46.2,84.0,46.2,92.2],[48.4,8.8,48.4,10.65],[57.8,84.0,57.8,92.2],[59.2,84.0,59.2,92.2],[70.8,84.0,70.8,92.2],[-1.07,88.51,-3.67,99.79],[4.14,100.4,4.01,100.97],[5.75,95.42,5.59,96.12],[4.94,96.94,4.7,97.93]];
const LITE = matchMedia('(pointer:coarse)').matches || /lite/.test(location.hash), NT = LITE ? 2 : 3;
const shrink = (t, max) => { const i = t.image, k = max / Math.max(i.width, i.height); if (k >= 1) return t; const c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); i.close?.(); t.image = c; t.needsUpdate = true; return t; };
const big = f => /^sky/.test(f) ? 2048 : /^light/.test(f) ? 1280 : /^sign|^interior/.test(f) ? 1024 : 512;
let ratio = Math.min(devicePixelRatio, LITE ? 1.25 : 1.75);
renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.08, 900);
scene.fog = new THREE.Fog(0xc3cfdc, 40, 820);

// ---------- loading ----------
let ready = false;
const files = { sky: 'sky.jpg', light: 'light.jpg', light2: 'light2.jpg' }, got = {};
const bump = () => { if (ready) return; const v = Object.values(got), p = v.reduce((s, x) => s + x, 0) / 58; go.textContent = `Loading ${Math.min(99, Math.round(p * 100))}%`; };
const done = () => { got[Math.random()] = 1; bump(); };
const TL = new THREE.TextureLoader(), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const made = {}, tex = (f, srgb, wrap = true) => { if (made[f]) return made[f]; const t = made[f] = TL.load(f, q => { if (LITE) shrink(q, big(f)); done(); }); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LITE ? 2 : aniso; return t; };
const later = f => TL.loadAsync(f).then(t => { if (LITE) shrink(t, big(f)); done(); return t; });

const SURF = ['redbrick', 'brownbrick', 'bluebrick', 'whitebrick', 'buffstone', 'slabs', 'blockpave', 'creamtile', 'rooftile', 'asphalt', 'concrete', 'grass', 'floortile', 'ballast', 'corrug', 'platfloor'];
const BUMP = { asphalt: .7, concrete: .6, grass: 1, creamtile: .5, slabs: .9, floortile: .4, platfloor: .7, ballast: 1.3, corrug: .8 }, ALIAS = { platfloor: 'asphalt' };
const macro = tex('macro.jpg', false), cache = {};
let lightMap = null, lightIn = null, streetEnv = null;

// Blotches, streaks and dirt near the ground, so no surface looks freshly tiled; baked light in place of a flat ambient.
// chewing gum and drips on the paving
const GUM = `
      if(up>.5&&vWP.y<.3){ vec2 q=vWP.xz*3.1, i=floor(q), f=fract(q); vec2 r=fract(sin(vec2(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3))))*43758.5); float d=length(f-.2-.6*r); float k=step(.62,fract(r.x*17.3)); diffuseColor.rgb*=1.-k*.38*(1.-smoothstep(.03+.05*r.y,.05+.06*r.y,d)); }`;
// old repairs and oil marks in the tarmac
const ROAD = `
      vec2 rp=vWP.xz+(g1.rg-.5)*.10, cz=vec2(5.3,9.1), ci=floor(rp/cz), cf=rp-ci*cz; float h1=fract(sin(dot(ci,vec2(12.98,78.23)))*43758.5), h2=fract(h1*57.3), h3=fract(h1*191.7);
      vec2 a=vec2(.4+h2*1.8,.5+h3*3.), b=a+vec2(.9+h3*1.9,1.6+h2*4.); vec2 e=min(cf-a,b-cf); float ed=min(e.x,e.y);
      if(h1>.62){ float pin=smoothstep(0.,.015,ed); diffuseColor.rgb*=mix(1.,.80+h2*.10,pin); diffuseColor.rgb*=1.-.45*(1.-smoothstep(0.,.03,abs(ed)))*step(-.03,ed); }
      float oil=smoothstep(.66,.86,texture2D(macroT,vWP.xz*.23).r)*smoothstep(.5,.75,g2.b); diffuseColor.rgb*=1.-oil*.35;`;
// how much open sky reaches a spot: used for people, cars and small things, which have no baked light
const SKY = `
float skyAt(vec3 p){
  if(p.y<6.1&&p.x>-42.2&&p.x<-14.6&&p.z>10.6&&p.z<27.7) return .30;
  if(p.y<12.6&&p.x>-41.6&&p.x<-8.9&&p.z>-3.2&&p.z<=10.6) return .34;
  if(p.y>9.9&&p.y<13.05&&p.x>-8.9&&p.x<81.&&p.z>-5.2&&p.z<7.9) return .50;
  if(p.y<8.&&p.x>-6.&&p.x<7.8&&p.z>-24.&&p.z<11.) return .20;
  if(p.y<3.4&&p.x>-15.&&p.x<-6.4&&p.z>11.&&p.z<33.) return .5;
  if(p.y<3.15&&p.z>13.&&p.z<57.&&p.x>12.2) return .32;
  if(p.y<3.15&&p.z>36.&&p.z<88.&&p.x<-12.75-max(0.,p.z-37.)*.112) return .32;
  return 1.; }`;
// puddles left in the low spots after rain, with a damp ring round each: maths only, no extra picture
const WET = `
      float wetK=0.; if(vWP.y<.12&&up>.5){ vec2 q=vWP.xz*vec2(.42,.31), i=floor(q), f=fract(q); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5); float n=mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y)+(g1.g-.5)*.16+(g1.r-.5)*.08; float damp=smoothstep(.74,.86,n); diffuseColor.rgb*=1.-damp*.42; wetK=smoothstep(.875,.895,n); diffuseColor.rgb*=1.-wetK*.45; }`;
// no two paving slabs quite the same: some darker, some newer, a few replaced
const SLAB = `
      { vec2 q=vMapUv; float r=floor(fract(q.y)*4.), o=r<.5?0.:r<1.5?.105:r<2.5?.215:.09; vec2 id=vec2(floor((q.x-o)*4.),floor(q.y*4.)); float a=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5), b=fract(a*91.7); diffuseColor.rgb*=.84+a*.26; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.16,1.08,.96),step(.9,b)); diffuseColor.rgb*=1.-.22*step(b,.06); }`;
// grass that has been walked on, dried out and grown back
const TURF = `
      { float dry=smoothstep(.5,.85,g2.g*.65+g1.r*.4), lush=smoothstep(.5,.8,g2.b*.6+g1.b*.4); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.75,1.3,.95),dry*.55); diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.86,.62),lush*.6); }`;
// rain streaks down walls, and green damp at the foot
const WALL = `
      if(up<.5){ float st=texture2D(macroT,vec2(mu.x*.29,vWP.y*.031+.13)).r; diffuseColor.rgb*=1.-.36*smoothstep(.48,.88,st)*(.6+.4*g1.g); float foot=1.-smoothstep(.02,.5+g1.b*.5,vWP.y); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.72,.5),foot*.6*step(-.5,vWP.y)); }`;
// the grain of render and pebble dash, close up only
const DASH = `
      if(up<.5){ float nr=1.-smoothstep(3.,13.,length(vViewPosition)); if(nr>0.){ vec2 q=floor(mu*vec2(70.,70.)); diffuseColor.rgb*=1.+(fract(sin(dot(q,vec2(12.98,78.23)))*43758.5)-.5)*.2*nr; } }`;
const wallish = n => /brick|^blocks$|^concrete$|^buffstone$|^corrug$/.test(n);
function weather(m, kind) {
  m.onBeforeCompile = s => {
    s.uniforms.macroT = { value: macro };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\n#ifdef USE_INSTANCING\nvWP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);\n#else\nvWP=(modelMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(modelMatrix)*normal);\n#endif\n');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform sampler2D macroT;' + SKY);
    if (kind === 'surface') s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float up=step(.7,abs(vWN.y)); vec2 mu=mix(vec2(vWP.x+vWP.z,vWP.y),vWP.xz,up);
      vec3 g1=texture2D(macroT,mu*.071).rgb, g2=texture2D(macroT,mu*.019+.37).rgb;
      float dirt=(g1.b-.5)*.34+(g2.r-.5)*.30+(g1.g-.5)*.16*(1.-up);
      float base=(1.-up)*(1.-smoothstep(.1,1.1+g1.r*.8,vWP.y))*.28;
      diffuseColor.rgb*=1.+(dirt-base)*${/tile|platfloor/.test(m.name) ? '.3' : '1.'};${m.name === 'asphalt' ? ROAD + WET : m.name === 'slabs' ? SLAB + GUM : m.name === 'grass' ? TURF : wallish(m.name) ? WALL + (m.name === 'blocks' ? DASH : '') : ''}`);
    if (kind === 'surface' && m.name === 'asphalt') s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.05,wetK);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,wetK*.96));');
    if (m.lightMap) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `
      vec3 lm=texture2D(lightMap,vLightMapUv).rgb; lm=lm*lm*2.0; lm=lm*1.6+vec3(.022,.022,.023);
      irradiance+=lm*PI;
      float open=clamp(dot(lm,vec3(.33))*2.4,.05,1.);
      #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
        radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*open;
      #endif`);
    else s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      float sk=skyAt(vWP);
      #if defined(USE_ENVMAP) && defined(STANDARD)
        iblIrradiance*=sk; radiance*=mix(.35,1.,sk);
      #endif
      irradiance+=vec3(1.,.95,.86)*(1.-sk)*${kind === 'person' ? '.95' : '.75'};${kind === 'train' && /CEIL|FLOOR|SEAT|POLE|SIGNS/.test(m.name) ? ' irradiance+=vec3(1.,.96,.9)*1.8;' : kind === 'train' ? ' irradiance+=vec3(.25);' : ''}
      #ifdef USE_CLEARCOAT
        clearcoatRadiance*=mix(.3,1.,sk);
      #endif`);
  };
  m.customProgramCacheKey = () => kind + (kind === 'train' && /CEIL|FLOOR|SEAT|POLE|SIGNS/.test(m.name) ? 'in' : '') + (/^(SKIN|HAIR)/i.test(m.name) ? 'h' : '') + (m.name === 'asphalt' ? 'R' : /tile|platfloor/.test(m.name) ? 'C' : m.name === 'slabs' ? 'S' : m.name === 'grass' ? 'T' : m.name === 'blocks' ? 'D' : wallish(m.name) ? 'W' : '') + (m.lightMap ? 'L' : '');
  return m;
}
function material(name, group) {
  const room = group === 'inside', lit = group === 'static' || room, key = name + (room ? '|I' : lit ? '|L' : group === 'far' ? '|F' : group === 'train' ? '|T' : group === 'stn' ? '|N' : group === 'line' ? '|W' : ''); if (cache[key]) return cache[key];
  const o = { name, roughness: .6, metalness: 0 }; let m, kind = 'plain';
  if (SURF.includes(name)) {
    const f = ALIAS[name] || name, n = tex(f + '_n.jpg', false); Object.assign(o, { map: tex(f + '_c.jpg', true), normalMap: n, roughnessMap: tex(f + '_r.jpg', false), roughness: 1, normalScale: new THREE.Vector2(1, -1).multiplyScalar(BUMP[name] ?? 1.15) }); kind = 'surface'; if (name === 'platfloor') o.color = new THREE.Color(.95, .94, .93);
  } else if (name === 'signs3') o.map = tex('signs3.jpg', true, false), o.roughness = .35;
  else if (name === 'signs2') o.map = tex('signs2.jpg', true, false), o.roughness = .35;
  else if (name === 'gutter') Object.assign(o, { map: tex('gutter.png', true, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 1 });
  else if (name === 'signs') o.map = tex('signs.jpg', true, false), o.roughness = .42;
  else if (name === 'interior') { const t = tex('interior.jpg', true, false); return cache[key] = new THREE.MeshBasicMaterial({ map: t, color: 0xd8d2c6 }); }
  else if (name === 'glow') return cache[key] = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.4, 2.05) });
  else if (name === 'sigg') return cache[key] = new THREE.MeshBasicMaterial({ color: new THREE.Color(.1, 2.2, .8) });
  else if (name === 'leaf') Object.assign(o, { map: tex('leaf.png', true, false), alphaTest: .42, side: THREE.DoubleSide, roughness: .7 });
  else {
    const c = COL[name] || [.5, .5, .5]; o.color = new THREE.Color(...c);
    if (name === 'carglass') Object.assign(o, { color: new THREE.Color(.012, .016, .02), roughness: .04, envMapIntensity: 1.1 });
    else if (name === 'glassd') Object.assign(o, { color: new THREE.Color(.01, .013, .016), roughness: .03, transparent: true, opacity: .36, depthWrite: false });
    else if (name === 'glassshop') Object.assign(o, { color: new THREE.Color(.01, .013, .015), roughness: .02, transparent: true, opacity: .10, depthWrite: false, envMapIntensity: 1.0 });
    else if (name === 'glassdark') Object.assign(o, { roughness: .08 });
    else if (name === 'glassblock') Object.assign(o, { color: new THREE.Color(.55, .62, .56), emissive: new THREE.Color(.72, .80, .72), emissiveIntensity: .55, roughness: .25, side: THREE.DoubleSide });
    else if (name === 'glassc') Object.assign(o, { color: new THREE.Color(.2, .25, .25), roughness: .03, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide });
    else if (/^car|^red$|postbox/.test(name)) { m = new THREE.MeshPhysicalMaterial({ ...o, roughness: .42, metalness: /silver|grey|blue/.test(name) ? .35 : 0, clearcoat: 1, clearcoatRoughness: .05 }); }
    else if (name === 'water') o.roughness = .06; else if (name === 'railtop') o.metalness = .35, o.roughness = .42;
    else if (/^col_/.test(name)) o.color = new THREE.Color(...name.split('_').slice(1, 4).map(v => v / 255));
    else if (name === 'steel' || name === 'rim') o.metalness = .55, o.roughness = .42;
    else if (name === 'black' || name === 'navy') o.roughness = .35;
  }
  m ||= new THREE.MeshStandardMaterial(o);
  if (lit) m.lightMap = room ? lightIn : lightMap;
  if (group === 'stn') m.vertexColors = true;
  if (lit || /far|train|stn|line/.test(group)) m.side = THREE.DoubleSide;
  if (name.startsWith('glass')) m.userData.street = 1; if (/^car|^red$/.test(name)) m.userData.street = 1;
  return cache[key] = weather(m, kind);
}

const player = { x: 0, z: 0, y: 1.7, yaw: 0, pitch: 0, bob: 0 };
const SPOTS = { Street: [-7.7, 37.6, -27, 7, 0], 'Ticket hall': [-15.6, 25.7, 84, 3, .125], Platforms: [-7.6, 1.6, -92, 2, 10.1], 'Station front': [6.2, 27, 100, 3, 0], Shops: [4.9, 66, 22, 2, .125], 'Greenford Quay': [-31, -669, 62, 3, .1], 'Wadham Gardens': [-244.7, -1073.1, -40, 2, 0.125] };
let feet = 0;
function spot(k) { const [x, z, yaw, p, f] = SPOTS[k]; feet = f; if (Math.abs(z) > 300) { const go = n => { if (player.x === x && player.z === z) { feet = ground(x, z, 9); if (n && !district?.tileAt(x, z)?.d) setTimeout(go, 150, n - 1); } }; setTimeout(go, 60, 60); } Object.assign(player, { x, z, yaw: THREE.MathUtils.degToRad(yaw), pitch: THREE.MathUtils.degToRad(p) }); }
spot('Street');

let segs = [], hmap = null, trains = []; const H = { x0: -60, z0: -70, s: 4, w: 520, h: 960 };
function heights(mesh) { // where the pavement is, from the model itself
  const c = document.createElement('canvas'); c.width = H.w; c.height = H.h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff';
  mesh.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, i = o.geometry.index;
    for (let a = 0; a < i.count; a += 3) { const v = [i.getX(a), i.getX(a + 1), i.getX(a + 2)]; if (!v.every(k => p.getY(k) > .08 && p.getY(k) < .2)) continue;
      g.beginPath(); v.forEach((k, n) => g[n ? 'lineTo' : 'moveTo']((p.getX(k) - H.x0) * H.s, (p.getZ(k) - H.z0) * H.s)); g.fill(); } });
  hmap = g.getImageData(0, 0, H.w, H.h).data;
}
const street = (x, z) => { const i = Math.floor((x - H.x0) * H.s), j = Math.floor((z - H.z0) * H.s); return hmap && i >= 0 && j >= 0 && i < H.w && j < H.h && hmap[(j * H.w + i) * 4 + 3] > 128 ? .125 : 0; };

let sun = null, line = null, serv = null, stations = [], aboard = null, meta = null; const sound = new Sound(), pool = new Map();
let drive = null, traffic = null, green = null; let floors = [], gates = [], esc = null;
const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
// highest floor within a step's reach, so you can be under the tracks or on the platform above
function ground(x, z, from) { let h = inKeep(x, z) || !district ? street(x, z) : district.ground(x, z, from) ?? 0;
  for (const f of floors) { if (!inside(x, -z, f.p)) continue; let v = f.h ? f.h(x, z) : f.z; if (f.r) { const r = f.r; v = r[r.length - 1][1]; for (let i = 0; i < r.length - 1; i++) if (x <= r[i + 1][0]) { v = r[i][1] + (r[i + 1][1] - r[i][1]) * Math.max(0, (x - r[i][0]) / (r[i + 1][0] - r[i][0])); break; } } if (v <= from + .62 && v > h) h = v; }
  return h; }
async function packed(file) { const j = await (await fetch(file)).json(), q = Uint8Array.from(atob(j.glb.join('')), c => c.charCodeAt(0)); const g = await new GLTFLoader().parseAsync(await new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), ''); if (LITE) { const seen = new Set(); g.scene.traverse(o => { if (o.isMesh) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) { const t = o.material[k]; if (t?.image && !seen.has(t)) { seen.add(t); shrink(t, 512); } } }); } return g; }
async function model() { // the Blender model, stored as text so that shared links can load it too
  const res = await fetch('model.json'), rd = res.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done: end, value } = await rd.read(); if (end) break; parts.push(value); n += value.length; got.world = Math.min(5, n / 385000); bump(); }
  const packed = Uint8Array.from(atob(JSON.parse(await new Blob(parts).text()).glb.join('')), c => c.charCodeAt(0));
  const bin = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return new GLTFLoader().parseAsync(bin, '');
}
const STN = { small: [], big: [] };
async function load() {
  const [glb, bits, sky, light, light2, world] = await Promise.all([
    model(), packed('props.json'),
    later(files.sky), later(files.light), later(files.light2), fetch('world.json').then(r => r.json())]);
  sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace;
  scene.background = sky; scene.backgroundIntensity = 1.3; const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(sky).texture; scene.environmentIntensity = 1.0;
  for (const l of [light, light2]) { l.channel = 1; l.flipY = false; l.anisotropy = 4; } lightMap = light; lightIn = light2;

  sun = new THREE.DirectionalLight(new THREE.Color(1, .93, .82), 5.2); const d = new THREE.Vector3(-.342 * .743, .669, .94 * .743).normalize(), mid = new THREE.Vector3(-2, 0, 30);
  sun.userData.d = d;
  sun.position.copy(mid).addScaledVector(d, 170); sun.target.position.copy(mid); sun.castShadow = true; sun.shadow.mapSize.setScalar(Math.min(LITE ? 1536 : 4096, renderer.capabilities.maxTextureSize));
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 62, bottom: -62, near: 20, far: 330 }); sun.shadow.bias = -.00025; sun.shadow.normalBias = .03; scene.add(sun, sun.target); 

  const byName = {}; bits.scene.children.slice().forEach(o => byName[o.name] = o); glb.scene.children.slice().forEach(o => byName[o.name] = o);
  for (const [n, o] of Object.entries(byName)) o.traverse(q => { if (q.isMesh) { q.material = material(q.material.name, n); q.castShadow = !/glass|glow|sigg|interior/.test(q.material.name) && n !== 'far'; q.receiveShadow = true; } });
  trimFar(byName.far); scene.add(byName.inside, byName.static, byName.far, byName.props); STN.small.push(byName.inside, byName.props); STN.big.push(byName.static, byName.far); heights(byName.static);
  byName.far.traverse(q => { if (q.isMesh) q.castShadow = true; });
  green = new Green({ scene, packed, weather, ground, sun: sun.userData.d, lite: LITE }); await green.load();
  line = new Line(await fetch('line.json').then(r => r.json())); serv = new Service(line); await rolling(byName); 
  for (const c of world.coll) { const open = !Array.isArray(c), p = open ? c.p : c, [lo, hi] = open ? c.z : [-1, 8]; for (let i = 0; i < p.length - (open ? 1 : 0); i++) { const a = p[i], b = p[(i + 1) % p.length]; segs.push([a[0], -a[1], b[0], -b[1], lo, hi]); } }
  const [rooms, marks, bits2] = await Promise.all([interior('./', { weather, lite: LITE }), Decals.load('./', { weather, lite: LITE }), clutter('./', { weather, skip: LITE ? ['pigeon', 'cable_run', 'cafe_table'] : [], loader: n => packed('c_' + n + '.json') })]); scene.add(rooms.group, marks.group, bits2.group); STN.small.push(marks.group, bits2.group); segs.push(...bits2.segs);
  floors = world.floors; segs.push(...FARWALLS.map(w => [...w, -1, 9])); green.trees(world.trees.filter(([x, y]) => keepTree(x, -y)).map(([x, y, s, q]) => [x, -y, s, q])); green.small(segs); { const H = await fetch('tops.json').then(r => r.ok ? r.json() : {}).catch(() => ({})), q = v => Math.round(v * 100); for (const g of segs) { const t = H[q(g[0]) + '_' + q(g[1]) + '_' + q(g[2]) + '_' + q(g[3])]; if (t) g[5] = t / 100; } }
  gates = world.gates.map(([x, y, w]) => flaps(x, -y, w)); esc = world.esc; escalator();
  stationsIn();
  await new Promise(r => { const t = setInterval(() => { if (!pending) { clearInterval(t); r(); } }, 60); });
  scenery(byName); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam);
  // what the shop windows and cars reflect: the street itself
  const rt = new THREE.WebGLCubeRenderTarget(LITE ? 64 : 256, { type: THREE.HalfFloatType, generateMipmaps: true }), cc = new THREE.CubeCamera(.3, 500, rt); cc.position.set(1.5, 2.2, 33); scene.add(cc);
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; cc.update(renderer, scene); renderer.toneMapping = tm; streetEnv = pm.fromCubemap(rt.texture).texture;
  for (const m of Object.values(cache)) if (m.userData.street) { m.envMap = streetEnv; m.needsUpdate = true; }
  opened = performance.now(); go.disabled = false; go.textContent = 'Walk around'; ready = true; traffic = new Street({ scene, packed, weather, world, clock: () => clock }); traffic.lite = LITE; traffic.env = streetEnv; drive = new Drive({ scene, fleet: () => traffic.fleet, segs, ground, sound, traffic: () => online?.cars.length ? traffic.cars.concat(online.cars) : traffic.cars, people: () => mob ? mob.all.filter(N => N.state !== 'gone' && Math.hypot(N.x - player.x, N.z - player.z) < 9) : [], bounds: [-735, 385, -1985, 620] }); traffic.parked = (o, k) => drive.adopt(o, k); me = new Self({ scene, crowd: crowdP, look: () => online?.look ?? 12, segs, ground, cars: wheels }); mover = new Mover({ player, segs, ground, feet: () => feet, setFeet: v => { feet = v; }, cars: wheels, thump: v => sound.thump(v) }); ctl = new Controls({ look: (x, y, k) => look(x, y, k), car: () => car(), horn: () => { sound.horn(); life?.clear(0, true); }, zoom: () => combat?.zoom() }); combat = new Combat({ scene, cam, player, feet: () => feet, mover, segs, ground, lists: wheels, mob: () => mob, online: () => online, sound, car: () => drive?.on, district: () => district, body: () => me?.on ? me.b : null, crime: (...a) => life?.crime(...a), respawn }); combat.money = money; combat.ammo = money.d.mags || [0, 15, 0, 0, 0, 0]; money.d.mags = combat.ammo; combat.hud(); combat.bar(); shop = new Shop({ scene, player, feet: () => feet, drive: () => drive, money, combat, sound, busy: () => !!aboard || !!combat.down }); map = new MiniMap({ roam: () => roam?.E ? roam : null, player, drive: () => drive, jobs: () => jobs, life: () => life, online: () => online, shop: () => shop }); { const q = $('sHelp'); let v = null; try { v = localStorage.getItem('gf-help'); } catch {} q.value = /^[012]$/.test(v) ? v : '2'; combat.level = +q.value; q.onchange = () => { combat.level = +q.value; try { localStorage.setItem('gf-help', q.value); } catch {} }; } { const q = $('sAuto'); try { q.checked = localStorage.getItem('gf-auto') === '1'; } catch {} combat.auto = q.checked; q.onchange = () => { combat.auto = q.checked; try { localStorage.setItem('gf-auto', q.checked ? '1' : '0'); } catch {} }; } drive.ram = (N, v, f, nx, nz) => { if (N.safe || N === jobs?.job?.N) { const s = Math.sign(f[1] * nx - f[0] * nz) || 1; N.kx = f[1] * s * 2; N.kz = -f[0] * s * 2; N.kick = .45; return false; } mob.hit(N, v * 12, N.x - f[0] * Math.sign(drive.on.v), N.z - f[1] * Math.sign(drive.on.v), v * .32, v * .09); { const c = drive.on; c.pv += .3; } life?.crime(player.x, player.z, N.cop ? 3 : N.robber ? 0 : 2, N); return true; }; me.combat = combat; me.arms = ARMS; wheel = new Wheel({ combat, sound }); $('gun').onclick = () => combat.swap(); for (const b of $('guns').children) b.onclick = () => { combat.pick(+b.dataset.i); b.blur(); }; { const q = $('sSwear'); try { q.checked = localStorage.getItem('gf-swear') !== '0'; } catch {} q.onchange = () => { try { localStorage.setItem('gf-swear', q.checked ? '1' : '0'); } catch {} }; }
  online = new Online({ combat, arms: ARMS, scene, cam, crowd: crowdP, fleet: () => traffic.fleet, drive, roam: () => roam?.E ? roam : null, trains: () => now, rail: line.d.rail, clock: () => clock, setClock: v => { clock = v; }, me: meNow, go: meet, say: x => { $('say').textContent = x; $('say').hidden = false; clearTimeout(say.t); say.t = setTimeout(() => $('say').hidden = true, 4500); } }); traffic.load().then(() => { traffic.ready = 1; window.__cars = 1; return roads(); });
  folk().catch(e => console.error(e)).then(() => { window.__folk = 1; if (!LITE) stationNear(line.s, true); });
}
const seen = () => { const d = aboard ? 0 : Math.hypot(player.x, player.z - 30), hi = feet > 20 ? 1.5 : 1, a = (LITE ? 230 : 420) * hi, b = (LITE ? 420 : 950) * hi; for (const o of STN.small) o.visible = d < a; for (const o of STN.big) o.visible = d < b; };
let pending = true; THREE.DefaultLoadingManager.onLoad = () => pending = false; THREE.DefaultLoadingManager.onStart = () => pending = true;
load().catch(e => { console.error(e); go.textContent = 'This could not load. Refresh to try again.'; $('how').textContent = 'What went wrong: ' + (e?.message || e); });

// ---------- moving things ----------
const plain = (c, o = {}) => weather(new THREE.MeshStandardMaterial({ color: new THREE.Color(...c), roughness: .5, ...o }), 'plain');
function flaps(x, z, w) { const m = plain([.36, .03, .025], { roughness: .3 }), g = new THREE.BoxGeometry(w / 2 - .02, .72, .03); g.translate(w / 4 - .01, .62, 0); const a = new THREE.Mesh(g, m), b = new THREE.Mesh(g, m); a.position.set(x, .125, z); b.position.set(x + w, .125, z); b.rotation.y = Math.PI; scene.add(a, b); return { a, b, x: x + w / 2, z, open: 0 }; }
let steps = null;
function escalator() { const n = Math.round((esc.x1 - esc.x0) / .38), g = new THREE.BoxGeometry(.385, .24, esc.y1 - esc.y0 - .03); steps = new THREE.InstancedMesh(g, plain([.16, .165, .17], { metalness: .5, roughness: .45 }), n + 1); steps.frustumCulled = false; steps.receiveShadow = true; scene.add(steps); }
const PAL = { skin: [[.52, .33, .23], [.20, .11, .07], [.62, .42, .31], [.35, .20, .12], [.43, .27, .17]], hair: [[.02, .016, .013], [.10, .06, .03], [.30, .27, .24], [.03, .02, .015]], top: [[.05, .07, .14], [.32, .33, .35], [.36, .06, .06], [.60, .58, .53], [.06, .18, .12], [.50, .34, .08], [.03, .03, .035], [.20, .28, .40]], leg: [[.07, .11, .20], [.03, .03, .035], [.33, .27, .19], [.16, .17, .19]] };
let jet = null, plots = null, tower = null, match = null, map = null, shop = null, wheel = null, combat = null, money = new Money(), jobs = null, life = null, quay = null, ARMS = null; fetch('arms.json').then(r => r.json()).then(j => { ARMS = j; if (me) me.arms = j; if (online) online.arms = j; if (mob) mob.arms = j; }).catch(() => {});
let mover = null, ctl = null; const tallOf = n => !n ? 0 : n.type === 'car' ? Math.min(n.height, n.driver_eye[1] + .3) : n.height; const wheels = () => { if (wheels.t === tick && wheels.l) return wheels.l; const L = [], x = player.x, z = player.z, add = (X, Z, y, h, l, w, H) => { if (Math.abs(X - x) < 16 && Math.abs(Z - z) < 16) L.push({ x: X, z: Z, y, h, L: l, W: w, H }); }; for (const c of drive?.cars || []) if (c !== drive.on) add(c.x, c.z, c.y, c.h, c.L, c.W, tallOf(c.info)); for (const l of [traffic?.cars || [], online?.cars || []]) for (const c of l) if (c.o.visible) add(c.o.position.x, c.o.position.z, c.o.position.y || 0, c.o.rotation.y, c.len, c.wid || 1.86, tallOf(c.info || c.hd?.info) || (c.len > 9 ? 4.4 : c.len > 6 ? 3 : 1.5)); wheels.t = tick; return wheels.l = L; };
let mob = null, me = null, online = null, crowdIn; const crowdP = new Promise(r => crowdIn = r);
const meNow = () => { const c = drive?.on, h = v => Math.round(v * 100) / 100; if (!playing) return null; if (c) return { m: 1, x: h(c.x), y: h(c.y), z: h(c.z), r: h(c.h), v: h(c.v), w: h(c.steer), b: c.brake ? 1 : 0, g: h(c.gp || 0), k: c.kind, c: c.colour }; if (aboard) return { m: 2, x: h(aboard.p[0]), y: 0, z: h(aboard.p[1]), r: h((me?.on ? me.yaw : player.yaw) - now[aboard.k].h), k: aboard.k, q: aboard.sat ? h(aboard.sat.y) : 0 }; return { m: 0, u: combat?.w || 0, n: (combat?.down ? 1 : 0) | (combat?.safe > 0 ? 2 : 0) | (combat?.hot > 0 ? 4 : 0) | (jet?.worn ? 16 : 0) | (jet?.on ? 32 : 0), a: mover.st, o: h(me?.off || 0), i: aiming ? h(player.pitch) : 9, w: h(me?.back ? 1 : 0), x: h(player.x), y: h(feet), z: h(player.z), r: h(me?.on ? me.yaw : player.yaw) }; };
function meet(s) { if (drive?.on) { drive.on.v = 0; drive.leave(player); } aboard = null; if (s.m === 2) { const T = now[s.k]; if (!T) return; aboard = { k: s.k, p: [s.x + (s.x > 0 ? -.8 : .8), 0], h: T.h, from: T.i }; pushIn(aboard.p); carry(); return; } const d = s.m === 1 ? 3.4 : 1.6, a = s.m === 1 ? s.r + Math.PI / 2 : s.r; let best = null; for (const q of s.m === 1 ? [Math.PI / 2, -Math.PI / 2, 0] : [0, Math.PI / 2, -Math.PI / 2, Math.PI]) { const x = s.x - Math.sin(a + q) * d, z = s.z - Math.cos(a + q) * d; if (!drive?.blocked(x, z)) { best = [x, z]; break; } } const [x, z] = best || [s.x, s.z]; player.x = x; player.z = z; feet = s.y; player.yaw = Math.atan2(-(s.x - x), -(s.z - z)); player.pitch = 0; const go = n => { if (player.x === x && player.z === z && n && district && !inKeep(x, z) && !district.tileAt(x, z)?.d) { feet = s.y; setTimeout(go, 100, n - 1); } else if (player.x === x && player.z === z) feet = ground(x, z, s.y + .5); }; setTimeout(go, 60, 60); }
function respawn() { if (drive?.on) { drive.on.v = 0; drive.leave(player); } aboard = null; if (match?.on) { combat.nicked = 0; match.place(); return; } const n = combat.nicked; combat.nicked = 0; spot(n ? 'Station front' : ['Street', 'Shops', 'Greenford Quay', 'Wadham Gardens'].sort((a, b) => Math.hypot(SPOTS[a][0] - player.x, SPOTS[a][1] - player.z) - Math.hypot(SPOTS[b][0] - player.x, SPOTS[b][1] - player.z))[0]); mover.reset(); }
const rand = (a, b) => a + Math.random() * (b - a);
let roam = null;
async function roads() { // needs the mapped district and the vehicles, whichever comes last
  if (roam || !district || !traffic?.fleet || !traffic.ready) return; roam = 1; const [R, P] = await Promise.all(['roads.json', 'parked.json'].map(f => fetch(f).then(r => r.json())));
  roam = new Roam({ roads: R, parked: P, fleet: traffic.fleet, ground, clock: () => clock, player, drive: () => drive, lite: LITE, adopt: (h, k) => drive.adopt(h, k), forget: c => { drive.cars = drive.cars.filter(q => q !== c); } }); traffic.roam = roam; for (const q of PLAN.walks) { let len = 0; for (let i = 1; i < q.length; i++) len += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); for (let i = 0; i < 4; i++) (roam.foot ||= []).push({ p: q, len, e: { w: -2.6, name: 'Greenford Quay' } }); } if (mob) mob.paths = [...roam.E, ...roam.foot]; window.__roam = 1; }
async function folk() { // brings in the people, then gives each somewhere to be
  mob = new Crowd({ lite: LITE, scene, ground, segs, player, feet: () => feet, traffic: () => traffic, trains: () => aboard ? [] : now, clock: () => clock, doors: gaps, car: () => drive?.on }); if (roam?.E) mob.paths = [...roam.E, ...roam.foot || []];
  const crowd = await loadPeople(f => packed(f.replace('.glb', '.json')), 'people.json', { onMaterial: m => weather(m, 'person') }), NAME = { idle: 'idle_a', idle2: 'idle_b' }, S = mob.S, many = LITE ? 8 : 24; mob.arms = ARMS;
  crowdIn(crowd); const body = async i => { const q = await crowd.spawn(i), play = q.play, k = rand(.97, 1.03); q.root.scale.multiplyScalar(k); let act; return { root: q.root, mixer: q.mixer, info: q.info, setLod: n => q.setLod(n), walkSpeed: n => q.walkSpeed(n), play: (n, f) => { act = play(NAME[n] || n, f); if (act && !/walk|turn|down|run|jog/.test(n)) act.time = Math.random() * 4; }, speed: v => { if (act) act.timeScale = v; }, act: () => act }; };
  const plan = [...S.talk.map(a => ['talk', a]), ...S.seat.map(a => ['sit', a]), ...S.stand.map(a => ['stand', a]), ...Array(LITE ? 8 : 24).fill(['walk']), ...Array(LITE ? 4 : 10).fill(['platform'])];
  const order = [...Array(many).keys()].sort((a, b) => a - b || 0).map(i => i); { for (let i = order.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; } if (LITE) { const all = [...Array(24).keys()].sort(() => Math.random() - .5); for (let i = 0; i < many; i++) order[i] = all[i]; } }
  for (let i = 0; i < plan.length; i++) { try { const b = await body(order[i % many]), old = /60s|70|65/.test(b.info.description), ph = !old && Math.random() < .28 && !b.info.carry; const N = mob.add(b, plan[i][0], plan[i][1], { phone: ph, walk: old ? 'walk_c' : ph && Math.random() < .5 ? 'walk_phone' : Math.random() < .5 ? 'walk_a' : 'walk_b', max: old ? rand(.8, 1) : rand(1.15, 1.5) }); if (N.kind === 'platform') N.kind = 'walk'; } catch (e) { console.error(e); } }
  life = new Life({ scene, cam, mob, body, player, feet: () => feet, sound, segs, combat, lite: LITE, known: order.slice(0, many), car: () => drive?.on, aboard: () => aboard, clean: () => !$('sSwear').checked }); { let s = 0, t = 0, k = 0; for (const N of mob.all) if (N.kind === 'sit') N.at2 = quay?.seats[(s++ * 5 + 1) % quay.seats.length]; else if (N.kind === 'talk') N.at2 = PLAN.talk[t++ % PLAN.talk.length]; else if (N.kind === 'stand') N.at2 = PLAN.stand[k++ % PLAN.stand.length]; }life.money = money; jobs = new Jobs({ scene, cam, player, drive: () => drive, roam: () => roam?.E ? roam : null, ground, life, mob, body, known: order.slice(0, many), money, sound, combat, feed: t => combat.feed(t) }); window.__life = life.load().catch(e => console.error(e));
  // people riding the trains: some sitting, some standing by the doors
  if (meta) for (const v of pool.values()) { v.riders = []; const seats = meta.seats.map((s, i) => [s, i]).filter(([, i]) => i % 3 === 0 || i === 7 || i === 10).slice(0, LITE ? 2 : 8), st = [[-25.9, 1.2], [-5.1, .6], [12.4, 1.1]].slice(0, LITE ? 1 : 3);
    for (const [q] of seats) { const b = await body(order[Math.random() * many | 0]); b.play(Math.random() < .5 ? 'sit' : 'sit_phone'); b.root.position.set(q.x, .78 + (q.y - .78 - .45), q.z); b.root.rotation.y = q.z > 0 ? Math.PI / 2 : -Math.PI / 2; v.o.add(b.root); v.riders.push({ b, seat: 1 }); }
    for (const [x, y] of st) { const b = await body(order[Math.random() * many | 0]); b.play(Math.random() < .5 ? 'phone_stand' : 'idle'); b.root.position.set(x, .78, 0); v.o.add(b.root); v.riders.push({ b, yaw: y }); } } }
// ---------- the line to West Ruislip ----------
const TRAIN = { WHITE: [.74, .75, .76], RED: [.42, .018, .02], BLUE: [.03, .06, .26] };
async function rolling(byName) {
  let base = byName.train; meta = await fetch('train_meta.json').then(r => r.ok ? r.json() : null).catch(() => null);
  if (meta) { base = (await packed('train.json')).scene; base.traverse(q => { if (!q.isMesh) return; const m = q.material; if (!m.userData.done) { m.userData.done = 1; m.vertexColors = !!q.geometry.attributes.color; const n = m.name; if (n === 'GLOW') m.emissive?.set(0xffffff), m.emissiveIntensity = 1.6; if (n === 'GLASS') Object.assign(m, { transparent: true, opacity: .26, depthWrite: false, roughness: .04, metalness: 0, side: THREE.DoubleSide }); else weather(m, 'train'); } q.castShadow = !/GLASS|GLOW|SIGNS|LAMP/.test(m.name); q.receiveShadow = true; }); }
  for (let i = 0; i < NT; i++) { const o = i ? base.clone() : base, D = {}; o.traverse(q => { if (/^door_\d|^lamp_/.test(q.name)) D[q.name] = q; }); for (const k in D) D[k].userData.x0 = D[k].position.x; o.visible = false; scene.add(o); pool.set('free' + i, { o, D }); }
}
function scenery(by) {
  // one flat picture of the light tree, for the far ones
  const tree = green.kit.lime.lod1.map(([g, m]) => { const q = g.clone(); q.scale(.72, .72, .72); return [q, m]; }), hi = green.kit.lime.lod0, box = new THREE.Box3(); for (const [g] of tree) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const R = Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z), h = box.max.y, rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-R, R, h, 0, .1, 200); sc.environment = scene.environment; for (const [g, m] of hi) { const q = new THREE.Mesh(g, m); q.scale.setScalar(.72); sc.add(q); }
  const L = sun.clone(); L.castShadow = false; L.intensity = 3.4; L.position.copy(sun.userData.d).multiplyScalar(50); L.target.position.set(0, 0, 0); sc.add(L, L.target); oc.position.set(20, 0, 60); oc.lookAt(0, 0, 0); oc.position.y = 0; const tm = renderer.toneMapping, cc = renderer.getClearAlpha(); renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0x2a3a18, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, oc); renderer.setRenderTarget(null); renderer.toneMapping = tm; renderer.setClearColor(0, cc);
  const g = new THREE.BufferGeometry(), p = [], u = []; for (const a of [0, Math.PI / 3, Math.PI * 2 / 3]) { const c = Math.cos(a) * R, s = Math.sin(a) * R; p.push(-c, 0, -s, c, 0, s, c, h, s, -c, 0, -s, c, h, s, -c, h, -s); u.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const mats = {}, mat = n => mats[n] ||= material(n, 'line'), vmat = weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, side: THREE.DoubleSide, name: 'blocks' }), 'surface');
  fetch('tiles.json').then(r => r.json()).then(T => { tidy(T); const d = new District({ index: T.index, get: (i, j) => Promise.resolve(T[i + '_' + j]) }); district = d; const env = { mat, vmat, tree, treeNear: hi.map(([q, m]) => { const c = q.clone(); c.scale(.72, .72, .72); return [c, m]; }), treeStreet: green.kit.london_plane.lod1, card: line.env.card, weather }; scene.add(underlay(env)); d.lite = LITE; d.build(env); scene.add(d.group); d.fast = true; quay = new Quay({ env, lite: LITE, birches: green.kit.birch_or_maple.lod1 || green.kit.birch_or_maple.lod0, shrub: green.kit.bush?.lod1 || green.kit.bush?.lod0 }); quay.window(g => { const h = (gx, i, x, y, w) => { gx.save(); gx.translate(x, y); const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); icon(svg, i, w); gx.fillStyle = '#e9ebef'; for (const q of svg.querySelectorAll('rect')) { gx.save(); const m = /translate\(([-\d.e]+) ([-\d.e]+)\) rotate\(([-\d.e]+)\)/.exec(q.getAttribute('transform')); gx.translate(+m[1], +m[2]); gx.rotate(m[3] * Math.PI / 180); gx.fillRect(+q.getAttribute('x'), +q.getAttribute('y'), +q.getAttribute('width'), +q.getAttribute('height')); gx.restore(); } gx.restore(); }; h(g, 2, 180, 95, 210); h(g, 3, 500, 90, 300); h(g, 4, 830, 95, 280); h(g, 5, 330, 235, 420); h(g, 1, 760, 235, 120); g.fillStyle = '#ffd23f'; g.font = '600 26px system-ui,sans-serif'; g.textAlign = 'center'; for (const [i, x, y] of [[2, 180, 178], [3, 500, 160], [4, 830, 178], [5, 240, 300]]) g.fillText('£' + PRICE[i].toLocaleString('en-GB'), x, y); }); scene.add(quay.group); segs.push(...quay.segs); floors.push(...quay.floors); plots = new Plots({ scene, mat: env.vmat, segs, lite: LITE }); return traffic?.fleet && roads(); });
  line.build({ mat, vmat, tree, card: { geo: g, mat: new THREE.MeshBasicMaterial({ map: rt.texture, alphaTest: .45, side: THREE.DoubleSide }) }, cross: serv.cross }); scene.add(line.group); line.update(-60, 0, LITE ? 330 : 700); line.fast = true;
}
async function stationsIn() { const L = await fetch('stations.json').then(r => r.ok ? r.json() : null).catch(() => null); if (!L) return;
  for (const q of Array.isArray(L) ? L : Object.values(L)) { const i = line.d.stops.findIndex(s => s.name.toLowerCase().replace(/ /g, '') === (q.file || q.name).toLowerCase().replace(/ |\.glb/g, '')); if (i < 1) continue; const S = line.d.stops[i], T = { ...line.at(S.s) }, W = (x, z) => toWorld(T, x, z);
    for (const f of q.floor) { const P = f.p || f.poly || f.points || f, y = f.y ?? .78; floors.push({ p: P.map(([x, z]) => { const [a, b] = W(x, z); return [a, -b]; }), z: line.d.rail + y }); }
    for (const w of [...q.solids, ...(q.edges || [])]) { const a = W(w[0], w[1]), b = W(w[2], w[3]); segs.push([...a, ...b, 8, 13]); }
    const o = { i, S, T, file: q.file.replace('.glb', '.json'), trees: q.trees || [] }; stations.push(o); } }
async function stationNear(s, all) { for (const o of stations) { const d = Math.abs(o.S.s - s); if (o.g) o.g.visible = d < 1100; else if ((all || d < 2300) && !o.busy) { o.busy = 1; packed(o.file).then(glb => { const g = glb.scene; g.traverse(q => { if (q.isMesh) { q.material = material(q.material.name, 'stn'); q.castShadow = !/glass|glow|signs/.test(q.material.name); q.receiveShadow = true; } }); g.position.set(o.T.x, line.d.rail, o.T.z); g.rotation.y = o.T.h; g.visible = Math.abs(line.s - o.S.s) < 1100; scene.add(o.g = g); }).catch(e => console.error(e)); } } }
const DOORS = () => meta ? meta.doors : null, BODY = 1.31;
let now = [], heard = {};
// where every train is, which ones to draw, and what the player hears
function trainsAt(t, dt = 0) { const ps = line.sOf(player.x, player.z); now = []; for (let k = 0; k < serv.n; k++) now.push(serv.state(k, t));
  const want = now.map(T => [Math.abs(T.s - ps) - (aboard && aboard.k === T.k ? 1e4 : 0), T]).filter(q => q[0] < 760).sort((a, b) => a[0] - b[0]).slice(0, NT).map(q => q[1]), ids = new Set(want.map(T => T.k));
  for (const [k, v] of [...pool]) if (typeof k === 'number' && !ids.has(k)) { pool.delete(k); v.o.visible = false; pool.set('free' + Math.random(), v); }
  for (const T of want) { if (!pool.has(T.k)) { const f = [...pool.keys()].find(k => typeof k === 'string'); const v = pool.get(f); pool.delete(f); pool.set(T.k, v); } const { o, D } = pool.get(T.k); o.visible = aboard?.k === T.k || Math.hypot(T.x - player.x, T.z - player.z) < (LITE ? 300 : 620); slim(pool.get(T.k), feet > 5 || !!aboard || player.x < -900); o.position.set(T.x, line.d.rail, T.z); o.rotation.y = T.h; const close = aboard?.k === T.k || Math.hypot(T.x - player.x, T.z - player.z) < 60; for (const r of pool.get(T.k).riders || []) { const o = r.b.root, sg = T.side === 'L' ? 1 : -1; o.visible = close && (feet > 5 || !!aboard); if (!r.seat && !(aboard?.k === T.k)) { o.position.z = sg * .78; o.rotation.y = sg * r.yaw; } if (close && dt) r.b.mixer.update(dt); } if (meta) { const V = (n, v) => D[n] && (D[n].visible = v), W = !!(T.at ? T.at.west ?? T.west : T.west); V('lamp_head_L', W); V('lamp_tail_R', W); V('lamp_head_R', !W); V('lamp_tail_L', !W); } if (meta) for (const d of meta.doors) { const q = D[d.node]; if (q) q.position.x = q.userData.x0 + (d.side === T.side ? T.doors : 0) * d.slide; } }
  if (dt) hear(want, ps, dt); }
const say = x => { $('say').textContent = x; $('say').hidden = false; clearTimeout(say.t); say.t = setTimeout(() => $('say').hidden = true, 6500); sound.say(x); };
function hear(list, ps, dt) { let best = null, bn = 0; for (const T of list) { const d = Math.max(0, Math.hypot(T.x - player.x, T.z - player.z) - 30), n = aboard?.k === T.k ? 1 : feet > 8 ? 1 / (1 + (d / 26) ** 2) : .25 / (1 + (d / 30) ** 2); if (n * (T.v + 3) > bn) bn = n * (T.v + 3), best = { v: T.v, near: n }; const h = heard[T.k] ||= {}; if (T.at?.doors && n > .1) { const key = T.i + '|' + Math.floor(clock / serv.period); if (h.open !== key && T.since > .8 && T.since < 3) { h.open = key; sound.slide(n); if (aboard?.k !== T.k && n > .5 && T.at.i !== 9) 0; } if (h.beep !== key && T.left < 4.4 && T.left > 2.5) { h.beep = key; sound.beeps(n); } if (h.shut !== key && T.left < 2.7 && T.left > 1) { h.shut = key; sound.slide(n); } } }
  sound.run(dt, { ...(best || { v: 0, near: 0 }), aboard: !!aboard, indoor: feet < 9 && player.x < -9 && player.x > -42 && player.z > -4 && player.z < 28 });
  if (aboard) { const T = now[aboard.k], N = T.next, key = T.i + (T.at ? 'a' : 'b'); if (aboard.said !== key) { if (!T.at && T.since > 5 && N.doors) { aboard.said = key; say(`The next station is ${N.name}.${N.last && N.i === 4 ? ' This train ends there.' : N.last ? ' Change there for the street.' : ''}`); } else if (!T.at && T.since > 5) { aboard.said = key; say('This train is turning round. Stay on and it goes back into the station.'); } else if (T.at?.doors && T.since > 1.6 && aboard.from !== T.i) { aboard.said = key; say(`This is ${T.at.name}. Please mind the gap.`); } else if (T.at?.doors) aboard.said = key; } } }
// doorways: from the platform into the train and back
function doorway(T, lx, lz) { if (T.doors < .75) return null; const sg = T.side === 'L' ? -1 : 1; if (lz * sg < .55 || lz * sg > 2.6) return null; if (!meta) return Math.abs(((lx + 40) % 8) - 4) < .6 ? { x: lx, w: 1.6 } : null; for (const d of gaps()) if (d.side === T.side && Math.abs(lx - d.x) < d.w / 2 + .02) return d; return null; }
const INNER = /^(CEILING|RUBBER|SEAT|POLE|FLOOR|STEEL|GLOW|SIGNS|UNDER)/; function slim(v, up) { if (v.up === up) return; v.up = up; if (!v.inn) { v.inn = []; v.o.traverse(q => { if (q.isMesh && !q.isSkinnedMesh && INNER.test(q.material.name)) { v.inn.push(q); if (LITE) q.castShadow = false; } }); } for (const q of v.inn) q.visible = up; }
let GAPS = null; const gaps = () => GAPS ||= Object.values(meta.doors.reduce((m, d) => { const k = d.node.replace(/_[ab]$/, ''), q = m[k] ||= { side: d.side, xs: [] }; q.xs.push(d.x); q.x = q.xs.reduce((a, b) => a + b) / q.xs.length; q.w = d.width; return m; }, {}));
function pushIn(p) { const R = .25; if (meta) for (const c of meta.solids) for (const b of (Array.isArray(c) ? (Array.isArray(c[0]) ? c : [c]) : c.boxes || [c])) { const [x0, x1, z0, z1] = Array.isArray(b) ? b : [b.x0, b.x1, b.z0, b.z1], cx = Math.max(x0, Math.min(x1, p[0])), cz = Math.max(z0, Math.min(z1, p[1])), dx = p[0] - cx, dz = p[1] - cz, q = dx * dx + dz * dz; if (q > 1e-9 && q < R * R) { const m = Math.sqrt(q); p[0] += dx / m * (R - m); p[1] += dz / m * (R - m); } else if (q <= 1e-9) { const e = [[p[0] - x0 + R, -1, 0], [x1 - p[0] + R, 1, 0], [p[1] - z0 + R, 0, -1], [z1 - p[1] + R, 0, 1]].sort((a, b) => a[0] - b[0])[0]; p[0] += e[1] * e[0]; p[1] += e[2] * e[0]; } } return p; }
function sit() { if (!aboard || !meta) return; if (aboard.sat) { stand(); return; } const p = aboard.p, q = meta.seats.slice().sort((a, b) => Math.hypot(a.x - p[0], a.z - p[1]) - Math.hypot(b.x - p[0], b.z - p[1]))[0]; aboard.sat = q; aboard.p = [q.x, q.z]; player.yaw = now[aboard.k].h + (q.z > 0 ? 0 : Math.PI); player.pitch = 0; }
function stand() { const q = aboard.sat; aboard.sat = null; aboard.p = [q.x, q.z > 0 ? .3 : -.3]; }
function rideStep(dx, dz) { if (aboard.sat) { if (Math.hypot(dx, dz) < .004) return; stand(); } const T = now[aboard.k], c = Math.cos(T.h), s = Math.sin(T.h), p = aboard.p; p[0] += dx * c - dz * s; p[1] += dx * s + dz * c; const sg = T.side === 'L' ? -1 : 1, D = doorway(T, p[0], p[1]);
  if (D && p[1] * sg > .8) { p[0] = Math.max(D.x - D.w / 2 + .22, Math.min(D.x + D.w / 2 - .22, p[0])); if (p[1] * sg > 1.72) { [player.x, player.z] = toWorld(T, p[0], p[1]); aboard = null; return; } }
  else { pushIn(p); p[1] = Math.max(-.98, Math.min(.98, p[1])); p[0] = Math.max(-31, Math.min(31, p[0])); }
  [player.x, player.z] = toWorld(T, p[0], p[1]); }
function boardable() { for (const T of now) { if (T.doors < .75 || Math.abs(T.x - player.x) > 40) continue; const [lx, lz] = toLocal(T, player.x, player.z), D = doorway(T, lx, lz); if (D) return { T, lx, lz, D }; } return null; }
function carry() { if (!aboard) return; const T = now[aboard.k], p = aboard.p; [player.x, player.z] = toWorld(T, p[0], p[1]); player.yaw += T.h - aboard.h; aboard.h = T.h; feet = 10.1; }
function jumpOn(i = 0, west = 1) { clock = serv.due(i, west, clock); const k = serv.dueK; trainsAt(clock); const T = now[k]; aboard = { k, p: [meta ? meta.board?.[0] ?? 8.1 : 4, .1], h: T.h, from: T.i }; pushIn(aboard.p); carry(); player.yaw = T.h + Math.PI / 2; player.pitch = 0; if (meta) sit(); }
function skip() { if (!aboard) return; const T = now[aboard.k]; if (!T.at && T.left > 14) clock += T.left - 12; else if (T.at && T.left > 5) clock += T.left - 4.6; trainsAt(clock); carry(); }
const X4 = new THREE.Matrix4(); let clock = 0;
// the tower and the match need the Quay, the guns and the people, whichever comes last
function extras() { if (!jet && mover && ctl && combat && tower) { jet = new Jet({ player, mover, feet: () => feet, setFeet: v => { feet = v; }, ground, push, sound, combat, match: () => match, inside: () => tower.inside() || (feet < 3 && player.x < -9 && player.x > -42 && player.z > -4 && player.z < 28), say: t => { say2(t); clearTimeout(say.t); say.t = setTimeout(() => $('say').hidden = true, 3000); } }); me.jet = jet; $('jetb').hidden = false; $('jetb').onclick = e => { e.target.blur(); ctl.edge.fly = 1; }; } if (!tower && quay && combat && mover) { tower = new Tower({ scene, mat: quay.env.vmat, player, feet: () => feet, setFeet: v => { feet = v; }, mover: () => mover, segs, floors, sound, combat, busy: () => !!aboard || !!combat.down || !!drive?.on, say: t => { say2(t); clearTimeout(say.t); say.t = setTimeout(() => $('say').hidden = true, 4500); } }); shop.extra = () => tower.spot(); shop.shut = () => match?.on; }
  if (!match && tower && online && life?.ready && district) { match = new Match({ scene, player, feet: () => feet, setFeet: v => { feet = v; }, ground, mover: () => mover, combat, online: () => online, life: () => life, segs, district: () => district, me: () => me, money, sound, jet: () => jet, known: () => LITE ? life.known : [...Array(24).keys()], out: () => { jobs?.job && jobs.end('Match on'); for (const i of ['offer', 'offer2', 'act', 'task']) $(i).hidden = true; if (drive?.on) { drive.on.v = 0; drive.leave(player); } aboard = null; } }); combat.life = () => life; combat.match = online.match = match; combat.covers = () => quay.covers; map.match = () => match; $('match').hidden = false; $('mpmatch').onclick = () => { online.panel(false); match.open(); }; } }
function animate(dt) {
  clock += dt; traffic?.run(dt, player, aboard || drive?.on ? 9 : feet, drive?.on); trainsAt(clock, dt); carry(); line.update(player.x, player.z, LITE ? 330 : fancy ? 700 : 450); if (district && player.x > -900) { district.update(player.x, player.z, LITE ? 330 : fancy ? 700 : 450); district.feed(segs, player.x, player.z); } if (district) district.group.visible = player.x > -1500; if (tick % 20 === 0) { stationNear(line.s); if (ready) seen(); } green?.tick(clock); if (tick % 30 === 0) green?.move(player.x, player.z); if (!match || !jet) extras(); jet?.update(dt, me?.b, scene, !!me?.on); tower?.update(dt); if (!match?.on) { life?.update(dt); if (life?.ready) jobs?.update(dt); } match?.update(dt); { const u = !jobs?.job && !!tower && (feet > 20 || tower.inside()); if (u !== extras.u) document.body.classList.toggle('up', extras.u = u); } { const z = combat?.sc ? Math.min(4, 60 / combat.fov) : 1; if (mob) mob.zoom = z; if (online) online.zoom = z; } if (playing) { map?.update(dt); shop?.update(); } quay?.update(player.x, player.z, LITE ? 330 : fancy ? 700 : 450); plots?.update(player.x, player.z, LITE ? 330 : fancy ? 700 : 450); quay?.mirror(renderer, scene, !!district?.tileAt(-50, -640)?.lod?.[0]); mob?.update(dt, !!aboard && line.s > 400 || player.x < -900 || !!match?.on); me?.update(dt, meS()); online?.tick(dt);
  const n = steps.count, run = esc.x1 - esc.x0, off = (clock * .55 / .38) % 1; for (let i = 0; i < n; i++) { const x = esc.x0 + (i + off) * run / (n - 1) - run / (n - 1), k = Math.max(0, Math.min(1, (x - esc.x0) / run)); steps.setMatrixAt(i, X4.makeTranslation(Math.max(esc.x0 - .1, Math.min(esc.x1 + .1, x)), esc.z0 + (esc.z1 - esc.z0) * k - .115, -(esc.y0 + esc.y1) / 2)); } steps.instanceMatrix.needsUpdate = true;
  for (const g of gates) { let d = feet < 3 ? Math.hypot(player.x - g.x, player.z - g.z) : 9; if (mob?.near(g.x, g.z, 1.7, .125)) d = 0; g.open += ((d < 1.7 ? 1 : 0) - g.open) * Math.min(1, dt * 9); g.a.rotation.y = g.open * 1.5; g.b.rotation.y = Math.PI - g.open * 1.5; }
}

// ---------- walking ----------
const keys = {}, el = renderer.domElement; let playing = false;
const begin = () => { if (!ready) return; playing = true; document.body.classList.add('on-play'); $('start').hidden = true; $('jump').hidden = false; sound.start(); if (TOUCH) { document.body.classList.add('play'); document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } if (invited && online && !online.peer) { online.panel(true); return; } el.requestPointerLock?.()?.catch?.(() => {}); };
go.onclick = begin;
for (const k of Object.keys(SPOTS)) { const b = document.createElement('button'); b.textContent = k; b.onclick = () => { aboard = null; if (drive?.on) { drive.on.v = 0; drive.leave(player); } spot(k); b.blur(); }; $('jump').append(b); }
addEventListener('keydown', e => { keys[e.code] = 1; if (playing && ctl && !e.repeat && !drive?.on) { if (e.code === 'Space') ctl.edge.jump = 1; if (e.code === 'KeyC') ctl.edge.crouch = 1; if (e.code === 'KeyK') ctl.edge.fly = 1; } if (e.repeat) { if (playing && /Arrow|Space/.test(e.code)) e.preventDefault(); return; } if (playing && /Arrow|Space/.test(e.code)) e.preventDefault(); const n = +e.key; if (playing && /^[0-5]$/.test(e.key) && !drive?.on) combat?.pick(n); if (playing && e.code === 'KeyJ') { if (jobs?.job) jobs.end('You stopped working'); else jobs?.start(); } if (playing && e.code === 'KeyR') combat?.reload(); if (playing && e.code === 'KeyZ') combat?.zoom(); if (playing && e.code === 'KeyG' && match) match.open(); if (playing && e.code === 'KeyX' && !drive?.on) combat?.swap(); if (playing && e.code === 'Tab') { e.preventDefault(); if (!drive?.on && !aboard) wheel?.open(); } if (playing && e.code === 'KeyY') life?.answer(1); if (playing && e.code === 'KeyN' && !aboard) life?.answer(0); if (playing && e.code === 'KeyT') jumpOn(); if (playing && e.code === 'KeyN') skip(); if (playing && e.code === 'KeyF') sit(); if (playing && e.code === 'KeyM') mute(); if (playing && e.code === 'KeyP') { e.preventDefault(); online?.panel(true); } if (playing && e.code === 'KeyV' && online?.id) online.mic(!online.stream); if (playing && e.code === 'KeyE') { if (!shop?.go()) car(); } if (playing && e.code === 'KeyL') jobs?.round(); if (playing && e.code === 'KeyB') viewed(); if (playing && e.code === 'KeyH' && drive?.on) { sound.horn(); life?.clear(0, true); } });
const viewed = () => { if (drive?.on) drive.view = 1 - drive.view; else me?.toggle(); };
const mute = () => { sound.set(!sound.on); $('mute').textContent = sound.on ? 'Sound on' : 'Sound off'; };
$('mute').onclick = e => { mute(); e.target.blur(); }; $('board').onclick = e => { jumpOn(); e.target.blur(); }; $('car').onclick = e => { car(true); e.target.blur(); }; $('view').onclick = e => { viewed(); e.target.blur(); }; $('sit').onclick = e => { sit(); e.target.blur(); }; $('skip').onclick = e => { skip(); e.target.blur(); };
addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'Tab' && wheel?.on) wheel.close(); }); addEventListener('blur', () => wheel?.close(false));
// iPhone: no pinch or double-tap zoom in the middle of a fight, and the sound comes back after a call or a locked screen
for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false }); document.addEventListener('visibilitychange', () => { if (!document.hidden && sound.c && sound.c.state !== 'running') sound.c.resume?.().catch(() => {}); }); addEventListener('pointerdown', () => { if (sound.c && sound.c.state !== 'running') sound.c.resume?.().catch(() => {}); });
{ const ios = /iPhone|iPod/.test(navigator.userAgent), app = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches; if (ios && !app && $('ios')) $('ios').hidden = false; } addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
const look = (dx, dy, k) => { if (wheel?.on && !TOUCH) return wheel.nudge(dx, dy); if (ctl) { const s = ctl.sens(aiming) * (combat?.sc ? combat.fov * .021 : 1) * (TOUCH && combat?.over && !combat.lock && !drive?.on ? .55 : 1); dx *= s; dy *= s * (ctl.set.invert ? -1 : 1); if (combat && Math.hypot(dx, dy) > .6) combat.thumb = .12; } if (drive?.on) { drive.idle = 0; drive.look[0] = Math.max(-3, Math.min(3, drive.look[0] - dx * k)); drive.look[1] = Math.max(-.6, Math.min(.5, drive.look[1] - dy * k)); return; } player.yaw -= dx * k; player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - dy * k)); };
el.addEventListener('mousemove', e => { if (playing && (document.pointerLockElement === el || e.buttons)) look(e.movementX, e.movementY, .0022); });
el.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('mouseup', e => { if (e.button === 2 && ctl) ctl.rmb = false; if (e.button === 0 && ctl) ctl.fire = false; }); el.addEventListener('wheel', e => { if (playing && !drive?.on) { e.preventDefault(); if (performance.now() - (T.wh || 0) > 140) { T.wh = performance.now(); if (combat?.sc) combat.zoom(); else combat?.next(e.deltaY > 0 ? 1 : -1); } } }, { passive: false });
el.addEventListener('mousedown', e => { if (playing && e.button === 2 && ctl) ctl.rmb = true; if (playing && e.button === 0 && ctl && document.pointerLockElement === el && !drive?.on) { ctl.fire = true; ctl.edge.fire = 1; } if (playing && document.pointerLockElement !== el) el.requestPointerLock?.()?.catch?.(() => {}); });
const T = {};
el.addEventListener('touchstart', e => { for (const t of e.changedTouches) T[t.identifier] = { x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, move: t.clientX < innerWidth * .45 && !Object.values(T).some(q => q.move) }; if (playing && T[t.identifier].move) ctl?.move(t.clientX, t.clientY, t.clientX, t.clientY); }, { passive: true });
el.addEventListener('touchmove', e => { e.preventDefault(); if (!playing) return; for (const t of e.changedTouches) { const o = T[t.identifier]; if (!o) continue; if (o.move) ctl?.move(t.clientX, t.clientY, o.sx, o.sy); else look(t.clientX - o.x, t.clientY - o.y, .0052); o.x = t.clientX; o.y = t.clientY; } }, { passive: false });
for (const n of ['touchend', 'touchcancel']) el.addEventListener(n, e => { for (const t of e.changedTouches) { if (T[t.identifier]?.move) ctl?.letGo(); delete T[t.identifier]; } });
let jammed = false; const mover_z = () => mover?.act ? null : 1;
function push() { const R = .34; jammed = false;
  for (let k = 0; k < 2; k++) for (const sg of segs) { const [ax, az, bx, bz, lo, hi] = sg; if (feet < lo || feet > hi || (mover?.hi && (sg.edge || (feet > 2.5 && lo < 40)))) continue; const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l ? ((player.x - ax) * dx + (player.z - az) * dz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = player.x - ax - dx * t, ez = player.z - az - dz * t, q = ex * ex + ez * ez; if (q < R * R && q > 1e-9) { const m = Math.sqrt(q); if (k && R - m > .07) jammed = true; player.x += ex / m * (R - m); player.z += ez / m * (R - m); } }
  if (player.x > -900) { player.x = Math.max(-735, Math.min(385, player.x)); player.z = Math.max(-1985, Math.min(620, player.z)); } }
let walking = false, aiming = false, facing = false;
const meS = () => ({ x: player.x, z: player.z, feet, yaw: player.yaw, pitch: player.pitch, T: aboard ? now[aboard.k] : null, p: aboard?.p, sat: aboard?.sat, car: drive?.on, view: drive?.view, play: playing, mv: mover, aim: aiming, face: facing, fov: combat?.fov, go: walking, low: !aboard && !mover?.hi && (!!tower?.inside() || feet > .6 || player.x < -9 && player.x > -42 && player.z > -4 && player.z < 28) });
function step(dt) {
  if (!mover) return; if (ctl.hit('pCar')) car(); if (ctl.hit('pView')) viewed(); if (Math.hypot(player.x - (mover.lx ?? 1e9), player.z - (mover.lz ?? 1e9)) > 3 && !aboard) mover.reset(); mover.lx = player.x; mover.lz = player.z;
  if (drive?.on) { aiming = facing = false; combat?.update(dt, { off: 1 }); if (!drive.on) return; const thr = ctl.gas(keys), st = ctl.steer(keys); drive.step(dt, thr, st, !!(keys.Space || ctl.down.hand || ctl.down.pHand)); mover.vx = mover.vz = 0; ctl.edge = {}; const c = drive.on; player.x = c.x; player.z = c.z; feet = 0; player.y = 1.6; jet?.off(); sound.rev(c.rpm, Math.max(0, thr), c.v); return; }
  const I = ctl.read(keys); I.train = !!aboard; aiming = I.aim && !aboard?.sat; I.aim = aiming; if (ctl.hit('load') || ctl.hit('pLoad')) combat?.reload(); if (ctl.hit('pNext')) combat?.next(); if (ctl.hit('pPrev')) combat?.next(-1); if (combat) { if (combat.down) { I.f = I.r = 0; I.jump = I.crouch = I.sprint = false; I.aim = aiming = false; } const [tr, ed] = ctl.shot(keys, !aboard); combat.update(dt, { trig: tr, edge: ed, aim: aiming, off: !!aboard || !!mover.act, assist: TOUCH || !!ctl.gp }); I.face = facing = combat.w > 0 && combat.hot > 0 && !aiming; } walking = Math.hypot(I.f, I.r) > .02;
  if (jet) { if (ctl.hit('fly') || ctl.hit('pFly')) { if (!aboard && !combat?.down) jet.toggle(); } if (jet.on && (aboard || combat?.down)) jet.stop(); if (jet.on) { const p0 = player.bob; jet.step(dt, I, ctl.rise(keys), ctl.sink(keys)); player.y = feet + mover.eye; mover.lx = player.x; mover.lz = player.z; return; } }
  if (mover.act) { mover.in = I; mover.run(dt); player.y = feet + mover.eye; mover.lx = player.x; mover.lz = player.z; return; }
  const [sx, sz] = mover.plan(dt, I), k = Math.ceil(Math.hypot(sx, sz) / .15) || 1; if (mover.act) return; const up = !aboard && feet > .35 && mover.roof(player.x, player.z, feet) > 0;
  for (let i = 0; i < k; i++) { if (aboard) { rideStep(sx / k, sz / k); continue; } const ox = player.x, oz = player.z; player.x += sx / k; if (mover.solid?.(player.x, player.z, feet)) player.x = ox; player.z += sz / k; if (mover.solid?.(player.x, player.z, feet)) player.z = oz; if (feet > 9.5 && !mover.hi) { const B = boardable(); if (B) { const sg = B.T.side === 'L' ? -1 : 1, x = Math.max(B.D.x - B.D.w / 2 + .22, Math.min(B.D.x + B.D.w / 2 - .22, B.lx)); [player.x, player.z] = toWorld(B.T, x, B.lz); if (B.lz * sg < 1.5) aboard = { k: B.T.k, p: [x, B.lz], h: B.T.h, from: B.T.i }; continue; } } push(); if (!up) { traffic?.push(player, feet); online?.push(player, feet); drive?.push(player, feet); } } if (!aboard) mover.unstick(dt, jammed);
  mover.after(dt, !!aboard); if (walking) player.bob += dt * (3.2 + mover.speed * 1.9);
  if (esc && player.x > esc.x0 && player.x < esc.x1 && -player.z > esc.y0 - .1 && -player.z < esc.y1 + .1 && feet > .2) player.x += .55 * dt;
  if (aboard) feet = 10.1; player.y = feet + (aboard?.sat ? aboard.sat.eye - .78 + .04 : aboard ? 1.6 - (1.68 - mover.eye) : mover.eye) + (mover.air ? 0 : Math.sin(player.bob) * (aboard ? .004 : .016) * Math.min(1, mover.speed)); mover.lx = player.x; mover.lz = player.z;
}
let named = null; const roadName = (x, z) => { if (!roam?.E) return null; let b = 34, n = null; for (const E of roam.E) { if (!E.e.name) continue; for (let i = 1; i < E.p.length; i++) { const [ax, az] = E.p[i - 1], [bx, bz] = E.p[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < b) b = d, n = E.e.name; } } return n || (z < -480 && z > -760 && x > -140 && x < 140 ? 'Greenford Quay' : 'Greenford'); };
const place = (x, z) => feet > 40 && !aboard && onRoof(x, z) ? 'Tillermans roof' : tower?.inside() && feet < 1 ? 'Tillermans' : !aboard && x > -900 && district && !inKeep(x, z) && !(feet > 9 && Math.abs(z) < 12) ? (tick % 20 && named ? named : named = roadName(x, z)) || 'Greenford' : aboard ? (now[aboard.k].at?.doors ? `On the train, at ${now[aboard.k].at.name}` : now[aboard.k].next.doors ? `On the train. Next: ${now[aboard.k].next.name}` : 'On the train, turning round') : x < -900 ? stations.map(o => o.S).concat(line.d.stops).sort((a, b) => Math.abs(a.s - line.s) - Math.abs(b.s - line.s))[0].name + ' platform' : feet > 9 ? 'Platforms' : feet > .6 ? 'Up to the platforms' : x < -14.4 && z > 10.6 && z < 27.8 ? 'Ticket hall' : x < -9 && z < 10.6 && z > -4 ? 'Under the tracks' : z < -24 ? 'North of the bridge' : z < 11 ? 'Under the railway bridge' : z < 36 ? 'Greenford Station' : z < 90 ? 'Oldfield Lane North' : 'Oldfield Lane North, the houses';
const clampN = v => Math.max(-1, Math.min(1, v));
// something in the traffic that has stopped or is crawling, close enough to take
function takeable() { if (!roam?.cars || !player || feet > 1 || aboard) return null; let b = null, bd = 1.9; for (const c of roam.cars) { if (c.v > 3.2 || c.gone) continue; const k = Math.cos(c.h), s = Math.sin(c.h), dx = player.x - c.x, dz = player.z - c.z, d = Math.hypot(Math.max(0, Math.abs(dx * k - dz * s) - c.len / 2), Math.max(0, Math.abs(dx * s + dz * k) - c.wid / 2)); if (d < bd) bd = d, b = c; } return b; }
function take(q) { roam.cars = roam.cars.filter(c => c !== q); traffic.cars = roam.cars; const c = drive.adopt(q.h1, q.kind); c.colour = q.h1.colour; c.taken = 1; jobs?.eject(q); if (life?.near(life.cops, player, 45)) life.crime(player.x, player.z, 1); const T = drive.cars.filter(c => c.taken && c !== drive.on); if (T.length > 7 && !online?.id) { const o = T.sort((a, b) => Math.hypot(b.x - player.x, b.z - player.z) - Math.hypot(a.x - player.x, a.z - player.z))[0]; if (Math.hypot(o.x - player.x, o.z - player.z) > 60) { if (o.hd) traffic.fleet.remove(o.hd); o.vh?.root.removeFromParent(); drive.cars = drive.cars.filter(c => c !== o); } } return c; }
const byMe = () => drive?.near(player, feet) || takeable(), word = c => !c ? '' : /bike|moped/.test(c.kind) ? 'Ride' : c.h1 ? c.bus || c.big ? 'Take it' : 'Take car' : 'Get in';
function car(any) { if (!drive || aboard) return; if (drive.on) { if (drive.leave(player)) feet = ground(player.x, player.z, .3); else say2('Stop the car first'); return; } let c = drive.near(player, feet); if (!c) { const q = takeable(); if (q) c = take(q); } if (!c && any && player.x > -900) { c = drive.cars.filter(q => q.x < 8).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0]; feet = 0; } if (c) { drive.enter(c); if (!car.told) { car.told = 1; say2(TOUCH ? 'Hold Brake, or pull your left thumb back, to reverse' : 'S brakes, then reverses'); clearTimeout(say.t); say.t = setTimeout(() => $('say').hidden = true, 4000); } } }
const say2 = x => { $('say').textContent = x; $('say').hidden = false; clearTimeout(say.t); say.t = setTimeout(() => $('say').hidden = true, 1800); };
let last = performance.now(), slow = 0, tick = 0, fancy = !LITE, where = '';
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000), raw = now - last; last = now; if (!ready) return;
  $('ride').hidden = !playing; if (playing) { ctl.poll(dt); step(dt); $('skip').hidden = $('sit').hidden = !aboard; { const c = drive?.on, n = !c && !aboard && byMe(); if (n) { const t = word(n); if (t !== frame.word) { frame.word = t; $('bCar').textContent = t; } } $('car').hidden = !c && (!!aboard || player.x < -900 || !drive?.cars.length); $('car').textContent = c ? 'Get out' : n ? word(n) + ' (E)' : 'Drive a car'; $('view').hidden = !!aboard?.sat; $('board').hidden = !!c; $('speed').hidden = !c; if (c) $('speed').textContent = (c.v < -.3 ? 'R ' : '') + drive.mph + ' mph'; } ctl.show(c0()); if (drive?.on) { const c = drive.on, back = c.v < .4; if (back !== frame.back) { frame.back = back; $('bBrake').textContent = back ? 'Reverse' : 'Brake'; } } else frame.back = undefined; if (aboard) $('sit').textContent = aboard.sat ? 'Stand up' : 'Sit down'; const w = place(player.x, player.z); if (w !== where) $('where').textContent = where = w; } else if (!reduce) player.yaw += Math.sin(now / 5200) * .00012;
  draw(dt); if (stats.on) stats(raw, now);
  if (playing && raw > (LITE || ratio <= 1 ? 34 : 20) && raw < 400) { if (++slow > 70) { slow = 0; if (ratio > 1) setRatio(Math.max(1, ratio * .8)); else if (fancy) fancy = false; else if (ratio > .65) setRatio(ratio * .85); } } else slow = Math.max(0, slow - .5);
}
// how it is running, for a screenshot: Settings, Show speed
function stats(raw, now) { const s = stats; s.n = (s.n || 0) + 1; s.worst = Math.max(s.worst || 0, raw); s.t0 ||= now; if (now - s.t0 < 1000) return; const f = s.n * 1000 / (now - s.t0); s.L = [...(s.L || []).slice(-29), f]; $('stats').textContent = `${Math.round(f)} fps, average ${Math.round(s.L.reduce((a, b) => a + b) / s.L.length)}, slowest frame ${Math.round(s.worst)} ms, picture ${renderer.domElement.width}×${renderer.domElement.height}, opened in ${(opened / 1000).toFixed(1)} s`; s.n = 0; s.worst = 0; s.t0 = now; }
let opened = 0; { const q = $('sStats'); const set = v => { stats.on = v; $('stats').hidden = !v; stats.t0 = 0; stats.n = 0; }; q.onchange = () => set(q.checked); if (/stats/.test(location.hash)) { q.checked = true; set(true); } }
const c0 = () => drive?.on ? 'car' : aboard ? 'train' : byMe() ? 'foot near' : 'foot';
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
// soft glow round bright things, then a light film grade
const rtc = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(innerWidth, innerHeight, THREE.UnsignedIntType) }), composer = new EffectComposer(renderer, rtc);
composer.setPixelRatio(ratio); composer.setSize(innerWidth, innerHeight); composer.addPass(new RenderPass(scene, cam)); const contact = new ContactPass(cam); composer.addPass(contact); composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .16, .55, 1.05)); composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t;
  void main(){ vec3 c=texture2D(tDiffuse,u).rgb; float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.02); c+=(vec3(.020,.010,-.014))*smoothstep(.3,.9,l)+vec3(-.004,.002,.010)*(1.-smoothstep(0.,.35,l)); c=mix(c,c*c*(3.-2.*c),.10);
  vec2 d=u-.5; c*=1.-dot(d,d)*.34; c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.022; gl_FragColor=vec4(c,1.); }` }); composer.addPass(grade);
const setRatio = r => { ratio = r; renderer.setPixelRatio(r); composer.setPixelRatio(r); };
let eye = .98, sunMode = 0;
function sunAt(follow, x, z) { const c = sun.shadow.camera; if (!follow) { if (sunMode) { sunMode = 0; Object.assign(c, { left: -52, right: 52, top: 62, bottom: -62 }); c.updateProjectionMatrix(); place3(-2, 0, 30); } return; } const m = feet > 14 && !aboard && (feet > 40 || mover?.hi) ? 2 : 1; if (sunMode !== m) { sunMode = m; const r = m === 2 ? 80 : 46; Object.assign(c, { left: -r, right: r, top: r, bottom: -r }); c.updateProjectionMatrix(); } place3(x + (m === 2 ? 14 : 0), m === 2 ? 24 : 9, z); }
const place3 = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.copy(sun.target.position).addScaledVector(sun.userData.d, 170); };
function draw(dt) {
  animate(dt); const x = player.x, z = player.z, away = line.s > 170 || line.s < -100 || Math.abs(z - 20) > 140, want = aboard ? 1.3 : tower?.inside() ? 1.25 : feet < 40 && Math.hypot(x + 40, z + 680) < 90 ? 1.2 : away ? 1.02 : feet > 9 && !mover?.hi ? 1.62 : x < -14.4 && z > 10.6 && z < 27.8 ? 1.25 : x < -9 && x > -42 && z <= 10.6 && z > -4 ? 1.3 : z < 9 && z > -23 ? 1.75 : z <= -23 ? 1.15 : 1.08; eye += (want - eye) * (dt ? Math.min(1, dt * 1.6) : 1); renderer.toneMappingExposure = eye; // eyes adjusting to indoors
  sunAt(away || aboard, x, z); if (++tick % (fancy ? aboard ? 1 : 2 : 5) === 0 || !dt) renderer.shadowMap.needsUpdate = true;
  if (drive?.on) drive.camera(cam, dt); else { drive?.rest(dt || 0, cam); if (me?.on && me.b && playing && !aboard?.sat && !(combat?.sc && !combat.down)) { me.camera(cam, meS(), dt); combat?.view(false); } else { { const F = aiming ? combat?.fov ?? 48 : mover?.sprinting ? 72 : 68; if (Math.abs(cam.fov - F) > .1) { cam.fov += (F - cam.fov) * Math.min(1, (dt || 1) * 12); cam.updateProjectionMatrix(); } } cam.position.set(x, player.y, z); cam.rotation.set(player.pitch, player.yaw, 0, 'YXZ'); if (combat?.sc && me?.b) me.b.root.visible = false; if (combat?.sc) { cam.updateMatrixWorld(); tower?.lean(cam); } combat?.view(playing && !aboard, aiming); } } traffic?.fleet?.update(cam); grade.uniforms.t.value = tick % 61; if (fancy) composer.render(); else renderer.render(scene, cam);
}
requestAnimationFrame(frame);
addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); });
if (location.hostname === 'localhost') Object.assign(window, { __t: { jet: () => jet, tower: () => tower, match: () => match, map: () => map, shop: () => shop, takeable, take, wheel: () => wheel, jobs: () => jobs, money: () => money, combat: () => combat, life: () => life, quay: () => quay, me: () => me, mover: () => mover, ctl: () => ctl, wheels, aiming: () => aiming, play: v => playing = v, online: () => online, player, draw, spot, renderer, scene, cam, SPOTS, train: v => clock = v, clock: () => clock, quiet: dt => { tick++; step(dt); animate(dt); }, calls: () => { renderer.info.autoReset = false; renderer.info.reset(); renderer.shadowMap.needsUpdate = false; renderer.render(scene, cam); const a = { ...renderer.info.render }; renderer.info.reset(); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); const b = { ...renderer.info.render }; renderer.info.autoReset = true; return [a.calls, a.triangles, b.calls, b.triangles]; }, state: () => ({ x: +player.x.toFixed(1), z: +player.z.toFixed(1), feet: +feet.toFixed(2), s: +line.s.toFixed(0), on: aboard && [aboard.k, ...aboard.p.map(v => +v.toFixed(2))], w: place(player.x, player.z) }), serv: () => serv, now: () => now, roam: () => roam, jumpOn, skip, sit, pool, district: () => district, ground, aboard: v => v === undefined ? aboard : (aboard = v), line: () => line, stations: () => stations, meta: () => meta, sunAt, drive: () => drive, car, green: () => green, mob: () => mob, contact, composer, traffic: () => traffic, feet: v => v === undefined ? feet : (feet = v), info: () => renderer.info, ready: () => ready, step, keys, segs } });

addEventListener('webglcontextlost', e => { $('start').hidden = false; $('how').textContent = 'This device ran out of graphics memory. Close other tabs or apps and refresh, or use a computer.'; }, true);
