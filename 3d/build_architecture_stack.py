"""Build the "Reference Architecture Stack" model for shenulal.com.

Run inside Blender (5.x):  exec(open(path).read())  or  blender -b -P this_file.py
Creates a dedicated scene named ArchitectureStack and leaves every other scene alone.

Six layers mirror the site's Reference Architecture section (01 Experience at the
top, 06 Platform at the bottom). A light core runs through all of them and a
security cage (rails + orbit rings) wraps the stack.
"""
import math

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

SCENE_NAME = "ArchitectureStack"
PREFIX = "AS_"

# Material slot indices shared by every mesh in the model.
HULL, DECK, CHROME, GLOW, SCREEN, GOLD, AMBER, CORE = range(8)

SLAB_HALF = 1.8
SLAB_RADIUS = 0.55
SLAB_THICK = 0.22
BASE_HALF = 1.95
BASE_THICK = 0.34
HOLE_R = 0.40
LIP_R = 0.50
RIM_W = 0.14
DECK_DROP = 0.025
RING_SEGMENTS = 120

# (object name, z of slab underside, glow colour) from top (01) to bottom (06).
LAYERS = [
    ("Layer_1_Experience", 2.92, (0.604, 0.902, 1.0)),
    ("Layer_2_Edge_Identity", 2.36, (0.220, 0.741, 0.973)),
    ("Layer_3_Services_Agents", 1.80, (0.133, 0.827, 0.933)),
    ("Layer_4_Event_Backbone", 1.24, (0.176, 0.831, 0.749)),
    ("Layer_5_Data_AI", 0.68, (0.231, 0.510, 0.965)),
    ("Layer_6_Platform", 0.00, (0.310, 0.431, 0.969)),
]
STACK_TOP = LAYERS[0][1] + SLAB_THICK
STACK_MID = STACK_TOP / 2.0


# ---------------------------------------------------------------- utilities
def srgb_to_linear(c):
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c)


def make_material(name, base, metallic, rough, emit=None, strength=0.0):
    mat = bpy.data.materials.new(PREFIX + name)
    if mat.node_tree is None:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*srgb_to_linear(base), 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    if emit is not None:
        bsdf.inputs["Emission Color"].default_value = (*srgb_to_linear(emit), 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def rr_radius(theta, half, radius):
    """Polar radius of a rounded square (half-size `half`, corner `radius`)."""
    c, s = abs(math.cos(theta)), abs(math.sin(theta))
    if c > 1e-9:
        t = half / c
        if t * s <= half - radius:
            return t
    if s > 1e-9:
        t = half / s
        if t * c <= half - radius:
            return t
    k = half - radius
    b = k * (c + s)
    disc = b * b - (2 * k * k - radius * radius)
    return b + math.sqrt(max(disc, 0.0))


def set_mat(bm, index):
    for face in bm.faces:
        face.material_index = index
    return bm


def bm_box(sx, sy, sz, bevel=0.0, mat=HULL, base=True):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2,
                        profile=0.5, affect='EDGES', clamp_overlap=True)
    if base:
        bmesh.ops.translate(bm, vec=(0, 0, sz / 2), verts=bm.verts)
    return set_mat(bm, mat)


def bm_cyl(r, h, seg=28, mat=HULL, r2=None, base=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg,
                          radius1=r, radius2=r if r2 is None else r2, depth=h)
    if base:
        bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts)
    return set_mat(bm, mat)


def bm_ico(r, sub=2, mat=CHROME):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    return set_mat(bm, mat)


def bm_torus(big, small, seg=48, rseg=8, arc=math.tau, mat=CHROME):
    bm = bmesh.new()
    closed = abs(arc - math.tau) < 1e-6
    count = seg if closed else seg + 1
    rings = []
    for i in range(count):
        a = arc * i / seg
        ca, sa = math.cos(a), math.sin(a)
        ring = []
        for j in range(rseg):
            b = math.tau * j / rseg
            x = big + small * math.cos(b)
            ring.append(bm.verts.new((x * ca, x * sa, small * math.sin(b))))
        rings.append(ring)
    for i in range(count if closed else count - 1):
        ra, rb = rings[i], rings[(i + 1) % count]
        for j in range(rseg):
            bm.faces.new((ra[j], rb[j], rb[(j + 1) % rseg], ra[(j + 1) % rseg]))
    if not closed:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return set_mat(bm, mat)


