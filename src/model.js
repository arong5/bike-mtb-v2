/* =============================================================================
 * Assembly: builds the whole bicycle as one Group whose children are named
 * parts. This is the contract the inspector, the explode and the part list all
 * read, so "what a part is" is defined once, here.
 * ========================================================================== */
(function () {
  "use strict";
  var BIKE = (window.BIKE = window.BIKE || {});
  var T = window.THREE;

  BIKE.createMountainBikeModel = function createMountainBikeModel(options) {
    options = options || {};
    var M = BIKE.core.makeMaterials();
    var root = new T.Group();
    root.name = "MountainBikeHardtail29";
    root.userData.units = "mm";

    BIKE.buildFrame(root, M);
    BIKE.buildFork(root, M);
    BIKE.buildWheel(root, M, { isFront: true, axle: BIKE.PARAMS.frontAxle, rotorR: BIKE.PARAMS.wheel.frontRotorR });
    BIKE.buildWheel(root, M, { isFront: false, axle: BIKE.PARAMS.rearAxle, rotorR: BIKE.PARAMS.wheel.rearRotorR });
    BIKE.buildCranks(root, M);
    BIKE.buildCassette(root, M);
    BIKE.buildDerailleur(root, M);
    BIKE.buildChain(root, M);
    BIKE.buildBrakes(root, M);
    BIKE.buildCockpit(root, M);
    BIKE.buildSaddle(root, M);

    // ---- index every part once: the inspector, the explode and the part list
    // all derive from this, so they can never disagree about "a part"
    var parts = [];
    var groups = {};
    root.updateMatrixWorld(true);
    root.traverse(function (o) {
      if (!o.userData.isPart) return;
      o.updateMatrixWorld(true);
      var box = new T.Box3().setFromObject(o);
      var size = box.getSize(new T.Vector3());
      var center = box.getCenter(new T.Vector3());
      o.userData.size = [size.x, size.y, size.z];
      o.userData.center = [center.x, center.y, center.z];
      o.userData.triangleCount = countTriangles(o);
      parts.push(o);
      var g = o.userData.group || "other";
      (groups[g] = groups[g] || []).push(o);
    });

    var totalTris = parts.reduce(function (s, p) {
      return s + (p.userData.triangleCount || 0);
    }, 0);

    root.userData.sculptRuntime = {
      kind: "mountain-bike-hardtail-29",
      units: "mm",
      axisConvention: { forward: "+Z", up: "+Y", driveSide: "-X", leftRight: "left=+X" },
      dimensions: {
        wheelbase: BIKE.PARAMS.wheelbase,
        wheelDiameter: BIKE.PARAMS.wheel.tyreOuterR * 2,
        stack: BIKE.PARAMS.stack,
        reach: BIKE.PARAMS.reach,
        headAngleDeg: BIKE.PARAMS.headAngleDeg,
        seatAngleDeg: BIKE.PARAMS.seatAngleDeg,
        chainstay: BIKE.PARAMS.chainstay,
      },
      parts: parts.map(function (p) {
        return {
          name: p.name,
          label: p.userData.label,
          group: p.userData.group,
          desc: p.userData.desc,
          material: p.userData.material,
          triangleCount: p.userData.triangleCount,
          size: p.userData.size,
          center: p.userData.center,
        };
      }),
      destructionGroups: Object.keys(groups),
      stats: {
        partCount: parts.length,
        meshCount: (function () {
          var n = 0;
          root.traverse(function (o) {
            if (o.isMesh) n++;
          });
          return n;
        })(),
        triangleCount: totalTris,
      },
      simulation: {
        wheelDiameter: BIKE.PARAMS.wheel.tyreOuterR * 2,
        wheelbase: BIKE.PARAMS.wheelbase,
        bbHeight: BIKE.PARAMS.bb[1],
      },
      sockets: {
        frontAxle: BIKE.PARAMS.frontAxle,
        rearAxle: BIKE.PARAMS.rearAxle,
        bottomBracket: BIKE.PARAMS.bb,
        barCenter: [0, BIKE.PARAMS.cockpit.barY, BIKE.PARAMS.cockpit.barZ],
        saddleTop: [0, BIKE.PARAMS.saddle.topY, BIKE.PARAMS.saddle.z],
        headTubeTop: BIKE.PARAMS.headTop,
      },
    };

    root.userData.materials = M;
    return root;
  };

  function countTriangles(obj) {
    var n = 0;
    obj.traverse(function (o) {
      if (!o.isMesh) return;
      var g = o.geometry;
      if (!g) return;
      var count = g.index ? g.index.count : g.attributes.position.count;
      n += (count / 3) * (o.isInstancedMesh ? o.count : 1);
    });
    return Math.round(n);
  }

  BIKE.countTriangles = countTriangles;
})();
