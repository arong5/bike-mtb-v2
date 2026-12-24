/* =============================================================================
 * Viewer: renderer, studio look-dev, orbit camera, part picking, explode,
 * isolate, wireframe and the parts bill of materials.
 * ========================================================================== */
(function () {
  "use strict";
  var BIKE = (window.BIKE = window.BIKE || {});
  var T = window.THREE;
  var V3 = T.Vector3;

  var app = (window.__bike = {
    ready: false,
    view: "side",
    selected: null,
    explode: 0,
    wireframe: false,
    turntable: false,
    isolate: null,
  });

  /* ------------------------------------------------------------ orbit camera */
  function Orbit(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.target = new V3(0, 560, 555);
    this.spherical = new T.Spherical(2100, Math.PI / 2, -Math.PI / 2);
    this.goal = new T.Spherical(2100, Math.PI / 2, -Math.PI / 2);
    this.goalTarget = this.target.clone();
    this.dragging = false;
    this.moved = 0;
    this.bind();
  }

  Orbit.prototype.bind = function () {
    var self = this;
    var dom = this.dom;
    var last = { x: 0, y: 0 };
    var mode = 0;
    dom.addEventListener("pointerdown", function (e) {
      dom.setPointerCapture(e.pointerId);
      last.x = e.clientX;
      last.y = e.clientY;
      self.dragging = true;
      self.moved = 0;
      mode = e.button === 0 && !e.shiftKey ? 1 : 2;
    });
    dom.addEventListener("pointermove", function (e) {
      if (!self.dragging) return;
      var dx = e.clientX - last.x;
      var dy = e.clientY - last.y;
      last.x = e.clientX;
      last.y = e.clientY;
      self.moved += Math.abs(dx) + Math.abs(dy);
      if (mode === 1) {
        self.goal.theta -= dx * 0.006;
        self.goal.phi -= dy * 0.006;
        self.goal.phi = Math.max(0.12, Math.min(Math.PI - 0.12, self.goal.phi));
      } else {
        var scale = self.goal.radius * 0.0016;
        var right = new V3().setFromMatrixColumn(self.camera.matrix, 0);
        var up = new V3().setFromMatrixColumn(self.camera.matrix, 1);
        self.goalTarget.addScaledVector(right, -dx * scale);
        self.goalTarget.addScaledVector(up, dy * scale);
      }
    });
    dom.addEventListener("pointerup", function (e) {
      self.dragging = false;
      dom.releasePointerCapture(e.pointerId);
    });
    dom.addEventListener(
      "wheel",
      function (e) {
        e.preventDefault();
        var k = Math.exp(e.deltaY * 0.0011);
        self.goal.radius = Math.max(180, Math.min(9000, self.goal.radius * k));
      },
      { passive: false }
    );
    dom.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });
  };

  Orbit.prototype.setView = function (theta, phi, radius, target) {
    this.goal.theta = theta;
    this.goal.phi = phi;
    this.goal.radius = radius;
    if (target) this.goalTarget.copy(target);
  };

  Orbit.prototype.update = function (dt) {
    var k = 1 - Math.pow(0.0016, dt);
    var dTheta = this.goal.theta - this.spherical.theta;
    var dPhi = this.goal.phi - this.spherical.phi;
    var dRadius = this.goal.radius - this.spherical.radius;
    this.spherical.theta += dTheta * k;
    this.spherical.phi += dPhi * k;
    this.spherical.radius += dRadius * k;
    this.target.lerp(this.goalTarget, k);
    var moving =
      Math.abs(dTheta) > 1e-4 ||
      Math.abs(dPhi) > 1e-4 ||
      Math.abs(dRadius) > 0.05 ||
      this.target.distanceToSquared(this.goalTarget) > 0.02;
    var off = new V3().setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(off);
    this.camera.lookAt(this.target);
    return moving;
  };

  /* --------------------------------------------------------------- the scene */
  function boot() {
    var canvas = document.getElementById("scene");
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    var scene = new T.Scene();
    scene.background = new T.Color(0xf4f6f8);

    var camera = new T.PerspectiveCamera(32, 1, 5, 40000);
    var orbit = new Orbit(camera, canvas);

    scene.environment = BIKE.core.studioEnvironment(renderer);
    scene.environmentIntensity = 0.9;

    // ---- lights: a studio key/fill/rim rig matching the reference's soft gradient
    var key = new T.DirectionalLight(0xffffff, 3.1);
    key.position.set(-1500, 2400, 1200);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -1500;
    key.shadow.camera.right = 1500;
    key.shadow.camera.top = 1400;
    key.shadow.camera.bottom = -1400;
    key.shadow.camera.near = 200;
    key.shadow.camera.far = 6000;
    key.shadow.bias = -0.0012;
    key.shadow.normalBias = 2.5;
    key.shadow.radius = 3;
    key.target.position.set(0, 500, 555);
    scene.add(key, key.target);

    var fill = new T.DirectionalLight(0xdce6f2, 1.25);
    fill.position.set(1800, 900, 1400);
    fill.target.position.set(0, 500, 555);
    scene.add(fill, fill.target);

    var rim = new T.DirectionalLight(0xffffff, 1.6);
    rim.position.set(600, 1200, -2200);
    rim.target.position.set(0, 600, 555);
    scene.add(rim, rim.target);

    var hemi = new T.HemisphereLight(0xffffff, 0x9aa2ab, 0.55);
    scene.add(hemi);

    // ---- ground
    var ground = new T.Mesh(
      new T.PlaneGeometry(12000, 12000),
      new T.MeshStandardMaterial({ color: 0xf7f8fa, roughness: 0.92, metalness: 0.0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.name = "ground";
    scene.add(ground);

    // ---- the model
    var bike = BIKE.createMountainBikeModel();
    scene.add(bike);
    app.bike = bike;
    app.scene = scene;
    app.camera = camera;
    app.orbit = orbit;
    app.renderer = renderer;

    var runtime = bike.userData.sculptRuntime;
    app.runtime = runtime;

    /* --------------------------------------------------------------- picking */
    var raycaster = new T.Raycaster();
    var pointer = new T.Vector2();
    var highlightGroup = new T.Group();
    highlightGroup.name = "highlight";
    scene.add(highlightGroup);
    var edgeCache = new Map();

    function partOf(object) {
      var o = object;
      while (o) {
        if (o.userData && o.userData.isPart) return o;
        o = o.parent;
      }
      return null;
    }

    function highlight(part) {
      while (highlightGroup.children.length) {
        var c = highlightGroup.children.pop();
        if (c.geometry && c.userData.disposable) c.geometry.dispose();
        if (c.material && c.userData.disposableMat) c.material.dispose();
        highlightGroup.remove(c);
      }
      if (!part) return;
      var col = new T.Color(0xff8a1f);
      part.traverse(function (o) {
        if (!o.isMesh) return;
        if (o.isInstancedMesh) return;
        var key = o.geometry.uuid;
        var edges = edgeCache.get(key);
        if (!edges) {
          edges = new T.EdgesGeometry(o.geometry, 32);
          edgeCache.set(key, edges);
        }
        var mat = new T.LineBasicMaterial({ color: col, transparent: true, opacity: 0.95 });
        var line = new T.LineSegments(edges, mat);
        line.userData.disposableMat = false;
        // the edge geometry is in the mesh's local space: transform it once, and
        // never touch its own matrix again, or the highlight lands in mid-air
        line.applyMatrix4(o.matrixWorld);
        highlightGroup.add(line);
      });
      // a bounding cage makes the extent of instanced sets readable
      var box = new T.Box3().setFromObject(part);
      var helper = new T.Box3Helper(box, col);
      helper.material.transparent = true;
      helper.material.opacity = 0.55;
      helper.userData.disposableMat = false;
      highlightGroup.add(helper);
    }

    function pick(e) {
      var rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      var hits = raycaster.intersectObject(bike, true);
      for (var i = 0; i < hits.length; i++) {
        if (hits[i].object.name === "ground") continue;
        var p = partOf(hits[i].object);
        if (p) return p;
      }
      return null;
    }

    canvas.addEventListener("pointerup", function (e) {
      if (orbit.moved > 6) return; // that was a drag, not a click
      var p = pick(e);
      select(p);
    });

    /* --------------------------------------------------------------- explode */
    var originals = [];
    bike.traverse(function (o) {
      if (o.userData.isPart) {
        originals.push({ part: o, pos: o.position.clone(), center: new V3().fromArray(o.userData.center) });
      }
    });
    var modelCenter = new V3(0, 620, 555);

    function applyExplode(amount) {
      originals.forEach(function (rec) {
        var dir = rec.center.clone().sub(modelCenter);
        var len = dir.length() || 1;
        dir.normalize();
        // separation is a layout scale, not a uniform push: near-centre parts get
        // a base clearance so concentric stacks actually open up
        var dist = (60 + len * 0.85) * amount * (rec.part.userData.explodeScale == null ? 1 : rec.part.userData.explodeScale);
        rec.part.position.copy(rec.pos).addScaledVector(dir, dist);
      });
    }

    /* ------------------------------------------------------------------ wire */
    function setWireframe(on) {
      bike.traverse(function (o) {
        if (!o.isMesh) return;
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) {
          if (!m) return;
          if (m.userData._wireOrig == null) m.userData._wireOrig = m.wireframe;
          m.wireframe = on;
        });
      });
    }

    /* ------------------------------------------------------------------ UI */
    var els = {
      list: document.getElementById("parts"),
      info: document.getElementById("info"),
      stats: document.getElementById("stats"),
      explode: document.getElementById("explode"),
      explodeVal: document.getElementById("explodeVal"),
      isolateBtn: document.getElementById("btnIsolate"),
      wireBtn: document.getElementById("btnWire"),
      turnBtn: document.getElementById("btnTurn"),
      resetBtn: document.getElementById("btnReset"),
      search: document.getElementById("search"),
    };

    document.getElementById("stats").textContent =
      runtime.stats.partCount +
      " 个零件 · " +
      runtime.stats.meshCount +
      " 个网格 · " +
      runtime.stats.triangleCount.toLocaleString() +
      " 三角面";

    var GROUP_LABELS = {
      frame: "车架 Frame",
      fork: "前叉 Fork",
      wheel: "轮组 Wheels",
      cockpit: "操控 Cockpit",
      saddle: "座垫 Saddle",
      drivetrain: "传动 Drivetrain",
      brake: "刹车 Brakes",
      other: "其他 Other",
    };

    function buildList() {
      var q = (els.search.value || "").trim().toLowerCase();
      var byGroup = {};
      runtime.parts.forEach(function (p) {
        (byGroup[p.group] = byGroup[p.group] || []).push(p);
      });
      els.list.innerHTML = "";
      Object.keys(byGroup)
        .sort(function (a, b) {
          return Object.keys(GROUP_LABELS).indexOf(a) - Object.keys(GROUP_LABELS).indexOf(b);
        })
        .forEach(function (g) {
          var items = byGroup[g].filter(function (p) {
            return (
              !q ||
              p.label.toLowerCase().includes(q) ||
              p.name.toLowerCase().includes(q) ||
              (p.desc || "").toLowerCase().includes(q)
            );
          });
          if (!items.length) return;
          var h = document.createElement("div");
          h.className = "groupHead";
          h.textContent = (GROUP_LABELS[g] || g) + " · " + items.length;
          els.list.appendChild(h);
          items.forEach(function (p) {
            var row = document.createElement("div");
            row.className = "row";
            row.dataset.name = p.name;
            row.innerHTML =
              '<span class="dot"></span><span class="nm">' +
              p.label +
              '</span><span class="tri">' +
              (p.triangleCount > 999 ? Math.round(p.triangleCount / 1000) + "k" : p.triangleCount) +
              "</span>";
            row.addEventListener("click", function () {
              select(bike.getObjectByName(p.name), true);
            });
            els.list.appendChild(row);
          });
        });
    }

    function select(part, focus) {
      app.selected = part;
      Array.prototype.forEach.call(els.list.querySelectorAll(".row"), function (r) {
        r.classList.toggle("active", !!part && r.dataset.name === part.name);
      });
      highlight(part);
      if (!part) {
        els.info.innerHTML = '<div class="hint">点击任意零件，或在左侧列表中选择</div>';
        return;
      }
      var u = part.userData;
      var size = (u.size || [0, 0, 0]).map(function (v) {
        return Math.round(v);
      });
      els.info.innerHTML =
        '<div class="ttl">' +
        u.label +
        "</div>" +
        '<div class="meta">' +
        (GROUP_LABELS[u.group] || u.group) +
        " · " +
        u.material +
        "</div>" +
        '<div class="desc">' +
        (u.desc || "") +
        "</div>" +
        '<div class="specs">' +
        "<span>尺寸 " +
        size[0] +
        " × " +
        size[1] +
        " × " +
        size[2] +
        " mm</span>" +
        "<span>三角面 " +
        u.triangleCount.toLocaleString() +
        "</span>" +
        "<span>节点 <code>" +
        part.name +
        "</code></span>" +
        "</div>";
      if (focus) {
        var c = new V3().fromArray(u.center);
        var d = Math.max(360, Math.max(size[0], size[1], size[2]) * 1.9);
        orbit.setView(orbit.goal.theta, orbit.goal.phi, d, c);
      }
    }

    buildList();
    els.search.addEventListener("input", buildList);

    els.explode.addEventListener("input", function () {
      app.explode = parseFloat(els.explode.value);
      els.explodeVal.textContent = Math.round(app.explode * 100) + "%";
      applyExplode(app.explode);
    });

    els.isolateBtn.addEventListener("click", function () {
      var on = !app.isolate;
      if (on && app.selected) {
        var g = app.selected.userData.group;
        app.isolate = g;
        bike.traverse(function (o) {
          var p = partOf(o);
          if (p) p.visible = p.userData.group === g;
        });
        els.isolateBtn.classList.add("on");
        els.isolateBtn.textContent = "退出隔离 Esc";
      } else {
        app.isolate = null;
        bike.traverse(function (o) {
          if (o.userData.isPart) o.visible = true;
        });
        els.isolateBtn.classList.remove("on");
        els.isolateBtn.textContent = "隔离当前组 I";
      }
    });

    els.wireBtn.addEventListener("click", function () {
      app.wireframe = !app.wireframe;
      setWireframe(app.wireframe);
      els.wireBtn.classList.toggle("on", app.wireframe);
    });
    els.turnBtn.addEventListener("click", function () {
      app.turntable = !app.turntable;
      els.turnBtn.classList.toggle("on", app.turntable);
    });
    els.resetBtn.addEventListener("click", function () {
      setView("side");
      select(null);
      els.explode.value = 0;
      app.explode = 0;
      els.explodeVal.textContent = "0%";
      applyExplode(0);
      if (app.isolate) els.isolateBtn.click();
    });

    /* --------------------------------------------------------------- views */
    // Framing is measured off the model's real bounds, so a change to a tube
    // length can never silently crop a wheel out of the review shot.
    var modelBox = new T.Box3().setFromObject(bike);
    var bboxCenter = modelBox.getCenter(new V3());
    modelCenter.copy(bboxCenter);
    var corners = [];
    for (var ci = 0; ci < 8; ci++) {
      corners.push(
        new V3(
          ci & 1 ? modelBox.max.x : modelBox.min.x,
          ci & 2 ? modelBox.max.y : modelBox.min.y,
          ci & 4 ? modelBox.max.z : modelBox.min.z
        )
      );
    }

    function fitDistance(theta, phi, margin) {
      var forward = new V3().setFromSpherical(new T.Spherical(1, phi, theta));
      var right = new V3().crossVectors(new V3(0, 1, 0), forward);
      if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
      right.normalize();
      var up = new V3().crossVectors(forward, right).normalize();
      var tanV = Math.tan((camera.fov * Math.PI) / 360);
      var tanH = tanV * camera.aspect;
      var maxV = 0,
        maxH = 0,
        maxF = 0;
      corners.forEach(function (c) {
        var d = c.clone().sub(bboxCenter);
        maxF = Math.max(maxF, d.dot(forward));
        maxV = Math.max(maxV, Math.abs(d.dot(up)));
        maxH = Math.max(maxH, Math.abs(d.dot(right)));
      });
      return Math.max(maxV / tanV, maxH / tanH) * (margin == null ? 1.06 : margin) + maxF;
    }

    var VIEWS = {
      side: { theta: -Math.PI / 2, phi: Math.PI / 2, fit: 1.04 },
      threequarter: { theta: -Math.PI / 2 - 0.7, phi: Math.PI / 2 - 0.15, fit: 1.08 },
      front: { theta: 0.0001, phi: Math.PI / 2, fit: 0.92 },
      top: { theta: -Math.PI / 2, phi: 0.19, fit: 1.02 },
      drive: { theta: -Math.PI / 2 + 0.3, phi: Math.PI / 2 - 0.11, radius: 760, target: new V3(-40, 330, 280) },
      cockpit: { theta: -Math.PI / 2 - 0.5, phi: Math.PI / 2 - 0.32, radius: 560, target: new V3(0, 940, 890) },
      hub: { theta: -Math.PI / 2 - 0.22, phi: Math.PI / 2 - 0.05, radius: 600, target: new V3(0, 368, 40) },
    };
    app.modelBox = modelBox;

    function setView(name) {
      var v = VIEWS[name] || VIEWS.side;
      app.view = name;
      var target = v.target ? v.target.clone() : bboxCenter.clone();
      var radius = v.radius || fitDistance(v.theta, v.phi, v.fit);
      orbit.setView(v.theta, v.phi, radius, target);
      Array.prototype.forEach.call(document.querySelectorAll("[data-view]"), function (b) {
        b.classList.toggle("on", b.dataset.view === name);
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll("[data-view]"), function (b) {
      b.addEventListener("click", function () {
        setView(b.dataset.view);
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        select(null);
        if (app.isolate) els.isolateBtn.click();
      }
      if (e.key === "i") els.isolateBtn.click();
      if (e.key === "w") els.wireBtn.click();
      if (e.key === "1") setView("side");
      if (e.key === "2") setView("threequarter");
      if (e.key === "3") setView("front");
      if (e.key === "4") setView("top");
      if (e.key === "5") setView("drive");
      if (e.key === "6") setView("cockpit");
      if (e.key === "e") els.explode.value = app.explode > 0.5 ? 0 : 1, els.explode.dispatchEvent(new Event("input"));
      if (e.key === "r") els.resetBtn.click();
    });

    /* ---------------------------------------------------------------- resize */
    function resize() {
      var w = window.innerWidth;
      var h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);
    resize();

    /* ------------------------------------------------------------------ loop */
    var clock = new T.Clock();
    var frames = 0,
      fpsTime = 0,
      fps = 0;
    var fpsEl = document.getElementById("fps");
    var needsRender = true;
    // optional orthographic camera that reproduces the reference photograph's
    // exact field of view, so a comparison is pixel-to-pixel and not two
    // separately framed pictures
    var orthoCam = null;
    function markDirty() {
      needsRender = true;
    }
    app.markDirty = markDirty;
    canvas.addEventListener("pointermove", markDirty);
    canvas.addEventListener("wheel", markDirty, { passive: true });
    window.addEventListener("resize", markDirty);

    function tick() {
      var dt = Math.min(0.05, clock.getDelta());
      if (app.turntable) {
        orbit.goal.theta += dt * 0.35;
        needsRender = true;
      }
      if (orbit.update(dt)) needsRender = true;
      // render on demand: a software-rendered capture otherwise starves the
      // compositor and page.screenshot() never gets a stable frame
      if (needsRender) {
        renderer.render(scene, orthoCam || camera);
        needsRender = false;
        frames++;
        fpsTime += dt;
        if (fpsTime > 0.5) {
          fps = Math.round(frames / fpsTime);
          frames = 0;
          fpsTime = 0;
          if (fpsEl) fpsEl.textContent = fps + " fps";
        }
      }
      requestAnimationFrame(tick);
    }
    setView("side");
    applyExplode(0);
    tick();
    app.ready = true;
    app.setView = setView;
    // capture helper: software WebGL renders at a few frames a second, far too slow
    // for the damped camera to converge before a screenshot
    app.snapCamera = function () {
      orbit.spherical.copy(orbit.goal);
      orbit.target.copy(orbit.goalTarget);
      orbit.update(1);
      renderer.render(scene, orthoCam || camera);
    };

    /**
     * Reproduce the reference photograph's projection: an orthographic side view
     * whose field is 1909 x 1052 mm, i.e. exactly the 1234 x 680 px crop at the
     * measured 0.6466 px/mm. Rendering at that pixel size makes the two images
     * directly comparable.
     */
    app.setReferenceMatch = function (on) {
      if (!on) {
        orthoCam = null;
        renderer.render(scene, camera);
        return;
      }
      var w = 1909.0;
      var h = 1052.1;
      orthoCam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 20000);
      orthoCam.position.set(-4000, 501, 555);
      orthoCam.up.set(0, 1, 0);
      orthoCam.lookAt(0, 501, 555);
      orthoCam.updateProjectionMatrix();
      renderer.render(scene, orthoCam);
      app.markDirty();
    };
    app.select = function (name) {
      // resolve a mesh name up to its owning part, so selecting "chainring" works
      var o = bike.getObjectByName(name);
      while (o && !o.userData.isPart) o = o.parent;
      select(o || null, true);
    };
    app.explodeTo = function (a) {
      els.explode.value = a;
      els.explode.dispatchEvent(new Event("input"));
    };
  }

  window.addEventListener("DOMContentLoaded", boot);
})();
