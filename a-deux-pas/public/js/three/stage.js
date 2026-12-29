// Une seule toile 3D pour toute l'application : on la déplace d'un écran à l'autre.
import * as THREE from '../../vendor/three.module.min.js';
import { mem } from '../store/base.js';

/** sans 3D sur l'appareil, un cœur remplace les portraits */
const COEUR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 24 24"><path fill="#ff8fa3" d="M12 18S5.500 14 5.500 9.600A3.500 3.500 0 0 1 12 7.700a3.500 3.500 0 0 1 6.500 1.900C18.500 14 12 18 12 18z"/></svg>');
const DOIGT = matchMedia('(pointer:coarse)').matches;
class Stage {
  constructor() { this.active = null; this.host = null; this.scale = Math.min(1, Math.max(.45, (+mem.get('finesse') || 1) * 1.2)); this.vain = 0; }
  init() {
    if (this.renderer || this.dead) return !this.dead;
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch { this.dead = true; return false; }
    const r = this.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = DOIGT ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;   // ombres plus légères sur téléphone et tablette
    r.toneMapping = THREE.NeutralToneMapping; r.setClearColor(0, 0);
    this.canvas = r.domElement; this.canvas.className = 'toile'; this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perdu = true; });   // iPhone : fréquent au retour d'une autre appli
    this.canvas.addEventListener('webglcontextrestored', () => { this.perdu = false; this.fit(true); });
    this.ro = new ResizeObserver(() => this.fit()); this.vu = true;
    this.io = new IntersectionObserver((l) => { const e = l.at(-1); if (e.target === this.host) this.vu = e.isIntersecting; });
    this.clock = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      const raw = now - this.clock; this.clock = now;
      if (!this.active || !this.host?.isConnected || document.hidden || !this.vu || this.perdu) return;
      const dt = Math.min(raw, 100) / 1000;
      this.tune(raw);
      try { this.active.update?.(dt, now / 1000); } catch (e) { if (!this.active.broken) { this.active.broken = true; console.error(e); } }
      if (this.active) { r.toneMappingExposure = this.active.exposure || 1; r.render(this.active.scene, this.active.camera); }
    };
    requestAnimationFrame(loop);
    return true;
  }
  /** Règle la finesse sur l'appareil. Une image à 30 par seconde peut aussi venir de l'économie d'énergie :
      si baisser la finesse n'accélère rien, on la rend. */
  tune(ms) {
    if (this.fige) return;
    this.pause = (this.pause || 0) - ms; if (this.pause > 0) return;             // laisse un écran neuf se poser
    const t = this.mesure ||= { n: 0, s: 0 }; t.n++; t.s += Math.min(ms, 250);
    if (t.s < 1200 || t.n < 6) return;
    const moy = t.s / t.n; this.mesure = null;
    if (this.essai) {
      const { avant, scale } = this.essai; this.essai = null;
      if (moy > avant * .9) { if (++this.vain > 1) this.fige = true; this.regle(scale); return; }
      this.vain = 0; mem.set('finesse', +this.scale.toFixed(2));
    }
    if (moy > 22 && this.scale > .5) { this.essai = { avant: moy, scale: this.scale }; this.regle(Math.max(.45, this.scale * (moy > 45 ? .65 : .8))); }
  }
  regle(k) { this.scale = k; this.pause = 500; this.fit(true); }
  show(view, host) {
    if (!this.init()) return false;
    if (this.active && this.active !== view) this.active.hidden?.();
    this.active = view;
    if (this.host !== host || this.canvas.parentNode !== host) { if (this.host) { this.ro.unobserve(this.host); this.io.unobserve(this.host); } this.host = host; this.vu = true; host.prepend(this.canvas); this.ro.observe(host); this.io.observe(host); }
    this.pause = 900; this.mesure = this.essai = null; this.fige = false; this.vain = 0; this.fit(true);
    return true;
  }
  leave(view) { if (this.active === view) this.active = null; }
  fit(force) {
    if (!this.host) return;
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    // au plus 2,6 millions de points : une grande tablette n'en calcule pas trois fois plus qu'un téléphone
    const pr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h))) * this.scale;
    if (!force && this.w === w && this.h === h) return;
    this.w = w; this.h = h;
    if (this.pr !== pr || this.tw !== w || this.th !== h) { this.pr = pr; this.tw = w; this.th = h; this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h); }
    const c = this.active?.camera;
    if (c) { if (c.isPerspectiveCamera) c.aspect = w / h; this.active.resize?.(w, h); c.updateProjectionMatrix(); }
  }
  /** planche de petites photos rendue d'un coup : dessine(i) prépare la scène du dessin i */
  planche(n, cols, size, scene, camera, dessine) {
    if (!this.init()) return COEUR;
    this.pr = 0; const r = this.renderer, pr = r.getPixelRatio(), sz = r.getSize(new THREE.Vector2()), sh = r.shadowMap.enabled, rows = Math.ceil(n / cols);
    r.setPixelRatio(1); r.setSize(cols * size, rows * size, false); r.shadowMap.enabled = false; r.setScissorTest(true); r.toneMappingExposure = 1; camera.aspect = 1;
    for (let i = 0; i < n; i++) { dessine(i); camera.updateProjectionMatrix(); const x = (i % cols) * size, y = (rows - 1 - Math.floor(i / cols)) * size; r.setViewport(x, y, size, size); r.setScissor(x, y, size, size); r.render(scene, camera); }
    const u = r.domElement.toDataURL('image/png');
    r.setScissorTest(false); r.shadowMap.enabled = sh; r.setPixelRatio(pr); r.setSize(sz.x || 1, sz.y || 1, false); r.setViewport(0, 0, sz.x || 1, sz.y || 1);
    if (this.active) { this.fit(true); r.toneMappingExposure = this.active.exposure || 1; r.render(this.active.scene, this.active.camera); }
    return u;
  }
  /** photo d'une petite scène, pour les autocollants et les vignettes */
  snap(scene, camera, w, h) {
    if (!this.init()) return COEUR;
    this.pr = 0; const r = this.renderer, pr = r.getPixelRatio(), sz = r.getSize(new THREE.Vector2());
    r.setPixelRatio(1); r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    r.toneMappingExposure = 1; r.render(scene, camera);
    const u = r.domElement.toDataURL('image/png');
    r.setPixelRatio(pr); r.setSize(sz.x || 1, sz.y || 1, false);
    if (this.active) this.fit(true);
    return u;
  }
}
export const stage = new Stage();

