"""Puts the game from game/ into the web version and the two app projects. Run: python build.py
python build.py --moved makes the web version for the old address: the same game with a window that takes the progress to the new one.

game/ is the source and opens as it is. The built game holds the same in few files: the code of a page in one file packed with gzip,
figures and sounds in packs, names that change with the contents (folder f/), and the way in (game/load.js) written into the page.
"""
import gzip, hashlib, json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GAME, SHELL = ROOT / 'game', ROOT / 'shell'
WEB, ANDROID, IOS = ROOT / 'web', ROOT / 'android/app/src/main/assets/game', ROOT / 'ios/Melt/game'
SKIP = {'README.md', 'SOUNDS.md'}
PAGES = ('index.html', 'home.html')   # the game, and Pip's own island with the house

# The number people see, and the address of the support server: empty while there is none (game/link.js).
VER = re.search(r"versionName = '([^']+)'", (ROOT / 'android/app/build.gradle').read_text('utf-8'))[1]
SERVER = re.search(r"const SERVER = '([^']*)'", (GAME / 'link.js').read_text('utf-8'))[1]
HOST = re.match(r'https://[\w.-]+', SERVER)
DESK = re.search(r"const SERVER = '([^']*)'", (ROOT / 'admin/address.js').read_text('utf-8'))[1]   # the same one for the admin page, which is there before the game asks anybody
SHOPS = re.search(r"const SHOPS = '([^']*)'", (GAME / 'shop.js').read_text('utf-8'))[1]   # where the game asks what is sold (game/shop.js), without saying who it is
ASK = f" connect-src 'self' data: blob: {' '.join(sorted({re.match(r'https://[\w.-]+', a)[0] for a in (SERVER, SHOPS) if a}))};" if SERVER or SHOPS else ''
# The address of the game, and the one it had until January 2027. Saves belong to an address: move.html and moved.js carry them over.
SITE, OLD = 'https://playmeltit.com/', 'https://usershoislom.github.io'
# The page may load and ask only its own files, and our server for the shop and, when there are accounts, for support: nothing of the family can be sent anywhere else,
# whatever gets into the page.
GUARD = '''<meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob: 'unsafe-inline' 'wasm-unsafe-eval'; object-src 'none';''' + ASK + ''' frame-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
'''
WEB_HEAD = GUARD + '''<meta name="theme-color" content="#b9d3e6">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Melt the Winter">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="icon-48.png">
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
        if p.suffix in ('.js', '.html', '.css') and p.name not in ('three.global.js', 'unpack.js', 'gunzip.js'):
            for url in re.findall(r'''["'(](https?://[^"')\s]+)''', p.read_text('utf-8').replace(f"const SHOPS = '{SHOPS}'", '')):
                if not url.startswith('http://www.w3.org/') and not (SERVER and url == SERVER and p.name == 'link.js'):
                    problems.append(f'{p.name} uses an outside address: {url}')
    # Nobody is asked for data before the notice says who asks (shell/web/owner.js).
    if SERVER and (not HOST or re.search(r": ''", (SHELL / 'web/owner.js').read_text('utf-8'))):
        problems.append('link.js has a SERVER, but its address is not https or shell/web/owner.js does not name the owner yet')
    if SERVER:
        problems.append('link.js has a SERVER, but game/text-privacy.js says that nothing is collected: write the policy anew, then take this check away')
    if SERVER and SERVER != DESK:
        problems.append('game/link.js and admin/address.js name different servers')
    if problems:
        sys.exit('Not built:\n  ' + '\n  '.join(problems))
    return files, pages


def esbuild():
    """The shrinker of code (cd libs && npm install). Without it the code goes in as it is written, which works just as well."""
    return ['node', str(ROOT / 'libs/shrink.mjs')] if (ROOT / 'libs/node_modules/esbuild').exists() and shutil.which('node') else None


def shrink(text, kind='js'):
    tool = esbuild()
    if not tool:
        return text
    return subprocess.run([*tool, kind], input=text.encode(), stdout=subprocess.PIPE, check=True).stdout.decode()


