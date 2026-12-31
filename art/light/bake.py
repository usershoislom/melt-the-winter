"""Bakes the light of one island with Blender Cycles: the sun with its soft shadows, the light of the sky (Poly Haven, "Rooitou Park", CC0)
with what the ground and the figures throw back, and the glow of the campfire. Writes game/light/<island>.bin, read by game/light.js.

node art/light/export.mjs 0 /tmp/light0 && python art/light/bake.py /tmp/light0 [samples of the sun] [samples of the sky]
"""
import gzip, io, json, struct, sys, time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image
from scipy.ndimage import gaussian_filter

HERE = Path(__file__).resolve().parent
W = Path(sys.argv[1]); SUN_N, SKY_N = int(sys.argv[2]) if len(sys.argv) > 2 else 64, int(sys.argv[3]) if len(sys.argv) > 3 else 256
BIG, SMALL = 1024, 256                    # pixels of a picture of the sun and of the sky
info = json.loads((W / 'info.json').read_text()); SPAN, HEX = info['span'], info['hex']
raw = lambda k, w, t=np.float32: np.fromfile(W / f'{k}.raw', t).reshape(-1, w)
P, N, C, F, I, T = raw('p', 3), raw('n', 3), raw('c', 3), raw('f', 1), raw('i', 3, np.uint32), raw('t', 7)
LATE = raw('l', 1, np.uint8)[:, 0] > 0      # corners of plants that come up only when the snow has gone
TO_SUN = np.array([-13, 24, 10.]); TO_SUN /= np.linalg.norm(TO_SUN)
up = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)     # the game has y up, Blender has z up

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; Y = S.cycles; Y.device = 'CPU'; Y.max_bounces = Y.diffuse_bounces = 4; Y.sample_clamp_indirect = 8; Y.use_denoising = False


def mesh(name, points, faces, normals=None):
    m = bpy.data.meshes.new(name); m.from_pydata(up(points).tolist(), [], faces.tolist()); m.update()
    if normals is not None:
        m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); m.normals_split_custom_set_from_vertices(up(normals).tolist())
    o = bpy.data.objects.new(name, m); S.collection.objects.link(o)
    return o


def paint(o, colour, glow=None):
    """A matt surface with a colour in every corner; glow shines by itself."""
    m = o.data; rgba = lambda c: np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel()
    for n, c in (('paint', colour), ('light', np.zeros_like(colour))) + ((('glow', glow),) if glow is not None else ()):
        m.color_attributes.new(n, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', rgba(c))
    mat = bpy.data.materials.new(o.name); mat.use_nodes = True; t = mat.node_tree; t.nodes.clear()
    a, d, out = (t.nodes.new('ShaderNode' + k) for k in ('VertexColor', 'BsdfDiffuse', 'OutputMaterial')); a.layer_name = 'paint'
    t.links.new(a.outputs[0], d.inputs[0]); t.links.new(d.outputs[0], out.inputs[0])
    m.materials.append(mat); m.color_attributes.active_color = m.color_attributes['light']
    return t


def ground(name, height, colour):
    """Every tile is a block with a slightly round edge, as in the game. The tops lie in the picture, the walls beside it."""
    a = (np.arange(6) + .5) * np.pi / 3; ring = np.stack([np.cos(a), np.sin(a)], 1); pts, faces, uv, col = [], [], [], []
    for (x, z, *_), y, c in zip(T, height, colour):
        n = len(pts); pts.append((x, y, z)); pts += [(x + p * HEX * .97, y - .01, z + q * HEX * .97) for p, q in ring] + [(x + p * HEX, y - .07, z + q * HEX) for p, q in ring] + [(x + p * HEX, y - 3, z + q * HEX) for p, q in ring]; col += [c] * 19
        for k in range(6):
            j = (k + 1) % 6; faces += [(n, n + 1 + j, n + 1 + k), (n + 1 + k, n + 1 + j, n + 7 + j), (n + 1 + k, n + 7 + j, n + 7 + k), (n + 7 + k, n + 7 + j, n + 13 + j), (n + 7 + k, n + 13 + j, n + 13 + k)]; uv += [1, 1, 1, 0, 0]
    pts = np.array(pts, np.float32); faces = np.array(faces); o = mesh(name, pts, faces); lay = o.data.uv_layers.new(name='uv'); flat = np.stack([pts[:, 0] / SPAN + .5, .5 - pts[:, 2] / SPAN], 1)[faces]; flat[np.array(uv) == 0] = [[-2, -2], [-2, -1.9], [-1.9, -2]]
    lay.data.foreach_set('uv', flat.astype(np.float32).ravel()); t = paint(o, np.array(col)); spots = t.nodes.new('ShaderNodeTexImage'); t.nodes.active = spots
    return o, spots


good = (I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2]); things = mesh('things', P, I[good], N); paint(things, C)
assert len(things.data.vertices) == len(P)
early = mesh('early', P, I[good & ~LATE[I[:, 0]]], N); paint(early, C)
# A corner alone says little about a wide face (water in a tub: every corner lies in the shade of the rim). So the light is also measured in
# the middle of every face, on specks that nothing else can see.
J = I[good]; Q = P[J]; mid = Q.mean(1); cross = np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0]); area = np.linalg.norm(cross, axis=1); FN = cross / np.maximum(area, 1e-9)[:, None]
FN *= np.where((FN * N[J].mean(1)).sum(1) < 0, -1, 1)[:, None]; side = np.cross(FN, np.where(np.abs(FN[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]])); side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-9; other = np.cross(FN, side); at = mid + FN * .004
specks = mesh('specks', np.stack([at + side * .002, at + other * .002, at - side * .002 - other * .002], 1).reshape(-1, 3), np.arange(len(J) * 3).reshape(-1, 3), np.repeat(FN, 3, 0)); paint(specks, C[J].mean(1).repeat(3, 0))
for k in ('camera', 'diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'):
    setattr(specks, 'visible_' + k, False)


