"""Livre II : monstres amphibies, bêtes de la terre, plantes, lampions et accessoires des tenues.
python3 livre2.py ../../assets/models [nom,nom…]"""
import sys; sys.argv = sys.argv if len(sys.argv) > 1 else sys.argv+['.']
SEL = sys.argv[2].split(',') if len(sys.argv) > 2 else None; _a = sys.argv; sys.argv = sys.argv[:1]
from sculpt import *; import predators as PR; from predators import Fish, shade, keep, tailfin, pect
sys.argv = _a; OUT = PR.OUT = sys.argv[1]; want = lambda n: SEL is None or n in SEL
W = lambda n, m, **k: write_glb(f'{OUT}/{n}.glb', {'body': m}, **k)
def leg(s, pts, r, col, ph, foot=None, k=.04, y0=-.05, y1=-.40, axis=1):
    """patte : rig.y signé = phase de marche, valeur = poids (0 à la hanche, 1 au pied)"""
    def rig(v): w = ss(y0, y1, v[:, 1])*ph; z = np.zeros((len(v), 4), F); z[:, 1] = w; return z
    for a, b, ra, rb in zip(pts[:-1], pts[1:], r[:-1], r[1:]): s.add(rcone(a, b, ra, rb), col, k=k, rig=rig)
    if foot: s.add(ell(*foot), col, k=k*.7, rig=rig)
def blush(v, c, y, z, sy, sz, xm, col='#ff8f9d', a=.7): return mix(c, C(col), np.exp(-((v[:, 1]-y)/sy)**2-((v[:, 2]-z)/sz)**2)*(np.abs(v[:, 0]) > xm)*a)
T = lambda v, c: np.tile(C(c), (len(v), 1))
if want('croco'):
    f = Fish(1.70, 4.1, (-.03, .60), curve=-.25, open0=8); s = f.s; A = '#3fa07a'
    s.add(loft([(-2.4, .02, .04, .04, 0), (-1.8, .09, .12, .11, 0), (-1.1, .24, .20, .20, 0), (-.35, .42, .27, .27, 0), (.25, .38, .25, .25, 0), (.62, .31, .23, .21, 0), (.95, .27, .14, .15, -.02), (1.45, .25, .11, .12, -.03), (1.70, .13, .06, .07, -.03)], p=2.3), A)
    s.mir(lambda x: ell((x*.17, .24, .60), (.13, .13, .13)), A, k=.06).mir(lambda x: ell((x*.09, .08, 1.52), (.065, .055, .075)), A, k=.04)
    f.cutmouth(ell((0, -.03, 1.12), (.20, .07, .46)), '#a02a4a'); s.add(ell((0, -.10, 1.10), (.13, .035, .36)), '#ff8a9a', k=.02, rig=(1, 0, 0, 0))
    for x in (1, -1):
        leg(s, [(x*.32, -.06, .18), (x*.52, -.20, .16), (x*.53, -.38, .22)], [.13, .10, .08], A, x, ((x*.54, -.41, .30), (.11, .045, .14)))
        leg(s, [(x*.34, -.06, -.62), (x*.56, -.18, -.62), (x*.56, -.38, -.58)], [.16, .13, .09], A, -x, ((x*.57, -.41, -.49), (.12, .045, .15)))
    def P(v, n, c, e):
        o = c; b = shade('#1f6a5a', '#4fb48a', '#fff0c4', -.06, -.18, .06, .26)(v, n); g = ss(.55, .63, noise3(v*4.2, 5))*ss(-.08, .05, v[:, 1]); b = mix(b, C('#17503f'), g*.8); g2 = ss(.68, .73, noise3(v*8, 15))*ss(-.05, .08, v[:, 1]); b = mix(b, C('#b8f07a'), g2*.85); return keep(v, c, o, ['#ff8a9a'], blush(v, b, .02, .74, .05, .10, .2)), np.maximum(e, g2*.25)
    s.paint = P; f.teeth(17, .10, .034, span=68, inset=.0, c0=.80, jit=.3, fang={2: 1.5, 5: 1.4}, out=.12)
    for x in (1, -1): f.eyes.append(eye((x*.215, .295, .672), (x*.55, .22, .80), .118, flat=.6, tall=1.1, side=x))
    for i in range(17):
        z = .30-i*.155; q = 1-abs(i-6)/17
        for x in ((.10, -.10) if i < 12 else (0,)): p = s.hit((x, 0, z), (0, 1, 0)); f.ex.append(cone(p-[0, .03, 0], p+np.array([x*.25, .115*q+.03, -.06]), .062*q+.012, ['#1f6a5a', '#d8ff9a'], 6, n=3))
    for x in (1, -1):
        for zz, sg in ((.42, x), (-.36, -x)):
            for i in (-1, 0, 1): b = np.array([x*.545+i*.065, -.415, zz]); f.ex.append(cone(b-[0, 0, .03], b+np.array([i*.02, -.015, .075]), .026, '#fff6dc', 5, n=2, rig=(0, sg, 0, 0)))
    f.save('croco', (-.75, -.5, -2.5), (.75, .5, 1.85), .021, 22000, dict(eye=dict(irisA='#4a2a00', irisB='#ffd23d', iris=.66, slit=.7), lid='#2f8468', gloss=.55, pattes=1), ao=(.03, .07, .14))
