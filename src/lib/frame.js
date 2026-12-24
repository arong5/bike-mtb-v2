/* =============================================================================
 * Frame and suspension fork.
 *
 * The frame is a weldment: each member is its own solid that overlaps its
 * neighbours at a real junction. Nothing here is one long sweep — a single
 * sweep through the head tube and bottom bracket Catmull-Rom-smooths into a
 * teardrop, which is exactly how a bicycle model turns into a blob.
 * ========================================================================== */
(function () {
  "use strict";
  var BIKE = (window.BIKE = window.BIKE || {});
  var T = window.THREE;
  var C = BIKE.core;
  var P = BIKE.PARAMS;
  var V3 = T.Vector3;

  var F = P.frame;

  /* ------------------------------------------------------------ paint field */

  // The reference frame is one diagonal gradient: charcoal at the upper front,
  // silver-white at the lower rear, with a hard red graphic band on the top tube.
  var paintDark = C.color(C.PALETTE.frameDark);
  var paintLight = C.color(0x939aa1);
  var paintMid = C.color(0x5b6167);
  var accent = C.color(C.PALETTE.accentRed);
  var tmp = new T.Color();

  function paintAt(p) {
    var f = (p.z * 0.62 + p.y * 0.86 - 520) / 620;
    if (f < 0) f = 0;
    if (f > 1) f = 1;
    // ease so the charcoal holds longer on the front half
    var k = f * f * (3 - 2 * f);
    if (k < 0.5) tmp.copy(paintLight).lerp(paintMid, k / 0.5);
    else tmp.copy(paintMid).lerp(paintDark, (k - 0.5) / 0.5);
    return tmp;
  }

  function topTubePaint(p, t) {
    var c = new T.Color().copy(paintAt(p));
    // red graphic: a tapering band between 62 % and 86 % toward the head tube
    if (t > 0.62 && t < 0.86) {
      var d = (t - 0.62) / 0.24;
      var w = 0.52 + 0.34 * Math.sin(d * Math.PI);
      if (Math.abs(d - 0.5) < w * 0.5) c.lerp(accent, 0.94);
      else c.lerp(accent, 0.2);
    }
    return c;
  }

  /* ----------------------------------------------------------------- the frame */

  function buildFrame(root, M) {
    var frame = new T.Group();
    frame.name = "frameAssembly";
    root.add(frame);

    var topTube = C.part("top-tube", {
      label: "上管 / Top tube",
      group: "frame",
      desc: "锥形椭圆截面铝合金上管，自座管簇向头管上扬 13°。表面为炭灰到银白的渐变涂装，靠头管端有一道红色饰带。",
      material: "paint-frame-gradient",
      explode: [0, 1, 0],
      explodeScale: 0.55,
    });
    frame.add(topTube);

    var ttGeo = C.tube(
      [
        new V3(0, P.seatCluster[1], P.seatCluster[2] + 6),
        new V3(0, (P.seatCluster[1] + P.topTubeFront[1]) / 2, (P.seatCluster[2] + P.topTubeFront[2]) / 2),
        new V3(0, P.topTubeFront[1], P.topTubeFront[2]),
      ],
      {
        radial: 24,
        tubular: 96,
        radius: function (t) {
          // the last 8 % necks down so the tube's end cap disappears inside the
          // head tube instead of poking through it
          var neck = t > 0.92 ? 1 - 0.34 * ((t - 0.92) / 0.08) : 1;
          return { rx: (17.0 + 1.8 * t) * neck, rz: (20.5 + 1.8 * t) * neck };
        },
        color: topTubePaint,
        capStart: true,
        capEnd: true,
        up: new V3(0, 0, 1),
      }
    );
    C.attach(topTube, new T.Mesh(ttGeo, M.framePaint), "top-tube-shell");

    var downTube = C.part("down-tube", {
      label: "下管 / Down tube",
      group: "frame",
      desc: "最大的一根管件，前端 60×80 截面收细到五通 52×68；银白涂装为主，靠头管一端转入炭灰。",
      material: "paint-frame-gradient",
      explode: [0, -0.4, 1],
      explodeScale: 0.45,
    });
    frame.add(downTube);
    var dtGeo = C.tube(
      [
        new V3(0, P.downTubeFront[1], P.downTubeFront[2]),
        new V3(0, (P.downTubeFront[1] + P.bb[1] + 18) / 2, (P.downTubeFront[2] + P.bb[2] + 26) / 2),
        new V3(0, P.bb[1] + 18, P.bb[2] + 26),
      ],
      {
        radial: 26,
        tubular: 40,
        radius: function (t) {
          var neck = t < 0.07 ? 0.58 + 0.42 * (t / 0.07) : 1;
          return { rx: (24 - 2 * t) * neck, rz: (33 - 5 * t) * neck };
        },
        color: paintAt,
        capStart: true,
        capEnd: true,
        up: new V3(0, 0, 1),
      }
    );
    C.attach(downTube, new T.Mesh(dtGeo, M.framePaint), "down-tube-shell");

    var seatTube = C.part("seat-tube", {
      label: "座管 / Seat tube",
      group: "frame",
      desc: "72.3° 座管，下端为五通套管，上端装座管夹。",
      material: "paint-frame-gradient",
      explode: [0, 1, -0.2],
      explodeScale: 0.4,
    });
    frame.add(seatTube);
    var stGeo = C.tube(
      [
        new V3(0, P.bb[1] + 20, P.bb[2] + 8),
        new V3(0, 560, 388),
        new V3(0, P.seatTubeTop[1], P.seatTubeTop[2]),
      ],
      {
        radial: 22,
        tubular: 30,
        radius: function (t) {
          return { rx: 16.0 - 0.5 * t, rz: 18.0 - 1.0 * t };
        },
        color: paintAt,
        capStart: true,
        capEnd: true,
        up: new V3(0, 0, 1),
      }
    );
    C.attach(seatTube, new T.Mesh(stGeo, M.framePaint), "seat-tube-shell");

    var headTube = C.part("head-tube", {
      label: "头管 / Head tube",
      group: "frame",
      desc: "67° 锥形头管（下 44mm / 上 39mm），两端压入碗组。",
      material: "paint-frame-gradient",
      explode: [0, 0.6, 1],
      explodeScale: 0.5,
    });
    frame.add(headTube);
    var hb = new V3(P.headBottom[0], P.headBottom[1] - 4, P.headBottom[2] + 1.5);
    var ht = new V3(P.headTop[0], P.headTop[1] + 4, P.headTop[2] - 1.5);
    var htGeo = C.tube([hb, ht], {
      radial: 26,
      tubular: 24,
      radius: function (t) {
        // a hydroformed head tube: fatter at the two tube junctions, slimmer
        // between them, which also swallows the tube ends
        var base = 24 + 2.2 * (1 - t);
        var top = Math.exp(-Math.pow((t - 0.24) / 0.15, 2)) * 5.5;
        var bot = Math.exp(-Math.pow((t - 0.16) / 0.15, 2)) * 6.5;
        return base + top + bot;
      },
      color: paintAt,
      capStart: true,
      capEnd: true,
      up: new V3(0, 0, 1),
    });
    C.attach(headTube, new T.Mesh(htGeo, M.framePaint), "head-tube-shell");

    // ---- rear triangle, both sides (a reflection, not a rotation)
    ["l", "r"].forEach(function (side) {
      var s = side === "l" ? 1 : -1;
      var cs = C.part("chainstay-" + side, {
        label: "后下叉 / Chainstay (" + (side === "l" ? "左" : "右") + ")",
        group: "frame",
        desc: "五通到后勾爪的锥形后下叉，向外弓起以避开牙盘与轮胎。",
        material: "paint-frame-gradient",
        explode: [s * 1.0, -0.25, -1],
        explodeScale: 0.5,
      });
      frame.add(cs);
      var csGeo = C.tube(
        [
          new V3(s * F.chainstayXBB, P.bb[1] + 4, P.bb[2] - 6),
          new V3(s * (F.chainstayXBB + 14), 340, 300),
          new V3(s * (F.chainstayXAxle - 6), 358, 120),
          new V3(s * F.chainstayXAxle, P.rearAxle[1], P.rearAxle[2] - 14),
        ],
        {
          radial: 18,
          tubular: 26,
          radius: function (t) {
            return { rx: 13 - 4 * t, rz: 17 - 6 * t };
          },
          color: paintAt,
          capStart: true,
          capEnd: true,
          up: new V3(0, 1, 0),
        }
      );
      C.attach(cs, new T.Mesh(csGeo, M.framePaint), "chainstay-" + side + "-shell");

      var ss = C.part("seatstay-" + side, {
        label: "后上叉 / Seatstay (" + (side === "l" ? "左" : "右") + ")",
        group: "frame",
        desc: "座管簇到后勾爪的细后上叉。",
        material: "paint-frame-gradient",
        explode: [s * 1.0, 1.0, -1],
        explodeScale: 0.5,
      });
      frame.add(ss);
      var ssGeo = C.tube(
        [
          new V3(s * F.seatstayXTop, P.seatCluster[1] - 4, P.seatCluster[2] + 2),
          new V3(s * (F.seatstayXTop + 16), 600, 250),
          new V3(s * (F.seatstayXAxle - 4), 460, 80),
          new V3(s * F.seatstayXAxle, P.rearAxle[1] + 6, P.rearAxle[2] - 10),
        ],
        {
          radial: 16,
          tubular: 24,
          radius: function (t) {
            return { rx: 9.5 - 3 * t, rz: 13 - 4.5 * t };
          },
          color: paintAt,
          capStart: true,
          capEnd: true,
          up: new V3(0, 1, 0),
        }
      );
      C.attach(ss, new T.Mesh(ssGeo, M.framePaint), "seatstay-" + side + "-shell");
    });

    // ---- bottom bracket shell
    var bbPart = C.part("bottom-bracket-shell", {
      label: "五通 / Bottom bracket shell",
      group: "frame",
      desc: "73mm 五通套管，两端为螺纹式中轴轴承碗。",
      material: "paint-frame-gradient",
      explode: [0, -1, 0],
      explodeScale: 0.35,
    });
    frame.add(bbPart);
    var bbGeo = C.tube(
      [new V3(-F.bbShellWidth / 2 - 3, P.bb[1], P.bb[2]), new V3(F.bbShellWidth / 2 + 3, P.bb[1], P.bb[2])],
      {
        radial: 24,
        tubular: 4,
        radius: 25,
        color: paintAt,
        capStart: true,
        capEnd: true,
        up: new V3(0, 1, 0),
      }
    );
    C.attach(bbPart, new T.Mesh(bbGeo, M.framePaint), "bb-shell");
    [-1, 1].forEach(function (s) {
      var cup = new T.Mesh(C.revolvedX([[17, 0], [23, 0], [23, 5], [17.5, 5]], 24), M.anodized);
      cup.position.set(s * (F.bbShellWidth / 2 + 2.5), P.bb[1], P.bb[2]);
      C.attach(bbPart, cup, "bb-cup-" + (s > 0 ? "l" : "r"));
    });

    // ---- rear dropouts + derailleur hanger
    ["l", "r"].forEach(function (side) {
      var s = side === "l" ? 1 : -1;
      var dp = C.part("dropout-" + side, {
        label: "后勾爪 / Rear dropout (" + (side === "l" ? "左" : "右") + ")",
        group: "frame",
        desc: "锻造后勾爪，带 12mm 桶轴穿孔" + (side === "r" ? "与变速器吊耳" : "") + "。",
        material: "paint-frame-gradient",
        explode: [s * 1, -1, -1],
        explodeScale: 0.4,
      });
      frame.add(dp);
      var outline = [
        [-18, -26],
        [16, -30],
        [26, -6],
        [18, 22],
        [-14, 26],
        [-24, 4],
      ];
      var plate = new T.Mesh(C.slab(outline, 9, { bevel: 1.4, bevelSize: 1.2 }), M.framePaint);
      plate.rotation.y = Math.PI / 2;
      plate.position.set(s * F.chainstayXAxle, P.rearAxle[1] - 6, P.rearAxle[2] - 10);
      C.attach(dp, plate, "dropout-plate-" + side);
      var axleHole = new T.Mesh(new T.CylinderGeometry(6.4, 6.4, 12, 18), M.anodized);
      axleHole.rotation.z = Math.PI / 2;
      axleHole.position.set(s * F.chainstayXAxle, P.rearAxle[1], P.rearAxle[2]);
      C.attach(dp, axleHole, "dropout-axle-boss-" + side);

      if (side === "r") {
        var hanger = new T.Mesh(C.slab(
          [
            [0, -14],
            [10, -18],
            [20, -2],
            [10, 14],
            [0, 10],
          ],
          5,
          { bevel: 0.8 }
        ), M.alloy);
        hanger.rotation.y = Math.PI / 2;
        hanger.position.set(-F.chainstayXAxle - 9, P.rearAxle[1] - 22, P.rearAxle[2] - 16);
        C.attach(dp, hanger, "derailleur-hanger");
      }
    });

    // ---- headset: two cups, a spacer stack and a top cap, all threaded on the
    // steering axis so nothing can drift off the steerer
    var headset = C.part("headset", {
      label: "碗组 + 垫圈 / Headset",
      group: "frame",
      desc: "上下碗组轴承、2 只垫圈与顶盖，全部套在竖管轴线上。",
      material: "metal-anodized-black",
      explode: [0, 1, 0.4],
      explodeScale: 0.9,
    });
    frame.add(headset);
    var axisUp = new V3(0, P.headTop[1] - P.headBottom[1], P.headTop[2] - P.headBottom[2]).normalize();
    function axisPointAtY(y) {
      var t = (y - P.headBottom[1]) / (P.headTop[1] - P.headBottom[1]);
      return new V3(0, y, P.headBottom[2] + (P.headTop[2] - P.headBottom[2]) * t);
    }
    function steerRing(y, rOut, rIn, h, mat, name) {
      var geo = C.revolvedX(
        [
          [rIn, -h / 2],
          [rOut, -h / 2],
          [rOut, h / 2],
          [rIn, h / 2],
        ],
        28
      );
      var m = new T.Mesh(geo, mat);
      m.quaternion.setFromUnitVectors(new V3(1, 0, 0), axisUp);
      m.position.copy(axisPointAtY(y));
      C.attach(headset, m, name);
      return m;
    }
    steerRing(P.headTop[1] + 4, 23, 16.8, 12, M.anodized, "headset-top-cup");
    steerRing(P.headBottom[1] - 4, 25, 17.2, 12, M.anodized, "headset-bottom-cup");
    steerRing(950, 18.4, 16.9, 9, M.anodized, "headset-spacer-0");
    steerRing(959, 18.4, 16.9, 7, M.anodized, "headset-spacer-1");
    steerRing(1000, 18.2, 7.5, 6, M.anodized, "headset-top-cap");

    // ---- seat clamp
    var clamp = C.part("seat-clamp", {
      label: "座管夹 / Seat clamp",
      group: "frame",
      desc: "34.9mm 座管夹，带快拆扳手。",
      material: "metal-anodized-black",
      explode: [0, 1, -0.3],
      explodeScale: 0.8,
    });
    frame.add(clamp);
    var seatAxis = new V3(0, P.seatCluster[1] - P.bb[1], P.seatCluster[2] - P.bb[2]).normalize();
    var clampRing = new T.Mesh(new T.CylinderGeometry(20, 20, 14, 26, 1, true), M.anodized);
    clampRing.quaternion.copy(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), seatAxis));
    clampRing.position.set(0, P.seatTubeTop[1] - 5, P.seatTubeTop[2] + 1.6);
    C.attach(clamp, clampRing, "seat-clamp-ring");
    var lever = new T.Mesh(new T.CylinderGeometry(4.5, 4.5, 26, 14), M.alloy);
    lever.rotation.x = Math.PI / 2;
    lever.position.set(0, P.seatTubeTop[1] - 5, P.seatTubeTop[2] + 22);
    C.attach(clamp, lever, "seat-clamp-lever");

    // ---- bottle bosses on the down tube (two threaded inserts)
    var bosses = C.part("bottle-bosses", {
      label: "水壶架螺栓座 / Bottle bosses",
      group: "frame",
      desc: "下管上的两只水壶架螺纹座，是照片中可见的小凸点。",
      material: "metal-anodized-black",
      explode: [0, 0, 1],
      explodeScale: 0.3,
    });
    frame.add(bosses);
    [0.42, 0.66].forEach(function (t, i) {
      var p = new V3(0, 845 + (325 - 845) * t, 900 + (448 - 900) * t);
      var b = new T.Mesh(new T.CylinderGeometry(4.2, 4.2, 5, 12), M.anodized);
      b.rotation.x = Math.PI / 2;
      b.position.set(0, p.y - 34, p.z + 12);
      C.attach(bosses, b, "bottle-boss-" + i);
    });

    // ---- weld beads at the three main junctions
    var welds = C.part("weld-beads", {
      label: "焊缝 / Weld beads",
      group: "frame",
      desc: "头管、五通、座管簇三处的焊道，近景可见的环形凸起。",
      material: "paint-frame-gradient",
      explode: [0, 0, 0],
      explodeScale: 0.15,
    });
    frame.add(welds);
    function bead(pos, dir, r, tubeR, mat) {
      var g = new T.TorusGeometry(tubeR * 0.99, r, 8, 22);
      var m = new T.Mesh(g, mat);
      m.quaternion.setFromUnitVectors(new V3(0, 0, 1), dir.clone().normalize());
      m.position.copy(pos);
      C.attach(welds, m, "weld");
    }
    bead(new V3(0, 800, 878), new V3(0, P.topTubeFront[1] - 795, P.topTubeFront[2] - 610), 2.2, 22, M.framePaint);
    bead(new V3(0, 826, 862), new V3(0, 845 - 826, 900 - 862), 2.4, 27, M.framePaint);
    bead(new V3(0, 358, 430), new V3(0, -20, -100), 2.4, 30, M.framePaint);

    return frame;
  }

  /* ------------------------------------------------------------------- fork */

  function buildFork(root, M) {
    var fork = new T.Group();
    fork.name = "forkAssembly";
    root.add(fork);

    var legBottom = new V3(P.legBottom[0], P.legBottom[1], P.legBottom[2]);
    var legTop = new V3(P.legTop[0], P.legTop[1], P.legTop[2]);
    var legDir = legTop.clone().sub(legBottom).normalize();
    var sealPoint = legBottom.clone().lerp(legTop, 0.53);

    // crown: spans both legs, sits under the head tube
    var crown = C.part("fork-crown", {
      label: "前叉肩盖 / Fork crown",
      group: "fork",
      desc: "锻造叉肩，两侧压入 35mm 内管，顶部为气压气室盖与回弹旋钮。",
      material: "metal-anodized-black",
      explode: [0, 0.4, 1],
      explodeScale: 0.7,
    });
    fork.add(crown);
    // The crown is a bridge across both legs with a steerer collar on top. A
    // swept round section here reads as a blob under a studio key light; a
    // chamfered block with a collar reads as forged alloy.
    var crownZ = P.crown[2] + 26;
    var crownY = P.crown[1] + 2;
    var crownGeo = C.slab(
      [
        [-F.forkLegX - 20, -16],
        [F.forkLegX + 20, -16],
        [F.forkLegX + 12, 14],
        [10, 18],
        [-10, 18],
        [-F.forkLegX - 12, 14],
      ],
      34,
      { bevel: 8, bevelSize: 7, bevelSegments: 3 }
    );
    crownGeo.rotateY(Math.PI / 2);
    var crownMesh = new T.Mesh(crownGeo, M.anodized);
    crownMesh.position.set(0, crownY + 2, crownZ - 6);
    C.attach(crown, crownMesh, "fork-crown-body");

    var crownCollar = new T.Mesh(C.revolvedY([[0, 0], [30, 0], [27, 10], [22, 20], [17.6, 26], [0, 27]], 24), M.anodized);
    crownCollar.position.set(0, crownY + 8, crownZ - 12);
    C.attach(crown, crownCollar, "fork-crown-collar");

    // steerer inside the head tube
    var steerer = C.part("fork-steerer", {
      label: "前叉竖管 / Steerer",
      group: "fork",
      desc: "1-1/8 到 1.5 锥形竖管，贯穿头管并连接把立。",
      material: "metal-anodized-black",
      explode: [0, 1, 0.5],
      explodeScale: 0.8,
    });
    fork.add(steerer);
    var steererBottom = new V3(0, P.headBottom[1] - 6, P.headBottom[2] + 2.3);
    var steererTop = new V3(0, 1000, P.headTop[2] - 27);
    var steerMesh = new T.Mesh(
      C.tube([steererBottom, steererTop], {
        radial: 20,
        tubular: 2,
        radius: function (t) {
          return 17.2 - 1.2 * t;
        },
        up: new V3(0, 0, 1),
      }),
      M.anodized
    );
    C.attach(steerer, steerMesh, "steerer-tube");

    // crown controls: air cap and rebound knob, seated on the bridge
    var airCap = new T.Mesh(C.revolvedY([[0, 0], [7, 0], [7, 3], [5.2, 6], [0, 7]], 20), M.alloy);
    airCap.position.set(-22, crownY + 24, crownZ - 8);
    C.attach(crown, airCap, "fork-air-cap");

    var knob = new T.Mesh(new T.CylinderGeometry(7, 7, 5, 16), M.accent);
    knob.position.set(22, crownY + 24, crownZ - 8);
    C.attach(crown, knob, "fork-rebound-knob");

    // stanchions (chrome) + lowers (anodised black), one pair each
    [-1, 1].forEach(function (s, idx) {
      var side = s > 0 ? "l" : "r";
      var stan = C.part("fork-stanchion-" + side, {
        label: "前叉内管 / Stanchion (" + (side === "l" ? "左" : "右") + ")",
        group: "fork",
        desc: "35mm 镀铬内管，在尘封上方外露约 150mm。",
        material: "metal-chrome",
        explode: [s, 0.2, 1],
        explodeScale: 0.9,
      });
      fork.add(stan);
      var top = legTop.clone();
      var bot = sealPoint.clone().lerp(legBottom, -0.12);
      top.x = s * F.forkLegX;
      bot.x = s * F.forkLegX;
      var stanMesh = new T.Mesh(
        C.tube([bot, top], {
          radial: 20,
          tubular: 2,
          radius: 17.5,
          up: new V3(0, 0, 1),
        }),
        M.chrome
      );
      C.attach(stan, stanMesh, "stanchion-" + side);

      var low = C.part("fork-lower-" + side, {
        label: "前叉下管 / Lower leg (" + (side === "l" ? "左" : "右") + ")",
        group: "fork",
        desc: "锻造下管，带 15mm 桶轴勾爪与刹车线导向。",
        material: "metal-anodized-black",
        explode: [s, -0.4, 1],
        explodeScale: 0.6,
      });
      fork.add(low);
      var lowerTop = sealPoint.clone();
      var lowerBot = legBottom.clone();
      lowerTop.x = s * F.forkLegX;
      lowerBot.x = s * F.forkLegX;
      var lowGeo = C.tube([lowerBot, lowerTop], {
        radial: 22,
        tubular: 14,
        radius: function (t) {
          return { rx: 22 - 2 * t, rz: 24 - 3 * t };
        },
        capStart: true,
        capEnd: true,
        up: new V3(0, 0, 1),
      });
      C.attach(low, new T.Mesh(lowGeo, M.anodized), "lower-leg-" + side);

      // dust wiper
      var wiper = new T.Mesh(new T.CylinderGeometry(19.5, 19, 12, 22, 1, true), M.darkAlloy);
      wiper.quaternion.setFromUnitVectors(new V3(0, 1, 0), lowerTop.clone().sub(lowerBot).normalize());
      wiper.position.copy(lowerTop).addScaledVector(lowerTop.clone().sub(lowerBot).normalize(), -1);
      C.attach(low, wiper, "wiper-" + side);

      // dropout boss
      var boss = new T.Mesh(new T.CylinderGeometry(13, 13, 20, 16), M.anodized);
      boss.rotation.z = Math.PI / 2;
      boss.position.set(s * (F.forkLegX + 2), lowerBot.y, lowerBot.z);
      C.attach(low, boss, "dropout-boss-" + side);
    });

    // arch bridging the two lowers
    var arch = C.part("fork-arch", {
      label: "叉桥 / Fork arch",
      group: "fork",
      desc: "连接左右下管的叉桥，前刹油管从此处穿过。",
      material: "metal-anodized-black",
      explode: [0, -0.6, 1],
      explodeScale: 0.6,
    });
    fork.add(arch);
    var archY = sealPoint.y - 26;
    var archZ = sealPoint.z + 6;
    var archGeo = C.tube(
      [
        new V3(-F.forkLegX - 6, archY - 10, archZ),
        new V3(-F.forkLegX, archY, archZ + 4),
        new V3(0, archY + 6, archZ + 9),
        new V3(F.forkLegX, archY, archZ + 4),
        new V3(F.forkLegX + 6, archY - 10, archZ),
      ],
      {
        radial: 16,
        tubular: 20,
        radius: function (t) {
          return { rx: 13, rz: 16 - 4 * Math.abs(t - 0.5) * 2 };
        },
        capStart: true,
        capEnd: true,
        up: new V3(0, 0, 1),
      }
    );
    C.attach(arch, new T.Mesh(archGeo, M.anodized), "fork-arch-body");

    // 15 mm thru axle
    var axle = C.part("front-axle", {
      label: "前桶轴 / Front thru-axle",
      group: "fork",
      desc: "15×110mm 桶轴，右侧带快拆扳手。",
      material: "metal-alloy",
      explode: [-1, 0, 0],
      explodeScale: 1.2,
    });
    fork.add(axle);
    var axleGeo = new T.CylinderGeometry(7.5, 7.5, F.forkLegX * 2 + 16, 18);
    var axleMesh = new T.Mesh(axleGeo, M.alloy);
    axleMesh.rotation.z = Math.PI / 2;
    axleMesh.position.set(-4, P.frontAxle[1], P.frontAxle[2]);
    C.attach(axle, axleMesh, "front-axle-shaft");
    var axleLever = new T.Mesh(C.slab(
      [
        [-6, -3],
        [6, -3],
        [7, 26],
        [-2, 28],
      ],
      7,
      { bevel: 1.2 }
    ), M.anodized);
    axleLever.rotation.y = Math.PI / 2;
    axleLever.position.set(-F.forkLegX - 10, P.frontAxle[1] - 26, P.frontAxle[2] + 2);
    C.attach(axle, axleLever, "front-axle-lever");

    return fork;
  }

  BIKE.buildFrame = buildFrame;
  BIKE.buildFork = buildFork;
  BIKE.paintAt = paintAt;
})();
