"""What grows and lies on the islands. Grey parts take their colour in the game."""
import math
import random
from shapes import *
from heroes import INK, RED, SUN, WHITE, GOLD, LEAFG, WOODC, WOODD, CREAM
from things import AUTUMN, LEAF_OUTLINE, scaled

G1, G2, G3 = '#c2c2c2', '#b0b0b0', '#d2d2d2'   # takes the colour of the copy
STARS = ['#ffe27a', '#ff9fd0', '#8ff0e0', '#b79cff']


def skirt(r0, r1, y0, y1):
    """One storey of a fir tree: a wavy bell. Returns (radius, height) pairs for a lathe."""
    return [(r1 * .6, y0 + .06), (r0 * .97, y0 - .04), (r0, y0 + .02), (r0, y0 + .02), (r0 * .74, y0 + (y1 - y0) * .32), (r0 * .42, y0 + (y1 - y0) * .66), (r1 * .15, y1)]


def ruffle(fig, teeth, deep, start):
    """Bends the last part so that its edge hangs in tufts."""
    if fig.skip:
        return
    v, f, n, c, q = fig.parts[-1]
    a, r = np.arctan2(v[:, 0], v[:, 2]), np.hypot(v[:, 0], v[:, 2])
    k = np.clip(r / max(r.max(), 1e-6), 0, 1) ** 2 * (np.abs(np.cos(a * teeth / 2 + start)) ** .7 - .5)
    w = v.copy()
    w[:, 1] -= k * deep
    w[:, [0, 2]] *= (1 + k * .22)[:, None]
    fig.parts[-1] = (w, f, normals(w, f), c * (1 + k * .22)[:, None], q)


