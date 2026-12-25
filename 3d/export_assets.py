"""Export the web assets from architecture_stack.blend.

    blender -b 3d/architecture_stack.blend -P 3d/export_assets.py -- <out_dir> [glb|stills|all]

Writes stack.glb (assembled pose, no cameras or lights) and the transparent Cycles
stills. 3d/finish_stills.py turns the stills into the posters and the social card.
"""
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else os.path.join(HERE, "out")
WHAT = argv[1] if len(argv) > 1 else "all"
os.makedirs(OUT, exist_ok=True)

stage = {"__name__": "stage"}
exec(compile(open(os.path.join(HERE, "stage.py")).read(), "stage.py", "exec"), stage)

# name, explode, (azimuth, elevation, distance, target_z), (width, height), transparent
STILLS = [
    ("hero", 0.25, (-38, 21, 13.4, 1.95), (1400, 1400), True),
    ("exploded", 1.0, (-38, 17, 17.6, 1.75), (1200, 1680), True),
]

if WHAT in ("glb", "all"):
    stage["set_pose"](explode=0.0)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT, "stack.glb"), export_format='GLB', use_active_scene=True,
        export_cameras=False, export_lights=False, export_apply=True, export_texcoords=False,
        export_normals=True, export_materials='EXPORT', export_animations=False,
        export_extras=False, export_yup=True)

if WHAT in ("stills", "all"):
    for name, explode, (az, el, dist, tz), (w, h), transparent in STILLS:
        stage["set_pose"](explode=explode, ring_spin=0.35)
        stage["set_camera"](azimuth=az, elevation=el, distance=dist, target_z=tz)
        stage["render"](os.path.join(OUT, name + ".png"), w, h, "CYCLES", 160, transparent=transparent)

stage["set_pose"](explode=0.0)
