"""Textures CC0 de Poly Haven -> canaux de détail « peints à la main » (filtre de Kuwahara)."""
import cv2, numpy as np, sys
src, out = sys.argv[1], sys.argv[2]
def kuwahara(g, r):
    g = g.astype(np.float32); p = 4*r; g = np.pad(g, p, mode='wrap')
    best = None; bv = None
    for a in range(8):  # secteurs orientés
        k = np.zeros((4*r+1, 4*r+1), np.float32); c = 2*r
        yy, xx = np.mgrid[-c:c+1, -c:c+1]; ang = np.arctan2(yy, xx); d = (ang - a*np.pi/4 + np.pi) % (2*np.pi) - np.pi
        k[(np.abs(d) < np.pi/6) & (xx**2+yy**2 <= c*c)] = 1; k[c, c] = 1; k /= k.sum()
        m = cv2.filter2D(g, -1, k); v = cv2.filter2D(g*g, -1, k) - m*m
        if best is None: best, bv = m, v
        else: s = v < bv; best = np.where(s, m, best); bv = np.where(s, v, bv)
    return best[p:-p, p:-p]
def load(n, hp=90, r=3, gain=1.0):
    g = cv2.cvtColor(cv2.imread(f'{src}/{n}.jpg'), cv2.COLOR_BGR2GRAY).astype(np.float32)
    big = np.tile(g, (3, 3)); big = cv2.GaussianBlur(cv2.resize(big, (768, 768)), (0, 0), hp/4)[256:512, 256:512]
    g = g - cv2.resize(big, (1024, 1024)); g = kuwahara(g, r); g = kuwahara(g, 2)
    g /= g.std() + 1e-5
    return np.clip(128 + g*38*gain, 0, 255).astype(np.uint8)
def sand():
    y, x = np.mgrid[0:1024, 0:1024].astype(np.float32)/1024*2*np.pi
    w = .55*np.sin(x*2+np.sin(y*3))+.35*np.sin(y*2+x*3)+.25*np.sin(x*5-y*2)
    r = np.sin(y*14 + w*1.9); r = np.sign(r)*np.abs(r)**.7
    rng = np.random.default_rng(3); n = rng.normal(size=(1024, 1024)).astype(np.float32)
    n = cv2.GaussianBlur(np.tile(n, (3, 3)), (0, 0), 1.6)[1024:2048, 1024:2048]; n /= n.std()
    return np.clip(128 + r*30 + n*9, 0, 255).astype(np.uint8)
a = [load('ganges_river_pebbles', r=2), load('rock_face_03', r=4, gain=1.1), load('mossy_rock', hp=60, r=3)]
b = [sand(), load('bark_willow', r=3, gain=1.1), load('old_planks_02', r=2)]
for n, chans in (('detailA', a), ('detailB', b)):  # R,G,B
    cv2.imwrite(f'{out}/{n}.jpg', cv2.merge(chans[::-1]), [cv2.IMWRITE_JPEG_QUALITY, 86, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, 0x111111])
