# Melt the winter: game source

Plain scripts, no build step. Open `index.html` from any web server or a WebView.

- Works offline: no outside addresses, three.js 0.188 and the font are in this folder.
- Load order: link.js, load.js (in the head), three.global.js, unpack.js, models.js, art.js, moves.js, gait.js, props.js, isles.js, icons.js, text.js, text-es.js, text-fr.js, text-pt.js, text-family.js, text-names.js, text-parent.js, text-help.js, text-privacy.js, sounds.js, takes.js, sound.js, math.js, ui.js, quiz.js, shop.js, offer.js, family.js, welcome.js, help.js, land.js, world.js, life.js, play.js, sea.js, game.js; styles: font.css.
- How it gets to the child (since 1.9). `load.js` runs first and fetches only what the first picture needs: the figures of the child's world and hero; the bar under the snowflake shows how far it is. The rest comes one file after another while the child plays. `build.py` puts the code of each page into one file, packs everything with gzip by itself (some connections do not pack), gives files names that change with their contents (folder `f/`) and writes `load.js` into the page. `shell/web/sw.js` keeps what comes and, when the game says that nothing is needed at once any more, saves the rest for playing without the internet. A first visit needs about 0.6 MB, everything together is 3.5 MB (was 17 MB).
- Figures are in packs, `models/*.bin`: `core` always, `world0` to `world3` what a world shows at once, `goods0` to `goods3` its better tools, animals and buildings, `heroes`, `extra` (shop, finds, helpers), `home`. `MODELS(name)` may be called at any time: a figure whose pack is still on its way is empty and fills in by itself. Pictures of figures wait for the pack. `MODELS.with([packs])` waits, `unveil()` in `game.js` keeps the loading sign until the world is there.
- `three.global.js` holds only the parts of three.js that the game uses. After using something new of `THREE`: `cd libs && npm install && node build.mjs`. The same `npm install` lets `build.py` shorten the code; without it the build works too, a little bigger.
- What is where: `models.js` the list of figures and their sizes (built by `art/build.py`, see below), `art.js` how figures are drawn, `props.js` tools, clothes and things for the playground, `isles.js` the 12 islands (4 worlds, 3 islands each), their parts, prices and the parts of the boat, `math.js` the 18 kinds of tasks, `quiz.js` their screens, `ui.js` the shop, map and album, `family.js` profiles and the grown-ups' area, `land.js` the picture and the ground made of hexagons, `world.js` the state, the balance and what stands on an island, `life.js` coins, helpers, the grown-up fox, animals and surprises, `play.js` what Pip can do on the playground, `sea.js` sailing, the world map and the small map, `game.js` melting, one step, one picture, saving and the start.
- Two pages: `index.html` is the game, `home.html` with the folder `home/` is Pip's own island (house, garden, neighbours). See below.
- The ground: every hexagon is one block with its own height of snow, so the percent of a part is counted exactly. Every part has a post with a sign; a part finishes itself when 4% is left. A full backpack melts nothing.
- Outlines: `FORMS` in `isles.js`, one per island (bean, heart, clover, star and so on), given as the distance to the shore in every direction. The parts share the ground evenly by themselves.
- The world: twelve islands in rows of three (`PLOTS` in `sea.js`). At the pier the child goes out to sea and steers the boat with a finger; touching an open island lands there, a tap on an island sends the boat to it. An island opens when the one before it is clear and its part of the boat is bought.
- The shop has two halves: what makes Pip stronger (green, arrow) and what is only for joy (pink, smile). Clothes and the playground change nothing in the balance.
- Every world leaves something of its own on a cleared block (water, last leaves, running sand, star dust), and has its own small sound (`sound`), steam and clothes of the grown-up fox (`elder`) in `isles.js`.
- Balance: TOOL, TANK and prizes in `world.js`, prices and pay in `isles.js`, helpers in `life.js`. A bot needs 4 to 11 minutes for an island and about 90 for all 12; a child needs two to three times longer.
- Saves have `v: 2`. `upgrade()` in `game.js` turns older ones into it: a fifth of the coins, an unfinished island starts again. `lay: 2` marks the outlines of 1.5; in an older save the parts that were clear stay clear, the others start anew (`redo`).
- Progress: localStorage key `melt-1` for the first child, `melt-1-<id>` for the others, and `melt-family` for the PIN, the profiles (names and photos stay on the device) and the settings of the device. Keep the page address (origin) stable in an app, otherwise progress is lost.
- Sound and vibration start after the first touch. Portrait and landscape both work; safe areas are handled in CSS.
- Wrapper projects should copy these files, not edit them here.

