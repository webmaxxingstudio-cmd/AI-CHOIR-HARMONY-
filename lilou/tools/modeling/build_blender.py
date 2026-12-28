"""Constructions « dures » modélisées avec Blender (bpy) : biseaux, booléens, AO par lancer de rayons, puis export GLB."""
import bpy, bmesh, sys, math, numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
from sculpt import Mesh, C, F, merge, write_glb, mix, ss, noise3, fbm, norm, cone, sphere, tube
OUT = sys.argv[1]
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
class Kit:  # repère Blender utilisé directement en Y-haut (pas de conversion)
    def __init__(s): reset(); s.obs = []
    def _add(s, bm, col, bevel=.02, seg=1, em=0., rot=(0, 0, 0), loc=(0, 0, 0), scale=(1, 1, 1), grain=0, smooth=40):
        me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o)
        o.matrix_world = Matrix.LocRotScale(Vector(loc), __import__('mathutils').Euler([math.radians(a) for a in rot]), Vector(scale)); 
        if bevel: m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(35); m.harden_normals = False
        o['col'] = col; o['em'] = em; o['grain'] = grain; o['sm'] = smooth; s.obs.append(o); return o
    def box(s, size, col, **k): bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); return s._add(bm, col, **k)
    def cyl(s, r1, r2, h, col, n=16, axis='y', **k):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=h)
        if axis == 'y': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.radians(-90), 3, 'X'), verts=bm.verts)
        if axis == 'x': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.radians(90), 3, 'Y'), verts=bm.verts)
        return s._add(bm, col, **k)
    def tor(s, R, r, col, n=28, m=8, axis='z', arc=360, **k):
        bm = bmesh.new(); vs = []; full = arc == 360; N = n if full else n+1
        for i in range(N):
            a = math.radians(arc)*i/n; ring = []
            for j in range(m):
                b = 2*math.pi*j/m; q = R+r*math.cos(b); p = (q*math.cos(a), q*math.sin(a), r*math.sin(b)); p = {'z': p, 'y': (p[0], p[2], p[1]), 'x': (p[2], p[0], p[1])}[axis]; ring.append(bm.verts.new(p))
            vs.append(ring)
        for i in range(n if full else n):
            for j in range(m): bm.faces.new((vs[i][j], vs[(i+1) % N][j], vs[(i+1) % N][(j+1) % m], vs[i][(j+1) % m]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return s._add(bm, col, **{'bevel': 0, **k})
    def mesh(s, V, faces, col, thick=0, **k):
        bm = bmesh.new(); vs = [bm.verts.new(v) for v in V]
        for f in faces:
            try: bm.faces.new([vs[i] for i in f])
            except ValueError: pass
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = s._add(bm, col, **{'bevel': 0, **k})
        if thick: m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = thick; m.offset = 0; o.modifiers.move(len(o.modifiers)-1, 0)
        return o
    def out(s, name, wear=.0, moss=.0, ao=1.2, extra=(), extras=None, deform=None):
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); ms = []; tri = []
        for o in s.obs:
            ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); M = np.array(o.matrix_world); v = np.empty(len(me.vertices)*3, F); me.vertices.foreach_get('co', v); v = (v.reshape(-1, 3)@M[:3, :3].T+M[:3, 3]).astype(F)
            t = np.empty(len(me.loop_triangles)*3, np.int32); me.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3); fn = norm(np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]]))
            # normales lissées par angle : on dédouble les sommets
            key = {}; nv, nn, nf = [], [], []; inc = [[] for _ in v]
            for i, f in enumerate(t):
                for q in f: inc[q].append(i)
            cosl = math.cos(math.radians(o['sm']))
            for i, f in enumerate(t):
                r = []
                for q in f:
                    g = tuple(j for j in inc[q] if fn[i]@fn[j] > cosl); kk = (q, g)
                    if kk not in key: key[kk] = len(nv); nv.append(v[q]); nn.append(norm(fn[list(g)].sum(0)))
                    r.append(key[kk])
                nf.append(r)
            v2, n2 = np.array(nv, F), np.array(nn, F); c = np.tile(C(o['col']), (len(v2), 1)); L = v2-M[:3, 3].astype(F)
            if o['grain']: c = c*(.72+.5*fbm(L*np.array([3, 3, 3])+hash(o.name) % 97, 3, 3))[:, None]*(.88+.24*((hash(o.name)*2654435761 % 1000)/1000))
            ms.append(Mesh(v2, n2, c, np.array(nf), o['em'])); ev.to_mesh_clear()
        ms += list(extra); m = merge(ms)
        if deform: m = deform(m)
        bvh = BVHTree.FromPolygons([Vector(map(float, p)) for p in m.v], [list(map(int, f)) for f in m.f]); rng = np.random.default_rng(1); D = norm(rng.normal(size=(18, 3))); occ = np.zeros(len(m.v))
        for i, (p, n) in enumerate(zip(m.v, m.n)):
            o_ = Vector((p+n*.02).tolist()); k = 0
            for d in D: d = d if d@n > 0 else -d; h = bvh.ray_cast(o_, Vector(d.tolist()), ao); k += 0 if h[0] is None else 1-h[3]/ao
            occ[i] = k/18
        m.c = m.c*(1-.75*occ)[:, None]
        if moss: m.c = mix(m.c, C('#6fae5a'), ss(.35, .85, m.n[:, 1]+.9*(noise3(m.v*1.7, 5)-.5))*moss).astype(F)
        write_glb(f'{OUT}/{name}.glb', {'body': m}, extras=extras)