if want('serpent'):
    f = Fish(1.12, 7.0, (-.02, .40), curve=-.35, open0=9); s = f.s; A = '#ffb13d'
    s.add(loft([(-5.9, .01, .02, .02, -.06), (-5.0, .09, .08, .08, -.03), (-3.6, .20, .18, .16, 0), (-2.0, .27, .23, .20, 0), (-.8, .25, .22, .19, 0), (-.15, .20, .18, .17, .02), (.25, .33, .23, .19, .03), (.62, .32, .20, .17, .02), (.95, .20, .11, .11, 0), (1.14, .10, .05, .06, -.01)], p=2.15), A)
    s.mir(lambda x: rcone((x*.12, .19, .66), (x*.24, .22, .40), .075, .05), A, k=.06)
    f.cutmouth(ell((0, -.03, .72), (.20, .09, .32)), '#b02a5a'); s.add(ell((0, -.10, .70), (.10, .03, .24)), '#ff9ac0', k=.02, rig=(1, 0, 0, 0))
    def P(v, n, c, e):
        o = c; x, y, z = v.T; a = np.arctan2(x, np.maximum(y, -.02)+.05); b = shade('#e8652a', '#ffb13d', '#fff3cc', -.03, -.12, .06, .22)(v, n); zz = np.abs(((z*1.25+.2) % 1)-.5)*2; m = ss(.10, .03, np.abs(np.abs(a)-.25-zz*.75))*ss(-.06, .02, y)*ss(.45, .1, z); b = mix(b, C('#1f7a86'), m)
        m2 = ss(.09, .03, np.abs(np.abs(a)-.25-zz*.75-.22))*ss(-.06, .02, y)*ss(.45, .1, z); b = mix(b, C('#fff6d0'), m2*.8); h = ss(.05, .025, np.abs(np.hypot(x, (z-.42)*1.0)-.10))*(y > .1); b = mix(b, C('#1f7a86'), h); return keep(v, c, o, ['#ff9ac0'], blush(v, b, .02, .70, .045, .08, .2)), e
    s.paint = P; f.teeth(9, .05, .018, span=60, inset=.03, c0=.52, fang={2: 3.2}, both=True, low=.8, jit=.1)
    f.eye(.13, .66, (.72, .34, .62), .115)
    f.ex.append(tube([(0, -.07, .95), (0, -.075, 1.25), (0, -.05, 1.42)], [.022, .018, .014], ['#d81e5a', '#ff5a8a'], 5, res=10, rig=lambda t: (.6, 0, t*.5, 0)))
    for x in (1, -1): f.ex.append(tube([(0, -.05, 1.41), (x*.05, -.03, 1.52), (x*.10, .0, 1.58)], [.013, .009, .003], '#ff5a8a', 5, res=7, rig=(.6, 0, .55, 0)))
    for i, r in enumerate((.085, .072, .058)): f.ex.append(sphere((0, -.05, -5.88-i*.12), (r, r*.95, .075), ['#ffe08a', '#e8652a', '#ffe08a'][i], 10, 7))
    f.save('serpent', (-.45, -.32, -6.0), (.45, .4, 1.25), .0265, 22000, dict(eye=dict(irisA='#0a3a40', irisB='#7af0d0', iris=.62, slit=.85), lid='#f0913a', gloss=.65, tail=0))
if want('crabe_titan'):
    f = Fish(.9, 2.0, (.34, .10)); s = f.s; A, B = '#8a3fb0', '#ff7a5a'
    s.add(ell((0, .46, -.05), (.78, .40, .56)), A).add(ell((0, .30, .10), (.70, .20, .46)), '#ffd8b0', k=.08)
    s.mir(lambda x: rcone((x*.18, .62, .34), (x*.22, .92, .44), .055, .06), A, k=.04)
    J = lambda v: np.stack([ss(.12, .5, v[:, 2]), v[:, 2]*0, v[:, 2]*0, v[:, 2]*0], -1)
    for x, q in ((1, 1.0), (-1, 1.42)):  # une pince géante, une petite
        s.add(rcone((x*.52, .40, .30), (x*.86, .46, .58), .12, .12), B, k=.05, rig=J).add(ell((x*(.90+.04*q), .52, .74+.10*q), (.21*q, .23*q, .26*q)), B, k=.05, rig=J)
        s.add(rcone((x*(.82), .56+.04*q, .92+.18*q), (x*(.70), .64+.08*q, 1.12+.34*q), .13*q, .03), '#ffa07a', k=.03, rig=J).add(rcone((x*(1.02), .48, .92+.18*q), (x*(.86), .50, 1.12+.36*q), .10*q, .03), '#ffc0a0', k=.03, rig=J)
    for i in range(4):
        zz = .22-.22*i; sg = 1 if i % 2 else -1
        for x in (1, -1): leg(s, [(x*.60, .34, zz), (x*1.02, .52, zz*1.5), (x*1.30, .02, zz*1.9)], [.095, .085, .03], A if i % 2 else '#a050c8', sg*x, y0=.5, y1=.02)
    def P(v, n, c, e):
        o = c; x, y, z = v.T; sh = np.exp(-np.linalg.norm(c-C(A), axis=1)*16); c = mix(c, C('#4a1f7a'), sh*ss(.52, .60, noise3(v*5, 3))*.8); sp = ss(.66, .71, noise3(v*8, 11))*(y > .5); c = mix(c, C('#7af0ff'), sp); c = blush(v, c, .46, .50, .05, .08, .22); return mix(c, C('#ffb0a0'), ss(.68, .72, noise3(v*9, 2))*np.exp(-np.linalg.norm(o-C(B), axis=1)*14)*.7), np.maximum(e, sp*.8)
    s.paint = P; g = np.random.default_rng(3)
    for i in range(16):  # cristaux sur la carapace
        a = i*2.4; r = .12+.5*np.sqrt(i/16); d = norm((np.cos(a)*r, .8, np.sin(a)*r*.7-.1)); p = s.hit((0, .45, -.08), d); n_ = s.grad(p[None].astype(F), .01)[0]; l = .13+.20*g.random()*(1-r); f.ex.append(cone(p-n_*.05, p+n_*l+np.array([0, l*.4, 0]), .055+.03*g.random(), ['#58e0ff', '#e8ffff'], 5, n=3, em=.8))
    f.eyes = [eye((x*.225, .96, .485), (x*.12, .06, 1), .125, flat=.85, side=x) for x in (1, -1)]
    f.ex.append(tube([(x*.20, .40-.05*(1-x*x)+.02*np.sin(x*20), .575-.06*x*x) for x in np.linspace(-1, 1, 15)], .016, '#3a1040', 6))
    for x in (1, -1): f.ex.append(cone((x*.12, .375, .565), (x*.12, .30, .585), .030, '#fffbea', 6, n=2))
    f.save('crabe_titan', (-1.55, -.06, -.95), (1.55, 1.12, 1.75), .030, 20000, dict(eye=dict(irisA='#1a0a3a', irisB='#58e0ff', iris=.68, glow=.5), lid='#8a3fb0', gloss=.7, pattes=2), aos=.55)
