"""What Pip carries: the tools and packs of the four islands, chests, stones and coins."""
import math
from shapes import *
from heroes import INK, RED, SUN, BLUE, GOLD, WHITE, LEAFG, WOODC, WOODD, CREAM

STEEL, STEELD, PURPLE = '#c3ccd6', '#7f8c99', '#b79cff'
AUTUMN = ['#e8641b', '#f7a11f', '#d63a1e', '#ffc93c', '#b8481a', '#f08326']
LEAF_OUTLINE = [(0, -.5), (.12, -.3), (.3, -.22), (.24, -.05), (.38, .12), (.2, .16), (.12, .34), (0, .55), (-.12, .34), (-.2, .16), (-.38, .12), (-.24, -.05), (-.3, -.22), (-.12, -.3)]
FORWARD = (math.pi / 2, 0, 0)


def scaled(points, k):
    return [(x * k, y * k) for x, y in points]


def tools():
    t = lambda n, c=.03, **o: Figure('tool.' + n, o.pop('cell', c), ground=False, reach=.2, **o)
    # Winter: from a candle to a small sun
    a = t('0.0')
    a.lathe(CREAM, (0, -.05, 0), [(0, 0), (.075, 0), (.08, .02), (.075, .25), (.07, .29), (.05, .285), (0, .27)], n=20, gloss=.5).lathe(GOLD, (0, -.1, 0), [(0, 0), (.13, 0), (.16, .03), (.15, .045), (.1, .03), (.09, .05), (0, .05)], n=24, tex=METAL).ring(GOLD, (.18, -.05, 0), (.045, .045, 1), .013, tex=METAL).tube(INK, [(0, .22, 0), (.005, .3, 0)], .01, 5)
    for i, (h, y) in enumerate([(.1, .16), (.07, .19), (.13, .13)]):
        a.ball(CREAM, (math.sin(i * 2.2) * .074, y, math.cos(i * 2.2) * .074), (.022, h * .6, .022), u=8, v=8, gloss=.6)
    a = t('0.1')
    a.tube(WOODC, [(0, -.38, 0), (.01, 0, 0), (0, .36, 0)], .042, 10, end=.055, tex=WOOD).lathe(STEELD, (0, .3, 0), [(.06, 0), (.09, .02), (.14, .1), (.15, .16), (.12, .17), (0, .13)], n=18, tex=METAL).ring(GOLD, (0, .33, 0), .085, .018, (1.57, 0, 0), tex=METAL)
    for i in range(3):
        a.ring('#6b4a2e', (0, -.3 + i * .05, 0), .044, .014, (1.57, 0, .1), 16, 6, tex=CLOTH)
    a = t('0.2')
    a.lathe(RED, (0, .1, -.12), [(0, 0), (.1, .01), (.16, .06), (.175, .14), (.165, .3), (.13, .42), (.13, .42), (.15, .43), (.155, .5), (.13, .53)], FORWARD, 26, gloss=.85).lathe(SUN, (0, .1, .36), [(.12, 0), (.15, .02), (.16, .1), (.14, .11), (.12, .02)], FORWARD, 26, gloss=.8)
    a.box('#39404f', (0, -.12, .02), (.1, .32, .13), (.18, 0, 0), .035, gloss=.4).box(SUN, (0, -.06, .1), (.05, .07, .03), (.18, 0, 0), .012, glow=.2)
    for i in range(5):
        a.ring('#b8331f', (0, .1, -.125), .025 + i * .028, .006, u=20, v=5)
    a.ball('#ffd98a', (0, .1, .37), (.135, .135, .03), glow=1)
    a = t('0.3', .034)
    a.lathe(BLUE, (0, .14, -.24), [(0, 0), (.16, .02), (.23, .1), (.24, .3), (.2, .46), (.15, .54)], FORWARD, 28, gloss=.85).lathe(GOLD, (0, .14, .28), [(.13, 0), (.15, .04), (.21, .16), (.33, .3), (.37, .33), (.35, .34), (.28, .28), (.12, .1)], FORWARD, 32, tex=METAL)
    a.ring(GOLD, (0, .14, .1), .225, .022, tex=METAL).ring(GOLD, (0, .14, -.1), .24, .022, tex=METAL).ball(RED, (0, .44, 0), .1, gloss=.9).lathe('#ffe9b0', (0, .33, 0), [(.03, 0), (.045, .04), (.06, .06)], n=14, tex=METAL).box(INK, (0, -.14, .02), (.09, .26, .12), (.15, 0, 0), .03).ball('#ffe27a', (0, .14, .42), (.17, .17, .05), glow=1)
    a = t('0.4', ao=.3)
    a.tube(GOLD, [(0, -.52, 0), (0, 0, 0), (0, .5, 0)], .05, 12, end=.04, tex=METAL).lathe(GOLD, (0, .46, 0), [(.04, 0), (.1, .05), (.08, .1), (.14, .16), (.1, .17)], n=20, tex=METAL).ball('#ffd23f', (0, .93, 0), .26, u=22, v=14, glow=1).ring(GOLD, (0, .93, 0), .4, .035, (.3, .4, 0), tex=METAL).ring(GOLD, (0, .93, 0), .46, .022, (1.5, .3, 0), tex=METAL)
    for i in range(10):
        q = i * math.tau / 10
        a.cone('#ffb01f', (math.sin(q) * .36, .93 + math.cos(q) * .36, 0), (.06, .18, .04), (0, 0, -q), n=8, glow=.9)
    # Autumn: sweeping and blowing
    a = t('1.0')
    a.tube(WOODC, [(0, .58, -.36), (0, .1, .16), (0, -.3, .62)], .038, 10, tex=WOOD).box(RED, (0, -.3, .64), (.62, .07, .08), (-.9, 0, 0), .02, gloss=.5)
    for i in range(9):
        a.tube(STEEL, [((i - 4) * .072, -.3, .66), ((i - 4) * .078, -.4, .74), ((i - 4) * .08, -.47, .7)], .012, 5, tex=METAL)
    a = t('1.1', .028)
    a.tube(WOODC, [(0, .58, -.36), (0, .1, .16), (0, -.15, .46)], .038, 10, tex=WOOD)
    for i in range(26):
        q, w = i * 2.39996, math.sqrt((i + .5) / 26)
        a.tube(['#e9b949', '#d9a232', '#f3cc6a'][i % 3], [(math.sin(q) * w * .05, -.14, .45), (math.sin(q) * w * .15, -.3, .6 + math.cos(q) * w * .06), (math.sin(q) * w * .24, -.47, .73 + math.cos(q) * w * .1)], .024, 5, end=.012, tex=WOOD)
    for y, z, w in [(-.15, .47, .062), (-.21, .52, .09)]:
        a.ring(RED, (0, y, z), (w, w, 1), .02, (.72, 0, 0), 18, 6, tex=CLOTH)
    a = t('1.2')
    a.tube(WOODC, [(0, -.32, 0), (0, .2, 0)], .04, 10, tex=WOOD).ball(GOLD, (0, .22, .02), .06, gloss=.9, tex=METAL)
    for i in range(9):
        q = (i - 4) * .27
        a.slab([RED, '#ffd9a0'][i % 2], (math.sin(q) * .3, .22 + math.cos(q) * .3, (i % 2) * .018), [(-.03, -.28), (.03, -.28), (.1, .3), (0, .34), (-.1, .3)], .016, (0, (i % 2 - .5) * .3, -q), .005, CLOTH)
        a.ball(GOLD, (math.sin(q) * .63, .22 + math.cos(q) * .63, .01), .02, u=8, v=6, tex=METAL)
    a = t('1.3')
    a.clay(E('#5fb356', (0, .1, -.02), (.22, .23, .27)), B('#5fb356', (0, .0, -.05), (.34, .22, .4), r=.06), k=.05, tex=PLAIN, gloss=.75).lathe('#39404f', (0, .08, .2), [(.13, 0), (.12, .1), (.095, .5), (.1, .6)], FORWARD, 22, gloss=.4).lathe(SUN, (0, .08, .78), [(.1, 0), (.14, .03), (.17, .14), (.15, .15), (.11, .03)], FORWARD, 24, gloss=.7).tube('#39404f', [(0, .28, -.2), (0, .42, -.12), (0, .42, .1), (0, .3, .17)], .035, 9)
    for i in range(4):
        a.box('#3f8a38', (.215, .12 - i * .05, -.02), (.02, .022, .2), bevel=.006)
    a.ball('#262c38', (0, .08, .82), (.12, .12, .03))
    a.ball(WHITE, (0, .1, -.285), (.12, .12, .02), gloss=.8)
    a = t('1.4', ao=.25)
    for i, r in enumerate([.1, .16, .23, .31, .4, .49]):
        a.ring(['#8fd6f2', '#ffffff'][i % 2], (math.sin(i * 1.7) * .05, .02 + i * .19, math.cos(i * 1.7) * .05), r, .045 + i * .006, (1.57 + math.sin(i) * .12, 0, 0), 30, 9, gloss=.8, glow=.25)
    for i in range(7):
        a.slab(AUTUMN[i % 6], (math.sin(i * 2.1) * (.2 + i * .05), .1 + i * .15, math.cos(i * 2.1) * (.2 + i * .05)), scaled(LEAF_OUTLINE, .24), .02, (.6 + i, i * 1.3, .4), .005, LEAF)
    # Sand: digging
    a = t('2.0')
    a.tube(STEEL, [(0, .42, -.22), (0, .1, .12), (0, -.12, .36)], .026, 9, tex=METAL).ball(STEEL, (0, -.18, .46), (.12, .05, .17), (.6, 0, 0), 18, 10, tex=METAL).ball(STEEL, (0, .45, -.25), (.055, .06, .03), (.9, 0, 0), tex=METAL).ball('#ffd98a', (0, -.145, .47), (.085, .05, .12), (.6, 0, 0), tex=SNOW)
    a = t('2.1')
    a.tube(RED, [(0, .32, -.12), (0, .12, .06), (0, 0, .2)], .055, 12, end=.05, gloss=.7).slab(BLUE, (0, -.1, .4), [(-.13, -.22), (.13, -.22), (.18, .1), (.13, .22), (0, .27), (-.13, .22), (-.18, .1)][::1], .045, (1.57 + .55, 0, 0), .018, gloss=.8)
    for s in (-1, 1):
        a.box(BLUE, (s * .15, -.05, .37), (.03, .11, .36), (.55, 0, 0), .012, gloss=.8)
    a.ball('#ffd98a', (0, -.06, .4), (.11, .06, .15), (.55, 0, 0), tex=SNOW)
    a = t('2.2')
    a.tube(WOODC, [(0, .6, -.42), (0, .14, .1), (0, -.2, .52)], .04, 10, tex=WOOD).tube(RED, [(-.13, .58, -.42), (-.14, .7, -.5), (0, .75, -.54), (.14, .7, -.5), (.13, .58, -.42), (0, .56, -.4), (-.13, .58, -.42)], .03, 8, gloss=.6)
    a.slab(STEEL, (0, -.38, .72), [(-.2, .24), (.2, .24), (.21, -.12), (.12, -.27), (0, -.33), (-.12, -.27), (-.21, -.12)], .035, (.95, 0, 0), .014, METAL).tube(STEELD, [(0, -.16, .5), (0, -.4, .73)], .045, 9, end=.015, tex=METAL)
    a = t('2.3')
    a.lathe(LEAFG, (0, .12, -.28), [(0, 0), (.15, .02), (.24, .1), (.25, .4), (.2, .5), (.13, .55)], FORWARD, 26, gloss=.8).lathe(SUN, (0, .12, .26), [(.12, 0), (.14, .06), (.24, .3), (.32, .42), (.3, .43), (.22, .32)], FORWARD, 28, gloss=.8).ring(WHITE, (0, .12, -.1), .245, .02).ring(WHITE, (0, .12, .06), .245, .02).ball(RED, (0, .4, -.05), .08, gloss=.9).box(INK, (0, -.15, 0), (.09, .26, .12), (.15, 0, 0), .03)
    a.ball('#262c38', (0, .12, .3), (.14, .14, .03))
    for i in range(6):
        a.ball('#ffd98a', (math.sin(i * 2.2) * .13, .12 + math.cos(i * 2.2) * .13, .66), .035, u=8, v=6, tex=SNOW)
    a = t('2.4', ao=.25)
    for i, r in enumerate([.1, .16, .23, .31, .4, .49]):
        a.ring(['#f3b64a', '#fff1c9'][i % 2], (math.sin(i * 1.7) * .05, .02 + i * .19, math.cos(i * 1.7) * .05), r, .045 + i * .006, (1.57 + math.sin(i) * .12, 0, 0), 30, 9, tex=SNOW, glow=.15)
    # Moon: dusting
    a = t('3.0', .026)
    a.tube(PURPLE, [(0, .42, -.26), (0, .1, .1), (0, -.1, .34)], .034, 10, gloss=.8).clay(*[E(['#ffe27a', '#ff9fd0', '#8ff0e0', '#b79cff'][i % 4], (math.sin(i * 2.4) * .12, -.2 + math.cos(i * 1.9) * .1, .46 + math.cos(i * 2.4) * .12), .1) for i in range(14)], k=.03, tex=CLOTH)
    a = t('3.1')
    a.lathe('#5fd0f0', (0, .1, -.24), [(0, 0), (.12, .02), (.17, .08), (.17, .42), (.13, .5)], FORWARD, 24, gloss=.85).lathe(WHITE, (0, .1, .26), [(.1, 0), (.12, .06), (.2, .2), (.19, .21), (.1, .08)], FORWARD, 24, gloss=.8).tube(INK, [(0, .26, -.16), (0, .36, -.08), (0, .36, .08), (0, .26, .14)], .028, 8).ball(RED, (0, .29, .04), .03, glow=.4).ball('#262c38', (0, .1, .29), (.115, .115, .03))
    a = t('3.2')
    a.clay(E('#ff8fc4', (0, .18, -.08), (.27, .26, .33)), k=.03, tex=PLAIN, gloss=.9).ring(SUN, (0, .18, -.08), .27, .03, gloss=.8).tube('#dfe6f2', [(0, .1, .22), (0, .1, .4), (0, -.02, .55), (0, -.1, .7)], .07, 12, gloss=.6).slab(INK, (0, -.13, .78), [(-.24, -.08), (.24, -.08), (.18, .1), (-.18, .1)], .1, (1.57, 0, 0), .03, gloss=.5).ball('#8fe6ff', (0, .32, .14), (.1, .1, .05), (-.7, 0, 0), gloss=1, glow=.4)
    for i in range(5):
        a.ring('#aab6cc', (0, .1 - max(0, i - 2) * .055, .24 + i * .075), .072, .013, (max(0, i - 2) * .25, 0, 0), 16, 6)
    a = t('3.3')
    a.tube(RED, [(-.27, .2, .32), (-.29, .2, .05), (-.18, .2, -.17), (0, .2, -.24), (.18, .2, -.17), (.29, .2, .05), (.27, .2, .32)], .1, 14, gloss=.85)
    for s in (-1, 1):
        a.rod(WHITE, (s * .272, .2, .4), (.105, .2, .105), FORWARD, bevel=.02, tex=METAL).ball('#ffe27a', (s * .27, .2, .6), (.05, .05, .05), glow=1)
        a.tube('#ffe27a', [(s * .27, .2, .6), (s * .1, .28, .66), (0, .18, .62)], .014, 5, glow=1)
    a.box(INK, (0, -.03, -.1), (.1, .36, .13), (.3, 0, 0), .035)
    a = t('3.4', ao=.25)
    for i, r in enumerate([.1, .16, .23, .31, .4, .49]):
        a.ring(['#ffe27a', '#ff9fd0', '#8ff0e0', '#b79cff'][i % 4], (math.sin(i * 1.7) * .05, .02 + i * .19, math.cos(i * 1.7) * .05), r, .045 + i * .006, (1.57 + math.sin(i) * .12, 0, 0), 30, 9, gloss=.9, glow=.6)


