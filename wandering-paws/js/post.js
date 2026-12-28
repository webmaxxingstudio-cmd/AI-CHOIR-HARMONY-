// Chaîne d'image : scène HDR + tampon d'infos -> encrage, halo, rayons, étalonnage, lissage.
import * as T from '../vendor/three.module.min.js';
import { U } from './mats.js';
const VS = 'out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const P = 'precision highp float;in vec2 v;layout(location=0) out vec4 o;';
const mk = (fs, uniforms, defines = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VS, fragmentShader: P + fs, uniforms, depthTest: false, depthWrite: false, defines });
const SZ = new T.Vector2();
export class Post {
  constructor(renderer) {
    this.r = renderer; this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const px = { value: new T.Vector2() };
    this.fx = { uFlash: { value: 0 }, uDanger: { value: 0 }, uUnder: { value: 0 }, uDof: { value: 0 }, uSpeed: { value: 0 }, uSat: { value: 1.1 }, uInkK: { value: 1 }, uSunS: { value: new T.Vector3(.5, .5, 0) }, uTimeP: U.uTime, uHeatP: U.uHeat, uFocus: { value: 14 }, uFade: { value: 0 }, uIris: { value: 2 } };
    this.mBright = mk(`uniform sampler2D tC,tD;uniform vec2 px;uniform vec3 uSunS;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 e=vec2(i%2,i/2)*2.-1.;c+=min(texture(tC,v+e*px).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));vec3 b=c*smoothstep(1.02,1.5,l);float sky=step(.99999,texture(tD,v).r);float r=length((v-uSunS.xy)*vec2(1.6,1.));o=vec4(b,sky*smoothstep(.55,.0,r)*uSunS.z);}`, { tC: { value: null }, tD: { value: null }, px, uSunS: this.fx.uSunS });
    this.mBlur = mk(`uniform sampler2D tC;uniform vec2 dir;void main(){vec4 c=texture(tC,v)*.227;c+=(texture(tC,v+dir*1.385)+texture(tC,v-dir*1.385))*.316;c+=(texture(tC,v+dir*3.23)+texture(tC,v-dir*3.23))*.0703;o=c;}`, { tC: { value: null }, dir: { value: new T.Vector2() } });
    this.mAO = mk(`uniform sampler2D tD;uniform vec2 px;uniform vec4 uProj;float iz(vec2 u){float d=texture(tD,u).r;return (d*2.-1.-uProj.x)/uProj.y;}void main(){float z0=iz(v),D=1./max(z0,1e-5),ao=0.;if(D<170.){float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283,R=clamp(2.1*z0*uProj.w,.002,.09);for(int i=0;i<9;i++){float a=j+float(i)*2.4,q=(float(i)+.6)/9.;float zz=iz(v+vec2(cos(a),sin(a)*(px.y/px.x))*R*q);float df=D-1./max(zz,1e-5);ao+=smoothstep(.12,.5,df)*smoothstep(3.6,1.2,df);}}o=vec4(ao/9.);}`, { tD: { value: null }, px, uProj: this.proj = { value: new T.Vector4() } });
    this.mInk = mk(`uniform sampler2D tI,tD;uniform vec2 px;uniform vec4 uProj;
 float iz(vec2 u){float d=texture(tD,u).r;return (d*2.-1.-uProj.x)/uProj.y;} // 1/distance, affine en profondeur : un plan donne un laplacien nul
 float nz(vec2 u,vec2 q,float z0){float a=iz(u),b=iz(u+normalize(q/px)*px*1.4);return abs(a-z0)<abs(b-z0)?a:b;}
 vec3 no(vec2 e){e=e*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
 void main(){vec2 u=v;float z0=iz(u),D=1./max(z0,1e-5),e=0.;vec4 I0=texture(tI,u);
  float hpx=1./px.y;float r=clamp(hpx/1080.*mix(2.5,1.05,smoothstep(12.,150.,D)),.75,3.4);
  vec3 n0=no(I0.xy);float wmax=I0.a,znear=z0,l1=0.,l2=0.,d1=0.,d2=0.,ic1=0.,hole=0.; // il faut deux indices concordants : un pixel isolé n'est pas un trait
  for(int i=0;i<4;i++){float a=float(i)*.7854+.2;vec2 q=vec2(cos(a),sin(a))*r*px;float za=nz(u+q,q,z0),zb=nz(u-q,-q,z0);vec4 A=texture(tI,u+q),B=texture(tI,u-q);
   float sl=(za+zb-2.*z0)/max(max(za,zb),z0),l=abs(sl);hole+=step(.035,sl)*step(abs(za-zb),.02*z0);if(l>l1){l2=l1;l1=l;}else l2=max(l2,l);if(za>znear*1.02){znear=za;wmax=A.a;}if(zb>znear*1.02){znear=zb;wmax=B.a;}
   if(A.a>.05&&I0.a>.05){float d=1.-dot(n0,no(A.xy));if(d>d1){d2=d1;d1=d;}else d2=max(d2,d);ic1+=step(.018,abs(A.b-I0.b));}if(B.a>.05&&I0.a>.05){float d=1.-dot(n0,no(B.xy));if(d>d1){d2=d1;d1=d;}else d2=max(d2,d);ic1+=step(.018,abs(B.b-I0.b));}}
  float lap=l2*step(hole,3.5),nd=d2,idd=smoothstep(.7,2.5,ic1);
  float far=1./znear;e=max(smoothstep(.030,.085,lap),max(smoothstep(.40,.80,nd)*.5,idd*mix(.95,.0,smoothstep(70.,240.,far))));e*=wmax*mix(1.,.30,smoothstep(120.,650.,far));
  o=vec4(e);}`, { tI: { value: null }, tD: { value: null }, px, uProj: this.proj });
    const comp = `uniform sampler2D tC,tK,tD,tB1,tB2,tS,tA;uniform vec2 px,pxA;uniform vec4 uProj;uniform vec3 uSunS;uniform float uFlash,uDanger,uUnder,uDof,uSpeed,uSat,uInkK,uTimeP,uHeatP,uFocus,uFade,uIris;
 float iz(vec2 u){float d=texture(tD,u).r;return (d*2.-1.-uProj.x)/uProj.y;}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
 void main(){vec2 u=v;if(uHeatP>.01||uUnder>.01){float k=uUnder*.0035+uHeatP*.0016*smoothstep(.0,.006,iz(v)*0.+.006)*step(iz(v),.02);u+=vec2(sin(v.y*46.+uTimeP*3.),cos(v.x*38.+uTimeP*2.4))*k;}
  float z0=iz(u);float D=1./max(z0,1e-5);vec3 c=texture(tC,u).rgb;
  float e=0.;
  {vec2 q=px*.62;float k=(texture(tK,u+vec2(q.x,q.y)).r+texture(tK,u+vec2(-q.x,q.y)).r+texture(tK,u+vec2(q.x,-q.y)).r+texture(tK,u-q).r)*.25;e=smoothstep(.16,.78,k)*uInkK;} // lissée puis raffermie : le trait est continu et l'image propre
  #if AO
  {vec2 k=pxA*.75;float ao=(texture(tA,u+vec2(k.x,k.y)).r+texture(tA,u+vec2(-k.x,k.y)).r+texture(tA,u+vec2(k.x,-k.y)).r+texture(tA,u-k).r)*.25;c*=mix(vec3(1.),vec3(.66,.60,.84),smoothstep(.10,.62,ao)*.72);}
  #endif
  vec3 ic=mix(vec3(.020,.010,.050),c*vec3(.20,.15,.30),.45);c=mix(c,ic,clamp(e,0.,1.));
  if(uDof>.01){float k=smoothstep(uFocus*1.5,uFocus*3.6,D)*uDof;c=mix(c,texture(tS,u).rgb,k);}
  c+=texture(tB1,u).rgb*.42+texture(tB2,u).rgb*.42;
  #if RAYS
  if(uSunS.z>.01){float s=0.;vec2 dl=(uSunS.xy-u)*.055;vec2 q=u+dl*h(gl_FragCoord.xy);for(int i=0;i<14;i++){s+=texture(tB1,q).a;q+=dl;}s/=14.;c+=vec3(1.,.82,.52)*s*.36*uSunS.z;
   vec2 k=uSunS.xy-.5;float vis=texture(tB1,uSunS.xy).a*uSunS.z;for(int i=0;i<4;i++){vec2 g=.5-k*(.35+float(i)*.42);float rr=length((u-g)*vec2(px.y/px.x,1.));float R2=.018+float(i%3)*.018;c+=vec3(1.,.75-.1*float(i),.4+.15*float(i))*smoothstep(R2,R2-.004,rr)*.045*vis;}}
  #endif
  if(uUnder>.01){vec3 w=vec3(.10,.62,.72);c=mix(c*vec3(.55,.92,.98),w,uUnder*smoothstep(4.,120.,D)*.82+.10);c+=vec3(.5,.9,1.)*pow(max(0.,sin(v.x*9.+v.y*4.+uTimeP*.5)*sin(v.x*15.-uTimeP*.4)),4.)*smoothstep(.2,1.,v.y)*.16;}
  c=mix(c,vec3(1.)-exp(-c*1.02),smoothstep(.78,1.9,max(c.r,max(c.g,c.b))));
  float g=dot(c,vec3(.25,.65,.10));c=mix(vec3(g),c,uSat);c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);
  if(uSpeed>.01){vec2 q=v-.5;float a=atan(q.y,q.x*1.6);float n=h(vec2(floor(a*46.),floor(uTimeP*14.)));float l=step(.90,n)*smoothstep(.44,.72,length(q)+n*.05);c=mix(c,vec3(1.),l*.55*uSpeed);}
  float vg=length((v-.5)*vec2(1.05,1.));c*=1.-smoothstep(.45,.95,vg)*.30;c=mix(c,vec3(.32,.06,.30),smoothstep(.35,.85,vg)*uDanger*.75);
  c+=uFlash*vec3(1.,.98,.92);c+=(h(v+fract(uTimeP))-.5)*.010;
  if(uIris<1.5){float q=length((v-.5)*vec2(px.y/px.x,1.)/vec2(1.));c=mix(c,vec3(.075,.055,.16),smoothstep(uIris-.004,uIris+.004,q));}
  c=mix(c,vec3(.075,.055,.16),uFade);o=vec4(c,dot(c,vec3(.3,.59,.11)));}`,
      cu = { tC: { value: null }, tK: { value: null }, tD: { value: null }, tB1: { value: null }, tB2: { value: null }, tS: { value: null }, tA: { value: null }, pxA: { value: new T.Vector2() }, px, uProj: this.proj, ...this.fx };
    this.comps = [[1, 1], [1, 0], [0, 0]].map(([AO, RAYS]) => mk(comp, cu, { AO, RAYS })); this.comps.forEach(m => m.uniforms = cu); this.mComp = this.comps[0]; // une version par réglage, préparées d'avance
    this.mAA = mk(`uniform sampler2D tC;uniform vec2 px;void main(){vec4 m=texture(tC,v);float a=texture(tC,v+vec2(-1,-1)*px).a,b=texture(tC,v+vec2(1,-1)*px).a,c=texture(tC,v+vec2(-1,1)*px).a,d=texture(tC,v+px).a,M=m.a;float lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));vec3 k=m.rgb;if(hi-lo>.055){vec2 q=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float f=1./(min(abs(q.x),abs(q.y))+max((a+b+c+d)*.03125,.0078));q=clamp(q*f,-8.,8.)*px;vec3 A=.5*(texture(tC,v+q*(1./3.-.5)).rgb+texture(tC,v+q*(2./3.-.5)).rgb),B=A*.5+.25*(texture(tC,v-q*.5).rgb+texture(tC,v+q*.5).rgb);float l=dot(B,vec3(.3,.59,.11));k=(l<lo||l>hi)?A:B;}o=vec4(k,1.);}`, { tC: { value: null }, px });
    // agrandissement net : courbe de Catmull-Rom en cinq lectures, un soupçon de netteté, sans halo
    this.mUp = mk(`uniform sampler2D tC;uniform vec2 sz;void main(){vec2 p=v*sz,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,t0=(c-1.)/sz,t3=(c+2.)/sz,t12=(c+w2/w12)/sz;vec3 m=texture(tC,t12).rgb;vec4 r=vec4(m,1.)*w12.x*w12.y;r+=vec4(texture(tC,vec2(t12.x,t0.y)).rgb,1.)*w12.x*w0.y;r+=vec4(texture(tC,vec2(t0.x,t12.y)).rgb,1.)*w0.x*w12.y;r+=vec4(texture(tC,vec2(t3.x,t12.y)).rgb,1.)*w3.x*w12.y;r+=vec4(texture(tC,vec2(t12.x,t3.y)).rgb,1.)*w12.x*w3.y;vec3 k=r.rgb/r.a;o=vec4(clamp(m+(k-m)*1.25,0.,1.),1.);}`, { tC: { value: null }, sz: { value: new T.Vector2() } });
    this.mp = 3; this.part = 1; this.px = px; this.q = { ink: 1, ao: 1, rays: 1, msaa: 4 };
  }
  setQuality(q) { Object.assign(this.q, q); this.mComp = this.comps[q.ao ? q.rays ? 0 : 1 : 2]; this.size = null; }
  warm() { const s = this.r.getDrawingBufferSize(SZ); this.fit(s.x, s.y); this.r.setRenderTarget(this.l); for (const m of [...this.comps, this.mBright, this.mBlur, this.mAO, this.mInk, this.mAA, this.mUp]) { this.quad.material = m; this.r.compile(this.scene, this.cam); } this.r.setRenderTarget(null); }
  fit(W, H) { const k = Math.min(this.part, Math.sqrt(this.mp * 1e6 / (W * H))); this.up = k < .985; this.resize(this.up ? Math.round(W * k) : W, this.up ? Math.round(H * k) : H); }
  resize(w, h) {
    if (this.size === w + 'x' + h) return; this.size = w + 'x' + h; for (const k of ['a', 'l', 'l2', 'ao', 'ik', 'b1', 'b1b', 'b2', 'b2b', 's']) this[k]?.dispose();
    this.a = new T.WebGLRenderTarget(w, h, { count: 2, type: T.HalfFloatType, samples: this.q.msaa, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.a.textures[1].type = T.UnsignedByteType; this.a.textures[1].minFilter = this.a.textures[1].magFilter = T.NearestFilter;
    this.a.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    this.l = new T.WebGLRenderTarget(w, h, { depthBuffer: false }); this.l2 = new T.WebGLRenderTarget(w, h, { depthBuffer: false }); this.ik = new T.WebGLRenderTarget(w, h, { format: T.RedFormat, depthBuffer: false }); const aw = Math.ceil(w / 2), ah = Math.ceil(h / 2); this.ao = new T.WebGLRenderTarget(aw, ah, { format: T.RedFormat, depthBuffer: false }); this.mComp.uniforms.pxA.value.set(1 / aw, 1 / ah); this.mUp.uniforms.sz.value.set(w, h);
    const s = (k, d) => { this[k] = new T.WebGLRenderTarget(Math.max(4, w / d | 0), Math.max(4, h / d | 0), { type: T.HalfFloatType, depthBuffer: false }); }; s('b1', 4); s('b1b', 4); s('b2', 11); s('b2b', 11); s('s', 4);
    this.px.value.set(1 / w, 1 / h);
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  blur(src, tmp, k = 1) { const u = this.mBlur.uniforms; u.tC.value = src.texture; u.dir.value.set(k / src.width, 0); this.pass(this.mBlur, tmp); u.tC.value = tmp.texture; u.dir.value.set(0, k / src.height); this.pass(this.mBlur, src); }
  render(scene, camera, out = null) {
    const r = this.r, sz = r.getDrawingBufferSize(SZ); this.fit(sz.x, sz.y); sz.set(this.a.width, this.a.height);
    r.setRenderTarget(this.a); r.clear(); r.render(scene, camera);
    const C = this.a.textures[0], I = this.a.textures[1], D = this.a.depthTexture, b = this.mBright.uniforms; b.tC.value = C; b.tD.value = D;
    // position du soleil à l'écran
    const s = U.uSun.value.clone().multiplyScalar(1000).add(camera.position).project(camera), f = new T.Vector3(); camera.getWorldDirection(f); const on = f.dot(U.uSun.value) > 0; this.fx.uSunS.value.set(s.x * .5 + .5, s.y * .5 + .5, on ? (1 - U.uNight.value) * (1 - U.uIndoor.value) * (1 - U.uCloud.value * .6) * T.MathUtils.smoothstep(1.5 - Math.max(Math.abs(s.x), Math.abs(s.y)), 0, .7) : 0);
    this.pass(this.mBright, this.b1); if (this.fx.uDof.value > .01) { const u = this.mBlur.uniforms; u.tC.value = C; u.dir.value.set(2 / sz.x, 0); this.pass(this.mBlur, this.s); this.blur(this.s, this.b1b, 1.3); }
    this.blur(this.b1, this.b1b); { const u = this.mBlur.uniforms; u.tC.value = this.b1.texture; u.dir.value.set(1 / this.b1.width, 0); this.pass(this.mBlur, this.b2); } this.blur(this.b2, this.b2b, 1.4);
    const e = camera.projectionMatrix.elements, c = this.mComp.uniforms; // ndc = -(e10*z + e14)/z  avec z<0 : ndc = -e10 + e14/|z|... 
    c.uProj.value.set(-e[10], e[14], 0, e[5] * .5); if (this.q.ao) { this.mAO.uniforms.tD.value = D; this.pass(this.mAO, this.ao); c.tA.value = this.ao.texture; } c.tC.value = C; { const q = this.mInk.uniforms; q.tI.value = I; q.tD.value = D; this.pass(this.mInk, this.ik); c.tK.value = this.ik.texture; } c.tD.value = D; c.tB1.value = this.b1.texture; c.tB2.value = this.b2.texture; c.tS.value = this.s.texture;
    this.pass(this.mComp, this.l); this.mAA.uniforms.tC.value = this.l.texture; this.pass(this.mAA, this.up ? this.l2 : out); if (this.up) { this.mUp.uniforms.tC.value = this.l2.texture; this.pass(this.mUp, out); } r.setRenderTarget(null);
  }
}
