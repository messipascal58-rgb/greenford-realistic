import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
// Soft dark edges where things meet, worked out from the depth picture. Runs before bloom, on the linear image.
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class ContactPass extends Pass {
  constructor(cam) { super(); this.cam = cam; const U = { d: { value: null }, c: { value: null }, a: { value: null }, pi: { value: new THREE.Matrix4() }, p: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, t: { value: 0 } };
    this.U = U; const head = `precision highp float;varying vec2 u;uniform sampler2D d,c,a;uniform mat4 pi,p;uniform vec2 px;uniform float t;
      vec3 vp(vec2 q){ float z=texture2D(d,q).x; vec4 v=pi*vec4(vec3(q,z)*2.-1.,1.); return v.xyz/v.w; }`;
    this.ao = new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, depthTest: false, depthWrite: false, fragmentShader: head + `
      void main(){ float z=texture2D(d,u).x; if(z>=.99999){gl_FragColor=vec4(1.);return;} vec3 P=vp(u);
        vec3 r1=vp(u+vec2(px.x,0.))-P,r2=P-vp(u-vec2(px.x,0.)),q1=vp(u+vec2(0.,px.y))-P,q2=P-vp(u-vec2(0.,px.y)); vec3 dx=abs(r1.z)<abs(r2.z)?r1:r2,dy=abs(q1.z)<abs(q2.z)?q1:q2; vec3 N=normalize(cross(dx,dy));
        float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), occ=0., occ2=0.; float dist=-P.z, R=.55, R2=1.9; vec2 k=vec2(p[0][0],p[1][1])*.5/dist;
        for(int i=0;i<14;i++){ float f=(float(i)+.5)/14., g=(float(i)+n)*2.399963; float rr=i<7?R*sqrt(f*2.):R2*sqrt((f-.5)*2.); vec2 o=vec2(cos(g),sin(g))*k*rr; o=clamp(o,-.16,.16); vec3 S=vp(u+o)-P; float l2=dot(S,S); float h=max(0.,dot(S,N)-.012*dist*.25-.008)/(sqrt(l2)+1e-4); float w=max(0.,1.-l2/(rr*rr*2.2+.02)); if(i<7)occ+=h*w; else occ2+=h*w; }
        float A=1.-clamp(occ/7.*1.7+occ2/7.*.95,0.,.86); A=mix(A,1.,smoothstep(35.,75.,dist)); gl_FragColor=vec4(A,A,A,1.); }` });
    this.mix = new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, depthTest: false, depthWrite: false, fragmentShader: head + `
      void main(){ float z0=vp(u).z, s=0., w=0.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 q=u+vec2(x,y)*px*2.; float k=exp(-abs(vp(q).z-z0)*9./max(1.,-z0*.12)); s+=texture2D(a,q).r*k; w+=k; } float A=s/w; vec4 C=texture2D(c,u); float l=dot(C.rgb,vec3(.3,.6,.1)); A=mix(A,1.,smoothstep(.7,2.4,l)*.75); vec3 tint=mix(vec3(A*.98,A,A*1.0)*vec3(1.),vec3(1.),A); gl_FragColor=vec4(C.rgb*mix(tint,vec3(A),.85),C.a); }` });
    this.q = new FullScreenQuad(this.ao); this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, depthBuffer: false }); }
  setSize(w, h) { this.rt.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.U.px.value.set(1 / w, 1 / h); }
  render(r, write, read) { const U = this.U; U.d.value = read.depthTexture; U.c.value = read.texture; U.p.value.copy(this.cam.projectionMatrix); U.pi.value.copy(this.cam.projectionMatrixInverse); this.q.material = this.ao; r.setRenderTarget(this.rt); this.q.render(r); U.a.value = this.rt.texture; this.q.material = this.mix; r.setRenderTarget(this.renderToScreen ? null : write); this.q.render(r); }
}
