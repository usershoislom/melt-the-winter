// The light of an island, baked beforehand in Blender (art/light): soft shadows of the sun, the light of the sky with what the ground gives
// back, the glow of the campfire. Uses land.js and world.js.
const LIGHTSPAN = () => Math.ceil(W.wide * 1.06) * 2;
// Everything on an island that never moves, always in the same order. full(): the size it has once the snow around it has gone.
function STILL() {
  const list = [], take = (o, full) => o.traverse(m => { if (m.isMesh && m.geometry.keep && m !== camp0.fire && m !== camp0.soup) list.push({ mesh: m, full, late: !!o.tree }); });
  for (const m of pines) take(m, () => {}); for (const m of plants) take(m, () => { m.scale.setScalar(m.size); m.updateMatrixWorld(true); }); for (const m of posts) take(m, () => {}); take(camp0, () => {});
  for (const k in builds) take(builds[k], () => { const m = builds[k]; m.rotation.z = 0; m.position.y = ground(...SITES[k]); m.updateMatrixWorld(true); }); return list;
}
// A mark of where things stand: light that was baked for other places is not used.
const stillSum = () => { let n = 7; for (const o of [...pines, ...plants, ...posts]) n = (n * 31 + Math.round((o.position.x + 99) * 50) * 7 + Math.round((o.position.z + 99) * 50)) % 1000003; return n; };

const BAKE = { uSunMap: { value: null }, uSkyMap: { value: null }, uSkyPic: { value: null }, uTop: { value: null }, uLit: { value: 0 }, uSpan: { value: 60 }, uGrown: { value: 0 }, uSkyOn: { value: 0 }, uFire: { value: new Color() }, uCamp: { value: new Vector3() } };
const BAKEHEAD = `
#define BAKED
uniform sampler2D uSunMap,uSkyMap,uTop,uSkyPic;uniform float uLit,uSpan,uGrown,uSkyOn;uniform vec3 uFire,uCamp;
vec3 bakedSky=vec3(1.),bakedGlow=vec3(0.);float bakedSun=1.;
// Heights of the ground with what lies on it, tile by tile: the walls of the snow change while Pip works, so their shadow is found on the way to the sun.
vec2 topUv(vec2 p){return vec2(p.x/${(WIDE * NI).toFixed(4)},p.y/${(ROW * NJ).toFixed(4)})+.5;}
float topAt(vec2 p){return texture2D(uTop,topUv(p)).r*6.-1.;}
float topOf(vec2 p){float j=floor(p.y/${ROW.toFixed(4)}+${(NJ / 2).toFixed(1)});return texelFetch(uTop,ivec2(int(floor(p.x/${WIDE.toFixed(4)}+${(NI / 2).toFixed(1)}+(mod(j,2.)>.5?-.25:.25))),int(j)),0).r*6.-1.;}
float wallSun(vec3 p){const vec2 w=vec2(-.793,.61);float o=max(max(topOf(p.xz+w*.22)-.32,topOf(p.xz+w*.5)-.73),max(topOf(p.xz+w*.85)-1.24,topOf(p.xz+w*1.25)-1.83));return 1.-smoothstep(.0,.3,o-p.y);}
float wallSky(vec3 p){return 1.-.34*smoothstep(.05,1.3,textureLod(uTop,topUv(p.xz),2.2).r*6.-1.-p.y);}
vec3 skyBack(vec3 n,vec3 v){vec3 r=(vec4(reflect(-v,n),0.)*viewMatrix).xyz;vec3 c=texture2D(uSkyPic,vec2(atan(r.z,r.x)*.15915+.5,acos(clamp(r.y,0.,1.))*.3183)).rgb;return c*c*2.;}
`;
// Tells the lights of three.js about it, in every material that says BAKED.
{ const L = THREE.ShaderChunk, a = 'getDirectionalLightInfo( directionalLight, directLight );', b = '#if defined( RE_IndirectSpecular )'; if (!L.lights_fragment_begin.includes(a) || !L.lights_fragment_begin.includes(b)) console.warn('light: three.js has changed');
  L.lights_fragment_begin = L.lights_fragment_begin.replace(a, a + '\n#ifdef BAKED\ndirectLight.color*=bakedSun;\n#endif').replace(b, '#if defined( RE_IndirectDiffuse ) && defined( BAKED )\nirradiance=irradiance*bakedSky+bakedGlow;\n#endif\n' + b); }
