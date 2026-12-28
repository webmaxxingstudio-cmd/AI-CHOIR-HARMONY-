// Rendu « anime » : ombrage à deux tons, liseré, caustiques, brouillard eau/air continu, déformations de nage.
import * as THREE from 'three';
const U = v => ({ value: v }), V3 = (x, y, z) => new THREE.Vector3(x, y, z), Col = c => new THREE.Color(c);
export const NL = 6;
export const G = {
  uTime: U(0), uWaterY: U(30), uSunDir: U(V3(.3, .9, .2).normalize()), uSunCol: U(Col('#fff2d8')), uShade: U(Col('#5a7fc0')), uAmbT: U(Col('#9fe8ff')), uAmbB: U(Col('#3a6a9a')),
  uFogUp: U(Col('#7fe6ee')), uFogDn: U(Col('#0d5c94')), uFogDen: U(.014), uAbs: U(V3(.018, .004, .002)), uGlow: U(Col('#fff7cf')), uGlowI: U(.7),
  uSkyT: U(Col('#3b8fe0')), uSkyH: U(Col('#cfeeff')), uAirDen: U(.0035), uCaus: U(null), uCausI: U(1), uDA: U(null), uDB: U(null),
  uPlayer: U(V3(0, -999, 0)), uPush: U(2.2), uLP: U(Array.from({ length: NL }, () => new THREE.Vector4(0, -999, 0, 1))), uLC: U(Array.from({ length: NL }, () => V3(0, 0, 0))), uFlow: U(V3(0, 0, 0)), uCamUW: U(1), uSRGB: U(0), uSee: U(0),
};
export const GLSL_COMMON = /* glsl */`
uniform float uTime,uWaterY,uFogDen,uGlowI,uAirDen,uCausI,uCamUW; uniform vec3 uSunDir,uSunCol,uShade,uAmbT,uAmbB,uFogUp,uFogDn,uAbs,uGlow,uSkyT,uSkyH;
float sq(float x){return x*x;}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 waterFog(vec3 dir,float camY){ // couleur de la masse d'eau dans une direction
  float dep=clamp((uWaterY-camY)/46.,0.,1.); float u=smoothstep(-.75,.85,dir.y-dep*.45);
  vec3 c=mix(uFogDn,uFogUp,u*u*.35+u*.65); float s=max(dot(dir,uSunDir),0.); return c+uGlow*uGlowI*(pow(s,5.)*.32+pow(s,26.)*.5)*(1.-dep*.6);
}
vec3 skyCol(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uSkyH,uSkyT,1.-exp(-y*3.2)); float s=max(dot(d,uSunDir),0.); return c+uSunCol*(pow(s,8.)*.16+pow(s,90.)*.35); }
vec3 fogIt(vec3 col,vec3 wp){
  vec3 d=wp-cameraPosition; float len=length(d); vec3 dir=d/max(len,1e-4); float y0=cameraPosition.y-uWaterY,y1=wp.y-uWaterY;
  float t=y0<0.?(y1<0.?1.:y0/min(y0-y1,-1e-5)):(y1<0.?1.-y0/max(y0-y1,1e-5):0.); float dw=len*clamp(t,0.,1.),da=len-dw;
  col*=exp(-dw*uAbs); float f=1.-exp(-pow(dw*uFogDen,1.35)); vec3 fw=waterFog(dir,min(cameraPosition.y,uWaterY)); float g=1.-exp(-da*uAirDen);
  if(y0<0.){ col=mix(col,skyCol(normalize(vec3(dir.x,abs(dir.y)*.5+.02,dir.z))),g); col=mix(col,fw,f);} else { col=mix(col,mix(uFogUp,uFogDn,.45),f); col=mix(col,skyCol(normalize(vec3(dir.x,.03,dir.z))),g);} return col; }
`;
export const DEFORM = /* glsl */`
attribute vec4 _rig;
#ifdef FISH
#ifdef INSTFISH
attribute vec4 iSw;
#define SWV iSw
const vec4 uPose=vec4(0.);
#else
uniform vec4 uSw; uniform vec4 uPose;
#define SWV uSw
#endif
uniform vec4 uBody; // z tête, longueur, pivot mâchoire y,z
void deform(inout vec3 p,inout vec3 n){
  float L=uBody.y, a=uPose.x*_rig.x; if(abs(a)>.0001){float c=cos(a),s=sin(a);vec2 q=vec2(p.y-uBody.z,p.z-uBody.w);p.y=uBody.z+q.x*c-q.y*s;p.z=uBody.w+q.x*s+q.y*c;n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);}
  p+=n*uPose.z*max(_rig.w,0.);
  #ifdef INSTFISH
  p.y+=sin(SWV.x*1.3)*_rig.y*L*.10;
  #elif defined(PATTES)
  { float lw=abs(_rig.y),lp=uPose.y+(_rig.y<0.?3.1416:0.),q=sin(lp)*uPose.w*lw*L; // marche : le signe donne la phase, la valeur le poids
    #if PATTES==1
    p.z+=q;
    #else
    p.x+=q;
    #endif
    p.y+=max(0.,cos(lp))*uPose.w*lw*L*.6; }
  #else
  p.y+=(sin(uPose.y)*uPose.w+.0)*_rig.y*L; p.z-=abs(cos(uPose.y))*uPose.w*abs(_rig.y)*L*.3;
  #endif
  p.x+=_rig.z*sin(SWV.x*.9+p.y*5./L+p.z*7./L)*L*.035;
  float t=clamp((uBody.x-p.z)/L,0.,1.3),e=t*t*.85+t*.12; float ph=SWV.w*t-SWV.x; float A=SWV.y*L;
  float o=A*e*sin(ph)+SWV.z*L*t*t*.5; float dO=-(A*(e*SWV.w*cos(ph)+(1.7*t+.12)*sin(ph))+SWV.z*L*t)/L;
  #ifdef VWAVE
  p.y+=o; n=normalize(vec3(n.x,n.y,n.z-dO*n.y));
  #else
  float cs=1./sqrt(1.+dO*dO); float rx=p.x; p.x=rx*cs+o; p.z-=rx*dO*cs*.8; n=normalize(vec3(n.x+dO*n.z*.0,n.y,n.z-dO*n.x));
  #endif
}
#else
void deform(inout vec3 p,inout vec3 n){}
#endif
#ifdef SWAY
uniform float uSway; uniform vec3 uPlayer,uFlow; uniform float uPush;
void sway(inout vec3 w,vec3 o){ float k=_rig.z; float a=uTime*1.05+o.x*.21+o.z*.27; vec2 s=vec2(sin(a)+.45*sin(a*2.3+w.y*.45),cos(a*.83+w.y*.28)*.8); w.xz+=s*k*uSway+uFlow.xz*k*uSway*(1.1+.25*sin(a*3.+w.y)); w.y-=k*uSway*.18*dot(s,s);
  vec3 d=w-uPlayer; float r=length(d); float q=smoothstep(uPush,0.,r)*min(k*2.2,1.); w.xz+=normalize(d.xz+1e-3)*q*1.35; }
#endif
`;
const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
${'' /* temps déclaré ici pour les étapes sommet */}
uniform float uTime; attribute vec4 color; varying vec4 vC; varying vec3 vN,vW,vL,vLN; varying vec4 vR; varying vec2 vUv; 
${DEFORM}
#ifdef OUTLINE
uniform float uOutW;
#endif
#ifdef INSTCOL
attribute vec3 iCol; varying vec3 vICol;
#endif
void main(){
  vec3 p=position,objectNormal=normal; vC=color; vR=_rig; vL=p; vLN=normal;
  #ifdef HASUV
  vUv=uv;
  #endif
  #ifdef INSTCOL
  vICol=iCol;
  #endif
  deform(p,objectNormal); vec3 transformed=p;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=modelMatrix*instanceMatrix;
  #endif
  vec4 worldPosition=M*vec4(transformed,1.); vec3 wn=mat3(M)*objectNormal; wn/=max(length(wn),1e-5);
  #ifdef SWAY
  sway(worldPosition.xyz,M[3].xyz);
  #endif
  vN=wn; vW=worldPosition.xyz; vec3 transformedNormal=normalize(mat3(viewMatrix)*wn);
  #ifdef OUTLINE
  float dc=distance(cameraPosition,worldPosition.xyz); worldPosition.xyz+=wn*uOutW*clamp(dc*.0012,.003,.05);
  #endif
  gl_Position=projectionMatrix*viewMatrix*worldPosition;
  #ifdef OUTLINE
  gl_Position.z+=.0004*gl_Position.w;
  #endif
  #if !defined(OUTLINE) && defined(USE_SHADOWMAP)
  #include <shadowmap_vertex>
  #endif
}`;
const FRAG = /* glsl */`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${GLSL_COMMON}
varying vec4 vC; varying vec3 vN,vW,vL,vLN; varying vec4 vR; varying vec2 vUv;
uniform sampler2D uCaus,uDA,uDB; uniform vec4 uLP[${NL}]; uniform vec3 uLC[${NL}];
uniform vec3 uTint,uRimC,uAccent; uniform vec4 uFur,uFurB; uniform float uRim,uGloss,uEmis,uFlash,uSoft,uWet; uniform vec3 uFlashC; uniform float uAlpha,uSRGB;
#ifdef INSTCOL
varying vec3 vICol;
#endif
#ifdef DETAIL
uniform vec4 uDet; // canal, échelle, force, bosse
uniform vec4 uMoss; uniform vec3 uMossC2;
#endif
#if defined(DETAIL) || defined(TERRAIN)
float chan(vec2 p,float c){ vec3 t=c<2.5?texture2D(uDA,p).rgb:texture2D(uDB,p).rgb; float k=mod(c,3.); return k<.5?t.r:(k<1.5?t.g:t.b); }
float tri(vec3 p,vec3 n,float c){ vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z; return chan(p.zy,c)*w.x+chan(p.xz,c)*w.y+chan(p.xy,c)*w.z; }
#endif
#ifdef DERIV
vec3 relief(vec3 p,vec3 n,float c){ vec3 a=abs(n); float e=.0045; if(a.y>=a.x&&a.y>=a.z){float h=chan(p.xz,c);return vec3(chan(p.xz+vec2(e,0.),c)-h,0.,chan(p.xz+vec2(0.,e),c)-h)/e;} if(a.x>=a.z){float h=chan(p.zy,c);return vec3(0.,chan(p.zy+vec2(0.,e),c)-h,chan(p.zy+vec2(e,0.),c)-h)/e;} float h=chan(p.xy,c);return vec3(chan(p.xy+vec2(e,0.),c)-h,chan(p.xy+vec2(0.,e),c)-h,0.)/e; }
#endif
#ifdef TERRAIN
uniform vec3 uT0,uT1,uT2,uT3,uT4; uniform vec4 uTk; // sable sombre/clair, roche sombre/claire, mousse ; (canal sol, écume, moussage, échelle)
#endif
#ifdef EYES
uniform vec4 uEye; uniform vec2 uLook; uniform vec3 uIrisA,uIrisB,uLidC,uScl; uniform float uMood,uGlowE,uLash;
vec3 eyeCol(vec2 p,out float em,out float spec){
  em=0.; spec=0.; float r=length(p); vec3 scl=uScl*mix(.72,1.,smoothstep(.75,-.35,p.y))*mix(1.,.8,smoothstep(.72,1.,r)); vec2 q=(p-uLook)/uEye.z; float ir=length(q*vec2(1.,.94)); 
  float g=smoothstep(.75,-.8,q.y); vec3 iris=mix(uIrisA,uIrisB,g); iris*=.82+.3*vn(vec2(atan(q.y,q.x)*5.,2.)); iris=mix(iris,uIrisA*.22,smoothstep(.78,.98,ir)); 
  float slit=uEye.w; float pu=length(q*vec2(1./mix(1.,.3,slit),1./mix(1.,1.35,slit))); iris=mix(iris*.05+vec3(.012,.008,.02),iris,smoothstep(.44,.54,pu)); iris+=uIrisB*.6*smoothstep(.55,.0,length(q-vec2(0.,-.62)))*smoothstep(.5,.62,pu);
  vec3 c=mix(iris,scl,smoothstep(.97,1.04,ir)); em=uGlowE*smoothstep(1.02,.7,ir)*smoothstep(.44,.6,pu);
  float hl=smoothstep(.27,.22,length((p-uLook*.6-vec2(-.24,.36)*uEye.z)*vec2(1.,.85)/uEye.z)); hl=max(hl,smoothstep(.13,.09,length((p-uLook*.6-vec2(.3,-.32)*uEye.z)/uEye.z))*.85); c=mix(c,vec3(1.35),hl); spec=hl;
  float lid=uEye.x,ang=uEye.y; float ly=mix(1.12,-1.08,lid)-ang*(-p.x)*.62-sq(p.x)*.22; float cover=smoothstep(ly-.03,ly+.03,p.y); float low=smoothstep(-1.02+lid*.12,-1.08+lid*.12,p.y); cover=max(cover,low);
  float lash=smoothstep(ly-uLash-.03,ly-uLash+.02,p.y)*(1.-cover)*step(.001,uLash); lash=max(lash,smoothstep(.93,1.,r)*smoothstep(-.35,.25,p.y)*(1.-cover)); c=mix(c,vec3(.035,.015,.02),lash); c=mix(c,uLidC*(1.-.22*smoothstep(ly+.35,ly,p.y)),cover); em*=1.-max(cover,lash);
  if(uMood>.5&&uMood<1.5){ float yy=.18-1.15*sq(p.x)*.75; float a=smoothstep(.17,.11,abs(p.y-yy))*smoothstep(.86,.78,abs(p.x)); c=mix(uLidC,vec3(.05,.02,.025),a); em=0.;spec=0.; }
  if(uMood>1.5){ float an=atan(p.y,p.x); float sp=sin(r*17.-an-uTime*7.); c=mix(uScl,vec3(.10,.06,.16),smoothstep(-.15,.25,sp)*smoothstep(1.,.92,r)); em=0.; spec=0.; }
  return c; }