if want('hibou'):
    f = Fish(1.05, 2.4, (.0, .7)); s = f.s; A, W_ = '#4a5aa8', '#fff4e0'
    s.add(loft([(-.95, .10, .06, .06, .05), (-.6, .28, .22, .22, .03), (0, .46, .40, .42, 0), (.45, .42, .40, .38, .05), (.75, .30, .30, .28, .08)], p=2.0), A).add(ell((0, .12, .72), (.50, .44, .40)), A, k=.10)
    s.mir(lambda x: ell((x*.20, .13, .98), (.25, .27, .13)), W_, k=.04).mir(lambda x: rcone((x*.30, .44, .72), (x*.46, .84, .58), .12, .015), '#2f3a7a', k=.05)
    s.add(rcone((0, .10, 1.08), (0, -.06, 1.26), .075, .015, (1, 1.2, 1)), '#ffb52e', k=.012)
    s.mir(lambda x: rcone((x*.20, -.34, .10), (x*.22, -.50, .16), .085, .06), W_, k=.05)
    def P(v, n, c, e):
        o = c; x, y, z = v.T; fa = np.exp(-np.linalg.norm(c-C(A), axis=1)*16); c = mix(c, C('#2f3a7a'), fa*ss(.05, .35, y+n[:, 1]*.1)); be = fa*ss(-.02, -.16, y); c = mix(c, C('#dfe6ff'), be); ch = ss(.55, .85, np.sin(z*30+np.abs(np.sin(x*16))*2.4)); c = mix(c, C('#8a98e0'), be*ch*.8); sp = ss(.68, .73, noise3(v*9, 4))*fa*(y > .1); c = mix(c, C('#ffe9a8'), sp*.9)
        r = np.hypot(np.abs(x)-.20, y-.13); c = mix(c, C('#ffc98a'), ss(.03, .012, np.abs(r-.225))*(z > .85)*.8); return c, np.maximum(e, sp*.4)
    s.paint = P
    for x in (1, -1): f.eyes.append(eye((x*.205, .15, 1.075), (x*.16, .02, 1), .185, flat=.45, tall=1.05, side=x))
    WG = ['#2f3a7a', '#8a9aea']; K = dict(rows=9, cols_n=44, ribs=9, scallop=.20, rib=.02)
    f.both(lambda x: pect(x, [(.40, .16, .42), (.44, .14, .05), (.32, .10, -.35)], [(.9, .24, .62), (1.75, .26, .42), (2.05, .20, -.05), (1.55, .16, -.45), (.95, .12, -.68), (.45, .08, -.72)], WG, 1.9, **K)); f.both(lambda x: pect(x, [(.41, .19, .42), (.45, .17, .15)], [(.9, .275, .60), (1.30, .29, .40), (1.05, .25, .02), (.6, .2, -.05)], ['#4a5aa8', '#fff4e0'], 1.35, rows=6, cols_n=26, ribs=6, scallop=.2))
    f.ex.append(fin([(.16, .06, -.78), (0, .08, -.85), (-.16, .06, -.78)], [(.62, .04, -1.25), (.3, .06, -1.48), (0, .06, -1.55), (-.3, .06, -1.48), (-.62, .04, -1.25)], WG, 6, 30, ribs=6, scallop=.16))
    for x in (1, -1):
        for i in (-1, 0, 1): b = np.array([x*.22+i*.055, -.52, .17]); f.ex.append(cone(b, b+np.array([i*.03, -.13, .10]), .034, ['#ffb52e', '#5a3a10'], 6, n=3, bend=(0, -.02, .05)))
    f.save('hibou', (-.65, -.62, -1.05), (.65, .95, 1.35), .020, 17000, dict(eye=dict(irisA='#7a2a00', irisB='#ffc53d', iris=.74, glow=.35), lid='#3a4690', gloss=.12, vwave=True), aos=.5)
if want('cauchemar'):
    f = Fish(1.30, 4.4, (-.10, .55), curve=-.75, open0=14, tilt=3); s = f.s; A = '#2a1f5a'
    s.add(loft([(-2.9, .02, .04, .04, .1), (-2.2, .12, .13, .12, .06), (-1.4, .28, .26, .26, .02), (-.5, .40, .36, .38, 0), (.1, .42, .38, .40, 0), (.55, .55, .46, .46, .02), (.95, .46, .36, .38, .0), (1.25, .24, .17, .20, -.02), (1.34, .10, .07, .09, -.02)], p=2.1), A)
    for i in range(10): a = i*.63; s.add(ell((np.cos(a)*.44, .06+np.sin(a)*.38, .20+.05*(i % 2)), (.17, .17, .20)), '#5a3fb0', k=.07)  # collerette
    f.cutmouth(ell((0, -.13, .92), (.36, .18, .36)), '#ff4fa8'); s.add(ell((0, -.27, .92), (.16, .05, .24)), '#ffb0e0', k=.02, emis=.3)
    def P(v, n, c, e):
        o = c; x, y, z = v.T; b = shade('#171040', '#3a2c84', '#7a5ad0', -.1, -.34, .08, .36)(v, n); fl = np.exp(-np.linalg.norm(o-C('#5a3fb0'), axis=1)*14); b = mix(b, mix(T(v, '#6a4ad0'), C('#c89aff'), ss(.1, .5, np.hypot(x, y-.06)-.2)), fl); st = ss(.60, .85, np.sin(z*11))*ss(.1, -.3, z); b = mix(b, C('#ff7ad8'), st*.75); sp = ss(.69, .73, noise3(v*8, 21)); b = mix(b, C('#ffe9a8'), sp*(y > -.1)*(fl < .3)); return keep(v, c, o, ['#ffb0e0'], blush(v, b, .0, .98, .06, .10, .3, '#ff6fc0')), np.maximum(e, np.maximum(st*.55, sp*.9*(y > -.1)))
    s.paint = P; f.teeth(13, .15, .042, span=74, inset=.05, c0=.62, jit=.35, fang={2: 1.5, 4: 1.25}, col='#fff6ff'); f.eye(.17, .84, (.62, .34, .70), .185)
    for x in (1, -1):  # antennes plumeuses de papillon de nuit
        pts = [(x*.16, .44, .82), (x*.34, .86, .90), (x*.66, 1.16, .74), (x*1.0, 1.22, .42)]; f.ex.append(tube(pts, [.045, .03, .012], ['#5a3fb0', '#ffd0ff'], 7, res=20, rig=lambda t: (0, 0, t*.6, 0), em=lambda t: .5*t))
        f.ex.append(fin(pts, [(x*.20, .56, .60), (x*.46, .72, .62), (x*.82, .92, .46), (x*1.1, 1.05, .26)], ['#8a5af0', '#ffc8ff'], 4, 36, ribs=13, scallop=.5, em=.5, rigb=(0, 0, .3, 0))); f.ex.append(fin(pts, [(x*.30, .70, 1.10), (x*.30, 1.12, 1.12), (x*.60, 1.42, .92), (x*1.0, 1.40, .52)], ['#8a5af0', '#ffc8ff'], 4, 36, ribs=13, scallop=.5, em=.5, rigb=(0, 0, .3, 0)))
    WG = ['#2a1f6a', '#ff7ad8']; K = dict(rows=10, cols_n=46, ribs=9, scallop=.16, em=.5, rib=.02)
    f.both(lambda x: pect(x, [(.34, .24, .20), (.36, .22, -.35), (.26, .16, -.85)], [(1.0, .52, .95), (2.1, .62, 1.05), (2.55, .52, .35), (2.1, .40, -.35), (1.3, .28, -.75)], WG, 1.9, **K)); f.both(lambda x: pect(x, [(.32, .12, -.55), (.24, .10, -1.1), (.16, .08, -1.6)], [(1.2, .22, -.80), (1.75, .24, -1.35), (1.45, .18, -2.05), (.7, .12, -2.35)], ['#3a2c84', '#7ae0ff'], 1.4, **K))
    for sx in (1, -1):  # ocelles
        for (cx, cy, cz, r, q) in ((1.72, .535, .42, .26, .62), (1.15, .20, -1.42, .18, .5)):
            a = np.linspace(0, 2*np.pi, 25); rr = np.linspace(0, 1, 5); A_, RR = np.meshgrid(a, rr); V = np.stack([sx*(cx+np.cos(A_)*RR*r), np.full_like(A_, cy+.03)+np.cos(A_)*RR*r*.10, cz+np.sin(A_)*RR*r], -1).reshape(-1, 3); cc = mix(T(V, '#fff0b0'), C('#5a2ad0'), ss(.35, .5, RR.ravel())); cc = mix(cc, C('#7ae0ff'), ss(.75, .85, RR.ravel())); fc = 1.9*((np.hypot(V[:, 0]-sx*.34, 0))/2.2).clip(0, 1)**1.3
            for up in (1, -1): m = Mesh(V+[0, -.05*(up < 0), 0], np.tile([0., up, 0.], (len(V), 1)), cc, grid_f(5, 25)[:, ::-1] if up*sx > 0 else grid_f(5, 25), .8, np.stack([0*fc, fc*q, 0*fc, 0*fc], -1)); f.ex.append(m)
    f.ex.append(tailfin(-2.7, .5, .4, .7, ['#3a2c84', '#7ae0ff'], notch=.4, em=.5, scallop=.2))
    f.save('cauchemar', (-.75, -.62, -3.0), (.75, .62, 1.45), .0245, 24000, dict(eye=dict(irisA='#5a0a6a', irisB='#ffe07a', iris=.60, slit=.5, glow=1.), lid='#2a1f5a', gloss=.5), aos=.5)
