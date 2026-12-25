# Melt the winter: game source

Plain scripts, no build step. Open `index.html` from any web server or a WebView.

- Works offline: no outside addresses, three.js 0.188 and the font are in this folder.
- Load order: three.global.js, models.js, art.js, props.js, isles.js, icons.js, text.js, text-es.js, text-fr.js, text-pt.js, text-family.js, sounds.js, sound.js, math.js, ui.js, quiz.js, family.js, land.js, world.js, life.js, game.js; styles: font.css.
- What is where: `models.js` every figure (built by `art/build.py`, see below), `art.js` how figures are drawn, `props.js` tools, clothes and things for the playground, `isles.js` the 12 islands (4 worlds, 3 islands each), their parts, prices and the parts of the boat, `math.js` the 18 kinds of tasks, `quiz.js` their screens, `ui.js` the shop, map and album, `family.js` profiles and the grown-ups' area, `land.js` the picture and the ground made of hexagons, `world.js` the state, the balance and what stands on an island, `life.js` coins, helpers, the grown-up fox, animals and surprises, `game.js` melting, one step, one picture, saving and the start.
- The ground: every hexagon is one block with its own height of snow, so the percent of a part is counted exactly. Every part has a post with a sign; a part finishes itself when 4% is left. A full backpack melts nothing.
- Every world leaves something of its own on a cleared block (water, last leaves, running sand, star dust), and has its own small sound (`sound`), steam and clothes of the grown-up fox (`elder`) in `isles.js`.
- Balance: TOOL, TANK and prizes in `world.js`, prices and pay in `isles.js`, helpers in `life.js`. A bot needs 5 to 13 minutes for an island and about 90 for all 12; a child needs two to three times longer.
- Saves have `v: 2`. `upgrade()` in `game.js` turns older ones into it: a fifth of the coins, an unfinished island starts again.
- Progress: localStorage key `melt-1` for the first child, `melt-1-<id>` for the others, and `melt-family` for the PIN, the profiles (names and photos stay on the device) and the settings of the device. Keep the page address (origin) stable in an app, otherwise progress is lost.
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
- A new language: copy `text-es.js`, translate every key, add a part to `text-family.js`, add the script to index.html and a line to `LANGS` in ui.js.
- Tasks have no words and no voice: signs, numbers and things only.

## Figures and sounds

- Figures are made by scripts in Blender: `art/`. `pip install bpy numpy scipy scikit-image`, then `python art/build.py palm tree` makes those again and writes `game/models.js`. Without names it makes all. `art/preview.html` shows them.
- Sounds are soft short ones, some made in `art/voices.py` (all animal voices too), some recordings from open collections (CC0), listed in `SOUNDS.md`. Nothing sounds all the time, by the wish of the owner. `art/sounds.py` cuts them into `sounds.js`. A grown-up can hear and choose each one in the game: settings, For grown-ups, Sounds.
- Far away figures are drawn with fewer triangles (`coarse` in art.js); on a slow phone the game lowers sharpness, shadows and detail by itself.

## Checks

- `node test/tasks.mjs` makes 30,000 tasks of all kinds and levels and checks every answer.
