"""Puts sounds into packs, game/sounds/*.bin: a short list (name: [start, length]), then the mp3 files one after another."""
import json, struct
from pathlib import Path

GAME = Path(__file__).resolve().parent.parent / 'game'


def pack(name, sounds):
    """sounds: name of the sound: bytes of the mp3."""
    head, at = {}, 0
    for k, mp3 in sounds.items():
        head[k] = [at, len(mp3)]; at += len(mp3)
    text = json.dumps(head, separators=(',', ':')).encode()
    (GAME / 'sounds').mkdir(exist_ok=True)
    (GAME / f'sounds/{name}.bin').write_bytes(struct.pack('<I', len(text)) + text + b''.join(sounds.values()))
    print(f'{name:6} {len(sounds):3} sounds {at // 1024:4} KB')


def write_main(out, voice):
    """out: moment: [mp3, ...], the first is what the game starts with. voice: animal: mp3."""
    pack('first', {k + '0': v[0] for k, v in out.items()})
    pack('more', {k + str(i): m for k, v in out.items() for i, m in enumerate(v) if i})
    pack('voices', {'voice ' + k: m for k, m in voice.items()})
    (GAME / 'sounds.js').write_text('// Built by art/sounds.py, see SOUNDS.md. How many sounds every moment has to choose from, and who has a voice. The sounds are in sounds/*.bin.\nconst SOUND_LIST = ' + json.dumps({k: len(v) for k, v in out.items()}, separators=(',', ':')) + ';\nconst SOUND_VOICES = ' + json.dumps(' '.join(voice)) + '.split(\' \');\n', 'utf-8', newline='\n')


def write_home(out):
    pack('home', {k + '0': v[0] for k, v in out.items()})
    (GAME / 'home/sounds.js').write_text('// Built by art/home/sounds.py: soft sounds of the work on the island, in sounds/home.bin.\nconst SOUND_HOME = ' + json.dumps(' '.join(out)) + '.split(\' \'); SOUND_HOME.forEach(k => { SOUND_LIST[k] = 1; });\n', 'utf-8', newline='\n')
