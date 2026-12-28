"""Les dix terreurs (mignonnes) du voyage."""
import sys; from sculpt import *
OUT = sys.argv[1] if len(sys.argv) > 1 else "."; ONLY = sys.argv[2].split(",") if len(sys.argv) > 2 else (None if __name__ == "__main__" else [])
NAVY = '#1c0f26'
class Fish:
    def __init__(s, z0, L, hinge=None, curve=0., open0=5, tilt=0):
        s.s = Sculpt(tau=.012); s.z0, s.L = z0, L; s.h = hinge; s.curve = curve; s.tilt = np.radians(tilt); s.ex = []; s.eyes = []
        if hinge:
            hy, hz = hinge; a1, a2 = np.radians(open0*.35)+s.tilt, -np.radians(open0*.65)+s.tilt
            def wedge(P):
                y = P[..., 1]-hy-curve*P[..., 0]**2; z = P[..., 2]-hz
                return np.maximum(np.maximum(y*np.cos(a1)-z*np.sin(a1), -(y*np.cos(a2)-z*np.sin(a2))), -z-.0)-.004
            s.wedge = wedge; s.op = np.radians(open0)
    def cutmouth(s, cav=None, col='#6a1530', lip=.012):
        s.s.cut(s.wedge, col, lip)
        if cav: s.s.cut(cav, col, .02)
    def mid(s, x, z): return s.h[0]+s.curve*x**2+(z-s.h[1])*np.tan(s.tilt)
    def jaw(s, m, soft=.02):
        if s.h: v = m.v; m.rig[:, 0] = ss(-.10, .22, (v[:, 2]-s.h[1])/s.L*2)*ss(soft, -soft, v[:, 1]-s.mid(v[:, 0], v[:, 2]))
        return m
    def teeth(s, n, l, r, span=72, inset=.03, both=True, col='#fffbea', jit=.25, fang=(), low=1., out=.0, c0=None):
        rng = np.random.default_rng(7); hy, hz = s.h; z0 = hz if c0 is None else c0
        for up in ((1, 0) if both else (1,)):
            m = n if up else n-1
            for i in range(m):
                a = np.radians(np.linspace(-span, span, m)[i]); d = np.array([np.sin(a), 0, np.cos(a)]); best = None
                for t in np.linspace(.02, 2.2, 260):  # dernière sortie de la lèvre
                    p = np.array([d[0]*t, 0, z0+d[2]*t]); g = max(0, p[2]-hz); p[1] = s.mid(p[0], p[2])+(.02*s.L/2+g*np.tan(s.op*.38) if up else -.02*s.L/2-g*np.tan(s.op*.68))
                    if s.s.D(p[None].astype(F))[0] < 0: best = p
                if best is None or best[2] < hz+.02: continue
                p = best-d*inset; ln = l*(1+jit*(rng.random()-.5)*2)*(1 if up else low); ln *= dict(fang).get(min(i, m-1-i), 1); sg = -1 if up else 1
                p[1] -= sg*.012*s.L; tip = p+np.array([d[0]*out*ln, sg*ln, d[2]*out*ln]); s.ex.append(cone(p, tip, r*(1 if up else .9), col, 6, rig=(0 if up else 1, 0, 0, 0), bend=d*ln*.08))
    def eye(s, y, z, fw, r, sx=(1, -1), **k):
        for x in sx: f = norm((x*fw[0], fw[1], fw[2])); c = s.s.hit((0, y, z), f); s.eyes.append(eye(c-f*r*k.get('sink', .22), f, r, flat=k.get('flat', .5), tall=k.get('tall', 1.08), side=x))
    def both(s, fn): s.ex.append(fn(1)); s.ex.append(fn(-1))
    def save(s, name, lo, hi, h, tris, extras, **k):
        m = s.jaw(s.s.mesh(lo, hi, h, tris, ao=k.get('ao', (.03, .07, .14)), aos=k.get('aos', .62)))
        if k.get('puff'): m.rig[:, 3] = .72
        hy, hz = s.h or (0, 0); write_glb(f'{OUT}/{name}.glb', {'body': merge([m]+s.ex), 'eyes': merge(s.eyes)}, extras={'body': [s.z0, s.L, float(hy), float(hz)], **extras})
def shade(top, side, belly, y0=.0, y1=-.12, t0=.05, t1=.25, isp=None):
    def f(v, n): c = mix(np.tile(C(side), (len(v), 1)), C(top), ss(t0, t1, v[:, 1]+n[:, 1]*.06)); return mix(c, C(belly), ss(y0, y1, v[:, 1]-n[:, 1]*.02))
    return f
def keep(v, c, cs, names, new):  # conserve les couleurs des pièces rapportées
    for q in names: k = np.exp(-np.linalg.norm(cs-C(q), axis=1)*40); new = mix(new, cs, k)
    return new
