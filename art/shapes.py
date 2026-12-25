"""Shapes for the figures of the game. Soft things (animals, trees, clothes) are clay: blobs that melt into each other.
Hard things (houses, tools) are Blender solids with rounded edges. Every point gets a colour, gloss, light and a kind of
surface, and the corners are darkened where little light gets in. Units and axes are those of the game: y is up, z looks out.
"""
import base64, json, math
import numpy as np
import bpy  # has to come before bmesh
import bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes

# Kinds of surface, drawn by the shader in game/art.js.
PLAIN, FUR, WOOD, STONE, CLOTH, LEAF, METAL, SNOW = range(8)
GLOSS = {PLAIN: .35, FUR: .08, WOOD: .22, STONE: .12, CLOTH: .06, LEAF: .2, METAL: .75, SNOW: .3}


def rgb(c):
    c = c.lstrip('#')
    c = ''.join(x * 2 for x in c) if len(c) == 3 else c
    return np.array([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def turn(r):
    """The same order of turns as in three.js (XYZ)."""
    a, b, c = r
    x = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return (x @ y @ z).astype(np.float32)


three = lambda v: (v, v, v) if np.isscalar(v) else tuple(v)
smooth = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))


# ---- Clay blobs: each returns a distance to its surface
class Blob:
    cut = False

    def __init__(s, color, dist, low, high, k=None):
        s.color, s.dist, s.low, s.high, s.k = rgb(color), dist, np.array(low, np.float32), np.array(high, np.float32), k


def E(color, pos, r, rot=(0, 0, 0), k=None):
    """An egg."""
    r, m, p0 = np.array(three(r), np.float32), turn(rot), np.array(pos, np.float32)

    def dist(p):
        q = (p - p0) @ m
        a = np.linalg.norm(q / r, axis=-1)
        b = np.linalg.norm(q / (r * r), axis=-1)
        return a * (a - 1) / np.maximum(b, 1e-6)
    far = np.abs(m) @ r
    return Blob(color, dist, p0 - far, p0 + far, k)


def R(color, a, b, ra, rb, flat=1, k=None):
    """A limb from a to b, thick ra at the start and rb at the end. flat squeezes it along z."""
    a, b = np.array(a, np.float32), np.array(b, np.float32)

    def dist(p):
        f = np.array([1, 1, flat], np.float32)
        pa, ba = (p - a) * f, (b - a) * f
        h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
        return (np.linalg.norm(pa - h[..., None] * ba, axis=-1) - (ra + (rb - ra) * h)) / max(1, flat)
    r = max(ra, rb)
    return Blob(color, dist, np.minimum(a, b) - r, np.maximum(a, b) + r, k)


def B(color, pos, size, rot=(0, 0, 0), r=.04, k=None):
    """A box with round corners that can melt into the blobs."""
    h, m, p0 = np.array(three(size), np.float32) / 2 - r, turn(rot), np.array(pos, np.float32)

    def dist(p):
        q = np.abs((p - p0) @ m) - h
        return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
    far = np.abs(m) @ (h + r)
    return Blob(color, dist, p0 - far, p0 + far, k)


def cut(b):
    b.cut = True
    return b


def P(color, pos, r, soft=.12, rot=(0, 0, 0)):
    """Paint only: colours the clay inside an egg."""
    return ('paint', rgb(color), np.array(pos, np.float32), np.array(three(r), np.float32), soft, turn(rot))


def field(blobs, k, p):
    d = None
    for b in blobs:
        e, kk = b.dist(p), b.k if b.k is not None else k
        if d is None:
            d = e
        elif b.cut:
            h = np.maximum(kk - np.abs(d + e), 0) / kk
            d = np.maximum(d, -e) + h * h * kk / 4
        else:
            h = np.maximum(kk - np.abs(d - e), 0) / kk
            d = np.minimum(d, e) - h * h * kk / 4
    return d


ALL, ONLY = {}, ()