def trees():
    p, caps = Figure('pine', .06, ao=.7), Figure('pine.cap', .06, ground=False, ao=.25)
    p.lathe(WOODD, (0, 0, 0), [(.3, 0), (.2, .12), (.16, .5), (.15, .8)], n=9, tex=WOOD)
    for i, (r, y0, y1, c) in enumerate([(1.08, .55, 1.65, '#2a7050'), (.9, 1.12, 2.15, '#33805a'), (.68, 1.72, 2.62, '#3d9068'), (.42, 2.28, 3.1, '#4aa076')]):
        p.lathe(c, (0, 0, 0), skirt(r, r * .3, y0, y1), n=22, tex=LEAF, steps=2); ruffle(p, 11 - i, .2, i)
        caps.lathe('#fbfdff', (0, .055, 0), [(r * .5, y0 + .12), (r * .84, y0 + .1), (r * .86, y0 + .16), (r * .6, y0 + (y1 - y0) * .45), (r * .34, y0 + (y1 - y0) * .75), (.02, y1 + .05)], n=20, tex=SNOW, steps=2); ruffle(caps, 11 - i, .16, i)
    for i in range(5):
        p.ball('#8a5a34', (math.sin(i * 2.4) * (.8 - i * .1), .72 + i * .42, math.cos(i * 2.4) * (.8 - i * .1)), (.06, .1, .06), u=7, v=5, tex=WOOD)
    rng = random.Random(4)
    def crown(f, spots, cols, cell=.11, k=.12):
        f.clay(*[E(cols[i % len(cols)], q, r) for i, (q, r) in enumerate(spots)], k=k, tex=LEAF, cell=cell, blur=.06)
    a = Figure('tree', .1, ao=.7)
    a.lathe(WOODC, (0, 0, 0), [(.34, 0), (.23, .14), (.17, .5), (.15, 1), (.18, 1.3)], n=10, tex=WOOD).tube(WOODC, [(0, .9, 0), (.25, 1.25, .1), (.5, 1.5, .2)], .08, 7, end=.05, tex=WOOD)
    spots = [((0, 1.95, 0), (.78, .7, .78)), ((.58, 1.55, .26), .52), ((-.52, 1.62, -.16), .54), ((.12, 1.5, .52), .44), ((-.32, 2.25, .3), .42), ((.36, 2.3, -.24), .44), ((-.1, 1.6, -.55), .42)]
    spots += [((math.sin(i * 2.4) * .8 * math.cos((i - 5) * .24), 1.85 + math.sin((i - 5) * .24) * .72, math.cos(i * 2.4) * .8 * math.cos((i - 5) * .24)), .2 + i % 3 * .04) for i in range(13)]
    crown(a, spots, [G1, G3, G2], .09, .07)
    for i in range(9):
        q, y = i * 2.4, 1.35 + i * .12
        w = 1.04 * math.sqrt(max(.1, 1 - ((y - 1.85) / .85) ** 2))
        a.ball('#ee4b3a', (math.sin(q) * w, y, math.cos(q) * w), .085, u=9, v=6, gloss=.9)
    b = Figure('birch', .1, ao=.65)
    b.lathe('#f6f1e4', (0, 0, 0), [(.22, 0), (.16, .15), (.13, 1), (.1, 2), (.06, 2.9)], n=10, tex=PLAIN)
    for i in range(8):
        q = i * 2.4
        b.box(INK, (math.sin(q) * .135, .3 + i * .2, math.cos(q) * .135), (.11, .035, .03), (0, q, 0), .006)
    crown(b, [((0, 2.75, 0), (.62, .82, .62)), ((.4, 2.2, .2), .44), ((-.38, 2.35, -.1), .42), ((.05, 2.05, -.35), .36), ((-.1, 2.1, .4), .36), ((.1, 3.3, .05), .36)], ['#ffc93c', '#f7a11f', '#ffd968'])
    c = Figure('palm', .08, ao=.5)
    trunk = [(0, 0, 0), (.05, .6, 0), (.2, 1.3, 0), (.42, 2, 0), (.62, 2.6, 0)]
    c.tube('#a87443', trunk, .19, 10, end=.12, tex=WOOD)
    for i in range(9):
        t = i / 9; x = .62 * t ** 1.7
        c.ring('#8a5c33', (x, .12 + t * 2.4, 0), .185 - t * .06, .025, (1.57, 0, -.3 * t), 12, 5, tex=WOOD)
    for i in range(9):
        q = i * math.tau / 9; ux, uz = math.cos(q), math.sin(q); col = ['#4fae4a', '#3f9a43', '#66c054'][i % 3]
        rows, n = [], 18
        for j in range(n + 1):
            r = .06 + j * 1.75 / n
            y = 2.64 + .42 * math.sin(r * 1.5) - r * r * .42
            L = (.5 * math.sin(math.pi * (j + 1.2) / (n + 2)) ** .7) * (1 if j % 2 else .62) + .02
            rows.append([(.62 + ux * (r + out) - uz * w * L, y - abs(w) * L * .5, uz * (r + out) + ux * w * L) for w, out in ((-1, .1 * (j % 2)), (-.45, 0), (0, 0), (.45, 0), (1, .1 * (j % 2)))])
        c.sheet(col, rows, tex=LEAF)
        c.tube('#5fa83f', [(.62 + ux * r, 2.62 + .42 * math.sin(r * 1.5) - r * r * .42, uz * r) for r in (0, .4, .8, 1.2, 1.6)], .035, 5, end=.01, tex=LEAF)
    for i in range(3):
        c.ball('#6b4326', (.62 + math.cos(i * 2.1) * .2, 2.5, math.sin(i * 2.1) * .2), .15, u=10, v=8, tex=WOOD)
    d = Figure('cactus', .055, ao=.55)
    def ribs(f, pts, r, col):
        f.tube(col, pts, r, 12, tex=LEAF); f.ball(col, pts[-1], r, u=12, v=6, tex=LEAF)
        for i in range(6):
            q = i * math.tau / 6
            f.tube('#6cc981', [(x + math.cos(q) * r * .93, y, z + math.sin(q) * r * .93) for x, y, z in pts], r * .16, 5, tex=LEAF)
    ribs(d, [(0, 0, 0), (0, .8, 0), (0, 1.6, 0)], .3, '#3f9f56'); ribs(d, [(-.3, .8, 0), (-.56, .86, 0), (-.62, 1.1, 0), (-.62, 1.42, 0)], .14, '#46ab5e'); ribs(d, [(.28, 1.05, 0), (.5, 1.1, 0), (.57, 1.3, 0), (.57, 1.62, 0)], .125, '#46ab5e')
    for x, y, r in [(0, 1.9, .15), (-.62, 1.56, .1), (.57, 1.76, .09)]:
        for i in range(6):
            d.ball('#ff7fa0', (x + math.sin(i * 1.047) * r, y, math.cos(i * 1.047) * r), (r * .7, r * .35, r * .7), u=8, v=5)
        d.ball(SUN, (x, y + r * .25, 0), r * .55, u=8, v=5)
    e = Figure('crystals', .06, ao=.3)
    for pos, r, rot in [((0, 1.35, 0), (.46, 1.55, .46), (0, 0, 0)), ((.5, .78, .1), (.3, .95, .3), (0, .3, -.35)), ((-.45, .68, -.15), (.27, .85, .27), (0, .6, .4)), ((.05, .52, .5), (.21, .65, .21), (.4, 0, 0)), ((-.25, .42, .42), (.15, .5, .15), (.5, 0, .4))]:
        e.gem(G1, pos, r, rot, light='#dadada', glow=.35)
    e.clay(E('#6e639f', (0, .02, 0), (.75, .2, .7)), E('#7a6fae', (.35, .06, .3), (.3, .16, .28)), tex=STONE, cell=.09)
    m = Figure('glowshroom', .08, ao=.45)
    m.lathe('#ffe6cf', (0, 0, 0), [(.32, 0), (.24, .2), (.19, .8), (.24, 1.35)], n=14).lathe('#ffd9b8', (0, 0, 0), [(.2, 1.02), (.36, .96), (.38, 1.0), (.22, 1.12)], n=16)
    m.lathe(G1, (0, 0, 0), [(.2, 1.4), (.9, 1.34), (1.04, 1.38), (1.02, 1.52), (.86, 1.86), (.52, 2.12), (0, 2.22)], n=26, gloss=.6, glow=.3)
    for i in range(16):
        q = i * math.tau / 16; m.tube('#ffd9b8', [(math.sin(q) * .22, 1.37, math.cos(q) * .22), (math.sin(q) * .88, 1.32, math.cos(q) * .88)], .02, 4)
    for q, h, r in [(.6, .55, .15), (2.1, .7, .12), (3.6, .5, .16), (5, .72, .13), (1.3, .92, .13), (4.3, .95, .1)]:
        w, y = math.sqrt(1 - h * h * .95) * 1.0, 1.4 + h * .8
        m.ball('#ffe9d0', (math.sin(q) * w, y, math.cos(q) * w), (r, r * .75, r), u=9, v=6, gloss=.7, glow=.7)


