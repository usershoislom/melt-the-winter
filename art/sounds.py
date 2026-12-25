"""Builds game/sounds.js from public domain (CC0) recordings. Run: python art/sounds.py

Needs ffmpeg and the internet. Every entry of PICK is one moment in the game with its choices; the first choice is the one
the game starts with, and a grown-up can listen to all of them and change it. Sources are listed in game/SOUNDS.md.
"""
import base64, concurrent.futures as cf, json, subprocess, tempfile, urllib.parse, urllib.request, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OGA = 'https://raw.githubusercontent.com/zuujis-cc0/{repo}/HEAD/{path}'
KENNEY = 'https://raw.githubusercontent.com/{repo}/HEAD/{path}'
UI, HIT = 'Calinou/kenney-interface-sounds', 'Boyquotes/kenney-impact-sounds-for-godot'
ui = lambda n: (UI, f'addons/kenney_interface_sounds/{n}.wav')
hit = lambda n: (HIT, f'addons/kenney impact sounds/{n}.ogg')
WINS, C1, C2 = 'win-jingle/winjingle/Win', '100-cc0-sfx/100-CC0-SFX_0/', '100-cc0-sfx-2/sfx_100_v2/sfx100v2_'
RPG, RETRO, LOOP = '80-cc0-rpg-sfx/80-CC0-RPG-SFX_0/', '50-cc0-retro-synth-sfx/50-CC0-retro-synth-SFX/', '30-cc0-sfx-loops/sfx_loops/'
COIN, MAGIC = '12-coin-sound-effects/coins_-_starninjas/coin.', 'cure-magic/curemagic/Cure'

# moment: (longest length in seconds, loop or not, choices)
PICK = {
    'button': (.5, 0, [ui('select_002'), ui('pluck_001'), ui('drop_002'), '3-pop-sounds/3pops/3pops/pop1.ogg']),
    'coin': (1.0, 0, [COIN + '1.ogg', COIN + '5.ogg', RPG + 'item_coins_01.ogg', RETRO + 'retro_coin_01.ogg', 'gem-collect-sfx/gem-gather-mono-files/gem-gather-orig.wav']),
    'right': (1.6, 0, [ui('confirmation_001'), ui('confirmation_003'), 'ui-sound-effects-button-clicks-user-feedback-notifications/ui_ogg/ui_ogg/Ding.ogg', RETRO + 'power_up_01.ogg']),
    'wrong': (.8, 0, [ui('question_003'), ui('bong_001'), 'ui-sound-effects-button-clicks-user-feedback-notifications/ui_ogg/ui_ogg/dum.ogg', 'boings/bung_01.mp3']),
    'buy': (1.8, 0, [RETRO + 'power_up_03.ogg', RETRO + 'power_up_05.ogg', MAGIC + '2.wav', RPG + 'item_gem_04.ogg']),
    'chest': (1.8, 0, [RPG + 'item_coins_04.ogg', C1 + 'key_open_01.ogg', C2 + 'lock_open_01.ogg', MAGIC + '4.wav']),
    'surprise': (2.2, 0, [MAGIC + '1.wav', MAGIC + '5.wav', 'gem-collect-sfx/gem-gather-mono-files/gem-gather-reverb.wav', 'ui-sound-effects-button-clicks-user-feedback-notifications/ui_ogg/ui_ogg/chimes.ogg']),
    'friend': (1.6, 0, ['forest-bird-sounds/forest_birds/Forest Birds/Forest Birds 3.wav', 'penguin-sounds/penguin/ogg/penguin_01.ogg', 'frog-croaks/croak_02.mp3', 'forest-bird-sounds/forest_birds/Forest Birds/Forest Birds 5.wav']),
    'meadow': (3.2, 0, [WINS + 'Vibraphone.ogg', WINS + 'SteelDrums.ogg', WINS + 'Pizzicato.ogg', WINS + 'Nylon.ogg']),
    'win': (5.6, 0, [WINS + 'Fantasia.ogg', WINS + 'Brass.ogg', WINS + 'Strings.ogg', WINS + 'GrandPiano.ogg', WINS + 'Banjo.ogg']),
    'full': (1.2, 0, [ui('maximize_006'), ui('question_001'), C1 + 'bell_02.ogg', ui('glass_001')]),
    'heat': (1.8, 0, [RETRO + 'power_up_04.ogg', RETRO + 'power_up_06.ogg', MAGIC + '7.wav']),
    'jump': (.8, 0, ['boings/bing_01_0.mp3', '3-pop-sounds/3pops/3pops/pop3.ogg', hit('impact_soft_heavy_001'), 'boings/bing_02.mp3']),
    'step': (.4, 0, [hit('footstep_snow_000'), '4-dry-snow-steps/qubodup-snow_steps_dry_0/qubodup-snow_steps_dry/snow_step_dry-01.flac', '4-dry-snow-steps/qubodup-snow_steps_dry_0/qubodup-snow_steps_dry/snow_step_dry-03.flac', hit('footstep_grass_001')]),
    'melt': (4.0, 1, [LOOP + 'water_flowing.ogg', C2 + 'loop_water_01.ogg', LOOP + 'water_boiling.ogg', LOOP + 'noise_03.ogg']),
    'fire': (4.0, 1, ['synthesized-fire-sound-effect/fire_sound_effect_0.mp3', LOOP + 'noise_02.ogg']),
    'fan': (4.0, 1, ['wind-whoosh-loop/wind woosh loop.ogg', LOOP + 'machine_04.ogg', LOOP + 'machine_02.ogg']),
    'air': (9.0, 1, ['forest-bird-sounds/forest_birds/Forest Birds/Raw/Forest 2.wav', 'forest-bird-sounds/forest_birds/Forest Birds/Raw/Forest 3.wav', C2 + 'loop_ambient_02.ogg']),
}


