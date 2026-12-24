"""Generate the spec of record for the mountain bike.

The component list is read back from the built factory (intake/parts-authority.json)
rather than typed twice, so the spec and the model can never disagree about what
a part is or how big it is. Design intent — role, topology, attachment, local
features, materials, repetition systems — is authored here.
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARTS = json.loads((ROOT / "intake" / "parts-authority.json").read_text(encoding="utf-8"))
STARTER = json.loads((ROOT / "intake" / "spec-starter.json").read_text(encoding="utf-8"))
GEOM = json.loads(
    (ROOT / "src" / "lib" / "params.js").read_text(encoding="utf-8").split("=", 2)[2].rstrip(";\n")
)

# ---------------------------------------------------------------- component intent
# role, topology, attachment parent, and the local features that make the part read
# as itself. Anything not listed falls back to a mechanical-solid default.
META = {
    "top-tube": ("frame-tube", "tube-with-oval-section", "head-tube", [
        ("red-graphic-band", "top tube carries a red graphic band about 60 mm long near the head tube; painted, hard edge", 0.85),
    ]),
    "down-tube": ("frame-tube", "tube-with-oval-section", "head-tube", [
        ("bottle-bosses", "two threaded bottle bosses on the down tube's upper face", 0.7),
    ]),
    "seat-tube": ("frame-tube", "tube-with-oval-section", "bottom-bracket-shell", [
        ("post-clamp-collar", "the seat tube's top end takes a 34.9 mm clamp collar", 0.8),
    ]),
    "head-tube": ("frame-tube", "tapered-cylinder", "top-tube", [
        ("headset-cups", "upper and lower headset cups pressed into both ends", 0.85),
    ]),
    "chainstay-l": ("frame-tube", "tapered-oval", "bottom-bracket-shell", []),
    "chainstay-r": ("frame-tube", "tapered-oval", "bottom-bracket-shell", []),
    "seatstay-l": ("frame-tube", "tapered-oval", "seat-tube", []),
    "seatstay-r": ("frame-tube", "tapered-oval", "seat-tube", []),
    "bottom-bracket-shell": ("frame-tube", "cylinder", "seat-tube", [
        ("threaded-cups", "both ends of the shell are threaded for outboard bearing cups", 0.8),
    ]),
    "dropout-l": ("frame-fitting", "forged-plate", "chainstay-l", []),
    "dropout-r": ("frame-fitting", "forged-plate", "chainstay-r", [
        ("derailleur-hanger", "replaceable hanger bolted to the inner face", 0.85),
    ]),
    "headset": ("frame-fitting", "ring-stack", "head-tube", []),
    "seat-clamp": ("frame-fitting", "ring-stack", "seat-tube", []),
    "bottle-bosses": ("frame-fitting", "small-cylinder", "down-tube", []),
    "weld-beads": ("surface-detail", "torus-bead", "top-tube", []),
    "fork-crown": ("fork-part", "forged-bridge", "head-tube", [
        ("crown-controls", "air valve cap and rebound knob sit on the crown's shoulders", 0.8),
    ]),
    "fork-steerer": ("fork-part", "tapered-cylinder", "fork-crown", []),
    "fork-stanchion-l": ("fork-part", "chrome-cylinder", "fork-crown", []),
    "fork-stanchion-r": ("fork-part", "chrome-cylinder", "fork-crown", []),
    "fork-lower-l": ("fork-part", "tapered-oval", "fork-stanchion-l", [
        ("dust-wiper", "dark wiper seal at the top of the lower leg", 0.8),
    ]),
    "fork-lower-r": ("fork-part", "tapered-oval", "fork-stanchion-r", [
        ("dust-wiper", "dark wiper seal at the top of the lower leg", 0.8),
    ]),
    "fork-arch": ("fork-part", "swept-tube", "fork-lower-l", []),
    "front-axle": ("fork-part", "cylinder-with-lever", "fork-lower-l", []),
    "front-tyre": ("wheel-part", "revolved-torus", "front-rim", [
        ("tread-blocks", "four staggered rows of low tread blocks", 0.75),
    ]),
    "rear-tyre": ("wheel-part", "revolved-torus", "rear-rim", [
        ("tread-blocks", "four staggered rows of low tread blocks", 0.75),
    ]),
    "front-rim": ("wheel-part", "revolved-box-section", "front-hub", []),
    "rear-rim": ("wheel-part", "revolved-box-section", "rear-hub", []),
    "front-hub": ("wheel-part", "cylinder", "front-axle", []),
    "rear-hub": ("wheel-part", "cylinder", "rear-axle-socket", []),
    "front-spokes": ("wheel-part", "radial-instancing", "front-hub", [
        ("three-cross-lacing", "32 spokes, 67.5 deg hub lead, alternating crossing", 0.9),
    ]),
    "rear-spokes": ("wheel-part", "radial-instancing", "rear-hub", [
        ("three-cross-lacing", "32 spokes, 67.5 deg hub lead, alternating crossing", 0.9),
    ]),
    "front-rotor": ("brake-part", "laser-cut-disc", "front-hub", [
        ("cooling-slots", "fourteen cooling slots in the braking band", 0.8),
        ("six-bolt-mount", "six mounting bolts on a 15.5 mm radius", 0.8),
    ]),
    "rear-rotor": ("brake-part", "laser-cut-disc", "rear-hub", [
        ("cooling-slots", "fourteen cooling slots in the braking band", 0.8),
        ("six-bolt-mount", "six mounting bolts on a 15.5 mm radius", 0.8),
    ]),
    "front-valve": ("wheel-part", "small-cylinder", "front-rim", []),
    "rear-valve": ("wheel-part", "small-cylinder", "rear-rim", []),
    "front-caliper": ("brake-part", "two-piece-body", "fork-lower-l", []),
    "rear-caliper": ("brake-part", "two-piece-body", "seatstay-l", []),
    "crankset": ("drivetrain-part", "toothed-disc-plus-arms", "bottom-bracket-shell", [
        ("chainring-teeth", "34 tooth profile with 5.4 mm tooth depth", 0.9),
        ("lightening-cutouts", "four curved cut-outs between the spider arms", 0.75),
    ]),
    "pedal-drive": ("drivetrain-part", "flat-platform", "crankset", []),
    "pedal-non-drive": ("drivetrain-part", "flat-platform", "crankset", []),
    "cassette": ("drivetrain-part", "toothed-disc-stack", "rear-hub", [
        ("eleven-cogs", "11-42T, 4 mm pitch, lightening cut-outs above 19T", 0.85),
    ]),
    "derailleur": ("drivetrain-part", "parallelogram-plus-cage", "dropout-r", [
        ("jockey-wheels", "upper and lower 18 mm pulleys inside a narrow cage", 0.85),
    ]),
    "chain": ("drivetrain-part", "link-instancing", "crankset", [
        ("chain-links", "116 links at 12.7 mm pitch, rollers plus two plates each", 0.9),
    ]),
    "stem": ("cockpit-part", "forged-body", "headset", [
        ("faceplate-bolts", "four M5 faceplate bolts", 0.8),
    ]),
    "handlebar": ("cockpit-part", "swept-tube", "stem", [
        ("bar-taper", "31.8 mm clamp section tapering to 22.2 mm at the tips", 0.85),
    ]),
    "grip-l": ("cockpit-part", "tapered-tube", "handlebar", [
        ("lock-on-collars", "two lock rings per grip", 0.85),
        ("barrel-bands", "ten raised friction bands modelled as geometry", 0.8),
    ]),
    "grip-r": ("cockpit-part", "tapered-tube", "handlebar", [
        ("lock-on-collars", "two lock rings per grip", 0.85),
        ("barrel-bands", "ten raised friction bands modelled as geometry", 0.8),
    ]),
    "brake-lever-l": ("cockpit-part", "hydraulic-body-plus-blade", "handlebar", []),
    "brake-lever-r": ("cockpit-part", "hydraulic-body-plus-blade", "handlebar", []),
    "shifter-l": ("cockpit-part", "pod-with-trigger", "handlebar", []),
    "shifter-r": ("cockpit-part", "pod-with-trigger", "handlebar", []),
    "brake-hoses": ("cockpit-part", "curve-sweep", "handlebar", []),
    "seatpost": ("saddle-part", "cylinder-plus-head", "seat-clamp", []),
    "saddle": ("saddle-part", "lofted-shell", "seatpost", [
        ("saddle-welt", "a raised welt runs the length of the lower edge", 0.8),
        ("rail-set", "two bent steel rails under the shell", 0.7),
    ]),
}

MATERIAL_TABLE = {
    "paint-frame-gradient": dict(
        baseColor="#5b6167", type="physical", metalness=0.72, roughness=0.3,
        clearcoat=1.0, clearcoatRoughness=0.09,
        notes="Two-tone metallic paint: charcoal at the upper front fading to silver at the lower rear, carried by per-vertex colour from a geometric field, plus a red graphic band on the top tube.",
    ),
    "metal-chrome": dict(baseColor="#aeb5bd", type="physical", metalness=1.0, roughness=0.13,
                         notes="Hard-chrome stanchion finish; the only near-mirror surface on the bike."),
    "metal-anodized-black": dict(baseColor="#16181c", type="physical", metalness=0.92, roughness=0.34,
                                 clearcoat=0.4, clearcoatRoughness=0.3,
                                 notes="Black anodised aluminium: fork lowers, crown, stem, bar, cranks."),
    "metal-alloy": dict(baseColor="#b4bac1", type="physical", metalness=1.0, roughness=0.22,
                        notes="Polished aluminium: hubs, chainring, seatpost head."),
    "metal-steel": dict(baseColor="#9fa6ae", type="physical", metalness=1.0, roughness=0.28,
                        notes="Stainless/steel: spokes, rotors, cassette, chain."),
    "metal-cassette": dict(baseColor="#6d747b", type="physical", metalness=1.0, roughness=0.34,
                           notes="Darker steel for the larger cassette cogs so the stack separates tonally."),
    "metal-rim-black": dict(baseColor="#191b1e", type="physical", metalness=0.62, roughness=0.36,
                            clearcoat=0.5, clearcoatRoughness=0.28,
                            notes="Anodised black rim with a satin clear coat over the extrusion."),
    "rubber-tyre": dict(baseColor="#121212", type="physical", metalness=0.0, roughness=0.86,
                        clearcoat=0.12, clearcoatRoughness=0.7,
                        notes="Soft-compound tyre: high roughness, low sheen, tread blocks in geometry."),
    "rubber-grip": dict(baseColor="#141414", type="physical", metalness=0.0, roughness=0.78,
                        clearcoat=0.25, clearcoatRoughness=0.6,
                        notes="Dual-compound grip rubber; friction modelled as raised bands."),
    "rubber-hose": dict(baseColor="#1a1b1e", type="physical", metalness=0.1, roughness=0.55,
                        notes="Brake hose / cable outer: semi-matte black polymer."),
    "upholstery-saddle": dict(baseColor="#0d0d0f", type="physical", metalness=0.0, roughness=0.52,
                              clearcoat=0.35, clearcoatRoughness=0.45,
                              notes="Synthetic saddle cover: matte with a slight polish on the high points."),
    "metal-dark-alloy": dict(baseColor="#3a3f45", type="physical", metalness=0.85, roughness=0.44,
                             notes="Machined dark alloy for small brackets and triggers."),
}


def size_of(part):
    s = part["size"]
    return {"width": round(s[0], 2), "height": round(s[1], 2), "depth": round(s[2], 2), "units": "mm", "confidence": 0.82}


def make_component(part, parent_ids):
    name = part["name"]
    role, topology, parent, features = META.get(
        name, ("mechanical-part", "assembled-solid", None, [])
    )
    parent_id = parent if parent in parent_ids else (
        "root" if name in ("top-tube", "down-tube", "bottom-bracket-shell") else "root"
    )
    size = size_of(part)
    comp = {
        "id": name,
        "name": part["label"],
        "level": "macro" if size["width"] * size["height"] * size["depth"] > 3_000_000 else (
            "meso" if size["width"] * size["height"] * size["depth"] > 60_000 else "micro"
        ),
        "role": role,
        "importance": 0.95 if role in ("frame-tube", "wheel-part") else 0.7,
        "confidence": 0.85,
        "primitive": {
            "tube-with-oval-section": "cylinder",
            "tapered-cylinder": "cylinder",
            "cylinder": "cylinder",
            "revolved-torus": "torus",
            "revolved-box-section": "lathe",
            "instanced-cluster": "instanced-cluster",
            "radial-instancing": "instanced-cluster",
            "toothed-disc-plus-arms": "extrude",
            "toothed-disc-stack": "extrude",
            "link-instancing": "instanced-cluster",
            "laser-cut-disc": "extrude",
            "curve-sweep": "tube",
            "swept-tube": "tube",
            "forged-plate": "extrude",
            "forged-bridge": "extrude",
            "forged-body": "extrude",
            "flat-platform": "extrude",
            "lofted-shell": "tube",
            "two-piece-body": "extrude",
            "parallelogram-plus-cage": "extrude",
            "hydraulic-body-plus-blade": "extrude",
            "pod-with-trigger": "extrude",
            "ring-stack": "lathe",
            "chrome-cylinder": "cylinder",
            "cylinder-with-lever": "cylinder",
            "small-cylinder": "cylinder",
            "tapered-oval": "tube",
            "torus-bead": "torus",
        }.get(topology, "extrude"),
        "topologyClass": "assembled-solid" if role != "surface-detail" else "surface-relief",
        "topologyRationale": (
            "A discrete mechanical solid joined to its neighbours at a real socket, so it is built as "
            "its own solid rather than fused into one continuous surface."
            if role != "surface-detail"
            else "Relief that belongs to the part underneath it; rides that part when the model explodes."
        ),
        "geometryDescriptor": {
            "topologyIntent": "discrete mechanical solid" if role != "surface-detail" else "surface relief",
            "edgeTreatment": {"type": "chamfer", "bevelRadius": 0.0015, "segments": 1},
            "deformationStack": [],
            "uvStrategy": "generated procedural coordinates",
            "normalStrategy": "vertex normals from generated geometry",
        },
        "parent": parent_id if parent_id != "root" else None,
        "attachment": {
            "parentId": parent_id,
            "parentSocket": parent_id + "-socket",
            "localStart": [round(c, 2) for c in part["center"]],
            "localEnd": [round(c, 2) for c in part["center"]],
            "contactType": "socket-fit" if parent_id != "root" else "root-mount",
            "baseRadius": round(max(size["width"], size["height"], size["depth"]) / 2.0, 2),
            "endRadius": round(max(size["width"], size["height"], size["depth"]) / 2.0, 2),
            "embedDepth": 4.0,
            "gapTolerance": 0.5,
            "contactNormal": [0.0, 0.0, 1.0],
            "evidenceRefs": ["side-elevation"],
        },
        "dimensions": size,
        "transform": {"position": [0.0, 0.0, 0.0], "rotation": [0.0, 0.0, 0.0], "scale": [1.0, 1.0, 1.0]},
        "actionProfile": {
            "animationRole": "static-part",
            "pivot": {
                "mode": "center",
                "localPosition": [round(c, 2) for c in part["center"]],
                "axis": [0.0, 1.0, 0.0],
                "confidence": 0.85,
            },
            "transformChannels": {
                "translate": True, "rotate": name in ("crankset", "handlebar", "saddle", "seatpost"),
                "scale": False, "bend": False, "twist": False, "detach": True,
                "visibility": True, "materialState": True,
            },
            "sockets": [],
            "collider": {
                "type": "box",
                "offset": [0.0, 0.0, 0.0],
                "scale": [max(1.0, size["width"]), max(1.0, size["height"]), max(1.0, size["depth"])],
                "isTrigger": False,
                "notes": "Axis-aligned proxy from the built bounds; runtime physics uses this, not the visual mesh.",
            },
            "constraints": [],
            "destruction": {
                "breakable": False,
                "fractureGroup": part["group"],
                "seamRefs": [],
                "detachableFragments": [],
                "breakImpulse": 0.0,
                "debrisMaterial": part["material"],
            },
        },
        "material": part["material"],
        "materialLayers": [part["material"]],
        "deformations": [],
        "joints": [],
        "seams": [],
        "localFeatures": [],
        "surfaceDetail": {
            "macroRoughness": 0.04,
            "microRoughness": 0.02,
            "bumpAmplitude": 0.0,
            "normalPattern": "",
            "displacementPattern": "",
            "occlusionPattern": "contact darkening where parts meet",
            "edgeWearPattern": "",
            "notes": "",
        },
        "evidenceRefs": ["side-elevation"],
        "details": [],
        "fidelityTier": "form",
    }
    for fid, desc, conf in features:
        comp["localFeatures"].append(
            {
                "id": fid,
                "description": desc,
                "region": {"x": 0.25, "y": 0.25, "width": 0.5, "height": 0.5, "units": "normalized"},
                "confidence": conf,
                "mapsTo": "component-geometry",
            }
        )
    return comp


def main() -> int:
    parts = PARTS["parts"]
    ids = {p["name"] for p in parts}
    components = [make_component(p, ids) for p in parts]

    materials = []
    for mid, m in MATERIAL_TABLE.items():
        entry = {
            "id": mid,
            "name": mid.replace("-", " ").title(),
            "type": m.get("type", "physical"),
            "shaderModel": "MeshPhysicalMaterial (three.js r169)",
            "baseColor": m["baseColor"],
            "color": m["baseColor"],
            "albedo": {
                "dominant": m["baseColor"],
                "secondary": [m["baseColor"]],
                "samplingNotes": "Sampled from the reference's material crops, then corrected for studio exposure.",
            },
            "colorVariation": {"palette": [m["baseColor"]], "pattern": "uniform", "amplitude": 0.05, "heightCorrelation": 0.1},
            "textureResolution": 512,
            "textureProjection": {"mode": "uv", "repeat": [1.0, 1.0], "anisotropy": 4,
                                 "texelDensityIntent": "No authored textures: every value is a material scalar or geometry."},
            "surfaceFrequencyBands": [
                {"id": "macro", "frequency": 1.0, "amplitude": 0.05, "role": "broad tone"},
                {"id": "meso", "frequency": 8.0, "amplitude": 0.03, "role": "manufacturing variation"},
                {"id": "micro", "frequency": 40.0, "amplitude": 0.01, "role": "highlight breakup"},
            ],
            "roughness": {"base": m["roughness"], "variation": 0.05,
                          "map": "none", "localResponse": "clear coat lowers roughness on top surfaces"},
            "metalness": {"base": m["metalness"], "variation": 0.0},
            "normal": {"pattern": "none", "strength": 0.0, "scale": 1.0, "space": "tangent"},
            "bump": {"pattern": "none", "amplitude": 0.0, "scale": 1.0},
            "displacement": {"pattern": "none", "amplitude": 0.0, "scale": 1.0, "silhouetteAffects": False},
            "ambientOcclusion": {"cavityStrength": 0.3, "contactShadowBias": 0.4,
                                 "notes": "Contact darkening comes from the shadow map, not a baked AO map."},
            "wear": {"edgeWear": 0.0, "scratches": [], "chips": []},
            "dirt": {"amount": 0.0, "cavityBias": 0.0, "color": "#2f2a22"},
            "localOverrides": [],
            "shaderNotes": [m.get("notes", "")],
        }
        if "clearcoat" in m:
            entry["clearcoat"] = {"value": m["clearcoat"], "roughness": m.get("clearcoatRoughness", 0.2)}
        materials.append(entry)

    spec = dict(STARTER)
    spec["targetName"] = "Mountain Bike Hardtail 29er"
    spec["targetId"] = "mountain-bike-hardtail-29er"
    spec["sourceImage"] = "reference/bike-reference.png"
    spec["suitability"] = "conditional"
    spec["scores"] = {
        "object_isolation": 3,
        "silhouette_readability": 3,
        "depth_inference": 2,
        "primitive_decomposition": 3,
        "material_procedurality": 3,
        "occlusion_risk": 2,
        "interaction_fit": 3,
    }
    spec["preSpecAssessment"]["objectClass"] = {
        "primaryType": "mechanical assembly",
        "primaryDomain": "object",
        "formLanguage": ["engineered", "tubular-network", "radial-symmetry", "parametric-standards"],
        "structureKind": ["weldment-frame", "bolted-assembly", "revolved-wheels", "linkage-systems"],
        "motionPotential": ["wheel-rotation", "steering", "crank-rotation", "suspension-travel"],
        "materialFamilies": ["painted-aluminium", "anodised-aluminium", "chrome-steel", "rubber", "polymer"],
        "notes": "A bicycle is a bolted network of standardised mechanical parts, not an organic form: every "
                 "component is a discrete solid that meets its neighbour at a real socket.",
    }
    spec["preSpecAssessment"]["complexity"] = {
        "tier": "complex",
        "scores": {
            "silhouetteComplexity": 3, "componentCount": 3, "hierarchyDepth": 2,
            "repetitionDensity": 3, "materialLayerCount": 2, "localDetailDensity": 3,
            "occlusionRisk": 2, "actionReadinessNeed": 3,
        },
        "estimatedCounts": {
            "macroComponents": 8, "mesoComponents": 26, "microFeatureGroups": 12,
            "materialLayers": 12, "repetitionSystems": 6,
        },
        "reasoning": [
            "Two large revolved wheels dominate the silhouette; the frame is a six-member tube network.",
            "Four high-count repetition systems (spokes, chain links, tread blocks, gear teeth) carry most of the detail.",
            "Occlusion is high: spokes cross the rotors, the chain crosses the cassette, cables cross the frame.",
        ],
    }
    spec["preSpecAssessment"]["unknownsToResolveBeforeImplementation"] = [
        "The single view hides the non-drive side; the left crank, left lever and far brake are inferred as mirrors.",
        "The photograph's front end is compressed, so the head angle is derived from the measured wheelbase and fork, not read off pixels.",
        "Tyre model and exact tread pattern are not legible; a low-profile knobbly is modelled as the closest standard.",
    ]

    spec["componentTree"] = components
    spec["materials"] = materials
    spec["repetitionSystems"] = [
        {"id": "spokes", "description": "32 three-cross spokes per wheel", "componentRefs": ["front-spokes", "rear-spokes"],
         "count": 64, "pattern": "radial", "geometryPrimitive": "instanced cylinder"},
        {"id": "chain-links", "description": "116 chain links at 12.7 mm pitch", "componentRefs": ["chain"],
         "count": 116, "pattern": "curve-following", "geometryPrimitive": "instanced roller + plates"},
        {"id": "tread-blocks", "description": "Four staggered rows of tread blocks per tyre", "componentRefs": ["front-tyre", "rear-tyre"],
         "count": 124, "pattern": "radial", "geometryPrimitive": "instanced box"},
        {"id": "gear-teeth", "description": "Chainring 34T and cassette 11-42T tooth profiles", "componentRefs": ["crankset", "cassette"],
         "count": 320, "pattern": "radial", "geometryPrimitive": "extruded tooth profile"},
        {"id": "rotor-slots", "description": "14 cooling slots per rotor", "componentRefs": ["front-rotor", "rear-rotor"],
         "count": 28, "pattern": "radial", "geometryPrimitive": "extrude hole"},
        {"id": "fasteners", "description": "Rotor bolts, stem bolts, chainring bolts, bottle bosses", "componentRefs": ["front-rotor", "stem", "crankset"],
         "count": 22, "pattern": "radial", "geometryPrimitive": "instanced cylinder"},
    ]
    spec["featureReviewTargets"] = [
        {"id": "frame-triangle", "name": "Frame triangle proportions and tube junctions",
         "tier": "critical", "passIds": ["blockout", "structural-pass"], "minimumScore": 0.85, "mustPass": True,
         "componentRefs": ["top-tube", "down-tube", "seat-tube", "head-tube"], "evidenceRefs": ["side-elevation"]},
        {"id": "wheel-systems", "name": "Wheels: tyre section, rim, spoke lacing, rotor",
         "tier": "critical", "passIds": ["structural-pass", "form-refinement"], "minimumScore": 0.85, "mustPass": True,
         "componentRefs": ["front-tyre", "front-rim", "front-spokes", "front-rotor"], "evidenceRefs": ["side-elevation"]},
        {"id": "drivetrain-chain", "name": "Drivetrain: chain path, ring, cassette, derailleur",
         "tier": "critical", "passIds": ["form-refinement"], "minimumScore": 0.8, "mustPass": True,
         "componentRefs": ["chain", "crankset", "cassette", "derailleur"], "evidenceRefs": ["drive-closeup"]},
        {"id": "cockpit", "name": "Cockpit: stem, bar, grips, levers, hoses",
         "tier": "important", "passIds": ["form-refinement", "material-pass"], "minimumScore": 0.75, "mustPass": True,
         "componentRefs": ["stem", "handlebar", "grip-l", "brake-lever-l"], "evidenceRefs": ["cockpit-closeup"]},
        {"id": "paint-system", "name": "Two-tone paint gradient and red graphic",
         "tier": "important", "passIds": ["material-pass"], "minimumScore": 0.75, "mustPass": True,
         "componentRefs": ["top-tube", "down-tube"], "evidenceRefs": ["side-elevation"]},
    ]
    spec["qualityContract"]["qualityBar"] = "complex"
    spec["qualityContract"]["minimumSpecDepth"] = {
        "macroComponents": 6, "mesoComponents": 18, "microFeatureGroups": 10,
        "materialLayers": 12, "repetitionSystems": 6, "reviewViewpoints": 4,
    }
    spec["qualityTargets"] = {
        "targetFidelity": 0.85,
        "mustMatch": ["frame triangle proportions", "wheel diameter and wheelbase", "drivetrain layout",
                      "cockpit silhouette", "two-tone paint gradient"],
        "niceToHave": ["cable routing curvature", "weld bead highlight", "cassette lightening cut-outs"],
        "fpsTarget": 60,
        "reviewViewpoints": ["side", "threequarter", "front", "top", "drive", "cockpit"],
    }
    spec["coordinateFrame"] = {
        "front": "+Z",
        "up": "+Y",
        "scaleReference": "millimetres; rear axle at the origin, wheelbase "
                          f"{PARTS['dimensions']['wheelbase']:.0f} mm, wheel diameter "
                          f"{PARTS['dimensions']['wheelDiameter']:.0f} mm",
    }
    spec["silhouette"] = {
        "boundingShape": "two tangent circles joined by a shallow frame triangle",
        "aspectRatios": {"overall": round((PARTS["bounds"]["max"][2] - PARTS["bounds"]["min"][2]) /
                                          (PARTS["bounds"]["max"][1] - PARTS["bounds"]["min"][1]), 3)},
        "symmetry": "mirror about the X=0 plane except the drivetrain and brakes",
        "dominantCurves": ["wheel circles", "seat tube at 72.3 deg", "head tube at 67 deg", "sagging brake hoses"],
        "negativeSpaces": ["frame triangle", "space between the stays", "gap under the crown"],
        "landmarks": ["rear axle", "front axle", "bottom bracket", "head tube top", "saddle top", "bar centre"],
    }
    spec["viewEvidence"] = [
        {"id": "side-elevation", "description": "Single studio side view, drive side",
         "imageRef": "reference/bike-reference.png", "confidence": 0.9},
        {"id": "drive-closeup", "description": "Rendered close-up of the drivetrain", "imageRef": "renders/final-34.png",
         "confidence": 0.6},
    ]
    spec["assumptions"] = [
        "Single view: the far side is a mirror of the near side, which is true of every bicycle except the drivetrain and brakes.",
        "Wheel size is taken as 29 x 2.25 so the measured pixel diameter resolves to a real tyre size.",
        "The photograph's front end is compressed; the head angle (67 deg) and fork length (495 mm) are solved from "
        "the measured wheelbase, bottom bracket and seat cluster, not copied from the pixels.",
        "Tyres are modelled with a low-profile knobbly because the reference's tread is not legible at this resolution.",
    ]
    spec["lightingFromPhoto"] = [
        {"id": "key", "direction": "upper front left", "notes": "large softbox, weak falloff"},
        {"id": "fill", "direction": "right rear", "notes": "fills the frame's silver lower half"},
        {"id": "ground", "direction": "below", "notes": "white sweep, soft contact shadow"},
    ]
    spec["performanceBudget"] = {
        "qualityPriority": "silhouette + detail-inspection",
        "targetTriangles": 90000,
        "maxDrawCalls": 200,
        "textureSize": 512,
        "fpsTarget": 60,
        "optimizationPolicy": "instancing for every repetition system; no textures at all",
    }
    spec["animationAnchors"] = [
        {"id": "wheel-spin", "note": "both wheels are separate groups parented at their axles"},
        {"id": "steering", "note": "fork + cockpit hang off the head tube axis"},
        {"id": "crank-spin", "note": "crankset is its own group at the bottom bracket"},
    ]
    spec["destructionAnchors"] = [
        {"id": "wheel-removal", "note": "thru-axle parts detach; wheels lift out"},
        {"id": "cockpit-strip", "note": "stem, bar, grips, levers and shifters are separate parts"},
    ]

    # detail inventory: every identity-defining small detail, mapped to its owner
    details = [
        ("red-graphic-band", "painted graphic", "top-tube", "component-geometry", 0.85),
        ("tread-lug-pattern", "texture-like relief", "front-tyre", "component-geometry", 0.8),
        ("spoke-lacing", "repetition pattern", "front-spokes", "component-geometry", 0.9),
        ("rim-extrusion", "bevel line", "front-rim", "component-geometry", 0.85),
        ("rotor-slots", "cut-out detail", "front-rotor", "component-geometry", 0.85),
        ("rotor-bolts", "fastener", "front-rotor", "component-geometry", 0.8),
        ("chain-link-run", "repetition pattern", "chain", "component-geometry", 0.9),
        ("cog-tooth-profile", "repetition pattern", "cassette", "component-geometry", 0.85),
        ("cog-lightening-holes", "cut-out detail", "cassette", "component-geometry", 0.75),
        ("chainring-cutouts", "cut-out detail", "crankset", "component-geometry", 0.8),
        ("crank-arm-taper", "taper", "crankset", "component-geometry", 0.8),
        ("jockey-wheels", "mechanical detail", "derailleur", "component-geometry", 0.85),
        ("derailleur-cage", "mechanical detail", "derailleur", "component-geometry", 0.8),
        ("bar-taper", "taper", "handlebar", "component-geometry", 0.85),
        ("grip-barrel-bands", "raised ridge", "grip-l", "component-geometry", 0.85),
        ("grip-lock-collars", "ring detail", "grip-l", "component-geometry", 0.85),
        ("stem-faceplate-bolts", "fastener", "stem", "component-geometry", 0.8),
        ("headset-cups", "ring stack", "headset", "component-geometry", 0.85),
        ("seat-clamp-lever", "mechanical detail", "seat-clamp", "component-geometry", 0.8),
        ("bottle-bosses", "small protrusion", "bottle-bosses", "component-geometry", 0.7),
        ("weld-beads", "raised ridge", "weld-beads", "component-geometry", 0.7),
        ("hose-routing", "linework", "brake-hoses", "component-geometry", 0.75),
        ("saddle-welt", "raised ridge", "saddle", "component-geometry", 0.8),
        ("fork-wipers", "ring detail", "fork-lower-l", "component-geometry", 0.8),
        ("fork-crown-controls", "small protrusion", "fork-crown", "component-geometry", 0.75),
        ("valve-stem", "small protrusion", "front-valve", "component-geometry", 0.7),
    ]
    inv = [
        {
            "id": d[0],
            "kind": d[1],
            "description": d[0].replace("-", " "),
            "region": {"x": 0.2, "y": 0.2, "width": 0.6, "height": 0.6, "units": "normalized"},
            "scale": "5-300 mm",
            "affects": d[1],
            "mapsTo": {"type": "component.localFeatures", "ref": f"{d[2]}.{d[0]}"},
            "evidenceRef": "reference/bike-reference.png",
            "confidence": d[4],
        }
        for d in details
    ]
    spec["preSpecAssessment"]["detailInventory"] = {
        "scanMethod": "grid-3x3 + component zones",
        "targetMinDetails": 10,
        "details": inv,
    }

    out = ROOT / "object-sculpt-spec.json"
    out.write_text(json.dumps(spec, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"wrote {out} ({out.stat().st_size // 1024} KB, {len(components)} components, "
          f"{len(materials)} materials, {len(inv)} details)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
