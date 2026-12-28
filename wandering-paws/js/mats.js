// Matières « encre et aplats » : ombrage cel à deux tons, reflet franc, lumière de bord, et un tampon d'infos pour l'encrage.
import * as T from '../vendor/three.module.min.js';
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
// Un seul objet d'uniformes partagé par tous les shaders.
export const U = {
  uTime: { value: 0 }, uWind: { value: v3(.8, .6, .4) }, uSun: { value: v3(.4, .8, .3) }, uLight: { value: v3(1, 1, 1) }, uShade: { value: v3(.5, .5, .8) },
  uTop: { value: v3(.1, .4, .9) }, uHor: { value: v3(.7, .85, 1) }, uFogC: { value: v3(.7, .85, 1) }, uFogD: { value: .0014 }, uNight: { value: 0 }, uWet: { value: 0 }, uDep: { value: new T.Vector4(1, 1, 1, 0) },
  uHero: { value: v3() }, uVan: { value: new T.Vector4() }, uMount: { value: v3(0, -999, 0) }, uCut: { value: 0 }, uSunCol: { value: v3(1, .9, .7) },
  uLampP: { value: Array.from({ length: 4 }, () => new T.Vector4(0, -999, 0, 1)) }, uLampC: { value: Array.from({ length: 4 }, () => v3()) }, uCloud: { value: .3 }, uHeat: { value: 0 }, uIndoor: { value: 0 }
};
export const INK = 'layout(location=0) out highp vec4 oC;\nlayout(location=1) out highp vec4 oI;\n';
export const CUT = ` if(uCutK>0.&&uCut>0.){vec3 a=cameraPosition,h=uHero+vec3(0,3.,0),d=h-a;float L=length(d);d/=L;float t=dot(vW-a,d);if(t<L-2.2){float r=length(vW-a-d*t);float f=smoothstep(1.8,4.6,r+t*.02);if(t<5.)f=min(f,smoothstep(1.5,5.,length(vW-a)));
   if(f<fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;if(f<.98)ink=0.;}}`; // ce qui cache le héros s'efface en trame