# ---- petites bêtes
def beast(n, f, lo, hi, h, tris, ex): f.save(n, lo, hi, h, tris, ex, aos=.35, ao=(.04, .09))
if want('lapin'):
    f = Fish(.8, 1.6); s = f.s; A = '#d8b088'; s.add(ell((0, .32, -.12), (.27, .27, .36)), A).add(ell((0, .60, .26), (.22, .21, .22)), A, k=.08).mir(lambda x: rcone((x*.09, .74, .20), (x*.13, 1.16, .06), .065, .045, (1, 1, .6)), A, k=.03).mir(lambda x: rcone((x*.09, .80, .235), (x*.128, 1.10, .11), .035, .022, (1, 1, .5)), '#ffb0b0', k=.008)
    s.add(ell((0, .36, -.50), (.11, .11, .10)), '#ffffff', k=.03).mir(lambda x: ell((x*.09, .53, .42), (.085, .065, .07)), '#fff4e4', k=.03).add(ell((0, .575, .485), (.028, .02, .018)), '#ff8f9a', k=.005).mir(lambda x: ell((x*.18, .10, -.14), (.09, .09, .22)), A, k=.04).mir(lambda x: rcone((x*.12, .26, .14), (x*.12, .04, .22), .07, .05), A, k=.04)
    s.paint = lambda v, n, c, e: (mix(mix(c, C('#fff4e4'), ss(.24, .14, v[:, 1])*(np.abs(v[:, 0]) < .16)), C('#ff9f98'), np.exp(-((v[:, 1]-.55)/.04)**2-((np.abs(v[:, 0])-.17)/.04)**2)*(v[:, 2] > .28)*.8), e); f.eyes = [eye((x*.135, .635, .425), (x*.55, .05, 1), .062, flat=.6, tall=1.2, side=x) for x in (1, -1)]
    beast('lapin', f, (-.4, -.06, -.7), (.4, 1.28, .62), .018, 3400, dict(eye=dict(irisA='#1a0a10', irisB='#6a3a2a', iris=.9), lid=A, gloss=.1))
if want('herisson'):
    f = Fish(.7, 1.4); s = f.s; A = '#7a4a2e'; s.add(ell((0, .30, -.08), (.36, .30, .42)), A).add(rcone((0, .24, .22), (0, .20, .56), .19, .045), '#f0d0a4', k=.06).add(ell((0, .215, .60), (.045, .04, .035)), '#2a1418', k=.006).mir(lambda x: ell((x*.18, .04, .10), (.08, .05, .10)), '#e8b888', k=.03).mir(lambda x: ell((x*.18, .04, -.22), (.08, .05, .10)), '#e8b888', k=.03).mir(lambda x: ell((x*.17, .40, .24), (.06, .06, .035)), '#e8b888', k=.02)
    s.paint = lambda v, n, c, e: (mix(c, C('#ff9a8a'), np.exp(-((v[:, 1]-.20)/.035)**2-((np.abs(v[:, 0])-.13)/.035)**2)*(v[:, 2] > .3)*.8), e); f.eyes = [eye((x*.105, .285, .385), (x*.6, .25, 1), .042, flat=.7, side=x) for x in (1, -1)]
    for i in range(120):
        y = 1-(i+.5)/120*1.0; a = i*2.39996; d = np.array([np.cos(a)*np.sqrt(1-y*y), y, np.sin(a)*np.sqrt(1-y*y)-.12])
        if d[2] > .60 and d[1] < .75: continue
        p = s.hit((0, .28, -.08), d); f.ex.append(cone(p-d*.02, p+d*.12+np.array([0, .02, -.05]), .030, ['#5a3420', '#ffe6b8'], 4, n=2))
    beast('herisson', f, (-.42, -.04, -.55), (.42, .66, .68), .018, 2600, dict(eye=dict(irisA='#0a0508', irisB='#3a1a10', iris=.95), lid='#e8b888', gloss=.1))