def rocks():
    for name, a, b in [('rock', '#a9b4bf', '#8d99a6'), ('moonrock', '#9288c2', '#7a6fae')]:
        r = Figure(name, .075, ao=.6)
        r.clay(E(a, (0, .22, 0), (.7, .42, .55)), E(a, (-.2, .42, -.1), (.42, .3, .38)), E(b, (.55, .14, .22), (.34, .26, .3)), cut(E(b, (.2, .75, .3), (.3, .2, .28), k=.1)), k=.06, tex=STONE)
        if name == 'rock':
            r.clay(E('#6cb04d', (-.25, .62, -.1), (.3, .12, .26)), E('#7cc05a', (.52, .37, .18), (.18, .06, .16)), k=.05, tex=LEAF, cell=.07)
        else:
            for x, y, z, q in [(-.3, .5, .32, .13), (.15, .4, .5, .09), (.6, .32, .42, .07)]:
                r.ring('#b3a7dc', (x, y, z), q, .03, (-.5, 0, 0), 14, 5, tex=STONE)


def heaps():
    """r 2.5, h 1.8: for jumping into."""
    rng = random.Random(3)
    a = Figure('heap.0', .17, ao=.45)
    a.clay(E('#f4faff', (0, .1, 0), (2.4, 1.6, 2.4)), *[E('#ffffff' if i % 3 else '#dcebfa', (math.cos(q) * t * 2.3, .15 + math.sqrt(max(0, 1 - t * t)) * 1.6, math.sin(q) * t * 2.3), .34 + rng.random() * .4) for i, (q, t) in enumerate((rng.random() * 6.28, .3 + .7 * math.sqrt(rng.random())) for _ in range(18))], k=.12, tex=SNOW)
    for i in range(5):
        a.ball(WHITE, (math.sin(i * 1.26) * 2.75, .2, math.cos(i * 1.26) * 2.75), .26, u=12, v=8, tex=SNOW)
    b = Figure('heap.1', .2, ao=.4)
    b.clay(E('#c25a20', (0, .1, 0), (2.4, 1.75, 2.4)), tex=LEAF)
    for i in range(120):
        q, y = rng.random() * 6.28, rng.random() ** .8; t = math.sqrt(1 - y * y * .97)
        b.slab(AUTUMN[i % 6], (math.cos(q) * t * 2.45, .13 + y * 1.78, math.sin(q) * t * 2.45), scaled(LEAF_OUTLINE, .55 + rng.random() * .35), .02, (-1.57 + math.sin(q) * t * 1.2 + rng.random() * .4, math.cos(q) * t * 1.2, rng.random() * 6), 0, LEAF, split=0)
    c = Figure('heap.2', .1, ao=.6)
    s, d = '#f2c46d', '#dba64c'
    c.lathe(d, (0, 0, 0), [(2.6, 0), (2.4, .18), (2.1, .42), (1.9, .46), (0, .46)], n=30, tex=SNOW).box(s, (0, .9, 0), (2, 1, 2), bevel=.05, tex=SNOW)
    tower = lambda x, z, h, r=.42: (c.lathe(s, (x, 0, z), [(r * 1.12, 0), (r, .2), (r * .92, h), (r * .92, h), (r * 1.1, h + .06), (r * 1.1, h + .16), (r * 1.1, h + .16), (0, h + .16)], n=18, tex=SNOW), c.lathe(d, (x, h + .16, z), [(r * 1.02, 0), (r * .5, .32), (.02, .66)], n=18, tex=SNOW))
    for x, z in [(-1, 1), (1, 1), (-1, -1), (1, -1)]:
        tower(x, z, 1.5)
    tower(0, 0, 2.2, .5)
    for i in range(4):
        for z in (-.98, .98):
            c.box(s, (-.6 + i * .4, 1.47, z), (.24, .2, .18), bevel=.03, tex=SNOW)
    c.lathe('#8a5a34', (0, .42, .94), [(.32, 0), (.32, .5), (.2, .72), (0, .8)], n=14, tex=WOOD)
    for x, z in [(-1, 1.41), (1, 1.41), (0, .5)]:
        c.box('#8a5a34', (x, 1.1 if z > 1 else 1.95, z), (.12, .24, .06), bevel=.03)
    c.tube(WHITE, [(0, 2.9, 0), (0, 3.6, 0)], .025, 6).slab(RED, (.2, 3.42, 0), [(-.2, .14), (.24, 0), (-.2, -.14)], .03, bevel=.008, tex=CLOTH)
    for i in range(9):
        q = i * .698; c.ball(['#fff6ea', '#ff9fb0', '#ffd0a0'][i % 3], (math.sin(q) * 2.12, .45, math.cos(q) * 2.12), (.15, .08, .13), (0, q, 0), 9, 6, gloss=.8)
    e = Figure('heap.3', .18, ao=.45)
    e.clay(E('#b3a7dc', (0, .1, 0), (2.4, 1.6, 2.4)), *[E('#c6bcea', (math.cos(i * 2.4) * 1.5, .5 + i % 3 * .35, math.sin(i * 2.4) * 1.5), .55) for i in range(8)], k=.15, tex=SNOW)
    star = [(math.sin(i * math.pi / 5) * (.3 if i % 2 == 0 else .14), math.cos(i * math.pi / 5) * (.3 if i % 2 == 0 else .14)) for i in range(10)]
    for i in range(24):
        q, y = rng.random() * 6.28, .1 + rng.random() * .85; t = math.sqrt(1 - y * y)
        e.slab(STARS[i % 4], (math.cos(q) * t * 2.55, .18 + y * 1.75, math.sin(q) * t * 2.55), star, .12, (rng.random() * .8 - .4, rng.random() * 6, rng.random()), .02, gloss=.7, glow=.5, split=0)
    # Small covers over an animal.
    f = Figure('cover.1', .13, ao=.35)
    f.clay(E('#c25a20', (0, .1, 0), (.9, 1.25, .9)), tex=LEAF)
    for i in range(46):
        q, y = rng.random() * 6.28, rng.random() ** .8; t = math.sqrt(1 - y * y * .97)
        f.slab(AUTUMN[i % 6], (math.cos(q) * t * .95, .12 + y * 1.3, math.sin(q) * t * .95), scaled(LEAF_OUTLINE, .5), .02, (-1.57 + math.sin(q) * t * 1.2, math.cos(q) * t * 1.2, rng.random() * 6), 0, LEAF, split=0)
    g = Figure('cover.2', .09, ao=.5)
    g.lathe(d, (0, 0, 0), [(1.1, 0), (1, .2), (.86, .5), (.86, .5), (.92, .56), (.92, .7), (.92, .7), (.7, .7)], n=22, tex=SNOW).lathe(s, (0, 0, 0), [(.7, .66), (.64, 1.2), (.64, 1.2), (.72, 1.25), (.72, 1.38), (.72, 1.38), (.45, 1.38), (.02, 1.95)], n=20, tex=SNOW)
    for i in range(7):
        q = i * .9; g.ball(['#fff6ea', '#ff9fb0'][i % 2], (math.sin(q) * .93, .3, math.cos(q) * .93), (.13, .13, .07), (0, q, 0), 9, 6, gloss=.8)


