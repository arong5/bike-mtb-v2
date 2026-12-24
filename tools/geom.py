"""Single source of truth for the bike's dimensional data.

Everything downstream (the spec of record and the Three.js factory) is generated
from these numbers, so a tuned dimension can never drift between the two.

Derivation, in order, from the reference photograph:
  wheel tyre outer diameter      736.3 mm  (29 x 2.25" assumption)
  wheelbase                     1110.0 mm  (fitted wheel centres)
  BB                            448 mm ahead of the rear axle, 325 mm up
  seat cluster                  320 mm ahead of the rear axle, 725 mm up
  head tube                     67 deg, 110 mm long, top 934 mm up / 870 mm ahead
  front axle / fork             495 mm axle-to-crown, 45 mm rake -> 1110 mm wheelbase
The head tube is *derived* from the fork rather than read off the pixels: the
photo's front end is compressed, and reading it directly produced a 55 deg head
angle that no bicycle has. These numbers keep the measured wheelbase, wheel size,
BB and seat cluster while landing a 67 deg head tube, 609 mm stack, 422 mm reach.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# ------------------------------------------------------------------ primitives
TYRE_OUTER_R = 368.15
TYRE_SECTION_W = 57.0
RIM_BEAD_R = 305.0
RIM_OUTER_R = 312.0
RIM_DEPTH = 15.0
RIM_W_OUTER = 30.0
RIM_W_INNER = 24.0

WHEELBASE = 1110.0
REAR_AXLE = (0.0, TYRE_OUTER_R, 0.0)
FRONT_AXLE = (0.0, TYRE_OUTER_R, WHEELBASE)

BB = (0.0, 325.0, 448.0)
SEAT_CLUSTER = (0.0, 738.0, 302.0)          # top tube / seatstay junction
SEAT_TUBE_TOP = (0.0, 754.0, 296.0)          # where the post enters the frame
HEAD_TOP = (0.0, 934.0, 870.0)
HEAD_BOTTOM = (0.0, 833.0, 913.0)
HEAD_TUBE_LEN = 110.0
HEAD_ANGLE_DEG = 67.0
FORK_RAKE = 45.0
FORK_A2C = 495.0
CROWN = (0.0, 820.0, 918.0)                  # crown centre on the steering axis
LEG_TOP = (0.0, 806.0, 947.0)                # fork leg axis, above the crown
LEG_BOTTOM = (0.0, TYRE_OUTER_R, WHEELBASE)  # leg axis meets the axle

# cockpit
STEM_CLAMP_Y = 980.0
BAR_Y = 976.0
BAR_Z = 934.0
BAR_WIDTH = 760.0
BAR_CLAMP_R = 15.9
GRIP_LEN = 135.0
GRIP_R = 15.5

# saddle
SADDLE_TOP_Y = 984.0
SADDLE_LEN = 268.0
SADDLE_W = 142.0
SADDLE_Z = 258.0
SEATPOST_R = 15.9

# drivetrain
CRANK_Q = 168.0
CRANK_ARM_LEN = 175.0
CHAINRING_TEETH = 34
CHAINRING_R = 68.5
CASSETTE_TEETH = [11, 13, 15, 17, 19, 21, 24, 28, 32, 36, 42]
COG_PITCH = 4.0
CASSETTE_INNER_X = -34.0

# wheels / hubs
SPOKE_COUNT = 32
FRONT_HUB_W = 110.0
REAR_HUB_W = 148.0
FRONT_ROTOR_R = 90.0   # 180 mm
REAR_ROTOR_R = 80.0    # 160 mm

# lateral layout
CHAINSTAY_X_BB = 34.0
CHAINSTAY_X_AXLE = 62.0
SEATSTAY_X_TOP = 22.0
SEATSTAY_X_AXLE = 62.0
FORK_LEG_X = 47.0
BB_SHELL_W = 73.0

# ------------------------------------------------------------------ helpers
def subtract(a, b):
    return tuple(x - y for x, y in zip(a, b))


def length(v):
    return math.sqrt(sum(c * c for c in v))


def unit(v):
    n = length(v) or 1.0
    return tuple(c / n for c in v)


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


def scale(v, k):
    return tuple(c * k for c in v)


def lerp(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def along(start, end, t):
    return lerp(start, end, t)


# derived junction points used by the factory
GEOM = {
    "units": "mm",
    "wheel": {
        "tyreOuterR": TYRE_OUTER_R,
        "tyreSectionW": TYRE_SECTION_W,
        "rimBeadR": RIM_BEAD_R,
        "rimOuterR": RIM_OUTER_R,
        "rimDepth": RIM_DEPTH,
        "rimWidthOuter": RIM_W_OUTER,
        "rimWidthInner": RIM_W_INNER,
        "spokeCount": SPOKE_COUNT,
        "frontHubWidth": FRONT_HUB_W,
        "rearHubWidth": REAR_HUB_W,
        "frontRotorR": FRONT_ROTOR_R,
        "rearRotorR": REAR_ROTOR_R,
    },
    "rearAxle": REAR_AXLE,
    "frontAxle": FRONT_AXLE,
    "bb": BB,
    "seatCluster": SEAT_CLUSTER,
    "seatTubeTop": SEAT_TUBE_TOP,
    "headTop": HEAD_TOP,
    "headBottom": HEAD_BOTTOM,
    "headTubeLength": HEAD_TUBE_LEN,
    "headAngleDeg": HEAD_ANGLE_DEG,
    "forkRake": FORK_RAKE,
    "forkA2C": FORK_A2C,
    "crown": CROWN,
    "legTop": LEG_TOP,
    "legBottom": LEG_BOTTOM,
    "wheelbase": WHEELBASE,
    "stack": HEAD_TOP[1] - BB[1],
    "reach": HEAD_TOP[2] - BB[2],
    "chainstay": length(subtract(REAR_AXLE, BB)),
    "seatAngleDeg": math.degrees(
        math.atan2(SEAT_CLUSTER[1] - BB[1], BB[2] - SEAT_CLUSTER[2])
    ),
    "topTubeFront": (0.0, 866.0, 895.0),
    "downTubeFront": (0.0, 860.0, 892.0),
    "cockpit": {
        "stemClampY": STEM_CLAMP_Y,
        "barY": BAR_Y,
        "barZ": BAR_Z,
        "barWidth": BAR_WIDTH,
        "barClampR": BAR_CLAMP_R,
        "gripLen": GRIP_LEN,
        "gripR": GRIP_R,
    },
    "saddle": {
        "topY": SADDLE_TOP_Y,
        "length": SADDLE_LEN,
        "width": SADDLE_W,
        "z": SADDLE_Z,
        "postR": SEATPOST_R,
    },
    "drivetrain": {
        "crankQ": CRANK_Q,
        "crankArmLen": CRANK_ARM_LEN,
        "chainringTeeth": CHAINRING_TEETH,
        "chainringR": CHAINRING_R,
        "cassetteTeeth": CASSETTE_TEETH,
        "cogPitch": COG_PITCH,
        "cassetteInnerX": CASSETTE_INNER_X,
    },
    "frame": {
        "chainstayXBB": CHAINSTAY_X_BB,
        "chainstayXAxle": CHAINSTAY_X_AXLE,
        "seatstayXTop": SEATSTAY_X_TOP,
        "seatstayXAxle": SEATSTAY_X_AXLE,
        "forkLegX": FORK_LEG_X,
        "bbShellWidth": BB_SHELL_W,
    },
}

PARAMS_JS = "window.BIKE = window.BIKE || {};\nwindow.BIKE.PARAMS = " + json.dumps(
    GEOM, indent=2
) + ";\n"


def write_params() -> Path:
    out = ROOT / "src" / "lib" / "params.js"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        "/* GENERATED by tools/geom.py — do not edit by hand. */\n" + PARAMS_JS,
        encoding="utf-8",
    )
    return out


if __name__ == "__main__":
    p = write_params()
    print(p)
    print(json.dumps({k: GEOM[k] for k in ("chainstay", "seatAngleDeg", "stack", "reach")}, indent=1))
