"""Rochers, coraux, algues, plantes de rivière."""
import sys; from sculpt import *
OUT = sys.argv[1]; SEL = sys.argv[2].split(',') if len(sys.argv) > 2 else None; R_ = np.random.default_rng
W = lambda n, m, **k: (SEL is None or n in SEL) and write_glb(f'{OUT}/{n}.glb', {'body': m}, **k)
def swayh(m, h, p=1.5, k=1.): m.rig[:, 2] = np.clip(np.clip(m.v[:, 1]/h, 0, 1)**p*k, 0, 1); return m
# ---- rochers : blobs + facettes
def rock(seed, r=(1, .8, 1), n=5, tris=2200, cut=9, sharp=.02):
    g = R_(seed); s = Sculpt(tau=.1); s.add(ell((0, .25*r[1], 0), r), '#c4c4c8')
    for _ in range(n): a = g.random()*6.28; d = .35+.5*g.random(); s.add(ell((np.cos(a)*d*r[0], (.1+.7*g.random())*r[1], np.sin(a)*d*r[2]), np.array(r)*(.35+.35*g.random())), '#c4c4c8', k=.12)
    pl = [(norm(g.normal(size=3)*[1, .8, 1]), .62+.3*g.random()) for _ in range(cut)]
    def disp(P): d = -9.; q = P/np.array(r, F)-np.array([0, .25, 0], F); 
    def cutd(P):
        q = P-np.array([0, .25*r[1], 0], F); m = None
        for nn, o in pl: x = o*min(r)*1.12-q@nn.astype(F); m = x if m is None else smin(m, x, sharp*3)
        return m
    s.cut(cutd, '#c4c4c8', sharp*2); s.disp = lambda P: -(noise3(P*3.1, seed)-.5)*.11-(noise3(P*7.3, seed+1)-.5)*.045
    def P(v, n, c, e): return c*(.62+.62*fbm(v*2.2, 3, seed))[:, None]*np.where(n[:, 1:2] > 0, 1, .85), e
    s.paint = P; q = np.array(r)*1.55; return s.mesh(-q*[1, .55, 1], q*[1, 1.1, 1], .055*max(r), tris, ao=(.08, .2, .4), aos=.6)
W('rocher1', rock(1)); W('rocher2', rock(2, (1.25, .6, .9), 6)); W('rocher3', rock(3, (.7, 1.5, .75), 6, 2400)); W('rocher4', rock(8, (.55, 1.9, .55), 7, 2400))
def arch(seed=4):
    s = Sculpt(tau=.1); a = np.linspace(-.12, np.pi+.12, 15); g = R_(seed); p = np.stack([np.cos(a)*1.0, np.sin(a)*1.02, .12*np.sin(a*3)], -1)
    for i in range(14): t = abs(i-6.5)/6.5; s.add(rcone(p[i], p[i+1], .25+.13*t+.05*g.random(), .25+.13*t+.05*g.random(), (1, 1, 1.25)), '#c4c4c8', k=.10)
    s.disp = lambda P: -(noise3(P*4, 4)-.5)*.16-(noise3(P*9, 5)-.5)*.06; s.paint = lambda v, n, c, e: (c*(.62+.62*fbm(v*3, 3, 2))[:, None], e); return s.mesh((-1.6, -.45, -.65), (1.6, 1.6, .65), .036, 5000, ao=(.05, .12, .25), aos=.6)
