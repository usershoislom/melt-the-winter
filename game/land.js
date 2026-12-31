// The stage, and the ground: small six-sided tiles. Every tile knows its height, its part of the island and how deep it is covered, so what is
// cleared can be counted tile by tile. Tiles lie in memory chunk by chunk, and each chunk is one draw call.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
let W = ISLES[0], SITES = W.sites, LOOT = W.loot, PRICE = W.price, PAY = W.pay, clock = 0;

// Scene
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { renderer = null; }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .4, 240);
scene.fog = new THREE.Fog('#c3d8e8', 52, 145);
const hemi = new THREE.HemisphereLight('#dfefff', '#9dbbd6', 1.5), sun = new THREE.DirectionalLight('#fff1dc', 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .05;
Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 75 });
scene.add(hemi, sun, sun.target);

const HEX = .55, WIDE = HEX * Math.sqrt(3), ROW = HEX * 1.5, AREA = WIDE * ROW, NI = 112, NJ = 128, CHUNKS = 8, CI = NI / CHUNKS, CJ = NJ / CHUNKS, PER = CI * CJ, TILES = NI * NJ, STEP = .14;
const at = (i, j) => (Math.floor(j / CJ) * CHUNKS + Math.floor(i / CI)) * PER + j % CJ * CI + i % CI;
const PX = new Float32Array(TILES), PZ = new Float32Array(TILES), XZ = new Float32Array(TILES * 2), COL = new Int16Array(TILES), LINE = new Int16Array(TILES), NEAR = new Int32Array(TILES * 6).fill(-1);
for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
  const a = at(i, j), odd = j & 1; XZ[a * 2] = PX[a] = (i - (NI - 1) / 2 + (odd ? .25 : -.25)) * WIDE; XZ[a * 2 + 1] = PZ[a] = (j - (NJ - 1) / 2) * ROW; COL[a] = i; LINE[a] = j;
  [[i - 1, j], [i + 1, j], [i - 1 + odd, j - 1], [i + odd, j - 1], [i - 1 + odd, j + 1], [i + odd, j + 1]].forEach(([p, q], n) => { if (p >= 0 && q >= 0 && p < NI && q < NJ) NEAR[a * 6 + n] = at(p, q); });
}
// The tile under a point.
function cellAt(x, z) {
  const jj = clamp(Math.round(z / ROW + (NJ - 1) / 2), 1, NJ - 2); let best = 1e9, a = 0;
  for (let j = jj - 1; j <= jj + 1; j++) { const i = clamp(Math.round(x / WIDE + (NI - 1) / 2 - (j & 1 ? .25 : -.25)), 0, NI - 1), c = at(i, j), d = (PX[c] - x) ** 2 + (PZ[c] - z) ** 2; if (d < best) { best = d; a = c; } }
  return a;
}
// G height of the ground, D how deep it is covered, B when it was laid bare, Z part of the island, K kind of tile.
const G = new Float32Array(TILES), D = new Float32Array(TILES), D0 = new Float32Array(TILES), B = new Float32Array(TILES), Z = new Uint8Array(TILES), K = new Uint8Array(TILES), TINTS3 = new Float32Array(TILES * 3), KINDF = new Float32Array(TILES);
const SEA_ = 0, GRASS_ = 1, BEACH = 2, PATH_ = 3, POND = 4;
const shore = (x, z) => W.shore(Math.atan2(z, x)), pondAt = (x, z) => W.pond ? Math.hypot(x - W.pond[0], z - W.pond[1]) / W.pond[2] : 9;
function terrain(x, z) {
  const k = Math.hypot(x, z) / shore(x, z), sites = Object.values(W.sites), p = pondAt(x, z);
  let flat = smooth((Math.hypot(x - CAMP.x, z - CAMP.z) - 4) / 5) * smooth((p - 1) * 1.4); for (const s of sites) flat *= smooth((Math.hypot(x - s[0], z - s[1]) - 2.4) / 4);
  const hill = 1.12 + W.hill(x, z) * flat * smooth((1 - k) * 4); return k < .88 ? hill : mix(hill, -.62, smooth((k - .88) / .17));
}
const ground = (x, z) => G[cellAt(x, z)], depth = (x, z) => D[cellAt(x, z)], bareFor = (x, z) => { const a = cellAt(x, z); return D[a] ? 0 : clock - B[a]; };
const zoneFull = new Float64Array(9), zoneLeft = new Float64Array(9); let fullTiles = 1, leftTiles = 0, spots = [];
const left = () => leftTiles / fullTiles, zoneDone = k => clamp(1 - zoneLeft[k] / zoneFull[k]);
// Lays the island out: parts, paths between them, heights and colours. Then covers it.
function layLand() {
  spots = W.spots; const c = new Color(), grass = W.grass.map(v => new Color(v)), sand = new Color(W.seaside), path = sand.clone().lerp(new Color('#c9974f'), .35), water = new Color(W.w === 3 ? '#7c6cf0' : '#2ea9cf'), tint = SIGNS.map(s => new Color(s[1])), q = rnd01(W.seed * 3);
  for (let a = 0; a < TILES; a++) {
    const x = PX[a], z = PZ[a], k = Math.hypot(x, z) / shore(x, z); K[a] = k > 1.05 ? SEA_ : k > .9 ? BEACH : pondAt(x, z) < 1 ? POND : GRASS_;
    G[a] = K[a] ? Math.round(terrain(x, z) / STEP) * STEP - (K[a] === POND ? STEP * 1.4 : 0) : -9;
    let best = 1e9; const wx = x + Math.sin(z * .4) * .7, wz = z + Math.sin(x * .37) * .7; spots.forEach((p, n) => { const d = (wx - p[0]) ** 2 + (wz - p[1]) ** 2; if (d < best) { best = d; Z[a] = n; } });
  }
  for (let a = 0; a < TILES; a++) if (K[a] === GRASS_) { const camp = Math.hypot(PX[a] - CAMP.x, PZ[a] - CAMP.z); if (camp < 3.7) K[a] = PATH_; else for (let n = 0; n < 6; n++) { const b = NEAR[a * 6 + n]; if (b >= 0 && Z[b] < Z[a]) K[a] = PATH_; } }
  for (let a = 0; a < TILES; a++) {
    const x = PX[a], z = PZ[a], n = Math.sin(x * .5 + Math.sin(z * .4) * 2) * Math.cos(z * .45), r = q();
    if (K[a] === PATH_) c.copy(path); else if (K[a] === BEACH) c.copy(sand); else if (K[a] === POND) c.copy(water); else c.copy(grass[0]).lerp(n > 0 ? grass[2] : grass[1], Math.abs(n) * .8).lerp(tint[Z[a]], .07);
    c.multiplyScalar(.94 + r * .12).toArray(TINTS3, a * 3); KINDF[a] = K[a] === GRASS_ ? 0 : K[a] === POND ? 2 : 1;
    const k = Math.hypot(x, z) / shore(x, z); let d = 0;
    if (K[a] === GRASS_ || K[a] === BEACH && k < .925) {
      d = (.78 + .22 * Math.sin(x * .5 + z * .23) * Math.cos(z * .41) + .55 * smooth(Math.hypot(x - CAMP.x, z - CAMP.z) / W.r) + r * .1) * W.deep;
      for (let m = 0; m < 6; m++) { const b = NEAR[a * 6 + m]; if (b < 0 || K[b] === PATH_ || K[b] === POND || !K[b]) { d *= .72; break; } }
      if (k > .85) d *= mix(1, .4, (k - .85) / .075);
      for (const [kind, lx, lz] of LOOT) if (kind !== 'pile') { const s = (x - lx) ** 2 + (z - lz) ** 2; if (s < 6) d += .4 * Math.exp(-s / 1.3); }
    }
    D0[a] = d;
  }
}
function count() { zoneFull.fill(0); zoneLeft.fill(0); fullTiles = leftTiles = 0; for (let a = 0; a < TILES; a++) if (D0[a]) { zoneFull[Z[a]]++; fullTiles++; if (D[a]) { zoneLeft[Z[a]]++; leftTiles++; } } }