def small():
    """Hundreds of copies stand on an island, so they have few faces. The colour comes from the copy where it is grey."""
    o = dict(ao=.35, reach=.2)
    a = Figure('flower', **o)
    a.tube('#4d9b45', [(0, 0, 0), (0, .38, 0)], .018, 4, tex=LEAF).slab('#5cb04f', (.07, .14, 0), [(-.07, -.03), (0, -.05), (.1, 0), (0, .05), (-.07, .03)], .012, (1.3, 0, .5), 0, LEAF, split=0).slab('#5cb04f', (-.06, .1, .02), [(-.09, 0), (0, -.045), (.07, -.02), (.07, .02), (0, .045)], .012, (1.3, 0, -.5), 0, LEAF, split=0)
    for i in range(6):
        q = i * math.tau / 6; a.ball(G3 if i % 2 else G1, (math.sin(q) * .095, .4, math.cos(q) * .095), (.062, .022, .075), (-.35 * math.cos(q), q, .35 * math.sin(q)), 6, 3)
    a.ball(SUN, (0, .42, 0), (.055, .04, .055), u=6, v=3, tex=CLOTH)
    b = Figure('tulip', **o)
    b.tube('#4d9b45', [(0, 0, 0), (0, .3, 0)], .02, 4, tex=LEAF).lathe(G1, (0, .28, 0), [(.02, 0), (.09, .05), (.1, .13), (.075, .2)], n=8, gloss=.3).lathe(G3, (0, .3, 0), [(.075, .15), (.03, .1)], n=8)
    for s in (-1, 1):
        b.slab('#5cb04f', (s * .05, .13, 0), [(-.035, -.13), (.035, -.13), (.03, .06), (0, .17), (-.03, .06)], .014, (0, 0, -s * .35), 0, LEAF, split=0)
    c = Figure('grass', ao=.5, reach=.2)
    for i in range(6):
        q, h = i * 1.05 + .3, .3 + i % 3 * .08
        c.cone([G2, G1, G3][i % 3], (math.sin(q) * .075, h / 2, math.cos(q) * .075), (.036, h, .02), (math.cos(q) * .32, q * 0, -math.sin(q) * .32), n=4, tex=LEAF, split=0)
    d = Figure('mushroom', **o)
    d.rod(CREAM, (0, .11, 0), (.075, .22, .075), top=.75, n=7, bevel=0, split=0).lathe(RED, (0, .2, 0), [(.05, .02), (.18, 0), (.18, 0), (.17, .1), (.17, .1), (0, .19)], n=10, gloss=.7)
    for x, y, z in [(0, .385, .03), (.12, .31, .07), (-.1, .32, .09), (-.04, .32, -.13)]:
        d.ball(WHITE, (x, y, z), (.036, .02, .036), u=6, v=4)
    e = Figure('gourd', **o)
    for i in range(6):
        q = i * 1.047; e.ball(['#f2801d', '#ff9a2e'][i % 2], (math.sin(q) * .1, .15, math.cos(q) * .1), (.12, .15, .12), u=6, v=4, gloss=.4)
    e.tube('#4d8a3b', [(0, .27, 0), (.02, .37, 0), (.06, .41, 0)], .026, 5, end=.018, tex=LEAF)
    f = Figure('shell', **o)
    for i in range(5):
        q = (i - 2) * .42; f.ball(['#ff9fb0', '#fff0e6'][i % 2], (math.sin(q) * .1, .06, math.cos(q) * .1 - .06), (.04, .045, .12), (0, q, 0), 7, 5, gloss=.8)
    g = Figure('starfish', **o)
    for i in range(5):
        q = i * 1.257; g.cone('#ff7f5c', (math.sin(q) * .11, .045, math.cos(q) * .11), (.065, .22, .04), (1.57, 0, -q), n=6, split=0)
    g.ball('#ff9a78', (0, .05, 0), (.08, .04, .08), u=8, v=5)
    h = Figure('moonbell', **o)
    h.tube('#2c8f8a', [(0, 0, 0), (.02, .28, 0), (.1, .42, 0), (.17, .38, 0)], .016, 4, tex=LEAF).lathe(G1, (.17, .2, 0), [(.1, 0), (.085, .06), (.05, .15), (0, .18)], n=8, glow=.6).ball('#fff6d0', (.17, .2, 0), .035, u=6, v=4, glow=1)
    h.slab('#35a79c', (-.04, .12, 0), [(-.03, -.12), (.03, -.12), (0, .14)], .012, (0, 0, .4), 0, LEAF, split=0)
    # A little sprout: the first thing out of wet ground.
    s = Figure('sprout', **o)
    s.tube('#6cc04f', [(0, 0, 0), (.01, .13, 0)], .014, 4, tex=LEAF)
    for k in (-1, 1):
        s.ball('#8bdc5e', (k * .06, .15, 0), (.065, .014, .035), (0, 0, k * .5), 7, 4, tex=LEAF)


MAKERS = [trees, rocks, heaps, small]