def buckles(p, x, y, z):
    for s in (-1, 1):
        p.box('#7a4b2c', (s * x, y, z), (.055, .3, .02), bevel=.008, tex=CLOTH).box(GOLD, (s * x, y - .03, z - .012), (.075, .055, .02), bevel=.008, tex=METAL)


def packs():
    p = lambda n, c=.034, **o: Figure('pack.' + n, c, ground=False, reach=.25, **o)
    # Winter: things that hold water. A window shows the water, z points to Pip's back.
    a = p('0.1')
    a.clay(B(BLUE, (0, 0, -.02), (.5, .5, .24), r=.09), B('#2f69c4', (0, -.1, -.15), (.34, .22, .12), r=.05), k=.03, tex=CLOTH).box('#2a5fb8', (0, .2, -.05), (.53, .16, .28), (.1, 0, 0), .05, CLOTH)
    buckles(a, .13, .1, -.2)
    a.ring('#2a5fb8', (0, .3, 0), .06, .02, tex=CLOTH).tube(WHITE, [(.2, .22, -.1), (.3, .42, -.1), (.22, .55, 0)], .02, 7)
    def bottle(f, x, c, z=-.1, h=.62, r=.15):
        f.lathe('#5fd0ee', (x, -h / 2 + .02, z), [(0, 0), (r * .8, 0), (r, .06), (r, .06), (r, h - .1), (r * .7, h), (0, h)], n=22, gloss=1, glow=.12).lathe(c, (x, -h / 2, z), [(0, -.02), (r * .9, -.02), (r * 1.08, .04), (r * 1.08, .1), (r * 1.0, .11)], n=22, gloss=.7).lathe(c, (x, h / 2 - .1, z), [(r * 1.06, 0), (r * 1.06, .06), (r * .8, .14), (r * .35, .16), (r * .35, .22), (0, .22)], n=22, gloss=.7)
        for i in range(3):
            f.ball(WHITE, (x + (i - 1) * .045, -.1 + i * .1, z - r * .97), .018, u=8, v=6, glow=.4)
    a = p('0.2')
    bottle(a, -.17, LEAFG); bottle(a, .17, LEAFG)
    a.box(INK, (0, .02, -.03), (.5, .1, .08), bevel=.02, tex=CLOTH).tube(SUN, [(-.17, .37, -.1), (0, .5, -.1), (.17, .37, -.1)], .024, 8)
    a = p('0.3', .036)
    a.lathe(WOODC, (0, -.32, -.16), [(0, 0), (.27, 0), (.27, 0), (.33, .2), (.35, .42), (.33, .66), (.28, .84), (.28, .84), (.24, .86), (.24, .82), (0, .8)], n=30, tex=WOOD).ball('#5fd0ee', (0, .5, -.16), (.25, .05, .25), gloss=1, glow=.15)
    for y, r in [(-.2, .31), (.1, .355), (.42, .312)]:
        a.ring(STEEL, (0, y, -.16), r, .026, (1.57, 0, 0), 30, 7, tex=METAL)
    for i in range(12):
        q = i * math.tau / 12
        a.tube('#74492a', [(math.sin(q) * .3, -.27, -.16 + math.cos(q) * .3), (math.sin(q) * .353, .1, -.16 + math.cos(q) * .353), (math.sin(q) * .3, .45, -.16 + math.cos(q) * .3)], .006, 4)
    a.rod(GOLD, (0, -.12, -.53), (.03, .12, .03), FORWARD, tex=METAL, n=12).box(GOLD, (0, -.06, -.56), (.1, .025, .025), tex=METAL)
    a = p('0.4', .036)
    for s in (-1, 1):
        a.lathe(GOLD, (s * .26, -.2, -.1), [(0, 0), (.14, 0), (.22, .06), (.225, .5), (.2, .64), (.12, .78), (0, .84)], n=24, tex=METAL).lathe(RED, (s * .26, .34, -.1), [(.222, 0), (.2, .12), (.12, .26), (.03, .33), (0, .33)], n=24, gloss=.8).ball('#5fd0ee', (s * .26, .1, -.31), (.09, .17, .03), gloss=1, glow=.2)
        a.lathe(STEELD, (s * .26, -.33, -.1), [(.13, 0), (.1, .06), (.08, .13)], n=18, tex=METAL).cone('#ff9a2e', (s * .26, -.45, -.1), (.1, .26, .1), (math.pi, 0, 0), n=14, glow=1).cone('#ffe27a', (s * .26, -.42, -.1), (.055, .16, .055), (math.pi, 0, 0), n=10, glow=1)
        for q in (.6, 2.5):
            a.slab(RED, (s * .26 + math.sin(q) * s * .24, -.12, -.1 - math.cos(q) * -.2), [(-.08, -.14), (.08, -.14), (0, .14)], .03, (0, q * s, 0), .01, gloss=.7)
    a.box(WHITE, (0, .12, -.03), (.2, .3, .12), bevel=.04, gloss=.6).ball(RED, (0, .12, -.1), .05, gloss=1, glow=.3)
    # Autumn: baskets
    def basket(f, x, z, r):
        for i in range(6):
            f.ring(['#c98b4a', '#b47838'][i % 2], (x, -r * .9 + i * r * .3, z), r * (.78 + i * .045), r * .17, (1.57, 0, 0), 22, 7, tex=WOOD)
        f.rod('#a86a30', (x, -r, z), (r * .74, .03, r * .74), tex=WOOD, bevel=0)
        for i in range(9):
            q = i * 2.4; w = r * .8 * math.sqrt(i / 9)
            f.slab(AUTUMN[i % 6], (x + math.sin(q) * w, r * .78 + (i % 3) * .03, z + math.cos(q) * w), scaled(LEAF_OUTLINE, r * .95), .018, (1.3 + math.sin(i) * .5, q, i), .005, LEAF)
    a = p('1.1'); basket(a, 0, -.1, .27); a.tube('#a86a30', [(-.24, .1, -.1), (-.18, .5, -.1), (0, .62, -.1), (.18, .5, -.1), (.24, .1, -.1)], .026, 8, tex=WOOD)
    a = p('1.2'); basket(a, -.25, -.1, .23); basket(a, .25, -.1, .23); a.box('#7a4b2c', (0, .02, 0), (.5, .09, .06), bevel=.02, tex=CLOTH)
    a = p('1.3', .04)
    a.clay(E('#84ad62', (0, .08, -.2), (.42, .5, .36)), E('#84ad62', (0, .5, -.18), (.2, .16, .18)), R('#84ad62', (0, .58, -.18), (0, .78, -.18), .12, .22), cut(E('#5f8544', (0, .86, -.18), (.19, .14, .19), k=.03)), k=.08, tex=CLOTH).ring(RED, (0, .64, -.18), .145, .035, (1.57, 0, 0), tex=CLOTH).slab('#ffc93c', (0, .1, -.565), scaled(LEAF_OUTLINE, .4), .03, (0, math.pi, .3), .01, LEAF)
    for i in range(6):
        a.slab(AUTUMN[i], (math.sin(i * 1.05) * .1, .85, -.18 + math.cos(i * 1.05) * .1), scaled(LEAF_OUTLINE, .26), .018, (.9, i * 1.05, .4), .005, LEAF)
    a = p('1.4', .04)
    for i in range(3):
        a.box(['#b0713c', '#a86b3c', '#bd7f49'][i], (0, -.12 + i * .15, -.2), (.76, .14, .46), bevel=.02, tex=WOOD)
    for s in (-1, 1):
        a.box('#74492a', (s * .36, .03, -.2), (.06, .48, .5), bevel=.015, tex=WOOD)
    for i in range(10):
        a.slab(AUTUMN[i % 6], ((i % 5 - 2) * .13, .28 + (i % 3) * .03, -.3 + (i > 4) * .2), scaled(LEAF_OUTLINE, .32), .02, (1.3, i * 1.3, i), .006, LEAF)
    for i in range(10):
        q = i * math.tau / 10
        a.ball([RED, '#ffd9a0'][i % 2], (math.sin(q) * .15, 1.42, -.2 + math.cos(q) * .15), (.2, .4, .2), u=14, v=12, tex=CLOTH)
    a.tube(INK, [(-.3, .28, -.2), (-.14, 1.06, -.2)], .01, 4).tube(INK, [(.3, .28, -.2), (.14, 1.06, -.2)], .01, 4).rod(WOODC, (0, 1.02, -.2), (.1, .1, .1), n=14, tex=WOOD)
    # Sand: pails
    def pail(f, x, y, z, r, c):
        f.lathe(c, (x, y - r, z), [(0, 0), (r * .72, 0), (r * .72, 0), (r, r * 1.75), (r * 1.1, r * 1.78), (r * 1.1, r * 1.9), (r * .96, r * 1.9), (r * .94, r * 1.6)], n=24, gloss=.85).ball('#ffd98a', (x, y + r * .72, z), (r * .93, r * .45, r * .93), tex=SNOW).tube(WHITE, [(x - r * 1.05, y + r * .75, z), (x - r * .7, y + r * 1.6, z), (x, y + r * 1.95, z), (x + r * .7, y + r * 1.6, z), (x + r * 1.05, y + r * .75, z)], r * .07, 7)
        star = [(math.sin(i * math.pi / 5) * (r * .42 if i % 2 == 0 else r * .2), math.cos(i * math.pi / 5) * (r * .42 if i % 2 == 0 else r * .2)) for i in range(10)]
        f.slab(SUN, (x, y - r * .05, z - r * .9), star, r * .1, (-.12, math.pi, 0), .008, gloss=.6)
    a = p('2.1'); pail(a, 0, -.02, -.1, .28, RED)
    a = p('2.2'); pail(a, -.27, 0, -.1, .23, RED); pail(a, .27, 0, -.1, .23, BLUE); a.box('#7a4b2c', (0, .02, 0), (.5, .09, .06), bevel=.02, tex=CLOTH)
    a = p('2.3', .04)
    a.clay(E('#e0bb7e', (0, .08, -.2), (.42, .5, .36)), E('#e0bb7e', (0, .5, -.18), (.2, .16, .18)), R('#e0bb7e', (0, .58, -.18), (0, .78, -.18), .12, .22), E('#ffe3a0', (0, .84, -.18), (.17, .1, .17), k=.01), k=.08, tex=CLOTH).ring(BLUE, (0, .64, -.18), .145, .035, (1.57, 0, 0), tex=CLOTH).box('#c48c48', (.12, .02, -.52), (.2, .2, .04), (0, .25, .1), .015, CLOTH)
    a = p('2.4', .04)
    a.box(BLUE, (0, .05, -.2), (.78, .48, .48), bevel=.05, gloss=.7).box(WHITE, (0, .28, -.2), (.84, .08, .54), bevel=.03, gloss=.7).ball('#ffd98a', (0, .33, -.2), (.33, .16, .2), tex=SNOW)
    for x, c, y in [(-.34, RED, 1.25), (0, SUN, 1.5), (.34, LEAFG, 1.25)]:
        a.tube(WHITE, [(x * .6, .3, -.2), (x, y - .28, -.2)], .008, 4).ball(c, (x, y, -.2), (.21, .26, .21), u=18, v=12, gloss=.95).cone(c, (x, y - .27, -.2), (.03, .05, .03), n=8, gloss=.9)
    # Moon: stardust tanks
    def tank(f, x, y, z, r, c):
        f.lathe('#eef1fb', (x, y - r * 1.4, z), [(0, 0), (r * .7, .0), (r, r * .4), (r, r * 2.4), (r * .7, r * 2.8), (0, r * 2.9)], n=22, gloss=.85).ring(c, (x, y - r * .7, z), r * 1.0, r * .14, (1.57, 0, 0), gloss=.8).ring(c, (x, y + r * .8, z), r * 1.0, r * .14, (1.57, 0, 0), gloss=.8).ball('#ffe27a', (x, y, z - r * .85), (r * .42, r * .55, r * .25), gloss=1, glow=.8).lathe(c, (x, y + r * 1.4, z), [(r * .4, 0), (r * .4, r * .3), (r * .2, r * .4), (0, r * .4)], n=14, gloss=.7)
    a = p('3.1'); tank(a, 0, .02, -.12, .22, BLUE)
    a = p('3.2'); tank(a, -.2, .02, -.12, .19, '#ff7fae'); tank(a, .2, .02, -.12, .19, '#ff7fae')
    a = p('3.3', .038)
    a.ball('#8577dc', (0, .2, -.22), .4, u=26, v=18, tex=STONE).ring(SUN, (0, .2, -.22), .55, .035, (1.25, .2, 0), 36, 8, gloss=.8).ring('#ffd9a0', (0, .2, -.22), .64, .02, (1.25, .2, 0), 36, 6, gloss=.8)
    for i in range(7):
        q, y = i * 2.4, -.25 + i * .1
        a.ball('#6b5dc4', (math.sin(q) * .36 * math.sqrt(1 - (y / .42) ** 2), .2 + y, -.22 + math.cos(q) * .36 * math.sqrt(1 - (y / .42) ** 2)), .06 + i % 3 * .02, u=10, v=8, tex=STONE)
    a = p('3.4', .038)
    for x, r, c in [(-.27, .19, RED), (.27, .19, RED), (0, .25, SUN)]:
        tank(a, x, .12, -.12, r, c); a.cone('#ff9a2e', (x, -.36, -.12), (r * .5, .34, r * .5), (math.pi, 0, 0), n=14, glow=1).cone('#ffe27a', (x, -.32, -.12), (r * .28, .2, r * .28), (math.pi, 0, 0), n=10, glow=1)