def blend(corner, middle):
    """Corner and faces around it, wide faces first."""
    middle = middle.reshape(len(J), 3, -1).mean(1); corner = corner.reshape(len(P), -1); s, w = np.zeros((len(P), middle.shape[1])), np.zeros(len(P))
    for k in range(3):
        np.add.at(s, J[:, k], middle * area[:, None]); np.add.at(w, J[:, k], area)
    return np.where(w[:, None] > 0, corner * .4 + s / np.maximum(w, 1e-12)[:, None] * .6, corner)
bare, bare_spots = ground('bare', T[:, 2], T[:, 4:7]); snow, snow_spots = ground('snow', T[:, 2] + T[:, 3], np.where(T[:, 3:4] > 0, [[.86, .9, .95]], T[:, 4:7]))
seabed = mesh('sea', np.array([[-300, -.35, -300], [300, -.35, -300], [300, -.35, 300], [-300, -.35, 300]], np.float32), np.array([[0, 2, 1], [0, 3, 2]])); paint(seabed, np.full((4, 3), .35) * [.5, .9, 1.1])
# A ball in the open above the sea tells how much light every direction gets when nothing is in the way.
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=.5, location=(150, 150, 30)); ball = bpy.context.object; ball.name = 'ball'; paint(ball, np.full((len(ball.data.vertices), 3), .8)); bpy.ops.object.shade_smooth()

lamp = bpy.data.lights.new('sun', 'SUN'); lamp.angle = .06; sun = bpy.data.objects.new('sun', lamp); sun.rotation_euler = Vector(up(TO_SUN[None])[0]).to_track_quat('Z', 'Y').to_euler(); S.collection.objects.link(sun)
fire = bpy.data.lights.new('fire', 'POINT'); fire.shadow_soft_size = .3; fire.energy = 0; f = bpy.data.objects.new('fire', fire); x, y, z = info['camp']; f.location = (x, -z, y + .75); S.collection.objects.link(f)