def bundle(pages):
    """What the pages load, as few small files. Returns {name in out folder: bytes} and the pages without their lists of scripts."""
    out, table, spare = {}, {}, []

    def add(key, data):
        """A file whose name carries a mark of its contents: once on the device, it never has to be fetched again."""
        path = Path(key); name = f'f/{path.stem}-{hashlib.sha256(data).hexdigest()[:10]}{path.suffix}'
        out[name] = data; table[key] = [name, len(data)]
        return name

    code = lambda text: gzip.compress(text.encode(), 9, mtime=0)
    add('three.bin', code((GAME / 'three.global.js').read_text('utf-8')))
    for p in sorted([*GAME.glob('models/*.bin'), *GAME.glob('sounds/*.bin'), *GAME.glob('light/*.bin')]):
        add(p.relative_to(GAME).as_posix(), p.read_bytes())
    add('gunzip.js', (GAME / 'gunzip.js').read_bytes())
    # A language and the letters only some languages need come, and are kept for playing offline, only where they are used.
    for p in sorted(GAME.glob('lang/*.json')):
        if p.stem != 'en':
            spare.append(add(p.relative_to(GAME).as_posix(), code(json.dumps(json.loads(p.read_text('utf-8')), ensure_ascii=False, separators=(',', ':')))))
    css = re.sub(r'url\((fonts/[^)]+)\)', lambda m: f'url({add(m[1], (GAME / m[1]).read_bytes())})', (GAME / 'font.css').read_text('utf-8'))
    spare += [n for n in out if n.endswith('.woff2') and not re.match(r'f/(latin|cyrillic)-', n)]
    done = {}
    for page, html in pages.items():
        scripts = [n for n in re.findall(r'<script src="([^"]+)"></script>\n', html) if n not in ('three.global.js', 'load.js', 'link.js')]
        key = page.replace('.html', '.bin')
        # The page itself holds only the styles of the loading sign; all the others come packed, together with the code.
        styles = shrink(re.search(r'<style>(.*?)</style>', html, re.S)[1], 'css').strip()
        first = ''.join(re.findall(r'^(?::root|\*|html,body|body|\[hidden\]|#app|#fade|\.i)\{.*|^#fade.*', re.search(r'<style>(.*?)</style>', html, re.S)[1], re.M))
        look = f"document.head.append(Object.assign(document.createElement('style'), {{ textContent: {json.dumps(styles, ensure_ascii=False)} }}));\n"
        add(key, code(look + shrink('\n'.join((GAME / n).read_text('utf-8') for n in scripts))))
        html = re.sub(r'<script src="[^"]+"></script>\n|<script>window\.MELT_HOME[^<]*</script>\n|<link rel="stylesheet"[^>]*>\n', '', html)
        done[page] = re.sub(r'<style>(.*?)</style>', lambda m: '<style>' + shrink(first, 'css').strip() + '</style>', html, flags=re.S), key
    start = shrink((GAME / 'link.js').read_text('utf-8')) + '\n' + shrink((GAME / 'load.js').read_text('utf-8')); own = [k for _, k in done.values()]
    version = hashlib.sha256(json.dumps(table).encode() + start.encode() + ''.join(h for h, _ in done.values()).encode()).hexdigest()[:12]
    for page, (html, key) in done.items():
        melt = {'version': version, 'ver': VER, 'home': page == 'home.html', 'code': ['three.bin', key], 'files': {k: v for k, v in table.items() if k not in own or k == key}}
        done[page] = html, melt, f'<style>{css.strip()}</style>\n', start
    return out, done, version, spare


def lay(target, out, pages, head, keep=None):
    if target.exists():
        shutil.rmtree(target)
    for name, data in out.items():
        path = target / name; path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(data)
    shell = shrink((SHELL / 'shell.js').read_text('utf-8'))
    for name, (html, melt, css, start) in pages.items():
        table = json.dumps({**melt, **({'keep': keep} if keep else {})}, separators=(',', ':'))
        # The way in stands before the long list of styles, so that files start to come while the page is still being read.
        page = re.sub(r'(</title>\n)', lambda m: m[1] + head + f'<script>{shell}</script>\n{css}<script>window.MELT={table};\n{start}</script>\n', html, count=1)
        (target / name).write_text(page, 'utf-8', newline='\n')