if want('oiseau'):
    f = Fish(.7, 1.4); s = f.s; A = '#ffffff'; s.add(ell((0, 0, 0), (.26, .25, .36)), A).add(ell((0, .16, .28), (.20, .19, .20)), A, k=.07).add(rcone((0, .14, .44), (0, .12, .60), .055, .01), '#ff9a2e', k=.008); s.paint = lambda v, n, c, e: (mix(mix(mix(c, C('#4fb0f0'), np.exp(-np.linalg.norm(c-C(A), axis=1)*20)*ss(-.02, .06, v[:, 1])), C('#fff0dc'), ss(.0, -.06, v[:, 1])*np.exp(-np.linalg.norm(c-C(A), axis=1)*20)), C('#ff9f98'), np.exp(-((v[:, 1]-.10)/.035)**2-((np.abs(v[:, 0])-.14)/.035)**2)*(v[:, 2] > .3)*.8), e)
    f.eyes = [eye((x*.13, .19, .405), (x*.7, .1, 1), .042, flat=.6, side=x) for x in (1, -1)]; WG = ['#3a8fd8', '#a8e0ff']; f.both(lambda x: pect(x, [(.20, .08, .16), (.20, .06, -.16)], [(.62, .16, .16), (.86, .16, -.05), (.62, .12, -.26), (.30, .08, -.28)], WG, 1.6, rows=5, cols_n=14, ribs=4, scallop=.18)); f.ex.append(fin([(.07, .02, -.30), (-.07, .02, -.30)], [(.16, .05, -.62), (0, .05, -.66), (-.16, .05, -.62)], WG, 4, 10, ribs=2, scallop=.1))
    beast('oiseau', f, (-.34, -.32, -.45), (.34, .45, .66), .02, 1700, dict(eye=dict(irisA='#0a0508', irisB='#2a2a3a', iris=.95), lid='#4fb0f0', gloss=.2, vwave=True))
# ---- végétation et objets
if want('fougere'):
    g = np.random.default_rng(5); ms = []
    for i in range(11):
        a = i*2.4; e = np.array([np.cos(a), 0, np.sin(a)]); sd = np.array([-e[2], 0, e[0]]); L = 1.9*(.75+.4*g.random()); up = 1.5*(.8+.4*g.random()); t = np.linspace(0, 1, 15); c = np.stack([e*L*.75*q+np.array([0, up*(1.45*q-.95*q*q)+.02, 0]) for q in t]); wd = .30*np.sin(np.pi*np.clip(t*.88+.10, 0, 1))**.8*(.62+.38*np.abs(np.sin(t*np.pi*7)))
        V = np.stack([c-sd*wd[:, None]-[0, .05, 0], c, c+sd*wd[:, None]-[0, .05, 0]], 1).reshape(-1, 3); tt = np.repeat(t, 3); cc = mix(T(V, '#2f7a3a'), C('#a8e85a'), ss(.1, 1, tt)); cc[1::3] *= .82; N = norm(np.tile([0, 1., 0], (len(V), 1))+np.repeat(e[None]*.3, len(V), 0)); ms.append(Mesh(V, N, cc, grid_f(15, 3), 0, np.stack([0*tt, 0*tt, .55*tt**1.5, 0*tt], -1)))
    W('fougere', merge(ms))
if want('palmier'):
    g = np.random.default_rng(12); y = np.linspace(0, 1, 16); ax = np.stack([1.1*y**2, 6.2*y-.3, .25*np.sin(y*3)], -1); ms = [tube(ax, list(.30-.14*y+.05*(np.arange(16) % 2)), ['#a8794a', '#d8b078'], 9)]; top = ax[-1]
    for i in range(3): a = i*2.1; ms.append(sphere(top+[np.cos(a)*.22, -.22, np.sin(a)*.22], .17, '#8a5a34', 8, 6))
    for i in range(12):
        a = i*2.4; e = np.array([np.cos(a), 0, np.sin(a)]); sd = np.array([-e[2], 0, e[0]]); L = 2.9*(.85+.3*g.random()); up = .9 if i < 6 else .35; t = np.linspace(0, 1, 17); c = np.stack([top+e*L*q+np.array([0, up*2.1*q-(up*2.1+1.5)*q*q, 0]) for q in t]); wd = .46*np.sin(np.pi*np.clip(t*.92+.07, 0, 1))**.6*(.60+.40*np.abs(np.sin(t*np.pi*8)))
        V = np.stack([c-sd*wd[:, None]-[0, .16, 0], c, c+sd*wd[:, None]-[0, .16, 0]], 1).reshape(-1, 3); tt = np.repeat(t, 3); cc = mix(T(V, '#3f9a4a'), C('#c8f070'), ss(.1, 1, tt)); cc[1::3] *= .85; N = norm(np.tile([0, 1., 0], (len(V), 1))+np.repeat(e[None]*.3, len(V), 0)); ms.append(Mesh(V, N, cc, grid_f(17, 3), 0, np.stack([0*tt, 0*tt, .15+.55*tt**1.5, 0*tt], -1)))
    W('palmier', merge(ms))
if want('cactus'):
    s = Sculpt(tau=.03); A = '#4fae6a'; s.add(rcone((0, -.2, 0), (0, 1.75, 0), .42, .36), A).add(rcone((.3, .75, 0), (.85, .85, .05), .20, .20), A, k=.06).add(rcone((.85, .85, .05), (.88, 1.5, .05), .20, .18), A, k=.06).add(rcone((-.3, 1.05, 0), (-.72, 1.12, 0), .17, .17), A, k=.06).add(rcone((-.72, 1.12, 0), (-.74, 1.6, 0), .17, .15), A, k=.06)
    def disp(P): return .035*np.abs(np.sin(np.arctan2(P[..., 2], P[..., 0]+1e-6)*5))
    s.disp = disp; s.paint = lambda v, n, c, e: (mix(mix(T(v, '#2f8a5a'), C('#a8e88a'), ss(.2, 1.9, v[:, 1])), C('#fff6d0'), ss(.74, .78, noise3(v*15, 6))*.8), e); m = s.mesh((-1.0, -.2, -.55), (1.15, 2.25, .55), .036, 2600, ao=(.05, .12), aos=.5); fl = []
    for x, y, z in ((0, 2.1, 0), (.88, 1.68, .05), (-.74, 1.74, 0)):
        for i in range(5): a = i*1.2566; fl.append(sphere((x+np.cos(a)*.10, y+.02, z+np.sin(a)*.10), (.075, .045, .075), '#ff7ac0', 7, 5))
        fl.append(sphere((x, y+.04, z), .05, '#ffe07a', 7, 5))
    W('cactus', merge([m]+fl))