def tailfin(z, up, dn, w, cols, attach=.06, notch=.35, **k):
    return fin([(0, attach, z+.04), (0, 0, z), (0, -attach, z+.04)], [(0, up*.55, z-w*.45), (0, up, z-w), (0, up*.45, z-w*(1-notch*.6)), (0, 0, z-w*(1-notch)), (0, -dn*.45, z-w*(1-notch*.6)), (0, -dn, z-w), (0, -dn*.55, z-w*.45)], cols, **{'cols_n': 30, 'wob': .5, **k})
def pect(x, base, tip, cols, fl=1., **k):
    X = lambda p: [(x*a, b, c) for a, b, c in p]; return fin(X(base), X(tip), cols, flap=fl, **k)
want = lambda n: ONLY is None or n in ONLY

if want('fugu'):
    f = Fish(.85, 1.7, (-.10, .60), curve=-.8, open0=7); s = f.s; Y, W = '#ffc23d', '#fff6df'
    s.add(loft([(-.95, .05, .06, .05, .02), (-.7, .14, .14, .12, .01), (-.4, .40, .38, .36, 0), (0, .60, .56, .58, 0), (.4, .56, .52, .54, 0), (.68, .38, .34, .36, 0), (.86, .15, .13, .14, -.03)], p=2.1), Y)
    s.add(ell((0, -.045, .84), (.16, .075, .12)), W, k=.05).add(ell((0, -.145, .82), (.14, .07, .11)), W, k=.05)
    f.cutmouth(ell((0, -.09, .74), (.10, .055, .14)))
    def P(v, n, c, e):
        o = c; b = mix(np.tile(C(Y), (len(v), 1)), C('#e2782a'), ss(.12, .5, v[:, 1])); sp = noise3(v*7.5, 4); b = mix(b, C('#7a3518'), ss(.60, .68, sp)*ss(-.02, .2, v[:, 1])); b = mix(b, C(W), ss(.02, -.12, v[:, 1]+.05*np.sin(v[:, 2]*14)))
        bl = np.exp(-((v[:, 1]+.07)/.085)**2-((v[:, 2]-.56)/.10)**2)*(np.abs(v[:, 0]) > .25); return keep(v, c, o, [W], mix(b, C('#ff7f7a'), bl*.8)), e
    s.paint = P; rng = np.random.default_rng(1); g = (1+5**.5)/2
    for i in range(110):
        y = 1-2*(i+.5)/110; a = 2*np.pi*i/g; d = np.array([np.cos(a)*np.sqrt(1-y*y), y, np.sin(a)*np.sqrt(1-y*y)])
        if d[2] > .78 or d[2] < -.86: continue
        p = s.hit((0, 0, .1), d); n = s.grad(p[None].astype(F), .01)[0]; k = cone(p-n*.03, p+n*.065, .032, ['#ffd98a', '#fffdf0'], 6, n=3); t = np.repeat(np.linspace(0, 1, 4), 7); k.n[:] = n; k.rig[:, 3] = .72+.26*t; f.ex.append(k)
    f.eye(.16, .42, (.62, .22, .75), .165); f.teeth(3, .055, .032, span=16, inset=.03, jit=0)
    f.ex.append(tailfin(-.90, .30, .26, .34, ['#ff9d2e', '#ffe08a'], notch=.1)); f.ex.append(fin([(0, .42, -.30), (0, .24, -.62)], [(0, .70, -.62), (0, .46, -.92)], ['#ff9d2e', '#ffe08a'], wob=.8, cols_n=16, ribs=5)); f.ex.append(fin([(0, -.40, -.34), (0, -.2, -.62)], [(0, -.64, -.62), (0, -.40, -.88)], ['#ff9d2e', '#ffe08a'], wob=.8, cols_n=16, ribs=5))
    f.both(lambda x: pect(x, [(.56, .06, .16), (.58, -.16, .10)], [(.86, .22, -.12), (.95, -.02, -.2), (.84, -.26, -.14)], ['#ff9d2e', '#ffe9a8'], 1.1, ribs=6))
    f.save('fugu', (-.7, -.7, -1.05), (.7, .7, 1.0), .017, 15000, dict(eye=dict(irisA='#1c3f3a', irisB='#4fe0b0', iris=.74), lid='#e2782a', gloss=.35, vmax=.45), puff=1)
