// Walking without sliding. The clips (moves.js) say how the body, the arms and a lifted foot move; the foot that carries Pip stays where it
// came down until the next step, and the short leg stretches to it, as in a cartoon. Uses art.js, moves.js.
const GAIT = (() => {
  const { Vector3, Quaternion, Matrix4, Group, Mesh, BufferGeometry, BufferAttribute } = THREE, WIDE = 19;
  const HIP = .3, SIDE = .155, ANKLE = -.17, SOLE = -.3, TOE = .17, HEEL = -.11, REACH = .56;   // of a hero of blocks.py, in its own metres
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mx = (a, b, t) => a + (b - a) * t, ez = t => { t = cl(t); return t * t * (3 - 2 * t); }, near = (a, b, k, dt) => mx(b, a, Math.exp(-k * dt)), round1 = t => t - Math.floor(t), angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const clips = {}; for (const k in MOVES) { const [n, loop, hold, text] = MOVES[k], raw = Uint8Array.from(atob(text), c => c.charCodeAt(0)); clips[k] = { n, loop, hold, long: (n - 1) / 24, a: new Int16Array(raw.buffer) }; }
  // Adds one picture of a clip, t from 0 to 1, with a weight.
  function add(out, name, t, w) { if (w < .001) return; const c = clips[name], f = (c.loop ? round1(t) : cl(t)) * (c.n - 1), i = Math.min(c.n - 2, Math.floor(f)), k = f - i, a = i * WIDE, b = a + WIDE; for (let q = 0; q < WIDE; q++) out[q] += (c.a[a + q] * (1 - k) + c.a[b + q] * k) / 8000 * w; }

  // A leg is one figure of two blocks: the leg and the foot. Here it becomes two, once its corners have come.
  const cuts = new Map();
  function cut(g) {
    if (cuts.has(g)) return cuts.get(g); if (!g.index?.count) return null;
    const p = g.attributes.position.array, ix = g.index.array, up = new Uint32Array(p.length / 3).map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    const same = new Map(); for (let i = 0; i < up.length; i++) { const k = `${Math.round(p[i * 3] * 900)},${Math.round(p[i * 3 + 1] * 900)},${Math.round(p[i * 3 + 2] * 900)}`; if (same.has(k)) up[find(i)] = find(same.get(k)); else same.set(k, i); }
    for (let i = 0; i < ix.length; i += 3) { up[find(ix[i])] = find(ix[i + 1]); up[find(ix[i + 1])] = find(ix[i + 2]); }
    const lo = {}, hi = {}; for (let i = 0; i < up.length; i++) { const r = find(i), y = p[i * 3 + 1]; lo[r] = Math.min(lo[r] ?? 9, y); hi[r] = Math.max(hi[r] ?? -9, y); }
    const lists = [[], []]; for (let i = 0; i < ix.length; i += 3) { const r = find(ix[i]); lists[(lo[r] + hi[r]) / 2 < ANKLE ? 1 : 0].push(ix[i], ix[i + 1], ix[i + 2]); }
    const two = lists.map(l => { const n = new BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(l); n.boundingBox = g.boundingBox; n.boundingSphere = g.boundingSphere; n.keep = true; return n; }); cuts.set(g, two); return two;
  }

  const a = new Vector3(), b = new Vector3(), c = new Vector3(), q = new Quaternion(), inv = new Matrix4(), axis = new Vector3(), DOWN = new Vector3(0, -1, 0), out = new Float32Array(WIDE), rest = new Float32Array(WIDE), spinOf = (o, x, y, z) => { const n = Math.hypot(x, y, z); return n < 1e-5 ? o.identity() : o.setFromAxisAngle(axis.set(x / n, y / n, z / n), n); };
  // fox: from makeFox(). ground(x, z): what a foot stands on. onStep(x, z, how fast): a foot has come down.
  return function rig(fox, ground, onStep) {
    const feet = [1, 0].map(i => { const l = fox.legs[i]; return { leg: l, skin: l.children[0], foot: new Group(), mesh: new Mesh(new BufferGeometry(), MAT), s: i ? 1 : -1, held: false, x: 0, y: 0, z: 0, a: 0, u: 1, from: new Vector3(), at: new Vector3(), pitch: 0, step: -1, slid: 0 }; });
    // feet[0] is on the side of the tool, as the clips begin with it.
    for (const f of feet) { f.mesh.castShadow = f.mesh.receiveShadow = true; f.foot.add(f.mesh); f.leg.add(f.foot); } fox.feet = [feet[1].foot, feet[0].foot];
    const s = { phase: 0, move: 0, run: 0, on: false, act: '', actT: 0, actW: 0, air: 0, idle: 0, tool: 1, sway: 0, slide: 0, stretch: 0, steps: 0, lastA: 0 };
    function fit() { for (const f of feet) { const g = f.skin.source && f.skin.geometry === f.skin.cutOf ? f.skin.source : f.skin.geometry, two = cut(g); if (two && f.skin.geometry !== two[0]) { f.skin.source = g; f.skin.cutOf = two[0]; f.skin.geometry = two[0]; f.mesh.geometry = two[1]; } } }
    // Away from walking (toys of the playground, photos) legs are stiff again and others may turn them.
    // Between the two ways of moving the pose glides over instead of jumping.
    const parts = [fox.body, fox.head, ...fox.arms, fox.hand], old = parts.map(() => ({ q: new Quaternion(), p: new Vector3() })); let glide = 0;
    const keep = () => { parts.forEach((o, n) => { old[n].q.copy(o.quaternion); old[n].p.copy(o.position); }); glide = 1; };
    function soften(dt) { if (glide <= 0) return; glide -= dt / .28; if (glide <= 0) return; const k = ez(glide); parts.forEach((o, n) => { o.quaternion.slerp(old[n].q, k); o.position.lerp(old[n].p, k); }); }
    function stiff() { if (!s.on) return; keep(); s.on = false; for (const f of feet) { f.leg.add(f.foot); f.foot.position.set(0, 0, 0); f.foot.quaternion.identity(); f.leg.position.set(f.s * SIDE, HIP, 0); f.leg.scale.setScalar(1); f.leg.rotation.set(0, 0, 0); f.held = false; f.step = -1; } fox.body.rotation.set(0, 0, 0); fox.body.position.set(0, 0, 0); fox.head.rotation.set(0, 0, 0); fox.arms[0].rotation.set(-.15, 0, -.12); fox.arms[1].rotation.set(-1.25, 0, .04); fox.hand.position.set(.39, .78, .34); }
    const land = (f, x, z, yaw, loud) => { f.held = true; f.x = x; f.z = z; f.a = yaw; f.step = -1; f.u = 1; s.steps++; if (loud) onStep?.(x, z, loud); };
    // o: v speed, jump 1 to 0 while in the air, tool whether something is in the hand.
    function walk(dt, o) {
      fit(); if (!s.on) { if (s.idle) keep(); s.on = true; for (const f of feet) { fox.body.add(f.foot); f.held = false; f.step = -1; f.u = 1; } s.fresh = true; }
      const k = fox.scale.x, yaw = fox.rotation.y, sn = Math.sin(yaw), cs = Math.cos(yaw), P = fox.position, v = o.v, air = o.jump > 0, going = v > .35 && !air; s.idle += dt;
      s.move = near(s.move, going ? cl(v / 1.6) : 0, 11, dt); s.runs = s.runs ? v > 2.9 : v > 3.5; s.run = near(s.run, s.runs ? 1 : 0, 9, dt); s.tool = near(s.tool, o.tool ? 1 : 0, 9, dt); s.air = near(s.air, air ? 1 : 0, air ? 16 : 10, dt);
      // How long one round of two steps takes, and how far Pip goes while one foot is down.
      const time = mx(mx(.95, .58, ez((v - .8) / 2.4)), mx(.56, .4, ez((v - 3.4) / 6)), s.run), far = Math.max(.01, v * time), carry = Math.min(mx(.62, .6, s.run) * k, far * .56), hold = carry / far;
      if (going) s.phase = round1(s.phase + dt / time);
      if (o.act && o.act !== s.act) { s.act = o.act; s.actT = 0; } if (s.act) { const long = clips[s.act].long; s.actT += dt; if (s.actT > long || going && v > 3 && s.act === 'wave') { s.done = s.act; s.act = ''; } } s.actW = near(s.actW, s.act && (s.act !== 'yes' || !going) ? 1 : 0, 9, dt); if (s.act) s.last = s.act;
      // The picture: standing, walking and running, with something in the hand or without; then the jump and the greeting over it.
      out.fill(0); const ph = s.phase, g = (1 - s.air), t = s.tool, m = s.move * g, i = (1 - s.move) * g, beat = s.idle / clips.idle.long, stand = clips.walk.hold, bent = (hp, w) => hp < hold ? hp / hold * w : w + (hp - hold) / (1 - hold) * (1 - w);
      add(out, 'idleTool', beat, i * t); add(out, 'idle', beat, i * (1 - t)); add(out, 'walkTool', bent(ph, stand), m * (1 - s.run) * t); add(out, 'walk', bent(ph, stand), m * (1 - s.run) * (1 - t)); add(out, 'runTool', bent(ph, clips.runTool.hold), m * s.run * t); add(out, 'run', bent(ph, clips.runTool.hold), m * s.run * (1 - t));
      if (s.air > .001) { const j = 1 - o.jump; if (j < .3 && air) add(out, 'up', j / .3, s.air); else if (j < .72 && air) add(out, 'air', j * 2, s.air); else add(out, 'land', air ? (j - .72) / .56 : .5 + (1 - s.air) * .5, s.air); }
      if (s.actW > .001 && s.last) { rest.fill(0); add(rest, s.last, s.act ? s.actT / clips[s.last].long : 1, 1); const w = s.actW * (1 - s.air); for (let n = 1; n < 7; n++) out[n] = mx(out[n], rest[n], w * (s.last === 'wave' ? 1 : .85)); if (s.last === 'wave') for (let n = 10; n < 13; n++) out[n] = mx(out[n], rest[n], w); if (!going) out[0] = mx(out[0], rest[0], w); }
      // Body, head, arms. The arm with the tool is held out in front, where it is needed.
      spinOf(q, out[1] * mx(.45, .8, s.move), out[2], out[3] * .8); fox.body.quaternion.copy(q); a.set(0, -HIP, 0).applyQuaternion(q); fox.body.position.set(a.x, a.y + HIP + cl(out[0] + .03, -.075, .08), a.z);
      s.sway = near(s.sway, cl(angle(s.lastA, yaw) / Math.max(dt, .001) * .06, -.5, .5), 7, dt); s.lastA = yaw;
      spinOf(fox.head.quaternion, out[4], out[5] + s.sway * .5, out[6]); fox.tail.rotation.set(.12 * s.move, Math.sin(s.idle * 3.2) * mx(.32, .12, s.move) - s.sway * .9, Math.sin(ph * 12.566) * .08 * s.move);
      a.set(-.35 - Math.max(0, -out[10] - .35) * .5 - .0, out[11], out[12]); if (-out[10] < .35) a.x = Math.min(out[10], -.1); a.y = s.last === 'wave' && s.actW > .3 ? Math.max(out[11], -1) : a.y; fox.arms[0].quaternion.setFromUnitVectors(DOWN, a.normalize());
      a.set(out[7], out[8], out[9]); if (t > .01) a.lerp(b.set(.1, -.34 + out[8] * .12, .98 + out[9] * .1), t * .82); a.x = Math.max(a.x, .06); fox.arms[1].quaternion.setFromUnitVectors(DOWN, a.normalize()); fox.hand.position.set(.38, .84, 0).addScaledVector(a, .3).add(b.set(.01, .035, .05));
      soften(dt);
      // Feet. The place of a foot: forwards f and to the side of Pip, in the metres of the island.
      const spot = (o, side, f) => o.set(P.x + (cs * side + sn * f) * k, 0, P.z + (-sn * side + cs * f) * k), wide = SIDE * mx(1, .8, m), front = carry / 2 / k; let busy = feet.some(f => f.step >= 0); s.slide = s.stretch = 0;
      // Pip was put somewhere else (a boat, a way round a rock): the feet come along instead of staying behind.
      const px = P.x - (s.px ?? P.x), pz = P.z - (s.pz ?? P.z), far2 = Math.hypot(px, pz) > 1; s.px = P.x; s.pz = P.z; if (far2) for (const f of feet) { f.x += px; f.z += pz; f.at.x += px; f.at.z += pz; f.seen = null; if (f.step >= 0) { f.from.x += px; f.from.z += pz; } }
      const fresh = s.fresh; s.fresh = false;
      for (let n = 0; n < 2; n++) {
        const f = feet[n], hp = round1(ph + n * .5), o6 = 13 + n * 3, was = f.held; let lift = 0, tilt = 0;
        if (air) { f.held = false; f.step = -1; spot(f.at, f.s * wide, cl(out[14 + n * 3], -.2, .25)); f.at.y = P.y + cl(out[o6], 0, .3) * .5 * k; f.air = true; }
        else if (going) {
          if (hp < hold) { if (!f.held) { spot(a, f.s * wide, fresh ? 0 : front - hp / hold * 2 * front); land(f, a.x, a.z, yaw, v); f.air = false; } }
          else { if (f.held || f.step >= 0 || f.air) { f.held = f.air = false; f.step = -1; f.from.copy(f.at); f.from.sub(P); f.fromA = yaw; f.begin = hp; }
            // In the air: from where it left the ground to where it will come down, seen from Pip.
            const u = cl((hp - (f.begin ?? hold)) / Math.max(.05, 1 - (f.begin ?? hold))), e = u * u * (3 - 2 * u), d = yaw - (f.fromA ?? yaw), x = f.from.x * Math.cos(d) + f.from.z * Math.sin(d), z = -f.from.x * Math.sin(d) + f.from.z * Math.cos(d); spot(a, f.s * wide, front); f.u = u; f.at.set(mx(P.x + x, a.x, e), 0, mx(P.z + z, a.z, e));
            lift = Math.sin(Math.PI * Math.min(1, u * 1.05)) * mx(.1, .2, s.run) + cl(out[o6], 0, .5) * .35 * Math.sin(Math.PI * u); tilt = out[o6 + 2] * .62 * Math.sin(Math.PI * Math.min(1, u * .9 + .1)); }
        } else {
          // Standing: a foot that is not under Pip steps there, one after the other.
          spot(a, f.s * SIDE, .02); if (f.air || fresh) { land(f, a.x, a.z, yaw, f.air ? 3 : 0); f.air = false; }
          if (f.step < 0 && !f.held) { f.step = 0; f.from.copy(f.at); f.lift0 = Math.max(0, f.at.y - ground(f.at.x, f.at.z)); }
          if (f.held && !busy && (Math.hypot(f.x - a.x, f.z - a.z) > .07 * k || Math.abs(angle(f.a, yaw)) > .5)) { f.held = false; f.step = 0; f.from.set(f.x, 0, f.z); f.lift0 = 0; busy = true; }
          if (f.step >= 0) { f.step += dt / .17; const u = cl(f.step), e = ez(u); f.at.set(mx(f.from.x, a.x, e), 0, mx(f.from.z, a.z, e)); lift = Math.sin(Math.PI * u) * .07 + (f.lift0 || 0) / k * (1 - e); if (u >= 1) land(f, a.x, a.z, yaw, 1); }
        }
        if (f.held) {
          // A foot that is out of reach (a sudden turn, a rock) is lifted and not pulled.
          if (going && Math.hypot(f.x - P.x, f.z - P.z) > REACH * k) { f.held = false; f.from.set(f.x - P.x, 0, f.z - P.z); f.fromA = yaw; f.begin = hp; f.at.set(f.x, 0, f.z); } else { if (was && f.seen) s.slide = Math.max(s.slide, Math.hypot(f.x - f.seen.x, f.z - f.seen.z)); f.at.set(f.x, 0, f.z); tilt = going ? Math.max(0, out[o6 + 2]) * ez((hp / hold - .55) / .45) * .7 : 0; }
        }
        if (!air) f.at.y = Math.min(ground(f.at.x, f.at.z), P.y + .22) + lift * k;
        // Pip stands higher than a low block beside: the foot reaches down, but not endlessly.
        if (!air && f.at.y < P.y - .3) f.at.y = P.y - .3; f.pitch = f.held ? tilt : near(f.pitch, tilt, 22, dt);
        f.want = (f.want || new Vector3()).copy(f.at); f.yaw = f.held ? f.a : yaw; f.seen = f.held ? (f.seen || new Vector3()).copy(f.at) : null;
      }
      // Place the blocks: the foot in the world, the leg between hip and foot.
      fox.updateMatrixWorld(true); inv.copy(fox.body.matrixWorld).invert(); q.setFromRotationMatrix(inv.clone().multiply(fox.matrixWorld));
      for (const f of feet) {
        const p = f.pitch, end = p > 0 ? TOE : HEEL; f.foot.quaternion.copy(q).multiply(spinOf(new Quaternion(), 0, angle(yaw, f.yaw), 0)).multiply(spinOf(new Quaternion(), p, 0, 0));
        // The foot turns about its toes or its heel, which stay on the ground.
        b.copy(f.want).applyMatrix4(inv); a.set(0, SOLE, end); c.copy(a).applyQuaternion(f.foot.quaternion); a.set(0, 0, end).applyQuaternion(spinOf(new Quaternion(), 0, angle(yaw, f.yaw), 0)).applyQuaternion(q); f.foot.position.copy(b).add(a).sub(c);
        a.set(0, ANKLE + .02, -.01).applyQuaternion(f.foot.quaternion).add(f.foot.position); b.set(f.s * SIDE, HIP, 0); a.sub(b); const n = a.length(), long = n / -ANKLE; s.stretch = Math.max(s.stretch, long); f.leg.position.copy(b); f.leg.quaternion.setFromUnitVectors(DOWN, a.divideScalar(n || 1)); f.leg.scale.set(1 - cl(long - 1, 0, 2) * .13, cl(long, .45, 3.2), 1 - cl(long - 1, 0, 2) * .13);
      }
    }
    return Object.assign(s, { walk, stiff, soften, feet, clips });
  };
})();
