"""The fim. logos, from the official files in brand/ (design system v7), as canvas paths for the film: src/brand.js.

  wordmark-offwhite.svg  "fim." (viewBox 832 × 427): four subpaths, f · ı · m · the period, kept apart so the period can land on its own
  simbolo-offwhite.svg   the ∞ with the open loop (viewBox 1000 × 340): the body (outline + the left loop's hole) and the dot

For the signature motion (the ∞ turning like an endless loader, then cut) the symbol's centre line is measured here: the body is
rasterised, its distance transform taken, and a closed ∞ is traced along the ridge (through the opening too, where the loader still
runs before the cut). Run from anywhere: $PY tools/brand.py
"""
import json, re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt

HERE = Path(__file__).resolve().parent.parent
B = HERE / 'brand'


def paths(svg):
    return re.findall(r' d="([^"]*)"', (B / svg).read_text())


def subpaths(d):
    return [s.strip() for s in re.split(r'(?=M)', d.strip()) if s.strip()]


def pts(sub):                      # an L-only subpath → its points
    n = list(map(float, re.findall(r'-?\d+\.?\d*', sub)))
    return list(zip(n[0::2], n[1::2]))


def bbox(sub):
    n = list(map(float, re.findall(r'-?\d+\.?\d*', sub)))
    xs, ys = n[0::2], n[1::2]
    return [min(xs), min(ys), max(xs), max(ys)]


# ---------------- wordmark ----------------
wd = subpaths(paths('wordmark-offwhite.svg')[0])
wd.sort(key=lambda s: bbox(s)[0])
word = {'vb': [832, 427], 'f': wd[0], 'i': wd[1], 'm': wd[2], 'dot': wd[3], 'boxes': [bbox(s) for s in wd]}

# ---------------- symbol ----------------
body_d, dot_d = paths('simbolo-offwhite.svg')
body = subpaths(body_d)
outer, hole = sorted(body, key=lambda s: -(bbox(s)[2] - bbox(s)[0]))
db = bbox(dot_d)
dotc, dotr = [(db[0] + db[2]) / 2, (db[1] + db[3]) / 2], ((db[2] - db[0]) + (db[3] - db[1])) / 4

K = 4                                                  # raster scale (px per unit)
im = Image.new('L', (1000 * K + 40, 340 * K + 40), 0)
dr = ImageDraw.Draw(im)
sh = lambda P: [(x * K + 20, y * K + 20) for x, y in P]
dr.polygon(sh(pts(outer)), fill=255)
dr.polygon(sh(pts(hole)), fill=0)
M = np.array(im) > 127
D = distance_transform_edt(M) / K                       # distance to the edge, in units
half = float(np.percentile(D[D > 0], 99.5))              # half the stroke width (the ridge height)

def at(x, y):
    i, j = int(round(y * K + 20)), int(round(x * K + 20))
    if 0 <= i < D.shape[0] and 0 <= j < D.shape[1]:
        return D[i, j]
    return 0.0

# a first guess: a lemniscate through the crossing, squashed to the symbol's height; then walk each sample onto the ridge
cx, cy = 500.0, 167.8
A, ky = 500 - half, (cy - half) / (0.3536 * (500 - half))
N = 1440
U = np.linspace(0, 2 * np.pi, N, endpoint=False)
G = np.stack([A * np.cos(U) / (1 + np.sin(U) ** 2), ky * A * np.sin(U) * np.cos(U) / (1 + np.sin(U) ** 2)], 1) + [cx, cy]
T = np.roll(G, -1, 0) - np.roll(G, 1, 0)
Nn = np.stack([-T[:, 1], T[:, 0]], 1); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True)
S = np.linspace(-90, 90, 721)
off = np.full(N, np.nan)
for k in range(N):
    v = [at(*(G[k] + s * Nn[k])) for s in S]
    i = int(np.argmax(v))
    if v[i] > half * .6:
        # the ridge's middle: centre of the run of samples near the maximum
        top = [S[j] for j in range(len(S)) if v[j] > v[i] - .6]
        off[k] = float(np.mean(top))
# the opening of the right loop: no stroke there; carry the offset across the gap linearly
gap_idx = np.where(np.isnan(off))[0]
# the crossing: the two strokes merge into one blob there and the ridge kinks; the guess already crosses at the right place
off[np.abs(G[:, 0] - cx) < 75] = np.nan
bad = np.isnan(off)
idx = np.arange(N)
good = ~bad
off_f = np.interp(idx, np.concatenate([idx[good] - N, idx[good], idx[good] + N]), np.tile(off[good], 3))
C = G + off_f[:, None] * Nn
for _ in range(6):                                       # smooth (circular)
    C = (np.roll(C, 1, 0) + 2 * C + np.roll(C, -1, 0)) / 4
# the stroke's half-width: the ridge height along the line, away from the crossing and the opening
rid = [at(*C[k]) for k in range(N) if not bad[k]]
half = float(np.median(rid))
# resample by arc length, 600 points, starting at the crossing going up-right (into the right loop)
seglen = np.linalg.norm(np.roll(C, -1, 0) - C, axis=1)
L = float(seglen.sum())
cum = np.concatenate([[0], np.cumsum(seglen)])
Cc = np.vstack([C, C[:1]])
M2 = 600
s_new = np.linspace(0, L, M2, endpoint=False)
P = np.stack([np.interp(s_new, cum, Cc[:, 0]), np.interp(s_new, cum, Cc[:, 1])], 1)
# where the opening sits, as fractions of the path (for the cut)
gap_s = [cum[i] / L for i in gap_idx] if len(gap_idx) else []
gap = None
if gap_s:
    gs = sorted(gap_s)
    # the gap may wrap around 0
    jumps = [i for i in range(1, len(gs)) if gs[i] - gs[i - 1] > .05]
    if jumps:
        j = jumps[0]; a, b = gs[j], gs[j - 1] + 1
    else:
        a, b = gs[0], gs[-1]
    gap = [round(a, 4), round(b, 4)]

sym = {'vb': [1000, 340], 'outer': outer, 'hole': hole, 'dot': dot_d, 'dotC': [round(v, 2) for v in dotc], 'dotR': round(dotr, 2),
       'half': round(half, 2), 'len': round(L, 1), 'gap': gap, 'line': [round(float(v), 1) for v in P.ravel()]}

js = ('// fim. logos from brand/*.svg (official files, design system v7), made by tools/brand.py: do not edit by hand.\n'
      '// BRAND.word: the wordmark "fim." (viewBox 832×427) as f · ı · m · the period. BRAND.sym: the ∞ with the open loop (viewBox 1000×340),\n'
      '// its body (outer + hole, even-odd), its dot, and its measured centre line (a closed ∞, 600 points, x,y,…), the stroke half-width,\n'
      '// the path length and where the opening sits on it (fractions).\n'
      'window.BRAND = ' + json.dumps({'word': word, 'sym': sym}, separators=(',', ':')) + ';\n')
(HERE / 'src' / 'brand.js').write_text(js)
print('half-width %.1f, length %.0f, gap %s, dot %s r %.1f' % (half, L, gap, sym['dotC'], dotr))