- What is free and what is sold is set on the admin page («Магазин») and comes from the server: `shop.js` asks for it without saying who asks, at most once an hour, and keeps the last answer. `FIRST` in it (the same as in `server/supabase/functions/melt/shop.js`) counts until then. A lot is a run of islands; its product in Google Play is called after them (`isles_2_3`, `isles_4_5_6`). Only lots that hold the next closed island can be bought, so nobody can jump ahead. Lots and prices are for the Android app alone; the site has none and is set by its mode.
- Where it is sold: `modes` for the Android app and for the site. `sell` (Google Play), `free` (all open), `test` (opens free, says that no money is taken), `app` (points to the app), `soon`. Payment: `android/…/Shop.java` tells `MeltShell.heard()` prices and purchases. `F.owned` holds gifts and islands reached before selling began, `F.play` what Google says was bought; a purchase that is missing on three days closes again.
- The windows are in `offer.js`: a child sees the next island without a price, the price stands behind the grown-ups' gate. The button `#islesBtn` (Android only, while something is still closed) and the child's card lead through the gate to one window with all sets (`SHOP.shelf()`): open, for sale now, later, and everything at once. What a set saves (`SHOP.saves()`) is counted from Google's own amounts and from the islands this family still needs; a set with islands it has is shown only while that is cheaper. A lot with `check` is for trying a real payment: it shows only where a gift code with `check` was typed. `SHOP.step()` reports how far a purchase went (`melt/step`: step, product, Google's error number, app version, nothing about the person); what cannot be sent waits in `F.steps`. The world map never shows a price. Gift codes are typed in the settings of the grown-ups. Balance from the admin page: `deal()`, `partCost()`, `SHOP.prize`, speed and coins in `game.js`.
- All islands are about the same size (`r` 31 and more); the first has six parts and the usual prices.
- Every island has its own ground (`ground` in `isles.js`), far from the colour of the snow, leaves, sand or dust on it and from the islands next to it. `lay: 4` in a save marks the bigger first island (`anew()` in `game.js`).
- Shut islands lie under the weather of their world, on the sea (`weather` in `sea.js`) and on the map (`storm`); a little of their ground shows through.

- In the Android app `STORE` (`ui.js`) is true: the name is Melt It, and what is sold follows `modes.android`. The buttons for testing are there only in the mode `test`.
- The privacy policy is `text-privacy.js`, five languages, the others in their packs (`P.…`, pages `/privacy/<code>/`). `family.js` shows it in the settings of the grown-ups, `build.py` makes the page `/privacy/` of the site from it. It tells of the shop, gift codes and Google Play, and that nothing about the family is sent, which is true only while `SERVER` in `link.js` is empty; `build.py` refuses to build otherwise.

## Languages

- English, Spanish, French, Portuguese and Russian are in the code (`text-*.js`). Every other language is a pack, `lang/<code>.json`, which is fetched only when somebody chooses it; `lang.js` (`SPEAK`) brings it, puts it into the same tables (`TEXT`, `FAMILY`, `NAMES`, `PRIVACY`…) and shows in English what it lacks. So a new English line breaks nothing.
- A pack holds the words by the place of the English line: `F.pin` is `FAMILY.en.pin`. `{0}` is the first value, `{0|one|many}` a form that follows the number, `a || b` is b when the last value is missing. `letters` is the alphabet for the task with the first letter, `D.0` to `D.6` the days from Sunday.
- To add a language: a line in `LANGS` (`lang.js`), a flag `flag-<code>` in `icons.js` or a letter as its sign, the pack, letters in `font.css` when Balsamiq Sans lacks them. `node test/lang.mjs --list` prints the lines to translate, `--fill` copies lines that stand twice, without an option it checks all packs, `--snap` remembers the English the packs were made from.
- After a change of an English line `node test/lang.mjs` names it until it is translated anew and `--snap` is run.
- Arabic is read from right to left: `#sheet` and `#toast` get `dir="rtl"`, sums, rows, keys and the play itself stay. In the styles of windows use `margin-inline-start` and the like, never left and right.
- Uzbek is written in the alphabet of the law signed on 21 October 2026 (Ş, Ç, Ö, Ğ), official from 22 April 2027. The numerals are 0 to 9 in all languages.
- None of the packs was checked by a native speaker. The server knows only the five languages of the code for letters and news; the others get English.

