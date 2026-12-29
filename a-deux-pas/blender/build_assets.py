"""Sculpte toutes les formes, les nettoie avec Blender, et écrit public/assets/models.js

    pip install bpy numpy scikit-image
    python blender/build_assets.py [nom ...]        (sans nom : tout reconstruire)
"""
import base64, hashlib, inspect, json, os, pickle, sys
import numpy as np
import bpy, bmesh
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sdf
from shapes import SHAPES, head0, HAIRS

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'assets', 'models.js')
CACHE = os.environ.get('MODELS_CACHE', '/tmp/a-deux-pas-models')
os.makedirs(CACHE, exist_ok=True)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def blender_clean(V, T, tris):
    """fusion, décimation et triangulation par Blender"""
    me = bpy.data.meshes.new('m')
    me.from_pydata(V.tolist(), [], T.tolist())
    ob = bpy.data.objects.new('m', me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    sm = ob.modifiers.new('s', 'SMOOTH'); sm.factor = .5; sm.iterations = 1
    if len(T) > tris:
        d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = tris / len(T)
    dg = bpy.context.evaluated_depsgraph_get()
    m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bm = bmesh.new(); bm.from_mesh(m2)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.verts.ensure_lookup_table(); bm.verts.index_update()
    V2 = np.array([v.co[:] for v in bm.verts])
    T2 = np.array([[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    bpy.data.objects.remove(ob)
    return V2, T2


def build(name, s):
    V, T = sdf.mesh(s['f'], s['lo'], s['hi'], s['step'])
    V, T = blender_clean(V, T, s['tris'])
    for _ in range(2):                                   # recolle les points sur la forme exacte
        N = sdf.normals(s['f'], V)
        V = V - N * np.clip(s['f'](V)[0], -.02, .02)[:, None]
    N = sdf.normals(s['f'], V, 4e-3)
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    if (fn * N[T[:, 0]]).sum() < 0:
        T = T[:, ::-1]
    _, C = s['f'](V)
    ao = sdf.occlusion(s['near'] or s['f'], V, N, s['reach'])
    ao = (.42 + .58 * ao)[:, None]
    warm = np.array([1.0, .93, .93]) ** ((1 - ao) * 3)     # les creux restent chauds, jamais gris
    return V, N, srgb(C) * ao * warm, T


def face_patch(f, x, y0, y1, n=22, z0=.7):
    """calque collé sur le visage : on y dessine les yeux et la bouche"""
    X, Y = np.meshgrid(np.linspace(-x, x, n), np.linspace(y0, y1, n))
    P = np.stack([X.ravel(), Y.ravel(), np.full(n * n, z0)], 1)
    for _ in range(90):
        P[:, 2] -= np.clip(f(P)[0], -.05, .05) * .8
    N = sdf.normals(f, P, 6e-3)
    UV = np.stack([(P[:, 0] + x) / (2 * x), (P[:, 1] - y0) / (y1 - y0)], 1)
    i = np.arange(n * n).reshape(n, n)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    return P + N * .004, N, UV, np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])


def main():
    only = set(sys.argv[1:])
    if os.environ.get('SHARD'):                          # SHARD=0/4 : remplit seulement une part du cache
        i, n = map(int, os.environ['SHARD'].split('/'))
        for name in list(SHAPES)[i::n]:
            path = os.path.join(CACHE, name + '.pkl')
            if (only and name in only) or not os.path.exists(path):
                pickle.dump(build(name, SHAPES[name]), open(path, 'wb'))
        return
    head = {}
    blob = bytearray()

    def put(arr):
        while len(blob) % 4:
            blob.append(0)
        o = len(blob); blob.extend(arr.tobytes()); return o

    def store(name, V, N, T, C=None, UV=None):
        lo, hi = V.min(0), V.max(0)
        q = np.round((V - lo) / np.maximum(hi - lo, 1e-9) * 65535).astype('<u2')
        e = dict(v=len(V), t=len(T), lo=[round(float(x), 5) for x in lo], hi=[round(float(x), 5) for x in hi],
                 p=put(q), n=put(np.round(np.clip(N, -1, 1) * 127).astype('i1')), i=put(T.astype('<u2')))
        if C is not None: e['c'] = put(np.round(np.clip(C, 0, 1) * 255).astype('u1'))
        if UV is not None: e['u'] = put(np.round(np.clip(UV, 0, 1) * 65535).astype('<u2'))
        head[name] = e

    src = open(os.path.join(HERE, 'sdf.py')).read()
    for name, s in SHAPES.items():
        path = os.path.join(CACHE, name + '.pkl')
        if (only and name not in only and os.path.exists(path)) or (not only and os.path.exists(path) and os.environ.get('REUSE')):
            r = pickle.load(open(path, 'rb'))
        else:
            r = build(name, s); pickle.dump(r, open(path, 'wb'))
            print(f'{name:16s} {len(r[0]):6d} pts {len(r[3]):6d} tri', flush=True)
        store(name, r[0], r[1], r[3], C=r[2])
    store('face', *(lambda a: (a[0], a[1], a[3]))(fp := face_patch(head0, .37, .09, .64)), UV=fp[2])
    from shapes import SHAPES as Sh
    for p in ('cat', 'shiba', 'lapin', 'dragon'):
        fp = face_patch(Sh[p + '_head']['f'], .235, .0, .33)
        store(p + '_face', fp[0], fp[1], fp[3], UV=fp[2])
    with open(OUT, 'w') as fh:
        fh.write('// Généré par blender/build_assets.py : ne pas modifier à la main.\n')
        fh.write('export const index = ' + json.dumps(head, separators=(',', ':')) + ';\n')
        fh.write('export const data = "' + base64.b64encode(bytes(blob)).decode() + '";\n')
    print('models.js', os.path.getsize(OUT) // 1024, 'Ko,', sum(h['v'] for h in head.values()), 'points')


main()