W('arche', arch())
s = Sculpt(tau=.05)  # cheminée hydrothermale
for i, (x, z, h, r) in enumerate(((0, 0, 1.7, .30), (.34, .12, 1.1, .2), (-.26, .24, .8, .18), (-.1, -.32, 1.3, .2))): s.add(rcone((x*1.5, 0, z*1.5), (x, h, z), r*1.5, r*.7), '#7a6a72', k=.12).cut(rcone((x, h-.25, z), (x, h+.3, z), r*.4, r*.45), '#ff9a4a', .03, .9)
s.disp = lambda P: -(noise3(P*[5, 3, 5], 6)-.5)*.16; W('cheminee', s.mesh((-1, -.1, -1), (1, 2, 1), .035, 3500, ao=(.05, .12), aos=.6))
# ---- coraux
def branch(seed, col, tip, depth=4, r0=.15, spread=.62, len0=.55, h=.030, tris=4200, up=.5, emis=.15):
    g = R_(seed); s = Sculpt(tau=.03); ends = []
    def grow(p, d, r, l, k):
        q = p+d*l; f = 1-k/depth; s.add(rcone(p, q, r, r*.78), mix(C(col)[None], C(tip), np.array([f]))[0], k=.05)
        if k == 0: ends.append((q, r)); return
        b = 2 if k < depth else 4; a0 = g.random()*6.28; u = norm(np.cross(d, [.3, .1, 1])); w = np.cross(d, u)
        for i in range(b): a = a0+i*6.28/b+g.normal()*.3; e = norm(d*(1 if k < depth else .55)+(u*np.cos(a)+w*np.sin(a))*spread*(1 if k < depth else 1.1)+np.array([0, up*.35, 0])); grow(q, e, r*.76, l*(.74+.12*g.random()), k-1)
    grow(np.array([0, -.1, 0]), np.array([0, 1., 0]), r0, len0*.6, depth)
    for q, r in ends: s.add(ell(q, (r*1.05,)*3), tip, k=.02, emis=emis)
    s.paint = lambda v, n, c, e: (mix(c, C('#ffffff'), ss(.72, .78, noise3(v*22, 1))*.45), e); lo = np.min([q for q, _ in ends], 0)-.25; hi = np.max([q for q, _ in ends], 0)+.25; lo[1] = -.25; return s.mesh(lo, hi, h, tris, ao=(.06, .15, .3), aos=.55)
W('corail1', branch(1, '#ff3355', '#ff9c8a')); W('corail2', branch(5, '#ff7a1e', '#ffd95a', 3, .19, .8, .55)); W('corail3', branch(9, '#7a3fe0', '#f08aff', 4, .12, .5, .62))
s = Sculpt(tau=.04); s.add(rcone((0, -.1, 0), (0, .45, 0), .16, .2), '#2fb8a8', k=.1)  # table
for i, (x, z, y, r) in enumerate(((0, 0, .62, .85), (.45, .3, .40, .5), (-.45, .25, .45, .55))): s.add(ell((x, y, z), (r, .07, r)), '#4fe0c8', k=.12)
s.disp = lambda P: -(noise3(P*[9, 9, 9], 3)-.5)*.07; s.paint = lambda v, n, c, e: (mix(c, C('#e0fff0'), ss(.6, .85, np.hypot(v[:, 0], v[:, 2]))*.8), e); W('corail_table', s.mesh((-1.1, -.2, -1.1), (1.1, .85, 1.1), .032, 3200, ao=(.06, .15), aos=.5))
s = Sculpt(tau=.1); s.add(ell((0, .25, 0), (.8, .62, .8)), '#ffb84a')  # cerveau
def bd(P): q = P*5.2; return -.045*np.sin(q[..., 0]*1.7+3*noise3(P*2.4, 1)*3)*np.sin(q[..., 2]*1.7+3*noise3(P*2.4+9, 2)*3)
s.disp = bd; s.paint = lambda v, n, c, e: (mix(c, C('#ff6a8a'), ss(.0, .035, bd(v))), e); W('corail_cerveau', s.mesh((-1, -.15, -1), (1, 1, 1), .032, 4000, ao=(.04, .1), aos=.6))
s = Sculpt(tau=.03); g = R_(2)  # tubes
for i in range(7): a = i*2.4; d = .16*np.sqrt(i)*1.1; h = 1.25-.12*i+.3*g.random(); x, z = np.cos(a)*d, np.sin(a)*d; q = (x*2., h, z*2.); s.add(rcone((x, -.1, z), q, .10, .17), '#c86aff', k=.05).cut(rcone((x*1.7, h-.3, z*1.7), (x*2.1, h+.3, z*2.1), .10, .13), '#ffe08a', .02, .35)
s.paint = lambda v, n, c, e: (mix(c, C('#ff9ad8'), ss(.2, 1.2, v[:, 1])*.6), e); W('eponge', s.mesh((-1.1, -.15, -1.1), (1.1, 1.75, 1.1), .028, 3800, ao=(.05, .12), aos=.6))
def fan(seed, a, b):  # gorgone éventail
    g = R_(seed); ms = []
    def grow(p, ang, r, l, k):
        q = p+np.array([np.sin(ang)*l, np.cos(ang)*l, g.normal()*.02]); ms.append(tube([p, (p+q)/2+[0, 0, .015*g.normal()], q], [r, r*.8], mix(C(a)[None], C(b), np.array([1-k/7]))[0], 5, res=4))
        if k: [grow(q, ang+o*(.42+.12*g.random())*(.6+.4*(k < 6)), r*.76, l*.86, k-1) for o in (-1, 1)]
    grow(np.array([0, -.1, 0]), 0, .06, .30, 6); m = merge(ms); return swayh(m, 1.7, 1.6, .35)