if want('buisson'):
    s = Sculpt(tau=.05); g = np.random.default_rng(8)
    for i in range(9): a = i*2.4; d = .5*np.sqrt(i/9); s.add(ell((np.cos(a)*d, .34+.22*g.random()-.1*d, np.sin(a)*d), (.42, .38, .42)), '#5fae4a', k=.06)
    s.disp = lambda P: -(noise3(P*7.5, 2)-.5)*.17-(noise3(P*15, 3)-.5)*.06; s.paint = lambda v, n, c, e: (mix(mix(T(v, '#2f7a42'), C('#b0ea62'), ss(.1, .85, v[:, 1]+(noise3(v*8, 9)-.5)*.5)), C('#ffd0e8'), ss(.74, .77, noise3(v*11, 6))*(n[:, 1] > 0)), e); m = s.mesh((-1.1, -.1, -1.1), (1.1, 1.15, 1.1), .04, 3000, ao=(.06, .14), aos=.6); m.rig[:, 2] = np.clip(m.v[:, 1]*.18, 0, 1); W('buisson', m)
if want('champi_rebond'):
    s = Sculpt(tau=.03); s.add(ell((0, .98, 0), (1.05, .42, 1.05)), '#ff4f5f').cut(ell((0, .62, 0), (.98, .28, .98)), '#ffe0c8', .05).add(rcone((0, -.2, 0), (0, .95, 0), .30, .22), '#fff0d8', k=.05).add(torus((0, .70, 0), .25, .07), '#ffffff', k=.03)
    dots = [(np.cos(a)*r, np.sin(a)*r, q) for a, r, q in ((0, 0, .22), (.5, .58, .15), (1.9, .55, .17), (3.1, .62, .13), (4.2, .56, .18), (5.4, .60, .14), (1.2, .88, .09), (2.6, .90, .10), (3.7, .88, .08), (4.9, .90, .09), (0, .90, .09))]
    def P(v, n, c, e):
        cap = np.exp(-np.linalg.norm(c-C('#ff4f5f'), axis=1)*14)*(v[:, 1] > .7); c = mix(c, C('#c81e50'), cap*ss(1.0, .75, v[:, 1])); m = 0
        for x, z, q in dots: m = np.maximum(m, ss(q, q*.85, np.hypot(v[:, 0]-x, v[:, 2]-z)))
        return mix(c, C('#fff8ec'), cap*m), cap*m*.35
    s.paint = P; W('champi_rebond', s.mesh((-1.15, -.2, -1.15), (1.15, 1.5, 1.15), .034, 4200, ao=(.05, .12, .25), aos=.55))
if want('stalactite'):
    s = Sculpt(tau=.1); g = np.random.default_rng(4)
    for i in range(6): a = i*2.4; d = .42*np.sqrt(i/6); L = (2.7 if i == 0 else 1.0+1.3*g.random()); s.add(rcone((np.cos(a)*d, .3, np.sin(a)*d), (np.cos(a)*d*.8, -L, np.sin(a)*d*.8), .30-.02*i, .025), '#c4c4c8', k=.14)
    s.disp = lambda P: -(noise3(P*[5, 2.4, 5], 6)-.5)*.10; s.paint = lambda v, n, c, e: (c*(.62+.62*fbm(v*2.6, 3, 7))[:, None], e); W('stalactite', s.mesh((-.95, -2.9, -.95), (.95, .35, .95), .045, 2400, ao=(.08, .2), aos=.6))
if want('loutre_neige'):
    s = Sculpt(tau=.02); Wt = '#f4faff'; s.add(ell((0, .50, 0), (.62, .56, .60)), Wt).add(ell((0, 1.22, .02), (.44, .42, .42)), Wt, k=.05).add(ell((0, 1.70, .06), (.36, .33, .33)), Wt, k=.04).mir(lambda x: ell((x*.27, 1.97, .0), (.11, .11, .06)), Wt, k=.03).mir(lambda x: ell((x*.09, 1.62, .34), (.11, .085, .08)), Wt, k=.03).add(ell((0, 1.70, .43), (.05, .04, .035)), '#2a2030', k=.004).mir(lambda x: ell((x*.14, 1.80, .345), (.042, .052, .03)), '#2a2030', k=.003).add(torus((0, 1.45, .04), .33, .085), '#ff4f45', k=.01).add(rcone((.20, 1.42, .32), (.30, .98, .52), .085, .10, (1, 1, .5)), '#ff4f45', k=.02).mir(lambda x: rcone((x*.40, 1.25, .1), (x*.72, 1.05, .32), .10, .11), Wt, k=.04).add(rcone((0, .3, -.45), (0, .12, -1.15), .22, .10), Wt, k=.08)
    s.disp = lambda P: -(noise3(P*8, 1)-.5)*.03; s.paint = lambda v, n, c, e: (mix(mix(c, C('#2a2030'), (ss(1.25, .85, np.linalg.norm((np.abs(v)*[1, 1, 1]-[.135, 1.80, .345])/[.05, .062, .06], axis=1)))*(v[:, 2] > .2)), C('#ff9fa8'), np.exp(-((v[:, 1]-1.66)/.05)**2-((np.abs(v[:, 0])-.24)/.05)**2)*(v[:, 2] > .2)*.8), e); W('loutre_neige', s.mesh((-.95, -.05, -1.35), (.95, 2.15, .75), .032, 4500, ao=(.05, .12), aos=.4))
