"""Puts the game from game/ into the web version and the two app projects. Run: python build.py

game/ is a plain copy of the game's source and is never edited here. To take a new version,
replace the files in game/ and run this again.
"""
import hashlib, json, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GAME, SHELL = ROOT / 'game', ROOT / 'shell'
WEB, ANDROID, IOS = ROOT / 'web', ROOT / 'android/app/src/main/assets/game', ROOT / 'ios/Melt/game'
SKIP = {'README.md', 'SOUNDS.md'}
PAGES = ('index.html', 'home.html')   # the game, and Pip's own island with the house

WEB_HEAD = '''<meta name="theme-color" content="#b9d3e6">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Melt the Winter">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
'''


def game_files():
    files = sorted(p for p in GAME.rglob('*') if p.is_file() and p.name not in SKIP)
    pages = {n: (GAME / n).read_text('utf-8') for n in PAGES}
    names = {p.relative_to(GAME).as_posix() for p in files}
    problems = []
    for page, html in pages.items():
        wanted = re.findall(r'<(?:script|img)[^>]*\ssrc="([^"]+)"|<link[^>]*\shref="([^"]+)"', html)
        problems += [f'{page} asks for {a or b}, which is not in game/' for a, b in wanted if (a or b) not in names]
        if html.count('<head>') != 1:
            problems.append(f'{page} has no plain <head> tag to add the shell to')
    for p in files:
        if p.suffix in ('.js', '.html', '.css') and p.name != 'three.global.js':
            for url in re.findall(r'''["'(](https?://[^"')\s]+)''', p.read_text('utf-8')):
                if not url.startswith('http://www.w3.org/'):
                    problems.append(f'{p.name} uses an outside address: {url}')
    if problems:
        sys.exit('Not built:\n  ' + '\n  '.join(problems))
    return files, pages


def lay(target, files, pages, head):
    if target.exists():
        shutil.rmtree(target)
    target.mkdir(parents=True)
    for p in files:
        out = target / p.relative_to(GAME)
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(p, out)
    shutil.copyfile(SHELL / 'shell.js', target / 'shell.js')
    for name, html in pages.items():
        page = html.replace('<head>', '<head>\n<meta charset="utf-8">\n' + head + '<script src="shell.js"></script>', 1)
        (target / name).write_text(page, 'utf-8', newline='\n')


def main():
    files, pages = game_files()
    lay(ANDROID, files, pages, '')
    lay(IOS, files, pages, '')
    lay(WEB, files, pages, WEB_HEAD)
    for p in [SHELL / 'web/manifest.webmanifest', *sorted((SHELL / 'icons').glob('icon-*.png'))]:
        shutil.copyfile(p, WEB / p.name)
    names = sorted(p.relative_to(WEB).as_posix() for p in WEB.rglob('*') if p.is_file())
    digest = hashlib.sha256()
    for n in names:
        digest.update(n.encode() + (WEB / n).read_bytes())
    version = digest.hexdigest()[:12]
    sw = (SHELL / 'web/sw.js').read_text('utf-8').replace('__VERSION__', version)
    # The speech files are large and only some families want them: the game brings the one it needs when a grown-up turns voice on.
    listed = ['./'] + [n for n in names if n != 'index.html' and not re.fullmatch(r'voice/.*\.(bin|wasm)', n)]
    (WEB / 'sw.js').write_text(sw.replace('__FILES__', json.dumps(listed)), 'utf-8', newline='\n')
    print(f'Built version {version}: web/, Android and iOS ({len(files)} game files)')


main()