WOOD, WOOD2, IRON, GOLD, STONE = '#9a6a42', '#6f4a30', '#5f6a78', '#ffc94a', '#b9b6c4'
def crate():
    k = Kit(); k.box((.94, .94, .94), WOOD2, grain=1)
    for a in (-1, 1):
        for b in (-1, 1): k.box((1.04, .13, .13), WOOD, loc=(0, a*.47, b*.47), grain=1); k.box((.13, 1.04, .13), WOOD, loc=(a*.47, 0, b*.47), grain=1); k.box((.13, .13, 1.04), WOOD, loc=(a*.47, b*.47, 0), grain=1)
    for z in (-1, 1): k.box((1.15, .12, .05), WOOD, loc=(0, 0, z*.485), rot=(0, 0, 45), grain=1)
    for x in (-1, 1): k.box((.05, .12, 1.15), WOOD, loc=(x*.485, 0, 0), rot=(45, 0, 0), grain=1)
    k.out('caisse', moss=.5, ao=.4)
def barrel():
    k = Kit(); n = 14
    for i in range(n):
        a = 2*math.pi*i/n; V = []; h = np.linspace(-.62, .62, 7); r = .36+.12*np.cos(h/.62*1.35); w = math.pi/n*.97
        for yy, rr in zip(h, r): V += [(math.cos(a-w)*rr, yy, math.sin(a-w)*rr), (math.cos(a+w)*rr, yy, math.sin(a+w)*rr)]
        k.mesh(V, [(2*j, 2*j+1, 2*j+3, 2*j+2) for j in range(6)], WOOD, thick=.05, bevel=.008, grain=1)
    for y, r in ((-.42, .445), (-.12, .492), (.12, .492), (.42, .445)): k.tor(r, .026, IRON, axis='y', m=6)
    for y in (-.56, .56): k.cyl(.36, .36, .05, WOOD2, loc=(0, y, 0), grain=1)
    k.out('tonneau', moss=.4, ao=.3)
