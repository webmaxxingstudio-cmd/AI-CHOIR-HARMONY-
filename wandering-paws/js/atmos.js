// Heure, soleil, couleurs du ciel, météo et brume : règle tous les uniformes partagés.
import * as T from '../vendor/three.module.min.js';
import { U, mats } from './mats.js';
import { WEATHERS } from './data/regions.js';
import { clamp, lerp, smooth, damp } from './util.js';
const KEYS = [[0, 0x16205A, 0x3A4C9A, 0x9FB4FF], [5, 0x1c2a72, 0x5a62ae, 0x9FB4FF], [6.6, 0x5F8AE0, 0xFFC6A0, 0xFFA560], [9.4, 0x2A78EC, 0xB4E0FF, 0xFFDC9C], [14, 0x2474EA, 0xAEE0FF, 0xFFE2A8], [17.6, 0x4F82E0, 0xFFD49A, 0xFFB45C], [19.2, 0x5A5AB4, 0xFF9A80, 0xFF9058], [20.6, 0x1F2A6C, 0x5C62A8, 0x9FB4FF], [24, 0x16205A, 0x3A4C9A, 0x9FB4FF]];
const A = new T.Color(), B = new T.Color(), set = (v, c) => v.set(c.r, c.g, c.b);
export class Atmos {
  constructor(scene, sky) {
    this.sky = sky; this.sun = new T.DirectionalLight(0xffffff, 1); this.sun.castShadow = true; const s = this.sun.shadow; s.bias = -.0006; s.normalBias = .35; s.radius = 2; s.camera.near = 20; s.camera.far = 420; scene.add(this.sun, this.sun.target); this.span = 74; this.setShadow(2048, 74); this.sunDir = new T.Vector3(0, 1, 0);
    this.w = { wind: .4, cloud: .25, fog: 1, wet: 0, snow: 0, sand: 0, heat: 0, bolt: 0 }; this.dep = 0; this.wet = 0; this.t = 0; this.weather = 'clair'; this.left = 200; this.lastRare = false; this.windA = .6; this.bolt = 9;
  }
  setShadow(size, span) { this.span = span; const s = this.sun.shadow; if (s.mapSize.x !== size) { s.mapSize.set(size, size); s.map?.dispose(); s.map = null; } Object.assign(s.camera, { left: -span, right: span, top: span, bottom: -span }); s.camera.updateProjectionMatrix(); }
  nextWeather(def, r = Math.random) { const e = Object.entries(def.weather).filter(([k]) => !(this.lastRare && WEATHERS[k].rare)); let s = e.reduce((a, b) => a + b[1], 0) * r(); for (const [k, v] of e) { s -= v; if (s <= 0) return this.setWeather(k, r); } }
  setWeather(k, r = Math.random) { this.weather = k; const W = WEATHERS[k]; this.lastRare = !!W.rare; this.left = W.rare ? 45 + r() * 30 : 150 + r() * 120; }
  update(dt, hour, def, focus, o = {}) {
    this.t += dt; if (!o.remote) { this.left -= dt; if (this.left < 0) this.nextWeather(def); } const W = WEATHERS[this.weather], w = this.w, k = .35; for (const n in w) w[n] = damp(w[n], W[n] || 0, k, dt);
    this.wet = damp(this.wet, w.wet > .3 ? 1 : 0, w.wet > .3 ? .12 : .03, dt); this.dep = damp(this.dep, w.snow > .4 ? 1 : w.sand > .5 ? .7 : 0, .05, dt);
    let i = 0; while (i < KEYS.length - 2 && hour >= KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], t = smooth(0, 1, (hour - a[0]) / (b[0] - a[0])); const mix = j => A.setHex(a[j]).lerp(B.setHex(b[j]), t);
    const night = clamp(1 - smooth(5.2, 6.9, hour) + smooth(19.3, 20.8, hour)); const cloudy = smooth(.55, 1, w.cloud) * .75; const grey = (c, k2) => { const l = c.r * .3 + c.g * .6 + c.b * .1; c.r = lerp(c.r, l * 1.0, k2); c.g = lerp(c.g, l * 1.03, k2); c.b = lerp(c.b, l * 1.12, k2); return c; };
    set(U.uTop.value, grey(mix(1), cloudy * .7).multiplyScalar(1 - cloudy * .25)); set(U.uHor.value, grey(mix(2), cloudy * .6).multiplyScalar(1 - cloudy * .2)); const sc = mix(3); set(U.uSunCol.value, sc); const sandy = w.sand; if (sandy > .02) { B.setHex(0xeeb066).multiplyScalar(lerp(1, .22, night)); U.uHor.value.lerp(new T.Vector3(B.r, B.g, B.b), clamp(sandy * .6)); U.uTop.value.lerp(new T.Vector3(B.r * .8, B.g * .75, B.b * .8), clamp(sandy * .4)); }
    // course du soleil ; la nuit, la lune prend le relais comme source d'ombre
    const day = (hour - 6) / 13.6, el = Math.sin(clamp(day) * Math.PI), az = lerp(-1.25, 1.35, clamp(day)); const moonT = ((hour + 24 - 19.6) % 24) / 10.6; const isDay = hour > 6 && hour < 19.6; const D = this.sunDir; if (isDay) D.set(Math.sin(az) * .95, .22 + el * .85, .30 + Math.cos(az) * .42).normalize(); else { const m = clamp(moonT); D.set(Math.cos(m * 3) * .7, .35 + Math.sin(m * Math.PI) * .6, -.45).normalize(); }
    if (o.indoor) D.set(.42, .82, -.40).normalize();
    U.uSun.value.copy(D); this.sky.material.uniforms.uMoon.value.copy(D); const dayK = 1 - night; this.sky.material.uniforms.uDay.value = isDay ? 1 - smooth(19.2, 19.6, hour) - (1 - smooth(6, 6.4, hour)) : 0; const edge = Math.min(1, isDay ? smooth(6, 6.7, hour) * (1 - smooth(18.95, 19.6, hour)) : smooth(19.6, 20.4, hour < 12 ? 24 : hour) * (1 - (hour < 12 ? smooth(5.3, 6, hour) : 0)));
    const T1 = def.tint, warm = smooth(9.5, 6.6, hour) * dayK + smooth(16.4, 18.6, hour) * dayK; const L = U.uLight.value, S = U.uShade.value; const bright = lerp(.34, 1.06, dayK) * (1 - cloudy * .30) * lerp(.55, 1, edge); L.set(T1.light[0] * lerp(.62, lerp(1, 1.12, warm), dayK), T1.light[1] * lerp(.80, lerp(1, .88, warm), dayK), T1.light[2] * lerp(1.65, lerp(1, .66, warm), dayK)).multiplyScalar(bright); const sh = lerp(.24, .80, dayK) * (1 + cloudy * .12); S.set(T1.shadow[0] * lerp(.80, 1 + warm * .10, dayK), T1.shadow[1] * lerp(.95, 1 - warm * .06, dayK), T1.shadow[2] * lerp(1.55, 1, dayK)).multiplyScalar(sh);
    U.uNight.value = night; U.uCloud.value = w.cloud; U.uHeat.value = w.heat * dayK; U.uWet.value = this.wet; const dc = w.sand > .1 || def.id === 'desert' ? 0xf0c078 : 0xf4f9ff; A.setHex(dc); U.uDep.value.set(A.r, A.g, A.b, def.id === 'neige' ? Math.max(.30, this.dep * .8) : this.dep * .6);
    U.uFogC.value.copy(U.uHor.value).lerp(U.uTop.value, .18); const pre = smooth(5.6, 6.8, hour) * (1 - smooth(7.4, 9, hour)); U.uFogD.value = .00118 * (w.fog + pre * .8) * (o.fogK || 1); const gust = .75 + .25 * Math.sin(this.t * .31) * Math.sin(this.t * .13 + 1); this.windA += dt * .01 * Math.sin(this.t * .05); U.uWind.value.set(Math.cos(this.windA), Math.sin(this.windA), w.wind * gust); U.uTime.value = this.t % 3600;
    U.uIndoor.value = o.indoor ? 1 : 0; if (o.indoor) { U.uLight.value.set(lerp(.84, .97, dayK), lerp(.70, .90, dayK), lerp(.62, .80, dayK)); U.uShade.value.set(lerp(.40, .62, dayK), lerp(.32, .50, dayK), lerp(.52, .74, dayK)); U.uFogD.value = 0; U.uWet.value = 0; U.uHeat.value = 0; U.uDep.value.w = 0; }

    const su = this.sky.material.uniforms; su.uAur.value = def.id === 'neige' ? night * (1 - cloudy) : 0; su.uRidge.value = { prairies: 0, desert: 1, neige: 2, tropiques: 3 }[def.id]; A.setHex(def.pal.rock2); su.uRk.value.set(A.r, A.g, A.b);
    // la carte d'ombre se cale sur ses propres pixels
    const tx = this.span * 2 / this.sun.shadow.mapSize.x, up = new T.Vector3(0, 1, 0), z = D.clone(), x = up.clone().cross(z).normalize(), y = z.clone().cross(x), f = focus; const px = Math.round(f.dot(x) / tx) * tx, py = Math.round(f.dot(y) / tx) * tx, pz = f.dot(z); this.sun.target.position.copy(x).multiplyScalar(px).addScaledVector(y, py).addScaledVector(z, pz); this.sun.position.copy(this.sun.target.position).addScaledVector(z, 200); this.sun.target.updateMatrixWorld();
    { const s = this.sun.shadow; s.autoUpdate = !this.half; if (this.half && (this.tick = !this.tick)) s.needsUpdate = true; } // ombres une image sur deux aux réglages légers
    this.flash = 0; if (w.bolt > .5) { this.bolt -= dt; if (this.bolt < 0) { this.bolt = 7 + Math.random() * 14; this.flash = 1; } } return this;
  }
}

