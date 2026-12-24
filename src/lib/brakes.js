/* =============================================================================
 * Disc brake calipers + mounting hardware.
 * ========================================================================== */
(function () {
  "use strict";
  var BIKE = (window.BIKE = window.BIKE || {});
  var T = window.THREE;
  var C = BIKE.core;
  var P = BIKE.PARAMS;
  var V3 = T.Vector3;

  function caliper(root, M, opts) {
    var axle = opts.axle;
    var a = THREE.MathUtils.degToRad(opts.angleDeg);
    var r = opts.radius;
    var y = axle[1] + Math.cos(a) * r;
    var z = axle[2] + Math.sin(a) * r;
    var x = opts.x;

    var g = C.part(opts.id, {
      label: opts.label,
      group: "brake",
      desc: opts.desc,
      material: "metal-anodized-black",
      explode: [1, 0.2, 0],
      explodeScale: 1.3,
    });
    root.add(g);

    // two-piece body straddling the rotor
    [-1, 1].forEach(function (s) {
      var half = new T.Mesh(
        C.slab(
          [
            [-26, -16],
            [22, -22],
            [30, 10],
            [4, 24],
            [-24, 16],
          ],
          18,
          { bevel: 3, bevelSegments: 2 }
        ),
        M.anodized
      );
      half.rotation.y = Math.PI / 2;
      half.rotation.x = -a + Math.PI / 2;
      half.position.set(x + s * 15, y, z);
      C.attach(g, half, opts.id + "-half-" + (s > 0 ? "outer" : "inner"));
    });

    // pistons poking out of the inner half (visible in close-ups)
    [-1, 1].forEach(function (s) {
      var piston = new T.Mesh(new T.CylinderGeometry(9, 9, 7, 16), M.steel);
      piston.rotation.z = Math.PI / 2;
      piston.position.set(x - 4, y + s * 11, z - s * 6);
      C.attach(g, piston, opts.id + "-piston-" + (s > 0 ? "a" : "b"));
    });

    // banjo + hose fitting on top
    var banjo = new T.Mesh(new T.CylinderGeometry(6, 6, 12, 10), M.anodized);
    banjo.position.set(x + 16, y + 18, z - 4);
    banjo.rotation.x = 0.5;
    C.attach(g, banjo, opts.id + "-banjo");

    // mounting bolts
    var boltGeo = new T.CylinderGeometry(4, 4, 9, 6);
    boltGeo.rotateZ(Math.PI / 2);
    var boltMats = [];
    [-1, 1].forEach(function (s) {
      boltMats.push(
        C.mat4(new V3(x + s * 24, y - 8, z - 6), new T.Quaternion(), new V3(1, 1, 1))
      );
    });
    C.attach(g, C.instanced(boltGeo, M.steel, boltMats, opts.id + "-bolts"), opts.id + "-bolts");
    return g;
  }

  function buildBrakes(root, M) {
    caliper(root, M, {
      id: "front-caliper",
      label: "前刹车卡钳 / Front caliper",
      desc: "两活塞液压卡钳，后置安装于前叉下管，夹持 180mm 碟片。",
      axle: P.frontAxle,
      x: P.frame.forkLegX + 16,
      radius: 76,
      angleDeg: 205,
    });
    caliper(root, M, {
      id: "rear-caliper",
      label: "后刹车卡钳 / Rear caliper",
      desc: "两活塞液压卡钳，安装在座叉/后下叉交界内侧，夹持 160mm 碟片。",
      axle: P.rearAxle,
      x: (P.wheel.rearHubWidth / 2) + 4,
      radius: 68,
      angleDeg: 152,
    });
  }

  BIKE.buildBrakes = buildBrakes;
})();
