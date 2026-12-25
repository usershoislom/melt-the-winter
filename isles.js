// The islands, in the order they open. Buildings share their jobs: house pays more, mill clears everywhere, light clears in a circle.
// pay: what a full load earns. price: the shop. loot: what is hidden; new things go to the end of the list, because saves remember places in it.
// low, high: colours of what lies on top. melts: how each tool eats into it. wet: what the ground does right after.
const ISLES = [{
  pay: [10, 20, 35, 55, 80], price: { tool: [10, 50, 130, 270], pack: [15, 45, 120, 250], boots: [20, 70, 150], house: [60], mill: [110], light: [170] },
  sites: { house: [-12, -2, .4], mill: [18, -10, -.4], light: [-7, -29, 0] }, looks: { house: 'house', mill: 'mill', light: 'light', gem: 'gem.0', guest: 'guest.0', heap: 'heap.0' },
  make: { house: () => build('house'), mill: () => build('mill'), light: () => build('light', beam), cover: makeIce, stand: () => { const g = group(model('pine')); g.cap = model('pine.cap'); g.add(g.cap); return g; }, tree: k => model('tree', k % 3 ? '#5fc04f' : '#ffb1c0'), rock: () => model('rock') },
  loot: [['chest', 5, 0], ['bunny', -6, 1], ['heat', 10, 8], ['chest', -11, 13], ['penguin', 17, 3], ['chest', 2, -11], ['chick', -3, 20], ['chest', 23, 13], ['heat', -20, 5], ['chest', -21, -8], ['bear', -28, 10], ['heat', 9, -19], ['chest', 27, -4], ['pig', 24, -21], ['chest', -15, -21], ['heat', -31, -7], ['chest', 12, 27], ['chest', 9, -32], ['heat', 33, 6], ['chest', -21, 25], ['chest', -30, -17], ['chest', 34, -13], ['pile', -16, 5], ['pile', 11, -7], ['pile', -4, -19], ['pile', 6, 19], ['pile', -24, 16], ['pile', 28, -13]],
  shore: a => 40 + 2.2 * Math.sin(a * 3 + .6) + 1.6 * Math.cos(a * 5), hill: (x, z) => .9 * Math.sin(x * .16 + 1) * Math.cos(z * .14) + .35 * Math.sin(x * .33 + z * .27),
  sky: ['#bcd3e6', '#7fd3f7'], sea: ['#a3c6da', '#1fb4cf'], warm: ['#e8f0ff', '#fff0cf'], grass: ['#7ccb4d', '#6abb45', '#93d95c'], rough: .62, deep: 1.15, hard: 1.1, low: '#8cc8f2', high: '#fdfeff', spark: ['#5cc8ee', '#e9f8ff'], fill: '#38b6e0', seed: 7, turn: .3,
  melts: ['drip', 'flame', 'gust', 'waves', 'glow'], wet: 1, soil: '#7a5a3c', noise: 0,
  beds: [['flower', '#ff7f92', 260], ['flower', '#ffffff', 260], ['tulip', '#ffc531', 220], ['grass', '#66bd45', 1300]], floe: ['#f3faff', '#f3faff'], air: ['flake', '#ffffff', 1.3], axis: 'z', end: makeSunrise, seaside: '#ffdf9c'
}, {
  pay: [12, 24, 42, 66, 96], price: { tool: [30, 120, 290, 540], pack: [40, 110, 260, 490], boots: [20, 70, 150], house: [150], mill: [240], light: [340] },
  sites: { house: [13, -3, -.5], mill: [-15, -12, .4], light: [6, -29, 0] }, looks: { house: 'barn', mill: 'carousel', light: 'balloon', gem: 'gem.1', guest: 'guest.1', heap: 'heap.1' },
  make: { house: () => build('barn'), mill: () => build('carousel'), light: () => build('balloon'), cover: () => model('cover.1'), stand: k => k % 3 ? model('birch') : model('pine'), tree: k => model('tree', LEAF[[0, 3, 1, 5][k % 4]]), rock: () => model('rock') },
  loot: [['chest', -5, -1], ['hedgehog', 6, 0], ['pile', -9, 5], ['chest', 11, 12], ['frog', -11, 20], ['pile', 13, 5], ['chest', 0, -10], ['heat', -9, -5], ['owl', 21, 4], ['pile', 3, -17], ['chest', 22, 13], ['chest', -26, 2], ['turtle', -22, 22], ['pile', 21, -13], ['chest', -7, -21], ['heat', 12, -21], ['squirrel', -30, -7], ['pile', -24, -20], ['chest', 27, -5], ['pile', 4, 23], ['heat', 13, 27], ['chest', -3, 31], ['chest', -15, -28], ['pile', -30, 9], ['chest', 31, 3], ['pile', 18, -25]],
  shore: a => 40.5 + 2.6 * Math.sin(a * 2 + 1) + 1.5 * Math.cos(a * 4 + .5), hill: (x, z) => .8 * Math.cos(x * .13 + .5) * Math.sin(z * .17 + 1) + .4 * Math.sin(x * .27 - z * .31), pond: [-17, 13.5, 4.4],
  sky: ['#e3cba6', '#93d6f5'], sea: ['#9dbcae', '#2aa5c8'], warm: ['#ffe3bd', '#fff0cf'], grass: ['#a9c24d', '#93b444', '#c4cf5c'], rough: .9, deep: 1.45, hard: 1.2, spark: LEAF, fill: '#f08326', seed: 21, turn: .8,
  melts: ['comb', 'flame', 'gust', 'gust', 'swirl'], wet: .35, soil: '#8a5a34', noise: 1,
  beds: [['mushroom', '', 200], ['gourd', '', 150], ['flower', '#b58cf0', 280], ['grass', '#a5bf47', 1200]], litter: true, air: ['leaf', '', .9], axis: 'y', end: makeRainbow, seaside: '#ffdf9c', mover: { y: 2.6, r: 11, dr: 6, v: .3 }
}, {
  pay: [14, 28, 48, 76, 110], price: { tool: [50, 200, 460, 850], pack: [60, 180, 420, 760], boots: [20, 70, 150], house: [240], mill: [380], light: [520] },
  sites: { house: [-13, -4, .4], mill: [15, -9, 0], light: [-4, -28, 0] }, looks: { house: 'pyramid', mill: 'fountain', light: 'digger', gem: 'gem.2', guest: 'guest.2', heap: 'heap.2' },
  make: { house: () => build('pyramid'), mill: () => build('fountain'), light: () => build('digger'), cover: () => model('cover.2'), stand: k => k % 4 ? model('palm') : model('cactus'), tree: k => model('tree', ['#58c257', '#ff9fb8', '#3fae6a'][k % 3]), rock: () => model('rock') },
  loot: [['chest', 5, -1], ['crab', -6, 0], ['pile', 9, 6], ['chest', -11, 12], ['camel', 12, 17], ['pile', -14, 4], ['chest', -1, -12], ['heat', 9, -3], ['parrot', -21, -8], ['pile', 4, -18], ['chest', 24, 9], ['chest', 26, -6], ['elephant', 23, 19], ['pile', -23, -14], ['chest', 9, -24], ['heat', -14, -19], ['monkey', 30, -14], ['pile', 22, -21], ['chest', -27, 4], ['pile', -4, 24], ['heat', -20, 21], ['chest', 2, 32], ['chest', 18, -29], ['pile', 31, 3], ['chest', -31, -8], ['pile', -30, 13], ['chest', -12, 30], ['pile', -18, -27]],
  shore: a => 40.5 + 2.4 * Math.sin(a * 3 + 2) + 1.6 * Math.cos(a * 2), hill: (x, z) => 1 * Math.sin(x * .12 + 2) * Math.cos(z * .15 + .6) + .3 * Math.sin(x * .29 + z * .2),
  sky: ['#f3d7a4', '#7fdcf5'], sea: ['#c9b58a', '#17bfc9'], warm: ['#ffe9b8', '#fff0cf'], grass: ['#5fbf4c', '#4aa945', '#86d65e'], rough: .95, deep: 1.6, hard: 1.3, low: '#e0a34f', high: '#ffe2a0', spark: ['#ffe2a0', '#f0bd62', '#fff1c9'], fill: '#f3b64a', seed: 33, turn: 1.7,
  melts: ['drip', 'scoop', 'scoop', 'gust', 'swirl'], wet: .7, soil: '#a87a48', noise: 2,
  beds: [['flower', '#ff6f91', 280], ['shell', '', 190], ['starfish', '', 100], ['grass', '#55b548', 1300]], air: ['flake', '#ffe2a0', .7], axis: 'y', end: makeBalloons, seaside: '#fff0c4', mover: { y: 0, r: 10, dr: 5, v: .28, face: true }
}, {
  pay: [16, 32, 55, 88, 128], price: { tool: [70, 270, 620, 1150], pack: [80, 240, 560, 1000], boots: [20, 70, 150], house: [320], mill: [500], light: [700] },
  sites: { house: [12, -5, 0], mill: [-16, -9, .5], light: [3, -28, 0] }, looks: { house: 'rocket', mill: 'dish', light: 'ufo', gem: 'gem.3', guest: 'guest.3', heap: 'heap.3' },
  make: { house: () => build('rocket'), mill: () => build('dish'), light: () => build('ufo', g => { const d = glassy(new THREE.SphereGeometry(.7, 28, 16, 0, 6.3, 0, 1.6), '#8fe6ff', .3); d.scale.y = 1.15; d.position.y = .97; g.fly.add(d); }), cover: makeBubble, stand: k => model('crystals', ['#7fdcff', '#ff8fdc', '#ab95ff'][k % 3]), tree: k => model('glowshroom', [STAR[1], '#6fe6d2', '#a98cff', '#ffd650'][k % 4]), rock: () => model('moonrock') },
  loot: [['chest', -5, -1], ['zig', 6, 0], ['pile', -9, 5], ['chest', 12, 12], ['bop', -13, 17], ['pile', 14, 4], ['chest', 1, -11], ['heat', -8, -6], ['zag', 21, -8], ['pile', -4, -18], ['chest', -24, 6], ['chest', 23, 14], ['robot', -24, -15], ['pile', 18, -18], ['chest', 11, -22], ['heat', 24, 2], ['starcat', 6, 26], ['pile', -29, -4], ['chest', -11, -27], ['pile', -5, 25], ['heat', -21, 22], ['chest', 17, 26], ['chest', 31, -5], ['pile', 28, 9], ['chest', -31, 10], ['pile', 20, -27], ['chest', -7, 33], ['pile', -19, -25]],
  shore: a => 40.5 + 2.2 * Math.cos(a * 4) + 1.8 * Math.sin(a + 1), hill: (x, z) => .9 * Math.sin(x * .2 + 1) * Math.sin(z * .18) - .5 * Math.max(0, Math.sin(x * .33) * Math.sin(z * .31)),
  sky: ['#3a3570', '#5a55c8'], sea: ['#2d2a5e', '#4338a8'], warm: ['#d9ccff', '#fff2dc'], grass: ['#2fae9f', '#2596a0', '#56cfae'], rough: .9, deep: 1.6, hard: 1.4, low: '#8a7ac6', high: '#ddd6f6', spark: ['#ddd6f6', '#b7a4ff', '#ffe27a'], fill: '#9c86ee', seed: 47, turn: 1.1,
  melts: ['flame', 'gust', 'gust', 'waves', 'swirl'], wet: .2, soil: '#5a4f94', noise: 3,
  beds: [['moonbell', '#ff9fe0', 280], ['moonbell', '#ffe27a', 230], ['moonbell', '#8fe6ff', 230], ['grass', '#35b9a8', 1300]], floe: ['#8478b8', '#a297d2'], air: ['flake', '#ffe9a8', .5], axis: 'y', end: makeEarth, seaside: '#a99ad8', mover: { y: 2.4, r: 11, dr: 6, v: .36, spin: true }
}];
// The first version of the islands was a quarter smaller: the lists above keep its numbers, and here the land grows.
const GROW = 1.25, OLD_LOOT = ISLES.map(w => w.loot.length);
for (const w of ISLES) {
  const { shore } = w; w.shore = a => shore(a) * GROW; if (w.pond) w.pond = w.pond.map(v => v * GROW);
  for (const k in w.sites) w.sites[k] = [w.sites[k][0] * GROW, w.sites[k][1] * GROW, w.sites[k][2]];
  // More to find on the new land: a ring of chests, sunstones and heaps between the old ones.
  const r = rnd01(w.seed * 7), extra = []; ['chest', 'pile', 'chest', 'heat', 'chest', 'pile', 'chest', 'pile', 'chest', 'pile'].forEach((kind, i) => { for (let t = 0; t < 400; t++) { const a = i * .628 + (r() - .5) * .5, d = 15 + r() * 19, x = Math.cos(a) * d, z = Math.sin(a) * d; if (w.loot.concat(extra).every(l => Math.hypot(l[1] - x, l[2] - z) > 6 - t * .008) && Object.values(w.sites).every(s => Math.hypot(s[0] / GROW - x, s[1] / GROW - z) > 6) && (!w.pond || Math.hypot(w.pond[0] / GROW - x, w.pond[1] / GROW - z) > 7) && Math.hypot(x, z - 5.6) > 8) { extra.push([kind, x, z]); return; } } });
  w.loot = w.loot.concat(extra).map(([k, x, z]) => [k, x * GROW, z * GROW]);
}