def privacy():
    """The pages /privacy/ for Google Play and for parents: plain HTML without any script, made from the texts that the game shows. The five languages of the code stand on
    one page, every language that comes as a pack has its own, /privacy/<code>/. Returns {folder: html}."""
    text = (GAME / 'text-privacy.js').read_text('utf-8')
    data = json.loads(text[text.index('= {') + 2:].rstrip().rstrip(';'))
    langs = {k: v for k, v in data.items() if isinstance(v, dict)}
    table = {k: (name, 'rtl: 1' in more) for k, name, more in re.findall(r"(\w+): \['([^']+)', '[^']+'(.*?)\](?=[,\n])", (GAME / 'lang.js').read_text('utf-8'))}
    english = json.loads((GAME / 'lang/en.json').read_text('utf-8')); places = {}
    for k, v in english.items():
        places.setdefault(v, k)
    def part(head, lines):
        items = [f'<li>{x[2:]}</li>' if x.startswith('- ') else f'<p>{x}</p>' for x in lines]
        return f'<h2>{head}</h2>' + re.sub(r'(<li>.*</li>)', r'<ul>\1</ul>', ''.join(items))
    def section(k, v):
        return f'<section id="{k}" lang="{k}"{" dir=rtl" if table[k][1] else ""}><h1>Melt It: {v["title"]}</h1><p class="since">{v["since"]}</p>{"".join(part(*p) for p in v["parts"])}<p><a href="mailto:{data["mail"]}">{data["mail"]}</a></p></section>'
    others = {}
    for k in table:
        if k not in langs:
            words = json.loads((GAME / f'lang/{k}.json').read_text('utf-8'))
            say = lambda x: [say(y) for y in x] if isinstance(x, list) else words.get(places.get(x, ''), x)
            if 'P.title' in words:
                others[k] = {'title': say(langs['en']['title']), 'since': say(langs['en']['since']), 'parts': say(langs['en']['parts'])}
    page = (SHELL / 'web/privacy.html').read_text('utf-8')
    def nav(up):
        return ' '.join(f'<a href="{up + "#" + k if k in langs else (up or "./") + k + "/"}" lang="{k}">{table[k][0]}</a>' for k in [*langs, *others])
    out = {'': page.replace('%NAV%', nav('')).replace('%BODY%', '\n'.join(section(k, v) for k, v in langs.items()))}
    for k, v in others.items():
        out[k] = page.replace('<html lang="en">', f'<html lang="{k}">').replace('%NAV%', nav('../')).replace('%BODY%', section(k, v))
    return out


def main():
    files, pages = game_files()
    out, pages, version, spare = bundle(pages)
    lay(ANDROID, out, pages, GUARD)
    lay(IOS, out, pages, '')
    extra = [SHELL / 'web/manifest.webmanifest', *sorted((SHELL / 'icons').glob('icon-*.png'))]
    lay(WEB, out, pages, WEB_HEAD, {'version': version, 'files': [n for n in out if 'gunzip' not in n and n not in spare], 'spare': spare, 'more': ['manifest.webmanifest', 'icon-48.png', 'icon-192.png'], 'pages': ['./', 'home.html']})
    for p in [*extra, SHELL / 'web/sw.js']:
        shutil.copyfile(p, WEB / p.name)
    # The admin page is laid beside the game, and is of no use without signing in. The page for parents comes when the game has a server.
    shutil.copytree(ROOT / 'admin', WEB / 'admin')
    (WEB / 'admin/index.html').write_text((ROOT / 'admin/index.html').read_text('utf-8').replace('%SERVER%', re.match(r'https://[\w.-]+', DESK)[0]), 'utf-8', newline='\n')
    if SERVER:
        for n in ('help.html', 'help-page.js', 'help-text.js', 'owner.js'):
            (WEB / n).write_text((SHELL / 'web' / n).read_text('utf-8').replace('%SERVER%', HOST[0] if n == 'help.html' else SERVER), 'utf-8', newline='\n')
    for k, html in privacy().items():
        (WEB / 'privacy' / k).mkdir(parents=True, exist_ok=True); (WEB / 'privacy' / k / 'index.html').write_text(html, 'utf-8', newline='\n')
    if '--moved' in sys.argv:
        (WEB / 'moved.js').write_text((SHELL / 'web/moved.js').read_text('utf-8').replace('%TO%', SITE), 'utf-8', newline='\n')
        for n in PAGES:
            (WEB / n).write_text((WEB / n).read_text('utf-8').replace('</head>', '<script src="moved.js"></script>\n</head>', 1), 'utf-8', newline='\n')
    else:
        shutil.copyfile(SHELL / 'web/move.html', WEB / 'move.html')
        (WEB / 'move.js').write_text((SHELL / 'web/move.js').read_text('utf-8').replace('%FROM%', OLD), 'utf-8', newline='\n')
    print(f'Built version {version}: web/, Android and iOS ({len(files)} game files in {len(out)}, {sum(map(len, out.values())) / 1e6:.1f} MB{"" if esbuild() else ", code not shrunk"})')


main()