if want('lampion'):
    n = 24; prof = [(.10, .52), (.30, .47), (.44, .32), (.50, .12), (.50, -.08), (.44, -.28), (.30, -.43), (.10, -.48)]; t = np.linspace(0, 1, 40); pr = PchipInterpolator(np.linspace(0, 1, 8), np.array(prof))(t); a = np.linspace(0, 2*np.pi, n+1); rb = 1-.045*np.abs(np.sin(t*np.pi*8))**.5
    V = np.stack([np.outer(pr[:, 0]*rb, np.cos(a)), np.repeat(pr[:, 1:], n+1, 1), np.outer(pr[:, 0]*rb, np.sin(a))], -1).reshape(-1, 3); N = norm(V*[1, 1.1, 1]); cc = mix(T(V, '#ffd8a0'), C('#fff6d8'), ss(.4, 0, np.abs(V[:, 1]))); cc *= (.80+.20*np.repeat(np.abs(np.sin(t*np.pi*8))**.6, n+1))[:, None]; f_ = grid_f(40, n+1); body = Mesh(V, N, cc, f_, .8); body.f = body.f if np.dot(np.cross(V[f_[0, 1]]-V[f_[0, 0]], V[f_[0, 2]]-V[f_[0, 0]]), N[f_[0, 0]]) > 0 else f_[:, ::-1]
    R = '#c8402f'; ring = lambda y, r, q: tube([(np.cos(x)*r, y, np.sin(x)*r) for x in np.linspace(0, 6.2832, 25)], q, R, 7); ms = [body, ring(.53, .13, .05), ring(-.50, .13, .05), tube([(0, .52, 0), (.02, .72, 0), (0, .86, 0)], [.02, .02], '#7a4a2a', 6), tube([(0, -.50, 0), (0, -.66, 0)], [.05, .035], '#ffcf5a', 7)]
    for i in range(9): q = i*.7; ms.append(tube([(np.cos(q)*.025, -.62, np.sin(q)*.025), (np.cos(q)*.06, -.92, np.sin(q)*.06)], [.012, .006], '#ff6a4a', 4))
    W('lampion', merge(ms))