class Figure:
    """One mesh of the game. cell: how fine the clay is. ground: darken it near y = 0. ao: strength of the corner shadows."""

    def __init__(s, name, cell=.035, ground=True, ao=.62, reach=.5):
        s.name, s.cell, s.ground, s.ao, s.reach, s.parts = name, cell, ground, ao, reach, []
        s.skip = bool(ONLY) and not name.startswith(ONLY)
        ALL[name] = s

    # -- clay
    def clay(s, *items, k=.07, tex=FUR, gloss=None, cell=None, blur=.012):
        if s.skip:
            return s
        blobs, paints = [i for i in items if isinstance(i, Blob)], [i for i in items if not isinstance(i, Blob)]
        c = cell or s.cell
        solid = [b for b in blobs if not b.cut]
        lo, hi = np.min([b.low for b in solid], 0) - c * 2 - k * .5, np.max([b.high for b in solid], 0) + c * 2 + k * .5
        n = np.ceil((hi - lo) / c).astype(int) + 1
        axes = [np.arange(n[i], dtype=np.float32) * c + lo[i] for i in range(3)]
        p = np.stack(np.meshgrid(*axes, indexing='ij'), -1)
        d = field(blobs, k, p.reshape(-1, 3)).reshape(p.shape[:3])
        v, f, _, _ = marching_cubes(d, 0, spacing=(c, c, c))
        v = v.astype(np.float32) + lo
        # Points that marching cubes puts almost on top of each other are joined.
        v, f = weld(v, f[:, ::-1], c * .3)
        g = np.stack([field(blobs, k, v + e) - field(blobs, k, v - e) for e in np.eye(3, dtype=np.float32) * c * .35], -1)
        v = v - (field(blobs, k, v) / np.maximum(np.linalg.norm(g / (c * .7), axis=-1), .5))[:, None] * unit(g)
        ds = np.stack([b.dist(v) if not b.cut else np.full(len(v), 9, np.float32) for b in blobs], -1)
        w = np.exp(-(ds - ds.min(-1, keepdims=True)) / blur)
        col = (w / w.sum(-1, keepdims=True)) @ np.stack([b.color for b in blobs])
        for _, pc, pp, pr, soft, m in paints:
            t = np.linalg.norm((v - pp) @ m / pr, axis=-1)
            t = smooth((1 + soft - t) / (2 * soft))[:, None]
            col = col * (1 - t) + pc * t
        n = unit(g)
        # Faces have to look the way the normals do.
        fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        bad = (fn * n[f].mean(1)).sum(-1) < 0
        f[bad] = f[bad][:, ::-1]
        s.parts.append((v, f, n, col, fx(len(v), gloss if gloss is not None else GLOSS[tex], 0, tex)))
        return s

    # -- solids from Blender
    def _solid(s, bm, color, pos, rot, bevel, tex, gloss, glow, flat, seg=2, split=0, angle=.5, turned=False):
        if s.skip:
            bm.free()
            return s
        color = rgb(color)
        if bevel:
            sharp = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > angle]
            if sharp:
                bmesh.ops.bevel(bm, geom=sharp, offset=bevel, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        if split:
            for _ in range(5):
                long = [e for e in bm.edges if e.calc_length() > split]
                if not long:
                    break
                bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        if not turned:
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.verts.index_update()
        v = np.array([x.co[:] for x in bm.verts], np.float32)
        f = np.array([[x.index for x in q.verts] for q in bm.faces], np.int64)
        bm.free()
        if flat:
            v, f = v[f].reshape(-1, 3), np.arange(len(f) * 3).reshape(-1, 3)
        n = normals(v, f)
        m = turn(rot)
        v, n = v @ m.T + np.array(pos, np.float32), n @ m.T
        s.parts.append((v.astype(np.float32), f, n.astype(np.float32), np.repeat(color[None], len(v), 0), fx(len(v), GLOSS[tex] if gloss is None else gloss, glow, tex)))
        return s

    def box(s, color, pos, size, rot=(0, 0, 0), bevel=.03, tex=PLAIN, gloss=None, glow=0, taper=1, split=.5, seg=None):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        x, y, z = three(size)
        for q in bm.verts:
            t = taper if q.co.y > 0 else 1
            q.co = Vector((q.co.x * x * t, q.co.y * y, q.co.z * z * t))
        return s._solid(bm, color, pos, rot, min(bevel, min(x, y, z) * .35), tex, gloss, glow, False, seg or (2 if min(x, y, z) > .2 else 1), split)

    def rod(s, color, pos, size, rot=(0, 0, 0), top=1, n=20, bevel=.02, tex=PLAIN, gloss=None, glow=0, flat=False, split=.5):
        """A cylinder or a cone along y. size: radius x, height, radius z. top: how wide the top is."""
        x, h, z = three(size)
        ring = [(math.cos(i * math.tau / n), math.sin(i * math.tau / n)) for i in range(n)]
        bm = bmesh.new()
        low = [bm.verts.new((a * x, -h / 2, b * z)) for a, b in ring]
        if top <= .001:
            tip = bm.verts.new((0, h / 2, 0))
            for i in range(n):
                bm.faces.new((low[i], low[(i + 1) % n], tip))
        else:
            up = [bm.verts.new((a * x * top, h / 2, b * z * top)) for a, b in ring]
            for i in range(n):
                bm.faces.new((low[i], low[(i + 1) % n], up[(i + 1) % n], up[i]))
            bm.faces.new(up)
        bm.faces.new(low[::-1])
        return s._solid(bm, color, pos, rot, min(bevel, min(x, z) * .4, h * .4), tex, gloss, glow, flat, 2, split, .6)

    def cone(s, color, pos, size, rot=(0, 0, 0), **o):
        return s.rod(color, pos, size, rot, top=.0001 if o.get('bevel', 0) == 0 else .06, **{'bevel': 0, **o})

    def ball(s, color, pos, r, rot=(0, 0, 0), u=16, v=10, tex=PLAIN, gloss=None, glow=0):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1)
        x, y, z = three(r)
        for q in bm.verts:
            q.co = Vector((q.co.x * x, q.co.z * y, -q.co.y * z))
        return s._solid(bm, color, pos, rot, 0, tex, gloss, glow, False)

    def ring(s, color, pos, big, thin, rot=(0, 0, 0), u=28, v=8, arc=1, tex=PLAIN, gloss=None, glow=0):
        """A ring around z, like the torus of three.js. arc: which part of the full circle."""
        big = three(big)
        cols = u if arc >= 1 else u + 1
        bm = bmesh.new()
        g = [[bm.verts.new(((big[0] + thin * math.cos(b)) * math.cos(a), (big[1] + thin * math.cos(b)) * math.sin(a), thin * math.sin(b)))
              for b in (j * math.tau / v for j in range(v))] for a in (i * math.tau * min(arc, 1) / u for i in range(cols))]
        for i in range(u):
            for j in range(v):
                p, q = g[i], g[(i + 1) % cols]
                bm.faces.new((p[j], q[j], q[(j + 1) % v], p[(j + 1) % v]))
        if arc < 1:
            bm.faces.new(g[0]); bm.faces.new(g[-1])
        return s._solid(bm, color, pos, rot, 0, tex, gloss, glow, False)

    def lathe(s, color, pos, profile, rot=(0, 0, 0), n=28, tex=PLAIN, gloss=None, glow=0, steps=4):
        """Turned on a wheel: profile is [(radius, height), ...] from bottom to top. Repeat a point for a sharp edge."""
        prof = catmull(profile, steps)
        bm = bmesh.new()
        rows = [[bm.verts.new((max(r, 1e-4) * math.cos(i * math.tau / n), y, max(r, 1e-4) * math.sin(i * math.tau / n))) for i in range(n)] for r, y in prof]
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                bm.faces.new((b[i], b[(i + 1) % n], a[(i + 1) % n], a[i]))
        return s._solid(bm, color, pos, rot, 0, tex, gloss, glow, False, turned=True)

    def sheet(s, color, rows, tex=CLOTH, gloss=None, glow=0):
        """A soft sheet through rows of points. Seen from its front, each row goes to the right and the next one is higher."""
        bm = bmesh.new()
        g = [[bm.verts.new(tuple(p)) for p in row] for row in rows]
        for a, b in zip(g, g[1:]):
            for j in range(len(a) - 1):
                bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
        return s._solid(bm, color, (0, 0, 0), (0, 0, 0), 0, tex, gloss, glow, False, turned=True)

    def slab(s, color, pos, points, depth, rot=(0, 0, 0), bevel=.03, tex=PLAIN, gloss=None, glow=0, split=.5):
        """A flat outline (x, y) with a thickness along z."""
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
        points = points if area > 0 else points[::-1]
        bm = bmesh.new()
        a = [bm.verts.new((x, y, -depth / 2)) for x, y in points]
        b = [bm.verts.new((x, y, depth / 2)) for x, y in points]
        for i in range(len(points)):
            j = (i + 1) % len(points)
            bm.faces.new((a[i], a[j], b[j], b[i]))
        bm.faces.new(a[::-1]); bm.faces.new(b)
        return s._solid(bm, color, pos, rot, min(bevel, depth * .4), tex, gloss, glow, False, 2, split)

    def tube(s, color, points, r, n=8, tex=PLAIN, gloss=None, glow=0, end=None):
        """A bent stick through the points. end: how thick it is at the last one."""
        pts = [np.array(p, float) for p in points]
        path = catmull(points) if len(points) > 2 else pts
        path = [np.array(p, float) for p in path]
        end = r if end is None else end
        bm, rows, up = bmesh.new(), [], None
        for i, p in enumerate(path):
            d = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
            d /= max(np.linalg.norm(d), 1e-6)
            if up is None:
                up = np.cross(d, [0, 0, 1] if abs(d[2]) < .9 else [1, 0, 0])
            up = up - d * (up @ d); up /= np.linalg.norm(up)
            side, w = np.cross(d, up), r + (end - r) * i / max(1, len(path) - 1)
            rows.append([bm.verts.new(tuple(p + (up * math.cos(a) + side * math.sin(a)) * w)) for a in (j * math.tau / n for j in range(n))])
        for a, b in zip(rows, rows[1:]):
            for j in range(n):
                bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
        bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
        return s._solid(bm, color, (0, 0, 0), (0, 0, 0), 0, tex, gloss, glow, False)

    def gem(s, color, pos, r, rot=(0, 0, 0), n=6, waist=.35, gloss=.95, glow=.25, light=None):
        """A cut crystal: flat faces, lighter at the top."""
        x, y, z = three(r)
        bm = bmesh.new()
        ring = lambda h, w: [bm.verts.new((math.cos(i * math.tau / n) * w * x, h * y, math.sin(i * math.tau / n) * w * z)) for i in range(n)]
        a, b, lo, hi = ring(-waist * .3, 1), ring(waist, .82), bm.verts.new((0, -y, 0)), bm.verts.new((0, y, 0))
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((lo, a[j], a[i])); bm.faces.new((a[i], a[j], b[j], b[i])); bm.faces.new((b[i], b[j], hi))
        s._solid(bm, color, pos, rot, 0, PLAIN, gloss, glow, True)
        if s.skip:
            return s
        v, f, m, col, q = s.parts[-1]
        t = ((v[:, 1] - v[:, 1].min()) / max(1e-6, np.ptp(v[:, 1])))[:, None] * .45
        s.parts[-1] = (v, f, m, col * (1 - t) + (rgb(light) if light else np.ones(3, np.float32)) * t, q)
        return s

    def eyes(s, y, z, d, r=.06, tall=1.25, color='#1d2733', tilt=0):
        """Wet dark eyes with two glints each."""
        for x in (-d, d):
            s.ball(color, (x, y, z), (r, r * tall, r * .62), (0, math.copysign(tilt, x), 0), 16, 10, gloss=1)
            s.ball('#ffffff', (x + r * .28, y + r * tall * .42, z + r * .5), (r * .3, r * .34, r * .18), u=10, v=6, glow=1)
            s.ball('#ffffff', (x - r * .32, y - r * tall * .4, z + r * .5), (r * .15, r * .17, r * .1), u=8, v=5, glow=.7)
        return s

    def smile(s, y, z, w, r=.012, dip=.4, color='#4a2a26'):
        return s.tube(color, [(-w, y, z - w * .25), (-w * .5, y - w * dip * .8, z), (0, y - w * dip, z + w * .1), (w * .5, y - w * dip * .8, z), (w, y, z - w * .25)], r, 6)

    def add(s, other, pos=(0, 0, 0), scale=1, rot=(0, 0, 0)):
        """Takes over the parts of another figure."""
        m, sc = turn(rot), np.array(three(scale), np.float32)
        for v, f, n, c, q in other.parts:
            s.parts.append(((v * sc) @ m.T + np.array(pos, np.float32), f, unit((n / sc) @ m.T), c, q))
        return s

    def recolor(s, fn):
        s.parts = [(v, f, n, fn(v, c), q) for v, f, n, c, q in s.parts]
        return s

    def drop(s):
        ALL.pop(s.name, None)
        return s

    # -- putting it together
    def build(s, extra=()):
        off, vs, fs, ns, cs, qs = 0, [], [], [], [], []
        for v, f, n, c, q in s.parts:
            vs.append(v); fs.append(f + off); ns.append(n); cs.append(c); qs.append(q); off += len(v)
        v, f, n, c, q = np.concatenate(vs), np.concatenate(fs), np.concatenate(ns), np.concatenate(cs), np.concatenate(qs)
        if s.ao:
            c = c * (1 - s.ao * shade(v, f, n, s.reach, s.ground, extra) * (1 - q[:, 1]))[:, None] ** np.array([1, 1.04, .9], np.float32)
        return v.astype(np.float32), f, unit(n).astype(np.float32), np.clip(c, 0, 1), q

    def pack(s):
        """The bytes of the mesh and what is needed to read them back."""
        v, f, n, c, q = s.build()
        lo, size = v.min(0), np.maximum(np.ptp(v, axis=0), 1e-6)
        rows = [((v - lo) / size * 65535).round().astype('<u2'), f.astype('<u4' if len(v) > 65535 else '<u2'), (n * 127).round().astype('i1'), (c * 255).round().astype('u1'), (q * 255).round().astype('u1')]
        data = b''.join(r.tobytes() for r in rows)
        return [len(v), len(f), *[round(float(x), 5) for x in (*lo, *size)]], data + b'\0' * (-len(data) % 4)


