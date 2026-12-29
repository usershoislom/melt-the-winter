"""Measures the test version of the Android app on a real phone: how fast every world is drawn, and whether the ear works.
It touches only com.meltwinter.game.debug, never the installed game.
python shell/dev/phone_check.py speed|voice|mic|shots [folder with test sounds or for screenshots]"""
import base64, glob, json, os, subprocess, sys, time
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
elif what == 'voice':
    p = world(4, voice={'on': True, 'got': {}})
    for f in sorted(glob.glob(folder + '/*.wav')):
        lang, wav = os.path.basename(f)[:2], base64.b64encode(open(f, 'rb').read()).decode()
        print(os.path.basename(f), p.js("""(async(lang,wav)=>{const w=new Worker('voice/worker.js'),u=n=>new URL('voice/'+n,location.href).href,next=()=>new Promise(r=>{w.onmessage=e=>e.data.is!=='step'&&r(e.data)});let q=next(),t=performance.now();w.postMessage({do:'load',url:u(lang+'.bin'),wasm:u('vosk.wasm'),keep:false});const r0=await q,load=performance.now()-t;
        const x=new DataView(Uint8Array.from(atob(wav),c=>c.charCodeAt(0)).buffer),n=2000,total=(x.byteLength-44)>>1;w.postMessage({do:'listen',id:1,words:numbersTo(lang,20).flatMap(([,p])=>p),rate:16000});let sum=0,most=0,c=0,text='';for(let i=0;i+n<=total;i+=n){const d=new Float32Array(n);for(let k=0;k<n;k++)d[k]=x.getInt16(44+2*(i+k),true);q=next();w.postMessage({do:'sound',data:d});const m=await q;sum+=m.took;most=Math.max(most,m.took);c++;if(m.text)text=m.text}w.terminate();return r0.is+(r0.text||'')+', loaded in '+Math.round(load)+' ms, part of real time: '+(sum/c).toFixed(2)+', most '+most.toFixed(2)+', heard: '+text})(""" + json.dumps(lang) + ',' + json.dumps(wav) + ')'))
elif what == 'mic':
    # Only how loud the room is. No sound is kept.
    adb('shell', 'pm', 'grant', APP, 'android.permission.RECORD_AUDIO')
    for way in ('app', 'plain', 'clean'):
        p = world(4, voice={'on': True, 'got': {}})
        print(way, p.js("""(async way=>{await VOICE.load();VOICE.only(way);return await new Promise(r=>{let n=0,sum=0,top=0;const t=performance.now();VOICE.listen({phrases:['one','two'],words(){},level(v){n++;sum+=v/7;top=Math.max(top,v/7)},opened(){this.at=performance.now()-t},done(why,about){r({why,...about,pieces:n,usual:+(sum/n).toFixed(5),most:+top.toFixed(5)})}});setTimeout(()=>VOICE.stop('time'),6000)})})(""" + json.dumps(way) + ')'))
        adb('shell', 'am', 'force-stop', APP)
elif what == 'shots':
    os.makedirs(folder, exist_ok=True)
    for isle in (0, 4, 6, 9):
        p = world(isle); p.js(LOOK); open(f'{folder}/isle{isle}.png', 'wb').write(adb('exec-out', 'screencap', '-p', raw=True))
print('errors:', [l for l in adb('logcat', '-d', '-s', 'Melt:E', 'AndroidRuntime:E').splitlines() if ' E ' in l][-5:] or 'none')
