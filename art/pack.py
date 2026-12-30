"""Packs the figures small for the way over the internet: game/models/*.bin, and what the game must know at once: game/models.js, game/home/models.js.

Both builders call write(); it can also be run by itself on what they keep in .cache: python art/pack.py
A pack holds figures that are needed together. Corners take 16 bytes (place 6, direction 2, colour 3, look 3), triangles that cannot be told
apart are left out, then meshoptimizer and gzip make it small. Needs: pip install numpy meshoptimizer
"""
import ctypes, gzip, json, pickle, struct, sys
from pathlib import Path

import meshoptimizer as mo
import meshoptimizer.simplifier as simplifier
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
ERROR = .004      # how far the simpler shape may be from the true one, as a part of the size of the figure
STEP = .0005      # places are rounded to half a millimetre

_simplify = simplifier.lib.meshopt_simplifyWithAttributes
P, Z = ctypes.c_void_p, ctypes.c_size_t
_simplify.argtypes, _simplify.restype = [P, P, Z, P, Z, Z, P, Z, P, Z, P, Z, ctypes.c_float, ctypes.c_uint, P], Z

# What stands on the islands of each world: seen at once, and hidden or bought later. The rest goes by the number in the name, see pack_of.
WORLDS = [
    ('tulip', 'house mill light bunny penguin chick bear pig seal'),
    ('mushroom', 'barn carousel balloon hedgehog frog owl turtle squirrel raccoon'),
    ('palm cactus shell starfish', 'pyramid fountain digger crab camel parrot elephant monkey lion'),
    ('crystals glowshroom moonbell moonrock', 'rocket dish ufo zig bop zag robot starcat puff'),
]
WHERE = {name: kind + str(w) for w, both in enumerate(WORLDS) for kind, names in zip(('world', 'goods'), both) for name in names.split()}
HEROES = 'bunny cat bear panda dino'.split()
SHOP = 'boot decor elder find item magnet mate wear'.split()


def pack_of(name):
    """core: always needed. world0 to world3: what one world shows at once, goods0 to goods3: its better tools, animals and buildings. heroes: everyone but the fox. extra: the shop, finds and helpers. home: Pip's own island."""
    first, *rest = name.split('.')
    if first == 'home':
        return 'home'
    if first in ('tool', 'pack', 'heap', 'guest', 'gem', 'camp', 'cover') and rest and rest[0].isdigit() and name not in ('tool.1.1', 'pack.0'):
        return ('goods' if first == 'guest' or rest[1:] not in ([], ['0']) else 'world') + rest[0]
    if first == 'pet':
        return WHERE[rest[0]]
    if first in HEROES:
        return 'heroes'
    if first in SHOP or first == 'boat' and rest:
        return 'extra'
    return WHERE.get(first, 'core')


def read(points, faces, lx, ly, lz, sx, sy, sz, data):
    low, size, wide, o = np.array([lx, ly, lz]), np.array([sx, sy, sz]), 4 if points > 65535 else 2, 0
    def take(kind, n, w):
        nonlocal o
        a = np.frombuffer(data, kind, n, o); o += n * w
        return a
    q = take('<u2', points * 3, 2).reshape(-1, 3); ix = take(f'<u{wide}', faces * 3, wide).astype(np.uint32)
    n, c, f = take('i1', points * 3, 1).reshape(-1, 3), take('u1', points * 3, 1).reshape(-1, 3), take('u1', points * 3, 1).reshape(-1, 3)
    return low + q / 65535 * size, ix, n, c, f


