"""Figures only the home island has: game/home/models.js. The rest of its figures come from the main game's models.js.

Run: python art/home/home.py [first letters of names]
"""
import json, math, pickle, base64, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from shapes import *
import shapes

HERE = Path(__file__).resolve().parent
RED, SUN, BLUE, WHITE, GOLD, GREEN, INK = '#ee4b3a', '#ffc531', '#3a7be0', '#ffffff', '#ffbe2e', '#4fae4a', '#22303f'
WOODC, WOODD, WOODL, CREAM, STEEL, STEELD = '#b97a45', '#8a5a32', '#e0ab6c', '#fff0d2', '#c3ccd6', '#7f8c99'
LOGC, CUT, ROPE, SOIL = '#96633a', '#f0cb91', '#e8cf9a', '#6b4630'
FORWARD, SIDE = (math.pi / 2, 0, 0), (0, 0, math.pi / 2)


def log(f, x, y, z, r=.17, long=1.3, turned=0, c=LOGC):
    """Lies along x."""
    f.rod(c, (x, y, z), (r, long, r), (turned, 0, math.pi / 2), n=14, bevel=.02, tex=WOOD)
    for s in (-1, 1):
        f.rod(CUT, (x + s * (long / 2 + .005), y, z), (r * .86, .02, r * .86), SIDE, n=14, bevel=0, tex=WOOD)
        f.ring('#cf9c5e', (x + s * (long / 2 + .017), y, z), r * .5, .012, (0, math.pi / 2, 0), 14, 4)
        f.ball('#b98548', (x + s * (long / 2 + .015), y, z), (.012, .03, .03), u=6, v=4)


def tools():
    a = Figure('home.axe', ground=False, reach=.2)
    a.tube(WOODC, [(0, -.42, 0), (0, 0, .02), (0, .4, 0)], .042, 10, end=.05, tex=WOOD)
    a.slab(STEEL, (0, .36, .16), [(-.2, -.1), (.08, -.17), (.2, -.27), (.25, 0), (.2, .27), (.08, .17), (-.2, .1)], .09, (0, -math.pi / 2, 0), .03, METAL)
    a.box(RED, (0, .36, 0), (.13, .26, .16), bevel=.03, gloss=.7).rod(GOLD, (0, .5, 0), (.05, .06, .05), tex=METAL)
    for i in range(3):
        a.ring(RED, (0, -.36 + i * .05, 0), .046, .014, (1.57, 0, .1), 14, 5, tex=CLOTH)
    h = Figure('home.hammer', ground=False, reach=.2)
    h.tube(WOODC, [(0, -.3, 0), (0, 0, 0), (0, .24, 0)], .038, 9, tex=WOOD).rod(STEELD, (0, .27, .02), (.1, .36, .1), FORWARD, n=16, tex=METAL).rod(STEEL, (0, .27, .2), (.12, .07, .12), FORWARD, n=16, tex=METAL)
    c = Figure('home.can', ground=False, reach=.25)
    c.lathe(BLUE, (0, 0, 0), [(.01, -.2), (.22, -.2), (.22, -.2), (.2, .1), (.17, .16), (.15, .16), (.15, .12)], n=24, gloss=.8).ring(SUN, (0, -.1, 0), .222, .018, (1.57, 0, 0), 24, 6, gloss=.7)
    c.tube(BLUE, [(0, -.08, .18), (0, .02, .36), (0, .2, .5)], .045, 10, end=.035, gloss=.8).lathe(SUN, (0, .2, .5), [(.03, 0), (.12, .07), (.12, .09), (.01, .1)], (.7, 0, 0), 18, gloss=.7)
    c.tube(SUN, [(0, .14, -.12), (0, .34, -.1), (0, .36, .06), (0, .16, .14)], .026, 8, gloss=.7)
    k = Figure('home.hat', ground=False, reach=.2)
    k.lathe(SUN, (0, 0, 0), [(.5, 0), (.5, .03), (.38, .05), (.38, .05), (.36, .2), (.24, .34), (.02, .39)], n=28, gloss=.75)
    for x in (-.12, 0, .12):
        k.tube('#ffd968', [(x, .11, .36), (x, .29, .24 - abs(x) * .3), (x, .385 - abs(x) * .35, 0), (x, .29, -.24 + abs(x) * .3), (x, .11, -.36)], .03, 6, gloss=.75)