export const COMMON = /* glsl */`
uniform float uTime,uFogD,uNight,uWet,uCut,uCloud,uHeat,uIndoor; uniform vec3 uWind,uSun,uLight,uShade,uTop,uHor,uFogC,uHero,uMount,uSunCol; uniform vec4 uVan,uDep; uniform vec4 uLampP[4]; uniform vec3 uLampC[4];
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+7.13));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.28+vn(p*4.1+3.3)*.14+vn(p*8.3+1.7)*.08;}
float gust(vec2 p){return vn(p*.035-uTime*uWind.xy*.55*(.5+uWind.z))*uWind.z;}
vec2 oct(vec3 n){n=mat3(viewMatrix)*n;n.z=abs(n.z)+.02;n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return e*.5+.5;}
float cloudShade(vec3 p){vec2 q=(p.xz-uSun.xz/max(.2,uSun.y)*p.y)*.0042+uTime*uWind.xy*.012;return 1.-smoothstep(.62-uCloud*.28,.68-uCloud*.28,fb(q))*.8*(1.-uIndoor);}
vec3 fogged(vec3 c,vec3 wp,float k){float d=length(wp-cameraPosition)*uFogD*k;float f=1.-exp(-pow(d,1.45));float g=smoothstep(26.,-4.,wp.y)*smoothstep(60.,420.,length(wp-cameraPosition))*.35*min(1.,uFogD*600.);
 vec3 dir=normalize(wp-cameraPosition);float s=pow(max(0.,dot(dir,uSun)),6.);return mix(c,uFogC+uSunCol*s*.22,clamp(f+g,0.,1.)*(1.-uIndoor));}
`;
export const LIGHTING = /* glsl */`
vec3 cel(vec3 base,vec3 N,vec3 wp,float sh,float mat){
 vec3 V=normalize(cameraPosition-wp);float bk=1.1/(1.+floor(length(cameraPosition-wp)*.03));float br=vn(wp.xz*bk+wp.y*bk*.8)-.5;
 float d=dot(N,uSun)+br*.13; if(mat==3.)d=d*.6+.28;
 float s=min(smoothstep(.02,.075,d),smoothstep(.38,.6,sh)); s*=mix(1.,cloudShade(wp),.85);
 vec3 dark=base*uShade*(.98+.20*N.y);if(mat==6.||mat==8.)dark*=1.16; vec3 lit=base*uLight; vec3 c=mix(dark,lit,s);
 c+=base*uLight*smoothstep(.70,.735,d)*s*.16;
 vec3 R=reflect(-V,N); float sp=max(0.,dot(R,uSun));
 if(mat==1.){float b=smoothstep(.45,.5,R.y+br*.2)*.35+smoothstep(-.1,-.04,R.y)*.1;c=c*.86+uHor*b*.7+uSunCol*smoothstep(.93,.95,sp)*s;}
 if(mat==2.){float b=step(.5,fract((wp.x+wp.y*1.6+wp.z)*.16))*step(fract((wp.x+wp.y*1.6+wp.z)*.16),.72);c=mix(c,uHor*.9,.28+.22*b);c+=uSunCol*smoothstep(.95,.97,sp)*s;}
 if(mat==7.){c+=uHor*smoothstep(.55,.6,R.y)*.13+uSunCol*smoothstep(.955,.97,sp)*s*.8;}
 float rim=1.-max(0.,dot(N,V)); float side=dot(N,uSun)*.5+.5;
 if(mat!=3.)c+=(mix(uHor,uSunCol,.5)*(.25+.75*s))*smoothstep(.70,.76,rim*(.55+.45*side))*(mat==6.||mat==8.?.42:.24)*(1.-uIndoor*.6);
 if(uWet>.01){c*=1.-.22*uWet;c+=uHor*smoothstep(.7,.75,R.y)*.16*uWet*step(.3,N.y);}
 for(int i=0;i<4;i++){vec3 L=uLampP[i].xyz-wp;float r=length(L),a=clamp(1.-r/uLampP[i].w,0.,1.);float w=a*(.35+.65*smoothstep(-.1,.05,dot(N,L/r)));c+=base*uLampC[i]*(smoothstep(.02,.06,w)*.28+smoothstep(.3,.34,w)*.34+smoothstep(.6,.64,w)*.42);}
 return c;}
`;
const VERT = /* glsl */`
attribute vec3 tint;attribute vec4 aux;varying vec3 vC,vN,vW;varying vec4 vA;varying float vH;varying vec3 vL;
${COMMON}
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
uniform float uWave;
void main(){
 vC=tint;vA=aux;vL=position;
 #ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
 #endif
 #include <skinbase_vertex>
 vec3 objectNormal=normal;
 #include <skinnormal_vertex>
 vec3 transformed=position;
 #include <skinning_vertex>
 vec4 worldPosition=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 worldPosition=instanceMatrix*worldPosition;objectNormal=mat3(instanceMatrix)*objectNormal;vH=fract(dot(instanceMatrix[3].xz,vec2(.137,.311)));
 #else
 vH=fract(dot(modelMatrix[3].xyz,vec3(.137,.0,.311)));
 #endif
 #ifdef USE_SKINNING
 vH=.37;
 #endif
 worldPosition=modelMatrix*worldPosition;
 if(aux.y>0.){float g=gust(worldPosition.xz);float w=aux.y;vec2 q=worldPosition.xz;
  worldPosition.xz+=uWind.xy*w*(g*1.1+uWind.z*.25*sin(uTime*1.3+q.x*.12+q.y*.1));worldPosition.y+=w*.22*sin(uTime*(2.4+uWind.z*3.)+q.x*.9+q.y*.7+worldPosition.y)*(.35+uWind.z);
  vec2 e=worldPosition.xz-uHero.xz;float r=length(e);if(r<3.5&&w<.6&&abs(worldPosition.y-uHero.y)<5.)worldPosition.xz+=e/max(r,.2)*(3.5-r)*min(w,.5)*.8;}
 vec3 transformedNormal=normalMatrix*objectNormal;
 #include <shadowmap_vertex>
 vN=normalize(mat3(modelMatrix)*objectNormal);vW=worldPosition.xyz;gl_Position=projectionMatrix*viewMatrix*worldPosition;}
`;
const FRAG = /* glsl */`
${INK}
${COMMON}
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform float uInk,uFogK,uDepK,uCutK,uGlow,uAlpha;uniform vec3 uTint;
varying vec3 vC,vN,vW,vL;varying vec4 vA;varying float vH;
${LIGHTING}
void main(){
 float m=floor(vA.w+.5);vec3 N=normalize(vN);if(m!=3.&&!gl_FrontFacing)N=-N;vec3 b=vC*uTint;float ink=uInk;
${CUT}
 if(m==1.||m==0.)b*=.965+.07*step(.5,vn(vL.xy*vec2(.9,3.)+vL.z*2.));
 if(m==3.){float q=vn(vL.xz*1.05+vL.y*.8+vH*9.),e=fwidth(q)+.012;b*=1.+.13*smoothstep(.60-e,.60+e,q)-.10*smoothstep(.27+e,.27-e,q);}
 if(uDep.w>0.&&uDepK>0.&&m!=5.){float k=smoothstep(.55,.62,N.y+(vn(vW.xz*1.3)-.5)*.35)*step(vn(vW.xz*.7+3.),uDep.w*uDepK);b=mix(b,uDep.xyz,k);}
 float sh=getShadowMask();vec3 c=cel(b,N,vW,sh,m);
 if(m==4.){float n=vA.z*uNight;c=mix(c,b*1.1+vec3(1.,.62,.22)*.9,n);}
 else if(vA.z>0.)c=mix(c,vec3(1.35,.86,.36)*(.85+.15*step(.5,fract(vL.y*.7+vL.x*.2))),uNight*vA.z);
 if(m==5.){c=vC*uTint*(1.15+.7*uNight);ink*=.6;}
 c+=uGlow*vC*.5;
 c=fogged(c,vW,uFogK);
 oC=vec4(c,uAlpha);oI=vec4(oct(N),fract(vA.x*.6180+vH*.7)*.86+.12,ink*uAlpha);if(uAlpha<1.)oI=vec4(0.);}
`;
const LU = () => T.UniformsUtils.clone(T.UniformsLib.lights);
export function shader(o) { // ShaderMaterial relié aux uniformes partagés
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: o.vs.replace(/\battribute\b/g, 'in').replace(/\bvarying\b/g, 'out'), fragmentShader: o.fs.replace(/\bvarying\b/g, 'in'), uniforms: {}, lights: !!o.lights, transparent: !!o.transparent, depthWrite: o.depthWrite ?? !o.transparent, depthTest: o.depthTest ?? true, side: o.side ?? T.FrontSide, defines: o.defines || {}, vertexColors: false });
  m.uniforms = { ...(o.lights ? LU() : {}), ...U, ...(o.uniforms || {}) }; if (o.additive) { m.blending = T.CustomBlending; m.blendSrc = T.SrcAlphaFactor; m.blendDst = T.OneFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor; } return m;
}
export function inkMat(o = {}) {
  return shader({ vs: VERT, fs: FRAG, lights: true, side: o.side, transparent: o.alpha < 1, uniforms: { uInk: { value: o.ink ?? 1 }, uFogK: { value: o.fog ?? 1 }, uDepK: { value: o.dep ?? 1 }, uCutK: { value: o.cut ? 1 : 0 }, uGlow: { value: 0 }, uAlpha: { value: o.alpha ?? 1 }, uTint: { value: new T.Vector3(1, 1, 1) }, uWave: { value: 0 } } });
}
export const mats = {
  solid: inkMat(), cut: inkMat({ cut: 1 }), leaf: inkMat({ cut: 1, side: T.DoubleSide, ink: .8 }), body: inkMat({ dep: .0 }), folk: inkMat({ dep: 0, cut: 1 }), van: inkMat({ dep: .55, cut: 0 }), far: inkMat({ fog: .42, ink: .55, dep: 0 }), clean: inkMat({ dep: 0 })
};