def fx(n, gloss, glow, tex):
    return np.repeat(np.array([[gloss, glow, tex / 8]], np.float32), n, 0)


def unit(n):
    return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)


def normals(v, f):
    fn, n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), np.zeros_like(v)
    for i in range(3):
        np.add.at(n, f[:, i], fn)
    return unit(n)


def weld(v, f, tol):
    """Joins points closer than tol, one pass."""
    from scipy.spatial import cKDTree
    pairs, to = cKDTree(v).query_pairs(tol, output_type='ndarray'), np.arange(len(v))
    for a, b in pairs[np.lexsort((pairs[:, 1], pairs[:, 0]))]:
        if to[a] == a and to[b] == b:
            to[b] = a
    f = to[f]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    used, inv = np.unique(f, return_inverse=True)
    return v[used], inv.reshape(-1, 3).copy()


def catmull(points, steps=4):
    """A smooth line through the points; a repeated point keeps its corner."""
    p, out = [np.array(q, float) for q in points], []
    if len(p) < 3:
        return points
    for i in range(len(p) - 1):
        a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        if np.allclose(b, c):
            continue
        for t in np.arange(steps) / steps:
            out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out + [tuple(p[-1])]


_dirs = None
def shade(v, f, n, reach, ground, extra=()):
    """How much of the sky a point cannot see, from 0 to 1."""
    global _dirs
    if _dirs is None:
        i = np.arange(20) + .5
        r, a = np.sqrt(i / 20), i * 2.39996
        _dirs = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], -1)
    pts, tris = [tuple(map(float, p)) for p in v], [tuple(map(int, t)) for t in f]
    if ground:
        k = len(pts)
        pts += [(-20, 0, -20), (20, 0, -20), (20, 0, 20), (-20, 0, 20)]; tris += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    tree, out = BVHTree.FromPolygons(pts, tris), np.zeros(len(v), np.float32)
    for i in range(len(v)):
        z = n[i]
        x = np.cross(z, (0, 1, 0) if abs(z[1]) < .9 else (1, 0, 0)); x /= np.linalg.norm(x)
        d = _dirs @ np.stack([x, np.cross(z, x), z])
        o, hit = Vector((v[i] + z * .012).tolist()), 0
        for q in d.tolist():
            e = tree.ray_cast(o, Vector(q), reach)[3]
            if e is not None:
                hit += 1 - e / reach * .8
        out[i] = hit / len(d)
    return out


def write(path, made, notes):
    """All meshes in one file. Positions take 2 bytes each, everything else one."""
    head, blob, tris, at = {}, [], 0, 0
    for name, ((points, faces, *place), data) in made.items():
        head[name] = [points, faces, at, *place]
        blob.append(data); at += len(data); tris += faces
    path.write_text(notes + 'const MODEL_HEAD = ' + json.dumps(head, separators=(',', ':')) + ';\nconst MODEL_DATA = "' + base64.b64encode(b''.join(blob)).decode() + '";\n', 'utf-8', newline='\n')
    print(f'{len(made)} meshes, {tris} faces, {at // 1024} KB')
