/* =============================================================================
 * Wheels: tyre with tread blocks, hollow rim, 32-spoke 3-cross build, hubs,
 * disc rotors with a real spider and cooling slots, valves.
 *
 * Each wheel group is authored with its axle along X at the local origin and
 * then positioned on the frame, so wheel radius/offset live in one place.
 * ========================================================================== */
(function () {
  "use strict";
  var BIKE = (window.BIKE = window.BIKE || {});
  var T = window.THREE;
  var C = BIKE.core;
  var P = BIKE.PARAMS;
  var V3 = T.Vector3;
  var W = P.wheel;

  var R_TYRE = W.tyreOuterR;
  var R_BEAD = W.rimBeadR;
  var R_RIM_OUT = W.rimOuterR;

  function buildTyre(M) {
    var g = C.part("tyre", {
      label: "外胎 / Tyre",
      group: "wheel",
      desc: "29×2.25 越野外胎：圆弧胎冠、双排错位低齿块与胎肩齿，胎侧有极细的模具线。",
      material: "rubber-tyre",
      explode: [0, 0, 0],
      explodeScale: 0,
      detachable: false,
    });
    // hollow carcass: the profile runs from one bead, over the tread, to the other
    var half = [
      [R_BEAD, 10.5],
      [R_BEAD + 9, 22.0],
      [R_BEAD + 24, 27.5],
      [R_BEAD + 40, 26.0],
      [R_TYRE - 10.5, 20.0],
      [R_TYRE - 3.0, 10.5],
      [R_TYRE - 1.2, 0.0],
    ];
    var profile = half.concat(
      half
        .slice(0, -1)
        .reverse()
        .map(function (p) {
          return [p[0], -p[1]];
        })
    );
    // reorder so the revolved surface closes contiguously (negatives first)
    var ordered = [];
    for (var i = profile.length - 1; i >= 0; i--) ordered.push(profile[i]);
    // add the inner bead wall so the tyre reads as a closed torus section
    ordered.push([R_BEAD - 2, -10.5]);
    ordered.push([R_BEAD - 2, 10.5]);
    ordered.push([R_BEAD, 10.5]);

    var tyreGeo = C.revolvedX(ordered, 96);
    var mat = M.rubber.clone();
    mat.side = T.DoubleSide;
    C.attach(g, new T.Mesh(tyreGeo, mat), "tyre-carcass");

    // Tread blocks: low and wide, alternating rows, each row sitting on the tyre's
    // actual crown radius at that lateral offset. A constant radius makes the
    // shoulder blocks stick out past the sidewall and read as spikes.
    var lug = new T.BoxGeometry(13.0, 2.6, 8.2);
    lug.translate(0, 0.9, 0);
    var lugs = [];
    var rows = [-17.5, -6, 6, 17.5];
    rows.forEach(function (xoff, ri) {
      var crownR = R_TYRE - 1.2 - Math.pow(Math.abs(xoff) / 28, 2) * 26;
      var count = ri % 2 === 0 ? 30 : 32;
      for (var k = 0; k < count; k++) {
        var a = (k / count) * Math.PI * 2 + (ri % 2 ? Math.PI / count : 0);
        var rad = crownR - 1.9;
        var pos = new V3(xoff, Math.cos(a) * rad, Math.sin(a) * rad);
        var q = new T.Quaternion();
        var up = new V3(0, Math.cos(a), Math.sin(a));
        var tangent = new V3(0, -Math.sin(a), Math.cos(a));
        var basis = new T.Matrix4().makeBasis(
          new V3(1, 0, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 0, 1), tangent)),
          up,
          new V3(0, 0, 1).clone()
        );
        q.setFromRotationMatrix(basis);
        var m = new T.Matrix4().compose(pos, q, new V3(1, 1, 1));
        lugs.push(m);
      }
    });
    C.attach(g, C.instanced(lug, M.rubber, lugs, "tread-blocks"), "tyre-tread-blocks");
    return g;
  }

  function buildRim(M) {
    var g = C.part("rim", {
      label: "车圈 / Rim",
      group: "wheel",
      desc: "30mm 内宽铝合金车圈，24mm 深，无刹车边（碟刹专用），圈内可见条帽。",
      material: "metal-rim-black",
      explode: [0, 0, 0],
      explodeScale: 0,
      detachable: false,
    });
    var halfW = W.rimWidthOuter / 2;
    var halfWi = W.rimWidthInner / 2;
    var rIn = R_RIM_OUT - W.rimDepth;
    var profile = [
      [R_BEAD + 6, -halfW],
      [R_RIM_OUT - 3, -halfW + 1],
      [R_RIM_OUT, -halfW + 4.5],
      [R_RIM_OUT, -halfWi + 1.2],
      [R_RIM_OUT - 4.5, -halfWi],
      [rIn + 3, -halfWi - 0.6],
      [rIn, -halfWi + 3],
      [rIn, halfWi - 3],
      [rIn + 3, halfWi + 0.6],
      [R_RIM_OUT - 4.5, halfWi],
      [R_RIM_OUT, halfWi - 1.2],
      [R_RIM_OUT, halfW - 4.5],
      [R_RIM_OUT - 3, halfW - 1],
      [R_BEAD + 6, halfW],
    ];
    var geo = C.revolvedX(profile, 96);
    var mat = M.rimBlack.clone();
    mat.side = T.DoubleSide;
    C.attach(g, new T.Mesh(geo, mat), "rim-shell");

    // rim joint / decal ring: a thin band of lighter anodising
    var band = C.revolvedX(
      [
        [rIn + 2.2, -3.2],
        [rIn + 2.2, 3.2],
      ],
      96
    );
    var bandMesh = new T.Mesh(band, M.darkAlloy);
    bandMesh.material.side = T.DoubleSide;
    C.attach(g, bandMesh, "rim-band");
    return g;
  }

  function buildHub(M, isFront, rotorR) {
    var g = C.part("hub", {
      label: "花鼓 / Hub",
      group: "wheel",
      desc: (isFront ? "15×110 前花鼓，六孔碟刹座。" : "12×148 后花鼓，六孔碟刹座 + 11 速塔基。"),
      material: "metal-anodized-black",
      explode: [0, 0, 0],
      explodeScale: 0,
      detachable: false,
    });
    var half = (isFront ? W.frontHubWidth : W.rearHubWidth) / 2;
    var shellR = isFront ? 17 : 19;
    var flangeR = isFront ? 30 : 32;
    var flangeX = half - 12;

    var shell = new T.Mesh(new T.CylinderGeometry(shellR, shellR, half * 2 - 14, 24), M.anodized);
    shell.rotation.z = Math.PI / 2;
    C.attach(g, shell, "hub-shell");

    [-1, 1].forEach(function (s) {
      var fl = new T.Mesh(new T.CylinderGeometry(flangeR, flangeR, 3.4, 28), M.anodized);
      fl.rotation.z = Math.PI / 2;
      fl.position.x = s * flangeX;
      C.attach(g, fl, "hub-flange-" + (s > 0 ? "p" : "n"));
      var cap = new T.Mesh(C.revolvedX([[6, 0], [11, 0], [11, s * 4], [6.5, s * 4]], 20), M.alloy);
      cap.position.x = s * (half + 2);
      C.attach(g, cap, "hub-endcap-" + (s > 0 ? "p" : "n"));
    });

    if (!isFront) {
      // freehub body + cassette lockring, drive side is -X
      var free = new T.Mesh(new T.CylinderGeometry(18, 18, 38, 22), M.anodized);
      free.rotation.z = Math.PI / 2;
      free.position.x = -half + 6;
      C.attach(g, free, "freehub-body");
      var lock = new T.Mesh(C.revolvedX([[7, 0], [15, 0], [15, 5], [7, 5]], 20), M.alloy);
      lock.position.x = -half - 12;
      C.attach(g, lock, "cassette-lockring");
    }

    // 6-bolt rotor mount on the non-drive side (+X), opposite the cassette
    var mount = new T.Mesh(C.revolvedX([[12, 0], [26, 0], [26, 4], [12, 4]], 20), M.anodized);
    mount.position.x = half - (isFront ? 6 : 8);
    C.attach(g, mount, "rotor-mount");
    return g;
  }

  function buildSpokes(M, isFront) {
    var g = C.part("spokes", {
      label: "辐条 / Spokes",
      group: "wheel",
      desc: "32 根 3 交叉编织的细不锈钢辐条 + 铜条帽，轮组的视觉密度全靠它们。",
      material: "metal-steel",
      explode: [0, 0, 0],
      explodeScale: 0,
      detachable: false,
    });
    var half = (isFront ? W.frontHubWidth : W.rearHubWidth) / 2;
    var flangeX = half - 12;
    var flangeR = isFront ? 30 : 32;
    var rimR = R_RIM_OUT - 9;
    var count = W.spokeCount;
    var lead = THREE.MathUtils.degToRad(67.5);

    var mats = [];
    var nipples = [];
    for (var k = 0; k < count; k++) {
      var leftSide = k % 2 === 0;
      var xf = (leftSide ? 1 : -1) * flangeX;
      var rimAngle = (k / count) * Math.PI * 2;
      var j = Math.floor(k / 2);
      var dir = j % 2 === 0 ? 1 : -1;
      var hubAngle = rimAngle + dir * lead;
      var hub = new V3(xf, Math.cos(hubAngle) * flangeR, Math.sin(hubAngle) * flangeR);
      var rim = new V3(0, Math.cos(rimAngle) * rimR, Math.sin(rimAngle) * rimR);
      var o = C.orient(hub, rim);
      mats.push(
        C.mat4(o.mid, o.quat, new V3(1, o.len, 1))
      );
      var nipPos = hub.clone().lerp(rim, 0.965);
      nipples.push(C.mat4(nipPos, o.quat, new V3(1, 1, 1)));
    }
    var spokeGeo = new T.CylinderGeometry(1.05, 1.05, 1, 6, 1, false);
    var spokes = C.instanced(spokeGeo, M.steel, mats, "spoke-set");
    C.attach(g, spokes, "spoke-set");
    var nipGeo = new T.CylinderGeometry(2.0, 1.7, 9, 6);
    C.attach(g, C.instanced(nipGeo, M.alloy, nipples, "nipples"), "nipple-set");
    return g;
  }

  function buildRotor(M, radius, label) {
    var g = C.part("rotor", {
      label: "碟片 / " + label,
      group: "brake",
      desc: "六孔浮动碟片，带散热开槽与六爪蜘蛛座；银色是照片里最亮的小面积高光。",
      material: "metal-steel",
      explode: [1, 0, 0],
      explodeScale: 1.6,
    });
    var outer = [];
    var inner = [];
    var waves = 12;
    for (var i = 0; i < waves; i++) {
      var a = (i / waves) * Math.PI * 2;
      var a2 = ((i + 0.5) / waves) * Math.PI * 2;
      outer.push([Math.cos(a) * radius, Math.sin(a) * radius]);
      outer.push([Math.cos(a2) * (radius - 1.5), Math.sin(a2) * (radius - 1.5)]);
    }
    var bandInner = radius - 22;
    var holes = [];
    // spider: six arms leave the centre and reach the band
    var armCount = 6;
    for (var k = 0; k < armCount; k++) {
      var a0 = (k / armCount) * Math.PI * 2;
      var a1 = ((k + 1) / armCount) * Math.PI * 2;
      var mid = (a0 + a1) / 2;
    }
    // central cut-outs between the arms (keeps the spider readable)
    for (var s = 0; s < armCount; s++) {
      var c0 = (s / armCount) * Math.PI * 2 + 0.16;
      var c1 = ((s + 1) / armCount) * Math.PI * 2 - 0.16;
      var pts = [];
      var rIn = 20;
      var rOut = bandInner - 4;
      var seg = 8;
      for (var q = 0; q <= seg; q++) {
        var aa = c0 + ((c1 - c0) * q) / seg;
        pts.push([Math.cos(aa) * rOut, Math.sin(aa) * rOut]);
      }
      for (var q2 = seg; q2 >= 0; q2--) {
        var ab = c0 + ((c1 - c0) * q2) / seg;
        pts.push([Math.cos(ab) * rIn, Math.sin(ab) * rIn]);
      }
      holes.push(pts);
    }
    // cooling slots in the braking band
    var slots = 14;
    for (var v = 0; v < slots; v++) {
      var sa = (v / slots) * Math.PI * 2;
      var dr = radius - 12;
      var w = 0.028;
      slotsPts(sa - w, sa + w, dr, bandInner + 2, (v % 2 ? 1 : 0.55), holes);
    }
    function slotsPts(a0, a1, rOut, rIn, len, acc) {
      var pts = [];
      var rr0 = bandInner + 3;
      var rr1 = bandInner + 3 + (rOut - bandInner - 4) * len;
      var seg = 4;
      for (var q = 0; q <= seg; q++) {
        var aa = a0 + ((a1 - a0) * q) / seg;
        pts.push([Math.cos(aa) * rr1, Math.sin(aa) * rr1]);
      }
      pts.push([Math.cos(a1) * rr0, Math.sin(a1) * rr0]);
      pts.push([Math.cos(a0) * rr0, Math.sin(a0) * rr0]);
      acc.push(pts);
    }
    var shape = new T.Shape();
    outer.forEach(function (pt, i) {
      if (i === 0) shape.moveTo(pt[0], pt[1]);
      else shape.lineTo(pt[0], pt[1]);
    });
    shape.closePath();
    holes.forEach(function (h) {
      var path = new T.Path();
      h.forEach(function (pt, i) {
        if (i === 0) path.moveTo(pt[0], pt[1]);
        else path.lineTo(pt[0], pt[1]);
      });
      path.closePath();
      shape.holes.push(path);
    });
    var geo = new T.ExtrudeGeometry(shape, {
      depth: 1.9,
      bevelEnabled: true,
      bevelThickness: 0.35,
      bevelSize: 0.35,
      bevelSegments: 1,
      curveSegments: 8,
      steps: 1,
    });
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    var disc = new T.Mesh(geo, M.steel);
    disc.castShadow = true;
    disc.receiveShadow = true;
    g.add(disc);
    disc.name = "rotor-disc";

    // six mounting bolts
    var boltGeo = new T.CylinderGeometry(2.6, 2.6, 3, 10);
    boltGeo.rotateZ(Math.PI / 2);
    var mats = [];
    for (var b = 0; b < 6; b++) {
      var ba = (b / 6) * Math.PI * 2 + 0.2;
      mats.push(
        C.mat4(new V3(0, Math.cos(ba) * 15.5, Math.sin(ba) * 15.5), new T.Quaternion(), new V3(1, 1, 1))
      );
    }
    C.attach(g, C.instanced(boltGeo, M.alloy, mats, "rotor-bolts"), "rotor-bolts");
    return g;
  }

  /** One complete wheel at the given axle position. */
  function buildWheel(root, M, opts) {
    var isFront = opts.isFront;
    var wheel = new T.Group();
    wheel.name = (isFront ? "front" : "rear") + "Wheel";
    wheel.position.set(opts.axle[0], opts.axle[1], opts.axle[2]);
    root.add(wheel);

    var tyre = buildTyre(M);
    var rim = buildRim(M);
    var hub = buildHub(M, isFront, opts.rotorR);
    var spokes = buildSpokes(M, isFront);
    var rotor = buildRotor(M, opts.rotorR, isFront ? "180mm 前碟" : "160mm 后碟");
    rotor.position.x = isFront ? (W.frontHubWidth / 2 - 6) : (W.rearHubWidth / 2 - 6);

    var valve = C.part("valve", {
      label: "气嘴 / Valve",
      group: "wheel",
      desc: "美式气嘴与气嘴帽。",
      material: "metal-alloy",
      explode: [0, 0, 0],
      explodeScale: 0,
      detachable: false,
    });
    var valveBody = new T.Mesh(new T.CylinderGeometry(3.1, 3.1, 22, 10), M.alloy);
    valveBody.position.set(0, R_RIM_OUT - 26, 0);
    C.attach(valve, valveBody, "valve-stem");
    var valveCap = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 6, 10), M.anodized);
    valveCap.position.set(0, R_RIM_OUT - 37, 0);
    C.attach(valve, valveCap, "valve-cap");
    valve.position.set(0, 0, 0);
    valve.rotation.x = 0.36;

    [tyre, rim, hub, spokes, rotor, valve].forEach(function (p) {
      var nm = p.name;
      p.name = (isFront ? "front-": "rear-") + nm;
      p.userData.label = (isFront ? "前轮 " : "后轮 ") + p.userData.label;
      wheel.add(p);
    });

    if (opts.tagLabels) {
      tyre.userData.label = "前轮外胎 / Front tyre";
    }
    return wheel;
  }

  BIKE.buildWheel = buildWheel;
})();