// ---------- Sol ----------
const GROUND = /* glsl */`
uniform sampler2D tMap,tH;uniform vec3 pG,pG2,pG3,pDirt,pRock,pRock2,pRoad,pLine,pShore,pAsph;uniform float uKind;
vec4 mapAt(vec2 p){return texture(tMap,(p+vec2(640.,545.))/vec2(1280.,1090.)*vec2(512.,436.)/vec2(513.,437.)+.5/vec2(513.,437.))*vec4(40.);}
vec3 meadow(vec2 p){float a=fb(p*.021),b=vn(p*.13+a*3.);float t=smoothstep(.47,.50,a+(b-.5)*.10);vec3 c=mix(pG,pG2,t*.75);
 float s=vn(p*vec2(.55,.16)+vec2(0,a*6.));c=mix(c,pG3,smoothstep(.77,.80,s)*(1.-t)*.55);c=mix(c,pG2*.92,smoothstep(.80,.83,vn(p*vec2(.18,.62)+9.))*.5);return c;}
`;
export function terrainMat(world, tex) {
  const p = world.def.pal, c = h => { const k = new T.Color(h); return { value: v3(k.r, k.g, k.b) }; };
  const pu = world.palU = { tMap: { value: tex.map }, tH: { value: tex.h }, pG: c(p.ground), pG2: c(p.ground2), pG3: c(p.ground3), pDirt: c(p.dirt), pRock: c(p.rock), pRock2: c(p.rock2), pRoad: c(p.road), pLine: c(p.roadLine), pShore: c(p.shore), pAsph: c(p.asphalt), uKind: { value: { prairie: 0, desert: 1, neige: 2, tropiques: 3 }[world.def.style] } };
  return shader({
    lights: true, uniforms: pu,
    vs: `varying vec3 vW,vN;${COMMON}\n#include <common>\n#include <shadowmap_pars_vertex>\nvoid main(){vec4 worldPosition=modelMatrix*vec4(position,1.);vec3 transformedNormal=normalMatrix*normal;\n#include <shadowmap_vertex>\nvW=worldPosition.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*worldPosition;}`,
    fs: `${INK}${COMMON}\n#include <common>\n#include <packing>\n#include <lights_pars_begin>\n#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>\nvarying vec3 vW,vN;${GROUND}${LIGHTING}
 float paw(vec2 p){float d=length(p*vec2(1.,1.25)-vec2(0.,-.12))-.30;d=min(d,length(p-vec2(-.36,.26))-.13);d=min(d,length(p-vec2(-.13,.45))-.14);d=min(d,length(p-vec2(.13,.45))-.14);return min(d,length(p-vec2(.36,.26))-.13);}
 void main(){vec3 N=normalize(vN);vec2 p=vW.xz;vec4 M=mapAt(p);float dist=length(vW-cameraPosition),far=smoothstep(60.,190.,dist);float n1=vn(p*.35),n2=vn(p*1.3);
  vec3 c=meadow(p);
  if(uKind==1.){float r=sin((p.x*.55+p.y*1.0+fb(p*.03)*26.)*1.35-uTime*.12);c=mix(c,pG2,smoothstep(.72,.86,r)*.42*(1.-far));}
  if(uKind==2.){c=mix(c,pG2,smoothstep(.6,.64,vn(p*vec2(.05,.17)+3.))*.35);}
  float sl=1.-N.y;
  // chemins de terre, places, rivages
  float edge=(n1-.5)*3.6+(n2-.5)*1.4;float ew=fwidth(edge)+fwidth(M.y)+.012;float path=1.-smoothstep(3.9-ew,3.9+ew,M.y+edge);float plaza=1.-smoothstep(.9-ew,.9+ew,M.z+edge*.55);
  vec3 dirt=mix(pDirt,pDirt*1.16,smoothstep(.5,.54,vn(p*.42)));dirt=mix(dirt,pDirt*.80,smoothstep(.78,.81,vn(p*1.9)));c=mix(c,pG2*.88,(1.-smoothstep(4.75-ew,4.75+ew,M.y+edge))*.75);c=mix(c,dirt,path);
  float sh0=smoothstep(3.0,2.6,vW.y+(n1-.5)*2.4);vec3 sand=mix(pShore,pShore*.93,smoothstep(.62,.66,vn(p*.22)));sand=mix(sand,pShore*.86,smoothstep(.80,.83,vn(p*2.3)));c=mix(c,sand,sh0);
  float wl=.35+sin(uTime*.7+n1*5.)*.22;c=mix(c,c*vec3(.70,.70,.80),smoothstep(wl+.10,wl,vW.y));
  // roche en strates
  float rk=smoothstep(.235,.26,sl+(n1-.5)*.11)*(1.-path*.7);if(rk>0.){float st=vW.y*.42+vn(p*.06)*3.2+n1*.7;vec3 r=mix(pRock,pRock2,step(.55,fract(st))*.55);r=mix(r,pRock*1.22,step(.93,fract(st)));r=mix(r,pRock2*.85,smoothstep(.74,.77,vn(vec2(p.x+p.y,vW.y*2.2)*.42)));c=mix(c,r,rk);}
  // route et place : dalles taillées
  float rw=1.-smoothstep(10.4,11.0,M.x+edge*.30);float stone=max(rw,plaza);float ink=.6;
  if(stone>0.){float S=rw>.5?3.1:3.9;vec2 q=p/S,i=floor(q),f=fract(q);float d1=9.,d2=9.;vec2 id=vec2(0.),ce=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=.5+(h22(i+g)-.5)*.62,r=g+o-f;float d=max(abs(r.x),abs(r.y))*.62+length(r)*.42;if(d<d1){d2=d1;d1=d;id=i+g;ce=r;}else if(d<d2)d2=d;}
   float e=d2-d1,aa=clamp(fwidth(e)*1.2,.015,.3),h=h21(id+3.7);vec3 r=pRoad*(.88+.22*h);r=mix(r,pRoad*vec3(.86,.84,.98),step(.72,h21(id+9.)));r=mix(r,pRoad*1.18,smoothstep(.24,.27,e)*step(.0,ce.x+ce.y+.05)*.5*(1.-far));
   if(h21(id+5.1)<.022){float an=h*6.28;vec2 k=mat2(cos(an),-sin(an),sin(an),cos(an))*ce*2.6;float pw=paw(k),pe=fwidth(pw)+.01;r=mix(r,pRoad*.84,smoothstep(pe,-pe,pw));}
   r=mix(pLine,r,mix(smoothstep(.05,.05+aa+.03,e),.82,far));float bn=vn(p*.28+20.)+(n2-.5)*.10+smoothstep(7.,11.,M.x)*.36*rw,be=fwidth(bn)+.008;if(uKind>0.5)r=mix(r,uKind==1.?pG:uKind==2.?pG:pShore,smoothstep(.63-be,.63+be,bn)*rw);
   c=mix(c,r,stone);
   // vraie route : bitume, rives peintes, bordures de dalles
   float as=1.-smoothstep(8.95,9.10,M.x);if(as>0.){vec3 t=pAsph*(.95+.10*smoothstep(.50,.53,vn(p*.17+30.)));t=mix(t,pAsph*.86,smoothstep(.70,.72,vn(p*vec2(.33,.29)+60.))*.8);t=mix(t,pAsph*1.13,step(.90,h21(floor(p*2.6)))*.55*(1.-far));
    float ck=abs(vn(p*.30+80.)-.5);t=mix(t,pAsph*.68,smoothstep(.012,.004,ck)*step(.55,vn(p*.09+12.))*(1.-far));t=mix(t,pAsph*.90,smoothstep(1.3,.6,abs(M.x-3.9))*.6);
    float ln=smoothstep(7.55,7.65,M.x)*(1.-smoothstep(8.05,8.15,M.x))*step(.20,vn(p*1.1+50.));t=mix(t,vec3(1.,.95,.82),ln*.92);
    if(uKind>.5)t=mix(t,uKind==3.?pShore:pG,smoothstep(.66,.70,vn(p*.21+20.)+smoothstep(5.,9.,M.x)*.22)*.8);c=mix(c,t,as);ink=mix(ink,.35,as);}
   c=mix(c,pLine*.62,(smoothstep(8.95,9.05,M.x)*(1.-smoothstep(9.25,9.35,M.x))+smoothstep(10.3,10.5,M.x+edge*.3)*(1.-smoothstep(10.8,11.,M.x+edge*.3)))*rw*(1.-far*.5));}
  float wetA=uWet*smoothstep(.55,.60,vn(p*.11+4.))*step(sl,.03);
  float sh=getShadowMask();
  // ombre de contact sous le van et le héros
  vec2 vq=p-uVan.xy;float ca=cos(uVan.z),sa=sin(uVan.z);vq=vec2(vq.x*ca-vq.y*sa,vq.x*sa+vq.y*ca);float cv=smoothstep(1.12,.9,length(pow(abs(vq/vec2(5.4,10.4)),vec2(4.))))*step(abs(vW.y-uVan.w),4.);c*=1.-.38*cv;
  c*=1.-.34*smoothstep(1.5,1.1,length(p-uHero.xz))*smoothstep(14.,0.,uHero.y-vW.y);
  c=cel(c,N,vW,sh,0.);
  if(wetA>0.){vec3 R=reflect(normalize(vW-cameraPosition),vec3(0,1,0));float ring=0.;vec2 g=p*.5,gi=floor(g);float t=fract(uTime*1.4+h21(gi));ring=smoothstep(.06,.0,abs(length(fract(g)-.5)-t*.45))*(1.-t);c=mix(c,mix(uHor,uTop,clamp(R.y,0.,1.))*.75+ring*.4,wetA*.75);}
  if(uKind==2.){vec3 V=normalize(cameraPosition-vW);float g=h21(floor(p*5.));c+=step(.985,g)*smoothstep(.55,1.,fract(g*91.+dot(V,vec3(3.,5.,2.))*3.))*.9*(1.-far)*uLight*step(rk,.1);}
  if(vW.y<0.){float ca2=pow(1.-abs(vn(p*.45+uTime*.35)-vn(p*.45-uTime*.3+9.)),9.);c+=smoothstep(.72,.8,ca2)*.22*uLight*smoothstep(-14.,-1.,vW.y);}
  c=fogged(c,vW,1.);oC=vec4(c,1.);oI=vec4(oct(N),.02,ink*(1.-far*.5)*mix(1.,.5,rk));}` });
}