// Figures. Those that stand still have two baked numbers in every corner (lit); the others ask the picture of the ground under them.
function bakeInto(s, still) {
  Object.assign(s.uniforms, BAKE);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;${still ? 'attribute vec2 lit;varying vec2 vLit;' : ''}`).replace('#include <project_vertex>', `vec4 wp0=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp0=instanceMatrix*wp0;\n#endif\nvWp=(modelMatrix*wp0).xyz;${still ? 'vLit=lit;' : ''}\n#include <project_vertex>`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;${still ? 'varying vec2 vLit;' : ''}${BAKEHEAD}`).replace('#include <lights_fragment_begin>', `if(uLit>.5){vec3 toFire=uCamp-vWp;float fd=dot(toFire,toFire);bakedGlow=uFire*max(0.,.25+.75*dot(normal,normalize((viewMatrix*vec4(toFire,0.)).xyz)))*1.6/(1.+fd*fd*.05);
${still ? `bakedSun=vLit.x;bakedSky=vec3(min(vLit.y*${MOST_},1.25));` : 'vec2 at=vWp.xz/uSpan+.5;at.x*=.5;float high=clamp((vWp.y-topAt(vWp.xz))*.5,0.,1.);bakedSun=mix(mix(texture2D(uSunMap,at).r,texture2D(uSunMap,at+vec2(.5,0.)).r,uGrown),1.,high*high);'}}
#include <lights_fragment_begin>`);
}
// The light file of an island: pictures and numbers. An island without one keeps the shadows that are counted while playing.
const BAKED = [0], LIGHT = (() => {
  const files = {}; let here = null, done = 0, at = 0, fitted = [];
  const file = i => `light/${i}.bin`, picture = async (b, o = {}) => { const t = new THREE.Texture(await createImageBitmap(new Blob([b], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; Object.assign(t, o); t.needsUpdate = true; return t; };
  const open = i => !BAKED.includes(i) ? Promise.resolve(null) : files[i] ||= NET.get(file(i)).then(async b => { const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; const p = h.sizes.map(s => new Uint8Array(b, o, (o += s, s))); const flat = p[3], lit = new Uint8Array(flat.length); for (const c of [0, 1]) { let v = 0; for (let k = 0; k < h.points; k++) lit[k * 2 + c] = v = v + flat[c * h.points + k] & 255; } return { ...h, sunMap: await picture(p[0]), skyMap: await picture(p[1]), skyPic: await picture(p[2], { wrapS: THREE.RepeatWrapping }), lit }; }).catch(e => { console.warn('light', e.message); return null; });
  const top = new Uint8Array(NI * NJ), topMap = new THREE.DataTexture(top, NI, NJ, THREE.RedFormat); topMap.unpackAlignment = 1; topMap.magFilter = THREE.LinearFilter; topMap.minFilter = THREE.LinearMipmapLinearFilter; topMap.generateMipmaps = true; BAKE.uTop.value = topMap;
  const set = a => { top[LINE[a] * NI + COL[a]] = K[a] ? Math.max(0, Math.min(255, (G[a] + D[a] + 1) * 42.5)) : 0; };
  // Gives the still figures their numbers. Buildings may come later than the rest: then it goes on from there.
  function fit() {
    if (!here) return; const list = STILL(); let left = false;
    for (; done < list.length; done++) { const { mesh } = list[done], g = mesh.rich || mesh.geometry, n = g.attributes.position.count; if (!n) { left = true; break; } if (at + n > here.points) { console.warn('light: other figures'); break; }
      const own = new THREE.BufferGeometry(); for (const k in g.attributes) own.setAttribute(k, g.attributes[k]); own.setIndex(g.index); own.setAttribute('lit', new THREE.BufferAttribute(here.lit.subarray(at * 2, (at + n) * 2), 2, true)); own.boundingBox = g.boundingBox; own.boundingSphere = g.boundingSphere; own.keep = true; own.from = g; fitted.push({ own, mesh, g, cast: mesh.castShadow, takes: mesh.receiveShadow, was: mesh.own, look: mesh.material }); at += n;
      mesh.geometry = own; mesh.lit = true; if (mesh.rich) mesh.rich = own; mesh.castShadow = mesh.receiveShadow = false; if (mesh.own) mesh.own = MATLIT; mesh.material = MATLIT; }
    if (built === S?.isle) Object.keys(SITES).forEach(dressBuild); return !left;
  }
  MODELS.onpack(() => { if (here && fit()) lighten(); });
  return {
    file, get on() { return !!here; }, open,
    // Called when an island has been built: with its light if it is there already, or else as soon as it comes.
    lay(i) { here = null; done = at = 0; for (const f of fitted) { f.own.dispose(); if (f.mesh.rich) f.mesh.rich = f.g; Object.assign(f.mesh, { geometry: f.g, castShadow: f.cast, receiveShadow: f.takes, material: f.look, lit: false }); if (f.was) f.mesh.own = f.was; } fitted = []; BAKE.uLit.value = BAKE.uSkyOn.value = 0; if (!BAKED.includes(i)) return; const use = f => { if (!f || built !== i) return; if (f.sum !== stillSum()) { console.warn('light: the island has changed, bake it again'); return; } here = f; BAKE.uSunMap.value = f.sunMap; BAKE.uSkyMap.value = f.skyMap; BAKE.uSkyPic.value = f.skyPic; BAKE.uSpan.value = f.span; BAKE.uLit.value = BAKE.uSkyOn.value = 1; BAKE.uCamp.value.set(CAMP.x, ground(CAMP.x, CAMP.z) + .8, CAMP.z); fit(); lighten(); }; if (files[i]?.now) use(files[i].now); else open(i).then(f => { files[i].now = f; use(f); }); },
    set(a) { set(a); topMap.needsUpdate = true; }, all() { for (let a = 0; a < TILES; a++) set(a); topMap.needsUpdate = true; }
  };
})();
