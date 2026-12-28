"""Mini-studio de sculpture : champs de distance (SDF) -> maillage optimisé -> GLB.
Repère : +Z avant, +Y haut, +X gauche de l'animal."""
import numpy as np, json, struct
from skimage.measure import marching_cubes
from scipy.interpolate import PchipInterpolator
import fast_simplification
F = np.float32
def hexc(h):  # sRGB hex -> linéaire
    h = h.lstrip('#'); h = h if len(h) == 6 else ''.join(q*2 for q in h); c = np.array([int(h[i:i+2], 16)/255 for i in (0, 2, 4)])
    return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4).astype(F)
C = lambda c: hexc(c) if isinstance(c, str) else np.asarray(c, F)
def norm(v): v = np.asarray(v, F); return v/(np.linalg.norm(v, axis=-1, keepdims=True)+1e-9)
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def mix(a, b, t): t = np.asarray(t)[..., None]; return a*(1-t)+b*t
def noise3(p, seed=0):
    p = np.asarray(p, F); i = np.floor(p).astype(np.int64); f = p-i; f = f*f*(3-2*f); r = 0
    def h(x, y, z): n = (x*374761393+y*668265263+z*2147483647+seed*1274126177) & 0xffffffff; n = ((n ^ (n >> 13))*1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff)/65535.
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                r = r+h(i[..., 0]+dx, i[..., 1]+dy, i[..., 2]+dz)*np.where(dx, f[..., 0], 1-f[..., 0])*np.where(dy, f[..., 1], 1-f[..., 1])*np.where(dz, f[..., 2], 1-f[..., 2])
    return r.astype(F)
def fbm(p, o=4, seed=0): p = np.asarray(p, F); return sum(noise3(p*2**i, seed+i)*.5**i for i in range(o))/sum(.5**i for i in range(o))
# ---- primitives
def rot(ax=0, ay=0, az=0):
    ax, ay, az = np.radians([ax, ay, az]); cx, sx, cy, sy, cz, sz = np.cos(ax), np.sin(ax), np.cos(ay), np.sin(ay), np.cos(az), np.sin(az)
    return (np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])@np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])@np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])).astype(F)
def ell(c, r, R=None):
    c, r = np.array(c, F), np.array(r, F)
    def d(P):
        q = P-c
        if R is not None: q = q@R
        k0 = np.linalg.norm(q/r, axis=-1); k1 = np.linalg.norm(q/(r*r), axis=-1); return k0*(k0-1)/(k1+1e-6)
    return d
def rcone(a, b, r1, r2, sq=(1, 1, 1)):
    sq = np.array(sq, F); a, b = np.array(a, F)/sq, np.array(b, F)/sq; m = float(sq.min())
    def d(P):
        p = P/sq; ba = b-a; t = np.clip(((p-a)@ba)/(ba@ba), 0, 1); return (np.linalg.norm(p-a-t[..., None]*ba, axis=-1)-(r1+(r2-r1)*t))*m
    return d
def torus(c, R0, r, Rm=None, sy=1):
    c = np.array(c, F)
    def d(P):
        q = P-c
        if Rm is not None: q = q@Rm
        return np.hypot(np.hypot(q[..., 0], q[..., 2])-R0, q[..., 1]/sy)-r
    return d
def loft(keys, cx=0., p=2.0):
    """corps par profils : keys = [(z, largeur, haut, bas, yc)], section superelliptique d'exposant p"""
    k = np.array(sorted(keys), np.float64); f = [PchipInterpolator(k[:, 0], k[:, i]) for i in range(1, 5)]; z0, z1 = k[0, 0], k[-1, 0]
    def d(P):
        z = np.clip(P[..., 2], z0, z1); w, u, l, y = [g(z).astype(F) for g in f]
        dy = P[..., 1]-y; h = np.where(dy > 0, u, l); w = np.maximum(w, 1e-3); h = np.maximum(h, 1e-3)
        e = (np.abs((P[..., 0]-cx)/w)**p+np.abs(dy/h)**p)**(1/p)
        dr = (e-1)*np.minimum(w, h)*.85; dz = np.abs(P[..., 2]-z); return np.where(dz > 0, np.hypot(np.maximum(dr, 0), dz), dr)
    d.f = f; return d