## What the app wrappers rely on (keep when changing the game)

- localStorage keys starting with `melt-`
- `#app` CSS variables `--t`, `--r`, `--b`, `--l` (safe areas)
- the `.x` close button inside `#veil` (the Android Back button clicks it)
- the plain `<head>` tag in index.html
- no outside addresses

## Languages

- English is the default. Also: Spanish (es), French (fr), Brazilian Portuguese (pt), Russian (ru). The choice is in the settings and in the grown-ups' area.
- On a device set to one of those languages the game asks once; `navigator.languages` must show the device languages.
- A new language: copy `text-es.js`, translate every key, add a part to `text-family.js` and to `text-names.js` (short names under the pictures), add the script to index.html and a line to `LANGS` in ui.js.
- Tasks have no words to read, except the reading task.

## Grown-ups, children and codes (since 2.1)

- `welcome.js` is the first setup, made by a grown-up in short windows with an answer already chosen in each: language, child and age, tasks, time and tasks a day, reward, PIN, where to find what. `setup(steps, end, from)` runs any list of steps: the same windows serve for one more child and for families that played before 2.1 (offered once, `F.set`, `F.later`).
- Tasks of a child: `S.focus` holds up to five skills chosen by the grown-up; empty means three skills by age (`advised` in `math.js`, in the order of `LADDER`). Tasks and chests take them in turn. A learned skill makes room for the next one, and the promised reward goes to `S.owed` until the grown-up marks it as given. `S.plan` still sets a skill for one part of an island.
- `S.goal` is the number of tasks a day (shown in the task window), `DAYPRIZE` the coins for reaching it, `S.limit` the minutes a day. Time counts only while somebody plays: not on pause, not in the windows of the grown-ups, not after 90 seconds without a touch.
- The door (`door()` in `family.js`): who plays, and the child's own four digits. Pause leads to it as well. While `shut` is true nothing runs and no time passes. Five wrong tries make the keys rest for 30 seconds, then longer each time, also after a new start. A forgotten code is set anew by a grown-up behind the PIN. `sessionStorage melt-in` tells the home island who came in.
- This keeps children out of each other's games; it is not a safe. The codes stand in localStorage of the device and nowhere else.
- Texts of all this: `text-parent.js`, five languages.

## The parent's account and help from support
- The account belongs to the parent: an e-mail address and six digits from a letter, no password. The child never signs in. It is offered in the first setup ("Already playing on another device?" under the first child, and a window of its own later), can always be skipped, and lives in the grown-ups' area under "Account".
- One account has up to ten devices with the same children. `take()` in `link.js` puts saves of other devices on this one, `gather()` joins an account (the game opens anew and `signedIn()` in `welcome.js` asks for the names, which are never sent). If two devices played at once, the server keeps the save that got further (`further()` in `saves.js`) and the other one goes to the earlier saves.
- With an account the number of a new child is drawn by chance (`LINK.number`), so never count on 1, 2, 3.
- `link.js` runs before everything else and is the only place that talks to the internet; with an empty `SERVER` nothing of this exists. Before the digits or the link from the e-mail are used, only the address is sent.
- What leaves the device is decided by `strip()` there and by `KEYS` in `server/supabase/functions/melt/saves.js`. Names, photos, codes, the PIN, `reward`, `own` and `owed` never do. A new field of the save must be added to `KEYS` by hand.
- A repair is a function in `DO` (`link.js`), a rule in `OPS` (`saves.js`), and words in `admin/words.js` and `text-help.js`. `help.js` carries it out when no window is open.
- A save that fails to start twice is replaced by the last good one (`melt-good`; the bad one is kept in `melt-bad`), also without a server. `melt-run` tells whether the game was torn away.
- Framed with a `window.name` that begins with `melt-copy:`, the game is a copy for support: it keeps and sends nothing.