def bm_rod(p0, p1, r, seg=10, mat=GLOW):
    p0, p1 = Vector(p0), Vector(p1)
    axis = p1 - p0
    bm = bm_cyl(r, axis.length, seg=seg, mat=mat, base=False)
    rot = Vector((0, 0, 1)).rotation_difference(axis.normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((p0 + p1) / 2) @ rot, verts=bm.verts)
    return bm


def bm_strip(p0, p1, width, height, z, mat=GLOW):
    """Flat trace lying on a deck between two XY points."""
    p0, p1 = Vector((p0[0], p0[1])), Vector((p1[0], p1[1]))
    d = p1 - p0
    bm = bm_box(d.length, width, height, mat=mat)
    mid = (p0 + p1) / 2
    m = Matrix.Translation((mid.x, mid.y, z)) @ Euler((0, 0, math.atan2(d.y, d.x))).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
    return bm


def bm_loft(rings, segments=RING_SEGMENTS):
    """Closed loft through `rings` = [(radius_fn, z, material_to_next_ring)]."""
    bm = bmesh.new()
    loops = []
    for radius_fn, z, _ in rings:
        loop = []
        for i in range(segments):
            th = math.tau * i / segments
            rad = radius_fn(th)
            loop.append(bm.verts.new((rad * math.cos(th), rad * math.sin(th), z)))
        loops.append(loop)
    count = len(rings)
    for k in range(count):
        la, lb = loops[k], loops[(k + 1) % count]
        mat = rings[k][2]
        for i in range(segments):
            j = (i + 1) % segments
            face = bm.faces.new((la[i], la[j], lb[j], lb[i]))
            face.material_index = mat
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def bm_slab(half, radius, thick):
    """Tray-shaped slab: chamfered rim, recessed deck, glowing seam and core lip."""
    def outer(inset):
        return lambda th: rr_radius(th, half - inset, max(radius - inset, 0.05))

    def circle(r):
        return lambda th: r

    ch = 0.02
    mid = thick / 2
    deck = thick - DECK_DROP
    rings = [
        (circle(HOLE_R), 0.0, HULL),            # underside
        (outer(ch), 0.0, HULL),                 # bottom chamfer
        (outer(0), ch, HULL),                   # lower side wall
        (outer(0), mid - 0.014, GLOW),          # seam of light
        (outer(0), mid + 0.014, HULL),          # upper side wall
        (outer(0), thick - ch, HULL),           # top chamfer
        (outer(ch), thick, HULL),               # rim top
        (outer(RIM_W), thick, HULL),            # rim inner wall
        (outer(RIM_W), deck, DECK),             # deck
        (circle(LIP_R), deck, CHROME),          # lip wall
        (circle(LIP_R), thick, GLOW),           # lip ring of light
        (circle(HOLE_R), thick, HULL),          # core shaft wall
    ]
    return bm_loft(rings)