def chest():
    k = Kit(); k.box((1.3, .6, .85), WOOD, loc=(0, .3, 0), bevel=.03, grain=1)
    for x in (-.6, 0, .6): k.box((.12, .66, .92), GOLD, loc=(x, .31, 0), bevel=.02)
    k.box((1.16, .02, .7), '#3a2030', loc=(0, .605, 0), bevel=0)
    a = np.linspace(0, math.pi, 11); V = []; 
    for x in (-.65, .65): V += [(x, math.sin(q)*.36, math.cos(q)*.425) for q in a]
    lid = [k.mesh(V, [(i, i+1, i+12, i+11) for i in range(10)]+[tuple(range(11)), tuple(range(21, 10, -1))], WOOD, bevel=.02, grain=1)]
    for x in (-.6, 0, .6): lid.append(k.tor(.42, .035, GOLD, axis='x', arc=180, n=14, m=6, loc=(x, 0, 0), scale=(1.7, .9, 1.03), rot=(0, 0, 0)))
    for o in lid: o.matrix_world = Matrix.Translation((0, .62, -.42)) @ Matrix.Rotation(math.radians(-62), 4, 'X') @ Matrix.Translation((0, 0, .42)) @ o.matrix_world
    g = np.random.default_rng(3); ex = [Mesh(m.v, m.n, m.c, m.f, .35) for m in [sphere((g.uniform(-.5, .5), .60+.10*g.random(), g.uniform(-.28, .28)), g.uniform(.05, .10), ['#ffd84a', '#ffe98a', '#ff7ab0', '#7af0ff'][i % 4 if i % 5 == 0 else i % 2], 8, 6) for i in range(46)]]
    k.out('coffre', ao=.4, extra=ex)
def cannon():
    k = Kit(); k.cyl(.30, .20, 2.0, IRON, axis='x', loc=(.3, .55, 0), bevel=.02, seg=2); [k.tor(r, .045, IRON, axis='x', loc=(x, .55, 0), m=6) for x, r in ((-.68, .30), (-.2, .275), (.35, .245), (1.28, .22))]; k.cyl(.13, .13, .1, '#1a1a22', axis='x', loc=(1.27, .55, 0), bevel=0); k.cyl(.10, .06, .25, IRON, axis='x', loc=(-.82, .55, 0))
    k.box((1.5, .22, .62), WOOD, loc=(-.1, .22, 0), grain=1); [k.cyl(.17, .17, .12, WOOD2, axis='x', loc=(x, .12, z), rot=(0, 90, 0), grain=1) for x in (-.6, .45) for z in (-.36, .36)]; k.out('canon', moss=.5, ao=.5)
def anchor():
    k = Kit(); k.cyl(.11, .09, 2.6, IRON, loc=(0, 1.5, 0), bevel=.01); k.box((1.5, .14, .14), WOOD2, loc=(0, 2.55, 0), grain=1); k.tor(.24, .05, IRON, loc=(0, 3.02, 0)); k.tor(1.1, .10, IRON, arc=150, n=20, rot=(0, 0, 195), loc=(0, 1.25, 0))
    for x in (-1, 1): k.mesh([(-.22, 0, .05), (.22, 0, .05), (0, .5, 0), (0, 0, -.1)], [(0, 1, 2), (1, 3, 2), (3, 0, 2), (0, 3, 1)], IRON, loc=(x*1.06, .92, 0), rot=(0, 0, x*12), bevel=.02)
    k.out('ancre', moss=.6, ao=.5)
def helm():
    k = Kit(); k.tor(.62, .055, WOOD); k.tor(.50, .02, GOLD); k.cyl(.15, .15, .16, GOLD, axis='z', bevel=.02)
    for i in range(8): a = i*math.pi/4; o = k.cyl(.035, .05, 1.0, WOOD, axis='x', loc=(math.cos(a)*.52, math.sin(a)*.52, 0), rot=(0, 0, math.degrees(a)), n=8, bevel=.008, grain=1)
    k.box((.22, 1.5, .22), WOOD2, loc=(0, -.85, -.22), grain=1); k.out('barre', ao=.4)
