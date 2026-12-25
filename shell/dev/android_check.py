"""Plays through the test version of the Android app on a connected phone or emulator and checks what an app can break.
Run from Git Bash after `source android/env.sh` and installing app-debug.apk: python shell/dev/android_check.py [folder for screenshots]"""
import json, subprocess, sys, time
from cdp import Page

APP, OUT = 'com.meltwinter.game.debug', sys.argv[1] if len(sys.argv) > 1 else None


def adb(*a, raw=False):
    r = subprocess.run(['adb', *a], capture_output=True).stdout
    return r if raw else r.decode('utf-8', 'replace').strip()


def start():
    adb('shell', 'am', 'start', '-W', '-n', APP + '/com.meltwinter.game.MainActivity'); time.sleep(5)
    adb('forward', 'tcp:9335', 'localabstract:webview_devtools_remote_' + adb('shell', 'pidof', APP))
    return Page(9335, 'game/index.html')


def shot(name):
    if OUT: open(f'{OUT}/{name}.png', 'wb').write(adb('exec-out', 'screencap', '-p', raw=True))


COPY = "JSON.parse(MeltNative.load()).keys['melt-1']"
FPS = "new Promise(r=>{let n=0,t0=performance.now(),l=t0,w=0;(function f(t){n++;w=Math.max(w,t-l);l=t;t-t0>4000?r([Math.round(n/(t-t0)*1000),Math.round(w)]):requestAnimationFrame(f)})(t0)})"
CLICK = "(id=>{document.getElementById(id).click();return !document.getElementById('veil').hidden})"

adb('shell', 'pm', 'clear', APP)
adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed')
p = start()
print('sound before a touch:', p.js('MeltShell.sound()'))
w, h = map(int, adb('shell', 'wm', 'size').split()[-1].split('x'))
swipe = subprocess.Popen(['adb', 'shell', 'input', 'swipe', str(w // 2), str(h * 7 // 10), str(w // 2 + w // 8), str(h * 9 // 10), '6000'])
time.sleep(1); print('fps and longest frame in ms while clearing snow:', p.js(FPS)); swipe.wait()
print('sound after a touch:', p.js('MeltShell.sound()'), 'progress:', p.js("document.getElementById('progNum').textContent"))
shot('play')
for tag, text in [('en-US', 'Two plus three'), ('es-US', 'Dos más tres'), ('fr-FR', 'Deux plus trois'), ('pt-BR', 'Dois mais três'), ('ru-RU', 'Два плюс три')]:
    adb('logcat', '-c'); p.js(f"meltSpeak('{text}','{tag}')"); time.sleep(5)
    print('voice', tag, [l.split(': ', 1)[-1] for l in adb('logcat', '-d').splitlines() if 'Synthesis request' in l or 'no voice for' in l][-1:] or 'NO REQUEST')
print('menu open:', p.js(CLICK + "('menuBtn')")); adb('shell', 'input', 'keyevent', 'BACK'); time.sleep(1)
print('after Back, menu open:', p.js("!document.getElementById('veil').hidden"))
adb('shell', 'input', 'keyevent', 'BACK'); time.sleep(2); print('sound in the background:', p.js('MeltShell.sound()'))
p = start(); adb('shell', 'input', 'tap', str(w // 2), str(h // 2)); time.sleep(1); print('sound after coming back:', p.js('MeltShell.sound()'))
p.js("{const s=JSON.parse(localStorage.getItem('melt-1'));s.coins=77;s.lang='ru';s.spoke=1;localStorage.setItem('melt-1',JSON.stringify(s))}")
adb('shell', 'am', 'force-stop', APP); p = start()
print('coins after a sudden stop:', p.js("document.getElementById('coins').textContent"))
adb('shell', 'am', 'force-stop', APP); adb('shell', 'run-as', APP, 'rm', '-rf', 'app_webview'); p = start()
print('coins after the browser storage is wiped:', p.js("document.getElementById('coins').textContent"))
adb('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0'); adb('shell', 'settings', 'put', 'system', 'user_rotation', '1'); time.sleep(4)
print('sideways:', p.js("({size:innerWidth+'x'+innerHeight,insets:MeltNative.insets(),coins:Math.round(document.querySelector('.pill').getBoundingClientRect().left)})")); shot('wide')
adb('shell', 'settings', 'put', 'system', 'user_rotation', '0'); time.sleep(3); shot('tall')
print('errors:', [l for l in adb('logcat', '-d', '-s', 'Melt:E', 'AndroidRuntime:E').splitlines() if ' E ' in l] or 'none')
