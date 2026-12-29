// Petites particules : coeurs, étoiles, flocons, éclaboussures.
import * as THREE from '../../vendor/three.module.min.js';
import { geo, clay } from './models.js';

const d = new THREE.Object3D(), col = new THREE.Color();
let ball;
const shape = (n) => n === 'ball' ? ball ||= Object.assign(new THREE.IcosahedronGeometry(.5, 2), { userData: { shared: true } }) : geo(n);

export class Burst {
  constructor(scene, name = 'heart', max = 90) {
    this.max = max; this.ps = []; this.i = 0;
    const m = clay('#ffffff', { vertex: false, rim: .5, emissive: '#ffffff', emissiveIntensity: .06 });
    this.mesh = new THREE.InstancedMesh(shape(name), m, max);
    this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    d.scale.setScalar(0); d.updateMatrix();
    for (let i = 0; i < max; i++) { this.mesh.setMatrixAt(i, d.matrix); this.mesh.setColorAt(i, col.set('#ff5d73')); }
    this.mesh.visible = false; scene.add(this.mesh);          // rien à dessiner tant que rien ne vole
  }
  emit(pos, n = 12, o = {}) {
    const { speed = 2.5, up = 2, size = .14, life = 1.1, colors = ['#ff5d73', '#ff8fa3', '#ffd23f'], gravity = 4, spread = 1, dir } = o;
    for (let k = 0; k < n; k++) {
      const i = this.i++ % this.max, a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * spread;
      this.ps[i] = { x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * r * speed + (dir?.x || 0), vy: up * (.6 + Math.random() * .8) + (dir?.y || 0), vz: Math.sin(a) * r * speed + (dir?.z || 0), s: size * (.6 + Math.random() * .8), t: 0, l: life * (.7 + Math.random() * .6), g: gravity, r: (Math.random() - .5) * 6, a: Math.random() * 6 };
      this.mesh.setColorAt(i, col.set(colors[k % colors.length]));
    }
    this.mesh.instanceColor.needsUpdate = true; this.mesh.visible = true;
  }
  update(dt) {
    let any = false;
    for (let i = 0; i < this.max; i++) {
      const p = this.ps[i]; if (!p) continue;
      any = true; p.t += dt;
      if (p.t > p.l) { d.scale.setScalar(0); this.ps[i] = null; }
      else {
        p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.r * dt;
        const k = p.t / p.l; d.position.set(p.x, p.y, p.z); d.rotation.set(0, p.a, p.a * .3);
        d.scale.setScalar(p.s * Math.min(1, k * 8) * (1 - k * k));
      }
      d.updateMatrix(); this.mesh.setMatrixAt(i, d.matrix);
    }
    if (any) this.mesh.instanceMatrix.needsUpdate = true; else this.mesh.visible = false;
  }
}

export function snowfall(n = 260, box = [16, 9, 16], size = .09) {
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * box[0]; p[i * 3 + 1] = Math.random() * box[1]; p[i * 3 + 2] = (Math.random() - .5) * box[2]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dot(), size, transparent: true, depthWrite: false, opacity: .95 }));
  m.frustumCulled = false;
  m.tick = (dt, t) => { for (let i = 0; i < n; i++) { p[i * 3 + 1] -= dt * (.7 + (i % 5) * .12); p[i * 3] += Math.sin(t + i) * dt * .25; if (p[i * 3 + 1] < 0) p[i * 3 + 1] = box[1]; } g.attributes.position.needsUpdate = true; };
  return m;
}
let dt_;
export function dot() {
  if (dt_) return dt_;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(.6, '#ffffffee'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  dt_ = new THREE.CanvasTexture(c); dt_.userData.shared = true; dt_.colorSpace = THREE.SRGBColorSpace;
  return dt_;
}
/** ombre ronde toute simple */
export function blob(r = .5, a = .28) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ map: dot(), color: '#1d1640', transparent: true, opacity: a, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .01; m.renderOrder = 1;
  return m;
}