def smin(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*(1-h)+a*h-k*h*(1-h)
class Sculpt:
    def __init__(s, tau=.006): s.parts = []; s.cuts = []; s.tau = tau; s.paint = None; s.disp = None
    def add(s, d, col, bone=0, k=.05, emis=0., rig=None): s.parts.append((d, C(col), bone, k, emis, rig)); return s
    def mir(s, fn, col, bone=(0, 0), **kw):
        for i, sx in enumerate((1, -1)): s.add(fn(sx), col, bone[i], **kw)
        return s
    def cut(s, d, col, k=.01, emis=0.): s.cuts.append((d, C(col), k, emis)); return s
    def D(s, P):
        d = None
        for f, _, _, k, _, _ in s.parts: x = f(P); d = x if d is None else smin(d, x, max(k, 1e-5))
        if s.disp is not None: d = d+s.disp(P)
        for f, _, k, _ in s.cuts: x = -f(P); d = -smin(-d, -x, max(k, 1e-5))
        return d
    def grad(s, P, e): return norm(np.stack([s.D(P+np.eye(3, dtype=F)[i]*e)-s.D(P-np.eye(3, dtype=F)[i]*e) for i in range(3)], -1))
    def hit(s, o, d, tmax=5, n=600, inside=True):
        """premier point de surface le long du rayon (depuis l'intérieur -> dernière sortie)"""
        o, d = np.array(o, F), norm(d); t = np.linspace(0, tmax, n); v = s.D(o+t[:, None]*d); ins = np.where(v < 0)[0]
        return o+t[ins[-1] if inside else ins[0]]*d if len(ins) else o
    def mesh(s, lo, hi, h, tris, nb=1, skin_tau=.03, ao=(.02, .05, .1, .18), aos=.8):
        lo, hi = np.array(lo, F), np.array(hi, F); ax = [np.arange(lo[i], hi[i]+h, h, dtype=F) for i in range(3)]
        vol = np.empty([len(a) for a in ax], F); yz = np.stack(np.meshgrid(ax[1], ax[2], indexing='ij'), -1)
        for a in range(0, len(ax[0]), 16):
            xs = ax[0][a:a+16]; P = np.empty((len(xs),)+yz.shape[:2]+(3,), F); P[..., 0] = xs[:, None, None]; P[..., 1:] = yz; vol[a:a+16] = s.D(P)
        v, f, _, _ = marching_cubes(vol, 0, spacing=(h, h, h), gradient_direction='descent'); v = (v+lo).astype(F)
        if len(f) > tris: v, f = fast_simplification.simplify(v, f.astype(np.int32), target_count=tris, agg=4)
        v = v.astype(F)
        for _ in range(3): g = s.grad(v, h*.5); v = v-g*np.clip(s.D(v), -h*.5, h*.5)[:, None]*.8
        n = s.grad(v, h*.7); ds = np.stack([p[0](v) for p in s.parts], -1); m = ds.min(-1, keepdims=True)
        w = np.exp(-(ds-m)/s.tau); w /= w.sum(-1, keepdims=True); col = w@np.stack([p[1] for p in s.parts]); em = w@np.array([p[4] for p in s.parts], F)
        bw = np.zeros((len(v), nb), F); wb = np.exp(-(ds-m)/skin_tau)
        for i, p in enumerate(s.parts): bw[:, p[2]] = np.maximum(bw[:, p[2]], wb[:, i])
        rig = np.zeros((len(v), 4), F)
        for i, p in enumerate(s.parts):
            if p[5] is not None: rig += w[:, i:i+1]*np.array(p[5](v) if callable(p[5]) else p[5], F)
        for d, cc, k, e in s.cuts: t = ss(h*1.6, h*.2, np.abs(d(v))); col = mix(col, cc, t); em = em*(1-t)+e*t
        if s.paint: col, em = s.paint(v, n, col.astype(F), em)
        occ = sum(np.clip(s.D(v+n*t)/t, 0, 1) for t in ao)/len(ao); occ = 1-aos*(1-occ); tint = np.array([1., .95, .97], F)
        col = col*(occ[:, None]**(1.15*tint))
        return Mesh(v, n, col, f, em=em, rig=rig, bw=bw)
class Mesh:
    def __init__(s, v, n, col, f, em=None, rig=None, bw=None, uv=None):
        s.v, s.f = np.asarray(v, F), np.asarray(f, np.int64); N = len(s.v); s.n = np.asarray(n, F) if n is not None else s.calc_n()
        col = np.asarray(C(col), F); s.c = np.tile(col, (N, 1)) if col.ndim == 1 else col
        s.em = np.zeros(N, F) if em is None else np.broadcast_to(np.asarray(em, F), (N,)).copy()
        s.rig = np.zeros((N, 4), F) if rig is None else np.broadcast_to(np.asarray(rig, F), (N, 4)).copy()
        s.bw = bw; s.uv = uv
    def calc_n(s):
        n = np.zeros_like(s.v); a, b, c = (s.v[s.f[:, i]] for i in range(3)); fn = np.cross(b-a, c-a)
        for i in range(3): np.add.at(n, s.f[:, i], fn)
        return norm(n)
    def bone(s, i, nb): s.bw = np.zeros((len(s.v), nb), F); s.bw[:, i] = 1; return s
    def xf(s, M=None, t=(0, 0, 0), sc=1):
        v = s.v*np.asarray(sc, F); n = s.n/np.asarray(sc, F)
        if M is not None: v, n = v@M.T, n@M.T
        f = s.f if np.prod(np.broadcast_to(sc, 3)) > 0 else s.f[:, ::-1]
        return Mesh(v+np.array(t, F), norm(n), s.c, f, s.em, s.rig, s.bw, s.uv)
def merge(ms):
    o = 0; fs = []
    for m in ms: fs.append(m.f+o); o += len(m.v)
    cat = lambda k: np.concatenate([getattr(m, k) for m in ms]) if all(getattr(m, k) is not None for m in ms) else None
    return Mesh(cat('v'), cat('n'), cat('c'), np.concatenate(fs), cat('em'), cat('rig'), cat('bw'), cat('uv'))
def sphere(c, r, col, nu=14, nv=9, em=0., rig=None):
    u, v = np.meshgrid(np.linspace(0, 2*np.pi, nu+1), np.linspace(0, np.pi, nv+1)); d = np.stack([np.sin(v)*np.cos(u), np.cos(v), np.sin(v)*np.sin(u)], -1).reshape(-1, 3)
    return Mesh(d*np.asarray(r, F)+np.array(c, F), norm(d/np.asarray(r, F)), col, grid_f(nv+1, nu+1)[:, ::-1], em, rig)
def grid_f(r, c): i = np.arange((r-1)*c).reshape(r-1, c)[:, :-1].ravel(); return np.concatenate([np.stack([i, i+1, i+c], -1), np.stack([i+1, i+c+1, i+c], -1)])
def tube(pts, rad, col, nu=6, em=0., rig=None, res=None):
    pts = np.array(pts, F)
    if res: t = np.linspace(0, 1, len(pts)); pts = PchipInterpolator(t, pts)(np.linspace(0, 1, res)).astype(F)
    n = len(pts); rad = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(rad)), rad) if np.ndim(rad) else np.full(n, rad)
    T = norm(np.gradient(pts, axis=0)); up = np.array([0, 1, 0], F) if abs(T[0, 1]) < .9 else np.array([1, 0, 0], F); vs = []; ns = []
    for i in range(n):
        s_ = norm(np.cross(up, T[i])); up = np.cross(T[i], s_); a = np.linspace(0, 2*np.pi, nu+1)[:, None]; d = np.cos(a)*s_+np.sin(a)*up; ns.append(d); vs.append(pts[i]+d*rad[i])
    c = np.asarray(C(col) if not isinstance(col, list) else 0, F)
    if isinstance(col, list): c = np.repeat(mix(np.tile(C(col[0]), (n, 1)), C(col[1]), np.linspace(0, 1, n)), nu+1, 0)
    r = None if rig is None else (np.repeat(np.array([rig(t) for t in np.linspace(0, 1, n)], F), nu+1, 0) if callable(rig) else rig)
    e = np.repeat([em(t) for t in np.linspace(0, 1, n)], nu+1) if callable(em) else em
    return Mesh(np.concatenate(vs), np.concatenate(ns), c, grid_f(n, nu+1), e, r)