# ---- accessoires, dans le repère de l'os « tête » (crâne ~ (0, .35, .08))
HB = np.array([0, .10, .50])
if want('acc'):
    ms = []  # fleur derrière l'oreille
    for i in range(6): a = i*np.pi/3; e = np.array([np.cos(a), np.sin(a), 0]); ms.append(Mesh(*(lambda q: (q.v@rot(0, 28, 0).T+np.array([.225, .235, .165]), q.n@rot(0, 28, 0).T, q.c, q.f))(sphere(e*.052, (.040, .040, .018), '#ff7a8a' if i % 2 else '#ff9aa8', 9, 6))))
    ms.append(sphere((.232, .235, .180), (.030, .030, .022), '#ffd84a', 9, 6, .3)); W('acc_fleur', merge(ms))
    s = Sculpt(tau=.012); s.add(ell((0, .395, .05), (.185, .125, .175), rot(-12, 0, 0)), '#2a2f55')  # tricorne
    for i in range(3): a = np.radians(90+i*120); b = np.radians(210+i*120); p, q = [np.array([np.cos(x)*.34, .355+.03*(np.sin(x) > .5), .05+np.sin(x)*.30]) for x in (a, b)]; m_ = (p+q)/2; m2 = m_*[.72, 1, 1]+[0, .13, -.012]; s.add(rcone(p, m2, .030, .055), '#2a2f55', k=.05).add(rcone(m2, q, .055, .030), '#2a2f55', k=.05).add(rcone(p+[0, .022, 0], m2+[0, .052, 0], .013, .013), '#ffcf5a', k=.004).add(rcone(m2+[0, .052, 0], q+[0, .022, 0], .013, .013), '#ffcf5a', k=.004)
    s.add(ell((0, .345, .05), (.27, .028, .25)), '#2a2f55', k=.03); s.add(ell((0, .455, .245), (.040, .040, .02)), '#fff6e4', k=.004).mir(lambda x: rcone((x*.05, .405, .25), (-x*.05, .425, .25), .009, .009), '#fff6e4', k=.004); s.paint = lambda v, n, c, e: (mix(c, C('#1a1420'), (np.abs(np.abs(v[:, 0])-.015) < .009)*(np.abs(v[:, 1]-.458) < .010)*(v[:, 2] > .25)), e); W('acc_tricorne', s.mesh((-.42, .28, -.32), (.42, .60, .44), .0085, 5200, ao=(.02, .05), aos=.5))
    ms = [tube([(0, .33, .10), (0, .47, .14), (0, .56, .27), (0, .53, .40)], [.016, .011, .008], ['#5a3fb0', '#8ff0ff'], 7, res=16), sphere((0, .505, .425), (.050, .055, .050), '#d8fff4', 14, 10, 1.)]  # leurre d'abysse
    for x in (1, -1): ms.append(fin([(x*.24, .15, .02), (x*.22, .02, -.02)], [(x*.42, .24, -.08), (x*.46, .10, -.10), (x*.36, -.06, -.10)], ['#5a3fb0', '#58f0ff'], 5, 14, ribs=4, scallop=.3, em=.5))
    W('acc_leurre', merge(ms))
    n = 40; a = np.linspace(0, 2*np.pi, n+1); rr = np.linspace(0, 1, 12); A_, RR = np.meshgrid(a, rr); y = .56-.235*RR**1.05-.0*RR; V = np.stack([np.cos(A_)*RR*.44, y+.006*np.sin(A_*20), .05+np.sin(A_)*RR*.42], -1).reshape(-1, 3); cc = mix(T(V, '#e8b85a'), C('#fff0b0'), (.5+.5*np.sin(RR.ravel()*42))*.6); cc = mix(cc, C('#c8402f'), ss(.03, .02, np.abs(RR.ravel()-.42))); N = norm(np.stack([np.cos(A_)*.5, np.ones_like(A_), np.sin(A_)*.5], -1).reshape(-1, 3)); g_ = grid_f(12, n+1); ms = [Mesh(V, N, cc, g_[:, ::-1]), Mesh(V-[0, .014, 0], -N, cc*.6, g_)]; W('acc_paille', merge(ms))
    ms = [fin([(0, .30, .22), (0, .36, .08), (0, .30, -.08), (0, .18, -.16)], [(0, .44, .22), (0, .60, .04), (0, .52, -.20), (0, .30, -.32)], ['#ff5a2a', '#fff6e0'], 7, 30, ribs=8, scallop=.2, em=.15)]  # crête et moustaches de koï
    for x in (1, -1): ms.append(tube([(x*.10, .02, .33), (x*.24, -.01, .42), (x*.36, .06, .34), (x*.42, .16, .24)], [.014, .010, .003], ['#ffcf5a', '#fff6d0'], 6, res=16, em=.2)); ms.append(fin([(x*.27, .10, .04), (x*.25, .0, .02)], [(x*.42, .16, -.10), (x*.44, .04, -.12), (x*.34, -.06, -.08)], ['#ff5a2a', '#fff6e0'], 5, 12, ribs=4, scallop=.2))
    W('acc_koi', merge(ms))
    ms = []  # couronne de lotus
    for ring, (k, l, tl, r) in enumerate(((10, .13, .55, .175), (10, .11, 1.0, .165))):
        for i in range(k):
            q = (i+.5*ring)*2*np.pi/k; e = np.array([np.cos(q), 0, np.sin(q)*.95]); sd = np.array([-e[2], 0, e[0]]); b = e*r+[0, .335+.012*ring, .06]; d = e*np.cos(tl)+np.array([0, np.sin(tl), 0]); t = np.linspace(0, 1, 7)[:, None]; c = b+d*l*t+np.array([0, .02, 0])*t*t; w = .040*np.sin(np.pi*np.clip(t*.85+.12, 0, 1)); V = np.stack([c-sd*w+[0, .01, 0], c, c+sd*w+[0, .01, 0]], 1).reshape(-1, 3); tt = np.repeat(t[:, 0], 3); ms.append(Mesh(V, norm(np.tile(d*.2+[0, 1, 0], (21, 1))), mix(T(V, '#ff7ab8'), C('#fff0fa'), 1-tt), grid_f(7, 3), .25*tt))
    ms.append(tube([(np.cos(x)*.17, .335, .06+np.sin(x)*.16) for x in np.linspace(0, 6.2832, 31)], .016, '#8fd06a', 6)); W('acc_lotus', merge(ms))
    a = np.linspace(-2.35, 2.35, 33); p = np.stack([np.sin(a)*.17, .62-np.cos(a)*.17, np.full(33, .02)], -1); ms = [tube(p, list(.004+.034*np.cos(np.linspace(-1.5, 1.5, 33))**1.2), ['#ffe9a8', '#fff8e0'], 10, .9)]  # croissant et étoiles
    for x, y, r in ((0, .64, .040), (-.24, .56, .022), (.25, .52, .026)): ms.append(Mesh(*(lambda q: (q.v*[1, 1, 1], q.n, q.c, q.f, q.em))(sphere((x, y, .02), (r, r, r*.6), '#fff8d0', 8, 6, 1.))))
    W('acc_lune', merge(ms))
    # Pim : repère du modèle, sommet du crâne ~ (0, .36, 0)
    s = Sculpt(tau=.02); [s.add(ell((np.cos(i*np.pi/4)*.20, .0, np.sin(i*np.pi/4)*.20), (.27, .36, .27)), '#ff8a2a', k=.02) for i in range(8)]; s.paint = lambda v, n, c, e: (mix(c, C('#d85a10'), ss(.02, -.02, np.abs((np.arctan2(v[:, 2], v[:, 0])/(np.pi/4)+.5) % 1-.5)*.4-.17)*.7), e*0+.25); s.cut(ell((0, -.02, .62), (.30, .27, .34)), '#ffcf5a', .03, .5).cut(ell((0, -.62, 0), (.6, .36, .6)), '#ffcf5a', .02, .4); m = s.mesh((-.56, -.45, -.56), (.56, .42, .56), .022, 4200, ao=(.03, .07), aos=.4); W('pim_citrouille', merge([m, tube([(0, .30, 0), (.02, .46, -.02), (.10, .56, -.05)], [.075, .05, .055], ['#4a8a3a', '#7ac85a'], 7, res=8)]))
    ms = []
    for i in range(5): q = i*2*np.pi/5; e = np.array([np.cos(q), 0, np.sin(q)]); sd = np.array([-e[2], 0, e[0]]); t = np.linspace(0, 1, 8)[:, None]; c = e*.42*t+np.array([0, .40, 0])+np.array([0, 1, 0])*(.10*t-.16*t*t); w = .19*np.sin(np.pi*np.clip(t*.80+.12, 0, 1))*(1-.35*(t > .93)); V = np.stack([c-sd*w, c-[0, .015, 0], c+sd*w], 1).reshape(-1, 3); tt = np.repeat(t[:, 0], 3); ms.append(Mesh(V, norm(np.tile(e*.3+[0, 1, 0], (24, 1))), mix(T(V, '#ff6aa8'), C('#ffe0f0'), ss(0, .7, tt)), grid_f(8, 3), .15))
    ms.append(sphere((0, .41, 0), (.07, .05, .07), '#ffe07a', 10, 7, .4)); W('pim_sakura', merge(ms))
    P5 = []; [P5.append((np.sin(i*np.pi/5)*(.34 if i % 2 == 0 else .15), np.cos(i*np.pi/5)*(.34 if i % 2 == 0 else .15))) for i in range(10)]
    V, Fc = [(0, .62, .07), (0, .62, -.07)], []; [V.append((x, .62+y, 0)) for x, y in P5]
    for i in range(10): j = (i+1) % 10; Fc += [(0, 2+j, 2+i), (1, 2+i, 2+j)]
    V = np.array(V, F); Fc = np.array(Fc); V2 = V[Fc].reshape(-1, 3); nn = norm(np.cross(V[Fc[:, 1]]-V[Fc[:, 0]], V[Fc[:, 2]]-V[Fc[:, 0]])); W('pim_etoile', Mesh(V2, np.repeat(nn, 3, 0), '#ffe27a', np.arange(len(V2)).reshape(-1, 3), .9))
    s = Sculpt(tau=.012); s.add(rcone((0, .30, 0), (.06, .86, -.10), .30, .02), '#5a2f9a').add(ell((0, .27, 0), (.52, .035, .50)), '#5a2f9a', k=.04).add(torus((0, .33, 0), .285, .03), '#ffcf5a', k=.006); s.paint = lambda v, n, c, e: (mix(c, C('#ffe9a8'), ss(.70, .73, noise3(v*9, 3))*(v[:, 1] > .38)), e); W('pim_sorcier', s.mesh((-.6, .18, -.58), (.6, .95, .58), .018, 3000, ao=(.03, .07), aos=.4))
    ms = []  # flammes de Braise
    for i in range(7): q = i*2*np.pi/7; r = .20 if i else 0; b = np.array([np.cos(q)*r, .26, np.sin(q)*r]); h = .34+.12*(i % 3 == 0); ms.append(cone(b, b+np.array([np.cos(q)*.10, h, np.sin(q)*.10-.06]), .11, ['#ff5a1e', '#ffe07a'], 8, n=7, em=.8, bend=(.03*np.cos(i), 0, .05), rig=(0, 0, .6, 0)))
    W('pim_braise', merge(ms))
