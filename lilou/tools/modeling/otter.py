import sys; from sculpt import *
OUT = sys.argv[1]
B = [('hips', -1, (0, 0, -.12)), ('spine', 0, (0, 0, .06)), ('chest', 1, (0, .01, .25)), ('neck', 2, (0, .06, .40)), ('head', 3, (0, .10, .50)), ('earL', 4, (.20, .37, .555)), ('earR', 4, (-.20, .37, .555)),
     ('armL', 2, (.12, -.05, .29)), ('foreL', 7, (.185, -.15, .30)), ('handL', 8, (.195, -.24, .345)), ('armR', 2, (-.12, -.05, .29)), ('foreR', 10, (-.185, -.15, .30)), ('handR', 11, (-.195, -.24, .345)),
     ('legL', 0, (.10, -.05, -.17)), ('shinL', 13, (.17, -.13, -.20)), ('footL', 14, (.175, -.175, -.29)), ('legR', 0, (-.10, -.05, -.17)), ('shinR', 16, (-.17, -.13, -.20)), ('footR', 17, (-.175, -.175, -.29)),
     ('tail1', 0, (0, 0, -.25)), ('tail2', 19, (0, 0, -.38)), ('tail3', 20, (0, 0, -.50)), ('tail4', 21, (0, 0, -.62)), ('tail5', 22, (0, 0, -.73)), ('tail6', 23, (0, 0, -.84))]
ix = {b[0]: i for i, b in enumerate(B)}; NB = len(B); LR = lambda n: (ix[n+'L'], ix[n+'R'])
FUR, DARK, CREAM, AQUA, PINK = '#a8672f', '#6b3a1c', '#fff0d8', '#38d6d0', '#ff9d94'
s = Sculpt(tau=.007); H = np.array([0, .185, .60]); HS = 1.24; h = lambda x, y, z: (H[0]+x*HS, H[1]+y*HS, H[2]+z*HS); hr = lambda *r: tuple(HS*q for q in r)
s.add(rcone((0, 0, -.16), (0, 0, .06), .186, .188), FUR, ix['hips']).add(rcone((0, 0, .06), (0, .01, .24), .188, .172), FUR, ix['spine'], k=.05).add(rcone((0, .01, .24), (0, .05, .40), .172, .145), FUR, ix['chest'], k=.05)
s.add(rcone((0, .05, .40), (0, .09, .5), .145, .14), FUR, ix['neck'], k=.05)
s.add(ell(h(0, .015, -.01), hr(.235, .210, .212)), FUR, ix['head'], k=.05).mir(lambda x: ell(h(x*.115, -.055, .05), hr(.125, .112, .13)), FUR, (4, 4), k=.05)
s.mir(lambda x: ell(h(x*.047, -.062, .175), hr(.068, .054, .060)), CREAM, (4, 4), k=.028).add(ell(h(0, -.105, .155), hr(.056, .040, .05)), CREAM, 4, k=.03)
s.add(ell(h(0, -.02, .238), hr(.036, .024, .022)), '#3a1f24', 4, k=.006)
s.mir(lambda x: ell(h(x*.168, .165, -.04), hr(.068, .068, .034), rot(0, x*25, 0)), DARK, LR('ear'), k=.018).mir(lambda x: ell(h(x*.172, .163, -.012), hr(.042, .042, .02), rot(0, x*25, 0)), PINK, LR('ear'), k=.008)
for x in (1, -1):  # joues ébouriffées
    for a, l in ((-22, .085), (-48, .075)):
        c, q = np.cos(np.radians(a)), np.sin(np.radians(a)); s.add(rcone(h(x*.165*c, -.05+.10*q, -.01), h(x*(.18+l)*c, -.05+(.15+l*.9)*q, -.055), .07, .012), FUR, 4, k=.045)