def cone(base, tip, r, col, nu=7, rig=None, bend=(0, 0, 0), n=4, em=0.):
    b, t = np.array(base, F), np.array(tip, F); u = np.linspace(0, 1, n+1)[:, None]; p = b+(t-b)*u+np.array(bend, F)*(u*(1-u)*4)
    return tube(p, [r*(1-x**1.6)+r*.08 for x in np.linspace(0, 1, n+1)], col, nu, em, rig)
def fin(base, tip, cols, rows=7, cols_n=22, scallop=.06, rib=.012, ribs=7, bulge=(0, 0, 0), flap=0., wob=0., edge=None, em=0., rigb=None, thick=0):
    """nageoire : nappe entre une courbe d'attache et une courbe de bord, nervures et bord festonné"""
    def cv(c, n): c = np.array(c, F); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))+np.arange(1, len(c))*1e-5]; return PchipInterpolator(d/d[-1], c)(np.linspace(0, 1, n)).astype(F)
    B, T = cv(base, cols_n), cv(tip, cols_n); u = np.linspace(0, 1, cols_n); s_ = np.abs(np.sin(u*np.pi*ribs)); T = B+(T-B)*(1-scallop+scallop*s_**.6)[:, None]
    t = np.linspace(0, 1, rows)[:, None, None]; V = B+(T-B)*t+np.array(bulge, F)*(4*t*(1-t)); du = np.gradient(V, axis=1); dt = np.gradient(V, axis=0); N = norm(np.cross(du, dt))
    V = V+N*(rib*(s_-.5))[None, :, None]*np.sin(np.clip(t*3, 0, 1)*1.57); N = norm(np.cross(np.gradient(V, axis=1), np.gradient(V, axis=0)))
    a, b = C(cols[0]), C(cols[1]); tt = np.repeat(t[:, 0, 0], cols_n); ribm = np.tile(s_, rows); col = mix(np.tile(a, (len(tt), 1)), b, ss(.1, .95, tt)); col = col*(.72+.28*ribm[:, None]**.5)
    if edge is not None: col = mix(col, C(edge), ss(.86, .97, tt))
    rig = np.zeros((len(tt), 4), F); rig[:, 1] = flap*tt**1.3; rig[:, 2] = wob*tt**1.2
    if rigb is not None: rig += np.array(rigb, F)
    e = em*ss(.4, 1, tt) if np.isscalar(em) else 0
    return Mesh(V.reshape(-1, 3), N.reshape(-1, 3), col, grid_f(rows, cols_n), e, rig)