def finds():
    a = Figure('flame', ao=0, ground=False)
    a.lathe('#ff8a1f', (0, 0, 0), [(0, 0), (.6, .1), (1, .7), (.8, 1.5), (.3, 2.4), (0, 2.9)], n=14, glow=1).lathe('#ffc93c', (0, .05, .3), [(0, 0), (.45, .1), (.68, .6), (.45, 1.2), (.1, 1.8), (0, 1.9)], n=12, glow=1).lathe('#fff3c4', (0, .1, .62), [(0, 0), (.25, .08), (.36, .4), (.2, .8), (0, 1.05)], n=10, glow=1)
    a = Figure('chest', .04)
    for i in range(4):
        a.box(['#a86b3c', '#9c6034', '#b47743', '#a4683a'][i], (0, .1 + i * .13, 0), (1, .125, .7), bevel=.02, tex=WOOD)
    for x in (-.47, .47):
        a.box(GOLD, (x, .3, 0), (.09, .62, .75), bevel=.02, tex=METAL)
    a.box(GOLD, (0, .57, 0), (1.05, .07, .76), bevel=.02, tex=METAL).box(GOLD, (0, .47, .37), (.24, .26, .05), bevel=.03, tex=METAL).box(INK, (0, .45, .4), (.05, .1, .02), bevel=.01).ball(INK, (0, .49, .4), (.04, .04, .012))
    for x in (-.47, .47):
        for y in (.1, .32, .5):
            a.ball('#ffe08a', (x, y, .38), .024, u=8, v=6, tex=METAL)
    for i in range(16):
        q = i * 2.4; w = math.sqrt(i / 16)
        a.rod('#ffcb3d', (math.sin(q) * w * .4, .57 + (1 - w) * .1, math.cos(q) * w * .26), (.09, .028, .09), (.4 * math.cos(q), 0, -.4 * math.sin(q)), n=14, bevel=.008, tex=METAL, glow=.15)
    l = Figure('chest.lid', .04, ground=False)
    for i in range(6):
        q = -math.pi / 2 + (i + .5) * math.pi / 6
        l.box(['#a86b3c', '#b47743'][i % 2], (0, .05 + math.cos(q) * .28, .35 + math.sin(q) * .33), (1, .06, .2), (q, 0, 0), .015, WOOD)
    for x in (-.47, 0, .47):
        l.tube(GOLD, [(x, .06, .0), (x, .24, .1), (x, .36, .35), (x, .24, .6), (x, .06, .7)], .04, 6, tex=METAL)
    for n, c, d in [('gem.0', '#ffb01f', '#ffe27a'), ('gem.1', '#37b6e8', '#a7e6fb'), ('gem.2', '#ff7a3d', '#ffc27a'), ('gem.3', '#ff7fd8', '#ffd0f2')]:
        a = Figure(n, .05)
        a.gem(c, (0, .85, 0), (.42, .82, .42), glow=.35).gem(d, (.42, .42, .1), (.2, .46, .2), (0, 0, -.45), glow=.35).gem(d, (-.38, .38, .14), (.18, .42, .18), (0, .4, .45), glow=.35).gem(c, (.1, .3, .4), (.14, .34, .14), (.55, 0, 0), glow=.35).clay(E('#9aa7b5', (0, .04, 0), (.62, .14, .5)), tex=STONE, cell=.07)
    a = Figure('coin', ao=.3, ground=False)
    a.rod('#ffc02e', (0, 0, 0), (1, .28, 1), FORWARD, n=26, bevel=.07, tex=METAL).ring('#fff0b0', (0, 0, .13), .74, .06, u=26, v=6, tex=METAL)
    a.slab('#fff0b0', (0, 0, .14), [(math.sin(i * math.pi / 5) * (.5 if i % 2 == 0 else .22), math.cos(i * math.pi / 5) * (.5 if i % 2 == 0 else .22)) for i in range(10)], .09, bevel=.02, tex=METAL)
    # A surprise under the snow: the box shakes before it opens.
    a = Figure('gift', .05)
    a.box('#ff5f6d', (0, .36, 0), (.8, .7, .8), bevel=.05, tex=CLOTH, gloss=.3).box(SUN, (0, .36, 0), (.18, .72, .82), bevel=.01, tex=CLOTH).box(SUN, (0, .36, 0), (.82, .72, .18), bevel=.01, tex=CLOTH)
    for i in range(12):
        a.ball(WHITE, (((i * 7) % 5 - 2) * .15 + (.05 if i % 2 else -.05), .12 + (i % 4) * .15, .405), (.028, .028, .008), u=8, v=5)
    l = Figure('gift.lid', .045, ground=False)
    l.box('#ff7a86', (0, .06, 0), (.92, .16, .92), bevel=.04, tex=CLOTH, gloss=.3).box(SUN, (0, .065, 0), (.19, .17, .94), bevel=.01, tex=CLOTH).box(SUN, (0, .065, 0), (.94, .17, .19), bevel=.01, tex=CLOTH)
    for s in (-1, 1):
        l.tube(SUN, [(0, .14, 0), (s * .16, .34, .04), (s * .34, .34, .06), (s * .3, .18, .05), (0, .15, 0)], .045, 8, tex=CLOTH)
    l.ball('#ffd98a', (0, .17, 0), .075, tex=CLOTH)
    # Treasures for the album
    f = lambda n: Figure('find.' + n, .035)
    a = f('mitten'); a.clay(E(RED, (0, .42, 0), (.26, .32, .13)), E(RED, (.25, .34, 0), (.1, .18, .1), (0, 0, -.5)), B(WHITE, (0, .1, 0), (.42, .2, .24), r=.08), k=.04, tex=CLOTH).slab(WHITE, (0, .46, .125), [(math.sin(i * math.pi / 6) * (.14 if i % 2 == 0 else .05), math.cos(i * math.pi / 6) * (.14 if i % 2 == 0 else .05)) for i in range(12)], .02, bevel=.005, tex=CLOTH)
    a = f('star'); a.slab(SUN, (0, .42, 0), [(math.sin(i * math.pi / 5) * (.42 if i % 2 == 0 else .2), math.cos(i * math.pi / 5) * (.42 if i % 2 == 0 else .2)) for i in range(10)], .18, bevel=.05, gloss=.9, glow=.4).eyes(.44, .09, .09, .035).smile(.36, .1, .06, .01, .6)
    a = f('shell'); a.clay(*[R(['#ff9fb0', '#ffc4cd'][i % 2], (0, .08, 0), (math.sin((i - 3) * .36) * .42, .1 + math.cos((i - 3) * .36) * .46, -.02), .07, .1, 1.2) for i in range(7)], k=.02, tex=PLAIN, gloss=.8).ball(WHITE, (0, .1, .13), .08, gloss=1)
    a = f('key'); a.ring(GOLD, (0, .62, 0), .17, .05, tex=METAL).rod(GOLD, (0, .28, 0), (.045, .42, .045), tex=METAL).box(GOLD, (.1, .12, 0), (.16, .07, .06), tex=METAL).box(GOLD, (.08, .24, 0), (.12, .06, .06), tex=METAL).ball(RED, (0, .62, 0), .08, gloss=1, glow=.2)
    a = f('bell'); a.lathe(GOLD, (0, .1, 0), [(.32, 0), (.36, .02), (.3, .1), (.23, .3), (.17, .48), (.06, .56), (0, .57)], n=26, tex=METAL).ball('#c98500', (0, .1, 0), .08, tex=METAL).ring(RED, (0, .72, 0), .06, .02, tex=CLOTH).tube(RED, [(-.2, .6, .08), (0, .68, .05), (.2, .6, .08)], .035, 7, tex=CLOTH)
    a = f('horn'); a.tube('#d99a3d', [(-.3, .5, 0), (-.05, .3, 0), (.15, .2, 0), (.38, .34, 0)], .04, 14, end=.17, tex=METAL).ring(GOLD, (.42, .37, 0), .17, .035, (0, 1.0, 0), tex=METAL)
    a = f('duck'); a.clay(E('#ffd23f', (0, .24, 0), (.24, .2, .3)), E('#ffd23f', (0, .52, .14), (.18, .17, .17)), R('#ffd23f', (0, .28, -.24), (0, .44, -.38), .1, .03), k=.06, tex=PLAIN, gloss=.9).eyes(.56, .285, .07, .032).ball('#f27a2a', (0, .49, .32), (.08, .03, .07), gloss=.8)
    a = f('acorn'); a.lathe('#c98140', (0, .05, 0), [(0, 0), (.04, .02), (.18, .12), (.24, .28), (.23, .4)], n=22, gloss=.6).lathe('#7a4b2c', (0, .4, 0), [(.26, 0), (.28, .05), (.2, .15), (.06, .21), (0, .22)], n=22, tex=WOOD).tube('#7a4b2c', [(0, .6, 0), (.03, .72, 0)], .025, 6)
    a = f('fish'); a.clay(E('#38b6e0', (0, .34, 0), (.13, .2, .32)), R('#ff9a2e', (0, .34, -.28), (0, .52, -.46), .06, .05, 1), R('#ff9a2e', (0, .34, -.28), (0, .16, -.46), .06, .05, 1), R('#ff9a2e', (0, .5, .02), (0, .62, -.12), .05, .03), P(WHITE, (0, .22, .1), (.2, .12, .26), .3), k=.05, tex=PLAIN, gloss=.95)
    for s in (-1, 1): a.ball(WHITE, (s * .1, .39, .18), .045, gloss=1).ball(INK, (s * .13, .39, .195), .028, gloss=1)
    a = f('cup'); a.lathe(GOLD, (0, 0, 0), [(0, 0), (.2, 0), (.2, .06), (.07, .1), (.05, .22), (.12, .3), (.26, .42), (.29, .68), (.27, .68), (.22, .44), (0, .36)], n=28, tex=METAL).ring(GOLD, (.3, .52, 0), (.1, .13, 1), .025, tex=METAL).ring(GOLD, (-.3, .52, 0), (.1, .13, 1), .025, tex=METAL)
    a = f('kite'); a.slab('#ff5fa2', (0, .5, 0), [(0, .45), (.3, .1), (0, -.4), (-.3, .1)], .04, (0, 0, .2), .01, CLOTH).slab(SUN, (0, .5, .02), [(0, .45), (.02, .1), (0, -.4), (-.3, .1)], .03, (0, 0, .2), .006, CLOTH).tube(BLUE, [(.08, .1, 0), (.2, .02, .05), (.05, .02, .14), (.22, .02, .24)], .015, 6)
    a = f('diamond'); a.gem('#5fd0f0', (0, .36, 0), (.34, .36, .34), n=8, light='#ffffff', glow=.4)