if want('barracuda'):
    f = Fish(1.25, 2.6, (-.03, .62), curve=-.5, open0=6); s = f.s
    s.add(loft([(-1.25, .03, .07, .07, 0), (-1.0, .055, .09, .09, 0), (-.5, .13, .17, .17, 0), (.1, .175, .22, .21, 0), (.6, .165, .20, .18, .0), (.95, .10, .10, .10, -.02), (1.28, .035, .035, .045, -.05)]), '#6fb7d8'); s.add(rcone((0, -.09, .7), (0, -.085, 1.33), .10, .032, (1, .7, 1)), '#6fb7d8', k=.04)
    f.cutmouth(ell((0, -.035, .92), (.075, .045, .30)))
    def P(v, n, c, e):
        b = shade('#1d5c8f', '#8fd3e6', '#f4fbff', -.01, -.1, .02, .14)(v, n); st = ss(.45, .7, np.sin(v[:, 2]*17+np.abs(v[:, 1])*7))*ss(-.02, .06, v[:, 1])*ss(.55, .3, v[:, 2]); b = mix(b, C('#123a66'), st*.85); return b, np.maximum(e, 0)
    s.paint = P; f.teeth(15, .075, .017, span=60, inset=.015, fang={3: 1.9, 5: 1.5}, c0=.62)
    f.eye(.07, .52, (.85, .22, .62), .095); D = ['#123a66', '#5fd0e8']
    f.ex += [tailfin(-1.22, .42, .42, .42, D, notch=.6), fin([(0, .20, .0), (0, .16, -.22)], [(0, .44, -.20), (0, .24, -.36)], D, cols_n=14, ribs=4), fin([(0, .15, -.52), (0, .10, -.8)], [(0, .38, -.72), (0, .17, -.95)], D, cols_n=14, ribs=4), fin([(0, -.15, -.52), (0, -.10, -.8)], [(0, -.38, -.72), (0, -.17, -.95)], D, cols_n=14, ribs=4)]
    f.both(lambda x: pect(x, [(.15, -.08, .40), (.15, -.14, .34)], [(.36, -.12, .12), (.33, -.24, .14)], D, .8, cols_n=12, ribs=4))
    f.save('barracuda', (-.3, -.4, -1.4), (.3, .4, 1.5), .0135, 15000, dict(eye=dict(irisA='#5a2a00', irisB='#ffd23d', iris=.66, slit=.3), lid='#2f78a8', gloss=.7))
if want('murene'):
    f = Fish(1.05, 5.2, (.0, .42), curve=-.4, open0=9); s = f.s; A = '#7b3fb0'
    s.add(loft([(-4.1, .02, .05, .05, 0), (-3.4, .08, .13, .13, 0), (-2, .15, .20, .20, 0), (-.8, .19, .235, .235, 0), (-.1, .235, .30, .29, .02), (.35, .25, .31, .27, .04), (.75, .20, .21, .19, .02), (1.08, .11, .09, .11, 0)]), A); s.add(ell((0, .23, .2), (.17, .17, .3)), A, k=.12)
    s.mir(lambda x: rcone((x*.07, .10, 1.02), (x*.085, .17, 1.13), .024, .016), '#ffd23d', k=.012)
    f.cutmouth(ell((0, -.01, .72), (.14, .085, .30)))
    def P(v, n, c, e):
        o = c; b = shade('#5a2590', '#8d4fc4', '#e9b6f2', -.06, -.2, .06, .26)(v, n); q = v*np.array([4.2, 4.2, 4.2], F); sp = ss(.63, .69, noise3(q, 9)); b = mix(b, C('#ffd84a'), sp*ss(-.2, -.02, v[:, 1])); bl = np.exp(-((v[:, 1]-.03)/.05)**2-((v[:, 2]-.50)/.08)**2); return keep(v, c, o, ['#ffd23d'], mix(b, C('#ff7fae'), bl*.6)), np.maximum(e, sp*.35*ss(-.2, 0, v[:, 1]))
    s.paint = P; f.teeth(11, .10, .022, span=58, inset=.02, fang={2: 1.5, 4: 1.4}, c0=.42); f.eye(.13, .56, (.74, .30, .68), .115)
    f.ex.append(fin([(0, .29, .05), (0, .22, -.9), (0, .18, -2), (0, .11, -3.4), (0, 0, -4.1)], [(0, .42, -.12), (0, .47, -1), (0, .42, -2.1), (0, .32, -3.5), (0, 0, -4.35)], ['#5a2590', '#ff7fd0'], cols_n=90, ribs=26, wob=1., scallop=.12, em=.25)); f.ex.append(fin([(0, -.18, -1.6), (0, -.11, -3.2), (0, 0, -4.1)], [(0, -.33, -1.8), (0, -.27, -3.4), (0, 0, -4.35)], ['#5a2590', '#ff7fd0'], cols_n=60, ribs=16, wob=1., scallop=.12, em=.25))
    f.save('murene', (-.4, -.5, -4.2), (.4, .6, 1.25), .021, 17000, dict(eye=dict(irisA='#3a0a3a', irisB='#ff9df0', iris=.60, slit=.0), lid='#7b3fb0', gloss=.6))
