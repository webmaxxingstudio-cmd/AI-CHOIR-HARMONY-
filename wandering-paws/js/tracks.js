// Traces de pas, de roues et de skis : 500 marques au sol qui s'effacent.
import * as T from '../vendor/three.module.min.js';
import { shader, INK, COMMON } from './mats.js';
const N = 500, E = new T.Euler(), Q = new T.Quaternion(), M = new T.Matrix4(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color();
export class Tracks {
  constructor(scene) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); this.a = new Float32Array(N * 4); this.b = new Float32Array(N * 4); this.c = new Float32Array(N * 4); this.at = [['A', this.a], ['B', this.b], ['C', this.c]].map(([n, v]) => { const q = new T.InstancedBufferAttribute(v, 4); q.setUsage(T.DynamicDrawUsage); g.setAttribute(n, q); return q; }); this.i = 0; for (let i = 0; i < N; i++) this.c[i * 4 + 3] = -999;
    const m = shader({ transparent: true, depthWrite: false, side: T.DoubleSide, vs: `attribute vec4 A,B,C;varying vec2 q;varying vec4 vC;${COMMON}void main(){q=position.xz;float c=cos(A.w),s=sin(A.w);vec2 r=position.xz*B.xy*.5;vec3 w=vec3(A.x+r.x*c+r.y*s,A.y+.07,A.z-r.x*s+r.y*c);w.y+=dot(vec2(r.x*c+r.y*s,-r.x*s+r.y*c),B.zw);vC=vec4(C.rgb,uTime-C.a);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);gl_Position.z-=.0006*gl_Position.w;}`, fs: `${INK}${COMMON}varying vec2 q;varying vec4 vC;void main(){float a=.55*smoothstep(26.,8.,vC.a)*step(0.,vC.a);vec2 p=abs(q);if(max(p.x,p.y)>.96||length(max(p-.55,0.))>.45||a<.01)discard;oC=vec4(vC.rgb*mix(uShade,uLight,.55),a);oI=vec4(0.);}` });
    this.m = new T.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 3; g.instanceCount = N; scene.add(this.m); this.U = m.uniforms.uTime;
  }
  add(x, y, z, yaw, w, l, col, n) { const i = this.i = (this.i + 1) % N, j = i * 4; this.a.set([x, y, z, yaw], j); this.b.set([w, l, n?.[0] || 0, n?.[1] || 0], j); C.setHex(col); this.c.set([C.r, C.g, C.b, this.U.value], j); this.dirty = true; }
  clear() { for (let i = 0; i < N; i++) this.c[i * 4 + 3] = -999; this.dirty = true; }
  update() { if (this.dirty) { this.dirty = false; for (const q of this.at) q.needsUpdate = true; } }
}