def wood():
    l = Figure('home.log', ground=False)
    log(l, 0, 0, 0)
    b = Figure('home.bundle', ground=True)
    spots = [(-.54 + i * .36, .18) for i in range(4)] + [(-.36 + i * .36, .49) for i in range(3)] + [(-.18 + i * .36, .8) for i in range(2)] + [(0, 1.11)]
    for i, (z, y) in enumerate(spots):
        log(b, 0, y, z, .175, 1.4, i, [LOGC, '#a56f43', '#8b5a33'][i % 3])
    for x in (-.38, .38):
        b.tube(ROPE, [(x, .0, -.55), (x, .2, -.76), (x, .7, -.44), (x, 1.24, -.12), (x, 1.31, 0), (x, 1.24, .12), (x, .7, .44), (x, .2, .76), (x, .0, .55)], .04, 8, tex=CLOTH)
    b.ball(RED, (.38, 1.34, 0), (.09, .08, .09), tex=CLOTH)
    for s in (-1, 1):
        b.ball(RED, (.38, 1.4, s * .13), (.05, .08, .12), (s * .5, 0, 0), 10, 8, tex=CLOTH)
    s = Figure('home.stump')
    s.clay(R(LOGC, (0, .1, 0), (0, .32, 0), .3, .27), *[E(LOGC, (math.sin(a) * .3, .05, math.cos(a) * .3), (.12, .1, .2), (0, a, 0)) for a in (.3, 1.6, 2.9, 4.2, 5.4)], k=.08, tex=WOOD, cell=.045)
    s.rod(CUT, (0, .57, 0), (.26, .1, .26), n=18, tex=WOOD).ring('#cf9c5e', (0, .625, 0), .16, .012, (1.57, 0, 0), 18, 4).ring('#cf9c5e', (0, .625, 0), .08, .012, (1.57, 0, 0), 14, 4)
    p = Figure('home.stake')
    p.rod(WOODC, (0, .5, 0), (.08, 1.05, .08), n=10, tex=WOOD).cone(WOODL, (0, 1.08, 0), (.08, .14, .08), n=10, tex=WOOD).ring(ROPE, (0, .82, 0), .09, .03, (1.57, 0, 0), 12, 5, tex=CLOTH)
    p.slab(RED, (.24, .94, 0), [(-.18, .13), (.22, 0), (-.18, -.13)], .03, bevel=.01, tex=CLOTH)