W('gorgone', fan(3, '#e0307a', '#ffb0d8'))
ms = [Mesh(*(lambda q: (q.v, q.n, q.c, q.f))(sphere((0, .02, 0), (.42, .22, .42), '#c85a8a', 14, 8)))]; g = R_(4)  # anémone
for i in range(46): a = i*2.4; d = .40*np.sqrt((i+.5)/46); l = .62+.25*g.random(); e = np.array([np.cos(a), 0, np.sin(a)]); b = e*d+[0, .17-.12*(d/.4)**2, 0]; ms.append(tube([b, b+e*(.10+d*.5)+[0, l*.5, 0], b+e*(.12+d*1.1)+[0, l*.92, 0]], [.036, .034, .044], ['#ff7ab0', '#ffe8b0'], 5, .5, res=7, rig=lambda t: (0, 0, .75*t*t, 0)))
W('anemone', merge(ms))
def blades(n, h, w, cols, seed, rad=.3, seg=8, k=1., curve=.35, em=0., thick=0):
    g = R_(seed); ms = []
    for i in range(n):
        a = g.random()*6.28; d = rad*np.sqrt(g.random()); H = h*(.6+.4*g.random()); t = np.linspace(0, 1, seg+1)[:, None]; e = np.array([np.cos(a), 0, np.sin(a)]); sd = np.array([-np.sin(a+g.normal()*.8), 0, np.cos(a)]); sd = norm(sd); c = e*d+e*curve*h*.5*t**2+np.array([0, 1, 0])*H*t; ww = w*(1-t**2.2)*(.55+.45*np.sin(np.pi*np.clip(t*1.2, 0, 1)))+.004
        V = np.stack([c-sd*ww, c+e*w*.35, c+sd*ww], 1).reshape(-1, 3); N = np.tile(norm(e+[0, .6, 0]), (len(V), 1)); N = norm(N+np.tile(np.stack([-sd, 0*sd, sd]), (seg+1, 1))*.5); tt = np.repeat(t[:, 0], 3); cc = mix(np.tile(C(cols[0]), (len(V), 1)), C(cols[1]), tt); cc[1::3] *= 1.12; ms.append(Mesh(V, N, cc, grid_f(seg+1, 3), em*tt, np.stack([0*tt, 0*tt, k*np.clip(tt**1.5*H/h, 0, 1), 0*tt], -1)))
    return merge(ms)
