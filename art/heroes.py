"""What heroes wear: clothes, boots and the magnet. Everything is modelled in place on the hero of art/blocks.py."""
import math
from shapes import *
from blocks import Toy, glasses, FOX, INK, RED, SUN, BLUE, GOLD, WHITE, LEAFG

TOP = .07     # hats sit on a flat head, this much above the old round one


def wardrobe():
    f = lambda n, **o: Toy('wear.' + n, o.pop('cell', .03), ground=False, reach=.25, **o)
    s = f('scarf')
    s.b(RED, (0, .845, 0), (.67, .13, .56), r=.045, tex=CLOTH)
    for x in (-.24, 0, .24):
        s.b('#ff7565', (x, .845, 0), (.1, .134, .566), r=.045, tex=CLOTH)
    s.b(RED, (.17, .67, .275), (.15, .32, .06), r=.02, tex=CLOTH).b('#ff7565', (.17, .62, .278), (.154, .07, .06), r=.012, tex=CLOTH).b('#ffd9d0', (.17, .5, .275), (.15, .04, .05), r=.01, tex=CLOTH)
    b = f('bow')
    b.bb(BLUE, (.13, .8, .275), (.2, .17, .08), (0, 0, .12), r=.03, tex=CLOTH).b('#2a5fb8', (0, .8, .29), (.09, .1, .09), r=.03, tex=CLOTH).bb(WHITE, (.1, .83, .318), (.035, .035, .01), r=.004, split=0).bb(WHITE, (.17, .77, .318), (.035, .035, .01), r=.004, split=0)
    h = f('hat')
    h.lathe('#d99a3d', (0, 1.5, 0), [(.0, .02), (.3, .02), (.5, -.01), (.58, .05), (.59, .08), (.5, .05), (.32, .07), (.32, .07), (.3, .24), (.24, .33), (.12, .31), (0, .28)], tex=CLOTH)
    h.ring(RED, (0, 1.615, 0), .318, .035, (1.57, 0, 0), tex=CLOTH).ball(GOLD, (0, 1.62, .345), (.04, .04, .02), gloss=1, tex=METAL)
    c = f('crown')
    c.lathe(GOLD, (0, 1.55, 0), [(.235, 0), (.27, 0), (.27, 0), (.285, .15), (.285, .15), (.255, .15), (.255, .15), (.235, 0)], n=30, tex=METAL)
    for i in range(6):
        a = i * math.tau / 6
        c.cone(GOLD, (math.sin(a) * .272, 1.77, math.cos(a) * .272), (.07, .18, .035), (0, a, 0), n=10, tex=METAL).ball([RED, '#38b6e0', LEAFG][i % 3], (math.sin(a) * .275, 1.875, math.cos(a) * .275), .034, u=10, v=8, gloss=1)
        c.ball([BLUE, RED, SUN][i % 3], (math.sin(a) * .287, 1.62, math.cos(a) * .287), (.032, .04, .032), u=10, v=8, gloss=1)
    p = f('pumpkin')
    p.clay(*[E('#f2801d' if i % 2 else '#ff9a2e', (math.sin(i * .785) * .17, 1.62, math.cos(i * .785) * .17), (.155, .2, .155)) for i in range(8)], k=.03, tex=PLAIN, gloss=.4)
    p.tube(LEAFG, [(0, 1.76, 0), (.01, 1.86, 0), (.07, 1.94, .02)], .04, end=.03).slab(LEAFG, (.13, 1.83, .06), [(0, 0), (.1, .06), (.2, 0), (.1, -.06)], .02, (-1.2, 0, 0), .01, LEAF)
    q = f('party')
    q.cone('#ff5fa2', (0, 1.77, 0), (.21, .5, .21), n=24, tex=CLOTH, split=.12)
    for i in range(14):
        t = i / 14
        q.ball([SUN, '#5fd0f0', WHITE][i % 3], (math.sin(i * 2.4) * .21 * (1 - t) * .98, 1.53 + t * .5, math.cos(i * 2.4) * .21 * (1 - t) * .98), .026, u=8, v=6)
    q.clay(*[E(SUN, (math.sin(i * 2.4) * .05, 2.04 + math.cos(i * 1.7) * .04, math.cos(i * 2.4) * .05), .045) for i in range(9)], k=.02, tex=CLOTH, cell=.02).ring(WHITE, (0, 1.53, 0), .21, .02, (1.57, 0, 0), tex=CLOTH)
    w = f('wizard')
    w.lathe('#4a3fb5', (0, 1.5, 0), [(0, .03), (.28, .02), (.55, -.02), (.56, .02), (.3, .06), (.26, .08), (.26, .08), (.2, .3), (.12, .52)], tex=CLOTH).tube('#4a3fb5', [(0, 2.0, 0), (.02, 2.12, 0), (.1, 2.21, .01), (.2, 2.2, .02)], .122, 14, end=.015, tex=CLOTH).ring(SUN, (0, 1.6, 0), .258, .025, (1.57, 0, 0), tex=CLOTH)
    star = [(math.sin(i * math.pi / 5) * (.07 if i % 2 == 0 else .03), math.cos(i * math.pi / 5) * (.07 if i % 2 == 0 else .03)) for i in range(10)]
    for x, y, z, r in [(0, 1.76, .225, 0), (.13, 1.9, .1, .9), (-.15, 1.7, .165, -.75), (-.09, 1.95, .1, -.6)]:
        w.slab(SUN, (x, y, z), star, .025, (-.25, r, 0), .005, glow=.35)
    for x in (h, c, p, q, w):
        x.parts = [(v + np.array([0, TOP, 0], np.float32), *rest) for v, *rest in x.parts]
    g = f('glasses', ao=0)
    glasses(g, INK, .03, .2, .2, .39, '#3f2f8a')
    k = f('cape', cell=.035)
    k.slab(RED, (0, .53, -.4), [(-.2, .42), (.2, .42), (.36, -.1), (.42, -.42), (.3, -.46), (.16, -.42), (0, -.47), (-.16, -.42), (-.3, -.46), (-.42, -.42), (-.36, -.1)], .05, (.3, 0, 0), .02, CLOTH, split=.16)
    k.b(WHITE, (0, .86, 0), (.68, .1, .57), r=.035, tex=CLOTH).b(GOLD, (0, .84, .29), (.11, .11, .05), r=.02, gloss=1, tex=METAL)
    n = f('wings', ao=.3)
    for x in (-1, 1):
        for (cx, cy, rx, ry, a, c1, c2) in [(.42, .98, .36, .27, .5, '#ff8fd0', '#ffd9f0'), (.36, .58, .26, .2, -.45, '#8fd8ff', '#dff5ff')]:
            n.ball(c1, (x * cx, cy, -.36), (rx, ry, .025), (0, x * .3, x * a), 20, 10, gloss=.7, glow=.15).ball(c2, (x * cx * 1.05, cy, -.36), (rx * .62, ry * .6, .036), (0, x * .3, x * a), 16, 8, gloss=.7, glow=.25)
    n.tube(INK, [(0, .5, -.34), (0, .8, -.34), (0, 1.05, -.34)], .035, 8)
    m = f('helmet')
    m.ring(WHITE, (0, .84, 0), .4, .055, (1.57, 0, 0), gloss=.9).ring(RED, (0, .765, 0), .385, .035, (1.57, 0, 0), gloss=.9).tube('#8d99a6', [(.5, 1.45, 0), (.56, 1.7, 0), (.58, 1.86, 0)], .016, 6).ball(RED, (.585, 1.92, 0), .06, gloss=1, glow=.4)
    v = f('hero')
    for y, h2 in ((1.405, .09), (1.13, .06)):
        v.b('#2456c9', (0, y, .372), (.82, h2, .03), r=.01, tex=CLOTH)
    v.b('#2456c9', (0, 1.265, .372), (.17, .22, .03), r=.008, tex=CLOTH).bb('#2456c9', (.335, 1.265, .372), (.16, .22, .03), r=.008, tex=CLOTH).bb('#2456c9', (.405, 1.275, 0), (.025, .24, .76), r=.008, tex=CLOTH).b('#2456c9', (0, 1.275, -.366), (.82, .24, .025), r=.008, tex=CLOTH)
    v.slab('#2456c9', (0, .53, -.4), [(-.2, .42), (.2, .42), (.42, -.42), (.21, -.46), (0, -.42), (-.21, -.46), (-.42, -.42)], .05, (.3, 0, 0), .02, CLOTH, split=.16)
    v.slab(SUN, (0, .58, -.445), [(math.sin(i * math.pi / 5) * (.17 if i % 2 == 0 else .075), math.cos(i * math.pi / 5) * (.17 if i % 2 == 0 else .075)) for i in range(10)], .03, (.3, math.pi, 0), .008, CLOTH)
    for i, (c, d) in enumerate([(RED, '#c23527'), (BLUE, '#255bb0'), (GOLD, '#e08c12')]):
        o = Toy(f'boot.{i}', .026, ground=False, reach=.2)
        o.b(c, (0, -.2, .04), (.3, .19, .4), r=.045, gloss=.6).b(c, (0, -.07, 0), (.28, .1, .31), r=.03, gloss=.6).b(WHITE, (0, -.035, 0), (.3, .06, .33), r=.02, tex=CLOTH).b(d, (0, -.285, .045), (.31, .05, .43), r=.015)
        if i == 1:
            o.box('#dfe8f0', (0, -.33, .06), (.035, .06, .5), bevel=.01, tex=METAL)
        if i == 2:
            for x in (-1, 1):
                o.rod(RED, (x * .19, -.15, -.06), (.05, .2, .05), n=12).cone('#ff9a2e', (x * .19, -.3, -.06), (.045, .12, .045), (math.pi, 0, 0), n=10, glow=.8)

    # The magnet Pip holds in the other paw. It opens forward.
    for i, (c, d, r) in enumerate([(RED, '#dfe8f0', .15), (BLUE, '#dfe8f0', .19), ('#8a4fd8', GOLD, .23)]):
        o = Figure(f'magnet.{i}', .03, ground=False, reach=.2)
        arc = [(math.cos(a) * r, 0, -math.sin(a) * r) for a in [k * math.pi / 8 for k in range(9)]]
        o.tube(c, [(r, 0, r * .75)] + arc + [(-r, 0, r * .75)], .055 + i * .012, 12, gloss=.8)
        for x in (-r, r):
            o.rod(d, (x, 0, r * .95), (.058 + i * .012, r * .55, .058 + i * .012), (1.5708, 0, 0), n=14, bevel=.01, tex=METAL)
        if i == 2:
            o.ball(SUN, (0, .06, -r), .06, gloss=1, glow=.5)


MAKERS = [wardrobe]
