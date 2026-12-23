// plants.js: wind, light through leaves and baked occlusion for the plant GLBs (three.js r180).
//   const U = plantUniforms(sunDirectionVector3);            // one shared set; every frame: U.time.value = seconds
//   dress(gltf.scene, U);                                    // patches every LEAF / BARK mesh and gives it a matching shadow material
// or by hand:  leafMaterial(material, U);  mesh.customDepthMaterial = material.userData.depth;
// Call it AFTER any other onBeforeCompile patch (weather()): the earlier patch is kept and runs first.
// Vertex colour: R wind weight, G phase per spray, B occlusion. It is never used as a paint colour. instanceColor still tints.
import * as THREE from 'three';

export function plantUniforms(sun = new THREE.Vector3(-.25, .67, .7)) {
  return { time: { value: 0 }, sunDir: { value: sun.clone().normalize() }, wind: { value: 1 }, windDir: { value: new THREE.Vector2(.8, .6) }, glow: { value: 1 } };
}
const SWAY = `
  { vec3 pw=color.rgb; mat4 pmw=modelMatrix;
    #ifdef USE_INSTANCING
      pmw=modelMatrix*instanceMatrix;
    #endif
    vec3 po=pmw[3].xyz; float ph=dot(po.xz,vec2(.37,.23)), pk=pw.r*pw.r, sz=clamp(length(position)*.12+.12,0.,1.);
    float gust=.55+.45*sin(plantTime*.31+po.x*.05+po.z*.04);
    float a=(sin(plantTime*.93+ph+position.y*.10)+.45*sin(plantTime*2.13+ph*1.7+position.x*.35+position.z*.3))*gust;
    float b=sin(plantTime*1.27+ph*2.1+position.y*.14)*gust;
    vec3 pd=vec3(plantWindDir.x*a-plantWindDir.y*b*.5,0.,plantWindDir.y*a+plantWindDir.x*b*.5)*.15*pk*sz; pd.y-=.03*abs(a)*pk*sz;
    transformed+=transpose(mat3(pmw))*pd/max(dot(pmw[1].xyz,pmw[1].xyz),1e-4)*plantWind;
    float fl=smoothstep(.45,1.,pw.r)*plantWind; transformed+=normal*fl*(.018*sin(plantTime*(4.1+2.*pw.g)+pw.g*43.+position.x*5.)+.010*sin(plantTime*9.3+pw.g*91.+position.y*7.))*gust;
  }`;
const HEAD = 'uniform float plantTime;uniform float plantWind;uniform vec2 plantWindDir;\n';
// Leaves are read one mip level sharper than usual, and the cut-off is corrected per level (measured on the atlas) so a far crown covers
// as much sky as a near one: neither thin nor filled in.
const KEEP = `
  { vec4 ps=texture2D(map,vMapUv,-1.); diffuseColor*=ps/max(sampledDiffuseColor,vec4(1e-4)); vec2 pt=vMapUv*vec2(textureSize(map,0)); float pl=max(0.,.5*log2(max(dot(dFdx(pt),dFdx(pt)),dot(dFdy(pt),dFdy(pt))))-1.); diffuseColor.a*=1.-.20*smoothstep(0.,2.5,pl)+.36*smoothstep(2.6,5.,pl); }`;
const share = (s, U) => Object.assign(s.uniforms, { plantTime: U.time, plantSun: U.sunDir, plantWind: U.wind, plantWindDir: U.windDir, plantGlow: U.glow });

