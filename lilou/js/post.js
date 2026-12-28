// Chaîne HDR : scène (MSAA) -> rayons divins -> bloom multi-échelle -> composition (contours, profondeur, étalonnage)
import * as THREE from 'three';
import { G } from './materials.js';
const VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
const V = v => ({ value: v });
export class Post {
  constructor(r) {
    this.r = r; this.q = { bloom: 5, rays: 1, msaa: 4, scale: 1 }; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    this.bright = pass(`varying vec2 vU;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);vec3 s=texture2D(t,vU+o*px).rgb;if(!(s.r+s.g+s.b<1e4))s=vec3(0.);s=min(s,vec3(12.));c+=s/(1.+max(s.r,max(s.g,s.b)));}c*=.25;c/=max(1.-max(c.r,max(c.g,c.b)),.08);float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.9,l);gl_FragColor=vec4(c,1.);}`, { t: V(null), px: V(new THREE.Vector2()), th: V(.85) });
    this.down = pass(`varying vec2 vU;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,vU).rgb*4.;c+=texture2D(t,vU+px).rgb+texture2D(t,vU-px).rgb+texture2D(t,vU+vec2(px.x,-px.y)).rgb+texture2D(t,vU+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/8.,1.);}`, { t: V(null), px: V(new THREE.Vector2()) });
    this.up = pass(`varying vec2 vU;uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);c+=texture2D(t,vU+vec2(-2.,0.)*px).rgb+texture2D(t,vU+vec2(2.,0.)*px).rgb+texture2D(t,vU+vec2(0.,2.)*px).rgb+texture2D(t,vU+vec2(0.,-2.)*px).rgb;c+=2.*(texture2D(t,vU+px).rgb+texture2D(t,vU-px).rgb+texture2D(t,vU+vec2(px.x,-px.y)).rgb+texture2D(t,vU+vec2(-px.x,px.y)).rgb);gl_FragColor=vec4(c/12.*k+texture2D(b,vU).rgb,1.);}`, { t: V(null), b: V(null), px: V(new THREE.Vector2()), k: V(1) });
    this.rays = pass(`varying vec2 vU;uniform sampler2D t;uniform vec2 sun;uniform float I,asp;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}void main(){vec2 d=(sun-vU)*.052;vec2 p=vU+d*h(gl_FragCoord.xy);vec3 c=vec3(0.);float w=1.;for(int i=0;i<14;i++){c+=min(texture2D(t,p).rgb,vec3(2.5))*w;w*=.92;p+=d;}vec2 q=(sun-vU)*vec2(asp,1.);gl_FragColor=vec4(c/14.*I*exp(-dot(q,q)*.9),1.);}`, { t: V(null), sun: V(new THREE.Vector2()), I: V(0), asp: V(1) });
    this.comp = pass(`varying vec2 vU;uniform sampler2D t,b,r,dT,bl;uniform vec2 px;uniform float uT,uw,bloomI,edge,vig,sat,near,far,hurt,dof,dark,fade,focus,speed;uniform vec3 lift,gain,vigC;
      float ld(vec2 u){float z=texture2D(dT,u).x*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
      vec3 tone(vec3 x){x=max(x,0.);float l=max(x.r,max(x.g,x.b));float k=l<.62?l:.62+.42*(1.-exp(-(l-.62)/.42*.85));vec3 c=x*(k/max(l,1e-4));return mix(c,vec3(k),smoothstep(1.2,5.,l)*.55);}
      void main(){vec2 u=vU;u+=uw*vec2(sin(u.y*17.+uT*1.3),cos(u.x*15.+uT*1.1))*.0011;vec2 cc=u-.5;float sp=speed*dot(cc,cc);vec3 c;if(sp>.002){c=vec3(0.);for(int i=0;i<6;i++)c+=texture2D(t,u-cc*sp*float(i)*.05).rgb;c/=6.;}else c=texture2D(t,u).rgb;
      float z=ld(u);float e=0.;if(edge>.01){vec2 o=px*1.1;float a=ld(u+vec2(o.x,0.)),b2=ld(u-vec2(o.x,0.)),c2=ld(u+vec2(0.,o.y)),d=ld(u-vec2(0.,o.y));float m=max(max(a,b2),max(c2,d));e=smoothstep(.035,.11,(abs(a+b2-2.*z)+abs(c2+d-2.*z))/z)*smoothstep(48.,14.,z)*step(z-.01,m);}c*=1.-e*edge;
      vec3 B=texture2D(bl,u).rgb;if(dof>.01){float f=smoothstep(focus*2.6,focus*8.,z)*dof;c=mix(c,texture2D(b,u).rgb,0.);c=mix(c,B,f*.0);} c+=B*bloomI+texture2D(r,u).rgb;
      c=c*gain*.86+lift;c=tone(c);c=mix(c,c*c*(3.-2.*c),.32);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);float v=smoothstep(.35,1.05,length((u-.5)*vec2(1.15,1.)));c=mix(c,c*vigC,v*vig);c=mix(c,vec3(.9,.12,.2)*(.4+l),hurt*smoothstep(.2,.75,length(u-.5)));c*=1.-fade;
      c=pow(max(c,0.),vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`,
      { t: V(null), b: V(null), r: V(null), dT: V(null), bl: V(null), px: V(new THREE.Vector2()), uT: G.uTime, uw: V(1), bloomI: V(.5), edge: V(.55), vig: V(.6), sat: V(1.12), near: V(.1), far: V(600), hurt: V(0), dof: V(0), dark: V(0), fade: V(0), focus: V(8), speed: V(0), lift: V(new THREE.Vector3()), gain: V(new THREE.Vector3(1, 1, 1)), vigC: V(new THREE.Color('#5a78b0')) });
    // caustiques animées, texture carrelée partagée
    this.causRT = new THREE.WebGLRenderTarget(256, 256, { type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false }); G.uCaus.value = this.causRT.texture;
    this.caus = pass(`varying vec2 vU;uniform float uT;void main(){float T=6.2831853;vec2 p=mod(vU*T,T)-250.;vec2 i=p;float c=1.;float it=.0045;for(int n=0;n<5;n++){float t=uT*.62*(1.-(3.5/float(n+1)));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/it),p.y/(cos(i.y+t)/it)));}c/=5.;c=1.17-pow(c,1.4);float v=pow(abs(c),7.);gl_FragColor=vec4(vec3(clamp(v,0.,1.)),1.);}`, { uT: G.uTime });
    this.sunS = new THREE.Vector3();
  }
  size(w, h, pr) {
    const W = Math.max(2, Math.round(w * pr * this.q.scale)), H = Math.max(2, Math.round(h * pr * this.q.scale)); if (W === this.W && H === this.H && this.ms === this.q.msaa) return; this.W = W; this.H = H; this.ms = this.q.msaa; this.dispose();
    const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: this.q.msaa, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }); this.bl = []; let a = W, b = H;
    for (let i = 0; i < this.q.bloom; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.bl.push([new THREE.WebGLRenderTarget(a, b, o), new THREE.WebGLRenderTarget(a, b, o)]); }
    this.rr = new THREE.WebGLRenderTarget(Math.max(2, W >> 2), Math.max(2, H >> 2), o);
  }
  dispose() { if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); this.rr.dispose(); this.bl.forEach(x => x.forEach(y => y.dispose())); } }
  draw(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  render(scene, cam, o = {}) {
    const r = this.r; this.draw(this.caus, this.causRT); r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    const U = this.bright.uniforms; U.t.value = this.rt.texture; U.px.value.set(.5 / this.W * 2, .5 / this.H * 2); this.draw(this.bright, this.bl[0][0]);
    for (let i = 1; i < this.bl.length; i++) { const s = this.bl[i - 1][0]; this.down.uniforms.t.value = s.texture; this.down.uniforms.px.value.set(1 / s.width, 1 / s.height); this.draw(this.down, this.bl[i][0]); }
    let last = this.bl[this.bl.length - 1][0]; for (let i = this.bl.length - 2; i >= 0; i--) { const u = this.up.uniforms; u.t.value = last.texture; u.b.value = this.bl[i][0].texture; u.px.value.set(.5 / last.width, .5 / last.height); u.k.value = .95; this.draw(this.up, this.bl[i][1]); last = this.bl[i][1]; }
    const s = this.sunS.copy(G.uSunDir.value).multiplyScalar(300).add(cam.position).project(cam), front = G.uSunDir.value.dot(cam.getWorldDirection(new THREE.Vector3())); const ru = this.rays.uniforms; ru.t.value = this.bl[Math.min(1, this.bl.length - 1)][0].texture; ru.sun.value.set(s.x * .5 + .5, s.y * .5 + .5); ru.I.value = this.q.rays * (o.rays ?? .8) * THREE.MathUtils.smoothstep(front, .1, .6); ru.asp.value = this.W / this.H; this.draw(this.rays, this.rr);
    const c = this.comp.uniforms; c.t.value = this.rt.texture; c.b.value = last.texture; c.bl.value = last.texture; c.r.value = this.rr.texture; c.dT.value = this.rt.depthTexture; c.px.value.set(1 / this.W, 1 / this.H); c.near.value = cam.near; c.far.value = cam.far; this.draw(this.comp, null);
  }
}
