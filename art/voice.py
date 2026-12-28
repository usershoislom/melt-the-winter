"""Makes the small speech models of the game: game/voice/<language>.bin

    python art/voice.py path/to/models        (needs node, and the OpenFst programs with their plug-ins on PATH:
                                               conda install -c conda-forge kaldi openfst)

The folder holds the unpacked small models from https://alphacephei.com/vosk/models (all under Apache 2.0):
vosk-model-small-en-us-0.15, -es-0.42, -fr-0.22, -pt-0.3, -ru-0.22.

A full model knows 100,000 words and more. The game listens only for the words in game/voice-words.js, so the graph is cut down
to them: a model shrinks from 40 to 23 MB, and it cannot hear anything else, a rude word included. Sound models are unchanged.
"""
import gzip, io, json, subprocess, sys, tarfile, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELS = {'en': 'en-us-0.15', 'es': 'es-0.42', 'fr': 'fr-0.22', 'pt': 'pt-0.3', 'ru': 'ru-0.22'}


def run(*args, **kw):
    subprocess.run([str(a) for a in args], check=True, **kw)


def cut(model, words, tmp):
    graph = next(model.rglob('HCLr.fst')).parent
    syms = tmp / 'words.txt'
    run('fstprint', f'--save_isymbols={syms}', graph / 'Gr.fst', stdout=subprocess.DEVNULL)
    table = dict(line.rsplit(None, 1) for line in syms.read_text('utf-8').splitlines() if len(line.split()) == 2)
    keep = {w: int(table[w]) for w in [*words, '[unk]'] if w in table}
    missing = [w for w in words if w not in table]
    # A loop over the words we keep; what the big graph and this loop share is the small graph.
    (tmp / 'loop.txt').write_text(''.join(f'0 0 {i} {i}\n' for i in sorted(keep.values())) + '0\n')
    run('fstcompile', tmp / 'loop.txt', tmp / 'loop.fst')
    run('fstconvert', '--fst_type=vector', graph / 'HCLr.fst', tmp / 'hcl.fst')
    run('fstarcsort', '--sort_type=olabel', tmp / 'hcl.fst', tmp / 'hcl.o.fst')
    run('fstcompose', tmp / 'hcl.o.fst', tmp / 'loop.fst', tmp / 'cut.fst')
    run('fstarcsort', '--sort_type=olabel', tmp / 'cut.fst', tmp / 'cut.o.fst')
    run('fstconvert', '--fst_type=olabel_lookahead', f'--save_relabel_opairs={tmp / "new.txt"}', tmp / 'cut.o.fst', tmp / 'HCLr.fst')
    new = dict(map(int, line.split()) for line in (tmp / 'new.txt').read_text().splitlines())
    (tmp / 'w.txt').write_text('<eps> 0\n' + ''.join(f'{w} {new[i]}\n' for w, i in keep.items() if i in new), 'utf-8')
    # The recogniser always gets a list of words from the game; here is only a stand-in that carries the names of the words.
    unk = new[keep['[unk]']]
    (tmp / 'g.txt').write_text(f'0 0 {unk} {unk}\n0\n')
    run('fstcompile', tmp / 'g.txt', tmp / 'g.fst')
    run('fstsymbols', f'--isymbols={tmp / "w.txt"}', f'--osymbols={tmp / "w.txt"}', tmp / 'g.fst', tmp / 'Gr.fst')
    return graph, missing


def pack(model, graph, tmp, out):
    raw = io.BytesIO()
    with tarfile.open(fileobj=raw, mode='w', format=tarfile.USTAR_FORMAT) as tar:
        for p in sorted(q for q in model.rglob('*') if q.is_file() and q.name != 'README'):
            source = tmp / p.name if p.parent == graph and p.name in ('HCLr.fst', 'Gr.fst') else p
            info = tarfile.TarInfo('model/' + p.relative_to(model).as_posix())
            info.size = source.stat().st_size
            with open(source, 'rb') as f:
                tar.addfile(info, f)
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(gzip.compress(raw.getvalue(), 9, mtime=0))


def main():
    lists = json.loads(subprocess.check_output(['node', '-e', f'const v=require({json.dumps(str(ROOT / "game/voice-words.js"))});console.log(JSON.stringify(Object.fromEntries(Object.keys(v.SAY).map(l=>[l,v.sayWords(l)]))))']))
    for lang, name in MODELS.items():
        model = Path(sys.argv[1]) / f'vosk-model-small-{name}'
        with tempfile.TemporaryDirectory() as t:
            graph, missing = cut(model, lists[lang], Path(t))
            pack(model, graph, Path(t), ROOT / 'game/voice' / f'{lang}.bin')
        print(lang, round((ROOT / 'game/voice' / f'{lang}.bin').stat().st_size / 1e6, 1), 'MB, not in the model:', ' '.join(missing) or '-')


main()
