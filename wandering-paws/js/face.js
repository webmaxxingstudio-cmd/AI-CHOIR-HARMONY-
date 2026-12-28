// Les yeux : une seule surface peinte par la carte graphique. Paupières, joie, clin d'œil, regard et éclats, sans raccord.
import * as T from '../vendor/three.module.min.js';
import { shader, INK, COMMON, LIGHTING, CUT } from './mats.js';
const FS = `${INK}${COMMON}
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 vE,vN,vW;uniform vec3 uFur,uIris,uIris2,uLine;uniform vec2 uK,uGz;uniform float uJoy,uPup,uSpk,uCutK;
${LIGHTING}
float el(vec2 p,vec2 c,vec2 r){float d=length((p-c)/r)-1.,a=fwidth(d);return smoothstep(a,-a,d);}
float star(vec2 p,float r){p=abs(p)/r;float d=pow(p.x,.62)+pow(p.y,.62)-1.,a=fwidth(d)+.02;return smoothstep(a,-a,d);}
void main(){float ink=1.;${CUT}
 vec2 p=vE.xy;float s=vE.z,k=s>0.?uK.x:uK.y,x=p.x*s,ay=fwidth(p.y)+.004;vec3 N=normalize(vN);
 // les deux paupières se rejoignent sur une même courbe : creuse quand l'œil se ferme, bombée quand il rit
 float c=mix(-.36+.34*x*x,.30-.95*x*x,uJoy),yU=mix(1.30,c,k),yL=mix(-1.30,c,mix(smoothstep(.62,1.,k),k,uJoy));
 float op=smoothstep(-ay,ay,yU-p.y)*smoothstep(-ay,ay,p.y-yL);
 vec3 e=mix(vec3(.80,.78,.95),vec3(1.,.995,.985),smoothstep(-.02,-.34,p.y-min(yU,.98)));
 vec2 q=(p-uGz-vec2(-.05*s,-.03))/vec2(.80,.83);float ri=length(q),ar=fwidth(ri);
 vec3 ir=mix(uIris2,uIris,smoothstep(-.62,.30,q.y));ir=mix(ir,uIris2*1.18+.04,el(q,vec2(0.,-.58),vec2(.52,.26)));ir=mix(ir,uIris*.42,smoothstep(.86-ar,.86+ar,ri));ir=mix(ir,uIris*.5,smoothstep(.35,.95,q.y)*.55);
 e=mix(e,ir,smoothstep(1.+ar,1.-ar,ri));e=mix(e,uLine*.75,el(q,vec2(0.,.05),vec2(.54,.60)*uPup));
 vec2 h1=p-uGz*.45-vec2(.27,.38),h2=p-uGz*.45-vec2(-.28,-.36);
 e=mix(e,vec3(1.25),max(mix(el(h1,vec2(0.),vec2(.27,.27)),star(h1,.46),uSpk),mix(el(h2,vec2(0.),vec2(.135,.135)),star(h2,.27),uSpk)));
 float r=length(p),w=mix(.915,.80,smoothstep(-.1,.85,p.y)),aa=fwidth(r)+.004;e=mix(e,uLine,smoothstep(w-aa,w+aa,r));
 float tw=(.055+.075*k)*sqrt(max(0.,1.-x*x*.95)),ln=smoothstep(tw+ay,tw-ay,abs(p.y-yU))*smoothstep(.03,.12,k)*step(abs(x),.99);
 float sh=getShadowMask();vec3 f=cel(uFur,N,vW,sh,6.),g=cel(e,N,vW,sh,0.);g=mix(g,e*uLight,.42);
 vec3 o=mix(mix(f,g,op),cel(uLine,N,vW,sh,0.),ln);oC=vec4(fogged(o,vW,1.),1.);oI=vec4(oct(N),mix(${(((40 * .618 + .37 * .7) % 1) * .86 + .12).toFixed(5)},.55,step(.5,op)),1.);}`;
const VS = `attribute vec3 eye;varying vec3 vE,vN,vW;uniform vec3 uHc;${COMMON}
#include <common>
#include <shadowmap_pars_vertex>
void main(){vE=eye;vec4 worldPosition=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*(position-uHc));vec3 transformedNormal=normalMatrix*normalize(position-uHc);
#include <shadowmap_vertex>
vW=worldPosition.xyz;gl_Position=projectionMatrix*viewMatrix*worldPosition;}`;
const skin = (x, y) => { const e = (X, Y, Z, a, b, c) => { const q = 1 - ((x - X) / a) ** 2 - ((y - Y) / b) ** 2; return q > 0 ? Z - c * Math.sqrt(q) : 0; }; return Math.min(e(0, 3.95, 0, 1.17, .98, 1.02), e(.6 * Math.sign(x), 3.56, -.34, .5, .42, .5)); }; // surface du visage
let geo; const v3 = h => { const c = new T.Color(h); return { value: new T.Vector3(c.r, c.g, c.b) }; };
function eyeGeo([hx, hy, hz], K, EX, EY) { // deux calottes, dans le repère de l'os de la tête
  if (geo) return geo; const pos = [], eye = [], idx = [], R = [.322, .408, .085], nr = 9, na = 26; for (const s of [1, -1]) { const b = pos.length / 3, cx = EX * s; for (let j = 0; j <= nr; j++) for (let i = 0; i < na; i++) { const t = j / nr * Math.PI / 2, a = i / na * Math.PI * 2, x = Math.sin(t) * Math.cos(a), y = Math.sin(t) * Math.sin(a), r = .07 * s, X = x * R[0], Y = y * R[1], px = cx + X * Math.cos(r) - Y * Math.sin(r), py = EY + X * Math.sin(r) + Y * Math.cos(r); pos.push(px * K[3] - hx, py * K[3] + K[1] - hy, (skin(px, py) + .016 - Math.cos(t) * R[2]) * K[3] - hz); eye.push(x, y, s); } for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const A = b + j * na + i, B = b + j * na + (i + 1) % na; idx.push(A, A + na, B, B, A + na, B + na); } }
  geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('eye', new T.Float32BufferAttribute(eye, 3)); geo.setIndex(idx); geo.boundingSphere = new T.Sphere(new T.Vector3(0, 2, 0), 5); geo.userData.keep = 1; return geo;
}
export function makeEyes(head, K, EX, EY, fur, eye) {
  const c = new T.Color(eye), dark = c.clone().multiplyScalar(.62).getHex(), lit = c.clone().multiplyScalar(1.7).getHex(); const m = new T.Mesh(eyeGeo(head, K, EX, EY), shader({ lights: true, side: T.DoubleSide, vs: VS, fs: FS, uniforms: { uFur: v3(fur), uIris: v3(dark), uIris2: v3(lit), uLine: v3(0x2f1a38), uK: { value: new T.Vector2() }, uGz: { value: new T.Vector2() }, uJoy: { value: 0 }, uPup: { value: 1 }, uSpk: { value: 0 }, uCutK: { value: 0 }, uHc: { value: new T.Vector3(-head[0], 3.95 * K[3] + K[1] - head[1], -head[2]) } } })); m.receiveShadow = true; m.castShadow = false; return m;
}