def add(dst, part, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Merge `part` into `dst` after placing it. Frees `part`."""
    m = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
    bmesh.ops.transform(part, matrix=m, verts=part.verts)
    tmp = bpy.data.meshes.new(PREFIX + "tmp")
    part.to_mesh(tmp)
    part.free()
    dst.from_mesh(tmp)
    bpy.data.meshes.remove(tmp)


def group(parts):
    """Combine placed parts into one bmesh so they can be moved as a unit."""
    bm = bmesh.new()
    for item in parts:
        add(bm, *item) if isinstance(item, tuple) else add(bm, item)
    return bm


def finish(name, bm, materials, collection, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(PREFIX + name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    for mat in materials:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.set_sharp_from_angle(angle=math.radians(35))
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    if parent is not None:
        obj.parent = parent
    return obj


def trace_to(bm, target, z, stop=0.72):
    """Circuit trace from the core lip toward a feature, ending in a pad."""
    tx, ty = target
    length = math.hypot(tx, ty)
    ux, uy = tx / length, ty / length
    start = (ux * (LIP_R + 0.03), uy * (LIP_R + 0.03))
    end = (tx * stop, ty * stop)
    add(bm, bm_strip(start, end, 0.024, 0.006, z))
    add(bm, bm_cyl(0.04, 0.007, seg=14, mat=GLOW), (end[0], end[1], z))


def screen_device(w, d, h, mat_body=HULL):
    """A slab device with an emissive display on its +Z face and UI bars."""
    return group([
        bm_box(w, d, h, bevel=min(h * 0.35, 0.012), mat=mat_body),
        (bm_box(w * 0.88, d * 0.86, 0.004, mat=SCREEN), (0, 0, h)),
        (bm_box(w * 0.46, d * 0.07, 0.003, mat=GLOW), (-w * 0.17, d * 0.26, h + 0.004)),
        (bm_box(w * 0.66, d * 0.05, 0.003, mat=GLOW), (-w * 0.07, d * 0.08, h + 0.004)),
        (bm_box(w * 0.30, d * 0.05, 0.003, mat=GLOW), (-w * 0.25, -d * 0.08, h + 0.004)),
    ])


# ------------------------------------------------------------ layer features
def layer_experience(bm, z):
    # Laptop
    add(bm, bm_box(0.66, 0.44, 0.03, bevel=0.01, mat=CHROME), (-0.98, 0.84, z), (0, 0, 0.35))
    lid = screen_device(0.66, 0.42, 0.022)
    add(bm, lid, (-0.91, 1.045, z + 0.035), (math.radians(105), 0, 0.35))
    # Phone on a stand
    add(bm, bm_box(0.14, 0.1, 0.05, bevel=0.012, mat=CHROME), (1.02, -0.16, z), (0, 0, -0.5))
    add(bm, screen_device(0.27, 0.54, 0.028), (1.0, -0.2, z + 0.06), (math.radians(72), 0, -0.5))
    # Tablet (partner portal) resting at an angle
    add(bm, bm_box(0.2, 0.06, 0.09, bevel=0.012, mat=CHROME), (-0.86, -0.72, z), (0, 0, -0.3))
    add(bm, screen_device(0.62, 0.44, 0.026), (-0.9, -0.93, z + 0.02), (math.radians(24), 0, -0.3))
    # IoT sensor with antenna
    add(bm, bm_cyl(0.15, 0.09, seg=28, mat=CHROME), (1.0, 0.98, z))
    add(bm, bm_torus(0.15, 0.014, seg=32, rseg=6, mat=GLOW), (1.0, 0.98, z + 0.06))
    add(bm, bm_cyl(0.012, 0.3, seg=8, mat=CHROME), (1.0, 0.98, z + 0.09))
    add(bm, bm_ico(0.03, sub=1, mat=GLOW), (1.0, 0.98, z + 0.41))
    # Conversational AI waveform
    add(bm, bm_box(0.56, 0.16, 0.025, bevel=0.008, mat=CHROME), (0.3, -1.18, z))
    for i, h in enumerate((0.08, 0.2, 0.32, 0.16, 0.28, 0.12, 0.07)):
        add(bm, bm_box(0.036, 0.05, h, mat=GLOW), (0.3 + (i - 3) * 0.068, -1.18, z + 0.025))
    for target in ((-0.95, 0.85), (1.0, -0.2), (-0.9, -0.9), (1.0, 0.98), (0.3, -1.18)):
        trace_to(bm, target, z)


def layer_edge(bm, z):
    # API gateway arch
    for sx in (-0.26, 0.26):
        add(bm, bm_box(0.12, 0.12, 0.04, bevel=0.01, mat=CHROME), (sx, -1.2, z))
    add(bm, bm_torus(0.26, 0.036, seg=24, rseg=8, arc=math.pi, mat=CHROME), (0, -1.2, z + 0.02), (math.pi / 2, 0, 0))
    add(bm, bm_torus(0.20, 0.012, seg=24, rseg=6, arc=math.pi, mat=GLOW), (0, -1.2, z + 0.02), (math.pi / 2, 0, 0))
    # WAF perimeter wall with a light cap, open at the gateway
    wall = 1.42
    for side in range(4):
        for k in (-1, 0, 1):
            if side == 3 and k == 0:
                continue
            along = k * 0.86
            pos = [(along, wall), (-wall, along), (wall, along), (along, -wall)][side]
            rot = 0 if side in (0, 3) else math.pi / 2
            add(bm, bm_box(0.62, 0.05, 0.12, bevel=0.008, mat=HULL), (pos[0], pos[1], z), (0, 0, rot))
            add(bm, bm_box(0.54, 0.018, 0.008, mat=GLOW), (pos[0], pos[1], z + 0.12), (0, 0, rot))
    # Identity padlock (SSO)
    add(bm, bm_box(0.26, 0.14, 0.18, bevel=0.02, mat=CHROME), (-0.92, 0.82, z), (0, 0, 0.4))
    add(bm, bm_torus(0.075, 0.022, seg=16, rseg=6, arc=math.pi, mat=CHROME), (-0.92, 0.82, z + 0.17), (math.pi / 2, 0, 0.4))
    add(bm, bm_cyl(0.03, 0.01, seg=12, mat=GLOW), (-0.893, 0.754, z + 0.09), (math.pi / 2, 0, 0.4))
    # OAuth / OIDC tokens
    for (dx, dy, h) in ((0, 0, 0.2), (0.2, 0.06, 0.13), (0.06, -0.2, 0.08)):
        add(bm, bm_cyl(0.095, h, seg=6, mat=CHROME), (0.86 + dx, 0.86 + dy, z))
        add(bm, bm_cyl(0.07, 0.008, seg=6, mat=GLOW), (0.86 + dx, 0.86 + dy, z + h))
    # CDN globe
    add(bm, bm_cyl(0.07, 0.04, seg=16, mat=CHROME), (0.95, -0.82, z))
    add(bm, bm_ico(0.12, sub=2, mat=HULL), (0.95, -0.82, z + 0.16))
    add(bm, bm_torus(0.125, 0.009, seg=28, rseg=5, mat=GLOW), (0.95, -0.82, z + 0.16))
    add(bm, bm_torus(0.125, 0.009, seg=28, rseg=5, mat=GLOW), (0.95, -0.82, z + 0.16), (math.pi / 2, 0, 0.6))
    # Rate-limit gauge
    add(bm, bm_cyl(0.17, 0.045, seg=28, mat=CHROME), (-0.95, -0.82, z))
    add(bm, bm_torus(0.13, 0.01, seg=20, rseg=5, arc=math.pi * 1.3, mat=GLOW), (-0.95, -0.82, z + 0.05), (0, 0, -0.4))
    add(bm, bm_strip((-0.95, -0.82), (-0.86, -0.74), 0.016, 0.01, z + 0.047))
    for target in ((-0.92, 0.82), (0.9, 0.86), (0.95, -0.82), (-0.95, -0.82)):
        trace_to(bm, target, z)


def layer_services(bm, z):
    heights = (0.2, 0.26, 0.15, 0.22, 0.26, 0.17, 0.23, 0.14)
    for i, h in enumerate(heights):
        ang = math.radians(22.5 + 45 * i)
        x, y = 1.08 * math.cos(ang), 1.08 * math.sin(ang)
        add(bm, bm_box(0.3, 0.3, h, bevel=0.022, mat=HULL), (x, y, z), (0, 0, ang))
        add(bm, bm_box(0.18, 0.18, 0.007, mat=GLOW), (x, y, z + h), (0, 0, ang))
        add(bm, bm_box(0.05, 0.14, 0.05, bevel=0.008, mat=CHROME),
            (x * 0.86, y * 0.86, z + 0.03), (0, 0, ang))
        add(bm, bm_strip((0.53 * math.cos(ang), 0.53 * math.sin(ang)),
                         (0.9 * math.cos(ang), 0.9 * math.sin(ang)), 0.022, 0.006, z))
    # MCP tool-servers in the corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            add(bm, bm_cyl(0.09, 0.13, seg=18, mat=CHROME), (sx * 1.3, sy * 1.3, z))
            add(bm, bm_cyl(0.06, 0.008, seg=18, mat=GLOW), (sx * 1.3, sy * 1.3, z + 0.13))
            add(bm, bm_box(0.03, 0.03, 0.05, mat=CHROME), (sx * 1.3 + 0.03, sy * 1.3, z + 0.13))
            add(bm, bm_box(0.03, 0.03, 0.05, mat=CHROME), (sx * 1.3 - 0.03, sy * 1.3, z + 0.13))


def layer_events(bm, z):
    rail_z = z + 0.12
    for y in (-1.14, -0.68, 0.68, 1.14):
        add(bm, bm_rod((-1.42, y, rail_z), (1.42, y, rail_z), 0.034, seg=12, mat=CHROME))
        for x in (-1.45, 1.45):
            add(bm, bm_box(0.22, 0.24, 0.24, bevel=0.02, mat=HULL), (x, y, z))
            add(bm, bm_box(0.012, 0.14, 0.14, mat=GLOW), (x - math.copysign(0.112, x), y, z + 0.05))
        for x in (-0.72, 0.0, 0.72):
            add(bm, bm_box(0.05, 0.1, 0.09, bevel=0.008, mat=HULL), (x, y, z))
    # Event store / CQRS partition blocks either side of the core
    for x in (-1.0, 1.0):
        add(bm, bm_box(0.42, 0.52, 0.07, bevel=0.012, mat=HULL), (x, 0, z))
        for k in (-1, 0, 1):
            add(bm, bm_box(0.3, 0.05, 0.008, mat=GLOW), (x, k * 0.15, z + 0.07))
        add(bm, bm_strip((math.copysign(0.53, x), 0), (math.copysign(0.78, x), 0), 0.024, 0.006, z))


def layer_data(bm, z):
    # Database cylinders
    for (dx, dy, n) in ((0, 0, 3), (0.36, 0.1, 2), (0.1, -0.36, 3)):
        for k in range(n):
            add(bm, bm_cyl(0.16, 0.066, seg=28, mat=CHROME), (-1.12 + dx, 0.9 + dy, z + k * 0.082))
            add(bm, bm_cyl(0.145, 0.016, seg=28, mat=GLOW), (-1.12 + dx, 0.9 + dy, z + k * 0.082 + 0.066))
    # Lakehouse: stepped tables
    for k, (w, d) in enumerate(((0.66, 0.5), (0.54, 0.38), (0.40, 0.26))):
        add(bm, bm_box(w, d, 0.07, bevel=0.012, mat=HULL), (1.0, 0.92, z + k * 0.082), (0, 0, -0.25))
        add(bm, bm_box(w * 0.94, d * 0.9, 0.012, mat=GLOW), (1.0, 0.92, z + k * 0.082 + 0.068), (0, 0, -0.25))
    # Vector database lattice
    step = 0.15
    origin = Vector((1.0 - step, -0.95 - step, z + 0.05))
    nodes = {}
    for i in range(3):
        for j in range(3):
            for k in range(2):
                p = origin + Vector((i * step, j * step, k * step))
                nodes[(i, j, k)] = p
                add(bm, bm_ico(0.034, sub=1, mat=CHROME), p)
    for (i, j, k), p in nodes.items():
        for nxt in ((i + 1, j, k), (i, j + 1, k), (i, j, k + 1)):
            if nxt in nodes:
                add(bm, bm_rod(p, nodes[nxt], 0.008, seg=5, mat=GLOW))
    add(bm, bm_box(0.5, 0.5, 0.03, bevel=0.01, mat=HULL), (1.0, -0.95, z))
    # AI accelerator chip
    add(bm, bm_box(0.54, 0.54, 0.05, bevel=0.012, mat=HULL), (-1.0, -0.95, z), (0, 0, 0.2))
    add(bm, bm_box(0.28, 0.28, 0.03, bevel=0.008, mat=CHROME), (-1.0, -0.95, z + 0.05), (0, 0, 0.2))
    add(bm, bm_box(0.18, 0.18, 0.008, mat=GLOW), (-1.0, -0.95, z + 0.08), (0, 0, 0.2))
    for k in range(-3, 4):
        off = k * 0.066
        for (px, py) in ((off, 0.285), (off, -0.285), (0.285, off), (-0.285, off)):
            c, s = math.cos(0.2), math.sin(0.2)
            add(bm, bm_box(0.022, 0.022, 0.02, mat=CHROME),
                (-1.0 + px * c - py * s, -0.95 + px * s + py * c, z), (0, 0, 0.2))
    # Analytics bars
    add(bm, bm_box(0.5, 0.16, 0.025, bevel=0.008, mat=CHROME), (0, 1.22, z))
    for i, h in enumerate((0.07, 0.13, 0.1, 0.19, 0.25)):
        add(bm, bm_box(0.06, 0.08, h, mat=GLOW), ((i - 2) * 0.09, 1.22, z + 0.025))
    for target in ((-1.0, 0.85), (1.0, 0.92), (1.0, -0.95), (-1.0, -0.95), (0, 1.22)):
        trace_to(bm, target, z)


def layer_platform(bm, z):
    # Orchestrator helm wheel
    add(bm, bm_torus(0.24, 0.032, seg=7, rseg=8, mat=CHROME), (-1.1, 1.0, z + 0.035))
    add(bm, bm_cyl(0.07, 0.07, seg=7, mat=CHROME), (-1.1, 1.0, z))
    add(bm, bm_cyl(0.045, 0.01, seg=7, mat=GLOW), (-1.1, 1.0, z + 0.07))
    for i in range(7):
        a = math.tau * i / 7
        add(bm, bm_strip((-1.1 + 0.06 * math.cos(a), 1.0 + 0.06 * math.sin(a)),
                         (-1.1 + 0.3 * math.cos(a), 1.0 + 0.3 * math.sin(a)), 0.03, 0.035, z + 0.018, mat=CHROME))
    # Server blades with status lights
    for i in range(7):
        x = 0.78 + i * 0.095
        add(bm, bm_box(0.06, 0.62, 0.17, bevel=0.008, mat=HULL), (x, 1.0, z))
        add(bm, bm_box(0.03, 0.03, 0.006, mat=GLOW), (x, 0.76, z + 0.17))
        add(bm, bm_box(0.03, 0.18, 0.006, mat=GLOW), (x, 1.16, z + 0.17))
    # Infrastructure-as-code blocks
    for (dx, dy, h) in ((0, 0, 0.16), (0.2, 0, 0.1), (0, 0.2, 0.1), (0.2, 0.2, 0.05), (-0.2, 0.2, 0.05)):
        add(bm, bm_box(0.17, 0.17, h, bevel=0.014, mat=CHROME if h > 0.12 else HULL),
            (0.98 + dx, -1.1 + dy, z), (0, 0, 0.0))
        add(bm, bm_box(0.1, 0.1, 0.006, mat=GLOW), (0.98 + dx, -1.1 + dy, z + h))
    # GitOps pipeline loop
    add(bm, bm_torus(0.26, 0.02, seg=40, rseg=6, mat=GLOW), (-1.08, -1.0, z + 0.02))
    for i in range(4):
        a = math.tau * i / 4 + 0.5
        add(bm, bm_cyl(0.07, 0.07, seg=16, mat=CHROME), (-1.08 + 0.26 * math.cos(a), -1.0 + 0.26 * math.sin(a), z))
    # Telemetry mast
    add(bm, bm_cyl(0.05, 0.03, seg=14, mat=CHROME), (0, -1.32, z))
    add(bm, bm_cyl(0.014, 0.15, seg=8, mat=CHROME), (0, -1.32, z + 0.03))
    add(bm, bm_ico(0.032, sub=1, mat=GLOW), (0, -1.32, z + 0.2))
    for target in ((-1.1, 1.0), (1.05, 1.0), (1.05, -1.0), (-1.08, -1.0)):
        trace_to(bm, target, z)
    # Cooling fins on every face of the foundation
    for side in range(4):
        rot = side * math.pi / 2
        for k in range(-4, 5):
            off = k * 0.26
            lx, ly = off, BASE_HALF + 0.004
            x = lx * math.cos(rot) - ly * math.sin(rot)
            y = lx * math.sin(rot) + ly * math.cos(rot)
            add(bm, bm_box(0.12, 0.03, 0.07, bevel=0.006, mat=CHROME), (x, y, 0.045), (0, 0, rot))
            add(bm, bm_box(0.12, 0.03, 0.07, bevel=0.006, mat=CHROME), (x, y, BASE_THICK - 0.115), (0, 0, rot))


FEATURES = [layer_experience, layer_edge, layer_services, layer_events, layer_data, layer_platform]


# ---------------------------------------------------------------- scene build
def reset_scene():
    old = bpy.data.scenes.get(SCENE_NAME)
    if old is not None:
        for obj in list(old.collection.all_objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        for coll in list(old.collection.children_recursive):
            bpy.data.collections.remove(coll)
        if len(bpy.data.scenes) > 1:
            bpy.data.scenes.remove(old)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.cameras, bpy.data.lights, bpy.data.worlds):
        for item in list(block):
            if item.name.startswith(PREFIX) and item.users == 0:
                block.remove(item)
    scene = bpy.data.scenes.get(SCENE_NAME) or bpy.data.scenes.new(SCENE_NAME)
    return scene


def build():
    scene = reset_scene()
    model = bpy.data.collections.new(PREFIX + "Model")
    scene.collection.children.link(model)

    shared = [
        make_material("Hull", (0.085, 0.115, 0.165), 0.9, 0.36),
        make_material("Deck", (0.13, 0.175, 0.24), 0.7, 0.5),
        make_material("Chrome", (0.78, 0.84, 0.9), 1.0, 0.2),
        None,  # per-layer glow goes here
        make_material("Screen", (0.02, 0.06, 0.1), 0.3, 0.12, emit=(0.13, 0.55, 0.78), strength=1.6),
        make_material("Gold", (0.93, 0.66, 0.26), 1.0, 0.24),
        make_material("Amber", (0.96, 0.72, 0.29), 0.0, 0.4, emit=(0.961, 0.722, 0.29), strength=6.0),
        make_material("Core", (0.9, 0.97, 1.0), 0.0, 0.4, emit=(0.75, 0.93, 1.0), strength=9.0),
    ]

    root = bpy.data.objects.new("Stack", None)
    root.empty_display_size = 0.3
    model.objects.link(root)

    for index, (name, z, colour) in enumerate(LAYERS):
        glow = make_material(f"Glow_L{index + 1}", colour, 0.0, 0.4, emit=colour, strength=5.0)
        mats = list(shared)
        mats[GLOW] = glow
        pivot = bpy.data.objects.new(name, None)
        pivot.empty_display_size = 0.2
        pivot.location = (0, 0, z)
        pivot.parent = root
        model.objects.link(pivot)

        is_base = index == 5
        half, thick = (BASE_HALF, BASE_THICK) if is_base else (SLAB_HALF, SLAB_THICK)
        bm = bm_slab(half, SLAB_RADIUS, thick)
        deck_z = thick - DECK_DROP
        FEATURES[index](bm, deck_z)
        # Corner lugs that grip the security rails
        for sx in (-1, 1):
            for sy in (-1, 1):
                reach = (BASE_HALF if is_base else SLAB_HALF) - 0.2
                add(bm, bm_box(0.36, 0.09, 0.06, bevel=0.012, mat=CHROME),
                    (sx * (reach + 0.13), sy * (reach + 0.13), thick / 2 - 0.03),
                    (0, 0, math.atan2(sy, sx)))
        finish(f"L{index + 1}_Body", bm, mats, model, parent=pivot)

        if index == 0:  # crown above the experience layer, rides with it
            crown = group([
                bm_cyl(0.17, 0.2, seg=4, mat=CHROME, r2=0.0, base=True),
                (bm_cyl(0.0, 0.2, seg=4, mat=CHROME, r2=0.17, base=True), (0, 0, -0.2)),
                (bm_ico(0.06, sub=1, mat=CORE), (0, 0, 0)),
                (bm_torus(0.27, 0.01, seg=40, rseg=5, mat=GLOW), (0, 0, 0)),
            ])
            finish("Anim_Crown", crown, mats, model, parent=pivot, loc=(0, 0, thick + 0.95))
        if index == 2:  # agent orchestrator orbiting the core
            orb = group([
                bm_ico(0.15, sub=1, mat=CHROME),
                (bm_torus(0.22, 0.01, seg=36, rseg=5, mat=GLOW), (0, 0, 0)),
                (bm_torus(0.22, 0.01, seg=36, rseg=5, mat=GLOW), (0, 0, 0), (math.pi / 2, 0, 0)),
                (bm_torus(0.22, 0.01, seg=36, rseg=5, mat=GLOW), (0, 0, 0), (0, math.pi / 2, 0)),
            ])
            finish("Anim_AgentOrb", orb, mats, model, parent=pivot, loc=(0, 0, deck_z + 0.17))
        if index == 3:  # event packets riding each rail
            for r, y in enumerate((-1.14, -0.68, 0.68, 1.14)):
                beads = bmesh.new()
                for j in range(5):
                    cap = bm_cyl(0.062, 0.15, seg=12, mat=GLOW, base=False)
                    add(beads, cap, (-1.45 + j * 0.58, 0, 0), (0, math.pi / 2, 0))
                finish(f"Anim_Bus_{r + 1}", beads, mats, model, parent=pivot, loc=(0, y, deck_z + 0.12))

    mats = list(shared)
    mats[GLOW] = bpy.data.materials[PREFIX + "Glow_L3"]

    beam_len = STACK_TOP + 1.1
    beam = bm_cyl(0.07, beam_len, seg=20, mat=CORE, base=False)
    finish("Core_Beam", beam, mats, model, parent=root, loc=(0, 0, STACK_MID + 0.25))

    rails = bmesh.new()
    rail_len = STACK_TOP + 0.5
    for sx in (-1, 1):
        for sy in (-1, 1):
            add(rails, bm_cyl(0.02, rail_len, seg=8, mat=AMBER, base=False), (sx * 1.93, sy * 1.93, 0))
            add(rails, bm_cyl(0.045, 0.06, seg=10, mat=GOLD, base=False), (sx * 1.93, sy * 1.93, rail_len / 2))
            add(rails, bm_cyl(0.045, 0.06, seg=10, mat=GOLD, base=False), (sx * 1.93, sy * 1.93, -rail_len / 2))
    finish("Security_Rails", rails, mats, model, parent=root, loc=(0, 0, STACK_MID))

    for name, big, tilt, dashes in (("Anim_Ring_A", 2.95, (math.radians(16), 0, 0), 28),
                                    ("Anim_Ring_B", 3.2, (0, math.radians(-13), 0), 36)):
        ring = bm_torus(big, 0.02, seg=120, rseg=6, mat=GOLD)
        for i in range(dashes):
            if i % 4 == 3:
                continue
            a = math.tau * i / dashes
            add(ring, bm_box(0.2, 0.05, 0.05, bevel=0.01, mat=AMBER, base=False),
                (big * math.cos(a), big * math.sin(a), 0), (0, 0, a + math.pi / 2))
        shield = group([
            bm_cyl(0.13, 0.05, seg=6, mat=GOLD, base=False),
            (bm_cyl(0.085, 0.06, seg=6, mat=AMBER, base=False), (0, 0, 0)),
        ])
        add(ring, shield, (big, 0, 0), (0, math.pi / 2, 0))
        finish(name, ring, mats, model, parent=root, loc=(0, 0, STACK_MID), rot=tilt)

    return scene


scene = build()
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in scene.collection.all_objects if o.type == 'MESH')
result = {"scene": scene.name, "objects": len(scene.collection.all_objects), "triangles": tris}