def shark(name, top, side, belly, scars=False, h=.0175, tris=17000):
    f = Fish(1.12, 2.4, (-.10, .42), curve=-.95, open0=9, tilt=2); s = f.s
    s.add(loft([(-1.15, .05, .075, .06, .06), (-.9, .09, .11, .09, .04), (-.4, .26, .27, .24, .02), (.15, .42, .40, .38, 0), (.6, .41, .37, .34, .0), (.95, .25, .20, .20, .02), (1.18, .07, .06, .06, .04)], p=2.15), side)
    s.mir(lambda x: rcone((x*.20, .25, .72), (x*.33, .30, .45), .055, .04), side, k=.06)  # arcades
    f.cutmouth(ell((0, -.13, .68), (.29, .14, .30)), '#7a1838'); s.add(ell((0, -.235, .66), (.13, .05, .20)), '#ff7a90', k=.02, rig=(1, 0, 0, 0))
    def P(v, n, c, e):
        o = c; x, y, z = v.T; b = shade(top, side, belly, -.02, -.08, .1, .34)(v, n); 
        for zc in (.10, .02, -.06): b = mix(b, C(top), ss(.014, .008, np.abs(z-zc-y*.12))*ss(.12, .09, np.abs(y-.02))*(np.abs(x) > .2))
        bl = np.exp(-((y+.015)/.05)**2-((z-.60)/.09)**2)*(np.abs(x) > .2); b = mix(b, C('#ff8f9d'), bl*(.35 if scars else .7))
        if scars:
            g = 0*y
            for zc, a in ((-.25, .9), (-.38, .9), (.30, -.8)): g = np.maximum(g, ss(.022, .010, np.abs(z-zc-(np.abs(x)-.2)*a-y*.25))*ss(.0, .08, y))
            g = np.maximum(g, ss(.70, .73, noise3(v*5.5, 3))*ss(.05, .2, y)*.7); b = mix(b, C('#ff8a3a'), g); e = np.maximum(e, g*.9)
        return keep(v, c, o, ['#ff7a90'], b), e
    s.paint = P; f.teeth(13 if not scars else 17, .105 if not scars else .125, .038, span=74, inset=.045, c0=.45, low=.8, jit=.18 if not scars else .35, fang={2: 1.35})
    f.eye(.12, .55, (.80, .22, .60), .125 if not scars else .115); T = [top, side]
    f.ex += [tailfin(-1.1, .62, .42, .48, T, attach=.09, notch=.55, scallop=.02 if not scars else .1, ribs=3), fin([(0, .37, .22), (0, .33, -.18)], [(0, .60, .05), (0, .82, -.20), (0, .62, -.24), (0, .40, -.34)], T, cols_n=20, ribs=3, scallop=.02 if not scars else .14, wob=.3), fin([(0, .16, -.66), (0, .12, -.82)], [(0, .30, -.86), (0, .16, -.96)], T, cols_n=10, ribs=2, scallop=.02)]
    f.both(lambda x: pect(x, [(.36, -.14, .30), (.34, -.20, .0)], [(.62, -.24, .12), (.92, -.36, -.18), (.70, -.30, -.24), (.42, -.25, -.16)], [side, top], 1., cols_n=20, ribs=3, scallop=.02 if not scars else .1)); f.both(lambda x: pect(x, [(.18, -.18, -.48), (.12, -.14, -.62)], [(.32, -.30, -.70), (.18, -.22, -.78)], [side, top], .6, cols_n=10, ribs=2, scallop=.02))
    if scars:
        for i in range(26):
            r = np.random.default_rng(i); d = norm((r.choice([-1, 1])*(.3+r.random()), .55+r.random(), 0)); p = s.hit((0, 0, -.5+r.random()*1.0), d); f.ex.append(cone(p-d*.02, p+d*(.03+.02*r.random()), .03+.02*r.random(), ['#cfc3b0', '#fff3dd'], 6, n=2))
    f.save(name, (-.6, -.55, -1.3), (.6, .6, 1.3), h, tris, dict(eye=dict(irisA='#0b1c33' if not scars else '#4a0a00', irisB='#5fb8ff' if not scars else '#ff7a2a', iris=.72 if not scars else .58, slit=0 if not scars else .75, glow=0 if not scars else .5), lid=top, gloss=.55))
