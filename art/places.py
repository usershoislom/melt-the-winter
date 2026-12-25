"""Buildings, camps, the boat and what can be bought for the island. Front looks along +z. A name with a dot at the end is a moving part."""
import math
from shapes import *
from heroes import INK, RED, SUN, BLUE, WHITE, GOLD, LEAFG, WOODC, WOODD, CREAM, FOX
from things import AUTUMN, LEAF_OUTLINE, STEEL, STEELD, FORWARD, scaled
from nature import STARS

WALL, ROOF, STONEC, STONED, GLASS = '#fff0d2', '#e2503c', '#a9b4bf', '#8d99a6', '#8fd8f5'
at = lambda i, n, r, s=0: (math.sin(i * math.tau / n + s) * r, math.cos(i * math.tau / n + s) * r)
star = lambda r, k=.45: [(math.sin(i * math.pi / 5) * (r if i % 2 == 0 else r * k), math.cos(i * math.pi / 5) * (r if i % 2 == 0 else r * k)) for i in range(10)]


def door(f, x, z, w, h, c=WOODC, y=0, rot=0):
    f.box(CREAM, (x, y + h / 2, z), (w * 1.22, h * 1.1, .07), (0, rot, 0), .02)
    for i in range(4):
        f.box([c, '#a86a3c'][i % 2] if c == WOODC else c, (x + (i - 1.5) * w / 4, y + h * .49, z + .04), (w / 4.2, h * .96, .06), (0, rot, 0), .012, WOOD)
    f.ball(GOLD, (x + w * .32, y + h * .46, z + .1), .045, u=9, v=6, tex=METAL)


def window(f, x, y, z, w, h, rot=0):
    f.box(CREAM, (x, y, z), (w * 1.28, h * 1.28, .07), (0, rot, 0), .02).box('#ffe9a0', (x, y, z + .025), (w, h, .06), (0, rot, 0), .01, gloss=.9, glow=.45).box(CREAM, (x, y, z + .05), (.04, h, .05), bevel=.008).box(CREAM, (x, y, z + .05), (w, .04, .05), bevel=.008).box(CREAM, (x, y - h * .7, z + .06), (w * 1.4, .07, .16), bevel=.015)


def tiles(f, half, low, high, depth, colors, z=0, rows=6, cols=7):
    """A gable roof of rounded tiles."""
    for s in (-1, 1):
        L = math.hypot(half, high - low); a = math.atan2(high - low, half)
        for r in range(rows):
            t = (r + .5) / rows
            for c in range(cols):
                f.box(colors[(r * 3 + c * 5) % len(colors)], (s * half * (1 - t), low + (high - low) * t + .05, z + (c - (cols - 1) / 2) * depth / cols), (L / rows * 1.3, .07, depth / cols * .97), (0, 0, -s * (a - .09)), .02, STONE, split=0, seg=1)
    f.rod(colors[0], (0, high + .06, z), (.09, depth * 1.02, .09), FORWARD, n=10, tex=STONE)