def ship():
    """Épave : bordés planche par planche, membrures, pont percé, château arrière, mâts brisés"""
    k = Kit(); g = np.random.default_rng(11); L = 34.; N = 26; R = 13
    def hull(s, t):  # s 0 poupe..1 proue ; t 0 quille..1 plat-bord
        z = (s-.5)*L; w = 5.2*(math.sin(math.pi*min(max(s*.86+.10, 0), 1))**.62); h = 7.2+2.4*(2*s-1)**2+(1.6 if s < .22 else 0); a = t*math.pi/2; x = w*math.sin(a)**.62*(1+.06*t); y = h*(1-math.cos(a)**1.0)*.98 if t > 0 else 0; return x, y, z+(1.8*t if s > .9 else 0)
    holes = [(1, .60, .52, .085, .22), (-1, .30, .45, .075, .20), (1, .22, .70, .05, .12), (-1, .74, .62, .07, .17)]
    for sd in (1, -1):
        for r in range(R):
            t0, t1 = r/R+.004, (r+1)/R-.004; run = []
            def flush():
                if len(run) > 1:
                    V = []; [V.extend([(sd*(a[0]+.02*b), a[1], a[2]), (sd*(c[0]+.02*b), c[1], c[2])]) for a, c, b in run]; k.mesh(V, [(2*j, 2*j+1, 2*j+3, 2*j+2) for j in range(len(run)-1)], WOOD2 if r % 5 == 4 else WOOD, thick=.24, bevel=.03, grain=1)
                run.clear()
            for i in range(N+1):
                s_ = i/N; tm = (t0+t1)/2; bad = any(hs == sd and ((s_-a)/ra)**2+((tm-b)/rb)**2 < 1+g.normal()*.18 for hs, a, b, ra, rb in holes) or (r > R-3 and g.random() < .13)
                if bad: flush()
                else: run.append((hull(s_, t0), hull(s_, t1), g.normal()))
                if i % 7 == 6 and not bad: q = run[-1]; flush(); run.append((tuple(np.array(q[0])+[0, 0, .03]), tuple(np.array(q[1])+[0, 0, .03]), g.normal()))
            flush()
    for i in range(2, N, 3):  # membrures
        s_ = i/N; p = [hull(s_, t) for t in np.linspace(0, 1.03, 9)]; pts = [(-(x-.32), y+.1, z) for x, y, z in reversed(p)]+[(x-.32, y+.1, z) for x, y, z in p[1:]]; V = []; [V.extend([(x, y, z-.22), (x, y, z+.22)]) for x, y, z in pts]; k.mesh(V, [(2*j, 2*j+1, 2*j+3, 2*j+2) for j in range(len(pts)-1)], WOOD2, thick=.3, bevel=.03, grain=1)
    k.box((.5, .7, L*.98), WOOD2, loc=(0, -.1, 0), bevel=.06, grain=1)
    for i in range(30):  # pont
        z = -L*.44+i*L*.88/30; w = hull(z/L+.5, .80)[0]*1.9; 
        if 9 < i < 15 or g.random() < .16: continue
        k.box((w, .16, L*.88/30-.06), WOOD, loc=(0, 5.6, z), rot=(g.normal()*1.2, 0, g.normal()*1.5), grain=1)
    for i in range(3): k.box((6.4-i*.2, .2, 2.0), WOOD, loc=(0, 8.6, -L*.46+i*2.05), rot=(0, 0, g.normal()*3), grain=1)
    for x in (-2.9, -1, 1, 2.9): k.box((.28, 3.2, .28), WOOD2, loc=(x, 7.1, -L*.46+5.3), grain=1); k.box((1.2, 1.4, .1), '#ffcf7a', loc=(x*.55, 7.2, -L*.505), em=.55, bevel=.02) if abs(x) == 1 else None
    k.box((6.2, .25, .3), GOLD, loc=(0, 8.8, -L*.505)); k.box((5.6, .22, .3), GOLD, loc=(0, 6.1, -L*.505))
    k.cyl(.42, .34, 13, WOOD2, loc=(0, 9, 1.5), rot=(0, 0, 7), n=12, grain=1); k.cyl(.36, .28, 7, WOOD2, loc=(0, 7.5, 10), rot=(9, 0, -5), n=12, grain=1); k.cyl(.17, .17, 8.5, WOOD2, axis='x', loc=(-.6, 12.6, 1.5), rot=(0, 8, 14), n=8, grain=1); k.cyl(.30, .16, 9, WOOD2, loc=(0, 9.6, L*.5+2.6), rot=(62, 0, 0), n=10, grain=1); k.tor(1.0, .10, WOOD2, axis='y', loc=(-.35, 11.2, 1.5))
    ex = []; t = np.linspace(0, 1, 9)  # voile déchirée
    for x0, w, l in ((-3.6, 2.4, 5.2), (-.8, 2.0, 3.4), (1.6, 1.8, 4.6)):
        u, v = np.meshgrid(np.linspace(0, 1, 7), t); X = x0+u*w; Y = 12.45+(X)*.25-v*l*(1-.35*np.abs(np.sin(u*7+x0))); Z = 1.5+.7*np.sin(v*2.6)+.25*np.sin(u*6+v*4); V = np.stack([X, Y, Z], -1); n = norm(np.cross(np.gradient(V, axis=1), np.gradient(V, axis=0))); m = Mesh(V.reshape(-1, 3), n.reshape(-1, 3), mix(np.tile(C('#efe2c4'), (63, 1)), C('#b8a888'), v.ravel()), __import__('sculpt').grid_f(9, 7)); m.rig[:, 2] = (v.ravel()*.35); ex.append(m)
    k.out('epave', moss=.85, ao=3.2, extra=ex)
