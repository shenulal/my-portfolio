"""Stage (camera, lights, world) and pose helpers for the ArchitectureStack scene.

Usage inside Blender:
    ns = {}; exec(open("stage.py").read(), ns)
    ns["setup_stage"](); ns["set_pose"](explode=0.0); ns["render"](path, 1600, 1600, "CYCLES", 192)
"""
import math

import bpy
from mathutils import Vector

SCENE_NAME = "ArchitectureStack"
PREFIX = "AS_"
STACK_MID = 1.57
LAYER_BASE_Z = {1: 2.92, 2: 2.36, 3: 1.80, 4: 1.24, 5: 0.68, 6: 0.0}
EXPLODE_STEP = 0.62  # extra gap between neighbouring layers at explode = 1


def _scene():
    return bpy.data.scenes[SCENE_NAME]


def _look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def _area(name, loc, target, colour, power, size, coll):
    data = bpy.data.lights.new(PREFIX + name, 'AREA')
    data.color = colour
    data.energy = power
    data.shape = 'DISK'
    data.size = size
    obj = bpy.data.objects.new(PREFIX + name, data)
    obj.location = loc
    coll.objects.link(obj)
    _look_at(obj, target)
    return obj


def setup_stage():
    scene = _scene()
    stage = bpy.data.collections.get(PREFIX + "Stage")
    if stage is not None:
        for obj in list(stage.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
    else:
        stage = bpy.data.collections.new(PREFIX + "Stage")
        scene.collection.children.link(stage)

    target = (0, 0, STACK_MID)
    cam_data = bpy.data.cameras.get(PREFIX + "Camera") or bpy.data.cameras.new(PREFIX + "Camera")
    cam_data.lens = 62
    cam_data.sensor_width = 36
    cam = bpy.data.objects.new(PREFIX + "Camera", cam_data)
    stage.objects.link(cam)
    scene.camera = cam
    set_camera(azimuth=-38, elevation=21, distance=17.5)

    _area("Key", (-6, -7, 9), target, (0.86, 0.93, 1.0), 2600, 6, stage)
    _area("Rim", (7, 6, 5), target, (0.25, 0.75, 1.0), 2200, 5, stage)
    _area("Fill", (6, -8, 0.5), target, (1.0, 0.74, 0.42), 520, 6, stage)
    _area("Top", (0, 0, 10), target, (0.7, 0.85, 1.0), 700, 9, stage)

    world = bpy.data.worlds.get(PREFIX + "World") or bpy.data.worlds.new(PREFIX + "World")
    if world.node_tree is None:
        world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    mapping = nt.nodes.new("ShaderNodeMapping")
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping.inputs["Rotation"].default_value = (0, math.radians(-90), 0)
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.004, 0.007, 0.012, 1)
    ramp.color_ramp.elements[1].position = 0.9
    ramp.color_ramp.elements[1].color = (0.05, 0.09, 0.15, 1)
    bg.inputs["Strength"].default_value = 1.0
    nt.links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    scene.world = world
    return cam


def set_camera(azimuth, elevation, distance, target_z=STACK_MID, lens=None):
    scene = _scene()
    cam = scene.camera
    az, el = math.radians(azimuth), math.radians(elevation)
    cam.location = (distance * math.cos(el) * math.sin(az),
                    -distance * math.cos(el) * math.cos(az),
                    target_z + distance * math.sin(el))
    if lens:
        cam.data.lens = lens
    _look_at(cam, (0, 0, target_z))


def set_pose(explode=0.0, ring_spin=0.0):
    """explode 0 = assembled, 1 = fully separated (mirrors the web scene)."""
    scene = _scene()
    objs = scene.collection.all_objects
    for obj in objs:
        if obj.name.startswith("Layer_"):
            index = int(obj.name.split("_")[1])
            obj.location.z = LAYER_BASE_Z[index] + (3.5 - index) * EXPLODE_STEP * explode
    stretch = 1.0 + explode * (5 * EXPLODE_STEP) / 4.2
    for name in ("Core_Beam", "Security_Rails"):
        objs[name].scale.z = stretch
    objs["Anim_Ring_A"].location.z = STACK_MID + 0.9 * explode
    objs["Anim_Ring_B"].location.z = STACK_MID - 0.9 * explode
    objs["Anim_Ring_A"].rotation_euler.z = ring_spin
    objs["Anim_Ring_B"].rotation_euler.z = -ring_spin * 0.7


def render(path, width, height, engine="BLENDER_EEVEE", samples=64, transparent=True):
    scene = _scene()
    r = scene.render
    r.engine = engine
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, height, 100
    r.film_transparent = transparent
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    r.image_settings.color_depth = '16' if engine == 'CYCLES' else '8'
    r.filepath = path
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    if engine == 'CYCLES':
        scene.cycles.device = 'GPU'
        scene.cycles.samples = samples
        scene.cycles.use_denoising = True
        scene.cycles.use_adaptive_sampling = True
        scene.cycles.max_bounces = 6
    else:
        scene.eevee.taa_render_samples = samples
    bpy.ops.render.render(write_still=True, scene=scene.name)
    return path
