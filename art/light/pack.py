"""Puts what bake.py has measured into game/light/<island>.bin: python art/light/pack.py /tmp/light0

A list (JSON), then two pictures (webp) and two numbers for every corner of the still figures.
sun: left the shadows on the full snow, right on the bare ground. sky: the light from around on the snow, on the ground, and the glow of the campfire.
"""
import gzip, io, json, struct, sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

W = Path(sys.argv[1]); ROOT = Path(__file__).resolve().parents[2]; info = json.loads((W / 'info.json').read_text()); z = np.load(W / 'baked.npz')
SPAN = info['span']; T = np.fromfile(W / 't.raw', np.float32).reshape(-1, 7); N = np.fromfile(W / 'n.raw', np.float32).reshape(-1, 3); P = np.fromfile(W / 'p.raw', np.float32).reshape(-1, 3)
MOST = 1.6          # the brightest value that is kept


def inside(size, grow=0):
    """Pixels over the tiles of the island."""
    g = (np.arange(size) + .5) / size * SPAN - SPAN / 2; X, Zz = np.meshgrid(g, g); m = np.zeros((size, size), bool); r = info['hex'] + grow
    for x, y in T[:, :2]:
        i0, i1, j0, j1 = (np.clip(int(v), 0, size) for v in ((x - r + SPAN / 2) / SPAN * size - 1, (x + r + SPAN / 2) / SPAN * size + 2, (y - r + SPAN / 2) / SPAN * size - 1, (y + r + SPAN / 2) / SPAN * size + 2))
        m[j0:j1, i0:i1] |= (X[j0:j1, i0:i1] - x) ** 2 + (Zz[j0:j1, i0:i1] - y) ** 2 < r * r
    return m


def spread(a, m, s):
    """Softens a picture without letting in what lies outside the mask."""
    m = m.astype(np.float32); k = gaussian_filter(m, s) + 1e-4
    return np.stack([gaussian_filter(a[..., c] * m, s) / k for c in range(a.shape[2])], 2)


def webp(a, quality):
    b = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(b, 'WEBP', quality=quality, method=6); return b.getvalue()


big = z['snow.sun'].shape[0]; land = inside(big); sun = []
for n in ('snow', 'bare'):
    a = spread(z[n + '.sun'][..., None], land & (z[n + '.sun'] >= 0), .8)[..., 0]; sun.append(np.where(gaussian_filter(land.astype(np.float32), 1) > .5, a, 1))
small = z['snow.sky'].shape[0]; land = inside(small); sky = []
for n in ('snow', 'bare'):
    a = z[n + '.sky']; ok = land & (a.sum(2) > .02); open_ = np.percentile(a[ok], 75, axis=0); print(n, 'sky in the open', open_, 'on the ball', z['k'][0] + z['k'][1])
    # Sun that comes by a detour is weighed as the game weighs the sun against the sky.
    v = spread(a, ok, 1.1) / open_ + spread(z[n + '.bounce'], ok, 1.3) / open_.mean() * .5; v = np.where(land[..., None], (v / np.median(v[land]) * (1.04 if n == 'snow' else 1)) ** 1.45, 1); sky.append(v / MOST); print('  median', np.median(v[land], 0).round(2), 'most', np.percentile(v[land], 99.5).round(2))
g = z['glow']; ok = land & (g > 0); g = spread(g[..., None], ok, 1)[..., 0]; g = np.where(land, g, 0); g = np.sqrt(np.clip(g / np.percentile(g[ok], 99.7), 0, 1)); sky.append(np.repeat(g[..., None], 3, 2))
sums = z['k'][0] + z['k'][1] * N[:, 1:2]; dim = (z['thingsky'] / np.maximum(sums, .02) + z['bounce'] / sums.mean(1, keepdims=True).clip(.02) * .5).mean(1); see = z['thingsun']
print('figures: sky', np.percentile(dim, [5, 50, 95]).round(2), 'sun', np.percentile(see, [5, 50, 95]).round(2))
dim = np.where(dim < 1, .3 + .7 * dim ** 1.15, dim)        # toys have no black corners
# Few steps and only the difference to the corner before: that packs much smaller.
step = lambda a, n: (np.round(np.clip(a, 0, 1) * n) * (255 // n)).astype(np.uint8); lit = np.concatenate([np.diff(a, prepend=np.uint8(0)) for a in (step(see, 17), step(dim / MOST, 51))])
parts = [webp(np.concatenate(sun, 1), 48), webp(np.concatenate(sky, 1), 86), Image.open(W / 'sky.png') and (W / 'sky.png').read_bytes(), lit.tobytes()]
b = io.BytesIO(); Image.open(W / 'sky.png').convert('RGB').save(b, 'WEBP', quality=88, method=6); parts[2] = b.getvalue()
head = json.dumps({'sum': info['sum'], 'points': len(see), 'span': SPAN, 'most': MOST, 'sizes': [len(p) for p in parts]}).encode(); head += b' ' * (-len(head) % 4)
to = ROOT / f"game/light/{info['isle']}.bin"; to.parent.mkdir(exist_ok=True); to.write_bytes(gzip.compress(struct.pack('<I', len(head)) + head + b''.join(parts), 9, mtime=0)); print(to.name, [len(p) // 1024 for p in parts], 'KB, packed', to.stat().st_size // 1024, 'KB')
Image.fromarray((np.clip(np.concatenate(sky, 1), 0, 1) * 255).astype(np.uint8)).save(W / 'sky-map.png')