// ---------- Eau ----------
export function waterMat(world) {
  const p = world.def.pal, c = h => { const k = new T.Color(h); return { value: v3(k.r, k.g, k.b) }; };
  const ripples = world.ripples = Array.from({ length: 12 }, () => new T.Vector4(0, 0, -99, 1));
  return shader({
    lights: true, transparent: true, depthWrite: true, side: T.DoubleSide, uniforms: { ...world.palU, uW: c(p.water), uD: c(p.deep), uRip: { value: ripples }, uIce: { value: world.def.ice ? 1 : 0 }, uSea: { value: world.def.island ? 1 : 0 } },
    vs: `varying vec3 vW;varying float vCrest;${COMMON}\n#include <common>\n#include <shadowmap_pars_vertex>\nuniform float uIce,uSea;
 float wave(vec2 p,float t){return sin(p.x*.11+t*1.1)*.16+sin(p.y*.13-t*.9+p.x*.04)*.14+sin((p.x+p.y)*.23+t*1.7)*.07+uSea*(sin(p.x*.035+p.y*.02-t*.8)*.34);}
 void main(){vec4 worldPosition=modelMatrix*vec4(position,1.);vCrest=0.;if(uIce<.5){vCrest=wave(worldPosition.xz,uTime);worldPosition.y+=vCrest;}vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);\n#include <shadowmap_vertex>\nvW=worldPosition.xyz;gl_Position=projectionMatrix*viewMatrix*worldPosition;}`,
    fs: `${INK}${COMMON}\n#include <common>\n#include <packing>\n#include <lights_pars_begin>\n#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>\nvarying vec3 vW;varying float vCrest;${GROUND}uniform vec3 uW,uD;uniform vec4 uRip[12];uniform float uIce,uSea;
 float hAt(vec2 p){vec2 q=(p+vec2(640.,545.))/5.;return texture(tH,(q+.5)/vec2(257.,219.)).r;}
 void main(){vec2 p=vW.xz;float h=hAt(p);if(abs(p.x)>638.||abs(p.y)>543.)h=-16.;float d=vW.y-h;if(d<-.6)discard;vec3 V=normalize(cameraPosition-vW);float dist=length(cameraPosition-vW);
  float w1=vn(p*.16+uTime*.22),w2=vn(p*.21-uTime*.18+5.);float wob=(w1-w2);vec3 c;float a;float sh=getShadowMask()*cloudShade(vW);float s=smoothstep(.35,.65,sh);
  if(uIce>.5){vec2 q=p*.07,i=floor(q),f=fract(q);float d1=9.,d2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float e=length(g+h22(i+g)-f);if(e<d1){d2=d1;d1=e;}else if(e<d2)d2=e;}
   float cr=smoothstep(.035,.012,(d2-d1)+(vn(p*.9)-.5)*.05);c=mix(uW,uD,smoothstep(.42,.47,fb(p*.018))*.55);c=mix(c,uW*1.25,smoothstep(.70,.73,vn(p*vec2(.05,.4)))*.35);c=mix(c,vec3(.93,.98,1.),cr*.85);c=mix(c,c*.86,smoothstep(.05,.02,abs((d2-d1)-.09))*.5);
   c=mix(c,vec3(.95,.98,1.),smoothstep(.60,.63,fb(p*.035+7.))*.9);c=mix(c,vec3(.95,.98,1.),smoothstep(1.4,1.2,d+(vn(p*.4)-.5)));vec3 R=reflect(-V,vec3(0,1,0));c=c*mix(uShade*1.1,uLight,s);c+=uHor*smoothstep(.3,.9,1.-V.y)*.22+uSunCol*smoothstep(.985,.992,dot(R,uSun))*s*.7;a=1.;}
  else{
   c=mix(uW*1.12,uW,smoothstep(1.6,2.0,d+wob*1.2));c=mix(c,mix(uW,uD,.6),smoothstep(4.4,4.9,d+wob*2.));c=mix(c,uD,smoothstep(8.,8.8,d+wob*2.5));
   float st=vn(p*vec2(.12,.42)+vec2(uTime*.25,wob*2.));c=mix(c,c*1.22+.02,smoothstep(.70,.73,st)*smoothstep(320.,90.,dist));c=mix(c,c*.86,smoothstep(.26,.23,st)*.6);
   c*=mix(uShade*1.25,uLight,s);float fr=pow(1.-max(0.,V.y),3.);c=mix(c,mix(uHor,uTop,.25),fr*.55);
   vec3 n=normalize(vec3(wob*.35,1.,(w1-.5)*.35));vec3 R=reflect(-V,n);float gl=max(0.,dot(R,uSun));c+=uSunCol*smoothstep(.972,.98,gl+(vn(p*1.4+uTime*.6)-.5)*.05)*1.1*s;
   float fo=0.,ph=uTime*.55+vn(p*.05)*5.;fo=max(fo,smoothstep(.55,.45,d+wob*.9));float l1=fract(ph)*2.6+.5;fo=max(fo,smoothstep(.16,.09,abs(d+wob*.8-(3.1-l1)))*(1.-fract(ph)*.2)*step(.35,vn(p*.5+uTime*.2)));fo=max(fo,smoothstep(.09,.04,abs(d+wob*1.4-3.6))*step(.55,vn(p*.33)));
   if(uSea>.5)fo=max(fo,smoothstep(.84,.87,vn(p*vec2(.05,.28)+vec2(0,uTime*.12)))*smoothstep(5.,9.,d)*.8);
   for(int i=0;i<12;i++){float t=uTime-uRip[i].z;if(t<4.2){float r=length(p-uRip[i].xy);fo=max(fo,smoothstep(.34,.2,abs(r-t*5.6*uRip[i].w))*(1.-t/4.2)*step(.25+t*.12,vn(p*.9+t)));}}
   c=mix(c,vec3(1.)*mix(uShade*1.5,uLight,s),fo);a=mix(.72,.96,smoothstep(.5,6.,d));a=max(a,fo);a=mix(a,1.,fr);}
  if(cameraPosition.y<vW.y){c=mix(uHor,vec3(1.),.35)*uLight;c=mix(c,uW,.35+.4*smoothstep(.5,.55,w1));a=.8;}
  c=fogged(c,vW,1.);oC=vec4(c,a);oI=vec4(oct(vec3(0,1,0)),.05,a);}` });
}

