"""Soft sounds made by calculation: the voices of the animals and the little pops of melting. Nothing is recorded, so nobody else
has rights to them. They are meant to be toy voices: short, quiet, without sharp high notes. Used by art/sounds.py.
"""
import numpy as np

RATE = 32000


def line(points, n):
    """A smooth curve through evenly spaced values."""
    points = np.atleast_1d(np.array(points, float))
    if len(points) == 1:
        return np.full(n, points[0])
    t = np.linspace(0, len(points) - 1, n)
    i = np.minimum(t.astype(int), len(points) - 2)
    f = t - i
    f = f * f * (3 - 2 * f)
    return points[i] * (1 - f) + points[i + 1] * f


def noise(n, seed=1):
    return np.random.default_rng(seed).uniform(-1, 1, n)


def ring(x, freq, wide):
    """A resonance that may move: the shape of a mouth."""
    n, y = len(x), np.zeros(len(x))
    r = np.exp(-np.pi * line(wide, n) / RATE)
    a, b = 2 * r * np.cos(2 * np.pi * line(freq, n) / RATE), -r * r
    g = (1 - r) * np.sqrt(1 - 2 * r * np.cos(4 * np.pi * line(freq, n) / RATE) + r * r)
    p = q = 0.0
    for i in range(n):
        v = g[i] * x[i] + a[i] * p + b[i] * q
        y[i] = v
        q, p = p, v
    return y


def soft(x, top):
    """Takes the high notes away."""
    k = 1 - np.exp(-2 * np.pi * top / RATE)
    for _ in range(2):
        y, v = np.empty(len(x)), 0.0
        for i, s in enumerate(x):
            v += k * (s - v)
            y[i] = v
        x = y
    return x


def shape(n, rise=.02, fall=.08):
    t = np.arange(n) / RATE
    return np.minimum(1, t / rise) ** 1.5 * np.minimum(1, (t[-1] - t + 1e-4) / fall) ** 1.5


def call(long, pitch, mouth, air=0, buzz=0, depth=.6, shake=0, tone=.6, rise=.02, fall=.08, seed=1):
    """One syllable. mouth: resonances (frequencies, how wide, how strong). buzz: rattle in Hz. shake: vibrato. tone: 0 whistle, 1 reedy."""
    n = int(long * RATE)
    t = np.arange(n) / RATE
    f = line(pitch, n) * (1 + shake * np.sin(2 * np.pi * 6.5 * t))
    p = np.cumsum(f) / RATE
    x = np.sin(2 * np.pi * p) * (1 - tone)
    if tone:
        x += tone * sum(np.sin(2 * np.pi * k * p) / k for k in range(1, 14))
    x = x * (1 - air) + noise(n, seed) * air
    if buzz:
        x *= 1 - depth * (.5 + .5 * np.sin(2 * np.pi * buzz * t))
    y = sum(ring(x, m[0], m[1]) * m[2] for m in mouth) if mouth else x
    return y / max(1e-6, np.abs(y).max()) * shape(n, rise, fall)


def row(*parts):
    """Syllables at their moments: (start, loudness, sound)."""
    n = max(int(s * RATE) + len(x) for s, _, x in parts) + int(.03 * RATE)
    out = np.zeros(n)
    for s, g, x in parts:
        i = int(s * RATE)
        out[i:i + len(x)] += g * x
    return out


def pluck(freq, long=.35, bright=.35, start=1.0):
    """A soft wooden or bell note."""
    n = int(long * RATE)
    t = np.arange(n) / RATE
    f = freq * (1 + (start - 1) * np.exp(-t * 60))
    p = 2 * np.pi * np.cumsum(f) / RATE
    return (np.sin(p) * np.exp(-t * 11) + bright * np.sin(p * 3.93) * np.exp(-t * 38) + bright * .4 * np.sin(p * 2) * np.exp(-t * 20)) * np.minimum(1, t / .004) * np.minimum(1, (t[-1] - t + 1e-4) / .05)


def puff(long=.22, freq=(500, 900, 400), seed=3):
    n = int(long * RATE)
    return ring(noise(n, seed), freq, 420) * shape(n, .06, .13) * 4