/** Lumière douce commune à toutes les scènes */
export function light(scene, { sky = '#ffffff', ground = '#e6d6ff', amb = 2.4, sun = '#fff3e0', power = 2.5, pos = [4, 9, 6], size = 8, map = 1024, shadow = true } = {}) {
  const h = new THREE.HemisphereLight(sky, ground, amb), d = new THREE.DirectionalLight(sun, power);
  d.position.set(...pos); d.castShadow = shadow; d.shadow.mapSize.set(map, map); d.shadow.bias = -.0006; d.shadow.normalBias = .025; d.shadow.radius = 5;
  Object.assign(d.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: .5, far: 50 });
  scene.add(h, d, d.target);
  return { hemi: h, sun: d };
}
/** place la caméra pour que la zone (w, h) autour de la cible tienne à l'écran */
export function frame(cam, target, dir, w, h, aspect) {
  const t = Math.tan(cam.fov * Math.PI / 360), d = Math.max(h / 2 / t, w / 2 / t / aspect);
  cam.position.copy(target).addScaledVector(dir, d); cam.lookAt(target);
  return d;
}
/** place une étiquette HTML au-dessus d'un point 3D */
const v = new THREE.Vector3();
export function pin(el, pos, cam, dy = 0) {
  v.copy(pos); v.y += dy; v.project(cam);
  const vis = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2;
  el.style.opacity = vis ? '' : 0;
  el.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * stage.w).toFixed(1)}px,${((1 - v.y) / 2 * stage.h).toFixed(1)}px)`;
}
