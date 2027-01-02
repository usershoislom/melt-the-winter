// A photo of the hero, for fun: the hero turns to the camera and poses, then the picture gets a frame and can be kept.
// Only the game is in it, never the camera of the phone. No name is written on it, so it can be shown to anyone.
const PHOTO = (() => {
  const TEXTS = {
    en: { photo: 'Photo', again: 'Again', keep: 'Save', kept: 'The photo is saved', fail: 'The photo was not saved' }, es: { photo: 'Foto', again: 'Otra', keep: 'Guardar', kept: 'Foto guardada', fail: 'No se pudo guardar la foto' },
    fr: { photo: 'Photo', again: 'Encore', keep: 'Garder', kept: 'Photo enregistrée', fail: 'La photo n’est pas enregistrée' }, pt: { photo: 'Foto', again: 'De novo', keep: 'Salvar', kept: 'Foto salva', fail: 'A foto não foi salva' },
    ru: { photo: 'Фото', again: 'Ещё раз', keep: 'Сохранить', kept: 'Фото сохранено', fail: 'Фото не сохранилось' }
  };
  const t = () => SPEAK.of('C', TEXTS, F?.lang), W = 1080, H = 1080, lens = new THREE.PerspectiveCamera(38, W / H, .1, 160), up = new THREE.Vector3(), to = new THREE.Vector3();
  // arms [x, z] left and right, jump, head to the side, where the camera stands, how near.
  const POSES = [
    { arms: [[-.3, -2.05], [-.3, 2.05]], jump: .75, side: -.35, near: 5 }, { arms: [[-.2, -.6], [-.3, 2.1]], jump: 0, head: .18, side: .3, near: 4.2 }, { arms: [[-.1, -1.5], [-.1, 1.5]], jump: .35, head: -.12, side: 0, near: 4.8 },
    { arms: [[-1.5, -.7], [-1.5, .7]], jump: 0, head: .22, wink: 1, side: -.3, near: 3.6 }, { arms: [[-.3, -2.1], [-.3, .9]], jump: .5, lean: .22, side: .5, near: 5 }
  ];
  const FRAMES = [['#fffaf0', '#f4503f', 'heart'], ['#bfe3f7', '#ffffff', 'snow'], ['#ff9a4a', '#fff3c4', 'star'], ['#ffb3cf', '#ffffff', 'flower'], ['#2c3a6b', '#ffe27a', 'moon']];
  let shot = null, frame = 0, pose = -1;
  function take(scene, light) {
    pose = (pose + 1) % POSES.length; const p = POSES[pose], old = { pr: renderer.getPixelRatio(), size: renderer.getSize(new THREE.Vector2()), pos: fox.position.clone(), rot: fox.rotation.clone(), hand: fox.hand.visible, lid: fox.lid.visible, arms: fox.arms.map(a => a.rotation.clone()), legs: fox.legs.map(l => l.rotation.clone()), body: fox.body.rotation.clone(), head: fox.head.rotation.clone() }, hidden = [];
    fox.rotation.set(0, p.side * .6, 0); fox.position.y += p.jump; fox.hand.visible = false; fox.lid.visible = !!p.wink; fox.body.rotation.set(0, 0, p.lean || 0); fox.head.rotation.set(0, 0, p.head || 0);
    fox.arms.forEach((a, i) => a.rotation.set(p.arms[i][0], 0, p.arms[i][1])); fox.legs.forEach((l, i) => { l.rotation.x = p.jump ? (i ? -.7 : .5) : 0; });
    const base = fox.position.y - p.jump; to.set(fox.position.x, base + 1.15 + p.jump * .6, fox.position.z); lens.position.set(to.x + Math.sin(p.side) * p.near, base + 1.9, to.z + Math.cos(p.side) * p.near); lens.lookAt(to); lens.updateMatrixWorld();
    // Nothing stands between the camera and the hero, and signs that belong to the game stay out of the picture.
    if (typeof air === 'object') air.forEach(m => { if (m.visible) { hidden.push(m); m.visible = false; } });
    const near = new THREE.Vector3(), dir = new THREE.Vector3().subVectors(to, lens.position).normalize();
    scene.traverse(o => { if (!o.isMesh || !o.visible || o.isInstancedMesh) return; let q = o; while (q) { if (q === fox) return; q = q.parent; } o.getWorldPosition(near).sub(lens.position); const along = near.dot(dir), far = near.addScaledVector(dir, -along).setY(0).length(); if (o === arrow || along > -1 && along < p.near - .6 && far < 1.6 && o.geometry.index?.count < 60000 && (o.geometry.boundingSphere?.radius || 0) < 4) { hidden.push(o); o.visible = false; } });
    renderer.setPixelRatio(1); renderer.setSize(W, H, false); if (light) light.shadow.needsUpdate = true; renderer.render(scene, lens);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(renderer.domElement, 0, 0); shot = cv;
    hidden.forEach(o => { o.visible = true; }); fox.position.copy(old.pos); fox.rotation.copy(old.rot); fox.hand.visible = old.hand; fox.lid.visible = old.lid; fox.body.rotation.copy(old.body); fox.head.rotation.copy(old.head); fox.arms.forEach((a, i) => a.rotation.copy(old.arms[i])); fox.legs.forEach((l, i) => l.rotation.copy(old.legs[i]));
    renderer.setPixelRatio(old.pr); renderer.setSize(old.size.x, old.size.y, false);
  }
  const image = name => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 32 32">${ICON[name]}</svg>`); });
  // The picture in its frame, 1080 by 1200, like a card.
  async function paint() {
    const [paper, ink, sign] = FRAMES[frame], cv = document.createElement('canvas'), c = cv.getContext('2d'), m = 44, s = W - 2 * m, mark = await image(sign); cv.width = W; cv.height = 1200;
    c.fillStyle = paper; c.fillRect(0, 0, W, 1200); c.save(); c.beginPath(); c.roundRect(m, m, s, s, 36); c.clip(); c.drawImage(shot, m, m, s, s); c.restore(); c.strokeStyle = ink; c.lineWidth = 8; c.beginPath(); c.roundRect(m, m, s, s, 36); c.stroke();
    if (mark) for (const [x, y, z, a] of [[70, 1062, 100, -.2], [910, 1062, 100, .2], [18, 18, 92, -.3], [972, 24, 84, .3], [960, 900, 96, .15]]) { c.save(); c.translate(x + z / 2, y + z / 2); c.rotate(a); c.drawImage(mark, -z / 2, -z / 2, z, z); c.restore(); }
    c.fillStyle = frame === 4 ? '#fffaf0' : '#14324a'; c.textAlign = 'center'; c.textBaseline = 'middle'; let size = 58; const text = T.title; do c.font = `700 ${size}px "Balsamiq Sans","Comic Neue",sans-serif`; while (c.measureText(text).width > 690 && (size -= 3)); c.fillText(text, W / 2, 1114); return cv;
  }
  async function show(anew) {
    if (anew) sheet(`<div class="photo"><img id="photoPic" alt="${t().photo}"><div class="flash"></div><div class="tints">${FRAMES.map(([a, b, s], i) => `<button data-act="photoFrame" data-i="${i}" aria-pressed="${i === frame}" aria-label="${i + 1}" style="background:${a};border-color:${a}">${icon(s)}</button>`).join('')}</div><div class="two"><button class="soft" data-act="photoAgain">${icon('camera')}${t().again}</button><button class="big" data-act="photoKeep">${icon('down')}${t().keep}</button></div></div>`, 'hi');
    const cv = await paint(); if ($('photoPic')) $('photoPic').src = cv.toDataURL('image/jpeg', .85);
  }
  const say = text => { const e = document.querySelector('.photo .two .big'); if (e) { e.innerHTML = icon('ok') + text; e.disabled = true; } };
  async function keep() {
    const cv = await paint(), name = `melt-the-winter-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.jpg`, data = cv.toDataURL('image/jpeg', .92);
    if (window.MeltNative?.picture) { MeltShell.kept = how => how === 'ok' ? say(t().kept) : how === 'error' && say(t().fail); MeltNative.picture(data.split(',')[1], name); return; }
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)), file = new File([blob], name, { type: 'image/jpeg' });
    if (window.MeltShell?.place === 'ios' && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* closed without choosing */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); say(t().kept);
  }
  let where = null;
  function snap() { if (!where) return; take(...where()); try { SOUND.play('button'); } catch { /* without a sound */ } show(true); }
  return { text: t, snap, place(f) { where = f; Object.assign(ACT, { photoAgain: snap, photoKeep: keep, photoFrame: d => { frame = +d.i; document.querySelectorAll('.tints button').forEach((b, i) => b.setAttribute('aria-pressed', i === frame)); show(); } }); } };
})();
