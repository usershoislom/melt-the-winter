"""Sounds that come often (steps, coins, pops of melting, buttons) have four takes each, so that the same one never plays twice in a row.
They are made from numbers, nothing is recorded: python art/takes.py writes game/sounds/takes.bin and game/takes.js. Needs ffmpeg.
"""
import io, json, subprocess, wave
from soundpack import GAME, pack
import numpy as np
from voices import RATE, call, echo, made, noise, pluck, puff, ring, row, shape


def step(seed, thud, brush):
    """A soft sole on the ground: a low dull thump and a short brush of grass."""
    n = int(.12 * RATE); t = np.arange(n) / RATE
    low = np.sin(2 * np.pi * np.cumsum(thud * (1 + .5 * np.exp(-t * 70))) / RATE) * np.exp(-t * 42) * np.minimum(1, t / .006)
    return row((0, 1, low), (.012, brush, puff(.085, (900, 1300, 700), seed)))


def crunch(seed, high, grains):
    """Snow under a sole: a handful of tiny grains that give way one after another over a soft press."""
    r = np.random.default_rng(seed); parts = [(0, .5, puff(.13, (380, 620, 420), seed))]
    for s in np.sort(r.uniform(.008, .11, grains)):
        g = int(r.uniform(.008, .018) * RATE); parts.append((s, r.uniform(.35, 1) * .8, ring(noise(g, int(r.integers(1e6))), (high * r.uniform(.75, 1.25),), 500) * shape(g, .002, .006) * 5))
    return row(*parts)


def rustle(seed, notes):
    return row(*[(s, g, puff(l, f, seed + i)) for i, (s, g, l, f) in enumerate(notes)])


# moment: the takes. The first take of a moment that was there before is its first choice in voices.py, so only the other three are here.
TAKES = {
    'step': [lambda: step(21, 185, .9), lambda: step(22, 168, 1.05), lambda: step(23, 200, .8), lambda: step(24, 176, .95)],
    'crunch': [lambda: crunch(31, 1250, 11), lambda: crunch(32, 1120, 13), lambda: crunch(33, 1340, 10), lambda: crunch(34, 1190, 12)],
    'melt': [lambda: pluck(415, .25, .14, 1.28), lambda: pluck(370, .28, .08, 1.4), lambda: row((0, 1, pluck(392, .22, .06, 1.5)), (.02, .25, puff(.12, (700, 500), 41)))],
    'leaves': [lambda: rustle(51, [(0, .8, .1, (1400, 1900, 1200)), (.09, 1, .11, (1800, 1300)), (.18, .4, .09, (1500, 1000))]), lambda: rustle(56, [(0, 1, .12, (1700, 2100, 1200)), (.11, .7, .1, (1500, 1100))]), lambda: rustle(61, [(0, .5, .08, (1300, 1700)), (.06, .9, .1, (2000, 1400)), (.15, .7, .11, (1500, 900))])],
    'sand': [lambda: puff(.3, (800, 1200, 650), 71), lambda: puff(.36, (950, 1350, 560), 72), lambda: row((0, .8, puff(.2, (850, 1200, 800), 73)), (.12, .7, puff(.2, (1000, 600), 74)))],
    'dust': [lambda: echo(row((0, .7, pluck(587, .4, .12)), (.07, .5, pluck(880, .4, .1))), .1, .3), lambda: echo(row((0, .6, pluck(659, .4, .1)), (.05, .6, pluck(1047, .36, .08))), .1, .3), lambda: echo(row((0, .7, pluck(740, .4, .1)), (.08, .45, pluck(988, .4, .12))), .11, .28)],
    'coin': [lambda: row((0, .7, pluck(784, .3, .14)), (.06, 1, pluck(1175, .4, .08))), lambda: row((0, .8, pluck(880, .28, .1)), (.08, 1, pluck(1047, .42, .13))), lambda: row((0, .75, pluck(698, .3, .12)), (.07, 1, pluck(1047, .4, .08)))],
    'button': [lambda: pluck(440, .15, .18, 1.12), lambda: pluck(415, .17, .1, 1.26), lambda: pluck(466, .15, .08, 1.18)],
    'jump': [lambda: call(.2, (250, 590), [], tone=.1, rise=.02, fall=.09), lambda: call(.18, (280, 540), [], tone=.16, rise=.015, fall=.08), lambda: call(.21, (240, 470, 570), [], tone=.12, rise=.02, fall=.1)],
}


def mp3(x):
    """As loud as the others: see encode() in sounds.py."""
    x = np.asarray(x); gain = min(10 ** (-4 / 20), 10 ** (-22 / 20) / np.sqrt((x ** 2).mean())); b = io.BytesIO()
    with wave.open(b, 'wb') as w:
        w.setparams((1, 2, RATE, 0, 'NONE', '')); w.writeframes((np.concatenate([x * gain, np.zeros(400)]) * 32000).astype('<i2').tobytes())
    return subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ar', '32000', '-b:a', '48k', '-map_metadata', '-1', '-f', 'mp3', '-'], input=b.getvalue(), stdout=subprocess.PIPE, check=True).stdout


if __name__ == '__main__':
    pack('takes', {f'{k}~{i + (k not in ("step", "crunch"))}': mp3(made(f)) for k, l in TAKES.items() for i, f in enumerate(l)})
    (GAME / 'takes.js').write_text('// Built by art/takes.py. How many takes the first choice of a moment has besides its own; steps have a sound for every ground.\nconst SOUND_TAKES = ' + json.dumps({k: 3 for k in TAKES}, separators=(',', ':')) + ';\nSOUND_LIST.step = 1;\n', 'utf-8')