const LOOK = { uTime: ART.time, uGrain: ART.grain, uKind: { value: 0 }, uWet: { value: 1 }, uTint: { value: 0 }, uWater: { value: new Color('#4db4e2') }, uLow: { value: new Color() }, uHigh: { value: new Color() }, uTool: { value: new THREE.Vector4(0, 0, 1, 0) }, uGlow: { value: new Color('#ff9a3c') } };
const NOISE = `${DOTS}
vec3 tinted(vec3 c){return mix(c,uHigh*dot(c,vec3(.55,.9,.3))*1.5,uTint);}   // every autumn island has leaves of its own colour
// Fallen leaves with pointed ends and a vein: colour, and how much of a leaf lies here.
vec4 leaves(vec2 g){vec2 c=floor(g);float top=-1.,id=0.,vein=0.,rim=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=c+vec2(x,y);vec4 h=dots(q);float k=h.r,a=k*6.28,z=h.g;vec2 d=g-(q+h.ba*.7+.15);d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;float l=d.x/.86,w=.4*(1.-l*l),v=abs(d.y)/max(w,.001);if(abs(l)<1.&&v<1.&&z>top){top=z;id=k;vein=smoothstep(.07,.02,abs(d.y))+.6*smoothstep(.09,.03,abs(fract(d.x*4.-abs(d.y)*3.)-.5))*step(.1,abs(d.y));rim=smoothstep(1.,.55,v);}}
vec3 t=id<.3?vec3(.86,.16,.02):id<.55?vec3(.97,.38,.02):id<.82?vec3(1.,.62,.06):vec3(.62,.1,.03);return vec4(t*(.72+.28*rim)*(1.-.22*min(vein,1.)),step(0.,top));}`;
let kinds = 0;
// A standard material with our own words in it. vert: [declarations, position], frag: [declarations, colour], more: other places.
function grounded(material, vert, frag, more = {}) {
  const id = 'ground' + kinds++; material.customProgramCacheKey = () => id;
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, LOOK, BAKE);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uTime,uWet;${vert[0]}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert[1]}\nvW=transformed;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uTime,uKind,uWet,uTint;uniform vec3 uWater,uLow,uHigh,uGlow;uniform vec4 uTool;${frag[0]}${NOISE}${BAKEHEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat px=length(fwidth(vW.xz)),fine=1.-smoothstep(.02,.09,px),mid=1.-smoothstep(.1,.4,px);${frag[1]}`);
    // A name with _ at its end: the words go before that place and not after it.
    for (const [k, v] of Object.entries(more)) s.fragmentShader = k.endsWith('_') ? s.fragmentShader.replace(`#include <${k.slice(0, -1)}>`, `${v}\n#include <${k.slice(0, -1)}>`) : s.fragmentShader.replace(`#include <${k}>`, `#include <${k}>\n${v}`);
  };
  return material;
}
// One tile. rings: [radius, height, how far the surface leans outwards]; the first is the middle.
function hexShape(rings) {
  const p = [], n = [], ix = []; p.push(0, rings[0][1], 0); n.push(0, 1, 0);
  rings.slice(1).forEach(([r, y, lean], q) => { for (let i = 0; i < 6; i++) { const a = (i + .5) * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); p.push(c * r, y, s * r); n.push(c * Math.sin(lean), Math.cos(lean), s * Math.sin(lean)); const u = 1 + q * 6, m = (i + 1) % 6; if (!q) ix.push(0, u + m, u + i); else ix.push(u - 6 + i, u - 6 + m, u + i, u - 6 + m, u + m, u + i); } });
  return { p: new THREE.BufferAttribute(new Float32Array(p), 3), n: new THREE.BufferAttribute(new Float32Array(n), 3), ix };
}
function hexChunks(shape, material, attrs, deep) {
  const list = [];
  for (let c = 0; c < CHUNKS * CHUNKS; c++) {
    const g = new THREE.InstancedBufferGeometry(), own = {}; g.setAttribute('position', shape.p); g.setAttribute('normal', shape.n); g.setIndex(shape.ix); g.instanceCount = PER;
    for (const [k, [array, size, moves]] of Object.entries(attrs)) { const b = own[k] = new THREE.InstancedBufferAttribute(array.subarray(c * PER * size, (c + 1) * PER * size), size); if (moves) b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); }
    const first = c * PER, last = first + PER - 1; g.boundingSphere = new THREE.Sphere(new Vector3((PX[first] + PX[last]) / 2, 1, (PZ[first] + PZ[last]) / 2), Math.hypot(CI * WIDE, CJ * ROW) / 2 + 2.6);
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.own = own; if (deep) { m.castShadow = true; m.customDepthMaterial = deep; } scene.add(m); list.push(m);
  }
  return list;
}
// Bare ground: a pool fills the tile, shrinks to its middle and soaks in, the damp grass dries and stands up.
const landMat = grounded(new THREE.MeshStandardMaterial({ roughness: .95 }), ['attribute vec2 aXZ;attribute float aG,aB,aKind;attribute vec3 aCol;varying vec3 vCol;varying vec2 vL;varying float vAge,vKind;', `
vCol=aCol;vKind=aKind;vL=position.xz;vAge=max(0.,uTime-aB)*(.72+.75*fract(sin(dot(aXZ,vec2(12.9898,78.233)))*43758.5453));float jump=aKind<.5?mix(vAge*2.6,(vAge-1.7)*2.2,uWet):0.;
transformed=aG<-5.?vec3(0.,-9.,0.):vec3(position.x*${HEX.toFixed(3)}+aXZ.x,position.y+aG+(jump>0.&&jump<1.?sin(jump*3.1416)*.13:0.),position.z*${HEX.toFixed(3)}+aXZ.y);`], ['varying vec3 vCol;varying vec2 vL;varying float vAge,vKind;float star;', `
vec2 al=abs(vL);float hd=max(al.x,al.x*.5+al.y*.866)/.866,rd=length(vL),n1=noise2(vW.xz*1.1),n2=noise2(vW.xz*3.3+5.),n3=noise2(vW.xz*23.);
diffuseColor.rgb=vCol;
if(vKind<.5){float blades=noise2(vec2(vW.x*31.+n2*3.,vW.z*11.))*.6+noise2(vec2(vW.x*13.,vW.z*37.+n1*4.))*.4;diffuseColor.rgb*=1.+(n2-.5)*.14*mid+(blades-.5)*.36*fine;}
else diffuseColor.rgb*=1.+(n2-.5)*.12*mid+(n3-.5)*.18*fine;
diffuseColor.rgb*=1.-.13*smoothstep(.86,1.,hd)*mid;
float damp=(1.-smoothstep(1.2,4.2,vAge))*uWet*step(vKind,1.5),size=1.12*(1.-smoothstep(.25,2.1+n1*.3,vAge)),film=smoothstep(size,size-.14,mix(rd,hd,.35)+(n2-.5)*.12)*step(vAge,2.6)*step(vKind,1.5),wet=vKind>1.5?1.:film*uWet;star=0.;
diffuseColor.rgb*=1.-.34*damp;diffuseColor.rgb+=vKind<.5?(1.-uWet)*.22*exp(-vAge*3.5):0.;
float lace=smoothstep(.1,.0,abs(noise2(vW.xz*1.9+vec2(uTime*.35,n1*2.))-.5))*mid,rim=wet*(1.-smoothstep(size-.34,size-.12,mix(rd,hd,.35)+(n2-.5)*.12));
vec3 pool=mix(uWater*1.25+.1,uWater*.82,rim)+lace*.13;diffuseColor.rgb=mix(diffuseColor.rgb,vKind>1.5?vCol*(.92+.16*n1)+lace*.08:pool,vKind>1.5?wet*.9:wet*mix(.5,.84,rim));
// Other worlds: the last leaves blow away, sand runs into the ground, star dust glows and goes out.
if(uKind>.5&&film>0.){if(uKind<1.5){vec4 lf=leaves((vW.xz+vec2(vAge*.5,vAge*.2))*2.9);diffuseColor.rgb=mix(diffuseColor.rgb,tinted(lf.rgb),lf.a*film);}
else if(uKind<2.5)diffuseColor.rgb=mix(diffuseColor.rgb,mix(uLow,uHigh,.72)*(.94+.14*sin((vW.x*.6+vW.z+n1*1.6)*7.5+vAge*2.)*.5+(n3-.5)*.2),film*smoothstep(vAge*.5-.35,vAge*.5-.1,n3*.7+n2*.3));
else{star=film*(.35+lace*1.6+.9*smoothstep(.82,.95,n3)*(.5+.5*sin(uTime*6.+n2*40.)));diffuseColor.rgb=mix(diffuseColor.rgb,mix(uHigh,vec3(.45,.75,1.),n1),film*.75);}}`], {
  emissivemap_fragment: 'totalEmissiveRadiance+=vec3(.6,.5,1.)*star*.7;',
  roughnessmap_fragment: 'roughnessFactor=mix(roughnessFactor-.25*damp,.08,wet);',
  normal_fragment_maps: 'if(wet>.01){vec2 wv=vW.xz*6.;normal=normalize(normal+(viewMatrix*vec4(sin(wv.x*1.7+uTime*2.2+n2*5.)*.07*wet,0.,cos(wv.y*1.5-uTime*1.9+n1*5.)*.07*wet,0.)).xyz);}',
  lights_fragment_begin_: `if(uLit>.5){vec2 at=vW.xz/uSpan+.5;at.x*=.5;float wide=smoothstep(1.4,3.,vAge);bakedSun=wide<1.?texture2D(uSunMap,at).r:0.;if(wide>0.)bakedSun=mix(bakedSun,texture2D(uSunMap,at+vec2(.5,0.)).r,wide);if(bakedSun>.02)bakedSun*=wallSun(vW);
at=vW.xz/uSpan+.5;at.x/=3.;bakedSky=mix(texture2D(uSkyMap,at).rgb,texture2D(uSkyMap,at+vec2(.3333,0.)).rgb,wide)*${MOST_}*wallSky(vW);float gl=texture2D(uSkyMap,at+vec2(.6667,0.)).r;bakedGlow=uFire*gl*gl*2.2;}`,
  opaque_fragment: `if(uSkyOn>.5&&wet>.01){vec3 v=normalize(vViewPosition);float f=.05+.75*pow(1.-max(0.,dot(normal,v)),3.);gl_FragColor.rgb=mix(gl_FragColor.rgb,skyBack(normal,v),f*wet*step(uKind,.5)*.75);}`
});
const land = hexChunks(hexShape([[0, 0, 0], [.9, 0, .02], [1, -.055, .9], [1, -1.7, 1.57]]), landMat, { aXZ: [XZ, 2], aG: [G, 1], aB: [B, 1, true], aKind: [KINDF, 1], aCol: [TINTS3, 3] });
// The cover: soft blocks. A thin one draws in and becomes a small mound before it is gone.
const COVER = ['attribute vec2 aXZ;attribute float aG,aD;varying float vD,vUp,vTile;varying vec2 vS;', `
float thin=min(1.,aD/.3),wide=mix(.34,1.,smoothstep(0.,.42,aD));vD=aD;vS=position.xz;vUp=position.y<-5.?0.:max(0.,aD+position.y*thin);vTile=fract(sin(dot(aXZ,vec2(12.9898,78.233)))*43758.5453);
transformed=aD<=0.?vec3(0.,-9.,0.):vec3(position.x*wide*${HEX.toFixed(3)}+aXZ.x,aG+(position.y<-5.?-.02:vUp),position.z*wide*${HEX.toFixed(3)}+aXZ.y);`];
// uKind: 0 snow, 1 leaves, 2 sand, 3 moon dust.
const snowMat = grounded(new THREE.MeshLambertMaterial(), COVER, ['varying float vD,vUp,vTile;varying vec2 vS;', `
vec2 as=abs(vS);float edge=max(as.x,as.x*.5+as.y*.866)/.866,h1=noise2(vW.xz*2.1),h2=noise2(vW.xz*7.+vW.y*3.),h3=noise2(vW.xz*29.+vW.y*17.),low=smoothstep(0.,.75,vUp);
diffuseColor.rgb=mix(uLow,uHigh,low)*(.96+.05*vTile);
if(uKind<.5)diffuseColor.rgb*=.97+.05*h1+(h2-.5)*.05*mid+(h3-.5)*.06*fine;
else if(uKind<1.5){vec3 tile=vTile<.35?vec3(.86,.3,.03):vTile<.7?vec3(.95,.5,.05):vec3(.72,.17,.03);vec4 lf=leaves((vW.xz+vec2(0.,vW.y*.8))*2.9);diffuseColor.rgb=tinted(mix(tile*.62,mix(tile,lf.rgb,.8),lf.a*mix(.6,1.,mid)))*(.45+.55*low)*(1.-.3*smoothstep(.8,1.,edge));}
else if(uKind<2.5)diffuseColor.rgb*=.97+.2*(sin((vW.x*.6+vW.z+h1*1.6)*7.5+vTile*2.)*.5)*mid+(h3-.5)*.14*fine+.07*smoothstep(.6,.9,edge)*mid;
else{diffuseColor.rgb*=.95+.09*h1+(h2-.5)*.08*mid+(h3-.5)*.12*fine;
// Little craters on every third block.
float cr=length(vS-vec2(fract(vTile*7.)-.5,fract(vTile*13.)-.5)*.5)/(.2+.16*fract(vTile*29.)),has=step(.62,vTile)*step(.4,vUp)*mid;diffuseColor.rgb*=1.-has*(.3*smoothstep(1.,.75,cr)-.2*smoothstep(.22,.0,abs(cr-1.08)));}`], {
  normal_fragment_maps: 'float f1=noise2(vW.xz*11.),f2=noise2(vW.xz*11.+vec2(.25,0.)),f3=noise2(vW.xz*11.+vec2(0.,.25));normal=normalize(normal+(viewMatrix*vec4((f1-f2)*.26*mid,0.,(f1-f3)*.26*mid,0.)).xyz);',
  emissivemap_fragment: `float near=uTool.w*(1.-smoothstep(uTool.z*.55,uTool.z*1.05,distance(vW.xz,uTool.xy)));totalEmissiveRadiance+=uGlow*near*.42;
if(uKind<.5||uKind>2.5){vec2 sp=vW.xz*15.;float s=dots(floor(sp)).b,tw=smoothstep(.55,1.,sin(uTime*(1.+s*2.)+s*90.))*step(.97,s)*smoothstep(.42,.1,length(fract(sp)-.5));totalEmissiveRadiance+=(uKind<.5?vec3(.75,.9,1.):vec3(1.,.8,.4))*tw*mid*.8;}`,
  lights_fragment_begin_: `if(uLit>.5){vec2 at=vW.xz/uSpan+.5;at.x*=.5;bakedSun=texture2D(uSunMap,at).r*wallSun(vW);at=vW.xz/uSpan+.5;at.x/=3.;bakedSky=texture2D(uSkyMap,at).rgb*${MOST_}*wallSky(vW);bakedGlow=uFire*max(0.,.3+.7*dot(normal,normalize((viewMatrix*vec4(uCamp-vW,0.)).xyz)))*1.6/(1.+pow(distance(uCamp,vW),4.)*.02);}`
});
const snowDeep = new THREE.MeshDepthMaterial(); snowDeep.customProgramCacheKey = () => 'cover'; snowDeep.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${COVER[0]}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${COVER[1]}`); };
const snow = hexChunks(hexShape([[0, .035, 0], [.88, -.02, .42], [1, -.13, 1.2], [1, -9, 1.5]]), snowMat, { aXZ: [XZ, 2], aG: [G, 1], aD: [D, 1, true] }, snowDeep);
// Only what changed goes to the graphics chip.
// What covers is drawn first, so that nothing is painted where it cannot be seen: figures, snow, ground, sea.
snow.forEach(m => { m.renderOrder = 1; }); land.forEach(m => { m.renderOrder = 2; });
const stale = new Uint8Array(CHUNKS * CHUNKS);
function sendLand(all) { if (all) LIGHT.all(); for (let c = 0; c < stale.length; c++) if (all || stale[c]) { stale[c] = 0; snow[c].own.aD.needsUpdate = true; land[c].own.aB.needsUpdate = true; if (all) { for (const k of ['aG', 'aKind', 'aCol']) land[c].own[k].needsUpdate = true; snow[c].own.aG.needsUpdate = true; } let any = false, dry = false; for (let a = c * PER; a < (c + 1) * PER; a++) { if (D[a]) any = true; if (K[a]) dry = true; if (any && dry) break; } snow[c].visible = any; land[c].visible = dry; } }
function paintCover() { LOOK.uKind.value = W.noise; LOOK.uWet.value = W.wet; LOOK.uTint.value = W.tint || 0; LOOK.uLow.value.set(W.low || '#a8522a'); LOOK.uHigh.value.set(W.high || '#e8842a');  }

const sea = new THREE.Mesh(new THREE.CircleGeometry(260, 64).rotateX(-Math.PI / 2), grounded(new THREE.MeshStandardMaterial({ color: '#9cc4d8', roughness: .3 }), ['', ''], ['', 'float w1=noise2(vW.xz*.35+uTime*.12),w2=noise2(vW.xz*1.3-uTime*.25);diffuseColor.rgb*=.93+.12*w1+.08*(w2-.5)*mid+.25*smoothstep(.76,.82,w1*.55+w2*.45)*mid;'], { normal_fragment_maps: 'normal=normalize(normal+(viewMatrix*vec4((w2-.5)*.25*mid,0.,(w1-.5)*.25*mid,0.)).xyz);', opaque_fragment: 'if(uSkyOn>.5){vec3 v=normalize(vViewPosition);float f=.04+.8*pow(1.-max(0.,dot(normal,v)),3.);gl_FragColor.rgb=mix(gl_FragColor.rgb,skyBack(normal,v),f*.55);}' }));
sea.position.y = -.35; sea.receiveShadow = true; sea.renderOrder = 3; scene.add(sea);
const foam = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5 })); foam.frustumCulled = false; scene.add(foam);
function layFoam() { const p = [], ix = []; for (let i = 0; i <= 300; i++) { const a = i / 300 * Math.PI * 2, r = W.shore(a > Math.PI ? a - Math.PI * 2 : a); for (const k of [1.0, 1.075]) p.push(Math.cos(a) * r * k, -.3, Math.sin(a) * r * k); if (i < 300) { const b = i * 2; ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } foam.geometry.dispose(); foam.geometry = new THREE.BufferGeometry(); foam.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); foam.geometry.setIndex(ix); }