def echo(x, late=.09, much=.25):
    n = int(late * RATE)
    y = np.concatenate([x, np.zeros(n * 2)])
    y[n:n + len(x)] += x * much
    y[2 * n:2 * n + len(x)] += x * much * much
    return y


VOICE = {
    'bunny': lambda: row(*[(i * .13, 1 - i * .15, call(.075, (900, 1250, 1050), [((1200,), 500, 1)], tone=.15, rise=.012, fall=.04)) for i in range(3)]),
    'penguin': lambda: row(*[(s, g, call(.15, (330, 430, 350), [((800, 1000, 750), 180, 1), ((1700,), 300, .3)], buzz=52, depth=.5, tone=.8)) for s, g in ((0, .8), (.2, 1))]),
    'chick': lambda: row(*[(s, g, call(.085, (1750, 2150, 1700), [], tone=0, rise=.015, fall=.05)) for s, g in ((0, .7), (.13, 1), (.31, .8))]),
    'bear': lambda: call(.6, (120, 165, 125), [((380, 620, 340), 130, 1), ((1000,), 260, .35)], buzz=24, depth=.45, air=.05, tone=.9, rise=.07, fall=.2),
    'pig': lambda: row((0, .8, call(.16, (190, 300, 210), [((420, 1100, 500), 200, 1)], air=.22, buzz=34, depth=.4, tone=.9)), (.21, 1, call(.2, (200, 330, 180), [((450, 1200, 420), 200, 1)], air=.22, buzz=34, depth=.4, tone=.9))),
    'seal': lambda: row((0, .9, call(.17, (270, 390, 290), [((600, 1000, 600), 170, 1), ((1600,), 300, .25)], buzz=31, depth=.45, air=.05, tone=.9)), (.26, 1, call(.24, (280, 410, 260), [((600, 1050, 520), 170, 1), ((1600,), 300, .25)], buzz=31, depth=.45, air=.05, tone=.9))),
    'hedgehog': lambda: row(*[(s, g, ring(noise(int(.07 * RATE), i + 5), (1100, 1700), 420) * shape(int(.07 * RATE), .02, .03)) for i, (s, g) in enumerate(((0, .7), (.11, .9), (.22, .7), (.4, 1), (.5, .8)))]),
    'frog': lambda: row((0, .9, call(.15, (170, 230), [((520, 900), 160, 1), ((1500,), 260, .3)], buzz=46, depth=.8, tone=.9)), (.19, 1, call(.13, (240, 330), [((800, 1250), 180, 1)], buzz=46, depth=.7, tone=.9))),
    'owl': lambda: row((0, .8, call(.24, (350, 370, 345), [((400,), 260, 1)], air=.03, tone=.12, rise=.06, fall=.1)), (.36, .6, call(.14, (360, 350), [((400,), 260, 1)], air=.03, tone=.12, rise=.05, fall=.07)), (.55, 1, call(.42, (365, 385, 330), [((400,), 260, 1)], air=.03, tone=.12, rise=.07, fall=.2))),
    'turtle': lambda: call(.62, (170, 210, 240, 180), [((320, 560, 300), 120, 1)], tone=.5, rise=.12, fall=.24),
    'squirrel': lambda: row(*[(i * .095, .7 + .3 * (i % 2), call(.05, (820, 1150, 700), [((1300,), 500, 1)], air=.15, tone=.4, rise=.008, fall=.03)) for i in range(5)]),
    'raccoon': lambda: row((0, .8, call(.34, (270, 330, 290), [((600, 900, 650), 200, 1)], buzz=21, depth=.85, tone=.8)), (.4, 1, call(.2, (340, 440, 330), [((700, 1100, 600), 200, 1)], buzz=21, depth=.7, tone=.8))),
    'camel': lambda: call(.75, (120, 140, 105), [((420, 640, 360), 130, 1), ((1200,), 240, .3)], buzz=17, depth=.6, tone=.9, air=.03, rise=.08, fall=.22),
    'parrot': lambda: row((0, .8, call(.15, (520, 640, 560), [((900, 1250, 950), 240, 1)], buzz=44, depth=.7, tone=.8)), (.2, 1, call(.27, (560, 720, 480), [((950, 1400, 800), 240, 1)], buzz=40, depth=.6, tone=.8))),
    'crab': lambda: row(*[(s, g, pluck(f, .12, .5)) for s, g, f in ((0, .8, 700), (.11, 1, 880), (.3, .8, 700), (.41, 1, 880))]),
    'elephant': lambda: call(.62, (300, 450, 520, 430), [((620, 1050, 900), 220, 1), ((1700,), 320, .25)], tone=1, shake=.012, rise=.05, fall=.2),
    'monkey': lambda: row((0, .8, call(.12, (360, 430), [((420,), 160, 1)], tone=.4)), (.16, .8, call(.12, (380, 460), [((430,), 160, 1)], tone=.4)), (.33, 1, call(.16, (560, 700, 560), [((850, 1050), 220, 1)], tone=.6)), (.53, .9, call(.16, (560, 680, 500), [((850, 1000), 220, 1)], tone=.6))),
    'lion': lambda: call(.68, (190, 290, 330, 190), [((360, 820, 700, 340), 150, 1), ((1500,), 280, .2)], buzz=27, depth=.35, tone=.9, rise=.07, fall=.24),
    'zig': lambda: call(.5, (420, 760, 520, 820), [], tone=.1, shake=.03, rise=.04, fall=.16),
    'zag': lambda: row(*[(i * .14, 1, call(.12, f, [], tone=.1, rise=.02, fall=.05)) for i, f in enumerate(((520, 620), (660, 560), (780, 900)))]),
    'bop': lambda: row((0, 1, pluck(330, .22, .1, 1.9)), (.17, .9, pluck(440, .3, .1, 1.7))),
    'robot': lambda: row(*[(i * .13, .9, call(.1, (f,), [((900,), 500, 1)], tone=.35, rise=.01, fall=.03)) for i, f in enumerate((523, 659, 494, 784))]),
    'starcat': lambda: row((0, 1, call(.5, (560, 760, 520), [((420, 900, 420), 190, 1), ((1700, 1300), 300, .25)], tone=.6, shake=.012, rise=.06, fall=.2)), (.3, .25, pluck(1318, .5, .1))),
    'puff': lambda: row((0, .9, call(.13, (260, 520), [], tone=.15, rise=.02, fall=.04)), (.17, 1, call(.17, (300, 640), [], tone=.15, rise=.02, fall=.06))),
    'pup': lambda: row(*[(s, g, call(.13, (340, 470, 300), [((620, 1050, 600), 190, 1), ((1700,), 300, .2)], air=.1, tone=.85, rise=.012, fall=.06)) for s, g in ((0, .85), (.21, 1))]),
    'kitten': lambda: call(.5, (560, 720, 700, 500), [((380, 850, 760, 340), 170, 1), ((1900, 1500, 1000), 300, .25)], tone=.65, shake=.008, rise=.06, fall=.2),
    'panda': lambda: row((0, .8, call(.2, (260, 310, 270), [((400, 560, 400), 150, 1)], buzz=13, depth=.4, tone=.6, rise=.04)), (.26, 1, call(.3, (280, 360, 260), [((420, 700, 380), 150, 1)], buzz=13, depth=.4, tone=.6, rise=.04, fall=.14))),
    'lamb': lambda: call(.62, (400, 440, 420, 380), [((620, 760, 700), 160, 1), ((1650,), 280, .28)], buzz=9, depth=.55, tone=.8, rise=.05, fall=.2),
    'dino': lambda: call(.55, (230, 350, 380, 230), [((420, 880, 760, 380), 170, 1)], buzz=29, depth=.4, tone=.9, rise=.05, fall=.2),
    'bot': lambda: row(*[(i * .11, .9, call(.085, (f,), [((800,), 500, 1)], tone=.3, rise=.01, fall=.03)) for i, f in enumerate((440, 587, 740))]),
    'elder': lambda: row((0, .8, call(.18, (175, 165), [((330,), 120, 1), ((1000,), 260, .15)], tone=.7, rise=.04)), (.24, 1, call(.36, (190, 235, 200), [((340, 460, 330), 130, 1), ((1050,), 260, .15)], tone=.7, rise=.05, fall=.16))),
    'pip': lambda: row((0, 1, call(.14, (620, 860, 700), [((750, 1200, 800), 230, 1)], tone=.5, rise=.015, fall=.07)), (.17, .7, call(.1, (700, 900), [((900, 1200), 230, 1)], tone=.5, rise=.015, fall=.05))),
}

