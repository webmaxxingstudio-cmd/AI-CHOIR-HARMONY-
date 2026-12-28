// Monde : terrain le long d'un tracé, surface de l'eau, ciel, décor instancié, collisions, courants
import * as THREE from 'three';
import { G, GLSL_COMMON, toon, depthMat, shareUniforms } from './materials.js';
import { clamp, lerp, ss, rng, fbm, vnoise } from './util.js';
const V = v => ({ value: v }), Col = c => new THREE.Color(c), tmpC = new THREE.Color();
// ---- fiches matière/collision des décors
const ROCK = { det: [1, .13, .95, 1.2], deriv: 1, rim: .25, gloss: .12, moss: 1 }, CORAL = { voir: 1, rim: .55, gloss: .25, soft: .16, emis: 1 }, LEAF = { sway: 1, double: 1, foliage: 1, rim: .15, gloss: .1, soft: .25 }, WOODM = { det: [4, .35, .5, 1], rim: .3, gloss: .12, moss: .7 }, PLANK = { double: 1, det: [5, .22, .35, 1], rim: .3, gloss: .1, moss: .5 };
export const DECOR = {
  rocher1: { m: ROCK, col: [[0, .3, 0, 1.02]], sh: 1 }, rocher2: { m: ROCK, col: [[.35, .2, 0, .8], [-.4, .2, 0, .8]], sh: 1 }, rocher3: { m: ROCK, col: [[0, .1, 0, .72], [0, .9, 0, .68], [0, 1.4, 0, .5]], sh: 1 }, rocher4: { m: ROCK, col: [[0, 0, 0, .6], [0, .8, 0, .6], [0, 1.6, 0, .5]], sh: 1 },
  arche: { m: ROCK, col: [...Array(9)].map((_, i) => { const a = i / 8 * Math.PI; return [Math.cos(a), Math.sin(a) * 1.02, 0, .36]; }), sh: 1 }, cheminee: { m: { ...ROCK, moss: 0, emis: 2 }, col: [[0, .3, 0, .5], [0, 1, 0, .4]], sh: 1 },
  corail1: { m: CORAL, sh: 1 }, corail2: { m: CORAL, sh: 1 }, corail3: { m: CORAL, sh: 1 }, corail_table: { m: CORAL, sh: 1 }, corail_cerveau: { m: CORAL, col: [[0, .2, 0, .75]], sh: 1 }, eponge: { m: CORAL, sh: 1 }, gorgone: { m: { ...CORAL, sway: .5, double: 1 }, sh: 1 },
  anemone: { m: { ...CORAL, sway: .8 } }, herbier: { m: { ...LEAF, sway: .55 } }, herbier_rose: { m: { ...LEAF, sway: .5 } }, herbe: { m: { ...LEAF, sway: .3 } }, kelp: { m: { ...LEAF, sway: 1.7 }, sh: 1, hide: 1 }, kelp2: { m: { ...LEAF, sway: 1.5 }, sh: 1, hide: 1 }, fleurs: { m: { ...LEAF, sway: .3 } }, roseau: { m: { ...LEAF, sway: .8 }, sh: 1 },
  champignon: { m: { ...CORAL, emis: .62 } }, vers: { m: { ...CORAL, sway: .5 } }, cristal: { m: { ...CORAL, emis: .95, gloss: .8 } }, palourde: { m: CORAL }, conque: { m: CORAL }, etoile: { m: CORAL },
  mangrove: { m: WOODM, toit: 2, col: [[0, 3.6, 0, 1], [0, 5, 0, .7], [0, 6.5, 0, .6]], sh: 1 }, tronc: { m: { ...WOODM, moss: .4 }, col: [[-2, 0, 0, .55], [-1, 0, 0, .55], [0, 0, 0, .55], [1, 0, 0, .55], [2, 0, 0, .55]], sh: 1 },
  nenuphar: { m: { rim: .2, gloss: .5, foliage: 1 }, sh: 1 }, lotus: { m: { ...LEAF, sway: 0, emis: .8, rim: .5 }, sh: 1 }, arbre: { m: { ...LEAF, sway: .5 }, sh: 1, col: [[0, .7, 0, .5], [0, 1.9, 0, .48], [0, 3.1, 0, .46]], toit: 2.4 }, arbre_rose: { m: { ...LEAF, sway: .5 }, sh: 1, col: [[0, .7, 0, .5], [0, 1.9, 0, .48], [0, 3.1, 0, .46]], toit: 2.4 }, sapin: { m: { ...LEAF, sway: .5 }, sh: 1, col: [[0, .7, 0, .5], [0, 1.9, 0, .48], [0, 3.1, 0, .46]], toit: 2.4 }, saule: { m: { ...LEAF, sway: 1 }, sh: 1, col: [[0, .7, 0, .5], [0, 1.9, 0, .48], [0, 3.1, 0, .46]], toit: 2.4 },
  fougere: { m: { ...LEAF, sway: .35 }, hide: 1 }, buisson: { m: { ...LEAF, sway: .2 }, sh: 1, hide: 1 }, palmier: { m: { ...LEAF, sway: .6 }, sh: 1, col: [[0, .6, 0, .34], [.15, 1.8, 0, .3], [.5, 3.4, 0, .3]], toit: 2.6 }, cactus: { m: { voir: 1, rim: .4, gloss: .15 }, sh: 1, col: [[0, .4, 0, .46], [0, 1.2, 0, .46], [.7, .9, 0, .3]] }, champi_rebond: { m: { ...CORAL, emis: .16, gloss: .5 }, sh: 1, col: [[0, .25, 0, .34]], bond: [1.36, 1.02], toit: 1.3 }, stalactite: { m: { ...ROCK, moss: 0 } }, loutre_neige: { m: { rim: .5, gloss: .2 }, sh: 1, col: [[0, .5, 0, .62], [0, 1.4, 0, .45]] }, lampion: { m: { ...CORAL, emis: 1.5 } },
  caisse: { m: PLANK, col: [[0, 0, 0, .62]], sh: 1 }, tonneau: { m: PLANK, col: [[0, 0, 0, .55]], sh: 1 }, coffre: { m: { ...PLANK, moss: 0, gloss: .6 }, col: [[0, .4, 0, .7]], sh: 1 }, canon: { m: PLANK, sh: 1 }, ancre: { m: PLANK, sh: 1 }, barre: { m: PLANK, sh: 1 }, lanterne: { m: { ...ROCK, det: [1, .3, .4, 1], emis: 2.2 }, col: [[0, .6, 0, .5], [0, 1.8, 0, .5]], sh: 1 }, colonne: { m: { ...ROCK, det: [1, .2, .5, 1], emis: 1.4 }, col: [[0, .5, 0, .8], [0, 1.6, 0, .7], [0, 2.7, 0, .7], [0, 3.8, 0, .8]], sh: 1 }, pont: { m: PLANK, sh: 1 }, epave: { m: PLANK, sh: 1 },
};
export const waveH = (w, x, z, t) => w * (Math.sin(x * .31 + t * 1.1) * .5 + Math.sin(z * .27 - t * .9 + x * .12) * .5 + Math.sin((x + z) * .73 + t * 1.9) * .18);
const WAVE_GLSL = 'float waveH(vec2 p,float t){return uWave*(sin(p.x*.31+t*1.1)*.5+sin(p.y*.27-t*.9+p.x*.12)*.5+sin((p.x+p.y)*.73+t*1.9)*.18);}';
export class World {
  constructor(scene, store, L, q) {
    this.L = L; this.store = store; this.g = new THREE.Group(); scene.add(this.g); this.scene = scene; this.cols = new Map(); this.zones = L.zones || []; this.hides = []; this.toits = []; this.bonds = []; this.q = q; this.R = rng(L.id * 977 + 5); this.disposables = [];
    this.U = L.U || 70; this.ds = L.ds || 1.1; this.du = L.du || 1.15; this.rk = (L.keys || []).filter(() => !L.pond).map(k => [k[0], k[1]]); this.s0 = -45; this.s1 = L.len + 70; this.ns = Math.ceil((this.s1 - this.s0) / this.ds) + 1; this.nu = Math.ceil(2 * this.U / this.du) + 1; this.applyPalette(L.pal); this.terrain(); if (L.plafond) this.plafond(); this.route(); this.water(); this.sky(); if (L.pal.shafts !== 0) this.shafts();
  }
  // -- repères
  cx(s) { return this.L.cx(s); } s(z) { return -z; } u(x, z) { return x - this.L.cx(-z); } pos(s, u, y, o = new THREE.Vector3()) { return o.set(this.L.cx(s) + u, y, -s); }
  /** route conseillée : décalage latéral (elle passe par chaque objectif) puis hauteur */
  rt(s) { let u = 0; for (const [a, b] of this.rk) { const d = (s - a) / 21; u += b * Math.exp(-d * d); } return u; }
  route() { // hauteur lissée du courant doré, un point tous les 4 m
    const L = this.L, n = Math.ceil((L.len + 60) / 4) + 1, y = [], p = new THREE.Vector3(); for (let i = 0; i < n; i++) { const s = -20 + i * 4; this.pos(s, this.rt(s), 0, p); const h = this.h(p.x, p.z), wy = L.noSurface ? h + 15 : this.waterY(s); y.push(h > wy - 2.6 ? h + 1.5 : Math.min(lerp(h, wy, .46), h + 9)); } for (let k = 0; k < 3; k++) for (let i = 1; i < n - 1; i++) { const s = -20 + i * 4; this.pos(s, this.rt(s), 0, p); y[i] = Math.max((y[i - 1] + 2 * y[i] + y[i + 1]) / 4, this.h(p.x, p.z) + 1.2); } this.ry = y;
  }
  rtY(s) { const i = clamp((s + 20) / 4, 0, this.ry.length - 1.001), a = Math.floor(i); return lerp(this.ry[a], this.ry[a + 1], i - a); }
  /** sommes-nous sur la terre ferme ? */
  sec(x, z, m = .35) { return !this.L.noSurface && this.h(x, z) > this.waterY(-z) + m; }
  waterY(s) { const w = this.L.water; return typeof w === 'function' ? w(s) : w; }
  dirAt(s, o = new THREE.Vector3()) { return o.set(this.L.cx(s + 1) - this.L.cx(s - 1), 0, -2).normalize(); }
  rawH(s, u) {
    const L = this.L, x = L.cx(s) + u, z = -s, n = fbm(x * .055 + L.id * 13, z * .055, 4), n2 = fbm(x * .021 + 40, z * .021 + L.id * 7, 3); const w = L.W(s) + (n2 - .5) * (L.wob ?? 9);
    const over = Math.max(Math.abs(u) - w, -(s + 14), s - (L.len + 26)); const wall = ss(0, L.ramp || 15, over) * (L.wallH || 26) * (.72 + .56 * n2) + Math.max(0, over) * .06; const terr = wall > .5 ? (Math.abs((wall * .22 + n * 1.3) % 1 - .5) - .25) * 2.2 : 0;
    let mt = 0; if (L.monts) { const a = Math.abs(u - this.rt(s)); if (a > 15) { const v = vnoise(x * .023 + L.id * 5, z * .023 + 9); mt = L.monts * ss(.56, .84, v) * ss(15, 34, a) * (.8 + .4 * n2); if (mt > 1) mt += (Math.abs((mt * .24 + n) % 1 - .5) - .25) * 1.6; } }
    return L.floor(s, u) + (n - .5) * (L.amp ?? 4) + mt + wall + terr + (fbm(x * .19, z * .19, 2) - .5) * .7;
  }
  terrain() {
    const { ns, nu, L } = this; const H = this.H = new Float32Array(ns * nu); for (let i = 0; i < ns; i++) for (let j = 0; j < nu; j++) H[i * nu + j] = this.rawH(this.s0 + i * this.ds, -this.U + j * this.du);
    const mat = this.tmat = toon({ terrain: 1, deriv: this.q.deriv ? 1 : 0, rim: 0, gloss: .05, soft: .12 }), u = mat.uniforms, p = L.pal; ['t0', 't1', 't2', 't3', 't4'].forEach((k, i) => u['uT' + i].value.set(p[k])); u.uTk.value.set(...p.tk);
    const pos = new Float32Array(ns * nu * 3), nor = new Float32Array(ns * nu * 3), col = new Float32Array(ns * nu * 4);
    for (let i = 0; i < ns; i++) for (let j = 0; j < nu; j++) {
      const k = i * nu + j, s = this.s0 + i * this.ds, uu = -this.U + j * this.du; pos[k * 3] = L.cx(s) + uu; pos[k * 3 + 1] = H[k]; pos[k * 3 + 2] = -s;
      const i0 = Math.max(0, i - 1), i1 = Math.min(ns - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nu - 1, j + 1), hu = (H[i * nu + j1] - H[i * nu + j0]) / ((j1 - j0) * this.du), hs = (H[i1 * nu + j] - H[i0 * nu + j]) / ((i1 - i0) * this.ds), cx1 = (L.cx(s + .5) - L.cx(s - .5));
      const hz = -(hs - hu * cx1), l = 1 / Math.hypot(hu, 1, hz); nor[k * 3] = -hu * l; nor[k * 3 + 1] = l; nor[k * 3 + 2] = -hz * l;
      let c = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [2, 2], [-2, -2]]) c += H[clamp(i + a, 0, ns - 1) * nu + clamp(j + b, 0, nu - 1)]; c = c / 6 - H[k]; col[k * 4] = clamp(1.02 - c * .13, .45, 1.15); col[k * 4 + 1] = vnoise(pos[k * 3] * .08, s * .08); col[k * 4 + 2] = 0; col[k * 4 + 3] = 0;
    }
    const P = new THREE.BufferAttribute(pos, 3), N = new THREE.BufferAttribute(nor, 3), C = new THREE.BufferAttribute(col, 4), step = 40;
    for (let a = 0; a < ns - 1; a += step) { const e = Math.min(a + step, ns - 1), idx = []; for (let i = a; i < e; i++) for (let j = 0; j < nu - 1; j++) { const k = i * nu + j; idx.push(k, k + 1, k + nu, k + 1, k + nu + 1, k + nu); } const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('color', C); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); const sm = (this.s0 + (a + e) / 2 * this.ds), c = new THREE.Vector3(L.cx(sm), 8, -sm); g.boundingSphere = new THREE.Sphere(c, this.U + 55); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.g.add(m); this.disposables.push(g); }
  }
  plafond() { // voûte de grotte
    const L = this.L, a0 = this.s0, st = 3, n = Math.ceil((this.s1 - a0) / st) + 1, m = Math.ceil(2 * this.U / st) + 1, P = [], C = [], I = []; const H = this.hv = (s, u) => { const x = L.cx(s) + u, z = -s; return L.plafond + (fbm(x * .05 + 70, z * .05, 4) - .5) * 17 - ss(L.W(s) * .55, L.W(s) + 16, Math.abs(u)) * 26 + (fbm(x * .16, z * .16 + 31, 2) - .5) * 4; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = a0 + i * st, u = -this.U + j * st; P.push(L.cx(s) + u, H(s, u), -s); C.push(.9, vnoise(s * .08, u * .08), 0, 0); } for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const k = i * m + j; I.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals(); const M = new THREE.Mesh(g, this.tmat); M.receiveShadow = false; M.frustumCulled = false; this.g.add(M); this.disposables.push(g);
  }
  h(x, z) { const s = -z, i = (s - this.s0) / this.ds, j = (x - this.L.cx(s) + this.U) / this.du; const a = clamp(Math.floor(i), 0, this.ns - 2), b = clamp(Math.floor(j), 0, this.nu - 2), f = clamp(i - a), g = clamp(j - b), k = a * this.nu + b, H = this.H; return lerp(lerp(H[k], H[k + 1], g), lerp(H[k + this.nu], H[k + this.nu + 1], g), f); }
  nrm(x, z, o = new THREE.Vector3()) { const e = .9; return o.set(this.h(x - e, z) - this.h(x + e, z), 2 * e, this.h(x, z - e) - this.h(x, z + e)).normalize(); }
  // -- palette
  applyPalette(p) {
    const c = (u, v) => u.value.set(v); c(G.uSunCol, p.sun); c(G.uShade, p.shade); c(G.uAmbT, p.ambT); c(G.uAmbB, p.ambB); c(G.uFogUp, p.fogUp); c(G.uFogDn, p.fogDn); c(G.uGlow, p.glow); c(G.uSkyT, p.skyT); c(G.uSkyH, p.skyH); G.uFogDen.value = p.den; G.uAbs.value.set(...p.abs); G.uGlowI.value = p.glowI; G.uAirDen.value = p.air ?? .0035; G.uCausI.value = p.caus; G.uSunDir.value.set(...p.sunDir).normalize(); G.uFlow.value.set(0, 0, p.flow || 0);
    if (p.sunK) G.uSunCol.value.multiplyScalar(p.sunK);
  }
  // -- eau
  water() {
    const L = this.L; if (L.noSurface) return; const sheets = L.sheets || [[this.s0, this.s1, this.waterY(0)]]; this.wmat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { ...G, uWave: V(L.wave ?? .35), uScr: V(new THREE.Vector2(0, L.pal.flow ? .6 : .08)), uDeep: V(Col(L.pal.waterC || L.pal.fogUp)), uFoam: V(L.pal.foam ?? .5), uSprk: V(1) },
      vertexShader: `uniform float uTime,uWave;varying vec3 vW;${WAVE_GLSL}void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=waveH(w.xz,uTime);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `${GLSL_COMMON} varying vec3 vW;uniform vec2 uScr;uniform vec3 uDeep;uniform float uFoam,uWave;uniform sampler2D uCaus;
      vec2 gr(vec2 p){float e=.18;float a=fbm2(p),b=fbm2(p+vec2(e,0.)),c=fbm2(p+vec2(0.,e));return vec2(a-b,a-c)/e;}
      void main(){vec3 V=vW-cameraPosition;float dist=length(V);V/=dist;vec2 p=vW.xz;float fa=1./(1.+dist*.035);vec2 g=gr(p*.55-uScr*uTime*1.4+vec2(uTime*.12,0.))*.55+gr(p*1.5-uScr*uTime*2.4-vec2(0.,uTime*.3))*.22;g*=fa*(.55+uWave);vec3 N=normalize(vec3(g.x,1.,g.y));vec3 col;float al;
      if(cameraPosition.y<uWaterY+.0){ // vue de dessous : fenêtre de Snell
        vec3 n=-N;vec3 rf=refract(V,n,1.33);float co=max(dot(V,N),0.);float win=smoothstep(.60,.74,co+g.x*.10);vec3 up=vec3(0.);if(dot(rf,rf)>.01)up=skyCol(rf)*1.15+uSunCol*pow(max(dot(rf,uSunDir),0.),60.)*3.;vec3 rl=reflect(V,n);vec3 inn=waterFog(rl,cameraPosition.y)*1.02;float cs=texture2D(uCaus,p*.045).r;inn+=uSunCol*cs*.22;col=mix(inn,up,win);col+=uFogUp*pow(1.-abs(win*2.-1.),3.)*.35;al=1.;
        float f=1.-exp(-pow(dist*uFogDen*.9,1.35));col=mix(col,waterFog(V,cameraPosition.y),f);
      }else{ vec3 r=reflect(V,N);r.y=abs(r.y);float fr=.04+.96*pow(1.-max(dot(-V,N),0.),4.);vec3 sk=skyCol(r);col=mix(uDeep*(uSunCol*.45+uAmbT*.4),sk,clamp(fr*1.1,0.,1.));float sp=pow(max(dot(r,uSunDir),0.),260.);col+=uSunCol*smoothstep(.2,.6,sp)*2.4;
        vec2 q=p*.42-uScr*uTime*1.7;float fo=abs(fbm2(q+g*.4)-.5);float ln=smoothstep(.030,.012,fo)*smoothstep(.45,.62,vn(p*.11+7.));col=mix(col,vec3(1.)*(uSunCol*.6+uAmbT*.5),ln*uFoam*fa*1.6);al=clamp(.42+fr*.6+ln*uFoam*.5,0.,1.);float gA=1.-exp(-dist*uAirDen);col=mix(col,skyCol(normalize(vec3(V.x,.03,V.z))),gA);al=mix(al,1.,gA); }
      gl_FragColor=vec4(col,al);}` });
    this.sheets = sheets.map(([a, b, y]) => { const nx = Math.ceil(2 * this.U / 3.6), nz = Math.ceil((b - a) / 3.4), P = [], I = []; for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const s = lerp(a, b, i / nz); P.push(L.cx(s) + lerp(-this.U, this.U, j / nx), y, -s); } for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const k = i * (nx + 1) + j; I.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, this.wmat); m.renderOrder = 5; m.frustumCulled = false; this.g.add(m); this.disposables.push(g); return m; });
  }
  sky() {
    const p = this.L.pal; this.smat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...G, uStars: V(p.stars || 0), uCloud: V(p.cloud ?? .8), uMoon: V(p.moon || 0), uHill: V(Col(p.hill || '#5f8fb0')), uHillA: V(p.hills ?? 1), uAur: V(p.aurore || 0) }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*300.,1.);gl_Position=p.xyww;}',
      fragmentShader: `${GLSL_COMMON} varying vec3 vD;uniform float uStars,uCloud,uMoon,uHillA,uAur;uniform vec3 uHill;void main(){vec3 d=normalize(vD);vec3 c;if(cameraPosition.y<uWaterY){c=waterFog(d,cameraPosition.y);}else{c=skyCol(d);float y=max(d.y,.0);vec2 q=d.xz/(y+.16);float cl=fbm2(q*1.1+uTime*.008)+.35*fbm2(q*3.3-uTime*.013)-.17;float m=smoothstep(.50,.62,cl)*smoothstep(.02,.2,y);float hi=smoothstep(.52,.80,fbm2(q*1.1+uTime*.008+uSunDir.xz*.22)+.1);c=mix(c,mix(uSunCol*.62+uSkyH*.45,uSkyH*.62+uShade*.12,hi),m*uCloud);
        if(uStars>.0){vec3 sq3=d*120.,g=floor(sq3);float s=h21(g.xy+g.z*17.);c+=uStars*step(.995,s)*smoothstep(.42,.05,length(fract(sq3)-.5))*1.5*(.5+.5*sin(uTime*2.+s*900.))*smoothstep(.0,.3,y)*(1.-m*uCloud);}
        if(uAur>0.){float az2=atan(d.x,-d.z);float w1=az2*2.2+fbm2(vec2(az2*1.7,uTime*.03))*2.4;float yy=.30+.10*sin(w1*1.7+uTime*.07)+.07*sin(w1*3.1-uTime*.05);float cu=smoothstep(yy-.015,yy+.03,d.y)*exp(-max(d.y-yy,0.)*7.);float ra=.55+.45*vn(vec2(w1*9.+uTime*.25,d.y*2.));vec3 ac=mix(vec3(.25,1.,.72),vec3(.72,.38,1.),smoothstep(0.,.24,d.y-yy));c+=ac*cu*ra*uAur*smoothstep(3.0,2.2,abs(az2))*(.6+.4*vn(vec2(az2*2.+3.,uTime*.08)));}
        float sd=dot(d,uSunDir);if(uMoon>.5){float a=smoothstep(.9988-.0022,.9992-.0020,sd);c=mix(c,vec3(1.,.97,.86)*(1.5-.35*vn(d.xy*60.)),a);c+=vec3(.6,.7,1.)*pow(max(sd,0.),220.)*.7;}else c+=uSunCol*smoothstep(.9975,.9985,sd)*3.;
        vec2 az=normalize(d.xz+1e-4);for(int i=0;i<3;i++){float fi=float(i);float h=(.26-.07*fi)*(.25+fbm2(az*(2.2+fi*1.7)+fi*9.3+20.))-.02;c=mix(c,mix(uSkyH,uHill,.38+.24*fi)*(.85+.3*smoothstep(h-.12,h,d.y)),smoothstep(h+.004,h-.004,d.y)*uHillA);}}
        gl_FragColor=vec4(c,1.);}` });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), this.smat); m.frustumCulled = false; m.renderOrder = -10; this.g.add(m);
  }
  shafts() {
    const n = this.q.shafts, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = this.R(); g.setAttribute('r', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, this.shmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...G, uI: V(this.L.pal.shafts ?? .22), uLen: V(this.L.pal.shaftLen || 34) },
      vertexShader: `${GLSL_COMMON} attribute vec4 r;uniform float uLen;varying vec2 vQ;varying float vA;varying vec3 vW;void main(){float R=52.;vec2 c=cameraPosition.xz;vec2 b=(fract(r.xy-c/(2.*R)+.5)*2.-1.)*R+c;vec3 top=vec3(b.x,uWaterY-.1,b.y);vec3 ax=normalize(mix(vec3(0.,1.,0.),uSunDir,.62));float L=uLen*(.55+.6*r.z);vec3 p=top-ax*L*(1.-position.y);vec3 side=normalize(cross(ax,p-cameraPosition));p+=side*position.x*(1.+3.4*r.w)*(1.5-.5*position.y);vW=p;vQ=vec2(position.x,position.y);float ph=uTime*(.25+.3*r.z)+r.w*40.;vA=(.35+.65*sq(sin(ph)))*smoothstep(R,R*.55,length(b-c))*smoothstep(1.5,9.,length(p-cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `${GLSL_COMMON} varying vec2 vQ;varying float vA;varying vec3 vW;uniform float uI;void main(){float e=1.-vQ.x*vQ.x;e*=e;float st=.6+.4*sin(vQ.x*9.+vW.x*.3+uTime*.6);float a=e*st*vA*pow(vQ.y,1.25)*smoothstep(1.,.93,vQ.y)*uI*step(cameraPosition.y,uWaterY);gl_FragColor=vec4((uSunCol*.6+uGlow*.4)*a,1.);}` })); m.frustumCulled = false; m.renderOrder = 6; this.g.add(m);
  }
  // -- décor instancié, par tronçons
  addCol(x, y, z, r) { const k = Math.floor(-z / 8); if (!this.cols.has(k)) this.cols.set(k, []); this.cols.get(k).push([x, y, z, r]); }
  *near(z, r) { const a = Math.floor((-z - r - 14) / 8), b = Math.floor((-z + r + 14) / 8); for (let k = a; k <= b; k++) { const c = this.cols.get(k); if (c) yield* c; } }
  decorate() {
    const L = this.L, R = this.R, batches = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), Q2 = new THREE.Quaternion();
    const put = (m, x, y, z, sc, ry, tint, tilt = 0, rx = 0, rz = 0) => {
      const D = DECOR[m]; Q.setFromEuler(E.set(rx, ry, rz)); if (tilt) { this.nrm(x, z, N).lerp(up, 1 - tilt).normalize(); Q2.setFromUnitVectors(up, N); Q.premultiply(Q2); } P.set(x, y, z); S.setScalar(sc); if (Array.isArray(sc)) S.fromArray(sc); M.compose(P, Q, S); const k = m + '|' + Math.floor(-z / 26) + (L.large ? '|' + Math.floor((this.u(x, z) + 300) / 50) : ''); if (!batches.has(k)) batches.set(k, { m, a: [], c: [] }); const b = batches.get(k); b.a.push(...M.elements); b.c.push(tint.r, tint.g, tint.b);
      if (D.col) for (const c of D.col) { N.set(c[0], c[1], c[2]).applyMatrix4(M); this.addCol(N.x, N.y, N.z, c[3] * (typeof sc === 'number' ? sc : Math.min(...sc))); } const k1 = typeof sc === 'number' ? sc : 1; if (D.hide) this.hides.push([x, z, (m === 'kelp' || m === 'kelp2' ? 1.9 : 1.25) * k1]); if (D.toit) this.toits.push([x, z, D.toit * k1]); if (D.bond) this.bonds.push([x, y + D.bond[0] * k1, z, D.bond[1] * k1]);
    };
    this.put = put; const dens = this.q.decor;
    for (const d of L.decor) {
      if (d.at) { for (const a of d.at) { const [s, u, sc = 1, ry = 0, dy = 0, abs] = a, x = L.cx(s) + u + (d.route ? this.rt(s) : 0), z = -s; put(d.m, x, (abs === undefined ? this.h(x, z) : abs) + dy, z, sc, ry, tmpC.set(d.tint || '#fff'), 0, d.rx || 0, d.rz || 0); } continue; }
      const big = !!DECOR[d.m].col || DECOR[d.m].hide, n = Math.round(d.n * (big ? 1 : dens) * (L.large ? d.plus ?? 2.5 : 1)); let tries = 0, k = 0; const [c0, c1] = d.tints || ['#ffffff', '#ffffff'], A = Col(c0), B = Col(c1), sR = d.s || [-30, L.len + 45];
      while (k < n && tries++ < n * 14) {
        const s = R.r(sR[0], sR[1]), w = L.W(s); let u; const sd = R() < .5 ? -1 : 1, rl = L.large;
        if (rl && (d.z === 'sol' || d.z === 'bord')) { const c = this.rt(s); u = d.z === 'sol' ? c + sd * w * Math.pow(R(), 1.25) * 1.05 : c + sd * (rl * .56 + Math.pow(R(), 1.7) * (w - rl * .4)); if (Math.abs(u) > w + 8) continue; } else if (d.z === 'terre' || d.z === 'voute') u = sd * w * Math.pow(R(), .8) * 1.02; else if (d.z === 'sol') u = sd * w * Math.pow(R(), .7) * 1.02; else if (d.z === 'bord') u = sd * (w * .62 + R() * (w * .4 + 7)); else if (d.z === 'mur') u = sd * (w + 1 + R() * (L.ramp || 15)); else if (d.z === 'rive') u = sd * (w + 4 + R() * (this.U - w - 9)); else if (d.z === 'eau') u = sd * w * (d.in ?? .25 + R() * .75); else u = R.r(-w, w);
        const x = L.cx(s) + u, z = -s; if (d.z === 'voute') { put(d.m, x, this.hv(s, u) + .4, z, R.r(d.sc[0], d.sc[1]), R() * 6.283, tmpC.copy(A).lerp(B, R())); k++; continue; } if (d.clump && vnoise(x * .085 + d.m.length * 7, z * .085) < d.clump) continue; let y = this.h(x, z); const wy = this.waterY(s);
        if (d.z === 'rive' || d.z === 'terre') { if (y < wy + .35 || y > wy + (d.max ?? 24)) continue; } else if (d.z === 'eau') { if (y > wy - 1.2) continue; y = wy + (d.dy ?? .02); } else if (y > wy - (d.under ?? 1.4) && !L.noSurface && !d.any) continue;
        if (d.shore && (y < wy - 1.6 || y > wy + .5)) continue; if (d.clear && Math.abs(u - this.rt(s)) < d.clear) continue; this.nrm(x, z, N); if (N.y < (d.slope ?? 0)) continue; const sc = R.r(d.sc[0], d.sc[1]); tmpC.copy(A).lerp(B, R()).multiplyScalar(R.r(.86, 1.12)); put(d.m, x, y - (d.sink ?? .06) * sc, z, sc, R() * 6.283, tmpC, d.tilt ?? (big ? .3 : .55), d.tumble ? R.r(-.5, .5) : 0, d.tumble ? R.r(-.5, .5) : 0); k++;
      }
    }
    this.mats = new Map(); for (const b of batches.values()) this.batch(b);
  }
  mat(m) { const D = DECOR[m].m, key = JSON.stringify(D); if (!this.mats.has(key)) { const mt = toon({ ...D, instCol: 1, deriv: D.deriv && this.q.deriv }); mt.uniforms.uDet.value.set(...(D.det || [1, 1, 0, 0])); const p = this.L.pal; mt.uniforms.uMoss.value.set(0, 0, 0, 0); if (D.moss) { tmpC.set(p.m0 || p.t0); mt.uniforms.uMoss.value.set(tmpC.r, tmpC.g, tmpC.b, D.moss * (p.moss ?? .9)); mt.uniforms.uMossC2.value.set(p.m1 || p.t1); } let dm = null; if (D.sway) { dm = shareUniforms(depthMat({ sway: 1 }), mt); } this.mats.set(key, { mt, dm }); } return this.mats.get(key); }
  batch(b) {
    const src = this.store.get(b.m), n = b.a.length / 16, D = DECOR[b.m], { mt, dm } = this.mat(b.m), im_ = new THREE.InstancedBufferAttribute(new Float32Array(b.a), 16), ic = new THREE.InstancedBufferAttribute(new Float32Array(b.c), 3); let first = null;
    for (const geo of [src.geo, src.lod]) { if (!geo) continue; const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.setAttribute('iCol', ic); const im = new THREE.InstancedMesh(g, mt, n); im.instanceMatrix = im_; im.castShadow = !!D.sh; im.receiveShadow = true; if (dm) im.customDepthMaterial = dm; if (first) { im.boundingSphere = first.boundingSphere; first.lodM = im; im.visible = false; im.isLod = 1; } else { im.computeBoundingSphere(); im.boundingSphere.radius += 2; first = im; } this.g.add(im); this.disposables.push(g); } return first;
  }
  // -- physique
  collide(p, r, v, out) { // sphère contre terrain + décors ; renvoie la force d'impact
    let hit = 0; const N = this._n || (this._n = new THREE.Vector3()); this.porte = 0; const gh = this.h(p.x, p.z) + r * .8; if (p.y < gh) { this.nrm(p.x, p.z, N); p.y = lerp(p.y, gh, 1); const d = v.dot(N); if (d < 0) { v.addScaledVector(N, -d * 1.12); hit = Math.max(hit, -d); } if (N.y < .75) { p.x += N.x * .05; p.z += N.z * .05; } }
    for (const c of this.near(p.z, r)) { const dx = p.x - c[0], dy = p.y - c[1], dz = p.z - c[2], R = r + c[3], q = dx * dx + dy * dy + dz * dz; if (q < R * R && q > 1e-6) { const l = Math.sqrt(q); N.set(dx / l, dy / l, dz / l); if (N.y > .55) this.porte = N.y; p.addScaledVector(N, R - l); const d = v.dot(N); if (d < 0) { v.addScaledVector(N, -d * 1.15); hit = Math.max(hit, -d); } } } return hit;
  }
  flow(p, o) { // courant local
    const L = this.L, s = -p.z, u = this.u(p.x, p.z), w = L.W(s); o.set(0, 0, 0); if (L.flow) { const f = L.flow(s, u, p.y); this.dirAt(s, this._d || (this._d = new THREE.Vector3())); const prof = 1 - Math.pow(clamp(Math.abs(u) / (w + 2)), 2) * .75; o.addScaledVector(this._d, f * prof); let sh = 1; for (const c of this.near(p.z, 4)) { const dx = p.x - c[0], dz = p.z - c[2], dy = p.y - c[1]; if (Math.abs(dy) < c[3] * 1.4 && Math.abs(dx) < c[3] * 1.15 && c[3] > .9) { const back = f < 0 ? dz : -dz; if (back > 0 && back < c[3] * 4 + 3) sh = Math.min(sh, .12); } } o.multiplyScalar(sh); this.shelter = sh < 1; }
    for (const z of this.zones) { const ds = s - z.s, du = u - z.u; if (z.t === 'geyser') { const r = Math.hypot(ds, du); if (r < z.r && p.y < (z.top ?? 999)) { o.y += z.v * (1 - (r / z.r) ** 2 * .5); o.x -= du * 1.2; } } else if (z.t === 'jet') { const r = Math.hypot(du - (z.du || 0) * ds, p.y - z.y); if (ds > 0 && ds < z.l && r < z.r) { this.dirAt(s, this._d || (this._d = new THREE.Vector3())); o.addScaledVector(this._d, z.v * (1 - (r / z.r) ** 2 * .6)); o.x -= du * .8; o.y -= (p.y - z.y) * .8; } } } return o;
  }
  abri(p) { for (const [x, z, r] of this.toits) if (Math.abs(z - p.z) < r && (x - p.x) ** 2 + (z - p.z) ** 2 < r * r) return true; return false; }
  hidden(p) { for (const [x, z, r] of this.hides) if (Math.abs(z - p.z) < r && Math.abs(x - p.x) < r && (x - p.x) ** 2 + (z - p.z) ** 2 < r * r) return true; return false; }
  dispose() { this.scene.remove(this.g); this.disposables.forEach(d => d.dispose()); this.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.material) o.material.dispose(); }); }
}