// ---------- Herbe et fleurs : instances posées par la carte graphique autour de la caméra ----------
export function grassMesh(world, count, flowers) {
  const g = new T.InstancedBufferGeometry(), pos = [], uv = [], idx = [], S = flowers ? 120 : 132;
  if (flowers) { // cinq pétales ronds, un cœur doré, une tige
    const P = (a, r, y, u) => { pos.push(Math.cos(a) * r, y, Math.sin(a) * r); uv.push(u, 1); return pos.length / 3 - 1; };
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, o = P(a, .07, 1.0, .6), q = [[-.46, .27, 1.05], [-.44, .43, 1.09], [-.22, .54, 1.08], [.22, .54, 1.08], [.44, .43, 1.09], [.46, .27, 1.05]].map(([d, r, y]) => P(a + d, r, y, 1)); for (let i = 0; i < 5; i++) idx.push(o, q[i], q[i + 1]); }
    const c = P(0, 0, 1.13, 0), q = [0, 1, 2, 3, 4, 5].map(i => P(i * 1.047, .15, 1.09, 0)); for (let i = 0; i < 6; i++) idx.push(c, q[i], q[(i + 1) % 6]); const s = pos.length / 3; pos.push(-.04, 0, 0, .04, 0, 0, 0, 1, 0); uv.push(-1, 0, -1, 0, -1, 1); idx.push(s, s + 1, s + 2); }
  else for (let k = 0; k < 6; k++) { const a = k * 1.05 + (k % 2) * .3, r = .22 + (k % 3) * .20, bx = Math.cos(a) * r, bz = Math.sin(a) * r, tx = Math.cos(a) * (r + .34), tz = Math.sin(a) * (r + .34), H = .72 + ((k * 37) % 10) * .042, w = .16, px = -Math.sin(a) * w, pz = Math.cos(a) * w, mx = bx * .6 + tx * .4, mz = bz * .6 + tz * .4, i = pos.length / 3; // un brin sur deux est courbé, l'autre tient en un triangle
    if (k % 2) { pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, H, tz); uv.push(k, 0, k, 0, k, 1); idx.push(i, i + 1, i + 2); }
    else { pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, mx + px * .85, H * .55, mz + pz * .85, mx - px * .85, H * .55, mz - pz * .85, tx, H, tz); uv.push(k, 0, k, 0, k, .55, k, .55, k, 1); idx.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 3, i + 2, i + 4); } }
  g.setIndex(idx);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const off = new Float32Array(count * 4), n = Math.ceil(Math.sqrt(count)); for (let i = 0; i < count; i++) { off[i * 4] = ((i % n) + Math.random()) / n * S; off[i * 4 + 1] = ((i / n | 0) + Math.random()) / n * S; off[i * 4 + 2] = Math.random(); off[i * 4 + 3] = Math.random(); }
  g.setAttribute('off', new T.InstancedBufferAttribute(off, 4)); g.instanceCount = count;
  const p = world.def.pal, c = h => { const k = new T.Color(h); return { value: v3(k.r, k.g, k.b) }; };
  const m = new T.Mesh(g, shader({
    lights: true, side: T.DoubleSide, uniforms: { ...world.palU, uTip: c(p.tip), uS: { value: S }, uFl: { value: flowers ? 1 : 0 }, uDen: { value: { prairie: 1, desert: .16, neige: .10, tropiques: .85 }[world.def.style] } },
    vs: `attribute vec4 off;varying vec3 vW,vC;varying float vT;${COMMON}\n#include <common>\n#include <shadowmap_pars_vertex>\n${GROUND}uniform vec3 uTip;uniform float uS,uFl,uDen;
 float H(vec2 p){vec2 q=clamp((p+vec2(640.,545.))/5.,vec2(0.),vec2(255.99,217.99));ivec2 i=ivec2(q);vec2 f=fract(q);float a=texelFetch(tH,i,0).r,b=texelFetch(tH,i+ivec2(1,0),0).r,c=texelFetch(tH,i+ivec2(0,1),0).r,d=texelFetch(tH,i+ivec2(1,1),0).r;return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}
 void main(){vec2 o=off.xy;vec2 c0=cameraPosition.xz+normalize(uHero.xz-cameraPosition.xz+vec2(.001))*uS*.30;vec2 p=o+floor((c0-o)/uS+.5)*uS;
  {vec2 fw=-normalize(vec2(viewMatrix[0][2],viewMatrix[2][2])+vec2(1e-5)),q=p-cameraPosition.xz;float dd=length(q);if(length(p-c0)>uS*.5||dot(q,fw)<dd*.40-14.-max(0.,cameraPosition.y-uHero.y)*.5){gl_Position=vec4(2.,2.,2.,1.);vW=vC=vec3(0.);vT=0.;return;}} // hors champ : on s'arrête là
  float hh=H(p),e=1.2;float sl=abs(H(p+vec2(e,0))-hh)+abs(H(p+vec2(0,e))-hh);vec4 M=mapAt(p);
  float cl=vn(p*.09),cl2=vn(p*.31+5.);float keep=step(off.w,uDen*(.55+cl*.75))*step(3.1+cl2*1.2,hh)*step(9.6+cl2*3.,M.x)*step(4.7+cl2*2.,M.y)*step(1.5+cl2*3.,M.z)*step(sl,1.15);
  if(uFl>.5)keep*=step(.52,vn(p*.055+11.));
  float r=length(p-c0);keep*=step(max(abs(p.x)-634.,abs(p.y)-539.),0.);float sc=keep*smoothstep(uS*.5,uS*.36,r)*(.62+off.z*.55+cl*.62)*(uFl>.5?.95:1.05);
  if(uKind==2.||uKind==1.)sc*=1.05;float a=off.z*6.283,ca=cos(a),sa=sin(a);vec3 q=position;q.xz=mat2(ca,-sa,sa,ca)*q.xz*(uFl>.5?.92:1.35);q*=sc;vec3 w=vec3(p.x+q.x,hh+q.y-.05,p.y+q.z);float t=uFl>.5?position.y:uv.y;
  float g=gust(p);w.xz+=uWind.xy*t*t*sc*(g*1.05+.12*sin(uTime*3.+p.x+p.y));
  vec2 d=p-uHero.xz;float l=length(d),b=smoothstep(2.9,.6,l)*step(abs(hh-uHero.y),2.5);w.xz+=d/max(l,.1)*b*t*1.3;w.y-=b*t*sc*.62;
  vec2 dv=p-uVan.xy;float lv=length(dv);float bv=smoothstep(9.5,5.5,lv)*step(abs(hh-uVan.w),4.);w.y-=bv*t*sc*.85;w.xz+=dv/max(lv,.1)*bv*t*.8;
  vec2 dm=p-uMount.xz;float lm=length(dm),bm=smoothstep(4.4,1.5,lm)*step(abs(hh-uMount.y),4.);w.y-=bm*t*sc*.7;
  vec3 gr=meadow(p);vC=mix(gr*.80,mix(gr,uTip,.34+.3*step(.55,g)),smoothstep(.1,.9,t));
  if(uFl>.5){float k=floor(off.w*50.+vn(p*.03)*7.);float m=mod(k,4.);vec3 f=m<1.?vec3(1.,.93,.95):m<2.?vec3(1.,.55,.08):m<3.?vec3(.93,.16,.36):vec3(.45,.28,.95);if(uKind==1.)f=m<2.?vec3(1.,.35,.45):vec3(1.,.8,.2);if(uKind==2.)f=m<2.?vec3(.5,.6,1.):vec3(.9,.95,1.);vC=uv.x<0.?gr*.7:uv.x<.5?vec3(1.,.72,.10):f*(uv.x<.8?.80:1.);}
  vT=t;vec4 worldPosition=vec4(w,1.);vec3 transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);\n#include <shadowmap_vertex>\nvW=w;gl_Position=sc<=.02?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*worldPosition;}`,
    fs: `${INK}${COMMON}\n#include <common>\n#include <packing>\n#include <lights_pars_begin>\n#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>\nvarying vec3 vW,vC;varying float vT;
 void main(){float s=smoothstep(.38,.6,getShadowMask())*mix(1.,cloudShade(vW),.85);vec3 c=vC*mix(uShade*1.05,uLight,s);vec3 V=normalize(vW-cameraPosition);c+=vC*uSunCol*pow(max(0.,dot(V,uSun)),3.)*vT*.5*s;for(int i=0;i<4;i++){float r=length(uLampP[i].xyz-vW),a=clamp(1.-r/uLampP[i].w,0.,1.);c+=vC*uLampC[i]*(smoothstep(.02,.06,a)*.25+smoothstep(.3,.34,a)*.35+smoothstep(.6,.64,a)*.4);}if(uDep.w>0.)c=mix(c,uDep.xyz*uLight,uDep.w*.5*step(.6,vT));oC=vec4(fogged(c,vW,1.),1.);oI=vec4(oct(vec3(0,1,0)),.02,0.);}` }));
  m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; return m;
}

