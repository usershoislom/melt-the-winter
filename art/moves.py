"""How the heroes move: game/moves.js. Run: python art/moves.py

The skeleton and its clips are the character of Quaternius' "Ultimate Platformer Pack" (CC0, art/quaternius/Character.glb). All six heroes
of blocks.py share its joints: this script plays every clip in Blender and writes down what the blocks need, so that the game carries
neither the skeleton nor its maths. For every picture (24 a second) there are 19 numbers, in the metres of a hero (LONG):
  0      how high the body is            1-3    turn of the chest            4-6    turn of the head on the chest
  7-9    which way the arm with the tool points, seen from the chest         10-12  the same for the free arm
  13-15  the foot on the side of the tool: height, place forwards, heel up   16-18  the other foot
The tool is on the side of +x. Clips that hold something in the right hand are mirrored for that.
"""
import base64, json, sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parent.parent
LONG = .71                  # the hero of blocks.py against the figure of the pack: height of the neck
# clip: [name in the game, mirrored, does it go round]
CLIPS = {'Idle': ['idle', 1, 1], 'Idle_Gun': ['idleTool', 1, 1], 'Walk': ['walk', 1, 1], 'Walk_Gun': ['walkTool', 1, 1], 'Run': ['run', 1, 1], 'Run_Gun': ['runTool', 1, 1],
         'Jump': ['up', 1, 0], 'Jump_Idle': ['air', 1, 1], 'Jump_Land': ['land', 1, 0], 'Wave': ['wave', 1, 0], 'Yes': ['yes', 1, 0], 'No': ['no', 1, 0]}
TURN = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))     # Blender has z up, the game has y up

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT / 'art/quaternius/Character.glb'))
arm, scene = next(o for o in bpy.data.objects if o.type == 'ARMATURE'), bpy.context.scene
for t in arm.animation_data.nla_tracks:
    t.mute = True
rest = {b.name: arm.matrix_world @ b.matrix_local for b in arm.data.bones}


def frame(mirror):
    pose = {b.name: arm.matrix_world @ b.matrix for b in arm.pose.bones}
    at = lambda k: TURN @ pose[k].translation
    def turn(k):
        q = (pose[k].to_quaternion() @ rest[k].to_quaternion().inverted()).to_matrix()
        return (TURN @ q @ TURN.transposed()).to_quaternion()
    tool, free = ('R', 'L') if mirror else ('L', 'R')
    chest, head = turn('Torso'), turn('Head')
    neck = chest.inverted() @ head
    def spin(q):
        v = q.to_exponential_map()
        return [v.x, -v.y, -v.z] if mirror else [v.x, v.y, v.z]
    def aim(side):
        v = chest.inverted() @ (at('Fist.' + side) - at('UpperArm.' + side)); v.normalize()
        return [-v.x if mirror else v.x, v.y, v.z]
    def foot(side):
        k = 'Foot.' + side; p = at(k) - TURN @ rest[k].translation
        return [p.y * LONG, p.z * LONG, turn(k).to_exponential_map().x]
    return [(at('Body').y - (TURN @ rest['Body'].translation).y) * LONG, *spin(chest), *spin(neck), *aim(tool), *aim(free), *foot(tool), *foot(free)]


out = {}
for action in bpy.data.actions:
    name = action.name.split('|')[-1]
    if name not in CLIPS:
        continue
    key, mirror, loop = CLIPS[name]
    arm.animation_data.action = action; arm.animation_data.action_slot = action.slots[0]
    first, last = (int(round(x)) for x in action.frame_range)
    rows = []
    for f in range(first, last + 1):
        scene.frame_set(f); rows.append(frame(mirror))
    a = np.array(rows)
    if key.startswith(('walk', 'run')):
        # Round clips of steps begin when the foot on the side of the tool comes down. c: how long it stays, as a part of the whole round.
        a = a[:-1]; h, z = a[:, 13], a[:, 14]; n = len(a)
        low = (h < .055) & (np.roll(z, -1) - np.roll(z, 1) < .01)
        start = next(i for i in range(n) if low[i] and not low[i - 1] and low[(i + 1) % n]); k = 1
        while low[(start + k) % n]:
            k += 1
        a = np.roll(a, -start, 0); a = np.concatenate([a, a[:1]]); hold = round(k / n, 3)
    else:
        hold = 0
    out[key] = [len(a), loop, hold, a]
    print(key, len(a), 'pictures, foot down for', hold)

lines = [f"  {k}: [{n}, {loop}, {hold}, '{base64.b64encode(np.round(a * 8000).clip(-32767, 32767).astype('<i2').tobytes()).decode()}']" for k, (n, loop, hold, a) in out.items()]
(ROOT / 'game/moves.js').write_text('// Built by art/moves.py from the clips of Quaternius (CC0). name: [pictures, goes round, part of a round the foot is down, numbers].\nconst MOVES = {\n' + ',\n'.join(lines) + '\n};\n', 'utf-8', newline='\n')
print((ROOT / 'game/moves.js').stat().st_size // 1024, 'KB')
np.set_printoptions(precision=2, suppress=True, linewidth=200)
if len(sys.argv) > 1:
    print(out[sys.argv[1]][3][::3])
