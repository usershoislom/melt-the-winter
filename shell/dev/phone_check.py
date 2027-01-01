"""Measures the test version of the Android app on a real phone: how fast every world is drawn.
It touches only com.meltwinter.game.debug, never the installed game.
python shell/dev/phone_check.py speed|shots [islands or folder for screenshots]"""
import json, os, subprocess, sys, time
from cdp import Page

APP, HERE = 'com.meltwinter.game.debug', os.path.dirname(os.path.abspath(__file__))
what, folder = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else '.'


def adb(*a, raw=False):
    r = subprocess.run(['adb', '-d', *a], capture_output=True).stdout
    return r if raw else r.decode('utf-8', 'replace').strip()


def start():
    adb('shell', 'am', 'start', '-W', '-n', APP + '/com.meltwinter.game.MainActivity'); time.sleep(6)
    adb('forward', 'tcp:9335', 'localabstract:webview_devtools_remote_' + adb('shell', 'pidof', APP))
    return Page(9335, 'game/')


def world(isle, **family):
    """Opens the game on this island with a saved game made for tests."""
    keys = json.load(open(HERE + '/fixture.json', encoding='utf-8'))
    keys['melt-1'].update(isle=isle, open=11, boat=11); keys['melt-family'].update(family)
    p = start(); p.js('(k=>{for(const n in k)localStorage.setItem(n,JSON.stringify(k[n]))})(' + json.dumps(keys) + ')'); time.sleep(1)
    adb('shell', 'am', 'force-stop', APP); return start()


# Pip walks in a circle for a while; the usual, the late and the longest time between two pictures, in ms.
LOOK = """(async()=>{await new Promise(r=>setTimeout(r,1500));return await new Promise(r=>{const d=[];let l=performance.now();const t0=l;(function f(t){if(t>l)d.push(t-l);l=t;const a=(t-t0)/700;input.x=Math.cos(a);input.z=Math.sin(a);if(t-t0<4500)return requestAnimationFrame(f);input.x=input.z=0;d.sort((x,y)=>x-y);r([d.length/(t-t0)*1000,d[d.length>>1],d[d.length*.85|0],d[d.length-1]].map(x=>+x.toFixed(1)))})(l)})})()"""

if what == 'speed':
    for isle in [int(x) for x in folder.split(',')] if folder != '.' else [0, 4, 6, 9]:
        p = world(isle)
        if isle in (0, 6): print('screen', p.js("[innerWidth,innerHeight,devicePixelRatio,renderer.getContext().getParameter(renderer.getContext().RENDERER)]"))
        print('island', isle, 'chosen by itself after 40 s:', end=' ', flush=True); t = time.time()
        while time.time() - t < 40: p.js(LOOK)
        print(p.js('[PACE.step,PACE.sharp,PACE.lite]'), p.js(LOOK))
        for n, step in enumerate(p.js('PACE.steps')):
            p.js(f'PACE.fix({n});lighten()'); print('  step', n, step, 'fps, usual, late, longest:', p.js(LOOK), flush=True)
elif what == 'shots':
    os.makedirs(folder, exist_ok=True)
    for isle in (0, 4, 6, 9):
        p = world(isle); p.js(LOOK); open(f'{folder}/isle{isle}.png', 'wb').write(adb('exec-out', 'screencap', '-p', raw=True))
print('errors:', [l for l in adb('logcat', '-d', '-s', 'Melt:E', 'AndroidRuntime:E').splitlines() if ' E ' in l][-5:] or 'none')