def where(path):
    for n in [''] + [f'-{i}' for i in range(2, 13)]:
        repo = 'opengameart-sound-effect' + n
        if path in manifest(repo):
            return repo
    raise SystemExit(f'not in the mirror: {path}')


SEEN = {}
def manifest(repo):
    if repo not in SEEN:
        SEEN[repo] = {l.split('\t')[0] for l in urllib.request.urlopen(OGA.format(repo=repo, path='MANIFEST.tsv')).read().decode().splitlines()}
    return SEEN[repo]


def fetch(src):
    if isinstance(src, tuple):
        return urllib.request.urlopen(KENNEY.format(repo=src[0], path=urllib.parse.quote(src[1]))).read()
    return urllib.request.urlopen(OGA.format(repo=where(src), path=urllib.parse.quote(src))).read()


def encode(raw, longest, loop):
    """Silence cut off, same loudness for all, one channel. A loop gets its end blended into its start."""
    with tempfile.TemporaryDirectory() as box:
        a, b, c = Path(box) / 'in', Path(box) / 'mid.wav', Path(box) / 'out.mp3'
        a.write_bytes(raw)
        trim = 'silenceremove=start_periods=1:start_threshold=-50dB,'
        run = lambda *x: subprocess.run(['ffmpeg', '-v', 'error', '-y', *x], check=True)
        run('-i', a, '-af', trim + f'atrim=0:{longest + (0.5 if loop else 0)},aresample=44100', '-ac', '1', b)
        length = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', b], capture_output=True, text=True).stdout)
        peak = [l for l in subprocess.run(['ffmpeg', '-i', b, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr.splitlines() if 'max_volume' in l or 'mean_volume' in l]
        mean, top = (float(l.split(':')[1].split()[0]) for l in peak)
        gain = min(-1 - top, (-27 if loop else -19) - mean)
        if loop:
            f = min(.5, length / 4)
            with wave.open(str(b)) as w:
                sound = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) * 10 ** (gain / 20)
            n = int(f * 44100); t = np.linspace(0, 1, n)
            body = sound[n:].copy(); body[-n:] = body[-n:] * np.sqrt(1 - t) + sound[:n] * np.sqrt(t)
            with wave.open(str(b), 'wb') as w:
                w.setparams((1, 2, 44100, 0, 'NONE', '')); w.writeframes(np.clip(body, -32000, 32000).astype('<i2').tobytes())
            run('-i', b, '-b:a', '56k', c)
        else:
            run('-i', b, '-af', f'volume={gain}dB,afade=t=out:st={max(0, length - 0.1)}:d=0.1', '-b:a', '64k', c)
        return c.read_bytes(), length


def main():
    for r in [''] + [f'-{i}' for i in range(2, 13)]:
        manifest('opengameart-sound-effect' + r)
    jobs = [(k, i, s, t, loop) for k, (t, loop, l) in PICK.items() for i, s in enumerate(l)]
    with cf.ThreadPoolExecutor(8) as pool:
        done = list(pool.map(lambda j: encode(fetch(j[2]), j[3], j[4]), jobs))
    out, notes, size = {}, [], 0
    for (k, i, s, t, loop), (mp3, length) in zip(jobs, done):
        out.setdefault(k, []).append(base64.b64encode(mp3).decode()); size += len(mp3)
        link = f'https://github.com/{s[0]}' if isinstance(s, tuple) else f'https://opengameart.org/content/{s.split("/")[0]}'
        notes.append(f'| {k} {i + 1} | {(s[1] if isinstance(s, tuple) else s).split("/")[-1]} | {"Kenney" if isinstance(s, tuple) else "OpenGameArt"} | {link} | {length:.1f} s |')
        print(k, i + 1, f'{length:.2f}s', len(mp3) // 1024, 'KB')
    (ROOT / 'game/sounds.js').write_text('// Built by art/sounds.py from CC0 recordings, see SOUNDS.md. moment: [mp3 as base64, ...]\nconst SOUND_DATA = ' + json.dumps(out, separators=(',', ':')) + ';\n', 'utf-8', newline='\n')
    (ROOT / 'game/SOUNDS.md').write_text('# Sounds\n\nAll recordings are in the public domain (CC0). They were cut, levelled and turned into mp3 by `art/sounds.py`.\n\n| In the game | File | From | Page | Length |\n| --- | --- | --- | --- | --- |\n' + '\n'.join(notes) + '\n', 'utf-8', newline='\n')
    print('total', size // 1024, 'KB')


main()