W('herbier', blades(16, 1.5, .055, ['#1f7a4a', '#a8f07a'], 1)); W('herbe', blades(18, .8, .035, ['#3f8a2f', '#c8f070'], 2, .35, 5, .5)); W('herbier_rose', blades(14, 1.3, .06, ['#7a2f8a', '#ff9ad0'], 3, em=.25))
def kelp(seed, H=16, cols=('#5a6a1f', '#c8c84a')):  # grande algue : tige + frondes + flotteurs
    g = R_(seed); y = np.linspace(-.2, H, 22); ph = g.random()*6; ax = np.stack([.35*np.sin(y*.45+ph), y, .35*np.cos(y*.38+ph)], -1); ms = [tube(ax, [.085, .05, .03], [mix(C(cols[0])[None], C(cols[1]), np.array([.55]))[0], cols[1]], 5)]
    for i in range(30):
        yy = 1.2+i*(H-1.6)/30; a = i*2.4+g.random()*.5; p = np.array([np.interp(yy, y, ax[:, 0]), yy, np.interp(yy, y, ax[:, 2])]); e = np.array([np.cos(a), .35, np.sin(a)]); L = 2.7*(.75+.5*g.random())*(1-.35*yy/H); sd = norm(np.cross(e, [0, 1, 0])); t = np.linspace(0, 1, 8)[:, None]; c = p+e*L*t+np.array([0, -1, 0])*L*.55*t**2; w = .36*np.sin(np.pi*np.clip(t*.93+.07, 0, 1))**.7*(1+.18*np.sin(t*22+i)); up = np.array([0, 1, 0]); V = np.stack([c-sd*w+up*.03*np.sin(t*16), c, c+sd*w-up*.03*np.sin(t*16)], 1).reshape(-1, 3); N = np.tile(norm(np.array([e[0]*.4, 1, e[2]*.4])), (len(V), 1)); tt = np.repeat(t[:, 0], 3); cc = mix(np.tile(C(cols[0]), (len(V), 1)), C(cols[1]), .45+.55*tt*(.6+.4*yy/H)); cc[1::3] *= .88
        ms.append(Mesh(V, N, cc, grid_f(8, 3))); ms.append(sphere(p+e*.10, .075, '#d8c85a', 6, 5))
    m = merge(ms); return swayh(m, H, 1.35, 1.)
W('kelp', kelp(1)); W('kelp2', kelp(2, 11, ('#3f6a2a', '#a8d84a')))
# ---- champignons & vers des abysses, cristaux
s = Sculpt(tau=.02)
for x, z, h, r in ((0, 0, 1.25, .46), (.42, .18, .75, .30), (-.34, .26, .55, .24)): s.add(rcone((x*.8, -.1, z*.8), (x, h, z), .085, .055), '#6a5ad0', k=.05).add(ell((x, h, z), (r, r*.52, r)), '#58e0ff', k=.03, emis=.6).cut(ell((x, h-r*.50, z), (r*.80, r*.30, r*.80)), '#c8a0ff', .02, .8).add(rcone((x*.9, h*.5, z*.9), (x, h-.02, z), .06, .055), '#6a5ad0', k=.02)
s.paint = lambda v, n, c, e: (mix(c, C('#ffffff'), ss(.68, .72, noise3(v*7, 3))*(e > .3)*.8), e); W('champignon', s.mesh((-.8, -.15, -.7), (.95, 1.6, .85), .024, 3600, ao=(.05, .1), aos=.4))
ms = []; g = R_(5)
for i in range(9): a = i*2.4; d = .13*np.sqrt(i)*1.3; h = 1.6-.13*i; x, z = np.cos(a)*d, np.sin(a)*d; ms.append(tube([(x, -.1, z), (x*1.3, h*.5, z*1.3), (x*1.9, h, z*1.9)], [.06, .055, .06], ['#a8a0b8', '#fff4f0'], 7, res=6)); ms += [cone((x*1.9, h-.03, z*1.9), (x*1.9+np.cos(q)*.13, h+.27, z*1.9+np.sin(q)*.13), .035, ['#ff3a5a', '#ff9aa0'], 5, rig=(0, 0, .3, 0), em=.6) for q in np.arange(5)*1.257]
W('vers', merge(ms))
ms = []; g = R_(6)
for i in range(9):
    d = norm(np.array([g.normal()*.5, 1, g.normal()*.5])); l = .5+1.1*g.random(); r = .10+.10*g.random(); b = np.array([g.normal()*.28, -.1, g.normal()*.28]); t = tube([b, b+d*l*.8, b+d*l], [r, r*.95, .01], ['#4a7aff', '#c0ffff'], 6, .55, res=None); f = t.f; V = t.v[f].reshape(-1, 3); Cc = t.c[f].reshape(-1, 3); E = t.em[f].reshape(-1); q = Mesh(V, None, Cc, np.arange(len(V)).reshape(-1, 3), E); ms.append(q)
