# Вырезает предметы из бумажных сцен: фон ровный, поэтому хватает цвета и связности.
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
def load(n): return np.asarray(Image.open(f'img/{n}.webp').convert('RGB')).astype(float)
def save(a, al, n):
    al = np.clip(al, 0, 1); al = np.asarray(Image.fromarray((al*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)))
    im = Image.fromarray(np.dstack([a.astype('uint8'), al]), 'RGBA'); im.save(f'img/{n}.webp', quality=88, method=6); return im
def flood(bg, seeds):
    lab, _ = nd.label(bg); ids = {lab[y, x] for y, x in seeds} - {0}; return np.isin(lab, list(ids))
out = []
a = load('s1'); r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = (b - r) # небо синее
bg = flood(k > 70, [(20, 20), (400, 1100), (430, 1130), (300, 1160)]); bg |= (k > 95)
al = 1 - np.clip((k - 45) / 45, 0, 1) * nd.binary_dilation(bg, iterations=4); a2 = a.copy(); a2[..., 2] = np.where(k > 25, np.minimum(b, np.maximum(r, g) + 14), b); out.append(save(a2, al, 'c1'))
a = load('s2'); r, g, b = a[..., 0], a[..., 1], a[..., 2]; w = ((r + g) / 2 - b); s = nd.gaussian_filter(w, 1.2)
bg = flood((s > 30) & (r > 165) & (nd.gaussian_filter(r - g, 1) < 24), [(500, 100), (300, 1500), (60, 1400), (700, 900)]); bg = nd.binary_opening(bg, iterations=1); al = 1 - nd.gaussian_filter(bg.astype(float), .8); out.append(save(a, al, 'c2'))
a = load('s3'); r, b = a[..., 0], a[..., 2]; k = nd.gaussian_filter(r - b, .8); al = 1 - np.clip((k - 45) / 45, 0, 1); lab, n = nd.label(al > .5); sz = nd.sum(al > .5, lab, range(1, n + 1)); keep = np.isin(lab, [i + 1 for i in range(n) if sz[i] > 1500]); al *= nd.binary_dilation(keep, iterations=2)
# окна и красные дома внизу остаются
low = 1 - np.clip((k - 95) / 40, 0, 1); al = np.maximum(al, low * np.clip((np.arange(864) - 725) / 45, 0, 1)[:, None]); out.append(save(a, al, 'c3'))
a = load('s4'); r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = b - r; bg = (k > 120); bg[590:, :] = False; bg = flood(bg, [(20, 20), (300, 1000), (100, 1500)]); al = 1 - nd.gaussian_filter(nd.binary_dilation(bg, iterations=1).astype(float), .8); out.append(save(a, al, 'c4'))
t = np.asarray(Image.open('img/s2.webp').convert('L')).astype(float)[330:690, 60:420]; t = t - nd.gaussian_filter(t, 30) ; t = np.vstack([np.hstack([t, t[:, ::-1]]), np.hstack([t[::-1], t[::-1, ::-1]])]); Image.fromarray(np.clip(128 + t * 1.6, 0, 255).astype('uint8')).save('img/paper.webp', quality=70)
W = Image.new('RGB', (1540, 880), (230, 60, 200))
for i, im in enumerate(out): j = im.resize((765, 430)); W.paste(j, ((i % 2) * 775, (i // 2) * 440), j)
W.save('ml/look/cut.jpg')
