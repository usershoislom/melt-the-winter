"""Draws all app icons from the game's fox. Run from the kid folder: python shell/dev/icons.py (needs Microsoft Edge)."""
import base64, functools, http.server, io, subprocess, tempfile, threading, time
from pathlib import Path
from PIL import Image
from cdp import Page

ROOT = Path(__file__).resolve().parents[2]
EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as box:
    edge = subprocess.Popen([EDGE, '--headless=new', '--remote-debugging-port=9333', f'--user-data-dir={box}', '--no-first-run', f'http://127.0.0.1:{server.server_port}/shell/dev/icon.html'])
    try:
        for _ in range(40):
            time.sleep(.5)
            try:
                page = Page(9333, 'icon.html')
                if page.js('typeof draw') == 'function': break
            except (OSError, StopIteration): pass
        get = lambda *a: Image.open(io.BytesIO(base64.b64decode(page.js(f'draw({",".join(map(repr, a))})'))))
        full, front, back = get('full', 1024, 1.7, 1.24).convert('RGB'), get('front', 1024, 1.2), get('back', 1024, 1.2).convert('RGB')
    finally:
        edge.terminate(); edge.wait()

out = ROOT / 'shell/icons'; out.mkdir(exist_ok=True)
for n in (180, 192, 512): full.resize((n, n), Image.LANCZOS).save(out / f'icon-{n}.png')
mask = back.copy(); mask.paste(front, (0, 0), front); mask.resize((512, 512), Image.LANCZOS).save(out / 'icon-maskable-512.png')
res = ROOT / 'android/app/src/main/res'
for name, k in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    d = res / f'mipmap-{name}'; d.mkdir(parents=True, exist_ok=True); n = int(108 * k)
    front.resize((n, n), Image.LANCZOS).save(d / 'ic_front.png'); back.resize((n, n), Image.LANCZOS).save(d / 'ic_back.png')
app = ROOT / 'ios/Melt/Assets.xcassets/AppIcon.appiconset'; app.mkdir(parents=True, exist_ok=True)
full.save(app / 'icon-1024.png')
print('Icons are ready')