W('cristal', merge(ms))
# ---- coquillages
def clam():
    ms = []; u = np.linspace(-1, 1, 41); t = np.linspace(0, 1, 9)
    for up in (1, -1):
        r = (.06+.94*t[:, None]); a = u*1.25; w = 1+.07*np.cos(u*np.pi*6); X = np.sin(a)*r*w; Z = np.cos(a)*r*w-.35; Y = up*(.40*np.sin(np.clip(r, 0, 1)*np.pi*.62)*np.cos(u*1.35)**.6+.05*np.cos(u*np.pi*6)*t[:, None]); V = np.stack([X, Y-up*.34, Z], -1); n = norm(np.cross(np.gradient(V, axis=1), np.gradient(V, axis=0)))*(-up); f = grid_f(9, 41); f = f if up < 0 else f[:, ::-1]
        c = mix(np.tile(C('#ffb8d0'), (9*41, 1)), C('#fff2e0'), np.tile(np.cos(u*np.pi*6)*.5+.5, 9)*.7); m = Mesh(V.reshape(-1, 3), n.reshape(-1, 3), c, f); m.rig[:, 0] = 1 if up > 0 else 0; ms.append(m); i = Mesh(V.reshape(-1, 3)*[.96, .9, .96], -n.reshape(-1, 3), '#ff6a9a', f[:, ::-1], .15); i.rig[:, 0] = 1 if up > 0 else 0; ms.append(i)
    m = merge(ms); m.v[:, 1] += .36; return m
W('palourde', clam(), extras={'body': [1, 2, .30, -.35]})
def spiral():
    t = np.linspace(0, 1, 60); a = t*4.2*np.pi; r = .42*(1-t)**1.25+.01; p = np.stack([np.cos(a)*r, .15+t*.75, np.sin(a)*r], -1); m = tube(p, [.30*(1-x)**1.1+.015 for x in t], '#ffe0b8', 10); c = np.repeat(ss(.3, .6, np.sin(t*60)), 11); m.c = mix(m.c, C('#ff8a6a'), c*.7).astype(F); m.em[:] = .12; return m
W('conque', spiral())
# ---- mangrove, rivière
def roots(seed):
    g = R_(seed); s = Sculpt(tau=.05); s.add(rcone((0, 3.4, 0), (0, 7.5, .2), .55, .42), '#8a6a4f', k=.2)
    for i in range(9): a = i*6.28/9+g.normal()*.2; r = 1.9+1.3*g.random(); e = np.array([np.cos(a), 0, np.sin(a)]); q = [e*.25+[0, 3.6+.5*g.random(), 0], e*r*.62+[0, 2.7, 0], e*r*.95+[0, 1.1, 0], e*r*1.08+[0, -.5, 0]]; [s.add(rcone(q[j], q[j+1], .26-.05*j, .21-.05*j), '#8a6a4f', k=.14) for j in range(3)]
    s.disp = lambda P: -(noise3(P*[4, 1.2, 4], 6)-.5)*.10; s.paint = lambda v, n, c, e: (mix(c*(.6+.7*fbm(v*[2, .7, 2], 3, 2))[:, None], C('#6f9a4a'), ss(.2, .7, n[:, 1])*.6), e); return s.mesh((-3.7, -.6, -3.7), (3.7, 7.7, 3.7), .085, 6500, ao=(.12, .3, .6), aos=.6)
