// Four worlds with three islands each. A world gives the look, the tools and the animals; an island has its own size, shape, colours,
// one building, two animals and its own parts. Everything on an island is laid out by its seed, so a save needs only numbers.
// Buildings: house pays more, mill makes the tool stronger, light clears a ring around itself.
// sound: what is heard when a block goes. elder: what the grown-up fox wears besides the vest.
// low, high: colours of what lies on top. melts: how each tool eats into it. wet: 1 when the ground is wet right after.
const WORLDS = [{
  pets: ['bunny', 'penguin', 'chick', 'bear', 'pig', 'seal'],
  looks: { house: 'house', mill: 'mill', light: 'light', gem: 'gem.0', guest: 'guest.0', heap: 'heap.0' },
  make: { house: () => build('house'), mill: () => build('mill'), light: () => build('light', beam), cover: makeIce, stand: () => { const g = group(model('pine')); g.cap = model('pine.cap'); g.add(g.cap); return g; }, tree: k => model('tree', k % 3 ? '#5fc04f' : '#ffb1c0'), rock: () => model('rock') },
  rough: .62, deep: 1.05, hard: 1, spark: ['#5cc8ee', '#e9f8ff'], fill: '#38b6e0', sound: 'melt', steam: '#ffffff', elder: [],
  melts: ['drip', 'flame', 'gust', 'waves', 'glow'], wet: 1, noise: 0,
  beds: [['flower', '#ff7f92', 260], ['flower', '#ffffff', 260], ['tulip', '#ffc531', 220], ['grass', '#66bd45', 1300]], floe: ['#f3faff', '#f3faff'], air: ['flake', '#ffffff', 1.3], axis: 'z', end: makeSunrise, seaside: '#ffdf9c'
}, {
  pets: ['hedgehog', 'frog', 'owl', 'turtle', 'squirrel', 'raccoon'],
  looks: { house: 'barn', mill: 'carousel', light: 'balloon', gem: 'gem.1', guest: 'guest.1', heap: 'heap.1' },
  make: { house: () => build('barn'), mill: () => build('carousel'), light: () => build('balloon'), cover: () => model('cover.1'), stand: k => k % 3 ? model('birch') : model('pine'), tree: k => model('tree', LEAF[[0, 3, 1, 5][k % 4]]), rock: () => model('rock') },
  rough: .9, deep: 1.25, hard: 1.1, spark: LEAF, fill: '#f08326', sound: 'leaves', steam: '#ffe3c0', elder: ['scarf', 'hat'],
  melts: ['comb', 'flame', 'gust', 'gust', 'swirl'], wet: 0, noise: 1,
  beds: [['mushroom', '', 200], ['gourd', '', 150], ['flower', '#b58cf0', 280], ['grass', '#a5bf47', 1200]], litter: true, air: ['leaf', '', .9], axis: 'y', end: makeRainbow, seaside: '#ffdf9c', mover: { y: 2.6, r: 11, dr: 6, v: .3 }
}, {
  pets: ['crab', 'camel', 'parrot', 'elephant', 'monkey', 'lion'],
  looks: { house: 'pyramid', mill: 'fountain', light: 'digger', gem: 'gem.2', guest: 'guest.2', heap: 'heap.2' },
  make: { house: () => build('pyramid'), mill: () => build('fountain'), light: () => build('digger'), cover: () => model('cover.2'), stand: k => k % 4 ? model('palm') : model('cactus'), tree: k => model('tree', ['#58c257', '#ff9fb8', '#3fae6a'][k % 3]), rock: () => model('rock') },
  rough: .95, deep: 1.35, hard: 1.2, spark: ['#ffe2a0', '#f0bd62', '#fff1c9'], fill: '#f3b64a', sound: 'sand', steam: '#fff0cc', elder: ['glasses', 'hat'],
  melts: ['drip', 'scoop', 'scoop', 'gust', 'swirl'], wet: 0, noise: 2,
  beds: [['flower', '#ff6f91', 280], ['shell', '', 190], ['starfish', '', 100], ['grass', '#55b548', 1300]], air: ['flake', '#ffe2a0', .7], axis: 'y', end: makeBalloons, seaside: '#fff0c4', mover: { y: 0, r: 10, dr: 5, v: .28, face: true }
}, {
  pets: ['zig', 'bop', 'zag', 'robot', 'starcat', 'puff'],
  looks: { house: 'rocket', mill: 'dish', light: 'ufo', gem: 'gem.3', guest: 'guest.3', heap: 'heap.3' },
  make: { house: () => build('rocket'), mill: () => build('dish'), light: () => build('ufo', g => { const d = glassy(new THREE.SphereGeometry(.7, 28, 16, 0, 6.3, 0, 1.6), '#8fe6ff', .3); d.scale.y = 1.15; d.position.y = .97; g.fly.add(d); }), cover: makeBubble, stand: k => model('crystals', ['#7fdcff', '#ff8fdc', '#ab95ff'][k % 3]), tree: k => model('glowshroom', [STAR[1], '#6fe6d2', '#a98cff', '#ffd650'][k % 4]), rock: () => model('moonrock') },
  rough: .9, deep: 1.4, hard: 1.3, spark: ['#ddd6f6', '#b7a4ff', '#ffe27a'], fill: '#9c86ee', sound: 'dust', steam: '#e2d8ff', elder: ['helmet'],
  melts: ['flame', 'gust', 'gust', 'waves', 'swirl'], wet: 0, noise: 3,
  beds: [['moonbell', '#ff9fe0', 280], ['moonbell', '#ffe27a', 230], ['moonbell', '#8fe6ff', 230], ['grass', '#35b9a8', 1300]], floe: ['#8478b8', '#a297d2'], air: ['flake', '#ffe9a8', .5], axis: 'y', end: makeEarth, seaside: '#a99ad8', mover: { y: 2.4, r: 11, dr: 6, v: .36, spin: true }
}];
// The islands of a world: r size in metres, n parts, build the building, then the colours of the start and of the end.
const PLACES = [
  { r: 27, n: 5, build: 'house', sky: ['#bcd3e6', '#7fd3f7'], sea: ['#a3c6da', '#1fb4cf'], warm: ['#e8f0ff', '#fff0cf'], grass: ['#7ccb4d', '#6fbf47', '#8dd658'], low: '#8cc8f2', high: '#fdfeff' },
  { r: 31, n: 6, build: 'mill', sky: ['#d9cdea', '#ffc9b0'], sea: ['#b3b7dc', '#3fa9d6'], warm: ['#ffe6f0', '#ffe3bd'], grass: ['#8ccf55', '#7cc04a', '#a2da66'], low: '#b9aef0', high: '#fff6fb' },
  { r: 35, n: 7, build: 'light', pond: 1, sky: ['#a9c6e8', '#8fe0e6'], sea: ['#8fb4d8', '#19a6b8'], warm: ['#dfeaff', '#fff3d6'], grass: ['#5fc36a', '#52b45f', '#7ad380'], low: '#7fd0e6', high: '#f4ffff' },
  { r: 33, n: 6, build: 'mill', pond: 1, sky: ['#e3cba6', '#93d6f5'], sea: ['#9dbcae', '#2aa5c8'], warm: ['#ffe3bd', '#fff0cf'], grass: ['#a9c24d', '#9bb846', '#bfcd58'] },
  { r: 37, n: 7, build: 'house', sky: ['#e8c2a2', '#ffd59a'], sea: ['#a9b49a', '#3c9fb4'], warm: ['#ffd9b0', '#ffe6b0'], grass: ['#c2b34a', '#b4a443', '#d2c35c'], high: '#ffcf3a', tint: .62 },
  { r: 40, n: 8, build: 'light', pond: 1, sky: ['#cfd3c0', '#a5dcec'], sea: ['#8fb0a8', '#1f98b8'], warm: ['#fff0d0', '#fff3d6'], grass: ['#8fbf55', '#81b14c', '#a4cd66'], high: '#ea4c74', tint: .6 },
  { r: 37, n: 7, build: 'house', sky: ['#f3d7a4', '#7fdcf5'], sea: ['#c9b58a', '#17bfc9'], warm: ['#ffe9b8', '#fff0cf'], grass: ['#5fbf4c', '#54b146', '#7fd05c'], low: '#e0a34f', high: '#ffe2a0' },
  { r: 41, n: 8, build: 'light', pond: 1, sky: ['#f6c8a0', '#ffd9a8'], sea: ['#d0a080', '#2bb0c0'], warm: ['#ffd9b0', '#ffe8c0'], grass: ['#7cc04a', '#6fb243', '#96d05e'], low: '#d98a5a', high: '#ffd2ac' },
  { r: 43, n: 9, build: 'mill', sky: ['#f0e2b8', '#8fe6e0'], sea: ['#c2c29a', '#12b3b0'], warm: ['#fff2c8', '#fff4d8'], grass: ['#4fb865', '#45aa5b', '#6cca7e'], low: '#d9b45a', high: '#fff0bc' },
  { r: 41, n: 7, build: 'light', sky: ['#3a3570', '#5a55c8'], sea: ['#2d2a5e', '#4338a8'], warm: ['#d9ccff', '#fff2dc'], grass: ['#2fae9f', '#2aa093', '#48c0ad'], low: '#8a7ac6', high: '#ddd6f6' },
  { r: 44, n: 8, build: 'house', sky: ['#4a2f66', '#a04fa8'], sea: ['#3a2550', '#7a3a9a'], warm: ['#ffd0ee', '#ffe6f2'], grass: ['#5fae5f', '#54a056', '#78c278'], low: '#b06fb0', high: '#f6d6f0' },
  { r: 47, n: 9, build: 'mill', sky: ['#1f3f66', '#2f8fc0'], sea: ['#16304e', '#1f6fa8'], warm: ['#cfe6ff', '#f2fbff'], grass: ['#3fb58a', '#38a67e', '#5ac9a0'], low: '#6fa0cc', high: '#d8f0ff' }
];
// What marks each part: a sign and a colour, the same on the post, on the map and in the grown-ups' area.
const SIGNS = [['sun', '#f5a11c'], ['apple', '#e8503f'], ['fish', '#2f93d8'], ['flower', '#e86aa6'], ['star', '#d99a00'], ['leaf', '#4a9e3c'], ['moon', '#7d74d6'], ['heart', '#d63a6a'], ['drop', '#1aa3b8']];
const CAMP = { x: 0, z: 7 }, FACTOR = [1, 1.4, 1.9, 2.5], step5 = n => Math.max(5, Math.round(n / 5) * 5);
// What Pip needs for the boat before the next island: one part for every crossing.
const PARTS = [['oars', 35], ['sail', 60], ['wheel', 85], ['lamp', 110], ['flags', 135], ['roof', 160], ['anchor', 190], ['scope', 220], ['rockets', 260], ['radar', 300], ['wings', 350]];
const ISLES = PLACES.map((p, id) => {
  const w = Math.floor(id / 3), world = WORLDS[w], f = FACTOR[w], seed = 7 + id * 14, r = rnd01(seed), t1 = r() * 6.28, t2 = r() * 6.28, m1 = 2 + id % 3, m2 = 4 + id % 2, turn = r() * 6.28, far = (x, z, q, d) => Math.hypot(x - q[0], z - q[1]) > d;
  const shore = a => p.r * (1 + .055 * Math.sin(a * m1 + t1) + .03 * Math.cos(a * m2 + t2)), hill = (x, z) => .5 + .62 * Math.sin(x * .13 + t1) * Math.cos(z * .12 + t2) + .3 * Math.sin(x * .27 + z * .22 + t2);
  // Parts: the campfire in the middle, the others around it.
  const spots = [[CAMP.x, CAMP.z - 2]]; for (let i = 0; i < p.n - 1; i++) { const a = turn + i * 6.283 / (p.n - 1), q = shore(a) * (p.n > 7 && i % 2 ? .74 : .63); spots.push([Math.cos(a) * q, Math.sin(a) * q]); }
  const order = [1, 2, 3, 4, 5, 6, 7, 8].filter(k => k < p.n).sort((a, b) => Math.hypot(spots[b][0] - CAMP.x, spots[b][1] - CAMP.z) - Math.hypot(spots[a][0] - CAMP.x, spots[a][1] - CAMP.z)), site = spots[order[0]], pool = p.pond ? spots[order[1]] : null;
  const sites = { [p.build]: [site[0], site[1], Math.atan2(CAMP.x - site[0], CAMP.z - site[1]) * .6] }, pond = pool && [pool[0], pool[1], 2.6 + w * .5];
  const inner = (x, z) => { const d = spots.map(s => Math.hypot(x - s[0], z - s[1])).sort((a, b) => a - b); return d[1] - d[0] > 3; };
  // Things to find. The first chest lies near the campfire.
  const loot = [], put = (kind, near, wide) => { for (let t = 0; t < 900; t++) { const a = r() * 6.283, q = near + Math.sqrt(r()) * ((wide || shore(a) * .82) - near), x = Math.cos(a) * q + (wide ? CAMP.x : 0), z = Math.sin(a) * q + (wide ? CAMP.z : 0); if (Math.hypot(x, z) < shore(Math.atan2(z, x)) * .82 && far(x, z, [CAMP.x, CAMP.z], 6.2) && far(x, z, site, 5) && (!pond || far(x, z, pond, pond[2] + 2.4)) && inner(x, z) && loot.every(l => far(x, z, [l[1], l[2]], 6.5 - t * .005))) { loot.push([kind, +x.toFixed(2), +z.toFixed(2)]); return; } } };
  put('chest', 6, 10); put(world.pets[id % 3 * 2], 9, 15); const many = Math.round(p.r / 4.4); for (let i = 0; i < many; i++) { put('chest', 9); if (i === 1) put(world.pets[id % 3 * 2 + 1], p.r * .5); if (i % 2) put('pile', 9); if (i % 3 === 2) put('heat', 9); }
  return {
    ...world, ...p, w, id, seed, shore, hill, spots, sites, pond, loot, pay: [5, 7, 9, 12, 15].map(v => Math.round(v * f)),
    price: { tool: [10, 45, 110, 200].map((v, i) => i || w ? step5(v * f) : v), pack: [15, 40, 95, 180].map(v => step5(v * f)), boots: [30, 90, 190], [p.build]: [step5((45 + id % 3 * 15) * f)] }
  };
});