def squeeze(p, ix, n, c, f, error):
    """Vertices and triangles as meshoptimizer keeps them, in the order the graphics chip likes."""
    if error and len(ix) > 900:
        look = np.concatenate([n / 127 * .5, c / 255, f / 255], 1).astype(np.float32)
        weight, out, spot = np.array([1] * 9, np.float32), np.zeros_like(ix), p.astype(np.float32).copy()
        k = _simplify(out.ctypes.data, ix.ctypes.data, len(ix), spot.ctypes.data, len(p), 12, look.ctypes.data, 36, weight.ctypes.data, 9, None, 0, error, 0, None)
        ix = out[:k].copy()
    o = np.zeros_like(ix); mo.optimize_vertex_cache(o, ix, vertex_count=len(p))
    used, at = np.unique(o, return_index=True); order = used[np.argsort(at)]
    to = np.zeros(len(p), np.uint32); to[order] = np.arange(len(order)); ix = to[o].astype(np.uint32)
    p, n, c, f = p[order], n[order] / 127, c[order], f[order]
    low = p.min(0); step = max(STEP, float((p.max(0) - low).max()) / 65535)
    long = np.abs(n).sum(1, keepdims=True); long[long == 0] = 1; n = n / long; flat = n[:, :2].copy(); under = n[:, 2] < 0
    flat[under] = (1 - np.abs(n[under][:, [1, 0]])) * np.where(n[under][:, :2] >= 0, 1, -1)
    v = np.zeros((len(p), 16), np.uint8)
    v[:, :6] = np.round((p - low) / step).astype('<u2').view(np.uint8).reshape(-1, 6)
    v[:, 6:8] = np.round(flat * 127).astype(np.int8).view(np.uint8); v[:, 8:11] = c; v[:, 11:14] = f
    head = [len(p), len(ix)], [round(float(x), 5) for x in low], round(step, 7), [round(float(x), 4) for x in p.max(0) - low]
    return head, bytes(mo.encode_vertex_buffer(v, len(p), 16)), bytes(mo.encode_index_buffer(ix, len(ix), len(p)))


def write(made, home=False, error=ERROR, out=ROOT / 'game'):
    packs, known = {}, {}
    for name, ((points, faces, *place), data) in sorted(made.items()):
        (count, low, step, size), v, i = squeeze(*read(points, faces, *place, data), error)
        pack = pack_of(name); packs.setdefault(pack, []).append(([name, *count, step, len(v), len(i)], v, i)); known[name] = [*low, *size]
    (out / 'models').mkdir(exist_ok=True); sizes = {}
    for pack, figures in sorted(packs.items()):
        head = json.dumps([f[0] for f in figures], separators=(',', ':')).encode()
        raw = struct.pack('<I', len(head)) + head + b''.join(f[1] for f in figures) + b''.join(f[2] for f in figures)
        (out / f'models/{pack}.bin').write_bytes(gzip.compress(raw, 9, mtime=0)); sizes[pack] = [len(figures), sum(f[0][2] for f in figures) // 3, (out / f'models/{pack}.bin').stat().st_size]
    lines = 'Object.assign(MODEL_HEAD, {\n' if home else 'const MODEL_HEAD = {\n'
    for pack in sorted(packs):
        lines += f'  // {pack}\n  ' + ', '.join(f"'{f[0][0]}': {json.dumps(known[f[0][0]], separators=(',', ':'))}" for f in packs[pack]) + ',\n'
    where = {f[0][0]: pack for pack in packs for f in packs[pack]}
    text = '// Built by art/pack.py: every figure and the room it takes, low corner and size. The figures themselves are in models/*.bin.\n' + lines + ('});\n' if home else '};\n')
    lists = {pack: ' '.join(f[0][0] for f in packs[pack]) for pack in sorted(packs)}
    text += (f'MODEL_PACKS.home = {json.dumps(lists["home"])};\n' if home else 'const MODEL_PACKS = ' + json.dumps(lists, indent=1) + ';\n')
    (out / ('home/models.js' if home else 'models.js')).write_text(text, 'utf-8', newline='\n')
    for pack, (n, t, size) in sizes.items():
        print(f'{pack:8} {n:4} figures {t:7} triangles {size / 1024:7.0f} KB')


if __name__ == '__main__':
    error = float(sys.argv[1]) if len(sys.argv) > 1 else ERROR
    write(pickle.loads((ROOT / 'art/.cache/all').read_bytes()), error=error)
    write(pickle.loads((ROOT / 'art/home/.cache').read_bytes()), home=True, error=error)