if want('requin'): shark('requin', '#3f6f9e', '#7fb0d6', '#ffffff')
if want('megalodon'): shark('megalodon', '#1b2a55', '#3c5488', '#d9e2f2', True, .0165, 22000)
if want('baudroie'):
    f = Fish(1.0, 2.0, (-.13, .20), curve=-.55, open0=26, tilt=8); s = f.s; A = '#4a2f86'
    s.add(loft([(-.95, .05, .08, .08, .02), (-.7, .12, .15, .15, .02), (-.35, .36, .36, .34, 0), (.1, .60, .54, .56, 0), (.5, .60, .48, .58, 0), (.8, .42, .30, .44, -.02), (.98, .18, .12, .22, -.03)], p=2.1), A); s.mir(lambda x: rcone((x*.18, .38, .55), (x*.36, .42, .30), .10, .07), A, k=.08)
    f.cutmouth(ell((0, -.12, .55), (.45, .25, .38)), '#ff5f9a'); s.add(ell((0, -.33, .55), (.18, .06, .26)), '#ffb0d0', k=.02)
    def P(v, n, c, e):
        o = c; x, y, z = v.T; b = shade('#2a1a5e', '#5f3fa8', '#b98ae0', -.18, -.45, .1, .42)(v, n); sp = ss(.66, .71, noise3(v*6, 12))*ss(-.2, .1, y); b = mix(b, C('#58f0ff'), sp); bl = np.exp(-((y-.05)/.06)**2-((z-.62)/.10)**2)*(np.abs(x) > .3); return keep(v, c, o, ['#ffb0d0'], mix(b, C('#ff6fb5'), bl*.7)), np.maximum(e, sp*.9)
    s.paint = P; f.teeth(11, .24, .038, span=74, inset=.05, c0=.25, jit=.35, fang={1: 1.3, 3: 1.35}, col='#f3fff8', low=1.1); f.eye(.24, .45, (.55, .42, .72), .14)
    f.ex.append(tube([(0, .50, .28), (0, .82, .42), (0, 1.02, .78), (0, .94, 1.16), (0, .80, 1.30)], [.045, .028, .02], ['#4a2f86', '#8fefff'], 8, em=lambda t: .5*t, res=18, rig=lambda t: (0, 0, t*1., 0))); f.ex.append(sphere((0, .74, 1.34), (.105, .115, .105), '#eafff0', 16, 12, 1., (0, 0, 1, 0)))
    for a in range(5): q = a*2*np.pi/5; f.ex.append(fin([(.02*np.cos(q), .84, 1.34+.02*np.sin(q)), (.03*np.cos(q+.6), .84, 1.34+.03*np.sin(q+.6))], [(.11*np.cos(q), .93, 1.34+.11*np.sin(q)), (.11*np.cos(q+.8), .92, 1.34+.11*np.sin(q+.8))], ['#58f0ff', '#d0fff0'], 4, 6, ribs=1, em=.6, rigb=(0, 0, 1, 0)))
    T = ['#2a1a5e', '#58f0ff']; f.ex += [tailfin(-.92, .34, .32, .42, T, notch=.1, em=.5), fin([(0, .42, -.12), (0, .22, -.6)], [(0, .72, -.42), (0, .42, -.85)], T, cols_n=20, ribs=6, wob=.8, em=.5, scallop=.2), fin([(0, -.40, -.2), (0, -.2, -.6)], [(0, -.62, -.5), (0, -.38, -.85)], T, cols_n=16, ribs=5, wob=.8, em=.5, scallop=.2)]
    f.both(lambda x: pect(x, [(.52, -.05, .0), (.48, -.28, -.05)], [(.86, .06, -.25), (.94, -.2, -.3), (.78, -.42, -.24)], T, 1.1, ribs=6, em=.5, scallop=.2))
    f.save('baudroie', (-.8, -.75, -1.1), (.8, .75, 1.15), .021, 17000, dict(eye=dict(irisA='#08324a', irisB='#8ffff0', iris=.60, glow=.8), lid='#4a2f86', gloss=.5, lure=[0, .74, 1.34]))
