/* =============================================================================
 * Cockpit (stem, handlebar, grips, brake levers, shifters, hoses) and the
 * saddle / seatpost assembly.
 * ========================================================================== */
(function () {
  "use strict";
  var BIKE = (window.BIKE = window.BIKE || {});
  var T = window.THREE;
  var C = BIKE.core;
  var P = BIKE.PARAMS;
  var V3 = T.Vector3;
  var K = P.cockpit;

  var BAR_Y = K.barY;
  var BAR_Z = K.barZ;
  var HALF_BAR = K.barWidth / 2;

  // The bar is a swept path: backsweep 9 deg and upsweep 5 deg at the tips.
  var BAR_PTS = [
    new V3(-HALF_BAR, BAR_Y + 9, BAR_Z - 62),
    new V3(-HALF_BAR + 70, BAR_Y + 6, BAR_Z - 44),
    new V3(-HALF_BAR + 160, BAR_Y + 2, BAR_Z - 22),
    new V3(-110, BAR_Y, BAR_Z - 6),
    new V3(0, BAR_Y, BAR_Z),
    new V3(110, BAR_Y, BAR_Z - 6),
    new V3(HALF_BAR - 160, BAR_Y + 2, BAR_Z - 22),
    new V3(HALF_BAR - 70, BAR_Y + 6, BAR_Z - 44),
    new V3(HALF_BAR, BAR_Y + 9, BAR_Z - 62),
  ];

  /** Interpolate the bar centreline at a given lateral position. */
  function barAt(x) {
    var pts = BAR_PTS;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i];
      var b = pts[i + 1];
      var lo = Math.min(a.x, b.x);
      var hi = Math.max(a.x, b.x);
      if (x >= lo && x <= hi) {
        var t = Math.abs(b.x - a.x) < 1e-6 ? 0 : (x - a.x) / (b.x - a.x);
        return new V3(x, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
      }
    }
    return pts[0].clone();
  }

  function buildCockpit(root, M) {
    var axis = new V3(
      0,
      P.headTop[1] - P.headBottom[1],
      P.headTop[2] - P.headBottom[2]
    ).normalize();

    /* ---------------------------------------------------------------- stem */
    var stem = C.part("stem", {
      label: "把立 / Stem",
      group: "cockpit",
      desc: "50mm 锻造把立，31.8mm 夹持，四螺栓面板。",
      material: "metal-anodized-black",
      explode: [0, 0.8, 0.6],
      explodeScale: 1.0,
    });
    root.add(stem);
    var clampCenter = new V3(
      0,
      K.stemClampY,
      P.headTop[2] - (K.stemClampY - P.headTop[1]) * 0.409
    );
    var barCenter = barAt(0);
    var midPoint = clampCenter.clone().lerp(barCenter, 0.5);

    // one solid body from the steerer clamp to the bar clamp: narrow at the
    // steerer, wide at the bar, 36 mm beam
    var bodyGeo = C.slab(
      [
        [-24, -10],
        [24, -10],
        [28, 6],
        [-21, 8],
      ],
      36,
      { bevel: 6, bevelSegments: 3 }
    );
    bodyGeo.rotateY(Math.PI / 2);
    var stemBody = new T.Mesh(bodyGeo, M.anodized);
    stemBody.position.copy(midPoint);
    C.attach(stem, stemBody, "stem-body");

    var steererClamp = new T.Mesh(new T.CylinderGeometry(21.5, 21.5, 34, 24), M.anodized);
    steererClamp.quaternion.setFromUnitVectors(new V3(0, 1, 0), axis);
    steererClamp.position.copy(clampCenter);
    C.attach(stem, steererClamp, "stem-steerer-clamp");

    var facePlate = new T.Mesh(
      C.slab(
        [
          [-21, -12],
          [21, -12],
          [21, 12],
          [-21, 12],
        ],
        10,
        { bevel: 3, bevelSegments: 2 }
      ),
      M.anodized
    );
    facePlate.rotation.y = Math.PI / 2;
    facePlate.position.copy(barCenter).add(new V3(0, 0, 17));
    C.attach(stem, facePlate, "stem-faceplate");

    var boltGeo = new T.CylinderGeometry(3.0, 3.0, 7, 6);
    boltGeo.rotateZ(Math.PI / 2);
    var boltMats = [];
    [
      [-13, 14],
      [13, 14],
      [-13, -14],
      [13, -14],
    ].forEach(function (o) {
      boltMats.push(
        C.mat4(new V3(0, barCenter.y + o[0], barCenter.z + 22 + o[1]), new T.Quaternion(), new V3(1, 1, 1))
      );
    });
    C.attach(stem, C.instanced(boltGeo, M.steel, boltMats, "stem-bolts"), "stem-bolts");
    var topCapBolt = new T.Mesh(new T.CylinderGeometry(4, 4, 12, 6), M.steel);
    topCapBolt.quaternion.setFromUnitVectors(new V3(0, 1, 0), axis);
    topCapBolt.position.set(0, K.stemClampY + 14, clampCenter.z - 6);
    C.attach(stem, topCapBolt, "stem-top-cap-bolt");

    /* ----------------------------------------------------------- handlebar */
    var bar = C.part("handlebar", {
      label: "车把 / Handlebar",
      group: "cockpit",
      desc: "760mm 平把，中段 31.8mm 渐变到 22.2mm，后掠 9°、上掠 5°。",
      material: "metal-anodized-black",
      explode: [0, 1, 0.4],
      explodeScale: 1.1,
    });
    root.add(bar);
    var barGeo = C.tube(BAR_PTS, {
      radial: 18,
      tubular: 48,
      radius: function (t) {
        var d = Math.abs(t - 0.5) * 2;
        var clamp = Math.max(0, 1 - d * 4.2);
        return 11.0 + clamp * (K.barClampR - 11.0);
      },
      capStart: true,
      capEnd: true,
      up: new V3(0, 1, 0),
    });
    C.attach(bar, new T.Mesh(barGeo, M.anodized), "bar-shell");

    [-1, 1].forEach(function (s) {
      var end = s > 0 ? BAR_PTS[BAR_PTS.length - 1] : BAR_PTS[0];
      var inner = s > 0 ? BAR_PTS[BAR_PTS.length - 2] : BAR_PTS[1];
      var dir = end.clone().sub(inner).normalize();
      var plug = new T.Mesh(C.revolvedX([[0, 0], [10.5, 0.6], [10.5, 6], [0, 7]], 16), M.darkAlloy);
      plug.position.copy(end);
      plug.quaternion.setFromUnitVectors(new V3(1, 0, 0), s > 0 ? dir : dir.clone().negate());
      C.attach(bar, plug, "bar-end-plug-" + (s > 0 ? "r" : "l"));
    });

    /* --------------------------------------------------------------- grips */
    [-1, 1].forEach(function (s) {
      var grip = C.part("grip-" + (s > 0 ? "r" : "l"), {
        label: "把套 / Grip (" + (s > 0 ? "右" : "左") + ")",
        group: "cockpit",
        desc: "135mm 锁环把套，两端各一道锁环，表面为细密立体防滑纹。",
        material: "rubber-grip",
        explode: [0, 1, 0.5],
        explodeScale: 1.5,
      });
      root.add(grip);
      var end = s > 0 ? BAR_PTS[BAR_PTS.length - 1] : BAR_PTS[0];
      var inner = s > 0 ? BAR_PTS[BAR_PTS.length - 2] : BAR_PTS[1];
      var dirIn = inner.clone().sub(end).normalize(); // points inboard
      var gStart = end.clone().addScaledVector(dirIn, 3);
      var gEnd = end.clone().addScaledVector(dirIn, K.gripLen);
      var gGeo = C.tube([gStart, gStart.clone().lerp(gEnd, 0.5), gEnd], {
        radial: 20,
        tubular: 10,
        radius: function (t) {
          return K.gripR - 1.4 * Math.pow(t, 2.2);
        },
        capStart: true,
        capEnd: true,
        up: new V3(0, 1, 0),
      });
      C.attach(grip, new T.Mesh(gGeo, M.grip), "grip-body");

      // lock-on collars at both ends of the grip
      [0.02, 0.97].forEach(function (t, idx) {
        var collar = new T.Mesh(
          new T.CylinderGeometry(K.gripR + 1.7, K.gripR + 1.7, 7, 20, 1, true),
          M.alloy
        );
        collar.quaternion.setFromUnitVectors(new V3(0, 1, 0), dirIn);
        collar.position.copy(gStart.clone().lerp(gEnd, t));
        C.attach(grip, collar, "grip-collar-" + idx);
      });

      // raised barrel bands: friction modelled as geometry, not a texture
      var bandGeo = new T.TorusGeometry(K.gripR + 0.35, 0.75, 5, 18);
      var bands = [];
      var nBands = 10;
      for (var b = 0; b < nBands; b++) {
        var t2 = 0.1 + (b / (nBands - 1)) * 0.8;
        var q = new T.Quaternion().setFromUnitVectors(new V3(0, 0, 1), dirIn);
        bands.push(C.mat4(gStart.clone().lerp(gEnd, t2), q, new V3(1, 1, 1)));
      }
      C.attach(grip, C.instanced(bandGeo, M.grip, bands, "grip-bands"), "grip-bands");
    });

    /* -------------------------------------------------- brake levers + shifters */
    [-1, 1].forEach(function (s) {
      var clampX = s * 226;
      var at = barAt(clampX);

      var lever = C.part("brake-lever-" + (s > 0 ? "r" : "l"), {
        label: "刹车手柄 / Brake lever (" + (s > 0 ? "右" : "左") + ")",
        group: "cockpit",
        desc: "液压刹车手柄：油壶本体、夹环与可调行程的刹把。",
        material: "metal-anodized-black",
        explode: [0, 0.4, 1],
        explodeScale: 1.5,
      });
      root.add(lever);
      var clamp = new T.Mesh(new T.CylinderGeometry(14.5, 14.5, 17, 20, 1, true), M.anodized);
      clamp.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(0, 0, 1));
      clamp.position.copy(at);
      C.attach(lever, clamp, "lever-clamp");

      // master-cylinder body sits inboard and forward of the clamp
      var body = new T.Mesh(
        C.slab(
          [
            [-26, -13],
            [26, -13],
            [30, 9],
            [12, 26],
            [-16, 24],
            [-30, 6],
          ],
          21,
          { bevel: 4, bevelSegments: 2 }
        ),
        M.anodized
      );
      body.rotation.y = Math.PI / 2;
      body.position.set(clampX - s * 24, at.y - 2, at.z + 12);
      C.attach(lever, body, "lever-reservoir");

      // blade: a slim tapered lever angled down and forward
      var blade = new T.Mesh(
        C.slab(
          [
            [-7, -6],
            [7, -6],
            [5.5, 42],
            [0, 50],
            [-6.5, 44],
          ],
          7,
          { bevel: 2 }
        ),
        M.anodized
      );
      blade.rotation.y = Math.PI / 2;
      blade.rotation.x = -0.62;
      blade.position.set(clampX, at.y - 16, at.z + 30);
      C.attach(lever, blade, "lever-blade");

      var shifter = C.part("shifter-" + (s > 0 ? "r" : "l"), {
        label: "指拨 / Shifter (" + (s > 0 ? "右" : "左") + ")",
        group: "cockpit",
        desc: "11 速指拨：主体、上/下拨杆、线管出口。",
        material: "metal-anodized-black",
        explode: [0, 0.2, 1],
        explodeScale: 1.6,
      });
      root.add(shifter);
      var podAt = barAt(s * 184);
      var pod = new T.Mesh(
        C.slab(
          [
            [-17, -12],
            [17, -12],
            [19, 14],
            [-15, 17],
          ],
          18,
          { bevel: 3 }
        ),
        M.anodized
      );
      pod.rotation.y = Math.PI / 2;
      pod.position.set(s * 184, podAt.y - 6, podAt.z + 6);
      C.attach(shifter, pod, "shifter-pod");
      var trigger = new T.Mesh(
        C.slab(
          [
            [-5, -12],
            [5, -12],
            [4, 18],
            [-4, 18],
          ],
          4,
          { bevel: 1.2 }
        ),
        M.darkAlloy
      );
      trigger.rotation.y = Math.PI / 2;
      trigger.rotation.x = -0.55;
      trigger.position.set(s * 184, podAt.y - 20, podAt.z + 26);
      C.attach(shifter, trigger, "shifter-trigger");
    });

    /* ---------------------------------------------------------------- hoses */
    var hoses = C.part("brake-hoses", {
      label: "刹车油管 / Brake hoses",
      group: "cockpit",
      desc: "前后刹车油管与后变速线管：从车把自然下垂，经头管与下管走线，是照片里最显眼的几条细黑曲线。",
      material: "rubber-hose",
      explode: [0, 0.2, 1],
      explodeScale: 0.8,
    });
    root.add(hoses);

    function hose(points, r, name) {
      var geo = C.tube(points, {
        radial: 8,
        tubular: 40,
        radius: r,
        capStart: true,
        capEnd: true,
        up: new V3(0, 1, 0),
      });
      C.attach(hoses, new T.Mesh(geo, M.cable), name);
    }
    // front brake: left lever -> left fork leg -> front caliper
    hose(
      [
        new V3(240, BAR_Y + 2, BAR_Z - 6),
        new V3(268, BAR_Y - 44, BAR_Z - 24),
        new V3(214, BAR_Y - 118, BAR_Z + 6),
        new V3(128, 800, 916),
        new V3(104, 700, 946),
        new V3(92, 600, 986),
        new V3(84, 520, 1016),
        new V3(76, 450, 1044),
        new V3(68, 412, 1062),
      ],
      4.6,
      "front-brake-hose"
    );
    // rear brake: right lever -> head tube -> down tube -> chainstay
    hose(
      [
        new V3(-240, BAR_Y + 2, BAR_Z - 6),
        new V3(-268, BAR_Y - 48, BAR_Z - 22),
        new V3(-190, BAR_Y - 132, BAR_Z + 12),
        new V3(-96, 830, 900),
        new V3(-30, 720, 820),
        new V3(-14, 600, 690),
        new V3(-8, 480, 560),
        new V3(4, 400, 470),
        new V3(22, 366, 400),
        new V3(38, 352, 330),
        new V3(48, 344, 250),
        new V3(54, 336, 168),
      ],
      4.6,
      "rear-brake-hose"
    );
    // rear derailleur cable: right shifter -> head tube -> down tube -> chainstay
    hose(
      [
        new V3(-184, BAR_Y - 8, BAR_Z - 4),
        new V3(-206, BAR_Y - 62, BAR_Z - 16),
        new V3(-150, BAR_Y - 150, BAR_Z + 24),
        new V3(-70, 850, 888),
        new V3(-26, 740, 800),
        new V3(-16, 620, 700),
        new V3(-18, 500, 596),
        new V3(-26, 400, 492),
        new V3(-40, 372, 410),
        new V3(-54, 356, 320),
        new V3(-62, 342, 220),
        new V3(-68, 330, 120),
        new V3(-72, 320, 30),
      ],
      3.6,
      "derailleur-cable"
    );

    return { stem: stem, bar: bar };
  }

  /* --------------------------------------------------------------- saddle */
  function buildSaddle(root, M) {
    var S = P.saddle;

    var post = C.part("seatpost", {
      label: "座管 / Seatpost",
      group: "saddle",
      desc: "31.6mm 座管，双螺栓座管头，露出约 250mm。",
      material: "metal-anodized-black",
      explode: [0, 1, -0.3],
      explodeScale: 0.9,
    });
    root.add(post);
    var postBase = new V3(0, P.seatTubeTop[1] - 40, P.seatTubeTop[2] + 15.2);
    var postTop = new V3(0, S.topY - 46, S.z - 16);
    var postGeo = C.tube([postBase, postTop], {
      radial: 20,
      tubular: 3,
      radius: P.saddle.postR,
      capStart: true,
      capEnd: true,
      up: new V3(0, 0, 1),
    });
    C.attach(post, new T.Mesh(postGeo, M.anodized), "post-tube");

    // two-bolt head that actually meets the rails
    var head = new T.Mesh(
      C.slab(
        [
          [-15, -30],
          [15, -30],
          [19, 8],
          [10, 30],
          [-10, 30],
          [-19, 8],
        ],
        30,
        { bevel: 4, bevelSegments: 2 }
      ),
      M.anodized
    );
    head.rotation.y = Math.PI / 2;
    head.position.set(0, S.topY - 32, S.z - 6);
    C.attach(post, head, "post-head");

    var postBolts = [];
    [
      [-26, 6],
      [16, 6],
    ].forEach(function (o) {
      postBolts.push(
        C.mat4(new V3(-16, S.topY - 32 + o[0], S.z - 6 + o[1]), new T.Quaternion(), new V3(1, 1, 1))
      );
    });
    var pbGeo = new T.CylinderGeometry(3.6, 3.6, 6, 6);
    pbGeo.rotateZ(Math.PI / 2);
    C.attach(post, C.instanced(pbGeo, M.steel, postBolts, "post-bolts"), "post-bolts");

    var saddle = C.part("saddle", {
      label: "车座 / Saddle",
      group: "saddle",
      desc: "268×142mm MTB 车座：后部宽阔带弧度、前部收窄，黑色合成面皮，可见缝线与下缘包边。",
      material: "upholstery-saddle",
      explode: [0, 1, 0],
      explodeScale: 1.2,
    });
    root.add(saddle);

    // rails: two bent tubes running fore-aft under the shell
    [-1, 1].forEach(function (s) {
      var railPts = [
        new V3(s * 22, S.topY - 44, S.z - 96),
        new V3(s * 30, S.topY - 38, S.z - 70),
        new V3(s * 30, S.topY - 34, S.z + 10),
        new V3(s * 26, S.topY - 30, S.z + 78),
        new V3(s * 18, S.topY - 22, S.z + 104),
      ];
      var rail = new T.Mesh(
        C.tube(railPts, {
          radial: 10,
          tubular: 24,
          radius: 3.5,
          capStart: true,
          capEnd: true,
          up: new V3(1, 0, 0),
        }),
        M.steel
      );
      C.attach(saddle, rail, "saddle-rail-" + (s > 0 ? "l" : "r"));
    });

    // Shell + cover: one lofted body whose section is wide at the tail, pinches at
    // the waist and narrows to the nose, with the crown of each section riding the
    // saddle's top line. A flat extruded outline reads as a plank from every angle.
    var STATIONS = [
      { t: 0.0, w: 15, h: 8, drop: 6 },
      { t: 0.05, w: 46, h: 16, drop: 2 },
      { t: 0.13, w: 65, h: 20, drop: 0 },
      { t: 0.26, w: 71, h: 20, drop: 0 },
      { t: 0.4, w: 65, h: 18, drop: 1 },
      { t: 0.54, w: 48, h: 15, drop: 2 },
      { t: 0.68, w: 33, h: 12, drop: 3 },
      { t: 0.82, w: 24, h: 10, drop: 4 },
      { t: 0.93, w: 18, h: 8, drop: 5 },
      { t: 1.0, w: 11, h: 6, drop: 6 },
    ];
    function stationAt(t) {
      for (var i = 1; i < STATIONS.length; i++) {
        if (t <= STATIONS[i].t) {
          var a = STATIONS[i - 1];
          var b = STATIONS[i];
          var k = (t - a.t) / (b.t - a.t || 1);
          return {
            w: a.w + (b.w - a.w) * k,
            h: a.h + (b.h - a.h) * k,
            drop: a.drop + (b.drop - a.drop) * k,
          };
        }
      }
      return STATIONS[STATIONS.length - 1];
    }
    var tailZ = S.z - S.length * 0.5;
    var noseZ = S.z + S.length * 0.5;
    var seatPath = [];
    for (var st = 0; st <= 16; st++) {
      var t = st / 16;
      var zz = tailZ + (noseZ - tailZ) * t;
      var ss = stationAt(t);
      seatPath.push(new V3(0, S.topY - ss.h + 3 - ss.drop * 0.35, zz));
    }
    var saddleGeo = C.tube(seatPath, {
      radial: 24,
      tubular: 40,
      radius: function (t) {
        var s2 = stationAt(t);
        return { rx: s2.h, rz: s2.w * 0.5 };
      },
      capStart: true,
      capEnd: true,
      up: new V3(0, 1, 0),
    });
    C.attach(saddle, new T.Mesh(saddleGeo, M.saddle), "saddle-shell");

    // a thin welt along the lower edge separates the cover from the base
    var weltPath = [];
    for (var wt = 0; wt <= 16; wt++) {
      var tt = wt / 16;
      var z3 = tailZ + (noseZ - tailZ) * tt;
      var s3 = stationAt(tt);
      weltPath.push(new V3(0, S.topY - s3.h * 0.45 - s3.drop * 0.35, z3));
    }
    var welt = C.tube(weltPath, {
      radial: 10,
      tubular: 40,
      radius: function (t) {
        return { rx: 2.0, rz: stationAt(t).w * 0.5 + 0.5 };
      },
      capStart: true,
      capEnd: true,
      up: new V3(0, 1, 0),
    });
    C.attach(saddle, new T.Mesh(welt, M.saddle), "saddle-welt");

    return { post: post, saddle: saddle };
  }

  BIKE.buildCockpit = buildCockpit;
  BIKE.buildSaddle = buildSaddle;
})();
