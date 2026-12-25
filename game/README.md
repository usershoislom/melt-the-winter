# Melt the winter: game source

Plain scripts, no build step. Open `index.html` from any web server or a WebView.

- Works offline: no outside addresses, three.js 0.188 and the font are in this folder.
- Load order: three.global.js, kit.js, autumn.js, worlds.js, isles.js, text.js, text-es.js, text-fr.js, text-pt.js, math.js, game.js; styles: font.css.
- Progress: localStorage key `melt-1`. Keep the page address (origin) stable in an app, otherwise progress is lost.
- Sound and vibration start after the first touch. Portrait and landscape both work; safe areas are handled in CSS.
- Wrapper projects should copy these files, not edit them here.

## What the app wrappers rely on (keep when changing the game)

- localStorage keys starting with `melt-`
- `#app` CSS variables `--t`, `--r`, `--b`, `--l` (safe areas)
- the `.x` close button inside `#veil` (the Android Back button clicks it)
- the plain `<head>` tag in index.html
- no outside addresses

## Languages

- English is the default. Also: Spanish (es), French (fr), Brazilian Portuguese (pt), Russian (ru). The choice is in the settings and in the grown-ups' area.
- On a device set to one of those languages the game asks once; `navigator.languages` must show the device languages.
- A new language: copy `text-es.js`, translate every key, add the script to index.html and a line to `LANGS` in game.js.
- Reading aloud uses `speechSynthesis`. Where a WebView has none, the wrapper can define `window.meltSpeak(text, tag)` (tags: en-US, es-US, fr-FR, pt-BR, ru-RU) and `window.meltHush()` to stop. Without either, the loudspeaker button is hidden.
