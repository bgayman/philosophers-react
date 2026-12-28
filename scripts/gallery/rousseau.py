"""Jean-Jacques Rousseau in white marble. Dimensions are in millimetres."""

from math import cos, sin, sqrt

import bpy
import clay as c
import numpy as np
from faces import masks
from mathutils import Vector

COVER = 0
VIEWS = {
    "cover": (19, 9, 13.84, (0, -0.18, 5.8)),
    "front": (0, 4, 13.38, (0, -0.18, 5.8)),
    "profile": (85, 6, 13.38, (0, -0.18, 5.8)),
    "reverse": (145, 12, 13.38, (0, -0.18, 5.8)),
    "face": (-26, 7, 9.27, (0, -0.24, 7.79)),
    "detail": (12, 14, 8.6, (0, -0.38, 2.64)),
}
STONE = "White marble"
HEIGHT = 292
CHIN = 103
AXIS_Y = -7


def portrait(mm):
    # Generate just the neutral sculpture. The expression rig belongs to the filter.
    existing = set(c.scene.collection.objects)
    masks.rousseau(in_the_round=True)
    parts = [ob for ob in c.scene.collection.objects if ob not in existing]
    head = c.scene.collection.objects["face"]
    del head["metresPerUnit"], head["fitScale"]
    layer = c.layer("01   •   Portrait")
    for ob in parts:
        c.scene.collection.objects.unlink(ob)
        layer.objects.link(ob)
        bpy.context.view_layer.objects.active = ob
        # Give the broad face more sample points for shadows under the raised features.
        if ob == head:
            ob.modifiers["Round"].levels = 3
        elif not ob.name.startswith(("hairtop", "ear", "nostril", "wrinkle")):
            ob.modifiers["Round"].levels = 2
        bpy.ops.object.modifier_apply(modifier="Round")
        ob.data.materials.clear()
        ob.data.materials.append(c.paint(STONE))
        ob.data.name = ob.name
        ob.parent = c.root

    # Fit the span from the chin to the highest lock without stretching the face.
    heights = [v.co.z + ob.location.z for ob in parts for v in ob.data.vertices]
    factor = (HEIGHT - CHIN) / (max(heights) - min(heights))
    center = Vector((0, AXIS_Y - factor * head.location.y, CHIN - min(heights) * factor))
    scale = c.S(mm * factor)
    for ob in parts:
        ob.data.transform(scale)
        ob.location = (ob.location * factor + center) * mm


def pedestal(basis):
    c.layer("03   •   Turned socle")
    # Lower bead, scotia, fillet and supporting bell of the original foot.
    with c.Part("Socle", mx=basis) as foot:
        foot.turn(
            STONE,
            (0, 0, 0),
            [
                (17.8, 0),
                (18.9, 0.23),
                (19.6, 0.84),
                (19.9, 1.66),
                (19.9, 3.86),
                (19.6, 4.78),
                (18.9, 5.42),
                (17.7, 5.78),
                (14.1, 6.08),
                (11.5, 6.56),
                (10.4, 7.19),
                (10.0, 7.98),
                (10.4, 8.68),
                (11.9, 9.56),
                (13.71, 10.29),
                (14.79, 11.26),
                (15.2, 12.51),
                (14.79, 13.70),
                (13.81, 14.51),
                (11.12, 15.34),
                (10.08, 16.12),
                (10.0, 17.05),
                (10.7, 17.91),
                (12.8, 18.67),
                (16.5, 19.05),
                (20.9, 19.81),
                (23.42, 20.91),
                (25.28, 22.75),
                (26.7, 25.17),
                (28.24, 29.48),
                (29.63, 33.02),
                (30.25, 35.65),
                (29.69, 37.4),
            ],
            n=80,
        )


