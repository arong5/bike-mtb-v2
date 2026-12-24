/* =============================================================================
 * Drivetrain: crankset, toothed chainring, 11-speed cassette, rear derailleur
 * and a real link-by-link chain whose path wraps the ring, the cog and both
 * jockey wheels. A chain modelled as a smooth ring is the single most common
 * way a bike model stops reading as a bike.
 * ========================================================================== */
(function () {
  "use strict";
  var BIKE = (window.BIKE = window.BIKE || {});
  var T = window.THREE;
  var C = BIKE.core;
  var P = BIKE.PARAMS;
  var V3 = T.Vector3;
  var D = P.drivetrain;

  var CHAIN_PITCH = 12.7;
  var CHAINRING_X = -52;
  var CHAIN_X = -52;
  var BB_Z = P.bb[2];
  var BB_Y = P.bb[1];

  /** Toothed disc as a Shape in the YZ plane, extruded along X. */
  function gearShape(teeth, pitchR, depth, opts) {
    opts = opts || {};
    var shape = new T.Shape();
    var toothH = opts.toothH == null ? 4.6 : opts.toothH;
    var rTip = pitchR + toothH * 0.62;
    var rRoot = pitchR - toothH * 0.42;
    var n = teeth;
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a0 = (i / n) * Math.PI * 2;
      var step = (Math.PI * 2) / n;
      // root -> flank -> tip -> flank -> root, the four points of a tooth
      pts.push([rRoot, a0 + step * 0.02]);
      pts.push([rTip - toothH * 0.18, a0 + step * 0.20]);
      pts.push([rTip, a0 + step * 0.38]);
      pts.push([rTip, a0 + step * 0.50]);
      pts.push([rTip - toothH * 0.18, a0 + step * 0.68]);
      pts.push([rRoot, a0 + step * 0.86]);
      pts.push([rRoot, a0 + step * 0.97]);
    }
    pts.forEach(function (p, i) {
      var y = Math.cos(p[1]) * p[0];
      var z = Math.sin(p[1]) * p[0];
      if (i === 0) shape.moveTo(y, z);
      else shape.lineTo(y, z);
    });
    shape.closePath();
    if (opts.holes) {
      opts.holes.forEach(function (h) {
        var path = new T.Path();
        h.forEach(function (p, i) {
          var y = Math.cos(p[1]) * p[0];
          var z = Math.sin(p[1]) * p[0];
          if (i === 0) path.moveTo(y, z);
          else path.lineTo(y, z);
        });
        path.closePath();
        shape.holes.push(path);
      });
    }
    var geo = new T.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.35,
      bevelSegments: 1,
      curveSegments: 6,
      steps: 1,
    });
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  /* ------------------------------------------------------------------ cranks */
  function buildCranks(root, M) {
    var g = C.part("crankset", {
      label: "牙盘 / Crankset",
      group: "drivetrain",
      desc: "34T 单盘 + 四爪盘爪 + 铝合金中空曲柄；右侧曲柄朝前上方约 9°，与照片一致。",
      material: "metal-alloy",
      explode: [-1, 0, 0],
      explodeScale: 1.1,
    });
    root.add(g);

    // spindle through the BB shell
    var spindle = new T.Mesh(new T.CylinderGeometry(12, 12, 138, 20), M.alloy);
    spindle.rotation.z = Math.PI / 2;
    spindle.position.set(-16, BB_Y, BB_Z);
    C.attach(g, spindle, "crank-spindle");

    var crankAngle = THREE.MathUtils.degToRad(9);

    [-1, 1].forEach(function (side) {
      // side -1 = drive side (-X)
      var s = side;
      var ang = s < 0 ? crankAngle : crankAngle + Math.PI;
      var dirY = Math.sin(ang);
      var dirZ = Math.cos(ang);
      var armRoot = new V3(s * 34, BB_Y, BB_Z);
      var armTip = new V3(s * 74, BB_Y + dirY * D.crankArmLen, BB_Z + dirZ * D.crankArmLen);
      var outer = armRoot.clone().lerp(armTip, 0.12);
      var geo = C.member(outer, armTip, {
        r0: 15,
        r1: 9,
        e0: 0.42,
        e1: 0.62,
        steps: 6,
        radial: 14,
        up: new V3(1, 0, 0),
      });
      var arm = new T.Mesh(geo, M.alloy);
      C.attach(g, arm, "crank-arm-" + (s < 0 ? "drive" : "non-drive"));

      // spindle boss
      var boss = new T.Mesh(new T.CylinderGeometry(16, 16, 12, 20), M.alloy);
      boss.rotation.z = Math.PI / 2;
      boss.position.set(s * 30, BB_Y, BB_Z);
      C.attach(g, boss, "crank-boss-" + (s < 0 ? "drive" : "non-drive"));

      // pedal + spindle at the arm tip
      var pedal = C.part("pedal-" + (s < 0 ? "drive" : "non-drive"), {
        label: "脚踏 / Pedal (" + (s < 0 ? "右" : "左") + ")",
        group: "drivetrain",
        desc: "薄型平台脚踏，两侧带防滑钉。",
        material: "metal-anodized-black",
        explode: [s * 1, dirY, dirZ],
        explodeScale: 1.4,
      });
      root.add(pedal);
      var pAng = Math.atan2(dirY, dirZ);
      var pedalBody = new T.Mesh(
        C.slab(
          [
            [-46, -12],
            [46, -12],
            [50, -4],
            [46, 12],
            [-46, 12],
            [-50, 4],
          ],
          16,
          { bevel: 2.4, bevelSegments: 2 }
        ),
        M.anodized
      );
      pedalBody.rotation.y = Math.PI / 2;
      pedalBody.rotation.x = -pAng;
      var px = s * 84;
      var py = BB_Y + dirY * D.crankArmLen;
      var pz = BB_Z + dirZ * D.crankArmLen;
      pedalBody.position.set(px, py, pz);
      C.attach(pedal, pedalBody, "pedal-body");
      var pAxle = new T.Mesh(new T.CylinderGeometry(5, 5, 34, 12), M.steel);
      pAxle.rotation.z = Math.PI / 2;
      pAxle.position.set(px - s * 12, py, pz);
      C.attach(pedal, pAxle, "pedal-axle");
    });

    // 1x chainring: one-piece ring whose centre IS the spider, four bolt holes
    // and four curved lightening cut-outs between the arms
    var boltHoles = [];
    for (var b = 0; b < 4; b++) {
      var ba = (b / 4) * Math.PI * 2 + Math.PI / 4;
      var circle = [];
      for (var i = 0; i <= 12; i++) circle.push([5.2, ba + (i / 12) * Math.PI * 2]);
      boltHoles.push(circle);
    }
    var cutouts = [];
    for (var c = 0; c < 4; c++) {
      var a0 = (c / 4) * Math.PI * 2 + 0.62;
      var a1 = ((c + 1) / 4) * Math.PI * 2 - 0.62;
      var rIn = 22,
        rOut = 52;
      var pts = [];
      var seg = 10;
      for (var q = 0; q <= seg; q++) pts.push([rOut, a0 + ((a1 - a0) * q) / seg]);
      for (var q2 = seg; q2 >= 0; q2--) pts.push([rIn, a0 + ((a1 - a0) * q2) / seg]);
      cutouts.push(pts);
    }
    var ringGeo = gearShape(D.chainringTeeth, D.chainringR, 2.4, {
      toothH: 5.4,
      holes: boltHoles.concat(cutouts),
    });
    var ring = new T.Mesh(ringGeo, M.alloy);
    ring.position.set(CHAINRING_X, BB_Y, BB_Z);
    g.add(ring);
    ring.name = "chainring";
    ring.castShadow = true;
    ring.receiveShadow = true;

    // raised centre boss where the ring bolts to the crank spider
    var boss = new T.Mesh(new T.CylinderGeometry(24, 24, 5, 24), M.alloy);
    boss.rotation.z = Math.PI / 2;
    boss.position.set(CHAINRING_X + 3.4, BB_Y, BB_Z);
    C.attach(g, boss, "chainring-boss");

    var bolts = [];
    for (var d = 0; d < 4; d++) {
      var da = (d / 4) * Math.PI * 2 + Math.PI / 4;
      bolts.push(
        C.mat4(
          new V3(CHAINRING_X - 4.6, BB_Y + Math.cos(da) * 34, BB_Z + Math.sin(da) * 34),
          new T.Quaternion(),
          new V3(1, 1, 1)
        )
      );
    }
    var boltGeo = new T.CylinderGeometry(4.4, 4.4, 5, 6);
    boltGeo.rotateZ(Math.PI / 2);
    C.attach(g, C.instanced(boltGeo, M.steel, bolts, "chainring-bolts"), "chainring-bolts");

    return g;
  }

  /* ---------------------------------------------------------------- cassette */
  function buildCassette(root, M) {
    var g = C.part("cassette", {
      label: "飞轮 / Cassette",
      group: "drivetrain",
      desc: "11–42T 十一速飞轮，每片独立齿形，间距 4mm，靠内侧为最大片。",
      material: "metal-steel",
      explode: [-1, 0, -0.4],
      explodeScale: 1.3,
    });
    root.add(g);
    D.cassetteTeeth.forEach(function (teeth, i) {
      var pitchR = CHAIN_PITCH / (2 * Math.sin(Math.PI / teeth));
      // bigger cogs get lightening cut-outs, which is what makes a cassette read
      // as a stack of plates instead of one solid disc
      var holes = [];
      if (teeth >= 19) {
        var holeCount = teeth >= 30 ? 6 : 4;
        var hr = pitchR > 30 ? pitchR * 0.5 : pitchR * 0.42;
        var halfW = pitchR > 60 ? 8.5 : 5.5;
        for (var h = 0; h < holeCount; h++) {
          var a0 = (h / holeCount) * Math.PI * 2 + 0.34;
          var a1 = a0 + (Math.PI * 2) / holeCount - 0.62;
          var pts = [];
          for (var q = 0; q <= 8; q++) pts.push([hr + halfW, a0 + ((a1 - a0) * q) / 8]);
          pts.push([hr + halfW * 0.6, a1]);
          for (var q2 = 8; q2 >= 0; q2--) pts.push([hr - halfW, a0 + ((a1 - a0) * q2) / 8]);
          pts.push([hr - halfW * 0.6, a0]);
          holes.push(pts);
        }
      }
      var geo = gearShape(teeth, pitchR, 1.9, { toothH: 4.0, holes: holes });
      var cog = new T.Mesh(geo, i < 5 ? M.steel : M.cassette);
      var x = D.cassetteInnerX + 6 - i * D.cogPitch;
      cog.position.set(x, P.rearAxle[1], P.rearAxle[2]);
      cog.castShadow = true;
      cog.name = "cog-" + teeth + "t";
      g.add(cog);
    });
    // lockring
    var lock = new T.Mesh(new T.CylinderGeometry(13, 13, 4, 6), M.steel);
    lock.rotation.z = Math.PI / 2;
    lock.position.set(D.cassetteInnerX + 6 - 10 * D.cogPitch - 4, P.rearAxle[1], P.rearAxle[2]);
    C.attach(g, lock, "cassette-lockring");
    return g;
  }

  /* -------------------------------------------------------------- derailleur */
  var PULLEY_UPPER = { z: -16, y: 300 };
  var PULLEY_LOWER = { z: 14, y: 244 };
  var PULLEY_R = 18;

  function buildDerailleur(root, M) {
    var g = C.part("derailleur", {
      label: "后拨 / Rear derailleur",
      group: "drivetrain",
      desc: "11 速双导轮后拨：平行四边形主体、上下导轮、张力弹簧与线管微调钮。",
      material: "metal-anodized-black",
      explode: [-0.4, -1, -1],
      explodeScale: 1.2,
    });
    root.add(g);

    var x = -74;
    var hangerZ = -20,
      hangerY = 330;

    // B-knuckle at the hanger
    var bKnuckle = new T.Mesh(new T.CylinderGeometry(14, 14, 16, 18), M.anodized);
    bKnuckle.rotation.z = Math.PI / 2;
    bKnuckle.position.set(x, hangerY, hangerZ);
    C.attach(g, bKnuckle, "derailleur-b-knuckle");

    // parallelogram body: two links + the cage plate
    var bodyPts = [
      [hangerY, hangerZ],
      [hangerY - 8, hangerZ - 14],
      [hangerY - 56, hangerZ - 24],
      [hangerY - 48, hangerZ - 8],
    ];
    var body = new T.Mesh(
      C.slab(
        [
          [-16, -30],
          [16, -30],
          [22, 26],
          [-22, 26],
        ],
        20,
        { bevel: 3 }
      ),
      M.anodized
    );
    body.rotation.y = Math.PI / 2;
    body.position.set(x - 2, hangerY - 34, hangerZ - 12);
    C.attach(g, body, "derailleur-parallelogram");

    // cage: two narrow plates so the jockey wheels stay visible from the side
    [-1, 1].forEach(function (s) {
      var plate = new T.Mesh(
        C.slab(
          [
            [-13, -50],
            [13, -54],
            [15, 44],
            [-11, 48],
          ],
          3.2,
          { bevel: 1 }
        ),
        s > 0 ? M.anodized : M.darkAlloy
      );
      plate.rotation.y = Math.PI / 2;
      plate.position.set(
        x + s * 12,
        (PULLEY_UPPER.y + PULLEY_LOWER.y) / 2 + 8,
        (PULLEY_UPPER.z + PULLEY_LOWER.z) / 2 - 2
      );
      C.attach(g, plate, "derailleur-cage-" + (s > 0 ? "outer" : "inner"));
    });

    // pulleys
    [PULLEY_UPPER, PULLEY_LOWER].forEach(function (pp, i) {
      var pulley = new T.Mesh(new T.CylinderGeometry(PULLEY_R, PULLEY_R, 7, 11), M.steel);
      pulley.rotation.z = Math.PI / 2;
      pulley.position.set(x, pp.y, pp.z);
      C.attach(g, pulley, i === 0 ? "upper-pulley" : "lower-pulley");
      var hub = new T.Mesh(new T.CylinderGeometry(4.5, 4.5, 12, 10), M.alloy);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(x, pp.y, pp.z);
      C.attach(g, hub, i === 0 ? "upper-pulley-hub" : "lower-pulley-hub");
    });

    // cable clamp + adjuster
    var clamp = new T.Mesh(new T.CylinderGeometry(3.2, 3.2, 12, 8), M.steel);
    clamp.rotation.x = Math.PI / 2;
    clamp.position.set(x - 6, hangerY - 26, hangerZ + 18);
    C.attach(g, clamp, "derailleur-cable-clamp");
    var adjuster = new T.Mesh(new T.CylinderGeometry(4, 4, 10, 10), M.alloy);
    adjuster.rotation.x = Math.PI / 2;
    adjuster.position.set(x - 4, hangerY - 4, hangerZ + 12);
    C.attach(g, adjuster, "derailleur-barrel-adjuster");

    return g;
  }

  /* ------------------------------------------------------------------- chain */
  function buildChain(root, M) {
    var g = C.part("chain", {
      label: "链条 / Chain",
      group: "drivetrain",
      desc: "逐节建模的 11 速链条：绕牙盘、飞轮与两只导轮闭合，链节与滚子按 12.7mm 节距排布。",
      material: "metal-steel",
      explode: [-1, -0.6, -0.8],
      explodeScale: 1.5,
    });
    root.add(g);

    var ringC = { z: BB_Z, y: BB_Y, r: D.chainringR + 2.6 };
    var cogR = CHAIN_PITCH / (2 * Math.sin(Math.PI / 21)); // chain sits on the 21T
    var cogC = { z: P.rearAxle[2], y: P.rearAxle[1], r: cogR };
    var pu = { z: PULLEY_UPPER.z, y: PULLEY_UPPER.y, r: PULLEY_R + 1.6 };
    var pl = { z: PULLEY_LOWER.z, y: PULLEY_LOWER.y, r: PULLEY_R + 1.6 };

    var pts = [];
    function arc(c, a0, a1, steps) {
      for (var i = 0; i <= steps; i++) {
        var a = a0 + ((a1 - a0) * i) / steps;
        pts.push({ z: c.z + Math.cos(a) * c.r, y: c.y + Math.sin(a) * c.r });
      }
    }
    function line(a, b, steps) {
      for (var i = 0; i <= steps; i++) {
        var t = i / steps;
        pts.push({ z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    var d = Math.PI / 180;
    // top run: leave the ring at 108 deg, arrive at the cog at 72 deg
    var ringOut = { z: ringC.z + Math.cos(108 * d) * ringC.r, y: ringC.y + Math.sin(108 * d) * ringC.r };
    var cogIn = { z: cogC.z + Math.cos(72 * d) * cogC.r, y: cogC.y + Math.sin(72 * d) * cogC.r };
    pts.push(ringOut);
    line(ringOut, cogIn, 10);
    // around the cog, clockwise from 72 deg down to -108 deg
    arc(cogC, 72 * d, -108 * d, 14);
    var cogOut = { z: cogC.z + Math.cos(-108 * d) * cogC.r, y: cogC.y + Math.sin(-108 * d) * cogC.r };
    // down to the upper pulley
    var puTop = { z: pu.z + Math.cos(80 * d) * pu.r, y: pu.y + Math.sin(80 * d) * pu.r };
    line(cogOut, puTop, 4);
    arc(pu, 80 * d, -100 * d, 8);
    var puBot = { z: pu.z + Math.cos(-100 * d) * pu.r, y: pu.y + Math.sin(-100 * d) * pu.r };
    var plTop = { z: pl.z + Math.cos(60 * d) * pl.r, y: pl.y + Math.sin(60 * d) * pl.r };
    line(puBot, plTop, 3);
    arc(pl, 60 * d, -150 * d, 8);
    var plBot = { z: pl.z + Math.cos(-150 * d) * pl.r, y: pl.y + Math.sin(-150 * d) * pl.r };
    // bottom run forward to the ring
    var ringIn = { z: ringC.z + Math.cos(-118 * d) * ringC.r, y: ringC.y + Math.sin(-118 * d) * ringC.r };
    line(plBot, ringIn, 8);
    // 226 deg of wrap around the ring: bottom-rear, under the shell, up the front, over the top
    arc(ringC, -118 * d, 108 * d, 26);

    // resample by arc length so links sit at exactly one pitch apart
    var cum = [0];
    for (var i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i].z - pts[i - 1].z, pts[i].y - pts[i - 1].y));
    }
    var total = cum[cum.length - 1];
    var links = Math.max(24, Math.round(total / CHAIN_PITCH));
    var pitch = total / links;

    var rollerGeo = new T.CylinderGeometry(3.9, 3.9, 3.4, 8);
    rollerGeo.rotateZ(Math.PI / 2);
    var plateGeo = new T.BoxGeometry(7.4, 1.2, 1.1);
    var rollerMats = [];
    var plateMats = [];
    var seg = 0;
    for (var k = 0; k < links; k++) {
      var s = k * pitch;
      while (seg < cum.length - 2 && cum[seg + 1] < s) seg++;
      var t = (s - cum[seg]) / Math.max(1e-6, cum[seg + 1] - cum[seg]);
      var z0 = pts[seg].z + (pts[seg + 1].z - pts[seg].z) * t;
      var y0 = pts[seg].y + (pts[seg + 1].y - pts[seg].y) * t;
      var z1 = pts[seg].z + (pts[seg + 1].z - pts[seg].z) * Math.min(1, t + pitch / Math.max(1e-6, cum[seg + 1] - cum[seg]));
      var y1 = pts[seg].y + (pts[seg + 1].y - pts[seg].y) * Math.min(1, t + pitch / Math.max(1e-6, cum[seg + 1] - cum[seg]));
      var angle = Math.atan2(z1 - z0, y1 - y0);
      var q = new T.Quaternion().setFromAxisAngle(new V3(1, 0, 0), angle - Math.PI / 2);
      rollerMats.push(C.mat4(new V3(CHAIN_X, y0, z0), q, new V3(1, 1, 1)));
      var qp = new T.Quaternion().setFromAxisAngle(new V3(1, 0, 0), angle - Math.PI / 2);
      [-2.6, 2.6].forEach(function (xo) {
        plateMats.push(
          C.mat4(new V3(CHAIN_X + xo, y0, z0), qp, new V3(1, pitch * 0.94, 1))
        );
      });
    }
    C.attach(g, C.instanced(rollerGeo, M.steel, rollerMats, "chain-rollers"), "chain-rollers");
    C.attach(g, C.instanced(plateGeo, M.anodized, plateMats, "chain-plates"), "chain-plates");
    return g;
  }

  BIKE.buildCranks = buildCranks;
  BIKE.buildCassette = buildCassette;
  BIKE.buildDerailleur = buildDerailleur;
  BIKE.buildChain = buildChain;
  BIKE.chainGeometry = {
    chainringX: CHAINRING_X,
    pulleys: { upper: PULLEY_UPPER, lower: PULLEY_LOWER, r: PULLEY_R },
  };
})();