function depth(m, U, leaf) {
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leaf ? m.map : null, alphaTest: leaf ? .4 : 0, side: leaf ? THREE.DoubleSide : THREE.FrontSide });
  d.vertexColors = true; d.name = m.name + '_depth';
  d.onBeforeCompile = s => { share(s, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <project_vertex>', SWAY + '\n#include <project_vertex>');
    if (leaf) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>' + KEEP); };
  d.customProgramCacheKey = () => 'plantdepth' + (leaf ? 1 : 0);
  return d;
}

export function leafMaterial(m, U, opts = {}) {
  if (m.userData.plant) return m;
  const leaf = opts.leaf ?? !/bark/i.test(m.name), own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile : null,
    key = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : own ? () => own.toString() : () => '';
  m.vertexColors = true;
  if (leaf) { m.alphaTest = .4; m.side = THREE.DoubleSide; m.transparent = false; m.alphaToCoverage = opts.alphaToCoverage ?? true; }
  m.onBeforeCompile = function (s, r) {
    if (own) own.call(this, s, r); share(s, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlant;' + HEAD)
      .replace('#include <color_vertex>', `
        #if defined(USE_COLOR_ALPHA)
          vColor=vec4(1.);
        #elif defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)
          vColor=vec3(1.);
        #endif
        #ifdef USE_INSTANCING_COLOR
          vColor.xyz*=instanceColor.xyz;
        #endif
        vPlant=color.rgb;
        ${leaf ? `{ vec3 o=modelMatrix[3].xyz;                       // no two plants, and no two sprays, quite the same green
          #ifdef USE_INSTANCING
            o=(modelMatrix*instanceMatrix)[3].xyz;
          #endif
          float h=fract(sin(dot(floor(o.xz*4.),vec2(12.99,78.23)))*43758.5), g=color.g; vColor.rgb*=mix(vec3(.90,.95,.92),vec3(1.12,1.05,.98),h)*(1.+(g-.5)*.26)*mix(vec3(1.),vec3(1.12,1.03,.85),smoothstep(.75,1.,fract(g*7.3))); }` : ''}`)
      .replace('#include <project_vertex>', SWAY + (s.vertexShader.includes('varying vec3 vWP') ? `
        #ifdef USE_INSTANCING
          vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        #endif` : '') + '\n#include <project_vertex>');
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlant;uniform vec3 plantSun;uniform float plantGlow;');
    if (leaf) f = f.replace('#include <map_fragment>', '#include <map_fragment>' + KEEP + `
        vec3 pg=cross(dFdx(vViewPosition),dFdy(vViewPosition)); pg*=1./max(length(pg),1e-12); diffuseColor.a*=smoothstep(.10,.36,abs(dot(pg,normalize(vViewPosition))));   // sprays seen edge-on fade out`)
      // the crown normal always points out of the crown, whichever side of the spray is seen
      .replace('#include <normal_fragment_maps>', `
        { vec3 N=normalize(vNormal); if(dot(pg,vViewPosition)<0.) pg=-pg;
          #ifdef USE_NORMALMAP_TANGENTSPACE
            mat3 pf=getTangentFrame(-vViewPosition,pg,vNormalMapUv); vec3 pn=texture2D(normalMap,vNormalMapUv).xyz*2.-1.; pn.xy*=normalScale;
            N=normalize(N+(pf[0]*pn.x+pf[1]*pn.y)*.75*faceDirection);
          #endif
          normal=N; nonPerturbedNormal=normalize(vNormal); }`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
        { vec3 pl=normalize((viewMatrix*vec4(plantSun,0.)).xyz); float nl=dot(normal,pl), see=max(dot(-geometryViewDir,pl),0.);
          float through=.34*clamp(.45-nl*.75,0.,1.)+.85*pow(see,5.)*clamp(.75-nl*.5,0.,1.);
          reflectedLight.directDiffuse+=directLight.color*RECIPROCAL_PI*diffuseColor.rgb*vec3(1.35,1.45,.55)*through*plantGlow*mix(.5,1.,vPlant.b); }
        #endif`);
    s.fragmentShader = f.replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float pa=vPlant.b; reflectedLight.indirectDiffuse*=pa${leaf ? '*1.25' : ''}; reflectedLight.indirectSpecular*=pa*pa${leaf ? '*.7' : ''}; reflectedLight.directDiffuse*=mix(.62,1.,pa); reflectedLight.directSpecular*=pa${leaf ? '*.45' : ''}; }`);
  };
  m.customProgramCacheKey = function () { return 'plant' + (leaf ? 1 : 0) + key.call(this); };
  m.userData.plant = true; m.userData.depth = depth(m, U, leaf); m.needsUpdate = true;
  return m;
}
const pool = { };   // one LEAF and one BARK material (and one set of textures) for all plants
// opts.before(material): called once on each shared material before it is patched, e.g. m => weather(m, 'plain')
export function dress(root, U, opts = {}) {
  root.traverse(o => { if (!o.isMesh) return; const k = /bark/i.test(o.material.name) ? 'BARK' : 'LEAF', m = o.material;
    if (!pool[k]) { opts.before?.(m); pool[k] = leafMaterial(m, U, opts); }
    if (pool[k] !== m) { for (const t of ['map', 'normalMap']) m[t]?.dispose(); m.dispose(); o.material = pool[k]; }
    o.customDepthMaterial = pool[k].userData.depth; o.castShadow = o.receiveShadow = true; });
  return root;
}