def eye(c, fwd, r, up=(0, 1, 0), flat=.55, tall=1.12, side=1, rig=None, n=14):
    """oeil : dôme aplati, uv = coordonnées angulaires (dessin de l'iris dans le shader) ; uv.x miroité selon le côté"""
    f = norm(fwd); x = norm(np.cross(up, f)); y = np.cross(f, x); a, rr = np.meshgrid(np.linspace(0, 2*np.pi, 2*n+1), np.linspace(0, 1, n//2+3)); th = rr*np.pi*.62
    lx, ly, lz = np.sin(th)*np.cos(a), np.sin(th)*np.sin(a), np.cos(th); L = np.stack([lx, ly*tall, lz*flat], -1).reshape(-1, 3); n_ = norm(np.stack([lx, ly/tall, lz/flat], -1).reshape(-1, 3))
    M = np.stack([x, y, f]); uv = np.stack([rr*np.cos(a)*1.09*side, rr*np.sin(a)*1.09], -1).reshape(-1, 2).astype(F)
    v = L*r@M+np.array(c, F); return Mesh(v, n_@M, '#ffffff', grid_f(len(rr), 2*n+1)[:, ::-1], 0, rig, None, uv)
# ---- export GLB (quantifié)
def write_glb(path, meshes, bones=None, extras=None):
    """meshes = {nom: Mesh}; bones = [(nom, parent, pos_monde)]"""
    buf = bytearray(); views = []; acc = []; gm = []; nodes = []
    def put(a, ct, ty, tgt, normd=False, mm=False):
        while len(buf) % 4: buf.append(0)
        o = len(buf); b = a.tobytes(); buf.extend(b); st = a.strides[0] if a.ndim > 1 else None; vw = {'buffer': 0, 'byteOffset': o, 'byteLength': len(b)}
        if tgt: vw['target'] = tgt
        if st and tgt == 34962: vw['byteStride'] = st
        views.append(vw); x = {'bufferView': len(views)-1, 'componentType': ct, 'count': len(a), 'type': ty}
        if normd: x['normalized'] = True
        if mm: x['min'] = [float(q) for q in a.min(0)]; x['max'] = [float(q) for q in a.max(0)]
        acc.append(x); return len(acc)-1
    for name, m in meshes.items():
        at = {'POSITION': put(m.v.astype(F), 5126, 'VEC3', 34962, mm=True)}; pad = lambda a: np.pad(a, ((0, 0), (0, 1)))
        n8 = pad(np.clip(np.round(m.n*127), -127, 127).astype(np.int8)); at['NORMAL'] = put(n8, 5120, 'VEC3', 34962, True)
        at['COLOR_0'] = put(np.round(np.clip(np.c_[np.sqrt(np.clip(m.c, 0, 1)), m.em], 0, 1)*255).astype(np.uint8), 5121, 'VEC4', 34962, True)  # racine : décodé (carré) dans le shader
        if np.abs(m.rig).max() > 0: at['_RIG'] = put(np.round(np.clip(m.rig, -1, 1)*127).astype(np.int8), 5120, 'VEC4', 34962, True)
        if m.uv is not None: at['TEXCOORD_0'] = put(m.uv.astype(F), 5126, 'VEC2', 34962)
        if m.bw is not None and bones:
            j = np.argsort(-m.bw, 1)[:, :4]; w = np.take_along_axis(m.bw, j, 1); w = w/w.sum(1, keepdims=True); w[w < .02] = 0; w /= w.sum(1, keepdims=True); q = np.round(w*255).astype(int); q[:, 0] += 255-q.sum(1)
            j = np.where(q > 0, j, 0); at['JOINTS_0'] = put(j.astype(np.uint8), 5121, 'VEC4', 34962); at['WEIGHTS_0'] = put(q.astype(np.uint8), 5121, 'VEC4', 34962, True)
        big = len(m.v) > 65535; idx = put(m.f.ravel().astype(np.uint32 if big else np.uint16), 5125 if big else 5123, 'SCALAR', 34963); gm.append({'name': name, 'primitives': [{'attributes': at, 'indices': idx}]}); nodes.append({'name': name, 'mesh': len(gm)-1})
    # stride des attributs vec3 int8 = 4 -> déclaré via byteStride
    for x in acc:
        if x['type'] == 'VEC3' and x['componentType'] == 5120: views[x['bufferView']]['byteStride'] = 4
    g = {'asset': {'version': '2.0', 'generator': 'Lilou sculpt'}, 'scene': 0, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization']}
    roots = list(range(len(nodes)))
    if bones:
        o = len(nodes)
        for nme, par, p in bones: q = np.array(p)-(np.array(bones[par][2]) if par >= 0 else 0); nodes.append({'name': nme, 'translation': [float(x) for x in q]})
        for i, (_, par, _) in enumerate(bones):
            if par >= 0: nodes[o+par].setdefault('children', []).append(o+i)
            else: roots.append(o+i)
        ib = np.tile(np.eye(4, dtype=F), (len(bones), 1, 1)); ib[:, 3, :3] = -np.array([b[2] for b in bones], F); g['skins'] = [{'joints': [o+i for i in range(len(bones))], 'inverseBindMatrices': put(ib.reshape(-1, 16), 5126, 'MAT4', None)}]
        for nd in nodes[:o]: nd['skin'] = 0
    while len(buf) % 4: buf.append(0)
    g.update(scenes=[{'nodes': roots}], nodes=nodes, meshes=gm, accessors=acc, bufferViews=views, buffers=[{'byteLength': len(buf)}])
    if extras: g['scenes'][0]['extras'] = extras
    js = json.dumps(g, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28+len(js)+len(buf))+struct.pack('<I4s', len(js), b'JSON')+js+struct.pack('<I4s', len(buf), b'BIN\0')+buf)
    print(f"{path.split('/')[-1]:22s} {sum(len(m.v) for m in meshes.values()):6d} v {sum(len(m.f) for m in meshes.values()):6d} t {(28+len(js)+len(buf))//1024} Ko")
