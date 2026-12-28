// Particules : bulles, éclats, embruns, plancton, lucioles, pétales
import * as THREE from 'three';
import { G, GLSL_COMMON } from './materials.js';
import { rng } from './util.js';
const V = v => ({ value: v });
export const FXT = { bulle: 0, lueur: 1, etoile: 2, goutte: 3, sable: 4, coeur: 5, anneau: 6 };
export class FX {
  constructor(scene, n = 900) {
    this.n = n; this.i = 0; this.P = new Float32Array(n * 3); this.C = new Float32Array(n * 4); this.D = new Float32Array(n * 2); this.p = Array.from({ length: n }, () => ({ l: 0 })); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('c', new THREE.BufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('d', new THREE.BufferAttribute(this.D, 2).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...G, uH: V(900) }, vertexShader: `${GLSL_COMMON} attribute vec4 c;attribute vec2 d;varying vec4 vC;varying float vT;varying float vF;uniform float uH;void main(){vC=c;vT=d.y;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(d.x*uH/max(-p.z,.1),uH*.35);vF=exp(-max(-p.z,0.)*uFogDen*.8)*smoothstep(.25,1.2,-p.z);if(c.a<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader: `${GLSL_COMMON} varying vec4 vC;varying float vT;varying float vF;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float r=length(p);vec3 c=vC.rgb;float a=vC.a*vF;vec4 o=vec4(0.);
      if(vT<.5){float ring=smoothstep(1.,.92,r)*smoothstep(.55,.95,r);float hl=smoothstep(.26,.16,length(p-vec2(-.36,.4)));float h2=smoothstep(.2,.05,length(p-vec2(.42,-.44)))*.5;float b=ring*.75+hl+h2;o=vec4((c*b+uAmbT*.10*smoothstep(1.,.9,r))*a,a*(b*.3+.04*step(r,1.)));}
      else if(vT<1.5){float g=exp(-r*r*4.5)-.011;o=vec4(c*max(g,0.)*a*1.3,0.);}
      else if(vT<2.5){float s=max(0.,1.-abs(p.x)*abs(p.y)*26.-r);float g=exp(-r*r*8.)*.5;o=vec4(c*(s*1.6+g)*a,0.);}
      else if(vT<3.5){float k=smoothstep(1.,.6,r);o=vec4(mix(c,vec3(1.),.4)*k*a,k*a*.7);}
      else if(vT<4.5){float k=smoothstep(1.,.1,r)*(.6+.4*vn(p*2.5+c.xy*9.));o=vec4(c*(uSunCol*.35+uAmbT*.4)*k*a,k*a);}
      else if(vT<5.5){vec2 q=p*vec2(1.15,1.1)+vec2(0.,.15);q.y-=.55*sqrt(abs(q.x))*.8;float k=smoothstep(.62,.55,length(q));o=vec4(mix(c,vec3(1.),smoothstep(.3,.1,length(p-vec2(-.3,.3)))*.8)*k*a,k*a);}
      else{float k=smoothstep(1.,.93,r)*smoothstep(.74,.9,r);o=vec4(c*k*a,k*a*.2);}
      gl_FragColor=o;}` });
    this.pts = new THREE.Points(g, this.m); this.pts.frustumCulled = false; this.pts.renderOrder = 8; scene.add(this.pts); this.R = rng(9);
  }
  emit(t, x, y, z, o = {}) { const p = this.p[this.i], i = this.i; this.i = (this.i + 1) % this.n; const R = this.R, sp = o.sp || 0; p.l = p.L = o.l || 1.5; p.t = FXT[t]; p.x = x + R.n() * (o.r || 0); p.y = y + R.n() * (o.r || 0); p.z = z + R.n() * (o.r || 0); p.vx = (o.vx || 0) + R.n() * sp; p.vy = (o.vy || 0) + R.n() * sp; p.vz = (o.vz || 0) + R.n() * sp; p.s = (o.s || .2) * R.r(.6, 1.35); p.g = o.gr || 0; p.a = o.a ?? 1; p.k = o.k ?? 1.2; p.w = R() * 9; p.grow = o.grow || 0; p.o = !!o.air; const c = o.c || [1, 1, 1]; this.C[i * 4] = c[0]; this.C[i * 4 + 1] = c[1]; this.C[i * 4 + 2] = c[2]; }
  burst(t, pos, n, o) { for (let i = 0; i < n; i++) this.emit(t, pos.x, pos.y, pos.z, o); }
  update(dt, wy) {
    const { P, C, D } = this; for (let i = 0; i < this.n; i++) { const p = this.p[i]; if (p.l <= 0) { C[i * 4 + 3] = 0; continue; } p.l -= dt; const u = p.l / p.L, k = Math.exp(-p.k * dt); p.vx *= k; p.vz *= k; if (p.t === 0) { p.vy = p.vy * k + (1.9 + p.s * 2.5) * (1 - k); p.x += Math.sin(p.w + p.l * 6) * dt * .35; if (p.y > wy && !p.o) p.l = 0; } else if (p.t === 3) p.vy -= 16 * dt; else p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.t === 3 && p.y < wy - .1 && p.vy < 0) p.l = 0; P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; D[i * 2] = p.s * (1 + p.grow * (1 - u)); D[i * 2 + 1] = p.t; C[i * 4 + 3] = p.a * Math.min(1, u * 3) * Math.min(1, (1 - u) * 12 + .15); }
    for (const k of ['position', 'c', 'd']) this.g.attributes[k].needsUpdate = true;
  }
  clear() { this.p.forEach(p => p.l = 0); }
}
/** poussières permanentes autour de la caméra : plancton (eau) + pollen/pétales/lucioles (air) */
export class Motes {
  constructor(scene, n, col, o = {}) {
    const R = rng(o.seed || 3), a = new Float32Array(n * 3), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 3] = R(); a[i * 3 + 1] = R(); a[i * 3 + 2] = R(); b[i * 2] = R(); b[i * 2 + 1] = R(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('d', new THREE.BufferAttribute(b, 2));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.solid ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { ...G, uH: V(900), uC: V(new THREE.Color(col)), uBox: V(o.box || 34), uV: V(new THREE.Vector3(...(o.v || [.15, .1, .05]))), uAir: V(o.air ? 1 : 0), uSz: V(o.size || .05), uTw: V(o.tw || 0), uI: V(o.i || 1), uSol: V(o.solid ? 1 : 0) },
      vertexShader: `${GLSL_COMMON} attribute vec2 d;uniform float uH,uBox,uAir,uSz,uTw,uI;uniform vec3 uV,uFlow;varying float vA;varying float vR;void main(){vec3 q=position*uBox+uV*uTime*(.5+d.x)+uFlow*uTime*(.7+.6*d.y)*(1.-uAir);q+=vec3(sin(uTime*.7+d.x*30.),sin(uTime*.5+d.y*30.),cos(uTime*.6+d.x*50.))*.55;vec3 c=cameraPosition;vec3 w=c+mod(q-c,uBox)-uBox*.5;vec4 p=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*p;float s=uSz*(.5+d.x);gl_PointSize=clamp(s*uH/max(-p.z,.1),1.2,uH*.05);float in_=uAir>.5?smoothstep(.05,.5,w.y-uWaterY):smoothstep(-.05,-.5,w.y-uWaterY);float l=length(w-c);vA=in_*smoothstep(uBox*.5,uBox*.32,l)*smoothstep(.4,1.8,l)*mix(1.,.5+.5*sin(uTime*(1.5+d.y*2.)+d.x*50.),uTw)*uI*(.35+.65*d.y);vR=d.y*6.28+uTime*(d.x-.5)*3.;}`,
      fragmentShader: `uniform vec3 uC;uniform float uSol;varying float vA;varying float vR;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float a;if(uSol>.5){float c=cos(vR),s=sin(vR);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*vec2(1.,1.7);a=smoothstep(1.,.85,length(p));gl_FragColor=vec4(uC*(1.1-.35*p.y),a*min(vA*2.,1.));}else{a=exp(-r*r*4.)-.018;gl_FragColor=vec4(uC*max(a,0.)*vA,1.);}}` });
    this.pts = new THREE.Points(g, this.m); this.pts.frustumCulled = false; this.pts.renderOrder = 7; scene.add(this.pts); this.scene = scene;
  }
  dispose() { this.scene.remove(this.pts); this.pts.geometry.dispose(); this.m.dispose(); }
}