# The first choice is the quietest and roundest one.
SOFT = {
    'melt': [lambda: pluck(392, .26, .1, 1.35), lambda: pluck(440, .3, .3), lambda: puff(.18), lambda: pluck(523, .5, .12)],
    # Leaves rustle, sand runs, star dust rings: the other worlds have their own small sound.
    'leaves': [lambda: row((0, .7, puff(.09, (1500, 2100, 1300), 4)), (.07, 1, puff(.12, (1900, 1200), 5)), (.17, .5, puff(.1, (1600, 1000), 6))), lambda: row((0, .8, puff(.14, (1200, 1700, 900), 9)), (.12, .6, puff(.12, (1500, 1000), 10))), lambda: pluck(349, .22, .06, 1.4)],
    'sand': [lambda: puff(.34, (900, 1300, 600), 11), lambda: row((0, .8, puff(.16, (700, 1000), 12)), (.13, .7, puff(.2, (1000, 600), 13))), lambda: pluck(294, .24, .08, 1.3)],
    'dust': [lambda: echo(row((0, .7, pluck(659, .4, .12)), (.06, .5, pluck(988, .4, .1))), .1, .3), lambda: echo(pluck(587, .45, .14), .1, .35), lambda: echo(row((0, .6, pluck(784, .4, .1)), (.07, .6, pluck(587, .4, .12))), .1, .3)],
    'button': [lambda: pluck(440, .16, .12, 1.2)],
    'coin': [lambda: row((0, .8, pluck(784, .3, .1)), (.07, 1, pluck(1047, .42, .1)))],
    'right': [lambda: echo(row(*[(i * .1, .9, pluck(f, .5, .14)) for i, f in enumerate((523, 659, 784))]))],
    'wrong': [lambda: row((0, .9, pluck(311, .25, .08)), (.14, .8, pluck(262, .36, .08)))],
    'buy': [lambda: echo(row(*[(i * .08, .9, pluck(f, .5, .14)) for i, f in enumerate((392, 523, 659, 784))]))],
    'chest': [lambda: echo(row(*[(i * .075, .9, pluck(f, .55, .16)) for i, f in enumerate((440, 554, 659, 880))]), .11, .3)],
    'surprise': [lambda: echo(row(*[(i * .09, .8, pluck(f, .5, .1)) for i, f in enumerate((659, 587, 740, 988))]), .12, .35)],
    'full': [lambda: row((0, .9, pluck(523, .3, .1)), (.16, .9, pluck(392, .45, .1)))],
    'heat': [lambda: echo(row(*[(i * .06, .8, pluck(f, .45, .1)) for i, f in enumerate((392, 494, 587, 784, 988))]))],
    'jump': [lambda: call(.2, (260, 560), [], tone=.12, rise=.02, fall=.09)],
    'sizzle': [lambda: row((0, .7, puff(.5, (900, 600, 400), 8)), (.05, .8, pluck(330, .3, .08, 1.5)), (.17, .6, pluck(392, .3, .08, 1.5)), (.3, .5, pluck(494, .3, .08, 1.5)))],
}


def made(kind):
    """Sounds as numbers from -1 to 1, without anything sharp."""
    x = soft(kind(), 3600)
    return x / np.abs(x).max()


if __name__ == '__main__':
    for name, kind in {**VOICE, **{k: v[0] for k, v in SOFT.items()}}.items():
        x = made(kind)
        s = np.abs(np.fft.rfft(x)) ** 2
        f = np.fft.rfftfreq(len(x), 1 / RATE)
        print(f'{name:10} {len(x) / RATE:.2f} s  middle of the sound {(s * f).sum() / s.sum():5.0f} Hz  above 3 kHz {s[f > 3000].sum() / s.sum():.1%}')
