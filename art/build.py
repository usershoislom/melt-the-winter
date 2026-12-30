"""Builds all figures of the game: game/models/*.bin and game/models.js (see pack.py).

Run: python art/build.py [first letters of names]   With names only those are made again, the rest come from art/.cache.
Needs Python 3.13 with: pip install bpy numpy scipy scikit-image meshoptimizer. Look at the result in art/preview.html.
"""
import pickle
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
CACHE = HERE / '.cache'
sys.path.insert(0, str(HERE))


def makers():
    import blocks, heroes, things, places, nature
    return blocks.MAKERS + heroes.MAKERS + things.MAKERS + places.MAKERS + nature.MAKERS


def work(share, of, only):
    """One process makes every of-th group of figures."""
    import shapes
    shapes.ONLY = only
    made = {}
    for i, make in enumerate(makers()):
        if i % of == share:
            shapes.ALL.clear()
            make()
            for name, fig in shapes.ALL.items():
                if fig.parts:
                    made[name] = fig.pack()
    (CACHE / f'part{share}').write_bytes(pickle.dumps(made))


def main(only):
    CACHE.mkdir(exist_ok=True)
    if only and not (CACHE / 'all').exists():
        sys.exit('The first time all figures have to be made: run it without names.')
    of = 4
    jobs = [subprocess.Popen([sys.executable, __file__, '--share', str(i), str(of), *only]) for i in range(of)]
    if any([j.wait() for j in jobs]):
        sys.exit('A group of figures failed, see above.')
    store = CACHE / 'all'
    made = pickle.loads(store.read_bytes()) if only and store.exists() else {}
    for i in range(of):
        part = CACHE / f'part{i}'
        fresh = pickle.loads(part.read_bytes())
        for name, m in fresh.items():
            if only:
                print(f'{name:18} {m[0][0]:6} points {m[0][1]:6} faces')
        made.update(fresh)
        part.unlink()
    store.write_bytes(pickle.dumps(made))
    from pack import write
    write(made)


if __name__ == '__main__':
    if sys.argv[1:2] == ['--share']:
        work(int(sys.argv[2]), int(sys.argv[3]), tuple(sys.argv[4:]))
    else:
        main(tuple(sys.argv[1:]))
