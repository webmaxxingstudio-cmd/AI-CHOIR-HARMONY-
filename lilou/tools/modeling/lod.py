"""Versions allégées des décors et de la petite faune, réunies dans un seul fichier : python3 lod.py ../../assets/models"""
import sys, json, struct, numpy as np, fast_simplification as fs
from scipy.spatial import cKDTree
from sculpt import write_glb, Mesh
D = sys.argv[1]
T = dict(corail1=620, corail2=620, corail3=620, corail_table=480, corail_cerveau=420, eponge=520, gorgone=700, anemone=460, kelp=800, kelp2=700, champignon=460, vers=460, cheminee=480, rocher1=360, rocher2=360, rocher3=380, rocher4=260, arche=900, mangrove=1150, tronc=520, arbre=1000, arbre_rose=1000, saule=1100, sapin=950, roseau=330, nenuphar=260, lotus=260, tonneau=460, coffre=700, colonne=420, lanterne=420, epave=6500, etoile=300, palourde=450, buisson=380, champi_rebond=460, loutre_neige=520, lampion=360, cactus=420, palmier=560, stalactite=300, fougere=260,
         meduse=620, herbier=190, herbier_rose=170, herbe=130, fleurs=170, f_angel=420, f_clown=460, f_koi=460, f_perche=460, f_sardine=340, f_tang=460)
CT = {5120: np.int8, 5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)
def read(n):
    b = open(f'{D}/{n}.glb', 'rb').read(); k = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+k]); B = b[28+k:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = CT[a['componentType']]; c = NC[a['type']]; sz = np.dtype(t).itemsize*c; st = v.get('byteStride') or sz; o = v.get('byteOffset', 0)+a.get('byteOffset', 0)
        r = np.frombuffer(B, np.uint8, count=st*(a['count']-1)+sz, offset=o); r = np.stack([r[i*st:i*st+sz] for i in range(a['count'])]).copy().view(t).reshape(-1, c); return r.astype(np.float64)/(np.iinfo(t).max if a.get('normalized') else 1)
    p = next(m for m in j['meshes'] if m['name'] == 'body')['primitives'][0]; at = p['attributes']; return acc(at['POSITION']), acc(at['NORMAL']), acc(at['COLOR_0']), acc(at['_RIG']) if '_RIG' in at else None, acc(p['indices']).astype(int).reshape(-1, 3)
out = {}
for n, t in T.items():
    v, nr, c, rg, f = read(n); q = np.round(v/2e-4).astype(int); _, ix, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); wv = v[ix]; wf = inv[f]; wf = wf[(wf[:, 0] != wf[:, 1]) & (wf[:, 1] != wf[:, 2]) & (wf[:, 0] != wf[:, 2])]
    V, Fc = fs.simplify(wv.astype(np.float32), wf.astype(np.int32), target_count=t, agg=6); u = np.unique(Fc); rm = np.full(len(V), -1); rm[u] = np.arange(len(u)); V = V[u]; Fc = rm[Fc]
    _, k = cKDTree(v).query(V, k=3); k0 = k[:, 0]; N = nr[k].mean(1); bad = np.linalg.norm(N, axis=1) < .3; N[bad] = nr[k0][bad]; N /= np.linalg.norm(N, axis=1, keepdims=True)+1e-9; C = c[k].mean(1)
    m = Mesh(V, N, C[:, :3]**2, Fc, em=C[:, 3]); m.rig = rg[k0] if rg is not None else np.zeros((len(V), 4)); out[n] = m; print(n, len(f), '->', len(Fc))
write_glb(f'{D}/lods.glb', out)