def goods():
    """What is counted in the tasks, and the pouch Pip starts with."""
    a = Figure('pack.0', .034, ground=False, reach=.25)
    a.clay(B('#c98b4a', (0, -.08, -.06), (.36, .3, .2), r=.08), E('#b47838', (0, .02, -.1), (.2, .1, .14)), k=.03, tex=CLOTH).ball(GOLD, (0, -.05, -.225), (.04, .04, .02), tex=METAL).tube('#8a5426', [(-.3, .1, .28), (-.2, .06, 0), (0, .05, -.08), (.2, .06, 0), (.3, .1, .28)], .03, 6, tex=CLOTH)
    f = lambda n, c=.045, **o: Figure('item.' + n, c, **o)
    a = f('jar')
    a.lathe('#59c8ee', (0, 0, 0), [(0, 0), (.3, 0), (.36, .06), (.37, .5), (.33, .6)], n=26, gloss=1, glow=.12).lathe('#e8f7fc', (0, 0, 0), [(.375, .5), (.37, .62), (.27, .74), (.27, .8)], n=26, gloss=1).lathe(RED, (0, .76, 0), [(.3, 0), (.31, 0), (.31, .12), (.29, .15), (0, .15)], n=26, gloss=.7)
    for i in range(5):
        a.ball(WHITE, ((i - 2) * .1, .16 + (i * 3 % 5) * .08, .36 - abs(i - 2) * .05), .03, u=8, v=6, glow=.5)
    a = f('apple')
    a.clay(E('#ee4035', (-.11, .33, 0), (.27, .32, .3)), E('#ee4035', (.11, .33, 0), (.27, .32, .3)), cut(E('#c93024', (0, .68, 0), (.12, .1, .12), k=.08)), k=.1, tex=PLAIN, gloss=.85).tube(WOODD, [(0, .52, 0), (.02, .68, 0), (.07, .78, 0)], .03, 6, tex=WOOD).slab(LEAFG, (.2, .74, 0), [(-.14, 0), (0, .08), (.16, .02), (0, -.07)], .03, (.4, 0, .3), .01, LEAF)
    a = f('snowball')
    a.ball('#f7fbff', (0, .32, 0), .34, u=22, v=14, tex=SNOW)
    for i in range(7):
        a.ball(WHITE, (math.sin(i * 2.4) * .28, .3 + math.cos(i * 1.9) * .18, .1 + math.cos(i * 2.4) * .18), .09, u=10, v=7, tex=SNOW)
    a = f('cake')
    a.lathe('#d9925a', (0, 0, 0), [(.2, 0), (.27, .3), (.27, .3), (.2, .3)], n=18, tex=CLOTH).clay(E('#ff9fc4', (0, .36, 0), (.32, .16, .32)), E('#ffb6d2', (0, .5, 0), (.22, .13, .22)), E('#ffd0e2', (0, .62, 0), (.11, .1, .11)), k=.03, tex=PLAIN, gloss=.4).ball(RED, (0, .74, 0), .08, gloss=1)
    for i in range(9):
        a.ball([SUN, BLUE, WHITE][i % 3], (math.sin(i * 2.4) * .26, .42 + (i % 3) * .05, math.cos(i * 2.4) * .26), .025, u=6, v=5)
    a = f('kid')   # a photo frame for a child without a photo
    a.rod('#ffd98a', (0, .4, 0), (.4, .06, .4), FORWARD, n=28, bevel=.02).ball('#f7c59a', (0, .46, .06), (.2, .22, .06)).clay(E('#7a4b2c', (0, .58, .06), (.22, .13, .08)), tex=FUR).eyes(.46, .115, .07, .025).smile(.4, .115, .06, .01, .6).ball(BLUE, (0, .16, .03), (.26, .13, .05))


MAKERS = [tools, packs, finds, goods]