for x, y, z, l in ((0, .20, .03, .115), (.045, .195, .0, .085), (-.04, .195, .01, .09)): s.add(rcone(h(x, y-.02, z), h(x*2.4+.025, y+l*.62, z-l*.75), .045, .007), FUR, 4, k=.03)  # houppette
s.mir(lambda x: rcone((x*.115, -.05, .29), (x*.185, -.15, .30), .066, .052), FUR, LR('arm'), k=.045).mir(lambda x: rcone((x*.185, -.15, .30), (x*.195, -.235, .34), .052, .046), DARK, LR('fore'), k=.03)
s.mir(lambda x: ell((x*.197, -.262, .368), (.054, .036, .062)), DARK, LR('hand'), k=.02)
for x in (1, -1):
    for i in (-1, 0, 1): s.add(ell((x*.197+i*.031, -.270, .418), (.0185, .018, .026)), DARK, ix['handL' if x > 0 else 'handR'], k=.012)
s.mir(lambda x: ell((x*.105, -.05, -.16), (.092, .10, .115)), FUR, LR('leg'), k=.05).mir(lambda x: rcone((x*.15, -.12, -.17), (x*.175, -.172, -.27), .058, .045), DARK, LR('shin'), k=.03)
s.mir(lambda x: ell((x*.182, -.185, -.355), (.078, .024, .10)), DARK, LR('foot'), k=.025)
for x in (1, -1):
    for i in range(-2, 3): s.add(rcone((x*.182+i*.022, -.184, -.36), (x*.182+i*.041, -.186, -.468+abs(i)*.013), .018, .014), DARK, ix['footL' if x > 0 else 'footR'], k=.012)
    s.add(ell((x*.182, -.186, -.42), (.075, .009, .05)), AQUA, ix['footL' if x > 0 else 'footR'], k=.006, emis=.15)
tz = [-.24, -.38, -.50, -.62, -.73, -.84, -.95]; tr = [.158, .132, .113, .098, .085, .074, .06]
for i in range(6): s.add(rcone((0, 0, tz[i]), (0, 0, tz[i+1]), tr[i], tr[i+1], (1.12, .9, 1)), FUR, 19+i, k=.05)
s.add(ell((0, .0, -.98), (.118, .050, .14)), AQUA, 24, k=.05, emis=.25).add(rcone((0, 0, -1.05), (0, .012, -1.19), .055, .006, (1.2, .8, 1)), AQUA, 24, k=.05, emis=.35)
s.add(torus((0, .055, .37), .178, .052, rot(38, 0, 0), 1.15), '#ffffff', ix['neck'], k=.004)  # écharpe (teinte dans le shader : blanc = rig.w)
SC = len(s.parts)-1; s.parts[SC] = s.parts[SC][:5]+((0, 0, 0, 1),)
def paint(v, n, c, e):
    x, y, z = v.T; fur, cream, dark, aq = C(FUR), C(CREAM), C(DARK), C(AQUA); isf = np.exp(-np.linalg.norm(c-fur, axis=1)*30)  # zones de fourrure
    c0 = c.copy(); c = mix(c, C('#7d4520'), isf*ss(.02, .17, y)*ss(.45, .3, z)*.75)  # dos plus sombre
    belly = ss(-.03, -.10, y+np.abs(x)*.25+.02*np.sin(z*26))*ss(-.85, -.35, z)*ss(.62, .4, z); c = mix(c, cream, isf*belly)
    q = (v-H)/HS; face = ss(1.03, .9, np.hypot(np.hypot((np.abs(q[:, 0])-.085)/.125, (q[:, 1]+.052)/.115), np.minimum(0, q[:, 2]-.02)/.09)); c = mix(c, cream, isf*face)  # masque crème
    chin = ss(-.03, -.09, q[:, 1])*(z > .52); c = mix(c, cream, isf*chin)
    bl = np.exp(-(((np.abs(q[:, 0])-.158)/.040)**2+((q[:, 1]+.052)/.026)**2)**1.5)*(q[:, 2] > .02); c = mix(c, C('#ff8f80'), bl*.75)  # joues roses
    brow = np.exp(-(((np.abs(q[:, 0])-.092)/.026)**2+((q[:, 1]-.128)/.0125)**2)**2)*(q[:, 2] > .05); c = mix(c, cream, brow*.95)
    # marques de vague turquoise lumineuses
    def mark(d, w): return ss(w, w*.55, np.abs(d))
    top = (n[:, 1] > .15)*(q[:, 2] < .3)
    m = mark(np.hypot(q[:, 0], (q[:, 2]-.10)*1.0)-.034, .0125)*(q[:, 1] > .1)  # anneau du front
    m = np.maximum(m, ss(.011, .007, np.hypot(q[:, 0], q[:, 2]-.10))*(q[:, 1] > .1))
    for zc in (.16, .02, -.12): m = np.maximum(m, mark(z-zc-.045*np.cos(np.clip(np.abs(x)/.135, 0, 1)*np.pi), .017)*ss(.140, .125, np.abs(x))*(y > .03))  # chevrons du dos
    for zc in (-.36, -.49, -.61, -.72): m = np.maximum(m, mark(z-zc-.028*np.cos(np.clip(np.abs(x)/.085, 0, 1)*np.pi), .0135)*(y > .012)*ss(.095, .08, np.abs(x)))
    m = m*isf; c = mix(c, C('#4ff0e6'), m); e = np.maximum(e, m*.75)
    t = ss(-.74, -.92, z)*isf; c = mix(c, mix(np.tile(dark, (len(v), 1)), aq, ss(-.80, -.93, z)), t)
    tip = ss(-1.0, -1.17, z); c = mix(c, C('#c9fff4'), tip); e = np.maximum(e, tip*.5)
    st = noise3(v*np.array([60, 60, 14], F), 5); c = c*(1+isf[:, None]*(st[:, None]-.5)*.22)  # mèches
    return c, e
