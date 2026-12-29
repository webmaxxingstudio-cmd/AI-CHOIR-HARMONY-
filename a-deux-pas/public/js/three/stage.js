// Une seule toile 3D pour toute l'application : on la déplace d'un écran à l'autre.
import * as THREE from 'three';

class Stage {
  constructor() { this.active = null; this.host = null; this.scale = 1; this.slow = 0; }
  init() {
    if (this.renderer || this.dead) return !this.dead;
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch { this.dead = true; return false; }
    const r = this.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.NeutralToneMapping; r.setClearColor(0, 0);
    this.canvas = r.domElement; this.canvas.className = 'toile'; this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    this.ro = new ResizeObserver(() => this.fit()); this.vu = true;
    this.io = new IntersectionObserver((l) => { const e = l.at(-1); if (e.target === this.host) this.vu = e.isIntersecting; });
    this.clock = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      const raw = now - this.clock; this.clock = now;
      if (!this.active || !this.host?.isConnected || document.hidden || !this.vu) return;
      const dt = Math.min(raw, 100) / 1000;
      this.tune(raw);
      try { this.active.update?.(dt, now / 1000); } catch (e) { if (!this.active.broken) { this.active.broken = true; console.error(e); } }
      if (this.active) { r.toneMappingExposure = this.active.exposure || 1; r.render(this.active.scene, this.active.camera); }
    };
    requestAnimationFrame(loop);
    return true;
  }
  /** baisse la finesse si l'appareil peine */
  tune(ms) {
    if (ms > 200) return;
    this.slow = this.slow * .95 + (ms > 30 ? 1 : 0) * .05;
    if (this.slow > .75 && this.scale > .55) { this.scale -= .15; this.slow = 0; this.fit(true); }
  }
  show(view, host) {
    if (!this.init()) return false;
    if (this.active && this.active !== view) this.active.hidden?.();
    this.active = view;
    if (this.host !== host || this.canvas.parentNode !== host) { if (this.host) { this.ro.unobserve(this.host); this.io.unobserve(this.host); } this.host = host; this.vu = true; host.prepend(this.canvas); this.ro.observe(host); this.io.observe(host); }
    this.fit(true);
    return true;
  }
  leave(view) { if (this.active === view) this.active = null; }
  fit(force) {
    if (!this.host) return;
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    const pr = Math.min(devicePixelRatio || 1, 2) * this.scale;
    if (!force && this.w === w && this.h === h) return;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h);
    const c = this.active?.camera;
    if (c) { if (c.isPerspectiveCamera) c.aspect = w / h; this.active.resize?.(w, h); c.updateProjectionMatrix(); }
  }
  /** planche de petites photos rendue d'un coup : dessine(i) prépare la scène du dessin i */
  planche(n, cols, size, scene, camera, dessine) {
    if (!this.init()) return '';
    const r = this.renderer, pr = r.getPixelRatio(), sz = r.getSize(new THREE.Vector2()), sh = r.shadowMap.enabled, rows = Math.ceil(n / cols);
    r.setPixelRatio(1); r.setSize(cols * size, rows * size, false); r.shadowMap.enabled = false; r.setScissorTest(true); r.toneMappingExposure = 1; camera.aspect = 1;
    for (let i = 0; i < n; i++) { dessine(i); camera.updateProjectionMatrix(); const x = (i % cols) * size, y = (rows - 1 - Math.floor(i / cols)) * size; r.setViewport(x, y, size, size); r.setScissor(x, y, size, size); r.render(scene, camera); }
    const u = r.domElement.toDataURL('image/png');
    r.setScissorTest(false); r.shadowMap.enabled = sh; r.setPixelRatio(pr); r.setSize(sz.x || 1, sz.y || 1, false); r.setViewport(0, 0, sz.x || 1, sz.y || 1);
    if (this.active) { this.fit(true); r.toneMappingExposure = this.active.exposure || 1; r.render(this.active.scene, this.active.camera); }
    return u;
  }
  /** photo d'une petite scène, pour les autocollants et les vignettes */
  snap(scene, camera, w, h) {
    if (!this.init()) return '';
    const r = this.renderer, pr = r.getPixelRatio(), sz = r.getSize(new THREE.Vector2());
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