#endif
#ifdef VOIR
uniform vec3 uPlayer; uniform float uSee;
#endif
float shMask(){ 
#ifdef USE_SHADOWMAP
return getShadowMask();
#else
return 1.;
#endif
}
void main(){
  #ifdef VOIR
  if(uSee>.5){ vec3 q=uPlayer-cameraPosition; float l2=dot(q,q),t=dot(vW-cameraPosition,q)/l2; if(t<1.-1.6/sqrt(l2)){ t=max(t,0.); float r=distance(vW,cameraPosition+q*t); float k=smoothstep(2.3,1.1,r)*.86; vec2 g=mod(floor(gl_FragCoord.xy),4.); float b=mod(g.x*2.+g.y*3.,4.)*4.+mod(g.x+g.y*2.,4.); if((b+.5)/16.<k) discard; } }
  #endif
  vec3 N=vN/max(length(vN),1e-4);
  #ifndef FOLIAGE
  if(!gl_FrontFacing) N=-N;
  #endif
  vec3 V=normalize(cameraPosition-vW); vec3 alb=vC.rgb*vC.rgb; float em=vC.a*uEmis; float gl=uGloss,sp0=0.;
  #ifdef INSTCOL
  alb*=vICol;
  #endif
  #ifdef SCARF
  if(uFur.w>0.){ // pelage des tenues : le brun change, la crème et la truffe restent
    float l=dot(alb,vec3(.35,.5,.15)); float k=smoothstep(.018,.05,l)*(1.-smoothstep(.34,.55,l))*uFur.w; vec3 f=uFur.rgb*clamp(l/.22,.45,1.25);
    if(uFurB.w>2.5) f=mix(f,uFurB.rgb*clamp(l/.22,.5,1.2),smoothstep(.15,-1.1,vL.z)); else if(uFurB.w>1.5){ vec2 g=vec2(vL.z*7.5,atan(vL.x,vL.y+.02)*3.),c=floor(g); float h=h21(c+3.); float q=smoothstep(.24,.14,length(fract(g)-.5-.28*(vec2(h,h21(c+9.))-.5)))*step(.52,h); f=mix(f,uFurB.rgb,q); em+=q*k*(.9+.5*sin(uTime*2.+h*30.)); } else if(uFurB.w>.5) f=mix(f,uFurB.rgb*clamp(l/.22,.6,1.2),smoothstep(.50,.55,.5*vn(vL.xz*3.4+7.)+.5*vn(vL.yz*3.1+2.)));
    alb=mix(alb,f,k); }
  alb=mix(alb,uAccent*(alb.g*1.1),smoothstep(.4,.7,vR.w));
  #endif
  alb*=uTint;
  vec3 Ng=N;
  #ifdef EYES
  { vec2 lk=vUv; float ee,ss; alb=eyeCol(lk,ee,ss); em=ee; sp0=ss; gl=.6; }
  #endif
  #ifdef DETAIL
  { vec3 dp=
  #ifdef USE_INSTANCING
    vW*uDet.y;
  #else
    vW*uDet.y;
  #endif
    vec3 wn=N; float d=tri(dp,wn,uDet.x); float d2=tri(dp*.31+3.7,wn,uDet.x); float dd=(d-.5)*uDet.z+(d2-.5)*uDet.z*.8; alb*=1.+max(dd,-.15)*1.35; // les fissures restent douces
    #ifdef DERIV
    { float fade=smoothstep(46.,6.,distance(cameraPosition,vW)); if(fade>.01) N=normalize(N-relief(dp,wn,uDet.x)*uDet.w*fade*.014); }
    #endif
    float m=smoothstep(.42,.80,N.y+(d2-.5)*.75+(d-.5)*.3)*uMoss.a; alb=mix(alb,mix(uMoss.rgb,uMossC2,clamp(d*.9+.05,0.,1.)),m); }
  #endif
  #ifdef TERRAIN
  { vec3 w=vW*uTk.w; float fl=smoothstep(.62,.80,normalize(vN).y+ (tri(w*.5,N,1.)-.5)*.25); float big=fbm2(vW.xz*.045); float ds=chan(vW.xz*(uTk.x>2.5?.085:.12),uTk.x); float ds2=chan(vW.xz*.021+.3,2.); float dr=tri(vW*.055,normalize(vN),1.); float dr2=tri(vW*.017,normalize(vN),1.);
    vec3 fc=mix(uT0,uT1,clamp(ds*.55+ds2*.35+big*.5-.18,0.,1.)); vec3 rc=mix(uT2,uT3,clamp(dr*.75+dr2*.55-.16+vW.y*.004,0.,1.)); float str=smoothstep(.35,.65,fract(vW.y*.16+dr2*.9+big*.6)); rc*=.86+.2*str;
    alb=mix(rc,fc,fl); float ms=smoothstep(.55,.72,big+ds2*.35-.2+vC.g*.6)*uTk.z; alb=mix(alb,uT4*(.65+.7*ds2),ms*mix(.55,1.,fl)); float h=mix(dr,ds,fl);
    #ifdef DERIV
    { float fade=smoothstep(50.,6.,distance(cameraPosition,vW)); if(fade>.01) N=normalize(N-(fl>.5?relief(vW*(uTk.x>2.5?.085:.12),vec3(0.,1.,0.),uTk.x)*.018:relief(vW*.055,N,1.)*.034)*fade); }
    #endif
    alb*=vC.r; float wl=vW.y-uWaterY; float band=smoothstep(.55,.0,abs(wl-.08-.18*sin(vW.x*1.3+uTime*1.1)*sin(vW.z*1.1-uTime*.8))-.05); alb=mix(alb,alb*.55,smoothstep(1.4,.2,wl)*step(0.,wl)*.8); alb=mix(alb,vec3(.95,1.,1.),band*uTk.y*smoothstep(.35,.6,vn(vW.xz*1.6+uTime*.25)+.15)); }
  #endif
  vec3 Ns=normalize(mix(Ng,N,.5)); float sh=shMask(); float ndl=dot(Ns,uSunDir); float wrap=ndl*.5+.5; float soft=uSoft; float lit=smoothstep(.5-soft,.5+soft,wrap*mix(.62,1.,sh)); lit*=mix(.35,1.,sh);
  float uw=smoothstep(.4,-.6,vW.y-uWaterY); float dep=clamp((uWaterY-vW.y)/60.,0.,1.);
  float ay=N.y*.5+.5;
  #ifdef FOLIAGE
  ay=max(ay,.42);
  #endif
  vec3 amb=mix(uAmbB,uAmbT,ay); vec3 L=amb*.55+mix(uShade*.55,uSunCol*1.05,lit);
  vec2 cuv=(vW.xz+uSunDir.xz/max(uSunDir.y,.3)*(uWaterY-vW.y))*.052; float ca=min(texture2D(uCaus,cuv).r,texture2D(uCaus,cuv*.83+.37).r); L+=uSunCol*ca*uCausI*uw*(1.-dep*.75)*smoothstep(-.15,.6,ndl)*mix(.25,1.,sh);
  for(int i=0;i<${NL};i++){ vec3 ld=uLP[i].xyz-vW; float dl=length(ld); float at=sq(clamp(1.-dl/uLP[i].w,0.,1.)); if(at>.0005){ ld/=max(dl,.001); L+=uLC[i]*at*(smoothstep(-.35,.55,dot(N,ld))*.85+.15); } }
  #ifdef FOLIAGE
  L+=uSunCol*alb*1.6*pow(max(dot(-V,uSunDir),0.),3.)*uw; L+=uSunCol*.12;
  #endif
  vec3 col=alb*L; vec3 H=normalize(V+uSunDir); float ndh=max(dot(N,H),0.); float spk=smoothstep(.0,.06,pow(ndh,mix(18.,140.,gl))-.55)*gl*lit; col+=uSunCol*spk*.75; col+=vec3(1.)*sp0*.5;
  float fr=1.-max(dot(N,V),0.); float rim=smoothstep(.52,.80,fr*(.72+.28*(N.y*.5+.5)+.12*ndl)); 
  #ifndef TERRAIN
  col+=mix(uAmbT,uRimC,.65)*rim*uRim*(.35+.65*lit)*(.4+.6*smoothstep(-.6,.6,N.y+ndl*.4)); 
  #endif
  col+=alb*em*(1.6+.35*sin(uTime*2.+vW.z*2.)); 
  #ifdef EYES
  col=max(col,alb*.34);
  #endif
  col=mix(col,uFlashC,uFlash); 
  #ifdef OUTLINE
  col=alb*(.42+.10*lit)*(amb*.75+.35)+uFlashC*uFlash; // liseré teinté dans la couleur du corps, jamais noir 
  #endif
  col=fogIt(col,vW); if(uSRGB>.5){col=1.-exp(-col*1.25);col=pow(col,vec3(1./2.2));} if(!(col.r>=0.&&col.g>=0.&&col.b>=0.&&col.r+col.g+col.b<200.)) col=min(max(alb,0.),1.)*.5; gl_FragColor=vec4(col,uAlpha);
}`;

/** options : fish, vwave, inst, instCol, sway, eyes, detail{ch,scale,str,bump,moss,mossA}, terrain, outline, skin, scarf, foliage, double… */
const fur = (c, w) => { const q = Col(c || '#000'); return new THREE.Vector4(q.r, q.g, q.b, c ? w : 0); };
export function toon(o = {}) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, {
    uTint: U(Col(o.tint || '#fff')), uRimC: U(Col(o.rimC || '#fff')), uAccent: U(Col(o.accent || '#fff')), uFur: U(fur(o.fur, 1)), uFurB: U(fur(o.furB, o.motif || 0)), uRim: U(o.rim ?? .7), uGloss: U(o.gloss ?? .25), uEmis: U(o.emis ?? 1), uFlash: U(0), uFlashC: U(Col('#fff')), uSoft: U(o.soft ?? .07), uWet: U(0), uAlpha: U(o.alpha ?? 1),
    uSw: U(new THREE.Vector4(0, .08, 0, 5)), uPose: U(new THREE.Vector4()), uBody: U(new THREE.Vector4(...(o.body || [1, 2, 0, 0]))), uSway: U(o.sway || 0), uOutW: U(o.outW ?? 1),
    uDet: U(new THREE.Vector4(...(o.det || [1, .12, .6, 1]))), uMoss: U(new THREE.Vector4(0, 0, 0, 0)), uMossC2: U(Col('#fff')),
    uT0: U(Col('#c9a877')), uT1: U(Col('#fff')), uT2: U(Col('#555')), uT3: U(Col('#999')), uT4: U(Col('#4a8')), uTk: U(new THREE.Vector4(3, 1, 0, .1)),
    uEye: U(new THREE.Vector4(0, 0, .72, 0)), uLook: U(new THREE.Vector2()), uIrisA: U(Col(o.irisA || '#3a1a12')), uIrisB: U(Col(o.irisB || '#e08a3a')), uLidC: U(Col(o.lid || '#a8672f')), uScl: U(Col(o.scl || '#ffffff')), uMood: U(0), uGlowE: U(o.glowE || 0), uLash: U(o.lash ?? .09),
  }]);
  for (const k in G) u[k] = G[k];
  const d = {}; const f = (k, n) => { if (o[k]) d[n] = 1; };
  f('fish', 'FISH'); f('vwave', 'VWAVE'); if (o.pattes) d.PATTES = o.pattes; f('inst', 'INSTFISH'); f('instCol', 'INSTCOL'); f('sway', 'SWAY'); f('eyes', 'EYES'); f('eyes', 'HASUV'); f('det', 'DETAIL'); f('terrain', 'TERRAIN'); f('outline', 'OUTLINE'); f('scarf', 'SCARF'); f('foliage', 'FOLIAGE'); f('deriv', 'DERIV'); if ((o.det || o.sway || o.voir) && !o.fish && !o.terrain && !o.scarf) d.VOIR = 1;
  const m = new THREE.ShaderMaterial({ uniforms: u, defines: d, vertexShader: VERT, fragmentShader: FRAG, lights: true, side: o.outline ? THREE.BackSide : (o.double ? THREE.DoubleSide : THREE.FrontSide), transparent: !!o.transparent });
  m.toonOpts = o; return m;
}
export function depthMat(o) { // matériau d'ombre avec les mêmes déformations
  const m = new THREE.ShaderMaterial({ uniforms: {}, defines: { ...(o.fish && { FISH: 1 }), ...(o.vwave && { VWAVE: 1 }), ...(o.pattes && { PATTES: o.pattes }), ...(o.inst && { INSTFISH: 1 }), ...(o.sway && { SWAY: 1 }) }, side: THREE.DoubleSide,
    vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nuniform float uTime;${DEFORM}
    void main(){vec3 p=position,objectNormal=normal;deform(p,objectNormal);vec3 transformed=p;\n#include <skinbase_vertex>\n#include <skinning_vertex>\nmat4 M=modelMatrix;\n#ifdef USE_INSTANCING\nM=modelMatrix*instanceMatrix;\n#endif\nvec4 w=M*vec4(transformed,1.);\n#ifdef SWAY\nsway(w.xyz,M[3].xyz);\n#endif\ngl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `void main(){gl_FragColor=vec4(1.);}` });
  return m;
}
export function shareUniforms(dst, src) { for (const k in src.uniforms) dst.uniforms[k] = src.uniforms[k]; return dst; }
/** habille un maillage : matière + contour + ombre */
export function dress(mesh, o, { outline = 1, shadow = true } = {}) {
  mesh.material = toon(o); mesh.castShadow = shadow; mesh.receiveShadow = true;
  if (shadow && (o.fish || o.sway)) mesh.customDepthMaterial = shareUniforms(depthMat(o), mesh.material);
  if (outline) { const om = toon({ ...o, outline: 1, det: 0, deriv: 0, foliage: 0, outW: outline }); for (const k of ['uSw', 'uPose', 'uBody', 'uTint', 'uAccent', 'uFur', 'uFurB', 'uFlash', 'uFlashC', 'uSway', 'uAlpha']) om.uniforms[k] = mesh.material.uniforms[k];
    let c; if (mesh.isSkinnedMesh) { c = new THREE.SkinnedMesh(mesh.geometry, om); c.bind(mesh.skeleton, mesh.bindMatrix); } else if (mesh.isInstancedMesh) { c = new THREE.InstancedMesh(mesh.geometry, om, mesh.count); c.instanceMatrix = mesh.instanceMatrix; } else c = new THREE.Mesh(mesh.geometry, om);
    c.frustumCulled = mesh.frustumCulled; c.castShadow = false; c.receiveShadow = false; c.isOutline = true; mesh.add(c); mesh.outline = c; }
  return mesh;
}