// ---------- Ciel peint ----------
export function skyMesh() {
  const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), shader({
    side: T.BackSide, depthWrite: false, uniforms: { uMoon: { value: v3(-.4, .5, -.3) }, uDay: { value: 1 }, uAur: { value: 0 }, uRidge: { value: 0 }, uRk: { value: v3(.4, .5, .8) }, uDawn: { value: 0 } },
    vs: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}',
    fs: `${INK}precision highp float;${COMMON}varying vec3 vD;uniform vec3 uMoon,uRk;uniform float uDay,uAur,uRidge,uDawn;
 // un cumulus par case d'azimut : six boules superposées sur une base plate. Rend (couverture, lumière)
 vec2 cumulus(vec3 d,float az,float el,float n,float row,float amt){float dr=uTime*.0016*(row<1.?.6:1.)+row*2.7,u=(az+dr)/6.28318*n,i0=floor(u);vec2 o=vec2(0.);float aa=fwidth(el)*1.4+.0006;for(int k=0;k<2;k++){float i=i0+(k==0?0.:(fract(u)<.5?-1.:1.)),im=mod(i,n);vec2 h=h22(vec2(im*3.1+row*17.,row*5.+2.));if(h.x>amt)continue;vec2 g=h22(vec2(im+31.,row*9.+4.));float ce=(row<1.?.14:row<2.?.30:.56)+(h.y-.5)*(row<1.?.05:.13),sz=(row<1.?.050:row<2.?.082:.10)*(.72+g.x*.62)*(1.+uCloud*.5);vec2 p=vec2(wrapA((i+.5+(g.y-.5)*.3)/n*6.28318-az-dr)*-cos(ce),el-ce)/sz;if(abs(p.x)>3.2||p.y>2.6||p.y<-.8)continue;
   for(int j=0;j<7;j++){float fj=float(j);vec2 r=h22(vec2(im*7.+fj,row+11.));float side=(fj-3.)/3.;vec2 c=vec2(side*(1.55+r.x*.35),.02+(1.-side*side)*(.62+r.y*.5));float R=mix(.50,.98,1.-abs(side))*(.80+r.x*.32);vec2 q=p-c;float s=length(q)-R;if(s<0.||s<aa/sz){float m=smoothstep(aa/sz,-aa/sz,max(s,-.34-p.y));vec2 nn=q/R;float l=smoothstep(-.02-aa/sz,-.02+aa/sz,dot(nn,normalize(vec2(-.45,.9)))+.38-smoothstep(.6,-.4,p.y)*.55);o=vec2(max(o.x,m),mix(o.y,l,m));}}}return o;}
 float ridge(float a,float k,float s){vec2 q=vec2(cos(a),sin(a))*k+s;float n=fb(q);if(uRidge>.5&&uRidge<1.5){n=smoothstep(.40,.47,n)*.32+smoothstep(.56,.60,n)*.25+n*.22;}else if(uRidge>1.5&&uRidge<2.5){n=1.-abs(n*2.-1.);n=pow(n,1.6)*1.0;}return n;}
 void main(){vec3 d=normalize(vD);float y=d.y;float t=clamp(y,0.,1.);vec3 c=mix(uHor,uTop,smoothstep(.0,.62,t));c=mix(c,uHor*1.04,smoothstep(.16,.0,t)*.6);
  float sd=dot(d,uSun);vec3 glow=uSunCol*uDay;c+=glow*(pow(max(0.,sd),5.)*.18+smoothstep(.955,.965,sd)*.10+smoothstep(.983,.987,sd)*.16);c=mix(c,vec3(1.6,1.45,1.1),smoothstep(.9962,.9968,sd)*uDay);
  // étoiles, Voie lactée, lune
  if(uNight>.01&&y>0.){vec2 q=vec2(atan(d.z,d.x)*24.,y*46.);vec2 i=floor(q);float h=h21(i);vec2 f=fract(q)-.5-(h22(i)-.5)*.6;float tw=.6+.4*sin(uTime*2.+h*60.);c+=step(.86,h)*smoothstep(.12*h,.02,length(f*vec2(max(.3,1.-y),1.)))*tw*uNight*vec3(.9,.95,1.2);float mw=fb(vec2(d.x*2.+d.y,d.z*2.)*2.2);c+=smoothstep(.55,.8,mw)*smoothstep(.5,.0,abs(d.x*.7+d.z*.6-.1))*uNight*vec3(.20,.16,.42);
   float md=dot(d,uMoon);c+=uNight*(smoothstep(.93,.94,md)*.05+smoothstep(.975,.98,md)*.08);float disc=smoothstep(.9945,.9952,md)*uNight;vec3 mt=cross(uMoon,vec3(0,1,0));vec2 mu=vec2(dot(d,normalize(mt)),d.y-uMoon.y)*60.;float cr=smoothstep(.55,.6,vn(mu*.5+3.));c=mix(c,vec3(1.1,1.12,1.25)*(1.-.14*cr),disc);}
  if(uAur>.01&&y>.02){float a=atan(d.z,d.x);float k=0.;vec3 ac=vec3(0.);for(int i=0;i<3;i++){float fi=float(i);float w=vn(vec2(a*2.6+fi*4.,uTime*.05+fi))*.34+.16+fi*.10;float e=t-w;float band=smoothstep(0.,.02,e)*exp(-e*7.)*(.55+.45*vn(vec2(a*42.+fi*9.,uTime*.5)));ac+=band*mix(vec3(.15,1.,.55),vec3(.65,.25,1.),clamp(e*4.,0.,1.));}c+=ac*uAur*.75;}
  // cumulus peints en deux tons, bords nets
  if(y>.03&&y<.93){float az=atan(d.z,d.x),el=asin(y);vec3 lt=mix(vec3(1.),uSunCol,.20)*(uDay*1.02+.16),dk=mix(mix(uHor,uTop,.30),vec3(.86,.88,1.)*(uDay+.12),.42)*(1.-uCloud*.25);for(int r=2;r>=0;r--){float fr=float(r);vec2 k=cumulus(d,az,el,r==0?19.:r==1?11.:7.,fr,(r==0?.62:r==1?.52:.40)+uCloud*.6);if(k.x>0.){vec3 cc=mix(dk,lt,k.y);if(r==0)cc=mix(cc,uHor,.34);c=mix(c,cc,k.x*.96);}}}
  // trois plans de montagnes
  float a=atan(d.z,d.x);for(int i=2;i>=0;i--){float fi=float(i);float hgt=(uRidge>2.5?.012:.035)+fi*.030;float r=ridge(a,3.2-fi*.6,fi*7.3)*(.13+fi*.03)*(uRidge>2.5?.38:1.)+hgt-.05;if(uRidge>2.5&&i==1){float va=abs(wrapA(a+1.2));r=max(r,.20*(1.-smoothstep(.02,.33,va))*(1.+.2*vn(vec2(a*30.,2.)))-.012);}
   if(y<r){vec3 m=mix(uRk*mix(uShade,uLight,.55),uHor,.40+fi*.17);float sn=ridge(a,14.,fi+3.);if(uRidge>1.5&&uRidge<2.5)m=mix(m,mix(vec3(1.),uHor,.3)*uLight,step(r-.045-sn*.05,y));m*=1.+.12*step(.5,vn(vec2(a*16.+y*30.+fi*5.,y*26.-a*9.)));c=m;}}
  c=mix(c,uFogC,smoothstep(.03,-.03,y));c=mix(c,uFogC,clamp(uFogD*140.-.28,0.,.92));
  oC=vec4(c,1.);oI=vec4(.5,.5,0.,0.);}`.replace(' // un cumulus', ' float wrapA(float x){return mod(x+3.14159,6.28318)-3.14159;}\n // un cumulus') }));
  m.frustumCulled = false; m.renderOrder = 5; return m;
}