def lantern():  # tōrō de pierre
    k = Kit(); S = STONE; k.cyl(.62, .56, .22, S, n=6, loc=(0, .1, 0), bevel=.03); k.cyl(.50, .36, .22, S, n=6, loc=(0, .32, 0), bevel=.03); k.cyl(.20, .17, 1.15, S, n=12, loc=(0, 1.0, 0)); k.tor(.20, .05, S, axis='y', loc=(0, 1.0, 0), m=6); k.cyl(.30, .54, .24, S, n=6, loc=(0, 1.68, 0), bevel=.03)
    k.box((.40, .52, .40), '#ffe9a0', loc=(0, 2.06, 0), em=1., bevel=.02)
    for x in (-1, 1):
        for z in (-1, 1): k.box((.12, .58, .12), S, loc=(x*.23, 2.06, z*.23))
    k.box((.62, .1, .62), S, loc=(0, 2.36, 0)); V = []; 
    for r, y in ((.86, 2.46), (.62, 2.58), (.34, 2.78), (.10, 2.96)): V += [(math.cos(i*math.pi/3)*r, y+(.12 if r > .8 else 0), math.sin(i*math.pi/3)*r) for i in range(6)]
    V += [(math.cos(i*math.pi/3)*.70, 2.44, math.sin(i*math.pi/3)*.70) for i in range(6)]; f = [(r*6+i, r*6+(i+1) % 6, r*6+6+(i+1) % 6, r*6+6+i) for r in range(3) for i in range(6)]+[tuple(range(18, 24)), tuple(range(24, 30))]+[(24+i, 24+(i+1) % 6, (i+1) % 6, i) for i in range(6)]; k.mesh(V, f, S, bevel=.03); k.cyl(.09, .13, .12, S, loc=(0, 3.0, 0), n=10); k.out('lanterne', moss=.7, ao=.7, extra=[sphere((0, 3.16, 0), (.12, .15, .12), STONE, 10, 7)])