# The sky: the upper half of the panorama without its own low sun, as our sun stands elsewhere; it is turned so that its bright side is behind ours.
im = bpy.data.images.load(str(HERE / 'polyhaven/rooitou_park.exr')); w, h = im.size; a = np.array(im.pixels[:], np.float32).reshape(h, w, -1)[::-1, :, :3].copy()
a = np.clip(a, 0, 2.2); cut = h // 2 - 9; a[cut:] = a[cut - 1]; soft = gaussian_filter(a, (2, 6, 0), mode=('nearest', 'wrap', 'nearest'))
az = (np.arctan2(TO_SUN[2], TO_SUN[0]) / 6.2832 + .5) % 1; soft = np.roll(soft, int(round((az - soft[cut - 20:cut].sum((0, 2)).argmax() / w) * w)), 1)
Image.fromarray((np.sqrt(np.clip(soft / 2, 0, 1)) * 255 + .5).astype(np.uint8)).resize((256, 128), Image.LANCZOS).save(W / 'sky.png')
sky = bpy.data.images.new('sky', w, h, float_buffer=True); sky.colorspace_settings.name = 'Non-Color'; turned = np.roll(soft, w // 2, 1); sky.pixels.foreach_set(np.concatenate([turned[::-1], np.ones((h, w, 1))], 2).astype(np.float32).ravel()); sky.update()
world = bpy.data.worlds.new('sky'); S.world = world; world.use_nodes = True; t = world.node_tree; t.nodes.clear(); tc, env, bg, end = (t.nodes.new('ShaderNode' + k) for k in ('TexCoord', 'TexEnvironment', 'Background', 'OutputWorld'))
env.image = sky; t.links.new(tc.outputs['Generated'], env.inputs[0]); t.links.new(env.outputs[0], bg.inputs[0]); t.links.new(bg.outputs[0], end.inputs[0])

B = S.render.bake; B.use_pass_color = False; B.margin = 8


def bake(o, spots, size, samples, direct, indirect):
    s = time.time(); Y.samples = samples; B.use_pass_direct, B.use_pass_indirect = direct, indirect
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    if spots:
        im = bpy.data.images.new('bake', size, size, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; spots.image = im; bpy.ops.object.bake(type='DIFFUSE', target='IMAGE_TEXTURES')
        out = np.array(im.pixels[:], np.float32).reshape(size, size, 4)[::-1, :, :3].copy(); spots.image = None; bpy.data.images.remove(im)
    else:
        bpy.ops.object.bake(type='DIFFUSE', target='VERTEX_COLORS'); out = np.empty(len(o.data.vertices) * 4, np.float32); o.data.color_attributes['light'].data.foreach_get('color', out); out = out.reshape(-1, 4)[:, :3]
    print(o.name, samples, 'samples', round(time.time() - s, 1), 's', flush=True)
    return out


def lights(s, k, f):
    lamp.energy, bg.inputs[1].default_value, fire.energy = s, k, f


def stage(name):
    for o in (bare, things, specks):
        o.hide_render = name != 'bare'
    for o in (snow, early):
        o.hide_render = name == 'bare'


def open_sky():
    """Light of the sky on a surface in the open, by how much the surface looks up: a + b * up."""
    c = bake(ball, None, 0, SKY_N * 2, True, True); n = np.array([v.normal.z for v in ball.data.vertices]); A = np.stack([np.ones_like(n), n], 1); k, *_ = np.linalg.lstsq(A, c, rcond=None)
    return k


out = {}
SKYPOWER = .55     # the sky against the sun, as in the game
for name, land, spots in (('snow', snow, snow_spots), ('bare', bare, bare_spots)):
    stage(name); lights(np.pi, 0, 0); out[name + '.sun'] = np.clip(bake(land, spots, BIG, SUN_N, True, False)[..., 0] / TO_SUN[1], 0, 1)
    # The sky, and what sun and sky bring by a detour over other things.
    lights(np.pi, 0, 0); out[name + '.bounce'] = bake(land, spots, SMALL, SKY_N, False, True); lights(0, SKYPOWER, 0); out[name + '.sky'] = bake(land, spots, SMALL, SKY_N, True, True)
stage('bare'); lights(np.pi, 0, 0); see = np.clip(N @ TO_SUN, 0, 1); direct = bake(things, None, 0, SUN_N, True, False)[:, 0]; fsee = np.clip(FN @ TO_SUN, 0, 1).repeat(3); fd = bake(specks, None, 0, SUN_N // 2, True, False)[:, 0]; thingsun = blend(np.where(see > .06, direct / np.maximum(see, .06), 1), np.where(fsee > .06, fd / np.maximum(fsee, .06), 1))[:, 0]
bounce = blend(bake(things, None, 0, SKY_N // 2, False, True), bake(specks, None, 0, SKY_N // 4, False, True)); lights(0, SKYPOWER, 0); thingsky = blend(bake(things, None, 0, SKY_N // 2, True, True), bake(specks, None, 0, SKY_N // 4, True, True)); k = open_sky(); lights(np.pi, 0, 0); kb = open_sky() * 0
lights(0, 0, 60); glow = bake(bare, bare_spots, SMALL, 64, True, True).mean(2)
np.savez(W / 'baked.npz', k=k, thingsun=thingsun, thingsky=thingsky, bounce=bounce, glow=glow, **out)
bpy.ops.wm.save_as_mainfile(filepath=str((W / 'island.blend').resolve()), compress=True)
print('open sky', k)