def winter():
    h = Figure('house', .05, ao=.6)
    h.box('#b9a58d', (0, .12, 0), (2.5, .3, 2.1), bevel=.05, tex=STONE).slab(WALL, (0, 0, 0), [(-1.12, .2), (1.12, .2), (1.12, 1.62), (0, 2.62), (-1.12, 1.62)], 1.86, bevel=.02, tex=STONE)
    for x in (-1.1, 1.1):
        for z in (-.92, .92):
            h.box(WOODC, (x, .92, z), (.13, 1.46, .13), bevel=.02, tex=WOOD)
    h.box(WOODC, (0, 1.6, .945), (2.3, .11, .08), bevel=.02, tex=WOOD)
    tiles(h, 1.42, 1.42, 2.78, 2.3, ['#e2503c', '#d4452f', '#ec6048'])
    door(h, 0, .95, .52, 1.05, y=.18); window(h, -.74, 1.02, .94, .36, .4); window(h, .74, 1.02, .94, .36, .4)
    h.rod(CREAM, (0, 2.02, .95), (.24, .08, .24), FORWARD, n=18).rod('#ffe9a0', (0, 2.02, .98), (.17, .08, .17), FORWARD, n=16, glow=.45, gloss=.9)
    for i in range(12):
        h.box(['#b4684a', '#a85b40'][i % 2], (.66 + (i % 2 - .5) * .19, 2.25 + (i // 2) * .15, -.35), (.18, .14, .36), bevel=.02, tex=STONE, split=0, seg=1)
    h.box(CREAM, (.66, 3.16, -.35), (.46, .09, .46), bevel=.02)
    for x in (-.74, .74):
        h.box(WOODC, (x, .68, 1.06), (.52, .13, .17), bevel=.02, tex=WOOD)
        for i in range(4):
            h.ball([RED, SUN, '#ff9fc0', WHITE][i], (x + (i - 1.5) * .12, .8 + i % 2 * .03, 1.08), .065, u=8, v=5)
    h.box(STONEC, (0, .1, 1.2), (.8, .14, .42), bevel=.04, tex=STONE)
    m = Figure('mill', .05, ao=.6)
    m.lathe(WALL, (0, 0, 0), [(1.18, .3), (1.05, 1), (.88, 2.1), (.8, 3)], n=26, tex=STONE).lathe(STONEC, (0, 0, 0), [(1.3, 0), (1.3, 0), (1.24, .34), (1.24, .34), (1.1, .4)], n=26, tex=STONE)
    for i in range(20):
        x, z = at(i, 20, 1.24); m.ball([STONEC, STONED][i % 2], (x, .1 + (i % 3) * .1, z), (.17, .1, .1), (0, i * math.tau / 20, 0), 8, 5, tex=STONE)
    m.ring(WOODC, (0, 2.98, 0), .84, .07, (1.57, 0, 0), 26, 6, tex=WOOD)
    m.lathe('#3a7be0', (0, 3, 0), [(1.04, -.04), (1.0, .06), (.72, .5), (.34, .92), (.04, 1.16)], n=26, tex=STONE, gloss=.3).ball(GOLD, (0, 4.2, 0), .1, tex=METAL)
    for i in range(3):
        m.ring('#2f69c4', (0, 3.18 + i * .27, 0), .92 - i * .23, .03, (1.57, 0, 0), 24, 5)
    door(m, 0, 1.08, .52, 1.05, y=.12); window(m, 0, 1.92, .9, .3, .34)
    for q in (1.4, -1.4):
        m.ball('#ffe9a0', (math.sin(q) * .97, 1.6, math.cos(q) * .97), (.17, .2, .1), (0, q, 0), glow=.45, gloss=.9)
    s = Figure('mill.spin', .05, ground=False, ao=.4)
    s.rod(WOODD, (0, 0, -.1), (.11, .5, .11), FORWARD, n=12, tex=WOOD).ball(GOLD, (0, 0, .17), .13, tex=METAL)
    for i in range(4):
        q = i * math.pi / 2; c, d = math.cos(q), math.sin(q); P = lambda x, y: (c * x + d * y, -d * x + c * y, .05)
        s.box(WOODC, P(0, .92), (.09, 1.7, .08), (0, 0, -q), .015, WOOD)
        for j in range(7):
            s.box(WOODC, P(.23, .42 + j * .21), (.46, .035, .04), (0, 0, -q), .008, WOOD, split=0)
        s.box(WOODC, P(.46, 1.05), (.045, 1.34, .05), (0, 0, -q), .01, WOOD).slab(['#ffffff', '#ffe3df'][i % 2], P(.25, 1.05)[:2] + (.02,), [(-.2, -.63), (.2, -.63), (.2, .63), (-.2, .63)], .025, (0, 0, -q), .005, CLOTH, split=.3)
    l = Figure('light', .05, ao=.6)
    l.clay(E(STONEC, (0, 0, 0), (1.35, .3, 1.3)), *[E([STONEC, STONED][i % 2], (at(i, 9, 1.05)[0], .1, at(i, 9, 1.05)[1]), (.34, .28, .3)) for i in range(9)], k=.08, tex=STONE, cell=.09)
    for i in range(6):
        y0, y1 = .2 + i * .58, .2 + (i + 1) * .58; w = lambda y: .95 - y * .095
        l.lathe([WHITE, RED][i % 2], (0, 0, 0), [(w(y0), y0), (w(y0), y0), (w(y1), y1), (w(y1), y1)], n=26, tex=STONE, gloss=.35)
    l.rod(INK, (0, 3.72, 0), (.84, .1, .84), n=24, bevel=.02).rod(CREAM, (0, 3.82, 0), (.5, .12, .5), n=20)
    for i in range(12):
        x, z = at(i, 12, .78); l.tube(INK, [(x, 3.75, z), (x, 4.08, z)], .02, 4)
    l.ring(INK, (0, 4.08, 0), .78, .025, (1.57, 0, 0), 28, 5)
    for i in range(6):
        x, z = at(i, 6, .47); l.tube(INK, [(x, 3.8, z), (x, 4.62, z)], .025, 5)
    l.ball('#ffe27a', (0, 4.22, 0), .33, glow=1).lathe(RED, (0, 4.6, 0), [(.62, 0), (.6, .06), (.36, .36), (.1, .52), (0, .54)], n=24, gloss=.6).ball(GOLD, (0, 5.2, 0), .09, tex=METAL)
    door(l, 0, .93, .46, .95, y=.12)
    for y, r in [(1.75, .82), (2.75, .73)]:
        l.rod(CREAM, (0, y, r - .03), (.19, .1, .19), FORWARD, n=16).rod('#ffe9a0', (0, y, r + .01), (.13, .1, .13), FORWARD, n=14, glow=.45)


def autumn():
    b = Figure('barn', .05, ao=.6)
    out = [(-1.2, 0), (1.2, 0), (1.2, 1.55), (.82, 2.28), (0, 2.72), (-.82, 2.28), (-1.2, 1.55)]
    b.slab('#c93a2b', (0, .05, 0), out, 2.0, bevel=.02, tex=WOOD)
    for i in range(11):
        x = (i - 5) * .22; b.box(['#d34434', '#bd3425'][i % 2], (x, .8 if abs(x) < 1.15 else .75, 1.01), (.2, 1.55, .05), bevel=.01, tex=WOOD)
    b.slab(['#c93a2b'][0], (0, .05, 1.02), [(-1.17, 1.5), (1.17, 1.5), (.8, 2.25), (0, 2.68), (-.8, 2.25)], .05, bevel=.01, tex=WOOD)
    for s in (-1, 1):
        for (x0, y0), (x1, y1) in [((1.36, 1.42), (.88, 2.36)), ((.92, 2.32), (0, 2.84))]:
            L, a = math.hypot(x1 - x0, y1 - y0), math.atan2(y1 - y0, x0 - x1)
            for r in range(4):
                t = (r + .5) / 4; b.box(['#6b4a3a', '#7a5645'][r % 2], (s * (x0 + (x1 - x0) * t), y0 + (y1 - y0) * t + .05, 0), (L / 4 * 1.2, .08, 2.34), (0, 0, -s * a), .02, WOOD, split=.6)
            b.box(WHITE, (s * (x0 + x1) / 2, (y0 + y1) / 2 + .03, 1.09), (L * 1.04, .1, .07), (0, 0, -s * a), .02)
    b.box(WHITE, (0, .72, 1.05), (1.24, 1.44, .06), bevel=.02).box('#a92d20', (-.29, .7, 1.09), (.55, 1.3, .06), bevel=.015, tex=WOOD).box('#a92d20', (.29, .7, 1.09), (.55, 1.3, .06), bevel=.015, tex=WOOD)
    for s in (-1, 1):
        for a in (-.4, .4):
            b.box(WHITE, (s * .29, .7, 1.13), (.07, 1.32, .035), (0, 0, a), .01)
        b.box(WHITE, (s * .29, 1.32, 1.13), (.55, .07, .04), bevel=.01).box(WHITE, (s * .29, .08, 1.13), (.55, .07, .04), bevel=.01)
    window(b, 0, 2.04, 1.07, .4, .4)
    for y, z, x in [(.36, .55, 1.72), (.36, -.32, 1.72), (1.0, .1, 1.72)]:
        b.rod('#e9b949', (x, y, z), (.42, .72, .42), (0, 0, 1.57), n=20, bevel=.05, tex=WOOD)
        for k in (-.2, .2):
            b.ring('#b8862e', (x + k, y, z), .42, .018, (0, 1.57, 0), 20, 5)
        for k in (.12, .24, .33):
            b.ring('#cf9f3a', (x + .355, y, z), k, .02, (0, 1.57, 0), 16, 4, tex=WOOD)
    b.tube(INK, [(0, 2.85, -.5), (0, 3.25, -.5)], .02, 5).slab(INK, (0, 3.3, -.5), [(-.3, 0), (-.1, -.05), (.1, -.05), (.28, .14), (.16, .1), (.12, .22), (.04, .1), (-.12, .08), (-.32, .2)], .03, bevel=.005)
    c = Figure('carousel', .05, ao=.5)
    c.lathe(RED, (0, 0, 0), [(1.8, 0), (1.8, 0), (1.78, .2), (1.78, .2), (1.6, .24)], n=36, gloss=.5).rod('#ffe3b0', (0, .24, 0), (1.62, .1, 1.62), n=32, tex=WOOD).ring(GOLD, (0, .12, 0), 1.79, .035, (1.57, 0, 0), 40, 6, tex=METAL)
    for i in range(16):
        x, z = at(i, 16, 1.8); c.ball('#ffe9a0', (x, .13, z), .055, u=8, v=5, glow=1)
    s = Figure('carousel.spin', .05, ground=False, ao=.5)
    s.lathe(GOLD, (0, .28, 0), [(.42, 0), (.34, .1), (.2, .22), (.2, 1.9), (.32, 2.1)], n=18, tex=METAL)
    for i in range(6):
        x, z = at(i, 6, .22, .3); s.box([RED, BLUE][i % 2], (x, 1.3, z), (.14, .9, .03), (0, i * math.tau / 6 + .3, 0), .01, gloss=.7)
    for i in range(12):
        q = (i + .5) * math.tau / 12
        s.sheet([WHITE, BLUE][i % 2], [[(math.sin(q + e * .2618) * r * (1 + .03 * (1 - e * e)), y, math.cos(q + e * .2618) * r * (1 + .03 * (1 - e * e))) for e in (-1, 0, 1)] for r, y in catmull([(1.92, 2.46), (1.4, 2.72), (.8, 3.02), (.3, 3.36), (.03, 3.56)], 2)])
        x, z = math.sin(q) * 1.88, math.cos(q) * 1.88
        s.ball([RED, SUN][i % 2], (x, 2.4, z), (.24, .17, .05), (0, q, 0), 10, 6, tex=CLOTH).ball('#ffe9a0', (x, 2.56, z), .055, u=8, v=5, glow=1)
    s.ring(GOLD, (0, 2.55, 0), 1.86, .05, (1.57, 0, 0), 36, 6, tex=METAL).ball(RED, (0, 3.56, 0), .15, gloss=.9).cone(SUN, (0, 3.78, 0), (.05, .3, .05), n=8)
    for i, (col, mane) in enumerate([('#ffb3c4', '#ff6f91'), ('#ffd968', '#f08a1f'), ('#a9dd8a', '#3f9a43'), ('#ffffff', '#6aa6f0')]):
        q = i * math.pi / 2; y = 1.0 + (i % 2) * .22; P = lambda f, h, w=0: (math.sin(q) * 1.18 + math.cos(q) * f + math.sin(q) * w, y + h, math.cos(q) * 1.18 - math.sin(q) * f + math.cos(q) * w)
        s.clay(R(col, P(-.24, 0), P(.24, .02), .19, .18), R(col, P(.26, .08), P(.42, .42), .13, .1), R(col, P(.42, .42), P(.62, .3), .11, .075), *[R(col, P(f, -.08, w), P(f + b, -.42, w), .065, .045) for f, w, b in [(.24, .09, .16), (.24, -.09, .05), (-.24, .09, -.14), (-.24, -.09, -.04)]],
               *[E(mane, P(.22 + j * .055, .24 + j * .1), .075) for j in range(4)], R(mane, P(-.4, .06), P(-.55, -.22), .07, .03), k=.05, tex=PLAIN, gloss=.6, cell=.055)
        s.tube(GOLD, [(math.sin(q) * 1.18, .3, math.cos(q) * 1.18), (math.sin(q) * 1.18, 2.5, math.cos(q) * 1.18)], .03, 7, tex=METAL).ball(RED, P(-.02, .17), (.15, .07, .15), u=10, v=6, tex=CLOTH)
        for w in (-1, 1):
            s.ball(INK, P(.46, .44, w * .09), .024, u=6, v=5, gloss=1)
    g = Figure('balloon', .06)
    g.rod(WOODC, (0, .07, 0), (1.12, .14, 1.12), n=24, tex=WOOD).ring('#fff', (0, .15, 0), .8, .04, (1.57, 0, 0), 28, 5).tube(WHITE, [(1, .1, 0), (1, 1.2, 0)], .035, 6).slab(RED, (1.22, 1.05, 0), [(-.2, .14), (.24, 0), (-.2, -.14)], .04, bevel=.01, tex=CLOTH)
    for i in range(4):
        x, z = at(i, 4, .95, .785); g.ball('#c9a06a', (x, .22, z), (.13, .15, .13), u=10, v=7, tex=CLOTH)
    f = Figure('balloon.fly', .05, ground=False, ao=.5)
    for i in range(6):
        f.box(['#c98b4a', '#b47838'][i % 2], (0, .28 + i * .09, 0), (.8 + i * .012, .1, .8 + i * .012), bevel=.035, tex=WOOD)
    f.ring('#8a5426', (0, .84, 0), (.5, .5, 1), .055, (1.57, 0, .785), 4, 7, tex=CLOTH)
    for x in (-1, 1):
        for z in (-1, 1):
            f.tube(WOODD, [(x * .38, .82, z * .38), (x * .5, 1.75, z * .5)], .018, 4)
        f.ball('#d9a86a', (x * .43, .5, .15), (.09, .13, .1), u=8, v=6, tex=CLOTH)
    f.rod(STEELD, (0, 1.42, 0), (.09, .16, .09), n=12, tex=METAL).cone('#ff9a2e', (0, 1.62, 0), (.09, .28, .09), n=10, glow=1)
    p = Figure('balloon.top', .05, ground=False, ao=.25)
    cols = [RED, SUN, WHITE, BLUE, SUN]
    for i in range(10):
        q = (i + .5) * math.tau / 10
        prof = [(.42, 1.5), (.62, 1.75), (1.1, 2.25), (1.44, 2.9), (1.42, 3.5), (1.05, 4.15), (.5, 4.5), (.03, 4.6)]
        p.sheet(cols[i % 5], [[(math.sin(q + e * .3142) * r * (1.05 - .05 * e * e), y, math.cos(q + e * .3142) * r * (1.05 - .05 * e * e)) for e in (-1, -.5, 0, .5, 1)] for r, y in catmull(prof, 3)], gloss=.35, glow=.06)
    p.ring(RED, (0, 1.52, 0), .43, .06, (1.57, 0, 0), 24, 6, tex=CLOTH).slab(WHITE, (0, 3.15, 1.52), star(.34), .05, bevel=.012, tex=CLOTH)


def sand():
    a = Figure('pyramid', .06, ao=.6)
    for i in range(6):
        w, n = 3.05 - i * .5, 6 - i
        a.box('#d9a548', (0, .22 + i * .44, 0), (w - .06, .42, w - .06), bevel=.03, tex=STONE)
        for s in range(4):
            q = s * math.pi / 2
            for j in range(n):
                x = (j - (n - 1) / 2) * w / n; z = w / 2 - .02
                if i < 2 and s == 0 and abs(x) < .55:
                    continue
                a.box(['#f3c566', '#ecbb58', '#f8d07a'][(i + j + s) % 3], (math.cos(q) * x + math.sin(q) * z, .22 + i * .44, -math.sin(q) * x + math.cos(q) * z), (w / n * .96, .41, .12), (0, q, 0), .035, STONE, split=0, seg=1)
    a.gem(GOLD, (0, 2.85, 0), (.38, .42, .38), (0, .785, 0), n=4, waist=.02, glow=.4)
    a.box('#c98f3a', (0, .55, 1.56), (1.02, 1.12, .3), bevel=.04, tex=STONE).box(INK, (0, .46, 1.71), (.6, .92, .03), bevel=.01).box(BLUE, (0, 1.16, 1.6), (1.3, .2, .4), bevel=.04, gloss=.5).slab(SUN, (0, 1.17, 1.81), star(.13), .03, bevel=.006, tex=METAL)
    for x in (-.66, .66):
        a.lathe('#ffe2a0', (x, 0, 1.95), [(.17, 0), (.17, .08), (.1, .14), (.1, .9), (.16, 1), (.16, 1.08), (0, 1.08)], n=14, tex=STONE).cone('#ff9a2e', (x, 1.24, 1.95), (.1, .32, .1), n=10, glow=1).cone('#ffe27a', (x, 1.2, 1.95), (.055, .2, .055), n=8, glow=1)
    b = Figure('fountain', .05, ao=.6)
    b.lathe('#fff6e4', (0, 0, 0), [(1.72, 0), (1.72, 0), (1.62, .1), (1.6, .5), (1.72, .56), (1.72, .68), (1.72, .68), (1.46, .68), (1.46, .68), (1.44, .5)], n=36, tex=STONE).rod('#3cc0e4', (0, .5, 0), (1.46, .16, 1.46), n=32, gloss=1, glow=.12)
    for i in range(12):
        x, z = at(i, 12, 1.62); b.box([BLUE, SUN][i % 2], (x, .3, z), (.3, .22, .04), (0, i * math.tau / 12, 0), .02, gloss=.8)
    b.lathe('#fff6e4', (0, .4, 0), [(.42, 0), (.26, .2), (.18, .5), (.24, .9), (.4, 1.08), (.78, 1.28), (.8, 1.36), (.8, 1.36), (.7, 1.36), (.66, 1.3)], n=28, tex=STONE).rod('#3cc0e4', (0, 1.72, 0), (.68, .06, .68), n=24, gloss=1, glow=.12).lathe('#fff6e4', (0, 1.7, 0), [(.12, 0), (.08, .3), (.14, .42), (.06, .5), (0, .5)], n=14, tex=STONE)
    s = Figure('fountain.spin', .05, ground=False, ao=0)
    s.clay(R('#c9f3ff', (0, 2.15, 0), (0, 2.75, 0), .11, .07), *[E('#e9fbff', (math.sin(i * 2.1) * .1, 2.75 + i * .04, math.cos(i * 2.1) * .1), .09) for i in range(4)], k=.05, tex=PLAIN, gloss=1, cell=.045)
    for i in range(8):
        q = i * math.tau / 8; P = lambda r, y: (math.sin(q) * r, y, math.cos(q) * r)
        s.tube('#a9ecfb', [P(.05, 2.5), P(.3, 2.75), P(.6, 2.45), P(.72, 1.75)], .035, 6, end=.06, gloss=1, glow=.2)
        s.tube('#8fe0f6', [P(.76, 1.72), P(1, 1.65), P(1.16, 1.2), P(1.2, .6)], .05, 6, end=.075, gloss=1, glow=.2).ball('#e9fbff', P(1.2, .6), (.13, .05, .13), u=8, v=5, glow=.2)
    d = Figure('digger', .06)
    d.rod('#d9c08a', (0, .07, 0), (1.55, .14, 1.55), n=28, tex=SNOW).tube(WHITE, [(1.32, .1, 0), (1.32, 1.4, 0)], .035, 6).slab(SUN, (1.54, 1.22, 0), [(-.2, .14), (.24, 0), (-.2, -.14)], .04, bevel=.01, tex=CLOTH)
    for i in range(3):
        x, z = at(i, 3, 1.25, 2.6); d.cone('#ff8a1f', (x, .36, z), (.16, .46, .16), n=12).ring(WHITE, (x, .36, z), .1, .025, (1.57, 0, 0), 12, 5).box('#ff8a1f', (x, .16, z), (.4, .05, .4), bevel=.01)
    f = Figure('digger.fly', .05, ground=False, ao=.6)
    f.box(SUN, (0, .82, -.32), (1.05, .5, 1.1), bevel=.1, gloss=.8).box('#e9a91c', (0, .6, .1), (.95, .16, 1.7), bevel=.05, gloss=.6).box(INK, (0, .9, -.9), (.8, .34, .06), bevel=.02)
    for i in range(5):
        f.box('#5a6472', (0, .78 + i * .06, -.935), (.7, .025, .02), bevel=.004)
    f.box(SUN, (0, 1.14, .05), (.84, .14, .78), bevel=.03, gloss=.8).box(GLASS, (0, 1.5, .05), (.76, .62, .7), bevel=.05, gloss=1, glow=.12).box(RED, (0, 1.86, .03), (.94, .12, .9), bevel=.05, gloss=.8)
    for x in (-.4, .4):
        for z in (-.31, .41):
            f.box(SUN, (x, 1.5, z), (.07, .66, .07), bevel=.015, gloss=.8)
    f.tube(STEELD, [(.36, 1.05, -.6), (.36, 1.55, -.6), (.36, 1.65, -.68)], .055, 8, tex=METAL).ball('#ffb01f', (0, 1.98, .05), (.1, .09, .1), glow=.9)
    for x in (-.6, .6):
        for z, r in [(.52, .36), (-.6, .43)]:
            f.lathe('#39404f', (x - .13 * (1 if x > 0 else -1), r, z), [(r * .5, 0), (r * .9, 0), (r, .05), (r, .22), (r * .9, .27), (r * .5, .27)], (0, 0, -1.57 if x > 0 else 1.57), 20, tex=CLOTH).rod(WHITE, (x + (.1 if x > 0 else -.1), r, z), (r * .52, .1, r * .52), (0, 0, 1.57), n=16, gloss=.6).ball(RED, (x + (.17 if x > 0 else -.17), r, z), (.05, .09, .09), gloss=.8)
            for i in range(10):
                q = i * math.tau / 10; f.box('#2a303c', (x, r + math.cos(q) * r, z + math.sin(q) * r), (.29, .07, .1), (q, 0, 0), .015, split=0, seg=1)
        f.tube('#e09a1e', [(x * .68, .85, .5), (x * .68, .95, .95), (x * .68, .62, 1.3)], .065, 8, gloss=.6).ball('#ffe9a0', (x * .62, .98, .78), (.09, .09, .06), glow=.8)
    f.lathe(STEELD, (-.66, .46, 1.38), [(.38, 0), (.38, 0), (.38, 1.32), (.38, 1.32)], (0, 0, -1.57), 18, tex=METAL).box(STEELD, (0, .3, 1.62), (1.32, .07, .42), (.3, 0, 0), .02, METAL)
    f.ball('#ffd98a', (0, .72, 1.42), (.55, .22, .28), tex=SNOW)
    for i in range(6):
        f.box(STEEL, ((i - 2.5) * .22, .21, 1.86), (.1, .06, .16), (.3, 0, 0), .015, METAL)


def moon():
    a = Figure('rocket', .05, ao=.5)
    a.lathe(WHITE, (0, 0, 0), [(.5, .62), (.72, .9), (.84, 1.6), (.78, 2.4), (.6, 3)], n=28, gloss=.8).lathe(RED, (0, 0, 0), [(.61, 2.96), (.61, 2.96), (.42, 3.55), (.12, 4.05), (0, 4.12)], n=28, gloss=.8).lathe(STEELD, (0, 0, 0), [(.62, .12), (.6, .2), (.42, .66)], n=22, tex=METAL)
    a.ring(RED, (0, 1.12, 0), .79, .06, (1.57, 0, 0), 28, 6, gloss=.8).ring(SUN, (0, 2.96, 0), .62, .045, (1.57, 0, 0), 28, 6, tex=METAL).rod('#8478b8', (0, .06, 0), (1.35, .12, 1.35), n=26, tex=STONE)
    a.ring(SUN, (0, 2.2, .76), .3, .06, (-.08, 0, 0), 24, 8, tex=METAL).ball(GLASS, (0, 2.2, .73), (.27, .27, .1), gloss=1, glow=.2)
    a.ring(STEEL, (.62, 1.62, .5), .15, .035, (0, .9, 0), 18, 6, tex=METAL).ball(GLASS, (.6, 1.62, .48), (.12, .13, .12), gloss=1, glow=.2)
    for i in range(3):
        q = i * math.tau / 3 + .5
        a.slab(RED, (math.sin(q) * .98, .72, math.cos(q) * .98), [(-.34, .5), (-.3, -.1), (.12, -.66), (.36, -.66), (.3, -.1), (0, .35)], .13, (0, q - 1.5708, 0), .04, gloss=.8)
    for i in range(14):
        x, z = at(i, 14, .82); a.ball(STEEL, (x, 1.32, z), .028, u=6, v=4, tex=METAL)
    for i in range(6):
        a.box(STEEL, (-.96, .2 + i * .24, .74 - i * .05), (.34, .04, .05), (0, -.9, 0), .01, METAL)
    b = Figure('dish', .05, ao=.6)
    b.lathe('#cfc8ee', (0, 0, 0), [(1.3, 0), (1.3, 0), (1.22, .5), (1.1, .78), (1.1, .78), (0, .84)], n=28, tex=STONE).lathe(WHITE, (0, .8, 0), [(.55, 0), (.4, .15), (.3, .6), (.34, 1.15)], n=18, gloss=.6).ring(SUN, (0, .5, 0), 1.23, .04, (1.57, 0, 0), 32, 5, glow=.3)
    b.box(INK, (0, .36, 1.2), (.56, .66, .14), (-.08, 0, 0), .03)
    for i in range(6):
        b.ball(STARS[i % 4], ((i % 3 - 1) * .15, .5 - i // 3 * .17, 1.28), .045, u=8, v=5, glow=.9)
    for q in (1.6, -1.6, 3.1):
        b.ball('#ffe9a0', (math.sin(q) * 1.2, .45, math.cos(q) * 1.2), (.18, .16, .08), (0, q, 0), glow=.5)
    s = Figure('dish.spin', .05, ground=False, ao=.4)
    s.lathe('#b79cff', (0, -.1, 0), [(.42, 0), (.46, .1), (.4, .34), (.2, .42)], n=20, gloss=.6)
    tip = (-1.05, 0, 0); s.lathe(WHITE, (0, .5, .15), [(.1, 0), (.7, .08), (1.2, .34), (1.5, .72), (1.52, .74), (1.5, .77), (1.18, .42), (.68, .16), (0, .1)], (.85, 0, 0), 32, gloss=.6)
    for r, h in [(.7, .17), (1.2, .45)]:
        s.ring('#cfc8ee', (0, .5 + h * math.cos(.85), .15 + h * math.sin(.85)), r, .025, (1.57 + .85, 0, 0), 30, 5)
    D = (0, math.cos(.85), math.sin(.85)); T = (0, .5 + D[1] * 1.35, .15 + D[2] * 1.35)
    for i in range(3):
        q = i * math.tau / 3; px, pz = math.sin(q) * 1.2, math.cos(q) * 1.2
        s.tube(STEELD, [(px, .5 + .4 * D[1] - pz * D[2], .15 + .4 * D[2] + pz * D[1]), T], .025, 5, tex=METAL)
    s.ball(RED, T, .17, gloss=.9, glow=.35)
    u = Figure('ufo', .06)
    u.rod('#6e639f', (0, .07, 0), (1.6, .14, 1.6), n=30, tex=STONE).ring(SUN, (0, .15, 0), 1.3, .05, (1.57, 0, 0), 34, 5, glow=.6).ring(SUN, (0, .15, 0), .55, .05, (1.57, 0, 0), 24, 5, glow=.6)
    for i in range(8):
        x, z = at(i, 8, 1.48); u.ball(STARS[i % 4], (x, .2, z), .08, u=8, v=6, glow=1)
    f = Figure('ufo.fly', .055, ground=False, ao=.45)
    f.lathe('#dfe3f5', (0, .7, 0), [(0, -.36), (.5, -.34), (1.1, -.16), (1.5, 0), (1.1, .16), (.7, .27)], n=36, gloss=.85).ring('#ff8fc4', (0, .7, 0), 1.5, .07, (1.57, 0, 0), 40, 7, gloss=.9).rod(INK, (0, .38, 0), (.42, .1, .42), n=20)
    f.ring(STEEL, (0, .97, 0), .72, .07, (1.57, 0, 0), 28, 6, tex=METAL)
    f.clay(E('#7fdc6a', (0, 1.12, .02), (.3, .34, .28)), E('#7fdc6a', (0, .9, 0), (.24, .25, .2)), *[R('#7fdc6a', (x * .12, 1.4, 0), (x * .2, 1.6, 0), .03, .03) for x in (-1, 1)], *[E('#ffe27a', (x * .21, 1.66, 0), .06, k=.01) for x in (-1, 1)], P('#c9f5b4', (0, 1.0, .2), (.2, .16, .14), .4), k=.05, tex=PLAIN, gloss=.6)
    f.eyes(1.16, .255, .12, .055).smile(1.03, .29, .06, .012, .6)
    for i in range(10):
        x, z = at(i, 10, 1.2); f.ball(STARS[i % 4], (x, .84, z), (.11, .06, .11), u=9, v=6, glow=1)


def tent(f, c, d):
    f.lathe(c, (-2.9, 0, -1.2), [(1.28, 0), (1.2, .25), (.74, 1.05), (.2, 1.85), (.05, 2.05)], n=24, tex=CLOTH, gloss=.15)
    for i in range(6):
        q = i * math.tau / 6 + .5; f.tube(d, [(-2.9 + math.sin(q) * r, y, -1.2 + math.cos(q) * r) for r, y in [(1.3, .02), (1.22, .25), (.76, 1.05), (.22, 1.85), (.05, 2.06)]], .045, 5, tex=CLOTH)
    f.slab(INK, (-2.9, .48, -.12), [(-.42, -.48), (.42, -.48), (.2, .28), (0, .5), (-.2, .28)], .05, (-.47, 0, 0), .01).ball(SUN, (-2.9, 2.12, -1.2), .11, gloss=.8, tex=METAL)
    for s in (-1, 1):
        f.slab(d, (-2.9 + s * .42, .45, -.07), [(-.12, -.45), (.14, -.45), (.05, .15), (-.08, .4)], .05, (-.4, s * .3, 0), .01, CLOTH)
    f.box('#ffd9a0', (-2.9, .03, .25), (.8, .05, .5), bevel=.015, tex=CLOTH)


def fire(f):
    for i in range(9):
        x, z = at(i, 9, .72); f.ball([STONEC, STONED, '#b9b0a4'][i % 3], (x, .12, z), (.2, .15, .17), (0, i * 1.1, 0), 10, 7, tex=STONE)
    f.rod('#4a4038', (0, .05, 0), (.62, .08, .62), n=18, tex=SNOW)
    for i in range(4):
        q = i * .785 + .2; f.tube(WOODD, [(math.sin(q) * .5, .1, math.cos(q) * .5), (0, .3, 0), (-math.sin(q) * .42, .22, -math.cos(q) * .42)], .08, 8, tex=WOOD)
    for q in (2.4, -2.5):   # logs to sit on
        x, z = math.sin(q) * 1.65, math.cos(q) * 1.65 - .1
        f.rod(WOODC, (x, .2, z), (.2, 1.05, .2), (0, q, 1.57), n=14, bevel=.03, tex=WOOD)
        for e in (-1, 1):
            f.rod('#f0d0a0', (x + math.cos(q) * e * .53, .2, z - math.sin(q) * e * .53), (.165, .03, .165), (0, q, 1.57), n=14, bevel=0, tex=WOOD)


def camps():
    a = Figure('camp.0', .06, ao=.6); tent(a, RED, '#ffd9a0'); fire(a)
    a.lathe(WOODC, (2.8, 0, -1), [(.84, 0), (.84, 0), (.98, .3), (1.02, .6), (.96, .95), (.9, 1.14), (.9, 1.14), (.8, 1.14), (.8, 1.14), (.8, 1.0)], n=30, tex=WOOD).rod('#4cc7e6', (2.8, 1.0, -1), (.82, .1, .82), n=26, gloss=1, glow=.12)
    for y, r in [(.22, .96), (.9, .98)]:
        a.ring(STEELD, (2.8, y, -1), r, .045, (1.57, 0, 0), 32, 6, tex=METAL)
    for i in range(16):
        x, z = at(i, 16, 1); a.tube('#74492a', [(2.8 + x * .86, .03, -1 + z * .86), (2.8 + x * 1.03, .55, -1 + z * 1.03), (2.8 + x * .92, 1.12, -1 + z * .92)], .012, 4)
    b = Figure('camp.1', .06, ao=.6); tent(b, LEAFG, '#ffe9b0'); fire(b)
    for i in range(3):
        b.box(['#a86a3c', '#9a6035'][i % 2], (2.8, .62 + i * .2, -.24), (1.8, .18, .08), bevel=.02, tex=WOOD).box(['#a86a3c', '#9a6035'][i % 2], (2.8, .62 + i * .2, -1.76), (1.8, .18, .08), bevel=.02, tex=WOOD)
        for s in (-1, 1):
            b.box(['#a86a3c', '#9a6035'][i % 2], (2.8 + s * .87, .62 + i * .2, -1), (.08, .18, 1.5), bevel=.02, tex=WOOD)
    b.box(WOODD, (2.8, .52, -1), (1.75, .08, 1.5), bevel=.02, tex=WOOD).tube(WOODD, [(2.4, .5, -.2), (2.3, .45, .55)], .05, 7, tex=WOOD).tube(WOODD, [(3.2, .5, -.2), (3.3, .45, .55)], .05, 7, tex=WOOD)
    for s in (-1, 1):
        b.ring(WOODD, (2.8 + s * 1.0, .42, -1), .4, .055, (0, 1.57, 0), 24, 6, tex=WOOD).ball(GOLD, (2.8 + s * 1.03, .42, -1), .09, tex=METAL)
        for i in range(4):
            q = i * math.pi / 4; b.tube(WOODD, [(2.8 + s, .42 + math.sin(q) * .38, -1 + math.cos(q) * .38), (2.8 + s, .42 - math.sin(q) * .38, -1 - math.cos(q) * .38)], .03, 5, tex=WOOD)
    b.clay(E('#c25a20', (2.8, 1.0, -1), (.78, .42, .66)), tex=LEAF, cell=.12)
    for i in range(38):
        q, w = i * 2.4, math.sqrt((i + .5) / 38)
        b.slab(AUTUMN[i % 6], (2.8 + math.sin(q) * w * .75, 1.06 + math.sqrt(1 - w * w * .9) * .38, -1 + math.cos(q) * w * .62), scaled(LEAF_OUTLINE, .42), .02, (-1.57 + math.cos(q) * w * .7, 0, q), 0, LEAF, split=0)
    c = Figure('camp.2', .06, ao=.6); tent(c, BLUE, '#ffffff'); fire(c)
    for s in (-1, 1):
        c.box(['#c98b4a', '#b47838'][s > 0], (2.8 + s * 1.03, .3, -1), (.1, .6, 1.9), bevel=.02, tex=WOOD).box('#c98b4a', (2.8, .3, -1 + s * .9), (2.1, .6, .1), bevel=.02, tex=WOOD)
        for e in (-1, 1):
            c.box(['#ffd968', RED][s * e > 0], (2.8 + s * 1.0, .64, -1 + e * .87), (.36, .07, .36), (0, .785, 0), .02, gloss=.5)
    c.clay(B('#ffdd9a', (2.8, .32, -1), (2, .4, 1.75), r=.05), E('#ffe3a8', (2.55, .5, -1.15), (.62, .4, .52)), k=.15, tex=SNOW, cell=.1)
    c.lathe(RED, (3.35, .52, -.65), [(.15, 0), (.15, 0), (.21, .34), (.23, .34), (.23, .38)], (.1, 0, -.15), 18, gloss=.85).ball('#ffe3a8', (3.4, .86, -.62), (.2, .07, .2), tex=SNOW).tube(SUN, [(2.6, .75, -.4), (2.75, 1.15, -.35)], .03, 6, gloss=.7).box(SUN, (2.57, .66, -.41), (.2, .24, .05), (0, 0, -.35), .02, gloss=.7)
    d = Figure('camp.3', .06, ao=.6); tent(d, '#ff8fc4', '#ffe9f4'); fire(d)
    d.lathe(WHITE, (2.8, 0, -1), [(.95, 0), (.95, 0), (.9, .1), (.88, 1.1), (.96, 1.18), (.96, 1.18), (.86, 1.2)], n=30, gloss=.8).lathe('#9c86ee', (2.8, 0, -1), [(.92, .4), (.92, .4), (.92, .82), (.92, .82)], n=30, gloss=1, glow=.25).ball('#8fe6ff', (2.8, 1.16, -1), (.84, .5, .84), u=26, v=14, gloss=1, glow=.12).ring(SUN, (2.8, 1.2, -1), .9, .06, (1.57, 0, 0), 32, 6, tex=METAL)
    d.slab(SUN, (2.8, .62, -.06), star(.26), .06, bevel=.02, gloss=.8, glow=.35)
    for i in range(9):
        x, z = at(i, 9, .55 * (i % 3) / 2 + .1); d.slab(STARS[i % 4], (2.8 + x, 1.5 + (i % 3) * .05 - abs(x) * .3, -1 + z), star(.13), .05, (i, i * 2, 0), .01, glow=.8, split=0)
    g = Figure('flag', .05)
    g.clay(E(STONEC, (0, .02, 0), (.38, .18, .36)), E(STONED, (.2, .04, .14), (.2, .13, .18)), k=.04, tex=STONE, cell=.07).tube(WHITE, [(0, .1, 0), (0, 1.92, 0)], .045, 9, end=.035, gloss=.7).ball(GOLD, (0, 1.98, 0), .1, tex=METAL)
    k = Figure('flag.cloth', .05, ground=False, ao=.2)
    k.slab(RED, (0, 0, 0), [(.03, -.3), (.95, -.3), (.78, 0), (.95, .3), (.03, .3)], .04, bevel=.008, tex=CLOTH, split=.1)
    if not k.skip:
        v, f, n, c, q = k.parts[-1]; v = v.copy(); v[:, 2] += np.sin(v[:, 0] * 7) * .05 * np.minimum(1, v[:, 0] * 3); k.parts[-1] = (v, f, normals(v, f), c, q)
    k.slab(SUN, (.42, 0, .03), star(.2), .03, (0, .1, 0), .006, CLOTH).slab(SUN, (.42, 0, -.02), star(.2), .03, (0, .1, 0), .006, CLOTH)
    b = Figure('boat', .07, ground=False, ao=.6)
    b.clay(E(WOODC, (0, .18, 0), (.78, .52, 1.75)), R(WOODC, (0, .3, 1.35), (0, .75, 1.95), .2, .1), cut(B('#c98b4a', (0, .78, -.05), (1.12, .8, 2.45), r=.3, k=.02)), k=.12, tex=WOOD)
    for i in range(3):
        b.box('#d9a05c', (0, .42, -.9 + i * .75), (1.2, .06, .28), bevel=.02, tex=WOOD)
    r = Figure('ring', ao=.3); r.ring(RED, (0, 0, 0), .24, .085, u=24, v=9, gloss=.7)
    r.drop()
    b.add(r, (.72, .42, -.6), 1, (0, 1.4, 0))
    for i in range(4):
        q = i * 1.5708 + .785; b.box(WHITE, (.74, .42 + math.sin(q) * .24, -.6 + math.cos(q) * .24), (.18, .13, .18), (-q, 0, 0), .04, gloss=.6)



def voyage():
    """The boat grows with every trip: one thing for each crossing."""
    f = lambda n, **o: Figure('boat.' + n, .04, ground=False, reach=.3, **o)
    o = f('oars')
    for s in (-1, 1):
        o.tube('#d9a05c', [(s * .45, .95, .25), (s * 1.55, .15, -.25)], .035, 8, tex=WOOD).box('#e8b877', (s * 1.72, .03, -.33), (.42, .05, .2), (0, s * .42, s * -.62), .02, WOOD).box(RED, (s * 1.84, -.05, -.385), (.12, .055, .205), (0, s * .42, s * -.62), .02).ring(STEELD, (s * .74, .72, .12), .07, .02, (1.57, 0, 0), 14, 6, tex=METAL)
    m = f('sail')
    m.tube(WOODD, [(0, .3, .25), (0, 3.2, .2)], .06, 8, end=.045, tex=WOOD).tube(WOODD, [(0, .85, .2), (0, .8, -1.35)], .04, 7, tex=WOOD)
    for i in range(5):
        y0, y1 = .92 + i * .42, .92 + (i + 1) * .42; w = lambda y: 1.45 * (1 - (y - .92) / 2.15) + .04
        m.slab([WHITE, RED][i % 2], (0, 0, .12), [(0, y0), (0, y1), (-w(y1), y1), (-w(y0), y0)], .035, (0, -1.5708, 0), .006, CLOTH, split=.3)
    w = f('wheel')
    w.box(WOODC, (0, .72, .72), (.16, .6, .16), bevel=.03, tex=WOOD).ring('#8a5a32', (0, 1.08, .6), .25, .035, (0, 0, 0), 26, 8, tex=WOOD).ball(GOLD, (0, 1.08, .6), .06, tex=METAL)
    for i in range(8):
        q = i * math.tau / 8; w.tube('#a86b3c', [(0, 1.08, .6), (math.cos(q) * .36, 1.08 + math.sin(q) * .36, .6)], .018, 6, tex=WOOD).ball('#a86b3c', (math.cos(q) * .37, 1.08 + math.sin(q) * .37, .6), .032, u=8, v=6, tex=WOOD)
    l = f('lamp')
    l.tube('#39404f', [(0, .75, 1.72), (0, 1.35, 1.8), (0, 1.5, 1.98)], .03, 7, tex=METAL).rod('#39404f', (0, 1.5, 2.02), (.15, .05, .15), n=14, tex=METAL).ball('#ffe27a', (0, 1.36, 2.02), (.12, .13, .12), glow=1).rod('#39404f', (0, 1.22, 2.02), (.13, .04, .13), n=14, tex=METAL)
    g = f('flags')
    pts = [(0, 1.0, 1.75), (0, 1.75, 1.0), (0, 2.5, .3), (0, 1.8, -.7), (0, 1.0, -1.5)]
    g.tube(WHITE, pts, .012, 5)
    path = catmull(pts, 3)
    for i, (x, y, z) in enumerate(path[1:-1]):
        g.slab([RED, SUN, BLUE, LEAFG][i % 4], (0, y - .02, z), [(-.13, 0), (.13, 0), (0, -.28)], .02, (0, 1.5708, 0), .004, CLOTH, split=0)
    r = f('roof')
    for i in range(6):
        r.slab([SUN, WHITE][i % 2], (-.62 + i * .248, 1.62 - abs(i - 2.5) * .03, -.75), [(-.124, -.62), (.124, -.62), (.124, .62), (-.124, .62)], .04, (1.5708, 0, 0), .008, CLOTH, split=.3)
        r.ball([SUN, WHITE][i % 2], (-.62 + i * .248, 1.55 - abs(i - 2.5) * .03, -.12), (.124, .1, .025), u=12, v=8, tex=CLOTH)
    for x in (-1, 1):
        for z in (-1.3, -.2):
            r.tube(WOODD, [(x * .6, .45, z), (x * .6, 1.55, z)], .03, 7, tex=WOOD)
    a = f('anchor')
    a.tube('#5f7184', [(.98, .95, .9), (.98, .2, .9)], .045, 8, tex=METAL).ring('#5f7184', (.98, 1.03, .9), .09, .025, (0, 1.57, 0), 16, 7, tex=METAL).tube('#5f7184', [(.98, .42, .6), (.98, .2, .7), (.98, .14, .9), (.98, .2, 1.1), (.98, .42, 1.2)], .045, 8, tex=METAL).tube('#5f7184', [(.98, .8, .74), (.98, .8, 1.06)], .035, 7, tex=METAL)
    t = f('scope')
    t.tube(WOODD, [(-.4, .45, 1.0), (-.4, .98, 1.0)], .035, 7, tex=WOOD).rod('#d99a2b', (-.4, 1.1, 1.05), (.085, .4, .085), (1.25, 0, 0), n=16, tex=METAL).rod('#8a5a32', (-.4, 1.18, 1.33), (.1, .24, .1), (1.25, 0, 0), n=16, tex=WOOD).rod('#d99a2b', (-.4, 1.02, .8), (.065, .2, .065), (1.25, 0, 0), n=16, tex=METAL)
    k = f('rockets')
    for x in (-1, 1):
        k.rod('#e4eaf2', (x * 1.02, .35, -.75), (.24, 1.0, .24), (1.5708, 0, 0), n=22, bevel=.05, tex=METAL).cone(RED, (x * 1.02, .35, 0), (.24, .5, .24), (1.5708, 0, 0), n=22, bevel=.03).rod('#39404f', (x * 1.02, .35, -1.33), (.2, .2, .2), (-1.5708, 0, 0), top=.75, n=20, tex=METAL).ring(SUN, (x * 1.02, .35, -.5), .245, .03, (0, 0, 0), 24, 7)
        for q in (0, 2.1, 4.2):
            k.box(RED, (x * 1.02 + math.sin(q) * .28, .35 + math.cos(q) * .28, -1.1), (.05, .26, .34), (0, 0, -q), .02)
    d = f('radar')
    d.tube('#aab6c6', [(.35, .5, 1.05), (.35, 1.4, 1.05)], .035, 7, tex=METAL).lathe(WHITE, (.35, 1.42, 1.05), [(0, 0), (.2, .04), (.34, .16), (.36, .2), (.33, .18), (.18, .08), (0, .05)], (.6, 0, 0), 22, gloss=.7).tube('#aab6c6', [(.35, 1.45, 1.08), (.35, 1.66, 1.2)], .015, 5, tex=METAL).ball('#7fe37a', (.35, 1.68, 1.21), .05, glow=.9)
    v = f('wings')
    for x in (-1, 1):
        for i in range(4):
            v.ball(['#ffffff', '#e6dcff', '#c9b8ff', '#ab95ff'][i], (x * (1.15 + i * .28), .75 + i * .13, -.15 - i * .17), (.5 - i * .05, .05, .24 - i * .025), (0, x * .35, x * .35), 14, 8, gloss=.5)


def fireside():
    """What makes the campfire a place to play: a kettle, a marshmallow, signs for the parts of an island."""
    p = Figure('camp.pot', .05, reach=.3, ao=.4)
    for i in range(3):
        q = i * math.tau / 3 + .5; p.tube(WOODD, [(math.sin(q) * 1.02, 0, math.cos(q) * 1.02), (math.sin(q) * -.06, 2.0, math.cos(q) * -.06)], .045, 8, tex=WOOD)
    p.ring('#c98b4a', (0, 1.86, 0), .08, .035, (1.57, 0, 0), 16, 7, tex=CLOTH).tube('#39404f', [(0, 1.86, 0), (0, 1.5, 0)], .018, 5, tex=METAL).ring('#39404f', (0, 1.24, 0), .4, .02, (0, .4, 0), 24, 6, .5, tex=METAL)
    p.lathe('#4a5566', (0, .74, 0), [(0, 0), (.24, .01), (.42, .14), (.46, .3), (.4, .46), (.4, .46), (.45, .5), (.45, .5), (.4, .5), (.37, .42), (.4, .3), (.3, .14), (0, .12)], n=30, tex=METAL, gloss=.55)
    m = Figure('marsh', .02, ground=False, ao=.2)
    m.tube(WOODD, [(0, 0, 0), (0, .02, .8)], .018, 6, end=.012, tex=WOOD).rod('#fff6ea', (0, .02, .84), (.075, .15, .075), (1.57, 0, 0), n=18, bevel=.03, tex=CLOTH)
    s = Figure('sign', .05, reach=.3)
    s.tube(WOODD, [(0, 0, 0), (0, 1.5, 0)], .07, 9, end=.06, tex=WOOD).clay(E(STONEC, (.05, .04, .02), (.26, .14, .24)), k=.04, tex=STONE, cell=.06).rod('#c98b4a', (0, 1.62, 0), (.56, .1, .56), (1.5708, 0, 0), n=36, bevel=.03, tex=WOOD).ring('#8a5a32', (0, 1.62, .03), .55, .045, (0, 0, 0), 36, 8, tex=WOOD)


def decor():
    """Bought for the island and put next to Pip."""
    f = lambda n, c=.05, **o: Figure('decor.' + n, c, ao=.55, **o)
    a = f('lamp')
    a.lathe('#39404f', (0, 0, 0), [(.26, 0), (.26, .06), (.12, .14), (.07, .3), (.06, 1.7), (.1, 1.78), (.05, 1.84), (.05, 1.9)], n=16, tex=METAL).lathe('#ffe9a0', (0, 1.9, 0), [(.14, 0), (.2, .22), (.22, .36)], n=6, glow=1).lathe('#39404f', (0, 2.26, 0), [(.3, -.02), (.3, .03), (.1, .2), (.03, .28), (0, .3)], n=12, tex=METAL)
    a.tube('#39404f', [(0, 1.55, 0), (.25, 1.6, 0), (.3, 1.45, 0)], .025, 6, tex=METAL).clay(*[E(['#ff7f92', '#ffd968', '#6cc04f'][i % 3], (.3 + math.sin(i * 2.4) * .1, 1.3 + math.cos(i * 1.7) * .07, math.cos(i * 2.4) * .1), .07) for i in range(9)], k=.02, tex=LEAF)
    b = f('bench')
    for i in range(3):
        b.box(['#d9824a', '#c97440'][i % 2], (0, .46, .02 + i * .15), (1.5, .06, .13), bevel=.02, tex=WOOD).box(['#d9824a', '#c97440'][i % 2], (0, .66 + i * .16, -.12 - i * .03), (1.5, .13, .06), (-.18, 0, 0), .02, WOOD)
    for x in (-.58, .58):
        b.tube('#39404f', [(x, 0, .36), (x, .42, .34), (x, .42, -.08), (x, 1.05, -.22)], .035, 7, tex=METAL).tube('#39404f', [(x, 0, -.2), (x, .42, -.06)], .035, 7, tex=METAL).tube('#39404f', [(x, .42, .34), (x, .68, .36), (x, .7, -.1)], .03, 7, tex=METAL)
    b.clay(E('#5fc3f5', (-.38, .62, .12), (.2, .18, .1), (-.3, .2, .2)), tex=CLOTH, cell=.05)
    c = f('flowers')
    c.lathe('#c97440', (0, 0, 0), [(.72, 0), (.8, .28), (.86, .3), (.86, .36), (.86, .36), (.76, .36), (.74, .28)], n=26, tex=STONE).ball('#5a3f2c', (0, .3, 0), (.75, .1, .75), tex=SNOW)
    for i in range(17):
        q, w = i * 2.4, .66 * math.sqrt((i + .4) / 17); x, z, h = math.sin(q) * w, math.cos(q) * w, .62 + .22 * (1 - w) + i % 3 * .05; col = ['#ff6f91', '#ffd23f', '#b58cf0', '#ffffff', '#ff9a3d'][i % 5]
        c.tube('#4d9b45', [(x, .3, z), (x * 1.08, h, z * 1.08)], .016, 4, tex=LEAF)
        for j in range(5):
            c.ball(col, (x * 1.08 + math.sin(j * 1.257) * .06, h, z * 1.08 + math.cos(j * 1.257) * .06), (.048, .025, .048), u=7, v=4)
        c.ball(SUN if col != '#ffd23f' else '#f08a1f', (x * 1.08, h + .02, z * 1.08), .035, u=6, v=4).ball('#5cb04f', (x * 1.04 + .05, .42, z * 1.04), (.09, .02, .04), (0, q, .4), 7, 4, tex=LEAF)
    d = f('slide')
    d.box(RED, (-.62, 1.28, 0), (.62, .08, .74), bevel=.03, gloss=.6)
    for z in (-.36, .36):
        d.tube(BLUE, [(-.95, 0, z), (-.88, 1.25, z), (-.86, 1.9, z)], .045, 8, gloss=.7).tube(BLUE, [(-.3, 0, z), (-.36, 1.25, z), (-.38, 1.9, z)], .045, 8, gloss=.7).tube(SUN, [(-.32, 1.52, z * .92), (0, 1.38, z * .92), (.5, .8, z * .92), (1, .3, z * .92), (1.5, .22, z * .92)], .045, 7, gloss=.7)
    for i in range(5):
        d.tube(SUN, [(-.94 + i * .012, .2 + i * .23, -.34), (-.94 + i * .012, .2 + i * .23, .34)], .035, 7, gloss=.6)
    pts = catmull([(-.34, 1.32), (-.02, 1.2), (.5, .62), (1, .14), (1.52, .08)])
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        d.box('#ff7a5c', ((x0 + x1) / 2, (y0 + y1) / 2, 0), (math.hypot(x1 - x0, y1 - y0) * 1.12, .05, .66), (0, 0, math.atan2(y1 - y0, x1 - x0)), .012, gloss=.8)
    d.lathe(SUN, (-.62, 1.88, 0), [(.6, 0), (.58, .05), (.3, .32), (0, .46)], (0, .785, 0), 4 * 4, gloss=.6)
    e = f('swing')
    for x in (-.85, .85):
        for z in (-.5, .5):
            e.tube(LEAFG, [(x * 1.08, 0, z), (x, 1.9, 0)], .055, 8, gloss=.6)
    e.tube(SUN, [(-.95, 1.9, 0), (.95, 1.9, 0)], .06, 9, gloss=.7)
    s = f('swing.swing', ground=False)   # hangs from y = 1.9
    for x in (-.3, .3):
        s.tube('#e9d9b8', [(x, 0, 0), (x, -1.32, 0)], .022, 6, tex=CLOTH)
    s.box(RED, (0, -1.36, 0), (.78, .07, .3), bevel=.03, gloss=.6, tex=WOOD)
    g = f('well')
    g.lathe(STONEC, (0, 0, 0), [(.68, 0), (.66, .62), (.72, .64), (.72, .74), (.72, .74), (.5, .74), (.5, .74), (.5, .5)], n=22, tex=STONE).rod('#38b6e0', (0, .5, 0), (.5, .06, .5), n=18, gloss=1, glow=.1)
    for i in range(24):
        x, z = at(i, 12, .67, (i // 12) * .26); g.ball([STONEC, STONED, '#b9c3cd'][i % 3], (x, .16 + (i // 12) * .26, z), (.16, .11, .07), (0, i * math.tau / 12 + (i // 12) * .26, 0), 8, 5, tex=STONE)
    for x in (-.6, .6):
        g.box(WOODC, (x, 1.15, 0), (.1, 1.0, .1), bevel=.02, tex=WOOD)
    g.rod(WOODD, (0, 1.32, 0), (.07, 1.3, .07), (0, 0, 1.57), n=10, tex=WOOD).tube('#e9d9b8', [(0, 1.3, .05), (0, .98, .06)], .018, 5, tex=CLOTH).lathe(WOODC, (0, .74, .06), [(.13, 0), (.13, 0), (.17, .24), (.17, .24), (.14, .24), (.13, .2)], n=14, tex=WOOD)
    tiles(g, .8, 1.5, 2.05, 1.0, ['#3a8fd0', '#4a9fe0', '#2f7fc0'], rows=3, cols=4)
    h = f('treehouse', .1)
    h.lathe(WOODC, (0, 0, 0), [(.6, 0), (.36, .3), (.28, 1.2), (.3, 2.6)], n=14, tex=WOOD).clay(E('#5cb04f', (0, 3.5, 0), (1.15, .8, 1.1)), E('#4fae4a', (-.8, 3.1, .2), .65), E('#6cc05a', (.8, 3.2, -.1), .68), E('#58a84a', (.1, 3, -.75), .6), *[E('#66bb56', (math.sin(i * 2.4) * 1.0, 3.4 + math.sin(i * 1.3) * .5, math.cos(i * 2.4) * .95), .3) for i in range(11)], k=.1, tex=LEAF, cell=.11)
    h.box('#c98b4a', (0, 1.5, .5), (1.7, .1, 1.5), bevel=.02, tex=WOOD).box('#e2a868', (0, 2.05, .3), (1.15, 1.0, .85), bevel=.03, tex=WOOD); tiles(h, .8, 2.5, 3.0, 1.15, ['#e2503c', '#ec6048'], .3, 3, 4)
    door(h, -.22, .74, .36, .68, y=1.56); window(h, .3, 2.05, .74, .24, .26)
    for i in range(7):
        h.box(WOODD, (.62, .2 + i * .2, 1.36 - i * .015), (.42, .05, .06), bevel=.012, tex=WOOD)
        x = -.8 + i * .2; h.box(CREAM, (x, 1.72, 1.22), (.05, .36, .04), bevel=.01, tex=WOOD) if x < .4 else None
    h.box(CREAM, (-.2, 1.9, 1.22), (1.25, .05, .06), bevel=.01, tex=WOOD)
    for s in (-1, 1):
        h.tube('#e9d9b8', [(.62 + s * .2, 0, 1.4), (.62 + s * .2, 1.55, 1.26)], .025, 6, tex=CLOTH)
    i_ = f('picnic')
    for x in range(5):
        for z in range(5):
            i_.box([RED, WHITE][(x + z) % 2], ((x - 2) * .34, .03, (z - 2) * .34), (.34, .035, .34), bevel=.006, tex=CLOTH, split=0)
    for y in range(4):
        i_.ring(['#c98b4a', '#b47838'][y % 2], (-.42, .1 + y * .08, -.3), .27 + y * .012, .05, (1.57, 0, 0), 20, 6, tex=WOOD)
    i_.tube('#a86a30', [(-.7, .36, -.3), (-.6, .68, -.3), (-.42, .76, -.3), (-.24, .68, -.3), (-.14, .36, -.3)], .025, 6, tex=WOOD).ball('#5cb04f', (.5, .22, -.35), (.34, .22, .25), gloss=.6)
    for x in range(5):
        q = x * .628 - 1.257; i_.tube('#2f7a34', [(.5 + math.sin(q) * .31, .22 + math.cos(q) * .19, -.45), (.5 + math.sin(q) * .35, .22 + math.cos(q) * .225, -.35), (.5 + math.sin(q) * .31, .22 + math.cos(q) * .19, -.22)], .02, 4)
    i_.slab(RED, (.35, .15, .35), [(-.22, .16), (.22, .16), (.16, -.02), (0, -.1), (-.16, -.02)], .1, (-1.1, .4, 0), .02, gloss=.5).slab('#4fae4a', (.32, .2, .24), [(-.24, .03), (.24, .03), (.24, -.04), (-.24, -.04)], .11, (-1.1, .4, 0), .02)
    for x, z, col in [(-.35, .4, RED), (-.18, .5, SUN), (-.5, .55, RED), (-.6, .28, LEAFG)]:
        i_.ball(col, (x, .14, z), .1, u=12, v=8, gloss=.9).tube(WOODD, [(x, .22, z), (x + .02, .28, z)], .012, 4)
    j = f('trampoline')
    j.ring('#3a7be0', (0, .55, 0), .98, .09, (1.57, 0, 0), 36, 8, gloss=.6).rod('#39404f', (0, .54, 0), (.92, .05, .92), n=32, tex=CLOTH).slab(SUN, (0, .575, 0), star(.4), .02, (-1.57, 0, 0), .004, CLOTH)
    for x in range(6):
        a_, b_ = at(x, 6, 1.02); j.tube(STEELD, [(a_, .52, b_), (a_ * 1.05, .02, b_ * 1.05)], .045, 7, tex=METAL).ball(RED, (a_ * 1.05, .04, b_ * 1.05), .07, u=8, v=5)
    for x in range(20):
        a_, b_ = at(x, 20, .93); j.tube(STEEL, [(a_ * .97, .55, b_ * .97), (a_ * 1.05, .56, b_ * 1.05)], .014, 4, tex=METAL)
    k = f('train')
    k.box('#39404f', (0, .3, 0), (.62, .12, 1.9), bevel=.03).rod(RED, (0, .72, .32), (.33, 1.0, .33), FORWARD, n=24, bevel=.04, gloss=.8).box(BLUE, (0, .95, -.5), (.78, 1.0, .72), bevel=.06, gloss=.7).box(SUN, (0, 1.5, -.5), (.94, .1, .9), bevel=.04, gloss=.7)
    k.box('#ffe9a0', (0, 1.13, -.13), (.5, .36, .03), bevel=.02, glow=.5).ring(SUN, (0, .72, .84), .33, .045, u=26, v=6, tex=METAL).ball('#ffe9a0', (0, .72, .84), (.14, .14, .08), glow=.9).lathe('#39404f', (0, 1.0, .55), [(.1, 0), (.09, .25), (.17, .42), (.18, .5), (.12, .5)], n=16, gloss=.5).lathe(GOLD, (0, 1.02, .12), [(.13, 0), (.13, .08), (.06, .18), (0, .2)], n=14, tex=METAL)
    for x in (-1, 1):
        k.box('#ffe9a0', (x * .385, 1.13, -.5), (.03, .36, .4), bevel=.01, glow=.5)
        for z, r in [(-.55, .3), (.12, .22), (.62, .22)]:
            k.rod(SUN, (x * .37, r, z), (r, .1, r), (0, 0, 1.57), n=20, bevel=.02, gloss=.6).ring(RED, (x * .42, r, z), r * .85, .035, (0, 1.57, 0), 20, 5).ball(RED, (x * .43, r, z), .06, u=8, v=5)
        k.tube(STEEL, [(x * .46, .22, .62), (x * .46, .22, .12), (x * .46, .3, -.55)], .03, 6, tex=METAL)
    k.slab(RED, (0, .2, 1.05), [(-.36, .1), (.36, .1), (.24, -.14), (-.24, -.14)], .16, (-.4, 0, 0), .02, gloss=.7)
    m = f('globe')
    m.lathe('#a8562f', (0, 0, 0), [(.68, 0), (.68, 0), (.7, .1), (.56, .3), (.56, .36), (0, .36)], n=26, tex=WOOD).ring(GOLD, (0, .33, 0), .56, .045, (1.57, 0, 0), 28, 6, tex=METAL).ball('#f4faff', (0, .5, 0), (.56, .2, .56), tex=SNOW)
    m.lathe('#2f8a62', (.12, .62, -.05), [(.0, 0), (.24, .0), (.06, .3), (.18, .26), (.04, .52), (.11, .5), (0, .76)], n=14, tex=LEAF).box('#ffb36b', (-.2, .75, .12), (.24, .2, .2), bevel=.02).slab(RED, (-.2, .93, .12), [(-.18, -.06), (.18, -.06), (0, .1)], .26, bevel=.015)
    for x in range(22):
        q, y = x * 2.4, .75 + (x % 11) * .06; m.ball(WHITE, (math.sin(q) * .42, y, math.cos(q) * .42), .02, u=6, v=4, glow=.6)
    o = f('statue', .045)
    o.lathe('#e8eef4', (0, 0, 0), [(.62, 0), (.62, 0), (.62, .14), (.5, .18), (.46, .5), (.54, .56), (.54, .66), (.54, .66), (0, .66)], n=26, tex=STONE).slab(GOLD, (0, .34, .48), star(.14), .05, bevel=.01, tex=METAL)
    o.clay(E(GOLD, (0, .95, 0), (.27, .3, .26)), E(GOLD, (0, 1.4, .03), (.36, .31, .3)), *[R(GOLD, (s * .2, 1.6, 0), (s * .28, 1.95, -.02), .14, .03, 1.7) for s in (-1, 1)], E(GOLD, (0, 1.32, .3), (.13, .09, .14)), R(GOLD, (.22, 1.08, .05), (.5, 1.5, .1), .08, .075), R(GOLD, (-.22, 1.06, .05), (-.4, .85, .12), .08, .075), *[E(GOLD, (s * .15, .72, .07), (.11, .08, .16)) for s in (-1, 1)], R(GOLD, (0, .85, -.22), (.1, 1.25, -.5), .1, .15), R(GOLD, (.1, 1.25, -.5), (.1, 1.5, -.42), .15, .03), k=.05, tex=METAL, cell=.045)
    o.eyes(1.44, .31, .13, .05, color='#7a5200').ball('#7a5200', (0, 1.35, .44), (.05, .035, .035), gloss=1).slab('#fff0a0', (.55, 1.66, .1), star(.17), .07, (0, 0, .2), .015, glow=.6)


MAKERS = [winter, autumn, sand, moon, camps, voyage, fireside, decor]
