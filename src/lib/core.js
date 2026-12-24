/* =============================================================================
 * Mountain bike — core geometry + material toolkit
 * Plain browser script (no modules): expects window.THREE and window.BIKE.
 *
 * Units are millimetres. World frame: +Y up, +Z forward, drive side at -X
 * (a rider facing +Z has their right hand at -X). Everything below is built so
 * that a side view from -X matches the reference photograph's drive side.
 * ========================================================================== */
(function () {
  "use strict";
  var BIKE = (window.BIKE = window.BIKE || {});
  var T = window.THREE;
  var V3 = T.Vector3;

  BIKE.V3 = V3;
  BIKE.v = function (x, y, z) {
    return new V3(x, y, z);
  };

  /* ---------------------------------------------------------------- geometry */

  /** Parallel-transport frames along a polyline: N/B rotate with the tangent. */
  function transportFrames(pts, upHint) {
    var n = pts.length;
    var tangents = new Array(n);
    for (var i = 0; i < n; i++) {
      if (i === 0) tangents[i] = pts[1].clone().sub(pts[0]);
      else if (i === n - 1) tangents[i] = pts[n - 1].clone().sub(pts[n - 2]);
      else tangents[i] = pts[i + 1].clone().sub(pts[i - 1]);
      tangents[i].normalize();
    }
    var up = (upHint || new V3(0, 1, 0)).clone();
    if (Math.abs(up.dot(tangents[0])) > 0.95) up.set(0, 0, 1);
    var normals = new Array(n);
    var binormals = new Array(n);
    var nrm = up.clone().sub(tangents[0].clone().multiplyScalar(up.dot(tangents[0]))).normalize();
    normals[0] = nrm;
    binormals[0] = new V3().crossVectors(tangents[0], nrm).normalize();
    var q = new T.Quaternion();
    for (var j = 1; j < n; j++) {
      q.setFromUnitVectors(tangents[j - 1], tangents[j]);
      normals[j] = normals[j - 1].clone().applyQuaternion(q).normalize();
      binormals[j] = new V3().crossVectors(tangents[j], normals[j]).normalize();
      // re-orthogonalise against drift
      normals[j].sub(tangents[j].clone().multiplyScalar(normals[j].dot(tangents[j]))).normalize();
    }
    return { tangents: tangents, normals: normals, binormals: binormals };
  }

  /**
   * Sweep a (possibly elliptical, possibly varying) section along a path.
   * opts.radius: number | {rx, rz} | function(t) -> number | {rx, rz}
   * opts.radial: segments around, opts.tubular: segments along
   * opts.color: function(t, local) -> THREE.Color (adds a vertexColor attribute)
   * opts.capStart / opts.capEnd: close the ends with a fan
   */
  function tube(path, opts) {
    opts = opts || {};
    var pts = path;
    if (pts.length < 2) throw new Error("tube needs >= 2 points");
    var radial = opts.radial || 16;
    var tubular = opts.tubular || Math.max(2, Math.min(64, Math.round(pts.length)) - 1);
    // resample through a Catmull-Rom when the caller passes a coarse path
    if (opts.smooth !== false && pts.length > 2) {
      var curve = new T.CatmullRomCurve3(pts, false, "catmullrom", opts.tension == null ? 0.5 : opts.tension);
      var sampled = [];
      for (var s = 0; s <= tubular; s++) sampled.push(curve.getPoint(s / tubular));
      pts = sampled;
    }
    var frames = transportFrames(pts, opts.up);
    var radiusAt = opts.radius;
    var ringPts = [];
    var pos = [];
    var col = [];
    var idx = [];

    for (var i = 0; i < pts.length; i++) {
      var t = i / (pts.length - 1);
      var r = typeof radiusAt === "function" ? radiusAt(t) : radiusAt;
      var rx, rz;
      if (r && typeof r === "object") {
        rx = r.rx;
        rz = r.rz;
      } else {
        rx = rz = r;
      }
      var N = frames.normals[i];
      var B = frames.binormals[i];
      for (var a = 0; a < radial; a++) {
        var ang = (a / radial) * Math.PI * 2;
        var ca = Math.cos(ang);
        var sa = Math.sin(ang);
        var p = pts[i]
          .clone()
          .addScaledVector(N, rx * ca)
          .addScaledVector(B, rz * sa);
        pos.push(p.x, p.y, p.z);
        if (opts.color) {
          var c = opts.color(p, t, ca, sa);
          col.push(c.r, c.g, c.b);
        }
      }
      ringPts.push(pts[i]);
    }
    for (var i2 = 0; i2 < pts.length - 1; i2++) {
      for (var a2 = 0; a2 < radial; a2++) {
        var a0 = i2 * radial + a2;
        var a1 = i2 * radial + ((a2 + 1) % radial);
        var b0 = (i2 + 1) * radial + a2;
        var b1 = (i2 + 1) * radial + ((a2 + 1) % radial);
        idx.push(a0, b0, a1, a1, b0, b1);
      }
    }
    function cap(which) {
      var base = pos.length / 3;
      var i3 = which === 0 ? 0 : pts.length - 1;
      var center = pts[i3].clone();
      pos.push(center.x, center.y, center.z);
      var r3 = typeof radiusAt === "function" ? radiusAt(which === 0 ? 0 : 1) : radiusAt;
      var cc = r3 && typeof r3 === "object" ? 0.5 * (r3.rx + r3.rz) : r3 * 0.5;
      if (opts.color) {
        var c3 = opts.color(center, which === 0 ? 0 : 1, 0, 0);
        col.push(c3.r, c3.g, c3.b);
      } else {
        col.push(1, 1, 1);
      }
      for (var a3 = 0; a3 < radial; a3++) {
        var cur = i3 * radial + a3;
        var nxt = i3 * radial + ((a3 + 1) % radial);
        if (which === 0) idx.push(base, cur, nxt);
        else idx.push(base, nxt, cur);
      }
    }
    if (opts.capStart) cap(0);
    if (opts.capEnd) cap(1);

    var geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    if (opts.color) geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  /** Straight or gently bowed member between two points, with taper. */
  function member(from, to, opts) {
    opts = opts || {};
    var steps = opts.steps || 6;
    var pts = [];
    var bow = opts.bow || 0; // lateral bulge of the midpoint, mm
    var dir = to.clone().sub(from);
    var len = dir.length();
    var side = new V3().crossVectors(dir.clone().normalize(), new V3(0, 1, 0));
    if (side.length() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var p = from.clone().lerp(to, t);
      if (bow) p.addScaledVector(side, Math.sin(Math.PI * t) * bow);
      pts.push(p);
    }
    var r0 = opts.r0 == null ? 10 : opts.r0;
    var r1 = opts.r1 == null ? r0 : opts.r1;
    var e0 = opts.e0 || 1; // rz/rx aspect at the start
    var e1 = opts.e1 || e0;
    return tube(pts, {
      radial: opts.radial || 20,
      tubular: steps,
      smooth: false,
      radius: function (t) {
        var r = r0 + (r1 - r0) * t;
        var e = e0 + (e1 - e0) * t;
        return { rx: r, rz: r * e };
      },
      capStart: opts.capStart !== false,
      capEnd: opts.capEnd !== false,
      color: opts.color,
      up: opts.up,
    });
  }

  /** Revolve a [[radius, axialOffset], ...] profile around the X axis. */
  function revolvedX(profile, segments, opts) {
    opts = opts || {};
    var pts = profile.map(function (p) {
      return new T.Vector2(Math.max(1e-4, p[0]), p[1]);
    });
    var geo = new T.LatheGeometry(pts, segments || 64);
    geo.rotateZ(-Math.PI / 2); // lathe axis Y -> X
    if (opts.flip) {
      geo.scale(1, 1, 1);
    }
    geo.computeVertexNormals();
    return geo;
  }

  /** Revolve a [[radius, height], ...] profile around Y (bottles, caps, knobs). */
  function revolvedY(profile, segments) {
    return new T.LatheGeometry(
      profile.map(function (p) {
        return new T.Vector2(Math.max(1e-4, p[0]), p[1]);
      }),
      segments || 32
    );
  }

  /** Rounded slab from a 2D outline in the XY plane, extruded along Z. */
  function slab(outline, depth, opts) {
    opts = opts || {};
    var shape = new T.Shape();
    outline.forEach(function (p, i) {
      if (i === 0) shape.moveTo(p[0], p[1]);
      else shape.lineTo(p[0], p[1]);
    });
    shape.closePath();
    if (opts.holes) {
      opts.holes.forEach(function (hole) {
        var path = new T.Path();
        hole.forEach(function (p, i) {
          if (i === 0) path.moveTo(p[0], p[1]);
          else path.lineTo(p[0], p[1]);
        });
        path.closePath();
        shape.holes.push(path);
      });
    }
    var bevel = opts.bevel == null ? Math.min(1.2, depth * 0.25) : opts.bevel;
    var geo = new T.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: opts.bevelSize == null ? bevel : opts.bevelSize,
      bevelSegments: opts.bevelSegments || 2,
      curveSegments: opts.curveSegments || 12,
      steps: 1,
    });
    geo.translate(0, 0, -depth / 2);
    geo.computeVertexNormals();
    return geo;
  }

  function roundedRect(w, h, r, segments) {
    var out = [];
    var s = segments || 6;
    r = Math.min(r, w / 2, h / 2);
    var corners = [
      [w / 2 - r, h / 2 - r, 0],
      [-w / 2 + r, h / 2 - r, Math.PI / 2],
      [-w / 2 + r, -h / 2 + r, Math.PI],
      [w / 2 - r, -h / 2 + r, Math.PI * 1.5],
    ];
    corners.forEach(function (c) {
      for (var i = 0; i <= s; i++) {
        var a = c[2] + (i / s) * (Math.PI / 2);
        out.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);
      }
    });
    return out;
  }

  /** Ring of N copies of a geometry; used for teeth, lugs, bolts. */
  function instanced(geo, mat, matrices, name) {
    var m = new T.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach(function (mx, i) {
      m.setMatrixAt(i, mx);
    });
    m.instanceMatrix.needsUpdate = true;
    m.name = name || "instanced";
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function mat4(pos, quat, scale) {
    var m = new T.Matrix4();
    m.compose(pos || new V3(), quat || new T.Quaternion(), scale || new V3(1, 1, 1));
    return m;
  }

  function orient(from, to) {
    var d = to.clone().sub(from);
    var q = new T.Quaternion();
    q.setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize());
    return { mid: from.clone().add(to).multiplyScalar(0.5), len: d.length(), quat: q };
  }

  /* --------------------------------------------------------------- materials */

  /** Softbox studio environment painted into an equirect canvas, then PMREM'd. */
  function studioEnvironment(renderer) {
    var w = 1024,
      h = 512;
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var g = c.getContext("2d");
    var sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#f6f8fa");
    sky.addColorStop(0.42, "#e9edf1");
    sky.addColorStop(0.5, "#dfe4ea");
    sky.addColorStop(0.52, "#b9c0c8");
    sky.addColorStop(0.75, "#8f979f");
    sky.addColorStop(1, "#5d646b");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    function softbox(x, y, sw, sh, alpha) {
      var grad = g.createRadialGradient(x, y, 0, x, y, Math.max(sw, sh));
      grad.addColorStop(0, "rgba(255,255,255," + alpha + ")");
      grad.addColorStop(0.55, "rgba(255,255,255," + alpha * 0.55 + ")");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.save();
      g.translate(x, y);
      g.scale(sw / Math.max(sw, sh), sh / Math.max(sw, sh));
      g.translate(-x, -y);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, Math.max(sw, sh), 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    // key above-front, fill behind-left, rim strip
    softbox(w * 0.30, h * 0.18, w * 0.30, w * 0.18, 1.0);
    softbox(w * 0.72, h * 0.30, w * 0.20, w * 0.13, 0.75);
    softbox(w * 0.55, h * 0.06, w * 0.22, w * 0.10, 0.9);
    softbox(w * 0.05, h * 0.34, w * 0.12, w * 0.10, 0.5);

    var tex = new T.CanvasTexture(c);
    tex.mapping = T.EquirectangularReflectionMapping;
    tex.colorSpace = T.SRGBColorSpace;
    var pmrem = new T.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var env = pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
    pmrem.dispose();
    return env;
  }

  var PALETTE = {
    frameDark: 0x2b2f35,
    frameLight: 0x9aa0a6,
    accentRed: 0x9d1f1f,
    rubber: 0x121212,
    rimBlack: 0x0d0e10,
    anodized: 0x16181c,
    chrome: 0xd8dde3,
    alloy: 0xb4bac1,
    steel: 0x9fa6ae,
    darkAlloy: 0x3a3f45,
    saddle: 0x0d0d0f,
    cable: 0x1a1b1e,
  };

  function makeMaterials() {
    var M = {};
    M.framePaint = new T.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      metalness: 0.72,
      roughness: 0.3,
      clearcoat: 1.0,
      clearcoatRoughness: 0.09,
      envMapIntensity: 1.0,
    });
    M.accent = new T.MeshPhysicalMaterial({
      color: PALETTE.accentRed,
      metalness: 0.55,
      roughness: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
    });
    M.rubber = new T.MeshPhysicalMaterial({
      color: PALETTE.rubber,
      metalness: 0.0,
      roughness: 0.86,
      clearcoat: 0.12,
      clearcoatRoughness: 0.7,
      sheen: 0.2,
      sheenRoughness: 0.9,
      sheenColor: new T.Color(0x2a2a2a),
    });
    M.rimBlack = new T.MeshPhysicalMaterial({
      color: 0x191b1e,
      metalness: 0.62,
      roughness: 0.36,
      clearcoat: 0.5,
      clearcoatRoughness: 0.28,
    });
    M.cassette = new T.MeshPhysicalMaterial({
      color: 0x6d747b,
      metalness: 1.0,
      roughness: 0.34,
    });
    M.anodized = new T.MeshPhysicalMaterial({
      color: PALETTE.anodized,
      metalness: 0.92,
      roughness: 0.34,
      clearcoat: 0.4,
      clearcoatRoughness: 0.3,
    });
    M.chrome = new T.MeshPhysicalMaterial({
      color: 0xaeb5bd,
      metalness: 1.0,
      roughness: 0.13,
      envMapIntensity: 1.05,
    });
    M.alloy = new T.MeshPhysicalMaterial({
      color: PALETTE.alloy,
      metalness: 1.0,
      roughness: 0.22,
      envMapIntensity: 1.1,
    });
    M.steel = new T.MeshPhysicalMaterial({
      color: PALETTE.steel,
      metalness: 1.0,
      roughness: 0.28,
    });
    M.darkAlloy = new T.MeshPhysicalMaterial({
      color: PALETTE.darkAlloy,
      metalness: 0.85,
      roughness: 0.44,
    });
    M.saddle = new T.MeshPhysicalMaterial({
      color: PALETTE.saddle,
      metalness: 0.0,
      roughness: 0.52,
      clearcoat: 0.35,
      clearcoatRoughness: 0.45,
    });
    M.cable = new T.MeshPhysicalMaterial({
      color: PALETTE.cable,
      metalness: 0.1,
      roughness: 0.55,
    });
    M.grip = new T.MeshPhysicalMaterial({
      color: 0x141414,
      metalness: 0.0,
      roughness: 0.78,
      clearcoat: 0.25,
      clearcoatRoughness: 0.6,
    });
    return M;
  }

  /* ------------------------------------------------------------- part model */

  /**
   * A "part" is the unit the inspector selects and the explode moves: a named
   * Group with its meshes inside. Surface details ride their parent (explode:
   * false) so a disassembly does not shatter into slivers.
   */
  function part(name, opts) {
    opts = opts || {};
    var g = new T.Group();
    g.name = name;
    g.userData.isPart = true;
    g.userData.label = opts.label || name;
    g.userData.group = opts.group || "other";
    g.userData.desc = opts.desc || "";
    g.userData.material = opts.material || "";
    g.userData.explode = opts.explode || [0, 0, 0];
    g.userData.explodeScale = opts.explodeScale == null ? 1 : opts.explodeScale;
    g.userData.detachable = opts.detachable !== false;
    g.userData.tags = opts.tags || [];
    return g;
  }

  function attach(parent, mesh, name) {
    if (name) mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function color(hex) {
    return new T.Color(hex);
  }

  BIKE.core = {
    tube: tube,
    member: member,
    revolvedX: revolvedX,
    revolvedY: revolvedY,
    slab: slab,
    roundedRect: roundedRect,
    instanced: instanced,
    mat4: mat4,
    orient: orient,
    studioEnvironment: studioEnvironment,
    makeMaterials: makeMaterials,
    part: part,
    attach: attach,
    color: color,
    PALETTE: PALETTE,
    Vector2: T.Vector2,
  };
})();