W('mangrove', roots(3))
ms = []; g = R_(7)
for i in range(7): x, z = g.normal(size=2)*.28; h = 2.6+1.3*g.random(); b = g.normal(size=2)*.2; ms.append(tube([(x, -.3, z), (x+b[0]*.4, h*.5, z+b[1]*.4), (x+b[0], h, z+b[1])], [.032, .024], ['#4a7a2f', '#a8c85a'], 5, res=7)); ms.append(tube([(x+b[0], h-.1, z+b[1]), (x+b[0]*1.05, h+.45, z+b[1]*1.05)], [.075, .085, .06], ['#7a4a22', '#9a5f2e'], 7, res=6)) if i < 4 else None
m = merge(ms+[blades(10, 2.6, .05, ['#3f7a2f', '#b8d85a'], 8, .4, 7, 0, .5)]); W('roseau', swayh(m, 3.9, 1.6, .45))
def pad(r, hue):
    a = np.linspace(.16, 2*np.pi-.16, 37); rr = np.linspace(0, 1, 7); A, RR = np.meshgrid(a, rr); y = .05*RR**4+.012*np.cos(A*9)*RR; V = np.stack([np.cos(A)*RR*r, y, np.sin(A)*RR*r], -1); n = np.tile([0, 1, 0], (V.shape[0]*37, 1)); c = mix(np.tile(C(hue[0]), (len(n), 1)), C(hue[1]), RR.ravel()**2); c *= (.86+.14*np.abs(np.cos(A*4.5)).ravel()**.3)[:, None]; f = grid_f(7, 37)[:, ::-1]; top = Mesh(V.reshape(-1, 3), n, c, f); bot = Mesh(V.reshape(-1, 3)-[0, .03, 0], -n, mix(c, C('#a83a5a'), np.full(len(c), .55)), f[:, ::-1]); return [top, bot]
st = lambda x, z, L: tube([(x, 0, z), (x+.2, -L*.4, z+.1), (x*.3, -L, z*.3)], [.025, .03], ['#8fd06a', '#b8e08a'], 5, res=10)
W('nenuphar', merge(pad(1., ['#4fae4a', '#a8e06a'])+[st(0, 0, 2.2)]))
def lotus(open_=1., cols=('#ff7ab8', '#fff0fa')):
    ms = [tube([(0, .02, 0), (0, .16, 0)], [.10, .15], ['#ffe07a', '#fff6b0'], 10, .8, res=4), sphere((0, .16, 0), (.15, .03, .15), '#ffd84a', 10, 6, .8)]
    for ring, (n, l, tilt, y) in enumerate(((8, .72, .22, .02), (8, .66, .62, .04), (6, .55, 1.02, .06))):
        for i in range(n): a = (i+.5*(ring%2))*2*np.pi/n; tl = tilt+(1-open_)*(1.35-tilt); e = np.array([np.cos(a), 0, np.sin(a)]); sd = np.array([-np.sin(a), 0, np.cos(a)]); t = np.linspace(0, 1, 7)[:, None]; an = tl+t*.55; c = e*(.08+l*np.cumsum(np.cos(an), 0)/7)+np.array([0, 1, 0])*(y+l*np.cumsum(np.sin(an), 0)/7); w = .19*np.sin(np.pi*np.clip(t*.85+.13, 0, 1))**.8*(1-t**6); V = np.stack([c-sd*w+[0, .03, 0]+e*0, c, c+sd*w+[0, .03, 0]], 1).reshape(-1, 3); N = np.tile(norm(np.array([-e[0]*np.sin(tl), np.cos(tl)+.2, -e[2]*np.sin(tl)])), (21, 1)); tt = np.repeat(t[:, 0], 3); ms.append(Mesh(V, N, mix(np.tile(C(cols[1]), (21, 1)), C(cols[0]), tt**1.5), grid_f(7, 3), .35*(1-tt)))
    return merge(ms)