def tailoring(basis, shoulders):
    # Lay the coat edges and falling ends of the cravat on the same oval as the chest.
    heights, widths, depths = shoulders.T

    def panel(piece, rows, side=1, fold=0):
        rings = []
        for z, left, right, relief in c.spline(rows, 3):
            rx = np.interp(z, heights, widths)
            ry = np.interp(z, heights, depths)
            ring = []
            for u, v in c.circle(40, 0.52):
                x = c.mix(left, right, 0.5 + 0.5 * u)
                y = -ry * sqrt(1 - (x / rx) ** 2)
                pleat = fold * (1 - u**2) * sin(4 * u + z * 0.062)
                ring.append((x * side, y - relief * (0.31 + 0.69 * v + pleat), z))
            rings.append(ring)
        piece.grid(STONE, rings)

    with c.Part("Coat facings", mx=basis) as coat:
        for side in (-1, 1):
            panel(
                coat,
                [
                    (36.2, 23.8, 35, 0.3),
                    (37.7, 21.3, 39.5, 2.5),
                    (41, 20.2, 40.5, 3.8),
                    (50, 19.1, 42.5, 5.1),
                    (60, 18.8, 43.3, 5.8),
                    (70, 19.8, 41.5, 6.7),
                    (76, 20.9, 37.8, 7.3),
                    (80, 22.7, 34, 8.5),
                    (82.2, 24.9, 31.6, 8.4),
                    (83.6, 26.8, 29.4, 6.8),
                ],
                side,
            )
            for y, z, angle in [(59.55, 48, -0.33), (52.25, 64.4, -0.58)]:
                coat.ball(STONE, (side * 30, -y, z), (3.8, 2.5, 3.8), n=24, rot=c.Z(0.26 * side) @ c.X(angle))
    with c.Part("Cravat", mx=basis) as cloth:
        panel(
            cloth,
            [
                (43.5, -6, 5, 1),
                (44.1, -11.8, 11.9, 4.5),
                (45.8, -13.8, 13.8, 5.9),
                (51, -14.7, 14.9, 7.6),
                (63, -14.6, 15.5, 8.2),
                (72, -14.4, 16.7, 8.7),
                (77, -15, 15.8, 7.9),
                (81.3, -14.8, 14.9, 6.7),
                (83, -11, 11, 3.5),
            ],
            fold=0.119,
        )
        panel(
            cloth,
            [
                (54, -7.4, 4, 5.3),
                (55.3, -12.5, 7.9, 9.0),
                (57, -13.6, 11.2, 10.1),
                (61, -14.2, 14.1, 11.3),
                (68, -14.2, 14.7, 11.9),
                (72, -13.8, 15.3, 11.9),
                (78, -13, 14.5, 10.5),
                (82, -12, 12.6, 7.8),
                (85, -9.5, 10.6, 4.4),
            ],
            fold=0.135,
        )


def clothing(basis):
    c.layer("02   •   Coat and cravat")
    with c.Part("Neck", mx=basis) as neck:
        neck.loft(
            STONE,
            [
                (z, r, r * 0.96)
                for z, r in [
                    (68, 30.6),
                    (74, 29.9),
                    (79, 28.7),
                    (84, 27.95),
                    (89, 27.52),
                    (94, 27.63),
                    (99, 28.15),
                    (104, 28.8),
                    (109, 29.8),
                    (114, 30.9),
                ]
            ],
            n=64,
        )
    # Gradually taper a domed coat into the neck, rounding over the hem.
    shoulders = c.spline(
        [
            (37.5, 92, 58.9),
            (41, 91.74, 58.6),
            (46, 90.4, 57.82),
            (51, 88.4, 56.62),
            (56, 85.1, 54.35),
            (61, 80.74, 51.37),
            (66, 74.9, 47.9),
            (71, 67.35, 43.89),
            (76, 57.26, 38.57),
            (80, 46.97, 33.64),
            (83, 37.51, 28.58),
            (84.7, 28, 24.76),
            (85, 23, 21),
        ],
        2,
    )
    with c.Part("Shoulders", mx=basis) as coat:
        hem = [(35, 75, 50), (35, 89, 56), (35.35, 90.75, 57.7), (36.12, 91.53, 58.35)]
        coat.loft(STONE, [*hem, *shoulders], n=96)
    tailoring(basis, shoulders)

    with c.Part("Neckcloth", mx=basis) as stock:
        rings = []
        for z, r, drop in c.spline(
            [
                (76, 29, 5),
                (79, 34, 5),
                (82, 35.8, 5),
                (84.5, 36.7, 5.4),
                (86.6, 36.8, 5.6),
                (88, 36.05, 5.6),
                (89, 34.53, 5.24),
                (91.8, 34.65, 4.26),
                (93.4, 34.12, 3.6),
                (94.7, 32.35, 3.28),
                (94.4, 26, 3.25),
            ],
            2,
        ):
            rings.append(
                [(r * sin(a), -0.981 * r * cos(a), z - drop * cos(a) + 0.6 * sin(a)) for a in masks.angles(72)]
            )
        stock.grid(STONE, rings)


def build(args):
    c.dye(STONE, "E8E8E7", "silk")
    mm = 0.001 / c.scale_m
    basis = c.T((0, AXIS_Y * mm, 0)) @ c.S(mm)
    portrait(mm)
    clothing(basis)
    pedestal(basis)