if want('scie'):
    f = Fish(1.0, 3.6, (-.10, .55), curve=-.5, open0=5); s = f.s; A = '#6f9a86'
    s.add(loft([(-2.3, .04, .07, .06, .05), (-1.8, .09, .11, .10, .03), (-1.0, .24, .20, .17, .0), (-.3, .46, .25, .20, 0), (.3, .52, .25, .20, 0), (.75, .38, .18, .15, .01), (1.05, .16, .08, .08, .03)], p=2.0), A); s.add(ell((0, .035, 1.6), (.085, .035, .85)), '#c9b48a', k=.10)
    f.cutmouth(ell((0, -.12, .75), (.22, .06, .18)))
    def P(v, n, c, e):
        o = c; x, y, z = v.T; b = shade('#3f6f66', '#7fb39a', '#fff4dc', -.0, -.08, .04, .2)(v, n); g = ss(.60, .66, noise3(v*np.array([5, 5, 5], F), 21))*ss(.03, .1, y); b = mix(b, C('#e8d38a'), g*.8); r = ss(1.0, 1.15, z); b = mix(b, mix(np.tile(C('#a8875a'), (len(v), 1)), C('#f0dcae'), ss(.0, .06, np.abs(x))), r); bl = np.exp(-((y-.02)/.05)**2-((z-.70)/.08)**2)*(np.abs(x) > .2); return mix(b, C('#ff9f8a'), bl*.7), e
    s.paint = P
    for x in (1, -1):
        for i in range(13): z = 1.08+i*.108; w = .085*np.sqrt(max(0, 1-((z-1.6)/.86)**2)); f.ex.append(cone((x*w*.8, .035, z), (x*(w+.13-.003*i), .035, z+.035), .030, ['#fff2d0', '#ffffff'], 6, n=3))
    f.teeth(9, .035, .018, span=50, inset=.02, c0=.6); f.eye(.08, .62, (.72, .52, .46), .115); T = ['#3f6f66', '#a8dcc0']
    f.ex += [tailfin(-2.25, .52, .28, .46, T, notch=.35, scallop=.03), fin([(0, .22, -.55), (0, .16, -.85)], [(0, .56, -.85), (0, .34, -1.05)], T, cols_n=14, ribs=3), fin([(0, .13, -1.45), (0, .1, -1.7)], [(0, .42, -1.72), (0, .24, -1.9)], T, cols_n=14, ribs=3)]
    f.both(lambda x: pect(x, [(.42, .0, .55), (.48, -.02, .1), (.36, -.02, -.35)], [(.74, .0, .42), (1.05, -.02, .0), (.82, -.02, -.42), (.5, -.02, -.52)], T, 1.2, cols_n=26, ribs=8)); f.both(lambda x: pect(x, [(.26, -.05, -.8), (.18, -.05, -1.1)], [(.52, -.06, -1.1), (.28, -.05, -1.3)], T, .8, cols_n=14, ribs=4))
    f.save('scie', (-.6, -.3, -2.4), (.6, .4, 2.55), .0195, 18000, dict(eye=dict(irisA='#4a2a00', irisB='#ffc84a', iris=.64, slit=.4), lid='#4f8274', gloss=.5))
if want('silure'):
    f = Fish(1.1, 3.4, (-.06, .30), curve=-.32, open0=7, tilt=3); s = f.s; A = '#5c6b45'
    s.add(loft([(-2.2, .03, .12, .12, 0), (-1.6, .10, .17, .18, 0), (-.8, .28, .28, .34, 0), (-.1, .46, .36, .46, 0), (.4, .60, .33, .40, 0), (.8, .60, .25, .30, 0), (1.08, .40, .13, .17, -.01), (1.18, .20, .06, .08, -.02)], p=2.2), A)
    s.add(ell((0, -.19, 1.0), (.42, .07, .16)), '#d8c48f', k=.06); f.cutmouth(ell((0, -.08, .75), (.46, .15, .36)), '#a02a4a'); s.add(ell((0, -.19, .75), (.24, .05, .26)), '#ff8a9a', k=.02)
    def P(v, n, c, e):
        o = c; x, y, z = v.T; b = shade('#3a4a34', '#77855a', '#f0e0b0', -.08, -.26, .06, .3)(v, n); g = fbm(v*4.2, 3, 5); b = mix(b, C('#2b3a30'), ss(.52, .62, g)*ss(-.15, .05, y)*.85); g2 = ss(.70, .75, noise3(v*8, 33))*ss(-.1, .1, y); b = mix(b, C('#c9d86a'), g2*.8); bl = np.exp(-((y+.0)/.06)**2-((z-.62)/.12)**2)*(np.abs(x) > .4); return keep(v, c, o, ['#ff8a9a'], mix(b, C('#ff9a7a'), bl*.6)), np.maximum(e, g2*.25)
    s.paint = P; f.teeth(19, .06, .026, span=74, inset=.05, c0=.42, jit=.3); f.eye(.12, .72, (.62, .62, .48), .105)
    for x in (1, -1):
        w = lambda t: (0, 0, min(t*1.6, 1), 0); f.ex.append(tube([(x*.44, .02, .95), (x*.80, .18, 1.12), (x*1.15, .12, .82), (x*1.35, -.14, .30), (x*1.32, -.24, -.30)], [.052, .036, .022, .008], ['#5c6b45', '#e8d48f'], 7, res=26, rig=w))
        for a, l in ((.14, .42), (.28, .34)): f.ex.append(tube([(x*a, -.24, 1.02), (x*a*1.2, -.44, 1.12), (x*a*1.5, -.44-l*.6, 1.0)], [.03, .02, .006], ['#d8c48f', '#fff0c8'], 6, res=14, rig=lambda t: (1, 0, t*.8, 0)))
    T = ['#3a4a34', '#a8b878']; f.ex += [tailfin(-2.15, .30, .30, .40, T, notch=.05), fin([(0, .35, -.05), (0, .33, -.2)], [(0, .58, -.18), (0, .42, -.34)], T, cols_n=12, ribs=4), fin([(0, -.40, -.45), (0, -.24, -1.4), (0, -.12, -2.1)], [(0, -.62, -.75), (0, -.46, -1.6), (0, -.28, -2.3)], T, cols_n=50, ribs=16, wob=.9, scallop=.12)]
    f.both(lambda x: pect(x, [(.54, -.12, .32), (.50, -.22, .12)], [(.92, -.12, .10), (.96, -.26, -.08), (.76, -.34, -.12)], T, 1., ribs=6))
    f.save('silure', (-.7, -.6, -2.3), (.7, .5, 1.3), .022, 18000, dict(eye=dict(irisA='#2a3a00', irisB='#e8ff5a', iris=.66), lid='#4a5a3c', gloss=.75))