W('lotus', lotus(1.)); W('lotus_ferme', lotus(.12))
s = Sculpt(tau=.05); s.add(rcone((-2.6, 0, 0), (2.6, .1, 0), .52, .44), '#8a5f3a').add(rcone((.8, .2, .1), (1.4, 1.0, .5), .18, .11), '#8a5f3a', k=.1).add(rcone((-1.2, .2, -.1), (-1.5, .9, -.5), .16, .09), '#8a5f3a', k=.1)
s.disp = lambda P: -(noise3(P*[1.4, 6, 6], 6)-.5)*.13; s.cut(rcone((2.35, .1, 0), (3.2, .1, 0), .30, .33), '#d8a86a', .04).cut(rcone((-3.4, 0, 0), (-2.8, 0, 0), .36, .36), '#d8a86a', .04)
s.paint = lambda v, n, c, e: (mix(c*(.65+.6*fbm(v*[.8, 4, 4], 3, 3))[:, None], C('#7fbf4a'), ss(.45, .8, n[:, 1]+.6*(noise3(v*2, 8)-.5))*.9), e); W('tronc', s.mesh((-3.3, -.75, -1.1), (3.3, 1.35, 1.1), .06, 3600, ao=(.08, .2), aos=.5))
# ---- arbres stylisés (feuillage en touffes)
def leaves(cs, n, sz, cols, seed, em=0.):
    g = R_(seed); ms = []; cs = [(np.array(c), np.array(r)) for c, r in cs]; tot = sum(r.prod()**.6 for _, r in cs)
    for c, r in cs:
        for _ in range(int(n*r.prod()**.6/tot)):
            d = norm(g.normal(size=3)); d[1] = abs(d[1])*1.0 if g.random() < .72 else d[1]; p = c+d*r*(.80+.25*g.random()); nn = norm(d/r+[0, .15, 0]); u = norm(np.cross(nn, g.normal(size=3))); w = np.cross(nn, u); s_ = sz*(.7+.6*g.random()); tl = nn*.35; V = np.stack([p-u*s_*.5, p-w*s_*.42+tl*s_*.3, p+u*s_*.6-nn*s_*.18, p+w*s_*.42+tl*s_*.3]); sh = np.clip(.5+.5*d[1]+.2*g.normal()*.6, 0, 1); cc = mix(C(cols[0])[None], C(cols[1]), np.array([sh]))[0]; m = Mesh(V, np.tile(nn, (4, 1)), cc, np.array([[0, 1, 2], [0, 2, 3]]), em); m.rig[:, 2] = np.clip(.10+.05*p[1]/4, 0, .4); ms.append(m)
    return merge(ms)
def core(cs, col, k=.9): return merge([sphere(c, np.array(r)*k, col, 12, 8) for c, r in cs])
def trunk(h, r, seed, br=()):
    s = Sculpt(tau=.05); s.add(rcone((0, -.6, 0), (.1, h*.55, .05), r*1.25, r*.75), '#8a5f42', k=.1).add(rcone((.1, h*.55, .05), (0, h, 0), r*.75, r*.45), '#8a5f42', k=.1)
    for i in range(5): a = i*1.257; s.add(rcone((np.cos(a)*r*2.3, -.4, np.sin(a)*r*2.3), (np.cos(a)*r*.6, .7, np.sin(a)*r*.6), r*.35, r*.5), '#8a5f42', k=.15)
    for b in br: s.add(rcone((.05, h*.55, 0), b, r*.45, r*.25), '#8a5f42', k=.1)
    s.disp = lambda P: -(noise3(P*[5, 1.2, 5], seed)-.5)*.09; s.paint = lambda v, n, c, e: (mix(c*(.65+.6*fbm(v*[3, .6, 3], 3, 3))[:, None], C('#6f9a4a'), ss(1.2, -.2, v[:, 1])*.5), e); return s.mesh((-2.2, -.7, -2.2), (2.2, h+.4, 2.2), .09, 1500, ao=(.1, .25), aos=.5)
