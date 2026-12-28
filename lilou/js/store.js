// Chargement des modèles et textures (avec progression)
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { G } from './materials.js';
const NAMES = 'acc_fleur acc_koi acc_leurre acc_lotus acc_lune acc_paille acc_tricorne buisson cactus cauchemar champi_rebond crabe_titan croco fougere herisson hibou lampion lapin loutre_neige oiseau palmier pim_braise pim_citrouille pim_etoile pim_sakura pim_sorcier serpent stalactite ancre anemone arbre arbre_rose arche baleine barracuda barre baudroie brochet caisse canard canon champignon cheminee coffre colonne conque corail1 corail2 corail3 corail_cerveau corail_table crabe cristal epave eponge etoile f_angel f_clown f_koi f_perche f_sardine f_tang fleurs fugu gorgone grenouille herbe herbier herbier_rose hippocampe kelp kelp2 koi lanterne libellule lotus lotus_ferme mangrove manta meduse megalodon murene nenuphar otter palourde papillon pim pont portail requin rocher1 rocher2 rocher3 rocher4 roseau sapin saule scie silure tonneau tortue tronc vers'.split(' ');
const base = new URL('../assets/', import.meta.url).href;
export class Store {
  constructor() { this.m = new Map(); }
  get(n) { const x = this.m.get(n); if (!x) throw new Error('modèle absent : ' + n); return x; }
  async load(cb) {
    const gl = new GLTFLoader(), tl = new THREE.TextureLoader(); let done = 0; const todo = [...NAMES], tot = NAMES.length + 3, tick = () => cb(++done / tot);
    const retry = async f => { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i > 2) throw e; await new Promise(r => setTimeout(r, 400 * (i + 1))); } };
    const tex = async (u, k) => { const t = await retry(() => tl.loadAsync(base + 'tex/' + u)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; G[k].value = t; tick(); };
    const work = async () => { for (let n; (n = todo.shift());) { const g = await retry(() => gl.loadAsync(base + 'models/' + n + '.glb')); let geo = null, eyes = null; g.scene.traverse(o => { if (o.isMesh) { if (o.name.startsWith('eyes')) eyes = o.geometry; else geo = o.geometry; } }); this.m.set(n, { geo, eyes, ex: g.scene.userData, scene: g.scene }); tick(); } };
    await Promise.all([tex('detailA.jpg', 'uDA'), tex('detailB.jpg', 'uDB'), retry(() => gl.loadAsync(base + 'models/lods.glb')).then(g => { this.lod = {}; g.scene.traverse(o => { if (o.isMesh) this.lod[o.name] = o.geometry; }); tick(); }), ...Array.from({ length: 8 }, work)]); for (const n in this.lod) this.m.get(n).lod = this.lod[n];
  }
}