s.paint = paint
m = s.mesh((-.37, -.33, -1.24), (.36, .62, 1.0), .0085, 46000, NB, skin_tau=.022, ao=(.02, .045, .08), aos=.62)
hd = lambda M: M.bone(4, NB); ex = []
ex.append(hd(sphere(h(.009, -.010, .256), hr(.011, .006, .005), '#ffffff', 8, 6, .4)))
for x in (1, -1):
    p = [s.hit(h(x*a, -.062-b, .1), (0, 0, 1))+[0, 0, .002] for a, b in ((0, .0), (.016, .024), (.038, .032), (.060, .022), (.072, .006))]; ex.append(hd(tube(p, [.003, .0045, .0045, .004, .002], '#5a2a26', 5, res=12)))
    for i, (yy, r) in enumerate(((-.045, 14), (-.062, 0), (-.08, -14))):
        a = s.hit(h(x*.085, yy, .1), (0, 0, 1)); d = np.array([np.cos(np.radians(r)), np.sin(np.radians(r))*.8, -.18]); L = .17-.015*i; ex.append(hd(tube([a, a+np.array([x, 1, 1])*d*L*.5+[0, .006, 0], a+np.array([x, 1, 1])*d*L-[0, .012, .02]], [.0026, .002, .0008], '#fffaf0', 4, res=7)))
eyes = []
for x in (1, -1):
    fw = norm((x*.27, .03, 1)); c = s.hit(h(x*.110, .022, 0), fw); eyes.append(eye(c-fw*.018, fw, .084, flat=.42, tall=1.15, side=x).bone(4, NB))
E_ = merge(eyes); body = merge([m]+ex)
pend = merge([sphere((0, -.125, .515), (.036, .036, .030), '#bafff5', 14, 10, 1.), Mesh(*(lambda t: (t.v, t.n, t.c, t.f))(tube([( .043*np.cos(a), -.125+.043*np.sin(a), .515) for a in np.linspace(0, 2*np.pi, 21)], .009, '#ffcf5a', 6)))]); pend.bone(ix['neck'], NB)
body = merge([body, pend])
write_glb(OUT+'/otter.glb', {'body': body, 'eyes': E_}, B)