def gate():  # Arche des courants (portail de fin de niveau), rayon intérieur 4
    k = Kit(); n = 22
    for i in range(n):
        a = 2*math.pi*(i+.5)/n; big = i % 2; r = 4.55+(.12 if big else 0); k.box((1.05+.22*big, 2*math.pi*r/n*.93, 1.25+.2*big), STONE if big else '#cfd0e0', loc=(math.cos(a)*r, math.sin(a)*r, 0), rot=(0, 0, math.degrees(a)), bevel=.09, seg=2)
        if big:
            for z in (-1, 1): k.tor(.24, .05, '#5ffff0', n=14, m=5, loc=(math.cos(a)*r, math.sin(a)*r, z*.74), em=1.); k.cyl(.10, .10, .06, '#5ffff0', axis='z', loc=(math.cos(a)*r, math.sin(a)*r, z*.74), em=1., bevel=0, n=10)
    k.tor(4.02, .09, GOLD, n=60, m=6, loc=(0, 0, .45)); k.tor(4.02, .09, GOLD, n=60, m=6, loc=(0, 0, -.45))
    for x in (-1, 1): k.box((2.0, 2.6, 2.4), STONE, loc=(x*3.7, -4.5, 0), rot=(0, 0, x*6), bevel=.16, seg=2); k.box((2.5, .5, 2.9), '#cfd0e0', loc=(x*3.75, -3.15, 0), rot=(0, 0, x*6), bevel=.12)
    # coquille au sommet
    ex = []; u = np.linspace(-1.15, 1.15, 25); t = np.linspace(0, 1, 6)[:, None]
    for z in (.85, -.85): r = (.25+1.35*t)*(1+.05*np.cos(u*17)); V = np.stack([np.sin(u)*r, 4.7+np.cos(u)*r-.2, z+np.sign(z)*.28*np.sin(t*2.4)*np.cos(u*.9)+.03*np.cos(u*17)], -1); n_ = norm(np.cross(np.gradient(V, axis=1), np.gradient(V, axis=0))); n_ = n_*np.sign(n_[..., 2:]*z); f = __import__('sculpt').grid_f(6, 25); ex.append(Mesh(V.reshape(-1, 3), n_.reshape(-1, 3), mix(np.tile(C('#ff9ab8'), (150, 1)), C('#fff2e0'), np.tile(np.cos(u*17)*.5+.5, 6)), f if z > 0 else f[:, ::-1], .1))
    ex.append(sphere((0, 4.62, .98), .34, '#d8fffa', 14, 10, 1.)); ex.append(sphere((0, 4.62, -.98), .34, '#d8fffa', 14, 10, 1.)); k.out('portail', moss=.6, ao=1., extra=ex)
def bridge():
    k = Kit(); n = 24; red = '#d8453a'
    for i in range(n):
        s_ = i/(n-1)*2-1; y = 2.6*(1-s_*s_); k.box((3.0, .14, .62), WOOD, loc=(0, y, s_*8), rot=(math.degrees(math.atan(5.2*s_/8)), 0, 0), grain=1)
    for x in (-1.45, 1.45):
        for i in range(9): s_ = i/8*2-1; y = 2.6*(1-s_*s_); k.box((.2, 1.5, .2), red, loc=(x, y+.6, s_*8)); k.box((.3, .14, .3), GOLD, loc=(x, y+1.4, s_*8))
        for h, w in ((1.15, .16), (.65, .10)):
            pts = [(x, 2.6*(1-q*q)+h, q*8) for q in np.linspace(-1.04, 1.04, 21)]; V = []; [V.extend([(px, py-w/2, pz), (px, py+w/2, pz)]) for px, py, pz in pts]; k.mesh(V, [(2*j, 2*j+1, 2*j+3, 2*j+2) for j in range(20)], red, thick=w, bevel=.02)
    k.out('pont', moss=.15, ao=.8)
def pillar():
    k = Kit(); k.box((1.7, .5, 1.7), STONE, loc=(0, .2, 0), bevel=.08); k.cyl(.62, .54, 3.4, '#cfd0e0', loc=(0, 2.1, 0), n=16, bevel=.04); k.tor(.62, .09, STONE, axis='y', loc=(0, .6, 0)); k.box((1.5, .35, 1.5), STONE, loc=(.05, 3.85, 0), rot=(4, 8, 5), bevel=.07)
    for i in range(3): k.tor(.585, .035, '#5ffff0', axis='y', loc=(0, 1.3+i*.7, 0), em=.9, m=5)
    k.out('colonne', moss=.8, ao=.9)
sel = sys.argv[2].split(',') if len(sys.argv) > 2 else None
for f in (crate, barrel, chest, cannon, anchor, helm, ship, lantern, gate, bridge, pillar):
    if sel is None or f.__name__ in sel: f()