if want('brochet'):
    f = Fish(1.55, 3.6, (-.02, .66), curve=-.4, open0=8); s = f.s; A = '#4f8a3a'
    s.add(loft([(-1.95, .05, .08, .08, 0), (-1.6, .08, .11, .11, 0), (-1.0, .19, .22, .22, 0), (-.2, .29, .31, .32, 0), (.45, .30, .30, .28, 0), (.8, .25, .22, .20, .01), (1.15, .19, .095, .11, -.01), (1.5, .17, .06, .08, -.02), (1.62, .10, .035, .05, -.025)], p=2.2), A); s.mir(lambda x: rcone((x*.10, .22, .92), (x*.19, .27, .62), .055, .045), A, k=.05)
    f.cutmouth(ell((0, -.03, 1.12), (.15, .065, .42)))
    def P(v, n, c, e):
        o = c; x, y, z = v.T; b = shade('#24562f', '#69a648', '#fff3c4', -.08, -.2, .05, .26)(v, n); st = ss(.35, .65, np.sin(z*13+y*5+2*noise3(v*3, 2)))*ss(-.16, -.02, y); b = mix(b, C('#c8e86a'), st*.55); sp = ss(.68, .73, noise3(v*9, 8))*ss(-.1, 0, y); b = mix(b, C('#f6ff9a'), sp); bl = np.exp(-((y-.03)/.05)**2-((z-.62)/.08)**2); return mix(b, C('#ff9a6a'), bl*.55), np.maximum(e, sp*.4)
    s.paint = P; f.teeth(23, .10, .021, span=66, inset=.02, c0=.75, jit=.4, fang={4: 1.7, 7: 1.5, 9: 1.3}); f.eye(.13, .72, (.80, .38, .55), .12); T = ['#a83a1e', '#ffb04a']
    for i in range(9): z = .35-i*.17; p = s.hit((0, 0, z), (0, 1, 0)); f.ex.append(cone(p-np.array([0, .03, 0]), p+np.array([0, .13-.007*i, -.10]), .045, ['#24562f', '#e8ff8a'], 6, n=3, em=.1))
    f.ex += [tailfin(-1.92, .46, .46, .46, T, notch=.45, scallop=.1), fin([(0, .22, -1.08), (0, .13, -1.5)], [(0, .56, -1.35), (0, .30, -1.72)], T, cols_n=18, ribs=6, wob=.6, scallop=.14), fin([(0, -.22, -1.08), (0, -.13, -1.5)], [(0, -.52, -1.35), (0, -.28, -1.72)], T, cols_n=18, ribs=6, wob=.6, scallop=.14)]
    f.both(lambda x: pect(x, [(.27, -.14, .42), (.27, -.22, .28)], [(.58, -.20, .12), (.52, -.36, .06)], T, 1., cols_n=16, ribs=5, scallop=.12)); f.both(lambda x: pect(x, [(.18, -.24, -.45), (.14, -.24, -.62)], [(.38, -.42, -.72), (.24, -.36, -.84)], T, .8, cols_n=14, ribs=4, scallop=.12))
    f.save('brochet', (-.45, -.45, -2.05), (.45, .5, 1.75), .0175, 20000, dict(eye=dict(irisA='#4a1a00', irisB='#ffdf3a', iris=.62, slit=.85, glow=.3), lid='#33692f', gloss=.65))