def building():
    q = Figure('home.scaffold')
    for x in (-1, 1):
        for z in (-.35, .35):
            q.rod(WOODL, (x, 1.25, z), (.05, 2.5, .05), n=8, tex=WOOD)
        q.box(WOODC, (x, .55, 0), (.06, .06, .78), bevel=.015, tex=WOOD).box(WOODC, (x, 1.75, 0), (.06, .06, .78), bevel=.015, tex=WOOD)
    for y in (1.0, 2.1):
        for i in range(3):
            q.box([WOODL, '#d39b5c', '#e8b97e'][i], (0, y, (i - 1) * .24), (2.3, .06, .22), bevel=.015, tex=WOOD)
    q.box(WOODC, (0, .5, .4), (2.3, .07, .05), (0, 0, .42), .015, WOOD).box(WOODC, (0, 1.6, -.4), (2.3, .07, .05), (0, 0, -.42), .015, WOOD)
    for i in range(6):
        q.box(WOODL, (1.12, .3 + i * .33, 0), (.05, .06, .42), bevel=.012, tex=WOOD)
    q.box(BLUE, (-.6, 2.26, .05), (.3, .24, .3), bevel=.04, gloss=.6).ball(SUN, (.5, 2.2, .1), (.14, .08, .14), gloss=.6)
    h = Figure('home.hut', .05, ao=.6)
    # Round logs lie on each other, their ends stick out at the corners.
    for i in range(6):
        y = .24 + i * .27; c = [LOGC, '#a56f43', '#9c683d'][i % 3]
        for z in (-.95, .95):
            if z > 0 and i < 5:
                for s in (-1, 1):
                    log(h, s * .83, y, z, .15, .98, i, c)
            else:
                log(h, 0, y, z, .15, 2.62, i, c)
        for x in (-1.12, 1.12):
            h.rod(c, (x, y + .06, 0), (.15, 2.3, .15), FORWARD, n=12, bevel=.02, tex=WOOD)
            for s in (-1, 1):
                h.rod(CUT, (x, y + .06, s * 1.16), (.125, .02, .125), FORWARD, n=12, bevel=0, tex=WOOD)
    h.box('#b08355', (0, .08, 0), (2.5, .14, 2.1), bevel=.03, tex=WOOD)
    for s in (-1, 1):
        h.slab('#b57a48', (0, 0, s * .93), [(-1.2, 1.72), (1.2, 1.72), (0, 2.62)], .12, bevel=.02, tex=WOOD)
    # Straw roof in soft rows.
    for s in (-1, 1):
        for r in range(5):
            t = (r + .5) / 5
            h.box(['#e9b949', '#dda63a', '#f0c860', '#d99f33', '#ecc050'][r], (s * 1.55 * (1 - t), 1.62 + 1.14 * t, 0), (.52, .16, 2.75), (0, 0, -s * .56), .06, WOOD, split=.3)
    h.rod('#c98f2e', (0, 2.86, 0), (.15, 2.8, .15), FORWARD, n=12, bevel=.05, tex=WOOD)
    h.box(CREAM, (0, .82, 1.06), (.74, 1.42, .1), bevel=.02, tex=WOOD)
    for i in range(3):
        h.box([GREEN, '#439c3f', '#5bba56'][i], ((i - 1) * .19, .78, 1.12), (.18, 1.28, .07), bevel=.015, tex=WOOD)
    h.ball(GOLD, (.2, .76, 1.19), .05, tex=METAL).slab('#ffe9a0', (0, 1.14, 1.165), [(math.cos(i * math.tau / 14) * .13, math.sin(i * math.tau / 14) * .13) for i in range(14)], .03, bevel=.008, glow=.45)
    for s in (-1, 1):
        h.box(CREAM, (s * .8, 1.02, 1.1), (.52, .5, .08), bevel=.02, tex=WOOD).box('#ffe9a0', (s * .8, 1.02, 1.13), (.38, .36, .06), bevel=.01, glow=.45, gloss=.9).box(CREAM, (s * .8, 1.02, 1.17), (.04, .36, .03), bevel=.006).box(CREAM, (s * .8, 1.02, 1.17), (.38, .04, .03), bevel=.006)
    h.box('#a9b4bf', (0, .05, 1.42), (.95, .12, .5), bevel=.04, tex=STONE)
    for i in range(8):
        h.box(['#a9b4bf', '#8d99a6'][i % 2], (-.7 + (i % 2 - .5) * .16, 2.05 + (i // 2) * .2, -.4), (.19, .19, .36), bevel=.03, tex=STONE, split=0)
    h.box('#8d99a6', (-.7, 2.87, -.4), (.46, .1, .46), bevel=.03, tex=STONE)
    r = Figure('home.bow', ground=False, ao=.4)
    for s in (-1, 1):
        r.clay(E(RED, (s * .42, .1, 0), (.42, .3, .16), (0, 0, s * .35)), shapes.cut(E(RED, (s * .46, .1, .1), (.2, .12, .2), (0, 0, s * .35))), k=.06, tex=CLOTH, gloss=.45)
        r.slab(RED, (s * .26, -.5, -.03), [(-.13, .42), (.13, .42), (.2, -.42), (0, -.28), (-.2, -.42)], .06, (0, 0, s * .32), .02, CLOTH, gloss=.45)
    r.ball('#ff6a58', (0, .06, .05), (.18, .2, .16), tex=CLOTH, gloss=.5)
    b = Figure('home.plan')
    for x in (-.62, .62):
        b.rod(WOODC, (x, .75, 0), (.07, 1.5, .07), n=10, tex=WOOD)
    b.box(WOODL, (0, 1.2, .02), (1.6, 1.05, .09), bevel=.03, tex=WOOD).box('#2f7fd0', (0, 1.2, .08), (1.4, .86, .04), bevel=.01)
    for (x0, y0), (x1, y1) in [((-.3, .9), (.3, .9)), ((-.3, .9), (-.3, 1.22)), ((.3, .9), (.3, 1.22)), ((-.42, 1.2), (0, 1.52)), ((.42, 1.2), (0, 1.52)), ((-.08, .9), (-.08, 1.1)), ((.08, .9), (.08, 1.1)), ((-.08, 1.1), (.08, 1.1))]:
        b.tube(WHITE, [(x0, y0, .108), (x1, y1, .108)], .018, 5, glow=.5)


def garden():
    b = Figure('home.bed')
    b.clay(B(SOIL, (0, .12, 0), (3.1, .24, 2.3), r=.08), *[E('#7a5238', (0, .22, z), (1.45, .13, .2)) for z in (-.72, 0, .72)], k=.08, tex=STONE, cell=.07)
    for z in (-1.2, 1.2):
        b.box(WOODC, (0, .17, z), (3.4, .34, .14), bevel=.03, tex=WOOD)
    for x in (-1.66, 1.66):
        b.box(WOODD, (x, .17, 0), (.14, .34, 2.4), bevel=.03, tex=WOOD)
        for z in (-1.2, 1.2):
            b.box(WOODL, (x, .23, z), (.2, .46, .2), bevel=.04, tex=WOOD)
    g = Figure('home.greens')
    for i in range(7):
        a, w = i * 2.4, .06 + (i % 3) * .05
        x, z = math.sin(a) * w, math.cos(a) * w
        g.tube('#4fae4a', [(x * .3, 0, z * .3), (x, .2, z), (x * 2.2, .42 - (i % 3) * .05, z * 2.2)], .018, 5, end=.008, tex=LEAF)
        for j in range(3):
            t = .5 + j * .22
            g.ball(['#63c257', '#4fae4a', '#7dd06a'][(i + j) % 3], (x * (1 + 1.3 * (t - .4)), .14 + t * .28, z * (1 + 1.3 * (t - .4))), (.06, .045, .06), u=8, v=6, tex=LEAF)
    g.lathe('#ff8a2b', (0, -.02, 0), [(.1, 0), (.11, .03), (.05, .07), (.01, .07)], n=12, gloss=.4)
    c = Figure('home.carrot', ground=False)
    c.lathe('#ff8a2b', (0, 0, 0), [(.01, -.5), (.06, -.38), (.13, -.1), (.165, .1), (.13, .2), (.03, .22)], n=18, gloss=.45)
    for i in range(5):
        a = i * 2.1; c.tube('#e06f14', [(math.sin(a) * (.09 + i * .017), -.3 + i * .1, math.cos(a) * (.09 + i * .017)), (math.sin(a + .5) * (.098 + i * .017), -.29 + i * .1, math.cos(a + .5) * (.098 + i * .017))], .01, 4)
    for i in range(5):
        a = i * 1.257; c.tube(['#4fae4a', '#63c257'][i % 2], [(0, .18, 0), (math.sin(a) * .08, .36, math.cos(a) * .08), (math.sin(a) * .2, .52, math.cos(a) * .2)], .035, 6, end=.015, tex=LEAF)
    v = Figure('home.vine')
    for i in range(5):
        a = i * 1.257 + .4
        v.tube('#4a9a3c', [(0, .04, 0), (math.sin(a) * .2, .16, math.cos(a) * .2), (math.sin(a) * .42, .1, math.cos(a) * .42)], .022, 5, tex=LEAF).ball(['#58b04a', '#6cc65a'][i % 2], (math.sin(a) * .4, .17, math.cos(a) * .4), (.17, .035, .15), (.2, a, 0), 10, 6, tex=LEAF)
    s = Figure('home.stall', .05)
    for x in (-1.1, 1.1):
        for z in (-.4, .4):
            s.rod(WOODC, (x, 1.1 - (z < 0) * -.1, z), (.06, 2.2 + (z < 0) * .2, .06), n=8, tex=WOOD)
    s.box(WOODL, (0, .82, 0), (2.4, .1, .95), bevel=.03, tex=WOOD)
    for i in range(6):
        s.box([WOODC, '#c98a52'][i % 2], (-.95 + i * .38, .42, .42), (.36, .74, .06), bevel=.015, tex=WOOD)
    for i in range(7):
        s.box([RED, WHITE][i % 2], (-1.17 + i * .39, 2.28, .02), (.39, .07, 1.3), (.2, 0, 0), .02, CLOTH).ball([RED, WHITE][i % 2], (-1.17 + i * .39, 2.14, .66), (.195, .13, .04), u=10, v=6, tex=CLOTH)
    s.lathe('#d9a05a', (-.6, .87, 0), [(.01, 0), (.26, 0), (.34, .22), (.36, .25), (.31, .25), (.26, .1), (.01, .1)], n=20, tex=CLOTH)


def furniture():
    b = Figure('home.f.bed')
    for z, h in ((-1.15, 1.15), (1.15, .75)):
        b.slab(WOODC, (0, 0, z), [(-.72, 0), (.72, 0), (.72, h * .75), (.45, h * .95), (0, h), (-.45, h * .95), (-.72, h * .75)], .12, bevel=.03, tex=WOOD)
    b.box(WOODD, (0, .3, 0), (1.34, .2, 2.24), bevel=.03, tex=WOOD).clay(B(CREAM, (0, .5, 0), (1.3, .3, 2.2), r=.1), k=.04, tex=CLOTH, cell=.05)
    b.clay(B(BLUE, (0, .56, .32), (1.44, .3, 1.55), r=.12), B('#dcebff', (0, .6, -.42), (1.44, .26, .3), r=.1), k=.02, tex=CLOTH, cell=.05).clay(E(WHITE, (0, .74, -.82), (.48, .17, .26)), tex=CLOTH, cell=.04)
    for i in range(7):
        b.ball(SUN, (-.45 + (i % 3) * .45, .712, .0 + (i // 3) * .38), (.08, .015, .08), u=10, v=5, tex=CLOTH)
    t = Figure('home.f.table')
    t.rod(WOODL, (0, .78, 0), (.85, .1, .85), n=44, bevel=.03, tex=WOOD, split=.25).lathe(WOODC, (0, 0, 0), [(.42, 0), (.42, .06), (.12, .14), (.09, .4), (.16, .7), (.3, .74)], n=20, tex=WOOD)
    t.lathe(WHITE, (.2, .83, .1), [(.01, 0), (.1, 0), (.16, .12), (.15, .13), (.1, .04), (.01, .03)], n=18, gloss=.8).lathe('#7fd0f0', (-.25, .83, -.05), [(.01, 0), (.1, 0), (.13, .12), (.06, .26), (.08, .32), (.05, .3)], n=16, gloss=.8)
    for i, c in enumerate([RED, SUN, '#ff8fc4']):
        t.tube(GREEN, [(-.25, 1.1, -.05), (-.25 + (i - 1) * .06, 1.25, -.05), (-.25 + (i - 1) * .14, 1.38, -.05 + (i % 2) * .08)], .014, 5).ball(c, (-.25 + (i - 1) * .14, 1.41, -.05 + (i % 2) * .08), (.08, .06, .08), u=10, v=7)
    c = Figure('home.f.chair')
    for x in (-.27, .27):
        for z in (-.27, .27):
            c.rod(WOODD, (x, .23, z), (.05, .46, .05), n=8, tex=WOOD)
        c.rod(WOODD, (x, .85, -.29), (.05, .85, .05), (-.08, 0, 0), n=8, tex=WOOD)
    c.box(WOODC, (0, .48, 0), (.7, .09, .7), bevel=.03, tex=WOOD).clay(E(RED, (0, .56, .01), (.31, .08, .31)), tex=CLOTH).slab(WOODC, (0, 1.05, -.32), [(-.32, -.18), (.32, -.18), (.32, .1), (.15, .2), (-.15, .2), (-.32, .1)], .08, (-.08, 0, 0), .025, WOOD)
    r = Figure('home.f.rug', ao=.2)
    for i, (w, col) in enumerate([(1.3, RED), (1.08, '#fff0d2'), (.86, SUN), (.6, '#fff0d2'), (.36, BLUE)]):
        r.rod(col, (0, .025 + i * .008, 0), (w, .05, w * .78), n=40, bevel=.02, tex=CLOTH)
    for i in range(34):
        a = i * math.tau / 34; r.ball(CREAM, (math.sin(a) * 1.33, .025, math.cos(a) * 1.05), (.05, .025, .08), (0, a, 0), 6, 4, tex=CLOTH)
    l = Figure('home.f.lamp')
    l.lathe(GOLD, (0, 0, 0), [(.3, 0), (.3, .04), (.08, .08), (.04, .12), (.035, 1.3), (.05, 1.36)], n=20, tex=METAL).lathe('#fff0c0', (0, 1.3, 0), [(.42, 0), (.42, 0), (.26, .46), (.26, .46)], n=26, tex=CLOTH, glow=.75)
    l.ring(RED, (0, 1.31, 0), .42, .025, (1.57, 0, 0), 26, 6, tex=CLOTH).ring(RED, (0, 1.76, 0), .26, .022, (1.57, 0, 0), 22, 6, tex=CLOTH).ball(GOLD, (0, 1.86, 0), .05, tex=METAL).tube(GOLD, [(.2, 1.3, .1), (.2, 1.1, .1)], .01, 4).ball(RED, (.2, 1.07, .1), .035)
    s = Figure('home.f.shelf')
    s.box(WOODC, (0, .95, -.2), (1.3, 1.9, .06), bevel=.02, tex=WOOD)
    for x in (-.65, .65):
        s.box(WOODD, (x, .95, 0), (.09, 1.92, .46), bevel=.02, tex=WOOD)
    for y in (.08, .66, 1.24, 1.88):
        s.box(WOODL, (0, y, 0), (1.32, .08, .48), bevel=.02, tex=WOOD)
    cols = [RED, SUN, BLUE, GREEN, '#ff8fc4', '#8f6fe0', WHITE]
    for y, n, off in ((.7, 7, 0), (1.28, 5, 3)):
        for i in range(n):
            hh = .34 + (i * 7 % 4) * .04; s.box(cols[(i + off) % 7], (-.52 + i * .125, y + hh / 2, .02), (.1, hh, .3), (0, 0, -.12 if i == n - 1 else 0), .015)
    s.ball(SUN, (.35, 1.42, .04), .13, gloss=.6).box(BLUE, (-.3, .26, .04), (.4, .28, .3), bevel=.04).box(RED, (.25, .24, .04), (.34, .24, .3), bevel=.04)
    o = Figure('home.f.sofa')
    o.clay(B(GREEN, (0, .36, 0), (1.9, .4, .86), r=.12), B(GREEN, (0, .74, -.34), (1.9, .8, .28), r=.13), B('#439c3f', (-.98, .5, .02), (.3, .66, .88), r=.13), B('#439c3f', (.98, .5, .02), (.3, .66, .88), r=.13), k=.03, tex=CLOTH, cell=.05)
    o.clay(B('#6cc65a', (-.42, .6, .08), (.8, .2, .72), r=.09), B('#6cc65a', (.42, .6, .08), (.8, .2, .72), r=.09), k=.01, tex=CLOTH, cell=.05).clay(B(SUN, (-.62, .86, -.08), (.42, .4, .16), (-.3, .3, .15), r=.07), tex=CLOTH, cell=.04)
    for x in (-.8, .8):
        for z in (-.3, .32):
            o.rod(WOODD, (x, .08, z), (.06, .18, .06), n=8, tex=WOOD)
    p = Figure('home.f.plant')
    p.lathe('#e07a4a', (0, 0, 0), [(.01, 0), (.2, 0), (.28, .36), (.32, .36), (.32, .44), (.26, .44), (.24, .38), (.01, .38)], n=22, tex=STONE)
    for i in range(9):
        a, e = i * 2.4, .25 + (i % 3) * .2; L = .62 + (i % 3) * .14
        x, z = math.sin(a), math.cos(a)
        p.tube('#3f9a43', [(0, .38, 0), (x * e * .4, .38 + L * .6, z * e * .4), (x * e, .38 + L, z * e)], .02, 5, tex=LEAF).ball(['#58b04a', '#6cc65a', '#46a040'][i % 3], (x * e * 1.15, .4 + L, z * e * 1.15), (.14, .03, .24), (.5, a, 0), 10, 6, tex=LEAF)
    w = Figure('home.f.stove')
    for i in range(18):
        a = i % 6; w.box(['#c8674a', '#b85a3f', '#d2765a'][(i * 5) % 3], (-.55 + (a if i // 6 else a) * .22, .15 + (i // 6) * .26, 0), (.21, .25, .62), bevel=.03, tex=STONE, split=0)
    w.box('#2a2430', (0, .36, .28), (.62, .52, .12), bevel=.04).box(WOODD, (0, .92, .04), (1.5, .12, .78), bevel=.03, tex=WOOD).box('#c8674a', (0, 1.55, -.06), (.72, 1.2, .46), bevel=.04, tex=STONE)
    for i in range(3):
        log(w, 0, .16 + (i == 2) * .11, .36 - (i % 2) * .1, .06, .4)
    w.ball('#ff8a1f', (0, .36, .36), (.16, .2, .06), glow=1).ball('#ffe27a', (0, .32, .4), (.09, .13, .05), glow=1).ball(BLUE, (-.5, 1.1, .1), (.1, .13, .1), gloss=.8).box(SUN, (.48, 1.1, .1), (.2, .24, .06), bevel=.02)
    d = Figure('home.f.toys')
    d.box(BLUE, (0, .28, 0), (.95, .52, .62), bevel=.05, gloss=.5)
    for i in range(4):
        d.box([SUN, RED, GREEN, WHITE][i], (-.33 + i * .22, .28, .32), (.16, .16, .03), bevel=.02, gloss=.6)
    d.ball(RED, (-.24, .66, 0), .22, gloss=.8).ring(WHITE, (-.24, .66, 0), .215, .03, (.4, .3, 0), 20, 6)
    teddy = Figure('home.teddy', ground=False).clay(E('#c98a52', (0, .68, 0), (.17, .2, .15)), E('#c98a52', (0, .95, .02), (.15, .14, .14)), E('#c98a52', (-.12, 1.07, 0), .06), E('#c98a52', (.12, 1.07, 0), .06), E('#f3d9b0', (0, .92, .14), (.07, .05, .05)), k=.03, tex=FUR, cell=.03).eyes(.99, .135, .06, .02)
    d.add(teddy, (.22, 0, 0)); teddy.drop()


def room():
    """Walls and floor. The front is open, that is where we look in."""
    for name, w, d, wall, low, floor in (('home.room.0', 9, 7, ['#c98f58', '#bf8450'], '#a06a3c', ['#e3b47c', '#d9a76c', '#ebc08c']), ('home.room.1', 12.5, 8.5, ['#cfe8f5', '#cfe8f5'], '#fff6e4', ['#eac493', '#dfb47e', '#f2cfa2'])):
        f = Figure(name, ground=False, ao=.35 if name[-1] == '0' else .22, reach=.8)
        n = round(d / .5)
        for i in range(n):
            f.box(floor[i * 2 % 3], (0, -.06, -d / 2 + (i + .5) * d / n), (w, .12, d / n * .97), bevel=.012, tex=WOOD, split=1.2)
        if name[-1] == '0':
            for i in range(9):
                y = .2 + i * .4
                f.rod(wall[i % 2], (0, y, -d / 2 - .1), (.21, w + .5, .21), SIDE, n=12, tex=WOOD, split=1.2)
                for s in (-1, 1):
                    f.rod(wall[i % 2], (s * (w / 2 + .1), y, 0), (.21, d + .3, .21), FORWARD, n=12, tex=WOOD, split=1.2)
        else:
            f.box(wall[0], (0, 1.9, -d / 2 - .1), (w + .4, 3.8, .2), bevel=.02, tex=STONE, split=.35)
            for s in (-1, 1):
                f.box(wall[0], (s * (w / 2 + .1), 1.9, 0), (.2, 3.8, d + .3), bevel=.02, tex=STONE, split=.35)
            for i in range(9):
                f.box('#b9dcee', (-w / 2 + (i + .5) * w / 9, 2.4, -d / 2 + .03), (.5, 2.6, .05), bevel=.01, split=0)
            f.box(low, (0, .5, -d / 2 + .03), (w, 1, .1), bevel=.02, tex=WOOD, split=1).box('#f4503f', (0, 1.04, -d / 2 + .05), (w, .1, .14), bevel=.02, tex=WOOD, split=1)
            for s in (-1, 1):
                f.box(low, (s * (w / 2 - .03), .5, 0), (.1, 1, d), bevel=.02, tex=WOOD, split=1).box('#f4503f', (s * (w / 2 - .05), 1.04, 0), (.14, .1, d), bevel=.02, tex=WOOD, split=1)
        for x in ((-w * .27, w * .27)):
            y, z = 2.25, -d / 2 + .12
            f.box(CREAM, (x, y, z), (1.75, 1.5, .14), bevel=.03, tex=WOOD).box('#a9def5', (x, y, z + .04), (1.45, 1.2, .1), bevel=.01, glow=.75, gloss=.9).ball('#7fcf6a', (x - .3, y - .52, z + .085), (.5, .3, .02), glow=.5).box(CREAM, (x, y, z + .1), (.07, 1.2, .06), bevel=.01).box(CREAM, (x, y, z + .1), (1.45, .07, .06), bevel=.01).box(CREAM, (x, y - .8, z + .1), (1.9, .1, .34), bevel=.03, tex=WOOD)
            for s in (-1, 1):
                f.sheet(RED, [[(x + s * .92 + (i - 2) * .09, 3.12 - (3 - j) * .55, z + .16 + math.sin(i * 2.2) * .04) for i in range(5)] for j in range(4)], tex=CLOTH)
            f.rod(GOLD, (x, 3.14, z + .16), (.035, 2.4, .035), SIDE, n=8, tex=METAL)
    m = Figure('home.mat', ao=.2)
    m.box('#8a6a3a', (0, .03, 0), (1.5, .06, .8), bevel=.02, tex=CLOTH).box('#c79a58', (0, .045, 0), (1.3, .06, .6), bevel=.02, tex=CLOTH)
    m.slab(RED, (0, .08, 0), [(-.22, .02), (0, .2), (.22, .02), (.14, .02), (.14, -.16), (-.14, -.16), (-.14, .02)], .03, (-math.pi / 2, 0, 0), .005, CLOTH)


MAKERS = [tools, wood, building, garden, furniture, room]
# What the island takes from the main game.
def main(only):
    store, made = HERE / '.cache', {}
    if only and store.exists():
        made = pickle.loads(store.read_bytes())
    shapes.ONLY = only
    for make in MAKERS:
        shapes.ALL.clear(); make()
        for name, fig in shapes.ALL.items():
            if fig.parts:
                made[name] = fig.pack(); print(f'{name:18} {made[name][0][1]:6} faces')
    store.write_bytes(pickle.dumps(made))
    head, blob, at = {}, [], 0
    for name, ((points, faces, *place), data) in sorted(made.items()):
        head[name] = [points, faces, at, *place]; blob.append(data); at += len(data)
    (HERE.parent.parent / 'game/home/models.js').write_text('// Built by art/home/home.py: figures only the home island uses; the rest come from the main game. name: [points, faces, where it starts, low corner, size]\nconst MORE_HEAD = ' + json.dumps(head, separators=(',', ':')) + ';\nconst MORE_DATA = "' + base64.b64encode(b''.join(blob)).decode() + '";\n', 'utf-8', newline='\n')


if __name__ == '__main__':
    main(tuple(a for a in sys.argv[1:] if not a.startswith('--')))
