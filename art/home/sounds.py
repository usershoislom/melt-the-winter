"""Soft sounds of the work on the island, made from numbers (no recordings): game/home/sounds.js."""
import base64, io, wave
from pathlib import Path
import numpy as np
SR = 22050
rng = np.random.default_rng(4)
t = lambda s: np.arange(int(SR * s)) / SR
def low(x, f):
    from scipy.signal import butter, lfilter
    return lfilter(*butter(2, f / SR * 2), x)
def high(x, f):
    from scipy.signal import butter, lfilter
    return lfilter(*butter(2, f / SR * 2, 'high'), x)
def knock(f, s=.16, bright=.35):
    """A piece of wood: two short tones and a little noise at the start."""
    q = t(s); return np.sin(2 * np.pi * f * q) * np.exp(-q * 38) + .5 * np.sin(2 * np.pi * f * 2.42 * q) * np.exp(-q * 60) + bright * low(rng.normal(size=len(q)), 2600) * np.exp(-q * 130)
def out(x, peak):
    x = x / np.abs(x).max() * peak; n = int(SR * .01); x[-n:] *= np.linspace(1, 0, n)
    b = io.BytesIO(); w = wave.open(b, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
    return base64.b64encode(b.getvalue()).decode()
q = t(.75); fall = low(rng.normal(size=len(q)), 900) * np.clip(q * 3, 0, 1) * np.exp(-np.maximum(0, q - .35) * 9) * .5; k = knock(120, .3, .5); fall[-len(k) - 2000:-2000] += k * 1.2
q = t(.5); sweep = high(low(rng.normal(size=len(q)), 3800), 900) * np.sin(np.pi * q / .5) ** 2
q = t(.9); water = np.zeros(len(q))
for i in range(16):
    a, f = int(rng.uniform(0, .75) * SR), rng.uniform(700, 1500); p = t(.09); water[a:a + len(p)] += np.sin(2 * np.pi * (f * p + 2600 * p * p)) * np.exp(-p * 55) * rng.uniform(.4, 1)
q = t(.14); pop = np.sin(2 * np.pi * (320 * q + 1500 * q * q)) * np.exp(-q * 32) * np.clip(q * 200, 0, 1)
data = {'chop': [out(knock(210), .6)], 'knock': [out(knock(420, .12, .2), .4)], 'fall': [out(fall, .55)], 'sweep': [out(sweep, .28)], 'water': [out(water, .35)], 'pop': [out(pop, .5)]}
dst = Path(__file__).resolve().parent.parent.parent / 'game/home/sounds.js'
dst.write_text('// Built by art/sounds.py: soft sounds of the work on the island.\nObject.assign(SOUND_DATA, {\n' + ',\n'.join(f"  {k}: {['data' and x for x in v]!r}" for k, v in data.items()) + '\n});\n')
print(dst.stat().st_size // 1024, 'KB')
