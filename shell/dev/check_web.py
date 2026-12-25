"""Checks the built web version in a hidden Edge window: errors, saving, and a start with the server switched off."""
import functools, http.server, subprocess, sys, tempfile, threading, time
from pathlib import Path
from cdp import Page

ROOT = Path(__file__).resolve().parents[2]
EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else None


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'web')))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as box:
    edge = subprocess.Popen([EDGE, '--headless=new', '--remote-debugging-port=9334', f'--user-data-dir={box}', '--no-first-run', '--window-size=1180,820', 'about:blank'])
    try:
        for _ in range(40):
            time.sleep(.5)
            try: page = Page(9334); break
            except (OSError, StopIteration): pass
        page.call('Page.enable'); page.call('Runtime.enable'); page.call('Log.enable')
        page.call('Page.navigate', url=url); time.sleep(6)
        print('offline copy:', page.js("navigator.serviceWorker.ready.then(async r=>r.active.state+' '+(await caches.keys())+' files '+(await (await caches.open((await caches.keys())[0])).keys()).length)"))
        page.call('Page.addScriptToEvaluateOnNewDocument', source="{const s=JSON.parse(localStorage.getItem('melt-1')||'null');if(s){s.coins=77;localStorage.setItem('melt-1',JSON.stringify(s))}}")
        server.shutdown(); server.server_close()
        page.call('Page.reload'); time.sleep(6)
        print('server off:', page.js("({title:document.title,coins:document.getElementById('coins')?.textContent,size:innerWidth+'x'+innerHeight})"))
        for name, w, h in [('ipad', 1180, 820), ('phone', 390, 844), ('phone-wide', 844, 390)]:
            page.call('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=True); time.sleep(1.5)
            if OUT: page.shot(OUT / f'{name}.png')
        bad = [e['params'] for e in page.events if e['method'] == 'Runtime.exceptionThrown' or e['method'] == 'Log.entryAdded' and e['params']['entry']['level'] == 'error']
        print('errors:', bad or 'none')
    finally:
        edge.terminate(); edge.wait()