if want('koi'):
    f = Fish(1.25, 3.4, (-.12, .78), curve=-.7, open0=7, tilt=2); s = f.s; W = '#fff8ee'
    s.add(loft([(-1.9, .06, .10, .10, 0), (-1.5, .10, .14, .14, 0), (-.8, .28, .33, .32, 0), (0, .42, .46, .45, 0), (.6, .42, .42, .40, 0), (1.0, .32, .27, .30, 0), (1.28, .14, .11, .14, -.02)], p=2.1), W); s.mir(lambda x: rcone((x*.16, .29, 1.0), (x*.32, .36, .68), .07, .05), '#ffcf5a', k=.05)
    s.mir(lambda x: rcone((x*.17, .36, .62), (x*.32, .72, .36), .062, .040), '#ffcf5a', k=.03, emis=.25).mir(lambda x: rcone((x*.32, .72, .36), (x*.30, 1.0, .02), .040, .012), '#ffe9a0', k=.02, emis=.5).mir(lambda x: rcone((x*.30, .66, .39), (x*.48, .84, .42), .032, .010), '#ffe9a0', k=.02, emis=.5)
    f.cutmouth(ell((0, -.13, 1.0), (.20, .10, .24)))
    def P(v, n, c, e):
        o = c; x, y, z = v.T; b = shade('#fff3dc', W, '#ffffff', -.2, -.4, .1, .4)(v, n); q = fbm(v*np.array([1.5, 1.5, 1.5], F)+7, 3, 3); r = ss(.50, .53, q+.12*ss(-.2, .35, y)-.05); b = mix(b, C('#ff5a2a'), r); k = ss(.60, .63, fbm(v*2.6+3, 3, 11))*ss(-.1, .1, y); b = mix(b, C('#262048'), k)
        sc = np.sin(z*26)*np.sin((np.arctan2(y, np.abs(x)))*12+np.floor(z*26/np.pi)*np.pi/2); b = b*(1-.10*ss(.0, .6, sc)[:, None]*ss(.75, .5, z)[:, None]); m = ss(.05, .038, np.abs(np.hypot(x, z-.80)-.085))*(y > .2); m = np.maximum(m, ss(.05, .03, np.hypot(x, z-.8))*(y > .2)); b = mix(b, C('#ffd84a'), m); bl = np.exp(-((y+.03)/.06)**2-((z-.88)/.09)**2)*(np.abs(x) > .15); b = mix(b, C('#ff8fa0'), bl*.7)
        return keep(v, c, o, ['#ffcf5a', '#ffe9a0'], b), np.maximum(e, m*.9)
    s.paint = P; f.teeth(9, .085, .035, span=62, inset=.04, c0=.82, fang={1: 1.5}); f.eye(.10, .90, (.76, .28, .60), .135)
    for x in (1, -1):
        f.ex.append(tube([(x*.20, -.06, 1.18), (x*.52, .04, 1.42), (x*.86, -.06, 1.12), (x*1.0, -.26, .55), (x*.95, -.22, .0), (x*1.05, -.1, -.5)], [.042, .03, .018, .006], ['#ffcf5a', '#fff6d0'], 7, res=30, rig=lambda t: (0, 0, min(t*1.5, 1), 0), em=lambda t: .3*t)); f.ex.append(tube([(x*.10, -.26, 1.18), (x*.16, -.5, 1.22), (x*.26, -.72, .98)], [.028, .016, .005], ['#ffcf5a', '#fff6d0'], 6, res=14, rig=lambda t: (1, 0, t*.8, 0)))
    T = ['#ff6a3a', '#fff3e0']; K = dict(scallop=.16, em=.15)
    f.ex += [fin([(0, .10, -1.82), (0, 0, -1.9), (0, -.10, -1.82)], [(0, .75, -2.3), (0, .95, -3.1), (0, .55, -3.3), (0, .15, -2.9), (0, -.15, -2.9), (0, -.55, -3.3), (0, -.9, -3.0), (0, -.7, -2.3)], T, 10, 54, ribs=16, wob=.9, **K), fin([(0, .45, .30), (0, .46, -.1), (0, .32, -.8), (0, .16, -1.45)], [(0, .82, .10), (0, 1.02, -.45), (0, .82, -1.15), (0, .50, -1.85)], ['#262048', '#ff8a5a'], 8, 50, ribs=15, wob=.6, **K), fin([(0, -.30, -.85), (0, -.16, -1.4)], [(0, -.72, -1.35), (0, -.46, -1.85)], T, cols_n=22, ribs=7, wob=.8, **K)]
    f.both(lambda x: pect(x, [(.38, -.16, .60), (.40, -.28, .36)], [(.86, -.16, .32), (1.12, -.36, -.16), (.92, -.52, -.26), (.62, -.48, -.02)], T, 1.1, cols_n=30, ribs=9, **K)); f.both(lambda x: pect(x, [(.28, -.36, -.18), (.24, -.34, -.4)], [(.58, -.62, -.50), (.52, -.66, -.86), (.32, -.5, -.8)], T, .9, cols_n=20, ribs=7, **K))
    f.save('koi', (-.65, -.6, -2.0), (.65, 1.08, 1.4), .021, 22000, dict(eye=dict(irisA='#5a1000', irisB='#ffb52a', iris=.66, slit=.6, glow=.6), lid='#ffe2b8', gloss=.6))