cs = [((0, 6.4, 0), (2.5, 1.9, 2.5)), ((1.7, 5.4, .6), (1.7, 1.3, 1.6)), ((-1.6, 5.3, -.5), (1.8, 1.4, 1.7)), ((.1, 5.2, -1.6), (1.6, 1.2, 1.5)), ((-.2, 7.7, .2), (1.6, 1.2, 1.6))]
W('arbre', merge([trunk(6, .42, 1, ((1.5, 5, .5), (-1.4, 5, -.4))), core(cs, '#2f7a4a', .86), leaves(cs, 620, .85, ['#2f8a4a', '#c0ec6a'], 1)])); W('arbre_rose', merge([trunk(6, .42, 1, ((1.5, 5, .5), (-1.4, 5, -.4))), core(cs, '#c84f8a', .86), leaves(cs, 620, .85, ['#d85a9a', '#ffd8ec'], 2)]))
ms = [trunk(8.5, .32, 2)]
for i in range(6): y = 2.2+i*1.25; r = 2.5*(1-i/6.6); a = np.linspace(0, 2*np.pi, 25); rr = r*(1+.09*np.cos(a*8+i)); top = np.stack([0*a, 0*a+y+1.9, 0*a], -1); bt = np.stack([np.cos(a)*rr, y-.18*np.cos(a*8+i), np.sin(a)*rr], -1); t = np.linspace(0, 1, 5)[:, None, None]; V = top+(bt-top)*t; V[..., 1] -= .35*np.sin(t[..., 0]*np.pi)*r*.3; n = norm(np.stack([np.tile(np.cos(a), (5, 1)), np.full((5, 25), .75), np.tile(np.sin(a), (5, 1))], -1)); tt = np.repeat(t[:, 0, 0], 25); m = Mesh(V.reshape(-1, 3), n.reshape(-1, 3), mix(np.tile(C('#1f5a4a'), (125, 1)), C('#7ac86a'), tt**2), grid_f(5, 25)[:, ::-1]); u = Mesh(m.v-[0, .06, 0], -m.n, '#1a4a3f', m.f[:, ::-1]); m.rig[:, 2] = u.rig[:, 2] = .06+.02*i; ms += [m, u]
W('sapin', merge(ms))
cs = [((0, 6.6, 0), (2.6, 1.5, 2.6)), ((1.6, 6.1, .8), (1.6, 1.1, 1.5)), ((-1.5, 6.0, -.8), (1.7, 1.1, 1.6))]; ms = [trunk(6.2, .5, 3, ((1.5, 5.8, .5), (-1.4, 5.8, -.6))), core(cs, '#4a8a4a', .85), leaves(cs, 330, .8, ['#4f9a4a', '#d8f08a'], 4)]; g = R_(9)
for i in range(64): a = i*2.4; r = 1.3+1.7*np.sqrt(g.random()); L = 3.6+2.2*g.random(); x, z = np.cos(a)*r, np.sin(a)*r; t = np.linspace(0, 1, 9)[:, None]; e = np.array([np.cos(a), 0, np.sin(a)]); sd = np.array([-np.sin(a), 0, np.cos(a)]); c = np.array([x, 6.6, z])+e*.9*np.sin(t*1.57)-np.array([0, L, 0])*t; w = .13*(1-.5*t)*(.75+.5*(np.arange(9)[:, None]%2)); V = np.stack([c-sd*w, c+sd*w], 1).reshape(-1, 3); tt = np.repeat(t[:, 0], 2); m = Mesh(V, np.tile(norm(e+[0, .5, 0]), (18, 1)), mix(np.tile(C('#4f9a4a'), (18, 1)), C('#d8f08a'), tt), grid_f(9, 2)); m.rig[:, 2] = np.clip(.08+.5*tt**1.4, 0, 1); ms.append(m)
W('saule', merge(ms))
ms = [blades(9, .55, .03, ['#3f8a2f', '#a8e06a'], 12, .2, 4, .4)]; g = R_(12)
for i, col in enumerate(('#ff8ac0', '#ffe05a', '#ffffff', '#b89aff')): x, z = g.normal(size=2)*.2; h = .5+.25*g.random(); ms.append(tube([(x*.6, 0, z*.6), (x, h, z)], .012, '#5a9a3a', 4)); ms += [Mesh(np.array([[x, h, z], [x+np.cos(a-.45)*.09, h+.03, z+np.sin(a-.45)*.09], [x+np.cos(a)*.15, h+.05, z+np.sin(a)*.15], [x+np.cos(a+.45)*.09, h+.03, z+np.sin(a+.45)*.09]]), np.tile([0, 1, 0], (4, 1)), col, np.array([[0, 2, 1], [0, 3, 2]])) for a in np.arange(6)*1.047]; ms.append(sphere((x, h+.02, z), .035, '#ffc83a', 6, 4))
W('fleurs', swayh(merge(ms), .8, 1.3, .35))