## The home island

- `home.html` loads the shared scripts (three.js, models, art, props, icons, sound) and its own from `home/`: `models.js` figures only it uses (`art/home/`), `land.js` ground and dust, `world.js` what stands there and the prices, `tasks.js` picture tasks, `game.js` rules and saving, `ui.js` signs and sheets, `text.js` five languages.
- It is open from the start: a tap on the house on the world map, or by boat (`HOME` in `sea.js`). The boat leads back to `index.html#sea`.
- It borrows the child's save: coins, clothes, the boat and the minutes of the day are the same. Its own progress is `<key of the child>-home`.
- A sheet for trying things out (time, coins, logs) and the "Skip" button are hidden until a grown-up turns them on in the settings (`F.tests`).

## Figures and sounds

- Characters are toys of rounded blocks: `art/blocks.py` has the six heroes, the 24 animals, the helpers, the guests and the grown-up fox; `art/heroes.py` has the clothes. The design is our own: no names, logos or models of other games.
- Figures are made by scripts in Blender: `art/`. `pip install bpy numpy scipy scikit-image meshoptimizer`, then `python art/build.py` makes all, and `python art/build.py palm tree` only those. `art/pack.py` then leaves out triangles nobody can see the lack of (`ERROR`) and writes `game/models/*.bin` and the list `game/models.js`. `art/preview.html` shows them.
- Sounds are soft short ones, some made in `art/voices.py` (all animal voices too), some recordings from open collections (CC0), listed in `SOUNDS.md`. Nothing sounds all the time, by the wish of the owner. `art/sounds.py` cuts them into `sounds/*.bin` (`first` the ones the game starts with, `more` the others to choose from, `voices`, `home`) and the list `sounds.js`. A grown-up can hear and choose each one in the game: settings, For grown-ups, Sounds.
- Walking: `moves.js` holds the clips of the Quaternius platformer character (CC0, `art/quaternius/`), sampled by `art/moves.py` (Blender). `gait.js` puts them on the blocks of every hero, blends them and keeps a foot where it came down until the next step (`gait.slide` stays 0).
- Baked light: `light.js` and `light/<island>.bin`, so far for island 0 (`BAKED`, and the list in `load.js`). Everything that stands still has its sun shadow, sky light and light from around from Blender Cycles; only those who move throw a counted shadow. To bake: `node art/light/export.mjs 0 /tmp/l0 && python art/light/bake.py /tmp/l0 64 224 && python art/light/pack.py /tmp/l0`, 3 minutes. After moving anything on such an island bake again: `stillSum()` notices the change, and until then the island uses counted shadows. Sky: Poly Haven, Rooitou Park (CC0).
- Sounds take turns: often heard ones have four takes (`art/takes.py`), and `SOUND.play` changes pitch by 5 to 10 % and loudness every time.
- Far away figures are drawn with fewer triangles (`coarse` in art.js); on a slow phone the game lowers sharpness, shadows and detail by itself.

## Checks

- `node test/tasks.mjs` makes 30,000 tasks of all kinds and levels and checks every answer.
- `node test/help.js` and `node test/admin.js` try the account, several devices and help from support with a local server, see `server/README.md`.
- `node test/shop.js` tries selling, gifts, sales and old saves with a made-up Google Play; `node test/shop-admin.js` the page «Магазин», `node test/store.js` the built Android game.
- `node test/langs.js [ar,kk] [folder of pictures]` opens every window in every language on a small phone and finds words that do not fit; `node test/langs-offline.js` tries a pack in the built site without the internet.
- `node test/family.js` goes through the setup of old families, codes, pause, time, goal and rewards.
- `node test/play.js 0` plays an island to the end without drawing (0 to 11) and reports errors, foot sliding and leg stretch. `node test/sounds.js` checks turns, pitch and loudness.
- `node test/home/story.js` plays the home island from the first tree to the second house, `node test/home/touch.js` uses real touches.
