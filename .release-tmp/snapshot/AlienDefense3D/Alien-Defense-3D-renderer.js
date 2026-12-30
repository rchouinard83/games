/* Three.js battlefield pass for the isolated Alien Defense copy.
 * Rendering only: the original simulation, pathfinding, UI and save data are reused.
 * Modelled on the original Alien-Defense.html V3 system, then pushed further:
 * real low-poly tower models with era evolution and aiming, per-world portal gates
 * and stations, surrounding land with scenery and fog, an action camera that follows
 * the fight, camera shake, particle FX, shaded alien sprites and body-aware tap picking.
 */
(() => {
  "use strict";
  const glCanvas = document.getElementById("world3d");
  const hudCanvas = document.getElementById("world3dHud");
  const viewButton = document.getElementById("viewBtn");
  const viewLevelButton = document.getElementById("viewLevelBtn");
  const zoomInButton = document.getElementById("zoomInBtn");
  const zoomOutButton = document.getElementById("zoomOutBtn");
  const zoomReadout = document.getElementById("zoomReadout");
  const cameraPad = document.getElementById("cameraPad");
  const tiltButton = document.getElementById("tiltBtn");
  const stageElement = document.getElementById("stage");

  // Camera presets: tilt in degrees, fov, and how much vertical stretch is allowed
  // to fill tall screens (the same trick the original uses at low tilts).
  const VIEW_LEVELS = [
    { label: "Wide", zoom: 1, tilt: 12, fov: 22, stretch: 1.25 },
    { label: "Balanced", zoom: 1, tilt: 38, fov: 30, stretch: 1.15 },
    { label: "Close", zoom: 1, tilt: 58, fov: 42, stretch: 1 },
  ];
  const TILT_LEVELS = [
    { label: "Table", degrees: 12, fov: 22, stretch: 1.25 },
    { label: "Angled", degrees: 38, fov: 30, stretch: 1.15 },
    { label: "High", degrees: 58, fov: 42, stretch: 1 },
  ];
  const ACTION_ZOOM = 2; // how close the action camera gets during a wave
  let is3d = localStorage.getItem("alienDefense3DView") !== "2d";
  const savedLevel = localStorage.getItem("alienDefense3DLevel");
  const storedLevel = savedLevel === null ? 1 : Number(savedLevel);
  let cameraLevel = Number.isInteger(storedLevel) && storedLevel >= 0 && storedLevel < VIEW_LEVELS.length ? storedLevel : 1;
  const savedTilt = localStorage.getItem("alienDefense3DTilt");
  const storedTilt = savedTilt === null ? 1 : Number(savedTilt);
  let tiltLevel = Number.isInteger(storedTilt) && storedTilt >= 0 && storedTilt < TILT_LEVELS.length ? storedTilt : 1;
  const savedAuto = localStorage.getItem("alienDefense3DAutoCam");
  let autoCam = savedAuto === null ? true : savedAuto === "1";

  let renderer = null, scene = null, camera = null, raycaster = null;
  let frameNo = 0, lastRender = 0, fitKey = "", shake = 0, shakeJx = 0, shakeJy = 0;
  let terrainGroup = null, actorGroup = null, pathDotsGroup = null;
  let portalNodes = [], baseNode = null;
  let boardTexture = null, landTexture = null, rangeDisc = null, rangeRing = null, ghostTile = null;
  let lastBoardKey = "", lastPathKey = "";
  const towerMeshes = new Map(), enemyMeshes = new Map(), shotMeshes = new Map();
  const firedSeen = new Map(), hitSeen = new WeakMap(), fxSeen = new WeakSet();
  const particles = [];
  const groundPlaneRay = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const activePointers = new Map();
  let pinchDistance = 0;
  let toonMap = null, cachedFitDistance = 0;
  let camZoom = 1, camPan = { x: 0, z: 0 }, camBaseProj = null;
  let camZ = 1, camNdcX = 0, camNdcY = 0; // action-camera state in NDC space
  const savedZoom = Number(localStorage.getItem("alienDefense3DZoom"));
  camZoom = Number.isFinite(savedZoom) && savedZoom >= 1 && savedZoom <= 1.5 ? savedZoom : 1;
  const savedPan = (() => { try { return JSON.parse(localStorage.getItem("alienDefense3DPan") || "{}"); } catch { return {}; } })();
  camPan = { x: Number(savedPan.x) || 0, z: Number(savedPan.z) || 0 };
  const mats = new Map(), geos = new Map();

  // ---------- toon shading kit (three-step cartoon shading + dark ink outline, like the 2D art) ----------
  function ensureToon() {
    if (toonMap) return toonMap;
    const grad = new Uint8Array([90, 90, 90, 170, 170, 170, 255, 255, 255]);
    toonMap = new THREE.DataTexture(grad, 3, 1, THREE.RGBFormat);
    toonMap.minFilter = toonMap.magFilter = THREE.NearestFilter;
    toonMap.needsUpdate = true;
    return toonMap;
  }
  const toon = (color, o = {}) => {
    const key = "t" + color + "|" + JSON.stringify(o);
    if (!mats.has(key)) mats.set(key, new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: ensureToon() }, o)));
    return mats.get(key);
  };
  const glowMat = (color, intensity = .8) => toon(color, { emissive: color, emissiveIntensity: intensity });
  const inkMat = () => mats.get("ink") || (mats.set("ink", new THREE.MeshBasicMaterial({ color: 0x070a12, side: THREE.BackSide })), mats.get("ink"));
  function part(parent, geo, color, x = 0, y = 0, z = 0, o = {}, ink = .035) {
    const m = new THREE.Mesh(geo, color && color.isMaterial ? color : toon(color, o));
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    if (ink) {
      geo.computeBoundingSphere();
      const h = new THREE.Mesh(geo, inkMat());
      h.scale.setScalar(1 + ink / Math.max(.05, geo.boundingSphere.radius));
      m.add(h);
    }
    parent.add(m);
    return m;
  }
  const cylGeo = (rt, rb, h, n = 14) => new THREE.CylinderGeometry(rt, rb, h, n);
  const boxGeo = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const ballGeo = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.max(6, n * .7 | 0));
  const unitGeo = key => geos.get(key) || (() => {
    let g;
    if (key === "box") g = new THREE.BoxGeometry(1, 1, 1);
    else if (key === "ball") g = new THREE.SphereGeometry(1, 12, 8);
    else g = new THREE.CylinderGeometry(1, 1, 1, 6, 1).translate(0, .5, 0);
    geos.set(key, g);
    return g;
  })();
  const flatRingGeo = () => geos.get("flatRing") || (geos.set("flatRing", new THREE.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2)), geos.get("flatRing"));
  const fxMat = (color, add) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  function canvasTex(w, h, paint, rep) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    paint(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  }

  function ensureRenderer() {
    if (renderer) return true;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
      renderer.setClearColor(0x000000, 0);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(30, 1, .1, 160);
      scene.add(new THREE.HemisphereLight(0xe8eeff, 0x40404c, 1.1));
      const sun = new THREE.DirectionalLight(0xfff4e0, 1.7); // from the top left, like the art: shadows fall down and right
      sun.position.set(-6, 14, 9);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -13; sun.shadow.camera.right = 13;
      sun.shadow.camera.top = 15; sun.shadow.camera.bottom = -15;
      sun.shadow.bias = -.0008; sun.shadow.normalBias = .02;
      scene.add(sun);
      const fill = new THREE.DirectionalLight(0x75b8ff, .45);
      fill.position.set(12, 9, -8);
      scene.add(fill);
      raycaster = new THREE.Raycaster();
      return true;
    } catch (error) {
      console.error("3D renderer could not start:", error);
      setView(false, true);
      toast("3D unavailable on this device · using 2D");
      return false;
    }
  }

  function updateViewButton() {
    viewButton.textContent = is3d ? "3D" : "2D";
    viewButton.classList.toggle("active", is3d);
    viewButton.setAttribute("aria-pressed", String(is3d));
    viewButton.title = is3d ? "Switch to the classic 2D battlefield" : "Switch to the 3D battlefield";
    viewLevelButton.style.display = is3d ? "inline-flex" : "none";
    viewLevelButton.textContent = VIEW_LEVELS[cameraLevel].label;
    viewLevelButton.setAttribute("aria-label", `3D camera preference: ${VIEW_LEVELS[cameraLevel].label}. Activate to change view level.`);
    zoomInButton.style.display = zoomOutButton.style.display = zoomReadout.style.display = is3d ? "inline-flex" : "none";
    tiltButton.style.display = is3d ? "inline-flex" : "none";
    tiltButton.textContent = `Tilt · ${TILT_LEVELS[tiltLevel].degrees}°`;
    tiltButton.setAttribute("aria-label", `Board tilt: ${TILT_LEVELS[tiltLevel].label}, ${TILT_LEVELS[tiltLevel].degrees} degrees above the board. Activate to change tilt.`);
    cameraPad.classList.toggle("isVisible", is3d);
    zoomReadout.textContent = `${Math.round(camZoom * 100)}%`;
    zoomInButton.disabled = camZoom >= 1.5;
    zoomOutButton.disabled = camZoom <= 1;
  }

  function setView(next, failed = false) {
    if (next && !ensureRenderer()) return;
    is3d = next;
    localStorage.setItem("alienDefense3DView", is3d ? "3d" : "2d");
    stageElement.classList.toggle("is3d", is3d);
    glCanvas.style.display = is3d ? "block" : "none";
    hudCanvas.style.display = is3d ? "block" : "none";
    cv.style.opacity = is3d ? "0" : "1";
    cv.style.pointerEvents = "auto";
    updateViewButton();
    if (is3d && S && !failed) rebuildWorld(true);
    fitRenderer();
  }

  function fitRenderer() {
    if (!renderer || !cv.clientWidth || !cv.clientHeight) return;
    glCanvas.style.width = cv.style.width;
    glCanvas.style.height = cv.style.height;
    hudCanvas.style.width = cv.style.width;
    hudCanvas.style.height = cv.style.height;
    hudCanvas.width = cv.width;
    hudCanvas.height = cv.height;
    renderer.setSize(cv.clientWidth, cv.clientHeight, false);
    camera.aspect = cv.clientWidth / cv.clientHeight;
    camera.updateProjectionMatrix();
    fitCamera();
  }

  // Board fit: binary-search the camera distance per tilt so the whole plateau
  // (plus headroom for tall portals and the base strip) stays on screen.
  function fitCamera() {
    if (!camera || !COLS || !ROWS) return;
    const center = new THREE.Vector3(COLS / 2 - .12 + camPan.x, 0, ROWS / 2 + ROWS * .045 + camPan.z);
    const preset = VIEW_LEVELS[cameraLevel], lv = TILT_LEVELS[tiltLevel];
    camera.fov = lv.fov;
    const points = [];
    for (const x of [0, COLS]) for (const z of [-.35, ROWS + .5]) for (const y of [-.3, 1.7]) points.push(new THREE.Vector3(x, y, z));
    points.push(new THREE.Vector3(.5, 1.5, .5), new THREE.Vector3(COLS - .5, 1.5, .5)); // tall portals on the far row
    const key = `${COLS}:${ROWS}:${camera.aspect}:${lv.fov}`;
    if (key !== fitKey) {
      fitKey = key;
      cachedFitDistance = 0;
      const tilt = lv.degrees * Math.PI / 180;
      let low = 4, high = 120;
      for (let i = 0; i < 30; i++) {
        const d = (low + high) / 2;
        camera.position.set(center.x, center.y + d * Math.sin(tilt), center.z + d * Math.cos(tilt));
        camera.lookAt(center);
        camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        const fits = points.every(point => {
          const p = point.clone().project(camera);
          return Math.abs(p.x) < .975 && Math.abs(p.y) < .975 && p.z < 1;
        });
        if (fits) high = d; else low = d;
      }
      cachedFitDistance = high;
    }
    const tilt = lv.degrees * Math.PI / 180;
    const distance = cachedFitDistance * preset.zoom / camZoom;
    camera.position.set(center.x, center.y + distance * Math.sin(tilt), center.z + distance * Math.cos(tilt));
    camera.lookAt(center);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    camBaseProj = camera.projectionMatrix.clone();
    applyView();
  }

  // 2D-style zoom/pan of the fitted view via the projection matrix, so taps, shots
  // and health bars all follow it exactly (same approach as the original V3).
  function applyView() {
    if (!camera || !camBaseProj) return;
    const z = camZoom * camZ, m = z - 1;
    const tx = Math.max(-m, Math.min(m, camPan.x / Math.max(1, COLS * .16) + camNdcX)) + shakeJx;
    const ty = Math.max(-m - .3 * (z - 1), Math.min(m, camPan.z / Math.max(1, ROWS * .16) + camNdcY)) + shakeJy;
    const M = new THREE.Matrix4().set(z, 0, 0, tx, 0, z, 0, ty, 0, 0, 1, 0, 0, 0, 0, 1);
    camera.projectionMatrix.multiplyMatrices(M, camBaseProj);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  function boardGroundTexture() {
    const tilePixels = 72, groundCanvas3d = document.createElement("canvas");
    groundCanvas3d.width = COLS * tilePixels;
    groundCanvas3d.height = ROWS * tilePixels;
    const paint = groundCanvas3d.getContext("2d"), themeKey = WORLDS[S.map].theme, theme = THEMES[themeKey];
    paint.setTransform(tilePixels, 0, 0, tilePixels, 0, 0);
    theme.ground(paint);
    for (const [x, y] of SCENERY) {
      if (themeKey === "earth") BOARD3D.lawn(paint, x, y, (a, b) => SCENERY.some(([sx, sy]) => sx === a && sy === b));
      else drawScenery(paint, themeKey, x, y);
    }
    paint.strokeStyle = theme.grid; paint.lineWidth = .03; paint.beginPath();
    for (let x = 1; x < COLS; x++) { paint.moveTo(x, 0); paint.lineTo(x, ROWS); }
    for (let y = 1; y < ROWS; y++) { paint.moveTo(0, y); paint.lineTo(COLS, y); }
    paint.stroke();
    for (let i = 0; i < ROCKS.length; i++) if (ROCKS[i] === 2) {
      const x = i % COLS, y = Math.floor(i / COLS);
      if (themeKey === "jupiter") BOARD3D.belt(paint, x, y, (a, b) => inGrid(a, b) && ROCKS[idx(a, b)] === 2, S.time);
      else if (theme.hazard) theme.hazard(paint, x, y);
    }
    // grove / canal ground art for earth runs, like the original
    for (const [x0, y, n] of obstacleRuns()) {
      const kind = obstacleKind(themeKey, x0, y, n);
      if (kind === "canal") { BOARD3D.canal(paint, x0, y, n); continue; }
      if (kind === "grove") {
        paint.beginPath(); paint.roundRect(x0 + .03, y + .03, n - .06, .94, .12);
        paint.fillStyle = "#5e4630"; paint.fill();
        paint.strokeStyle = "rgba(30,20,10,0.6)"; paint.lineWidth = .025; paint.stroke();
      }
    }
    if (boardTexture) boardTexture.dispose();
    boardTexture = new THREE.CanvasTexture(groundCanvas3d);
    boardTexture.colorSpace = THREE.SRGBColorSpace;
    boardTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    boardTexture.magFilter = THREE.LinearFilter;
    boardTexture.minFilter = THREE.LinearMipmapLinearFilter;
    boardTexture.needsUpdate = true;
    return boardTexture;
  }

  // ---------- obstacles: same choices the original V3 makes ----------
  function obstacleRuns() {
    const out = [];
    for (let i = 0; i < ROCKS.length; i++) if (ROCKS[i] === 1) {
      const x = i % COLS, y = (i / COLS) | 0;
      let n = 1;
      while (x + n < COLS && ROCKS[i + n] === 1) n++;
      out.push([x, y, n]);
      i += n - 1;
    }
    return out;
  }
  function obstacleKind(theme, x0, y, n) {
    if (theme.startsWith("earth") && n <= 2 && hash2(x0, y, 730) < .6) return "grove";
    if (theme.startsWith("earth") && n >= 2 && hash2(x0, y, 731) < .3) return "canal";
    if (theme.startsWith("earth")) return "block";
    return { mars: "wall", ice: "ice", jupiter: "rock" }[theme] || "wall";
  }

  function addRock(x, y, kind) {
    const th = WORLDS[S.map].theme, seed = hash2(x, y, 971), g = new THREE.Group();
    g.position.set(x + .5, 0, y + .5);
    terrainGroup.add(g);
    if (kind === 1) { // obstacle run: raised 3D boulders, ice chunks or a grove
      const run = obstacleRuns().find(([rx, ry, rn]) => ry === y && x >= rx && x < rx + rn);
      const k = obstacleKind(th, run ? run[0] : x, y, run ? run[2] : 1);
      if (k === "ice" || k === "rock") {
        const ice = k === "ice";
        const b = part(g, ice ? new THREE.IcosahedronGeometry(.38, 0) : new THREE.DodecahedronGeometry(.38, 1),
          ice ? 0x7f9bc2 : 0x8a93a6, 0, .13, 0, ice ? { emissive: 0x0a1630 } : {}, .025);
        b.scale.set(1, .55, .88);
        b.rotation.y = seed * 3;
      } else if (k === "grove") {
        for (const [tx, ty, r] of [[.3, .6, .2], [.68, .52, .22], [.5, .36, .2]]) {
          const px = tx - .5 + (run ? x - run[0] : 0), pz = ty - .5;
          part(g, cylGeo(.03, .04, .16, 6), 0x5a3e26, px, .08, pz, {}, 0);
          for (const [dx, dy, s] of [[-.06, .24, .78], [.07, .25, .74], [0, .34, .92]]) {
            part(g, new THREE.IcosahedronGeometry(r * s, 1), seed < .5 ? 0x4f8a3e : 0x5e9440, px + dx, dy, pz, {}, .02);
          }
        }
      }
    } else if (th === "ice") {
      for (let j = 0; j < 3; j++) {
        const r = .22 + hash2(x, y, j + 1) * .17;
        const shard = part(g, new THREE.IcosahedronGeometry(r, 0), j === 1 ? 0xe3f5ff : 0x8abde2,
          (j - 1) * .2, r * .8, (hash2(x, y, j + 4) - .5) * .25, { emissive: 0x28638b, emissiveIntensity: .14 }, .02);
        shard.scale.y = 1.25 + hash2(x, y, j + 8) * .8;
        shard.rotation.set(seed * .5, j * 1.7 + seed, seed * .3);
      }
    } else if (th === "jupiter") {
      const rock = part(g, new THREE.DodecahedronGeometry(.42 + seed * .08, 0), 0xaa8460, 0, .28, 0, {}, .025);
      rock.scale.set(1, .72 + seed * .4, .94);
      rock.rotation.set(seed, seed * 5, seed * 3);
      part(g, new THREE.DodecahedronGeometry(.16, 0), 0x514234, .28, .12, -.22, {}, .015);
    } else if (th === "mars") {
      const h = .46 + seed * .25;
      part(g, boxGeo(.92, h, .92), seed > .5 ? 0xa84e30 : 0x7d3623, 0, h / 2, 0, {}, .03);
      const cap = part(g, boxGeo(.78, .12, .8), 0xc36a42, -.04, h + .04, .02, {}, .02);
      cap.rotation.y = seed * 2;
    } else {
      const h = .44 + Math.floor(seed * 3) * .16;
      part(g, boxGeo(.86, h, .86), 0x737b78, 0, h / 2, 0, {}, .025);
      part(g, boxGeo(.9, .06, .9), 0xadb4a7, 0, h + .015, 0, {}, .02);
      const windowMat = glowMat(0xf5cb77, .5);
      for (const side of [-1, 1]) for (const row of [0, 1]) {
        const wnd = part(g, boxGeo(.02, .095, .12), windowMat, side * .435, .16 + row * .18, (row - .5) * .26, {}, 0);
        wnd.castShadow = false;
      }
    }
    if (kind === 2) { // hazard cell: glow plane + rails
      const hazard = new THREE.Mesh(new THREE.PlaneGeometry(.96, .96),
        new THREE.MeshBasicMaterial({ color: 0xb245ff, transparent: true, opacity: .24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      hazard.rotation.x = -Math.PI / 2;
      hazard.position.y = .035;
      g.add(hazard);
      for (let k = -1; k <= 1; k++) {
        const rail = part(g, boxGeo(.96, .06, .035), glowMat(0xd9b2ff, .8), 0, .045, k * .29, {}, 0);
        rail.castShadow = false;
      }
    }
  }

  // ---------- portals: each world's own gate, built in 3D in the world's colours ----------
  function swirlTex(col, light) {
    return canvasTex(128, 128, c => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, light); g.addColorStop(.35, col); g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
      c.strokeStyle = light; c.globalAlpha = .7; c.lineWidth = 3;
      for (let arm = 0; arm < 4; arm++) {
        c.beginPath();
        for (let k = 0; k <= 40; k++) {
          const r = k * 1.5, a = arm * Math.PI / 2 + k * .16;
          c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
        }
        c.stroke();
      }
    });
  }

  function portalModel(index) {
    const scheme = MARKERS.scheme(), col = new THREE.Color(scheme.portal).getHex(), light = new THREE.Color(scheme.light).getHex();
    const w = Math.min(3, S.map), g = new THREE.Group(), u = g.userData;
    u.spin = [];
    const glowDisc = (r, op) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = .012;
      g.add(m);
      return m;
    };
    const vortex = r => new THREE.Mesh(new THREE.CircleGeometry(r, 40),
      new THREE.MeshBasicMaterial({ map: swirlTex(scheme.portal, scheme.light), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    u.glow = glowDisc(.62, .3);
    const lean = new THREE.Group();
    lean.rotation.x = -.95; // upright parts lean back to face the camera, which looks down from high up
    g.add(lean);
    if (w === 0) { // Oort: an upright tear in space over an icy crater, ice shards around it
      part(g, cylGeo(.42, .46, .06, 16), 0x8fb0d6, 0, .03, 0);
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2, s = .7 + hash2(i, 3, 77) * .6;
        const sh = part(g, new THREE.ConeGeometry(.06 * s, .32 * s, 5), 0xcfe6ff,
          Math.cos(a) * .36, .14 * s, Math.sin(a) * .3, { emissive: col, emissiveIntensity: .25 }, .015);
        sh.rotation.set(Math.sin(a) * .4, 0, -Math.cos(a) * .4);
      }
      const tear = vortex(.3);
      tear.scale.set(.62, 1.35, 1);
      tear.position.y = .48;
      lean.add(tear);
      u.spin.push(tear);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(.3, .03, 6, 9), toon(light, { emissive: col, emissiveIntensity: .8 }));
      rim.scale.set(.62, 1.35, 1);
      rim.position.y = .48;
      lean.add(rim);
    } else if (w === 1) { // Jupiter: an organic hive mound with a glowing pit on top
      const mound = part(g, new THREE.SphereGeometry(.4, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x6a2a4a, 0, 0, 0, {}, .02);
      mound.scale.y = 1.15;
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        const t = part(g, cylGeo(.025, .04, .3, 5), 0x8a3a5a, Math.cos(a) * .42, .08, Math.sin(a) * .42, {}, .01);
        t.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2);
      }
      const pit = vortex(.2);
      pit.rotation.x = -Math.PI / 2;
      pit.position.y = .47;
      g.add(pit);
      u.spin.push(pit);
      part(g, new THREE.TorusGeometry(.2, .04, 8, 20), 0x4a1838, 0, .46, 0, {}, 0).rotation.x = Math.PI / 2;
      u.rise = true;
    } else if (w === 2) { // Mars: a standing ring gate with an energy surface
      part(g, boxGeo(.86, .07, .6), 0x7a5a4a, 0, .035, 0);
      part(g, boxGeo(.66, .07, .44), 0x8a6a5a, 0, .1, 0);
      const ring = new THREE.Group();
      ring.position.y = .52;
      lean.add(ring);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const b = part(ring, boxGeo(.13, .09, .1), 0x9a7a66, Math.cos(a) * .34, Math.sin(a) * .34, 0, {}, .012);
        b.rotation.z = a + Math.PI / 2;
        if (i % 3 === 0) part(ring, ballGeo(.035, 8), glowMat(col), Math.cos(a) * .34, Math.sin(a) * .34, .06, {}, 0);
      }
      const surf = vortex(.3);
      ring.add(surf);
      u.spin.push(surf);
      for (const sx of [-.26, .26]) part(g, boxGeo(.1, .22, .12), 0x6a4a3a, sx, .22, 0, {}, .012);
    } else { // Earth: a scorched crater vortex with a beam of light and debris spiralling up
      part(g, cylGeo(.44, .47, .04, 20), 0x2a2420, 0, .02, 0, {}, 0);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2;
        part(g, new THREE.DodecahedronGeometry(.05, 0), 0x4a4038, Math.cos(a) * .4, .05, Math.sin(a) * .4, {}, .01);
      }
      const sw = vortex(.36);
      sw.rotation.x = -Math.PI / 2;
      sw.position.y = .05;
      g.add(sw);
      u.spin.push(sw);
      const beam = new THREE.Mesh(cylGeo(.08, .16, 1.4, 16, 1),
        new THREE.MeshBasicMaterial({ color: light, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }));
      beam.position.y = .7;
      g.add(beam);
      u.beam = beam;
      const debris = new THREE.Group();
      g.add(debris);
      u.debris = debris;
      for (let i = 0; i < 7; i++) part(debris, boxGeo(.05, .03, .04), 0x6a5a4a, 0, 0, 0, {}, 0);
    }
    const sparks = new THREE.Group();
    g.add(sparks);
    u.sparks = sparks;
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(ballGeo(.025, 6), new THREE.MeshBasicMaterial({ color: light }));
      m.userData.ph = i / 6;
      sparks.add(m);
    }
    return g;
  }

  function animatePortal(g, since) {
    const t = S.time, u = g.userData, flare = since >= 0 && since < .6 ? Math.sin(since / .6 * Math.PI) : 0;
    for (const v of u.spin) { v.rotation.z = -t * 2.2; v.material.opacity = .75 + .25 * flare; }
    u.glow.material.opacity = .22 + .1 * Math.sin(t * 3) + .35 * flare;
    u.glow.scale.setScalar(1 + .25 * flare);
    if (u.beam) u.beam.material.opacity = .25 + .1 * Math.sin(t * 5) + .4 * flare;
    if (u.debris) u.debris.children.forEach((d, i) => {
      const k = (t * .35 + i / 7) % 1, a = i * 2.4 + t * 2;
      d.position.set(Math.cos(a) * (.32 - k * .2), .1 + k * 1.1, Math.sin(a) * (.32 - k * .2));
      d.rotation.set(t * 3 + i, t * 2, 0);
    });
    u.sparks.children.forEach(m => {
      const k = (t * .5 + m.userData.ph) % 1, a = m.userData.ph * 6.28 + t * 1.5;
      m.position.set(Math.cos(a) * .3 * (1 - k * .5), .15 + k * (u.rise ? .8 : .9), Math.sin(a) * .25 * (1 - k * .5));
      m.scale.setScalar(1 - k * .7 + flare);
    });
    g.scale.setScalar(1.25 + .08 * flare);
  }

  // ---------- the base: each world's station, built in 3D ----------
  function baseModel() {
    const scheme = MARKERS.scheme(), col = new THREE.Color(scheme.base).getHex(), w = Math.min(3, S.map);
    const g = new THREE.Group(), u = g.userData;
    u.blinks = []; u.spin = null; u.rings = [];
    const blink = (parent, x, y, z) => {
      const b = part(parent, ballGeo(.035, 8), glowMat(col), x, y, z, {}, 0);
      u.blinks.push(b);
      return b;
    };
    if (w === 0) { // icy outpost: module, dome cap, frosted antenna mast
      part(g, cylGeo(.38, .4, .07, 24), 0xa8c4de, 0, .035, 0);
      part(g, cylGeo(.23, .24, .24, 20), 0xe2ecf8, 0, .19, 0);
      part(g, new THREE.SphereGeometry(.23, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xf4f9ff, 0, .31, 0);
      part(g, new THREE.TorusGeometry(.235, .02, 6, 28), glowMat(col), 0, .2, 0, {}, 0).rotation.x = Math.PI / 2;
      part(g, cylGeo(.014, .018, .62, 6), 0xc9d6ea, .14, .62, -.06, {}, .012);
      for (const [h, wd] of [[.82, .18], [.72, .14], [.62, .1]]) part(g, boxGeo(wd, .015, .015), 0xe8f4ff, .14, h, -.06, {}, .008);
      blink(g, .14, .95, -.06);
    } else if (w === 1) { // armoured dome station on a hex pad
      part(g, cylGeo(.42, .44, .08, 6), 0x3a4260, 0, .04, 0);
      const dome = part(g, new THREE.SphereGeometry(.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0x8a94b4, 0, .08, 0);
      dome.scale.y = 1.05;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * .32;
        part(g, boxGeo(.06, .04, .02), glowMat(col), Math.cos(a) * .27, .17, Math.sin(a) * .27, {}, 0).lookAt(0, .17, 0);
      }
      part(g, cylGeo(.01, .012, .22, 5), 0xc9d6ea, .06, .45, 0, {}, 0);
      blink(g, .06, .57, 0);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        blink(g, Math.cos(a) * .36, .09, Math.sin(a) * .36);
      }
    } else if (w === 2) { // dug-in bunker with sandbags and a turning radar dish
      part(g, new THREE.SphereGeometry(.32, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x8a6a52, 0, 0, 0, {}, .02).scale.y = .6;
      part(g, boxGeo(.26, .05, .02), 0x0b0a10, 0, .12, .26, {}, 0);
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (.05 + i * .11);
        const s = part(g, ballGeo(.06, 8), 0xc9a27a, Math.cos(a) * .38, .04, Math.sin(a) * .38, {}, .01);
        s.scale.set(1.3, .7, 1);
      }
      part(g, cylGeo(.015, .02, .32, 6), 0x5a6278, .12, .3, -.08, {}, 0);
      const dish = new THREE.Group();
      dish.position.set(.12, .47, -.08);
      g.add(dish);
      u.spin = dish;
      const d = part(dish, cylGeo(.14, .04, .04, 16), 0xcfd6e6, 0, 0, .02);
      d.rotation.x = Math.PI / 2 - .5;
      blink(dish, 0, .03, .09);
    } else { // the relay: lattice tower with a dish beaming into the sky
      part(g, cylGeo(.4, .42, .05, 20), 0x4a5266, 0, .025, 0, {}, 0);
      part(g, cylGeo(.11, .11, .14, 14), 0x9aa6c8, -.16, .12, .1);
      for (const [x, z] of [[-.12, -.12], [.12, -.12], [-.12, .1], [.12, .1]]) {
        const l = part(g, boxGeo(.025, .72, .025), 0xb8c2d8, x * .7 + .08, .38, z * .7 - .05, {}, .008);
        l.rotation.set(-z * .25, 0, x * .25);
      }
      for (const h of [.2, .4, .6]) part(g, boxGeo(.18 - h * .12, .015, .015), 0xb8c2d8, .08, h, -.05, {}, 0);
      const dish = part(g, cylGeo(.2, .05, .06, 20), 0xe4e8f0, .08, .78, -.05);
      dish.rotation.x = -.5;
      blink(g, .08, .86, -.1);
      for (let i = 0; i < 3; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(.16, .012, 6, 24),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }));
        r.rotation.x = Math.PI / 2;
        r.userData.ph = i / 3;
        g.add(r);
        u.rings.push(r);
      }
    }
    const halo = new THREE.Mesh(new THREE.CircleGeometry(.55, 32),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = .01;
    g.add(halo);
    u.glow = halo;
    const smoke = new THREE.Group();
    g.add(smoke);
    u.smoke = smoke; // damage: smoke, then fire
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(ballGeo(.07, 8), new THREE.MeshBasicMaterial({ color: 0x8a8f9a, transparent: true, depthWrite: false }));
      m.userData.ph = i / 6;
      smoke.add(m);
    }
    const fire = new THREE.Mesh(new THREE.ConeGeometry(.09, .22, 8),
      new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending }));
    fire.position.set(-.06, .4, .08);
    g.add(fire);
    u.fire = fire;
    // own materials so the hit flash only lights this base
    u.flashMats = [];
    g.traverse(o => {
      if (o.material && o.material.isMeshToonMaterial) {
        const m = o.material;
        const c = m.clone();
        c.__base = m; // link to the cached original; disposeGroup frees it when last used
        o.material = c;
        u.flashMats.push([c, m.emissive.clone(), m.emissiveIntensity]);
      }
    });
    return g;
  }

  function animateBase(g) {
    const u = g.userData, t = S.time, health = S.lives / S.maxLives, hit = Math.max(0, S.baseHit) / .4;
    g.position.set(EXIT.x + .5 + baseShake(), 0, EXIT.y + .5 + baseShake());
    g.scale.setScalar(1.2);
    u.blinks.forEach((b, i) => { b.visible = Math.sin(t * 4 + i) > 0 && !(health < .3 && Math.sin(t * 23 + i * 7) > .3); });
    if (u.spin) u.spin.rotation.y = t * 1.2;
    u.rings.forEach(r => {
      const k = (t * .5 + r.userData.ph) % 1;
      r.position.set(.08, .9 + k * .8, -.2 - k * .35);
      r.scale.setScalar(1 + k * 1.5);
      r.material.opacity = (1 - k) * (health < .3 ? .3 : .8);
    });
    u.glow.material.color.set(health > .6 ? 0x5dff9b : health > .3 ? 0xffd25d : 0xff5d7a);
    u.glow.material.opacity = .18 + .08 * Math.sin(t * 3) + (health < .3 ? .15 * Math.sin(t * 8) : 0);
    u.smoke.visible = health < .6;
    u.smoke.children.forEach(m => {
      const k = (t * .45 + m.userData.ph) % 1;
      m.position.set(-.05 + Math.sin(k * 5 + m.userData.ph * 9) * .05, .35 + k * .8, .05);
      m.scale.setScalar(.6 + k * 1.4);
      m.material.opacity = (1 - k) * (health < .3 ? .6 : .35);
      m.material.color.set(health < .3 ? 0x3a3a40 : 0x8a8f9a);
    });
    u.fire.visible = health < .3;
    u.fire.scale.set(1, .8 + .3 * Math.sin(t * 14), 1);
    for (const [m, e0, i0] of u.flashMats) {
      if (hit > 0) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = hit * .8; }
      else { m.emissive.copy(e0); m.emissiveIntensity = i0; }
    }
  }

  // ---------- tower models: era-evolving low-poly builds with aiming heads ----------
  function platform(g, era, col) {
    if (era === 0) { // round wooden deck
      part(g, cylGeo(.43, .45, .1, 20), 0xb58d5a, 0, .05, 0);
      part(g, new THREE.TorusGeometry(.43, .025, 6, 24), 0x6e5232, 0, .1, 0, {}, 0).rotation.x = Math.PI / 2;
    } else if (era === 1) { // steel pad with the tower's colour ring
      part(g, cylGeo(.42, .44, .08, 24), 0x9aa3b8, 0, .12, 0);
      part(g, new THREE.TorusGeometry(.3, .018, 6, 28), glowMat(col), 0, .165, 0, {}, 0).rotation.x = Math.PI / 2;
    } else { // dark hover pad with a glowing ring and halo
      part(g, cylGeo(.36, .38, .12, 24), 0x2c3350, 0, .08, 0);
      part(g, new THREE.TorusGeometry(.3, .025, 6, 28), glowMat(col), 0, .145, 0, {}, 0).rotation.x = Math.PI / 2;
      const halo = new THREE.Mesh(new THREE.CircleGeometry(.52, 32),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .28, depthWrite: false }));
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = .01;
      halo.userData.pulse = true;
      g.add(halo);
    }
  }
  function soldier(g, era, col, x, z) {
    const s = new THREE.Group();
    s.position.set(x, era === 0 ? .1 : .16, z);
    g.add(s);
    const body = [0x8a5a32, 0x5a6480, 0x2c3350][era];
    part(s, cylGeo(.06, .075, .2, 8), body, 0, .1, 0);
    if (era === 0) {
      part(s, ballGeo(.06), 0xf2c79b, 0, .25, 0, {}, .015);
      part(s, new THREE.SphereGeometry(.064, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x9aa3b8, 0, .26, 0, {}, 0);
      part(s, cylGeo(.008, .008, .42, 4), 0x6e5232, .07, .24, .02, {}, 0);
      part(s, new THREE.ConeGeometry(.02, .06, 4), 0xf2f4f8, .07, .48, .02, {}, 0);
    } else {
      part(s, ballGeo(.06), era === 1 ? 0x3a4260 : 0x1e2438, 0, .25, 0, {}, .015);
      part(s, boxGeo(.08, .025, .02), era === 1 ? 0x4fd1ff : col, 0, .255, .055, { emissive: era === 1 ? 0x4fd1ff : col, emissiveIntensity: .7 }, 0);
      if (era === 2) part(s, ballGeo(.03, 8), glowMat(col), 0, .14, .065, {}, 0);
      part(s, boxGeo(.03, .03, .2), 0x2a2f3c, .06, .15, .09, {}, .012);
    }
  }
  const TOWER_BUILD = {
    people(g, h, era, col) {
      platform(g, era, col);
      for (const [x, z] of [[-.15, .08], [.15, .08], [0, -.1]]) soldier(g, era, col, x, z);
      part(g, cylGeo(.012, .012, .62, 5), 0x3a3f52, -.28, .41, -.18, {}, 0);
      const f = part(g, boxGeo(.17, .11, .012), [0xd83a3a, 0x4fd1ff, 0x5fcf7a][era], -.28, .66, -.18, {}, .02);
      f.userData.wave = true;
    },
    bolt(g, h, era, col) {
      platform(g, era, col);
      if (era === 0) { // stone tower with a crossbow on top
        part(g, cylGeo(.24, .26, .58, 14), 0xcdb98f, 0, .39, 0);
        for (let k = 0; k < 8; k++) {
          const a = k / 8 * Math.PI * 2;
          part(g, boxGeo(.09, .09, .09), 0xcdb98f, Math.cos(a) * .21, .72, Math.sin(a) * .21, {}, .015);
        }
        h.position.y = .7;
        part(h, boxGeo(.05, .05, .3), 0x6e5232, 0, 0, .05, {}, .012);
        const bow = part(h, new THREE.TorusGeometry(.14, .014, 5, 16, Math.PI), 0xe8dcc0, 0, 0, .17, {}, 0);
        bow.rotation.set(Math.PI / 2, 0, 0);
      } else if (era === 1) { // twin machine-gun turret
        part(g, cylGeo(.16, .2, .26, 12), 0x5a6278, 0, .29, 0);
        h.position.y = .5;
        part(h, boxGeo(.34, .2, .34), 0x9aa3b8);
        part(h, boxGeo(.36, .05, .2), col, 0, .05, 0, { emissive: col, emissiveIntensity: .5 }, 0);
        for (const sx of [-.06, .06]) part(h, cylGeo(.03, .03, .46, 8), 0x3a3f52, sx, .02, .36, {}, .012).rotation.x = Math.PI / 2;
      } else { // energy turret with a focusing pod
        part(g, cylGeo(.06, .09, .4, 10), 0x3a4260, 0, .34, 0);
        h.position.y = .6;
        part(h, new THREE.TorusGeometry(.2, .025, 8, 24), glowMat(col), 0, .05, 0, {}, 0).rotation.x = Math.PI / 2;
        const pod = part(h, ballGeo(.1, 12), 0xc8d0e0, 0, .08, .06, {}, .015);
        pod.scale.set(.8, .6, 2);
        part(h, ballGeo(.045, 10), glowMat(col), 0, .08, .27, {}, 0);
      }
    },
    frost(g, h, era, col) {
      platform(g, era, col);
      if (era === 0) { // ice crystal cluster with an orbiting ring
        part(g, cylGeo(.2, .22, .3, 14), 0xdde6f0, 0, .25, 0);
        h.position.y = .4;
        for (const [x, z, s, tilt] of [[0, 0, 1.25, 0], [.09, .04, .85, -.35], [-.09, .03, .9, .35], [.02, -.09, .75, .3]]) {
          const c = part(h, new THREE.ConeGeometry(.065 * s, .32 * s, 6), col, x, .16 * s, z, { emissive: col, emissiveIntensity: .45 }, .015);
          c.rotation.z = tilt;
        }
        const orbit = new THREE.Group();
        orbit.position.y = .2;
        orbit.userData.spin = 1.2;
        h.add(orbit);
        part(orbit, new THREE.TorusGeometry(.34, .008, 4, 32), 0xcfefff, 0, 0, 0, { transparent: true, opacity: .6 }, 0).rotation.x = Math.PI / 2;
      } else if (era === 1) { // cryo dish
        part(g, cylGeo(.05, .06, .4, 8), 0x5a6278, 0, .35, 0);
        h.position.y = .55;
        const dish = part(h, cylGeo(.2, .06, .08, 16), 0xcfd6e6, 0, 0, .04);
        dish.rotation.x = Math.PI / 2 - .35;
        part(h, new THREE.TorusGeometry(.2, .018, 6, 20), col, 0, .014, .075, { emissive: col, emissiveIntensity: .7 }, 0).rotation.x = -.35;
      } else { // quantum freezer: spinning crystal core with gyro rings
        part(g, cylGeo(.012, .012, .42, 5), col, 0, .36, 0, { emissive: col, emissiveIntensity: .6 }, 0);
        h.position.y = .66;
        h.userData.spin = 1;
        for (let k = 0; k < 3; k++) {
          const b = part(h, boxGeo(.46, .04, .04), glowMat(0xdff6ff), 0, 0, 0, {}, .012);
          b.rotation.y = k * Math.PI / 3;
        }
        part(h, ballGeo(.07, 10), glowMat(col), 0, 0, 0, {}, 0);
        for (const r of [.9, -.9]) part(h, new THREE.TorusGeometry(.3, .01, 4, 28), glowMat(col), 0, 0, 0, {}, 0).rotation.set(Math.PI / 2 + r * .5, r, 0);
      }
    },
    cannon(g, h, era, col) {
      if (era === 0) { // trebuchet: the whole frame turns to aim, the arm swings when it fires
        h.position.y = 0;
        for (const sx of [-.15, .15]) {
          const a = part(h, boxGeo(.04, .6, .05), 0x7a5634, sx, .28, -.08, {}, .012);
          a.rotation.x = .3;
          const b = part(h, boxGeo(.04, .6, .05), 0x7a5634, sx, .28, .1, {}, .012);
          b.rotation.x = -.3;
          part(h, boxGeo(.05, .05, .62), 0x6e4a2a, sx, .03, 0, {}, .012);
        }
        part(h, cylGeo(.02, .02, .36, 6), 0x3a3f52, 0, .55, 0, {}, 0).rotation.z = Math.PI / 2;
        const arm = new THREE.Group();
        arm.position.set(0, .55, 0);
        arm.userData.arm = true;
        h.add(arm);
        part(arm, boxGeo(.04, .04, .7), 0x8a6238, 0, 0, -.12, {}, .012);
        part(arm, boxGeo(.13, .13, .13), 0x3a3f52, 0, -.08, .2);
        part(arm, ballGeo(.05, 8), 0x9a9488, 0, .02, -.46, {}, .012);
      } else if (era === 1) { // howitzer
        platform(g, era, col);
        h.position.y = .3;
        part(h, cylGeo(.16, .18, .12, 14), 0x5a6278, 0, -.06, 0);
        part(h, boxGeo(.34, .16, .3), 0x9aa3b8, 0, .06, -.02);
        part(h, boxGeo(.36, .03, .12), col, 0, .15, -.02, { emissive: col, emissiveIntensity: .4 }, 0);
        part(h, cylGeo(.045, .055, .6, 10), 0x6a7288, 0, .1, .38, {}, .015).rotation.x = Math.PI / 2 - .12;
      } else { // plasma bombardier: triple angled launchers
        part(g, cylGeo(.42, .44, .2, 6), 0x2c3350, 0, .1, 0);
        part(g, cylGeo(.43, .43, .03, 6), col, 0, .2, 0, { emissive: col, emissiveIntensity: .4 }, 0);
        h.position.y = .28;
        part(h, boxGeo(.34, .14, .3), 0x3a4260, 0, 0, 0);
        for (const [x, z] of [[-.09, .02], [.09, .02], [0, -.08]]) {
          const t = part(h, cylGeo(.06, .07, .34, 10), 0xd08a4a, x, .14, z, {}, .015);
          t.rotation.x = .55;
          part(h, new THREE.TorusGeometry(.06, .016, 6, 12), glowMat(col), x, .28, z + .09, {}, 0).rotation.x = .55 + Math.PI / 2;
        }
      }
    },
    arc(g, h, era, col) {
      platform(g, era, col);
      if (era === 0) { // spire with a floating crystal
        part(g, cylGeo(.1, .2, .72, 12), 0xc8c8d0, 0, .46, 0);
        h.position.y = .98;
        h.userData.spin = 1.5;
        h.userData.bob = true;
        const cr = part(h, new THREE.OctahedronGeometry(.09), glowMat(col), 0, 0, 0, {}, .012);
        cr.scale.y = 1.5;
      } else if (era === 1) { // tesla coil
        part(g, cylGeo(.07, .09, .5, 10), 0x3a3f52, 0, .4, 0);
        for (let k = 0; k < 6; k++) part(g, new THREE.TorusGeometry(.1, .025, 6, 14), 0xd08a4a, 0, .24 + k * .065, 0, {}, 0).rotation.x = Math.PI / 2;
        h.position.y = .7;
        part(h, cylGeo(.2, .2, .06, 18), 0xdfe3ec, 0, 0, 0);
        part(h, cylGeo(.07, .07, .065, 12), glowMat(col), 0, .005, 0, {}, 0);
      } else { // crystal beam: big hovering crystal
        part(g, cylGeo(.05, .07, .42, 10), 0x2c3350, 0, .35, 0);
        h.position.y = .86;
        h.userData.spin = .8;
        h.userData.bob = true;
        const cr = part(h, new THREE.OctahedronGeometry(.15), glowMat(col), 0, 0, 0, {}, .015);
        cr.scale.y = 1.9;
      }
    },
  };
  const TOWER_AIMS = { people: true, bolt: true, frost: [false, true, false], cannon: true, arc: false };
  const MUZZLE = { people: [.35, .4, .42], bolt: [.78, .56, .7], frost: [.6, .6, .74], cannon: [.6, .42, .45], arc: [1.1, .8, .96] };
  const muzzleH = t => (MUZZLE[t.type] || [.5, .5, .5])[t.level || 0] * 1.12;

  function towerModel(tower) {
    const ev = evolveState(tower), era = ev.level;
    const g = new THREE.Group(), h = new THREE.Group(), col = new THREE.Color(TOWERS[tower.type].color).getHex();
    g.add(h);
    (TOWER_BUILD[tower.type] || TOWER_BUILD.people)(g, h, era, col);
    const aims = TOWER_AIMS[tower.type];
    g.userData = { head: h, era, tower, aims: Array.isArray(aims) ? aims[era] : aims, hy: h.position.y, size: 1.12 };
    g.position.set(tower.x + .5, 0, tower.y + .5);
    return g;
  }

  function syncTowers() {
    for (const tower of S.towers) {
      const ev = evolveState(tower);
      let item = towerMeshes.get(tower);
      if (!item || item.userData.era !== ev.level) {
        if (item) { actorGroup.remove(item); disposeGroup(item); }
        item = towerModel(tower);
        towerMeshes.set(tower, item);
        actorGroup.add(item);
      }
      const u = item.userData, h = u.head, st = towerAnim(tower);
      u.tower = tower;
      const f = Math.PI / 2 - tower.angle; // models face +z; the game's angle is on the ground plane
      if (u.aims) {
        h.rotation.y = f;
        const kick = st.fire * .06; // recoil
        h.position.x = -Math.sin(f) * kick;
        h.position.z = -Math.cos(f) * kick;
      }
      if (h.userData.spin) h.rotation.y = S.time * h.userData.spin;
      if (h.userData.bob) h.position.y = u.hy + Math.sin(S.time * 2.4 + tower.x) * .03;
      item.traverse(o => {
        if (o.userData.arm) o.rotation.x = -.9 + st.arm * 1.9; // trebuchet arm throws, then settles
        if (o.userData.spin && o !== h) o.rotation.y = S.time * o.userData.spin;
        if (o.userData.wave) o.rotation.y = Math.sin(S.time * 3 + tower.x + tower.y) * .25;
        if (o.userData.pulse) o.material.opacity = .2 + .12 * Math.sin(S.time * 3 + tower.x);
      });
      const pop = ev.k >= 0 && ev.k < .5 ? 1 + Math.sin(ev.k / .5 * Math.PI) * .18 : 1; // upgrade pop
      item.scale.setScalar(pop * u.size);
    }
    for (const [tower, item] of towerMeshes) if (!S.towers.includes(tower)) { actorGroup.remove(item); disposeGroup(item); towerMeshes.delete(tower); }
  }

  // ---------- aliens: the game's drawings shaded as rounded, lit shapes ----------
  const PUFF_V = "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
  const PUFF_F = `uniform sampler2D map; uniform float opacity; uniform float radius; uniform vec3 tint; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(map, vUv); if (c.a < 0.03) discard;
      vec2 p = (vUv - 0.5) / radius; float r = length(p); if (r > 1.0) p /= r;
      vec3 n = normalize(mix(vec3(0.0, 0.0, 1.0), vec3(p, sqrt(max(0.0, 1.0 - dot(p, p)))), 0.85));
      vec3 l = normalize(vec3(-0.55, 0.62, 0.58));
      float d = dot(n, l), spec = pow(max(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0), 14.0) * 0.3;
      gl_FragColor = vec4(c.rgb * (0.62 + 0.5 * d) * tint + spec, c.a * opacity);
    }`;
  const VORTEX_H = [.62, .6, .68, .12]; // height of each world's portal opening

  function alienPlane(span, feet, body) {
    const c = document.createElement("canvas");
    c.width = c.height = 160;
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, opacity: { value: 1 }, radius: { value: Math.min(.48, body / span) }, tint: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: PUFF_V,
      fragmentShader: PUFF_F,
      transparent: true,
      depthWrite: false,
    });
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(span, span).translate(0, feet, 0), mat); // origin at the alien's feet
    return { sp, c, g: c.getContext("2d"), tex, key: "", plane: true };
  }

  // Where an alien is drawn: coming out of a portal it emerges from the gate's opening.
  function at3(e) {
    for (const p of PORTALS) {
      const cx = p.entry.x + .5, cy = p.entry.y + .5, dx = e.x - cx, dy = e.y - cy;
      const out = dx * p.sdir[0] + dy * p.sdir[1], side = Math.abs(dx * p.sdir[1] - dy * p.sdir[0]);
      if (out > -.02 && out < 1.2 && side < .6) {
        const k = Math.max(0, Math.min(1, 1 - out)), h = VORTEX_H[Math.min(3, S.map)] * 1.25;
        return { x: cx, y: cy, h: h * (1 - k) + (e.flying ? .6 : 0) * k, k };
      }
    }
    return { x: ex(e), y: ey(e), h: e.flying ? .6 : 0, k: 1 };
  }

  function syncEnemies() {
    const crowd = S.enemies.length >= 24;
    S.enemies.forEach((enemy, n) => {
      const size = enemy.def.size, span = Math.max(1.2, size * 4);
      let item = enemyMeshes.get(enemy);
      if (!item) {
        item = alienPlane(span, size * .8, size * 1.25);
        const shadow = new THREE.Mesh(new THREE.CircleGeometry(.34, 20),
          new THREE.MeshBasicMaterial({ color: 0x03050a, transparent: true, opacity: .35, depthWrite: false }));
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = .02;
        shadow.scale.set(size * 2.2, size * .9, 1);
        item.shadow = shadow;
        item.obj = enemy;
        enemyMeshes.set(enemy, item);
        actorGroup.add(shadow, item.sp);
      }
      const q = at3(enemy), emerge = q.k;
      item.sp.position.set(q.x, q.h, q.y);
      item.sp.quaternion.copy(camera.quaternion); // always face the camera
      const sc = .12 + .88 * emerge;
      item.sp.scale.set(sc, sc, 1);
      item.sp.material.uniforms.opacity.value = Math.min(1, emerge * 2.5);
      item.sp.material.uniforms.tint.value.set(enemy.slowT > 0 ? .75 : 1, enemy.slowT > 0 ? .93 : 1, 1);
      item.shadow.position.set(q.x + .05, .02, q.y + .04);
      item.shadow.material.opacity = (enemy.flying ? .18 : .35) * emerge;
      item.shadow.scale.set(size * 2.2 * sc, size * .9 * sc, 1);
      // frost cage for frozen aliens
      const frozen = enemy.slowT > 0 && emerge >= 1;
      if (frozen && !item.cage) {
        const iceGeo = new THREE.IcosahedronGeometry(Math.max(.24, size * 1.35), 0);
        item.cage = new THREE.Group();
        item.cage.add(
          new THREE.Mesh(iceGeo, new THREE.MeshBasicMaterial({ color: 0x9be7ff, transparent: true, opacity: .22, depthWrite: false })),
          new THREE.LineSegments(new THREE.EdgesGeometry(iceGeo), new THREE.LineBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: .85 })));
        actorGroup.add(item.cage);
      }
      if (item.cage) {
        item.cage.visible = frozen;
        if (frozen) {
          item.cage.position.set(q.x, q.h + Math.max(.24, size * 1.2), q.y);
          item.cage.rotation.y = S.time * .6;
        }
      }
      // repaint the game's alien art (frame-throttled in big crowds, like the original)
      const hit = Math.max(0, 1 - (S.time - (enemy.hitAt ?? -Infinity)) / .32);
      if (crowd && hit === 0 && (frameNo + n) % 3) return;
      const key = `${Math.floor(S.time * 12)}|${enemy.face < 0}|${hit > 0 ? 1 : 0}`;
      if (item.key === key) return;
      item.key = key;
      paintAlien(item.c, item.g, enemy, S.time + (enemy.seed || 0), size, span, enemy.face < 0 ? -1 : 1, enemy.type === "tank", hit);
      item.tex.needsUpdate = true;
    });
    for (const [enemy, item] of enemyMeshes) if (!S.enemies.includes(enemy)) {
      if (enemy.hp > 0 && item.sp.visible) { // destroyed: burst it into pieces
        const q = at3(enemy);
        burst(q.x, q.y, q.h + enemy.def.size * 1.05, new THREE.Color(enemy.def.color).getHex(), enemy.def.size);
      }
      actorGroup.remove(item.sp);
      item.tex.dispose();
      item.sp.material.dispose();
      item.sp.geometry.dispose();
      if (item.shadow) { actorGroup.remove(item.shadow); item.shadow.material.dispose(); item.shadow.geometry.dispose(); }
      if (item.cage) { actorGroup.remove(item.cage); disposeGroup(item.cage); }
      enemyMeshes.delete(enemy);
    }
  }

  // ---------- particles and combat FX ----------
  function particle(geo, color, x, h, y, o = {}) {
    const m = new THREE.Mesh(geo, fxMat(color, o.add));
    m.position.set(x, h, y);
    const q = Object.assign({ m, vx: 0, vy: 0, vz: 0, life: .5, t: 0, g: 0, grow: [.05, .05], spin: 0, fade: 1 }, o);
    m.scale.setScalar(q.grow[0]);
    actorGroup.add(m);
    particles.push(q);
    return q;
  }
  function stepParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i];
      q.t += dt;
      const k = q.t / q.life;
      if (k >= 1) { actorGroup.remove(q.m); q.m.material.dispose(); particles.splice(i, 1); continue; }
      q.vy -= q.g * dt;
      q.m.position.x += q.vx * dt;
      q.m.position.y += q.vy * dt;
      q.m.position.z += q.vz * dt;
      if (q.m.position.y < .02 && q.g) { q.m.position.y = .02; q.vy *= -.35; q.vx *= .6; q.vz *= .6; } // bounce on the board
      if (!q.flat) q.m.scale.setScalar(q.grow[0] + (q.grow[1] - q.grow[0]) * k);
      else { const r = q.grow[0] + (q.grow[1] - q.grow[0]) * k; q.m.scale.set(r, 1, r); }
      if (q.spin) { q.m.rotation.x += q.spin * dt; q.m.rotation.y += q.spin * dt * .7; }
      q.m.material.opacity = q.fade * (1 - k * k);
    }
  }
  const addShake = amt => { shake = Math.max(shake, amt); };

  function burst(x, y, h, color, size) { // an alien is destroyed: a pop of light and pieces flying out
    particle(unitGeo("ball"), 0xffffff, x, h, y, { add: true, life: .22, grow: [size * .6, size * 2.2], fade: .9 });
    particle(unitGeo("ball"), color, x, h, y, { add: true, life: .32, grow: [size * .8, size * 2.6], fade: .6 });
    const n = 10 + Math.round(size * 18);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 1.4 + Math.random() * 2.4, s0 = size * (.12 + Math.random() * .18);
      particle(i % 3 ? unitGeo("box") : unitGeo("ball"), i % 4 ? color : 0xffffff, x, h, y,
        { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1.5 + Math.random() * 2.5, g: 9, life: .55 + Math.random() * .35, grow: [s0, s0 * .4], spin: 8 });
    }
    particle(flatRingGeo(), color, x, .03, y, { flat: true, life: .35, grow: [size * .6, size * 3], fade: .7, add: true });
  }

  function blast(f) { // cannon shells: fireball, shockwave, debris, smoke, shake
    const lv = { dust: 0, fire: 1, plasma: 2 }[f.kind], col = [0xc8a878, 0xffa040, 0xffa45d][lv], r = f.r || 1;
    if (lv > 0) {
      particle(unitGeo("ball"), 0xfff2c0, f.x, .25, f.y, { add: true, life: .25, grow: [.15, r * .9] });
      particle(unitGeo("ball"), lv === 2 ? 0xff7a2a : 0xff5a1f, f.x, .3, f.y, { add: true, life: .5, grow: [.2, r * 1.3], fade: .8, vy: .6 });
    }
    particle(flatRingGeo(), lv === 2 ? 0xffffff : col, f.x, .04, f.y, { flat: true, add: true, life: .45, grow: [.2, r * 1.6], fade: .9 });
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 2.5;
      particle(unitGeo("box"), i % 3 ? 0x6a5a48 : col, f.x, .15, f.y,
        { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2 + Math.random() * 2.5, g: 10, life: .7, grow: [.06, .03], spin: 10 });
    }
    for (let i = 0; i < 4; i++) particle(unitGeo("ball"), 0x8a8f9a, f.x + (Math.random() - .5) * .5, .2, f.y + (Math.random() - .5) * .5, { vy: .5 + Math.random() * .4, life: 1.1, grow: [.12, .38], fade: .35 });
    addShake([.012, .022, .03][lv]);
  }
  const flashBall = (x, h, y, color, size) => particle(unitGeo("ball"), color, x, h, y, { add: true, life: .1, grow: [size, size * 1.6], fade: 1 });

  function towerNear(x, y) {
    return S.towers.find(t => Math.floor(x) === t.x && Math.floor(y) === t.y)
      || S.towers.reduce((b, t) => { const d = Math.hypot(t.x + .5 - x, t.y + .5 - y); return !b || d < b.d ? { t, d } : b; }, null)?.t;
  }

  // Height of a shot in the air: from its weapon's muzzle to the alien's body; cannon shells arc.
  function shotHeight(p) {
    let s3 = p._arc;
    if (!s3) {
      const t = towerNear(p.x, p.y);
      s3 = p._arc = { h0: t ? muzzleH(t) : .5, d0: Math.max(.3, Math.hypot(p.tx - p.x, p.ty - p.y)) };
    }
    const tx = p.target ? ex(p.target) : p.tx, ty = p.target ? ey(p.target) : p.ty;
    const hT = p.target ? (p.target.flying ? .6 : 0) + p.target.def.size * 1.05 : .1;
    const k = Math.max(0, Math.min(1, 1 - Math.hypot(tx - p.x, ty - p.y) / s3.d0));
    return s3.h0 + (hT - s3.h0) * k + (p.kind === "cannon" ? Math.sin(Math.PI * k) * Math.min(1.4, .35 * s3.d0) : 0);
  }

  // Arc lightning: real 3D segments from the spire top to the alien, re-zigged as it flies.
  const _beamUp = new THREE.Vector3(0, 1, 0), _beamV = new THREE.Vector3();
  function beam3D(p) {
    let b = shotMeshes.get(p);
    if (!b) {
      const t = towerNear(p.x, p.y), g = new THREE.Group();
      const from = new THREE.Vector3(t ? t.x + .5 : p.x, t ? muzzleH(t) : (p.sourceHeight ?? .9), t ? t.y + .5 : p.y);
      b = { sp: g, from, segs: [] };
      const coreMat = fxMat(0xffffff, true), glowBeamMat = fxMat(new THREE.Color(p.color || "#c78bff").getHex(), true);
      for (let i = 0; i < 18; i++) {
        const m = new THREE.Mesh(unitGeo("cyl"), i % 2 ? coreMat : glowBeamMat);
        g.add(m);
        b.segs.push(m);
      }
      shotMeshes.set(p, b);
      actorGroup.add(g);
      const tgt = new THREE.Vector3(p.tx, .35, p.ty);
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * 6.28;
        particle(unitGeo("box"), 0xe6d6ff, tgt.x, tgt.y, tgt.z, { add: true, vx: Math.cos(a) * 2, vz: Math.sin(a) * 2, vy: 1 + Math.random() * 2, g: 6, life: .3, grow: [.03, .01] });
      }
      flashBall(b.from.x, b.from.y, b.from.z, 0xc78bff, .12);
    }
    const to = new THREE.Vector3(p.tx, .3, p.ty), a = Math.max(0, p.life / p.max), lv = p.level || 0;
    const pts = [b.from];
    if (lv !== 2) {
      const n = lv === 1 ? 9 : 7, amp = lv === 1 ? .28 : .2, seed = (p.seed || 0) + Math.floor(S.time * 30);
      const rnd = k => { const v = Math.sin(seed * 12.9898 + pts.length * 78.233 + k) * 43758.5453; return v - Math.floor(v); };
      for (let i = 1; i < n; i++) {
        const f = i / n;
        pts.push(new THREE.Vector3(
          b.from.x + (to.x - b.from.x) * f + (rnd(1) - .5) * amp * 2,
          b.from.y + (to.y - b.from.y) * f + (rnd(2) - .5) * amp * 1.4,
          b.from.z + (to.z - b.from.z) * f + (rnd(3) - .5) * amp * 2));
      }
    }
    pts.push(to);
    b.segs.forEach((m, i) => {
      const j = i >> 1, ok = j < pts.length - 1;
      m.visible = ok;
      if (!ok) return;
      const A = pts[j], B = pts[j + 1];
      _beamV.subVectors(B, A);
      const L = _beamV.length();
      m.position.copy(A);
      m.quaternion.setFromUnitVectors(_beamUp, _beamV.normalize());
      const r = (i % 2 ? .018 : .06) * (lv === 2 ? 1.8 : 1);
      m.scale.set(r, L, r);
      m.material.opacity = a;
    });
  }

  function syncShots() {
    for (const p of S.shots) {
      if (p.kind === "beam") { beam3D(p); continue; }
      if (shotMeshes.has(p) && !shotMeshes.get(p).sp) continue; // beam entry from a shot that changed kind mid-life
      let item = shotMeshes.get(p);
      if (!item) {
        const radius = p.kind === "cannon" ? .11 : .065;
        item = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 6),
          fxMat(p.kind === "cannon" ? 0xffa45d : new THREE.Color(TOWERS[p.type]?.color || "#d6f5ff").getHex(), true));
        item.material.opacity = 1;
        shotMeshes.set(p, item);
        actorGroup.add(item);
      }
      item.position.set(p.x, shotHeight(p), p.y);
    }
    for (const [p, item] of [...shotMeshes]) {
      if (S.shots.includes(p)) continue;
      if (item.isGroup) { // arc beam bundle
        actorGroup.remove(item.sp);
        item.traverse(o => { if (o.material && o.material.dispose) o.material.dispose(); });
      } else if (item && item.isMesh) { // projectile shell
        actorGroup.remove(item);
        item.material.dispose();
        item.geometry.dispose();
      } else shotMeshes.delete(p); // stale entry: drop it, nothing to free
    }
  }

  function syncCombatFx(dt) {
    // camera shake fades out
    if (shake > .0005) {
      shake *= Math.pow(.02, dt);
      shakeJx = (Math.random() - .5) * 2 * shake;
      shakeJy = (Math.random() - .5) * 2 * shake;
      applyView();
    } else if (shakeJx || shakeJy) { shakeJx = shakeJy = shake = 0; applyView(); }
    // new game effects: cannon blasts and base-hit flashes
    for (const f of S.fx) {
      if (fxSeen.has(f)) continue;
      fxSeen.add(f);
      if (f.kind === "fire" || f.kind === "plasma" || f.kind === "dust") blast(f);
      else if (f.kind === "flash") addShake(.045);
    }
    // muzzle flashes when a tower fires (arc gets its bolt flash in beam3D)
    for (const t of S.towers) {
      const last = firedSeen.get(t);
      if (t.lastShot !== undefined && t.lastShot !== last) {
        firedSeen.set(t, t.lastShot);
        if (last !== undefined && S.time - t.lastShot < .1 && t.type !== "arc") {
          flashBall(t.x + .5 + Math.cos(t.angle) * .25, muzzleH(t), t.y + .5 + Math.sin(t.angle) * .25,
            t.type === "cannon" ? 0xffc070 : new THREE.Color(TOWERS[t.type].color).getHex(),
            t.type === "cannon" ? .16 : .09);
        }
      }
    }
    // hit sparks
    for (const e of S.enemies) {
      if (e.hitAt === undefined || hitSeen.get(e) === e.hitAt) continue;
      hitSeen.set(e, e.hitAt);
      if (S.time - e.hitAt > .1) continue;
      const q = at3(e);
      if (q.k < 1) continue;
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * 6.28;
        particle(unitGeo("box"), i % 2 ? 0xfff2c0 : new THREE.Color(e.def.color).getHex(), q.x, q.h + e.def.size * 1.05, q.y,
          { add: true, vx: Math.cos(a) * 1.8, vz: Math.sin(a) * 1.8, vy: 1 + Math.random() * 1.5, g: 7, life: .25, grow: [.035, .01] });
      }
    }
    stepParticles(dt);
  }

  // ---------- action camera: close on the fight during a wave, whole board between ----------
  // Implemented the original's way: a 2D zoom/pan of the fitted projection matrix,
  // following the aliens nearest the base while the pack stays in view.
  function actionCam(dt) {
    if (!autoCam || !camBaseProj) return;
    const building = S.buildType || S.ghost || (typeof drag !== "undefined" && drag);
    const fighting = S.enemies.length > 0 && !building && !S.menu && !S.over;
    let z = 1, nx = 0, ny = 0;
    if (fighting) {
      // follow the alien nearest the base, blended with the pack's centre so the rest stays in view
      let lead = null, lp = Infinity, cx = 0, cy = 0;
      for (const e of S.enemies) {
        const q = at3(e);
        cx += q.x; cy += q.y;
        const pr = progress(e);
        if (pr < lp) { lp = pr; lead = q; }
      }
      cx /= S.enemies.length; cy /= S.enemies.length;
      const fx = lead.x * .65 + cx * .35, fy = lead.y * .65 + cy * .35;
      // Un-project through the current view, then re-project with the fitted board
      // projection: NDC stays stable while camZ eases between 1 and ACTION_ZOOM.
      camera.updateMatrixWorld();
      camera.projectionMatrixInverse.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
      const v = new THREE.Vector3(fx, .3, fy)
        .applyMatrix4(camera.projectionMatrixInverse)
        .applyMatrix4(camera.matrixWorldInverse)
        .applyMatrix4(camBaseProj);
      z = ACTION_ZOOM;
      // centre the lead point, a little high so the way ahead (toward the base) shows
      nx = -z * v.x;
      ny = .12 - z * v.y;
    }
    const k = 1 - Math.exp(-dt * (fighting ? 2.2 : 3.2));
    camZ += (z - camZ) * k;
    camNdcX += (nx - camNdcX) * k;
    camNdcY += (ny - camNdcY) * k;
    applyView();
  }

  // ---------- world: raised plateau, surrounding land, scenery, fog ----------
  const WORLD_LOOK = {
    ice: { sky: 0x070c1c, land: 0x8094b8, edge: 0x3c4c6c },
    jupiter: { sky: 0x0c0710, land: 0x8a7a70, edge: 0x4a3a34 },
    mars: { sky: 0x2a120c, land: 0xa06850, edge: 0x5a2a1a },
    earth: { sky: 0x203a5a, land: 0x9aa090, edge: 0x4e5650 },
  };
  const DROP = .4; // how far the land around the board sits below it

  function scenery(w, theme) {
    const rnd = k => hash2(k * 3.1, k * 7.7, 99);
    const outside = (x, z, m) => x < -m || x > COLS + m || z < -m || z > ROWS + m;
    const land = -DROP;
    for (let k = 0; k < 140; k++) {
      const x = -14 + rnd(k) * (COLS + 28), z = -16 + rnd(k + 500) * (ROWS + 22);
      if (!outside(x, z, .8)) continue;
      const behind = z < -.5, s = .5 + rnd(k + 900) * (behind ? 1.4 : .6);
      if (theme === "ice") {
        if (rnd(k + 50) < .35) {
          const sp = part(w, new THREE.ConeGeometry(.22 * s, 1.3 * s, 5), 0xbcd8f4, x, land + .6 * s, z, { emissive: 0x16304e }, .02);
          sp.rotation.z = (rnd(k + 7) - .5) * .3;
        } else {
          const b = part(w, new THREE.IcosahedronGeometry(.4 * s, 0), 0x9fb8d6, x, land + .12 * s, z, {}, .02);
          b.scale.y = .6;
          b.rotation.y = rnd(k + 3) * 6;
        }
      } else if (theme === "jupiter") {
        const a = part(w, new THREE.DodecahedronGeometry(.35 * s, 0), rnd(k + 2) < .5 ? 0x8a7a70 : 0x6a6470,
          x, land + (rnd(k + 8) < .4 ? .6 + rnd(k + 9) * 1.6 : .15 * s), z, {}, .02);
        a.rotation.set(rnd(k + 4) * 6, rnd(k + 5) * 6, 0);
        a.userData.drift = rnd(k + 6) + .2;
      } else if (theme === "mars") {
        if (behind && rnd(k + 50) < .4) {
          const h = .6 + rnd(k + 11) * 1.2;
          part(w, cylGeo(.7 * s, .9 * s, h, 7), 0xa04e30, x, land + h / 2, z, {}, .03);
          part(w, cylGeo(.72 * s, .7 * s, .08, 7), 0xc46a44, x, land + h, z, {}, 0);
        } else {
          const b = part(w, new THREE.DodecahedronGeometry(.3 * s, 0), 0x9a4a2e, x, land + .1 * s, z, {}, .02);
          b.scale.y = .6;
        }
      } else {
        if (behind && rnd(k + 50) < .55) { // city skyline behind the board
          const h = .8 + rnd(k + 11) * 2.4, wd = .7 + rnd(k + 12) * .6;
          const winTex = canvasTex(64, 64, c => {
            c.fillStyle = ["#8a9286", "#6e7888", "#9a8f80"][k % 3];
            c.fillRect(0, 0, 64, 64);
            for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) {
              c.fillStyle = hash2(r, q, k % 3) < .3 ? "#ffe08a" : "#2b3342";
              c.fillRect(5 + q * 15, 5 + r * 15, 9, 9);
            }
          });
          part(w, boxGeo(wd, h, wd), new THREE.MeshToonMaterial({ map: winTex, gradientMap: ensureToon() }), x, land + h / 2, z, {}, .03);
        } else { // park trees
          part(w, cylGeo(.04, .05, .25, 6), 0x5a3e26, x, land + .12, z, {}, 0);
          part(w, new THREE.IcosahedronGeometry(.28 * s, 1), rnd(k + 3) < .5 ? 0x4f8a3e : 0x5e9440, x, land + .25 + .25 * s, z, {}, .02);
        }
      }
    }
    if (theme !== "earth") { // stars over space worlds
      const sp = [];
      for (let i = 0; i < 400; i++) sp.push(-30 + Math.random() * (COLS + 60), 8 + Math.random() * 20, -40 + Math.random() * 30);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
      w.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: .1 })));
    }
  }

  function boardKey() {
    return `${S.map}:${S.variant}:${ROWS}:${cv.width}:${cv.height}`;
  }

  function buildWorld() {
    if (!ensureRenderer() || !S) return;
    lastBoardKey = boardKey();
    if (terrainGroup) { scene.remove(terrainGroup); disposeGroup(terrainGroup); }
    if (actorGroup) { scene.remove(actorGroup); disposeGroup(actorGroup); }
    terrainGroup = new THREE.Group();
    actorGroup = new THREE.Group();
    scene.add(terrainGroup, actorGroup);
    pathDotsGroup = null;
    lastPathKey = "";
    towerMeshes.clear(); enemyMeshes.clear(); shotMeshes.clear();
    particles.length = 0;
    const th = WORLDS[S.map].theme, look = WORLD_LOOK[th] || WORLD_LOOK.ice;
    const skyGlow = { ice: "rgba(67,154,224,.58)", jupiter: "rgba(216,139,92,.53)", mars: "rgba(221,96,59,.52)", earth: "rgba(66,171,126,.5)" }[th];
    stageElement.style.setProperty("--sky-glow", skyGlow);

    // sky and fog: fog only on the far scenery, never the board
    scene.background = new THREE.Color(look.sky);
    scene.fog = new THREE.Fog(look.sky, 30, 56);

    // the board: a raised plateau; its top is the 2D ground art, lit by the scene so it takes shadows
    const top = new THREE.Mesh(new THREE.PlaneGeometry(COLS, ROWS),
      new THREE.MeshLambertMaterial({ map: boardGroundTexture(), depthWrite: false }));
    top.rotation.x = -Math.PI / 2;
    top.position.set(COLS / 2, .002, ROWS / 2);
    top.receiveShadow = true;
    top.renderOrder = -2;
    terrainGroup.add(top);
    const cliff = new THREE.Mesh(boxGeo(COLS + .3, DROP, ROWS + .3),
      new THREE.MeshLambertMaterial({ color: look.edge, depthWrite: false }));
    cliff.position.set(COLS / 2, -DROP / 2 - .002, ROWS / 2);
    cliff.renderOrder = -3;
    terrainGroup.add(cliff);
    // surrounding land: the world's ground texture, tinted, repeating
    if (landTexture) landTexture.dispose();
    landTexture = canvasTex(160, 160, c => {
      c.setTransform(16, 0, 0, 16, 0, 0);
      THEMES[th].ground(c);
    }, [9, 9]);
    const land = new THREE.Mesh(new THREE.PlaneGeometry(90, 90),
      new THREE.MeshLambertMaterial({ map: landTexture, color: look.land, depthWrite: false }));
    land.rotation.x = -Math.PI / 2;
    land.position.set(COLS / 2, -DROP, ROWS / 2);
    land.receiveShadow = true;
    land.renderOrder = -4;
    terrainGroup.add(land);
    scenery(terrainGroup, th);

    // glowing rim around the plateau
    const edgeMat = glowMat(0x91dce8, .35);
    for (const [x, z, w, d] of [[COLS / 2, -.012, COLS, .025], [COLS / 2, ROWS + .012, COLS, .025], [-.012, ROWS / 2, .025, ROWS], [COLS + .012, ROWS / 2, .025, ROWS]]) {
      const e = part(terrainGroup, boxGeo(w, .08, d), edgeMat, x, .03, z, {}, 0);
      e.castShadow = false;
    }

    // obstacles (hazard rocks + raised run blocks) and scenery planters
    for (let i = 0; i < ROCKS.length; i++) if (ROCKS[i]) addRock(i % COLS, Math.floor(i / COLS), ROCKS[i]);
    for (const [x, y] of SCENERY) {
      if (th === "earth") {
        const planter = part(terrainGroup, boxGeo(.93, .05, .93), 0x345a32, x + .5, .025, y + .5, {}, 0);
        planter.castShadow = false;
        for (let j = 0; j < 3; j++) {
          const tx = x + .2 + j * .3, tz = y + .48 + (j % 2) * .1, radius = .16 + hash2(x, y, j + 60) * .07;
          part(terrainGroup, cylGeo(.035, .045, .34, 5), 0x6e4a2d, tx, .2, tz, {}, 0);
          part(terrainGroup, new THREE.IcosahedronGeometry(radius, 1), j % 2 ? 0x5c9544 : 0x78ae53, tx, .42, tz, {}, .02);
        }
      }
    }

    portalNodes = PORTALS.map((p, i) => {
      const g = portalModel(i);
      g.position.set(p.entry.x + .5, 0, p.entry.y + .5);
      terrainGroup.add(g);
      return { g, index: i };
    });
    baseNode = baseModel();
    terrainGroup.add(baseNode);

    rangeDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 56),
      new THREE.MeshBasicMaterial({ color: "#4fd1ff", transparent: true, opacity: .11, side: THREE.DoubleSide, depthWrite: false }));
    rangeDisc.rotation.x = -Math.PI / 2;
    rangeDisc.position.y = .024;
    rangeDisc.visible = false;
    terrainGroup.add(rangeDisc);
    rangeRing = new THREE.Mesh(new THREE.RingGeometry(.965, 1, 56),
      new THREE.MeshBasicMaterial({ color: "#b4f7ff", transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false }));
    rangeRing.rotation.x = -Math.PI / 2;
    rangeRing.position.y = .03;
    rangeRing.visible = false;
    terrainGroup.add(rangeRing);
    ghostTile = new THREE.Mesh(new THREE.PlaneGeometry(.94, .94),
      new THREE.MeshBasicMaterial({ color: "#5dff9b", transparent: true, opacity: .25, side: THREE.DoubleSide, depthWrite: false }));
    ghostTile.rotation.x = -Math.PI / 2;
    ghostTile.position.y = .025;
    ghostTile.visible = false;
    terrainGroup.add(ghostTile);
    fitRenderer();
  }

  function rebuildWorld(force = false) {
    if (!force && terrainGroup && lastBoardKey === boardKey()) return;
    buildWorld();
  }

  // Only free what this group owns: cloned flash materials, instanced route dots.
  // The rest (toon/ink/particle materials, unit geometries) are module-cached.
  function disposeGroup(group) {
    group.traverse(object => {
      if (object.isInstancedMesh) object.geometry.dispose();
      const mats = Array.isArray(object.material) ? object.material : object.material ? [object.material] : [];
      for (const m of mats) {
        if (!m.__base || m === m.__base) continue; // module-cached material, keep
        const shared = mats.filter(x => x.__base === m.__base);
        if (shared.length === 1) m.dispose(); // the clone was the last user
      }
    });
  }

  function syncPathDots() {
    const key = `${S.map}|${S.variant}|${PORTALS.map(p => `${p.entry.x},${p.entry.y}`).join(";")}|${S.towers.map(t => idx(t.x, t.y)).sort((a, b) => a - b).join(",")}`;
    if (pathDotsGroup && key === lastPathKey) return;
    if (pathDotsGroup) { terrainGroup.remove(pathDotsGroup); disposeGroup(pathDotsGroup); }
    lastPathKey = key;
    const routeCells = new Set();
    for (const portal of PORTALS) {
      let x = portal.entry.x, y = portal.entry.y;
      let pdx = -portal.sdir[0], pdy = -portal.sdir[1], guard = 0;
      if (S.dist[idx(x, y)] < 0) continue;
      while (!(x === EXIT.x && y === EXIT.y) && guard++ < COLS * ROWS) {
        routeCells.add(idx(x, y));
        const next = nextStep(x, y, pdx, pdy);
        if (!next) break;
        pdx = next[0] - x;
        pdy = next[1] - y;
        x = next[0];
        y = next[1];
      }
    }
    if (!routeCells.size) return;
    pathDotsGroup = new THREE.Group();
    const dot = new THREE.InstancedMesh(
      new THREE.CircleGeometry(.07, 12),
      new THREE.MeshBasicMaterial({ color: MARKERS.scheme().base, transparent: true, opacity: .58, side: THREE.DoubleSide, depthWrite: false }),
      routeCells.size,
    );
    const transform = new THREE.Object3D();
    let instance = 0;
    for (const cell of routeCells) {
      transform.position.set(cell % COLS + .5, .032, Math.floor(cell / COLS) + .5);
      transform.rotation.set(-Math.PI / 2, 0, 0);
      transform.updateMatrix();
      dot.setMatrixAt(instance++, transform.matrix);
    }
    dot.instanceMatrix.needsUpdate = true;
    dot.renderOrder = 2;
    pathDotsGroup.add(dot);
    terrainGroup.add(pathDotsGroup);
  }

  function syncSelection() {
    const selected = S.selected;
    const ghost = S.ghost;
    const target = selected || (ghost && S.buildType ? { x: ghost.x, y: ghost.y, type: S.buildType, level: 0 } : null);
    if (ghostTile) {
      ghostTile.visible = !!ghost && !selected;
      if (ghost) {
        ghostTile.position.set(ghost.x + .5, .036, ghost.y + .5);
        ghostTile.material.color.set(canPlace(S.buildType, ghost.x, ghost.y) ? "#63ffac" : "#ff5d7a");
      }
    }
    if (!target || !rangeRing || !rangeDisc) {
      if (rangeRing) rangeRing.visible = false;
      if (rangeDisc) rangeDisc.visible = false;
      return;
    }
    const statsNow = stats(target);
    rangeRing.visible = rangeDisc.visible = true;
    rangeRing.position.set(target.x + .5, .035, target.y + .5);
    rangeDisc.position.set(target.x + .5, .03, target.y + .5);
    rangeRing.scale.setScalar(statsNow.range);
    rangeDisc.scale.setScalar(statsNow.range);
    const col = TOWERS[target.type].color;
    rangeRing.material.color.set(col);
    rangeDisc.material.color.set(col);
  }

  // ---------- HUD overlay canvas: health bars, floating text, upgrade badges, base bar ----------
  const _proj = new THREE.Vector3();
  function project(x, h, y) {
    _proj.set(x, h, y).project(camera);
    return [(_proj.x + 1) / 2 * cv.width, (1 - _proj.y) / 2 * cv.height, _proj.z]; // CSS-pixel board space
  }

  function renderHud() {
    const c = hudCanvas.getContext("2d");
    const scale = hudCanvas.width / cv.width; // hud canvas is in device pixels; draw in CSS pixels
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, hudCanvas.width, hudCanvas.height);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    const W = cv.width / DPR, H = cv.height / DPR;

    // enemy health bars
    for (const enemy of S.enemies) {
      if (enemy.hp >= enemy.maxHp) continue;
      const q = at3(enemy);
      if (q.k < 1) continue;
      const [x, py] = project(q.x, q.h + enemy.def.size * 2.2, q.y);
      if (py < 4 || py > H) continue;
      const barW = Math.max(12, CELL * .72), barH = Math.max(3, CELL * .09);
      c.fillStyle = "rgba(0,0,0,.78)";
      c.fillRect(x - barW / 2 - 1, py - 1, barW + 2, barH + 2);
      c.fillStyle = enemy.hp / enemy.maxHp > .4 ? "#63ff9b" : "#ff5d7a";
      c.fillRect(x - barW / 2, py, barW * Math.max(0, enemy.hp / enemy.maxHp), barH);
    }

    // floating text and upgrade badges
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const f of S.fx) {
      if (f.kind !== "text") continue;
      const a = f.life / f.max;
      const [x, y] = project(f.x, .6, f.y);
      c.globalAlpha = Math.min(1, a * 2);
      c.font = `800 ${f.big ? 20 : 14}px system-ui, sans-serif`;
      c.lineWidth = 3;
      c.strokeStyle = "rgba(5,8,15,0.9)";
      c.strokeText(f.text, x, y);
      c.fillStyle = f.color;
      c.fillText(f.text, x, y);
      c.globalAlpha = 1;
    }
    for (const t of S.towers) {
      const ev = evolveState(t);
      if (ev.k < 0) continue;
      const [x, y] = project(t.x + .5, 1.1, t.y + .5);
      c.globalAlpha = Math.min(1, ev.k * 3);
      c.font = "800 11px system-ui, sans-serif";
      c.lineWidth = 3;
      c.strokeStyle = "rgba(5,8,15,0.9)";
      c.strokeText("UPGRADE", x, y);
      c.fillStyle = TOWERS[t.type].color;
      c.fillText("UPGRADE", x, y);
      c.globalAlpha = 1;
    }

    // base health bar under the base, in the strip below the bottom row
    const baseRatio = Math.max(0, Math.min(1, S.lives / S.maxLives));
    const [bx0, by] = project(EXIT.x + .5, 0, EXIT.y + 1.04);
    const [bx1] = project(EXIT.x + 1.15, 0, EXIT.y + 1.04);
    const barW = Math.max(58, Math.abs(bx1 - bx0)), barH = 12;
    const bx = Math.max(2, Math.min(W - barW - 2, bx0 - barW / 2)), byy = Math.min(H - barH - 2, by + 1);
    c.fillStyle = "rgba(5,8,15,0.85)";
    c.fillRect(bx - 1, byy - 1, barW + 2, barH + 2);
    c.fillStyle = baseColor();
    c.globalAlpha = .85;
    c.fillRect(bx, byy, barW * baseRatio, barH);
    c.globalAlpha = 1;
    c.font = "800 10px system-ui, sans-serif";
    const label = `BASE ♥ ${S.lives}/${S.maxLives}`;
    c.lineWidth = 2.5;
    c.strokeStyle = "rgba(5,8,15,0.95)";
    c.strokeText(label, bx + barW / 2, byy + barH / 2 + .5);
    c.fillStyle = "#ffffff";
    c.fillText(label, bx + barW / 2, byy + barH / 2 + .5);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  function render3D() {
    if (!is3d || !S || !ensureRenderer()) return;
    const now = performance.now();
    const dt = Math.min(.05, lastRender ? (now - lastRender) / 1000 : .016);
    lastRender = now;
    frameNo++;
    if (boardKey() !== lastBoardKey) rebuildWorld(true);
    syncPathDots();
    syncTowers();
    syncEnemies();
    syncShots();
    syncCombatFx(S.menu ? 0 : dt);
    syncSelection();
    for (const portal of portalNodes) animatePortal(portal.g, S.time - (S.portalFlare[portal.index] ?? -9));
    if (baseNode) animateBase(baseNode);
    if (terrainGroup) terrainGroup.traverse(item => { if (item.userData.drift) item.rotation.y += .002 * item.userData.drift; });
    if (!S.menu) actionCam(dt);
    renderer.render(scene, camera);
    renderHud();
  }

  // Tap -> board point. A tap on a tower's or alien's body counts as that square,
  // not the ground behind it (the original V3's body-picking trick).
  function pointOnBoard(clientX, clientY) {
    if (!is3d || !camera || !raycaster) return null;
    const rect = glCanvas.getBoundingClientRect();
    const W = cv.width / DPR, H = cv.height / DPR;
    const sx = (clientX - rect.left) * W / rect.width;
    const sy = (clientY - rect.top) * H / rect.height;
    let best = null, bestY = -Infinity;
    const body = (x, y, h0, h1, half) => {
      const [bx, by] = project(x, h0, y), [, ty] = project(x, h1, y), [rx] = project(x + half, h0, y);
      if (Math.abs(sx - bx) <= Math.abs(rx - bx) && sy <= by + 4 && sy >= ty && by > bestY) {
        bestY = by;
        best = { x, y };
      }
    };
    for (const t of S.towers) body(t.x + .5, t.y + .5, 0, .95, .4);
    for (const e of S.enemies) {
      const q = at3(e);
      if (q.k >= 1) body(q.x, q.y, q.h, q.h + e.def.size * 2, Math.max(.25, e.def.size));
    }
    if (best) return { x: Math.floor(best.x), y: Math.floor(best.y) };
    const nx = sx / W * 2 - 1, ny = 1 - sy / H * 2;
    raycaster.setFromCamera({ x: nx, y: ny }, camera);
    const point = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(groundPlaneRay, point)) return null;
    if (point.x < 0 || point.x >= COLS || point.z < 0 || point.z >= ROWS) return null;
    return { x: point.x, y: point.z };
  }

  function setZoom(value, save = true) {
    camZoom = Math.max(1, Math.min(1.5, value));
    if (save) localStorage.setItem("alienDefense3DZoom", camZoom.toFixed(2));
    updateViewButton();
    fitCamera();
  }

  function moveCamera(dx, dz) {
    camPan.x = Math.max(-3.5, Math.min(3.5, camPan.x + dx));
    camPan.z = Math.max(-5, Math.min(5, camPan.z + dz));
    localStorage.setItem("alienDefense3DPan", JSON.stringify(camPan));
    fitCamera();
  }

  function panDirection(direction) {
    const step = 1.2;
    if (direction === "up") moveCamera(0, -step);
    else if (direction === "down") moveCamera(0, step);
    else if (direction === "left") moveCamera(-step, 0);
    else if (direction === "right") moveCamera(step, 0);
    else if (direction === "reset") {
      camPan = { x: 0, z: 0 };
      localStorage.setItem("alienDefense3DPan", JSON.stringify(camPan));
      fitCamera();
    }
  }

  viewButton.addEventListener("click", () => setView(!is3d));
  viewLevelButton.addEventListener("click", () => {
    cameraLevel = (cameraLevel + 1) % VIEW_LEVELS.length;
    tiltLevel = cameraLevel; // view levels carry their own tilt
    localStorage.setItem("alienDefense3DLevel", String(cameraLevel));
    localStorage.setItem("alienDefense3DTilt", String(tiltLevel));
    updateViewButton();
    fitCamera();
  });
  tiltButton.addEventListener("click", () => {
    tiltLevel = (tiltLevel + 1) % TILT_LEVELS.length;
    localStorage.setItem("alienDefense3DTilt", String(tiltLevel));
    updateViewButton();
    fitCamera();
  });
  zoomInButton.addEventListener("click", () => setZoom(camZoom + .08));
  zoomOutButton.addEventListener("click", () => setZoom(camZoom - .08));
  cameraPad.querySelectorAll("[data-pan]").forEach(button => button.addEventListener("click", event => {
    event.stopPropagation();
    panDirection(button.dataset.pan);
  }));

  stageElement.addEventListener("pointerdown", event => {
    if (!is3d || event.target.closest("button")) return;
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY, type: event.pointerType });
    const touches = [...activePointers.values()].filter(point => point.type === "touch");
    if (touches.length >= 2) {
      pinchDistance = Math.hypot(touches[0].x - touches[1].x, touches[0].y - touches[1].y);
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  stageElement.addEventListener("pointermove", event => {
    if (!is3d || !activePointers.has(event.pointerId)) return;
    const prior = activePointers.get(event.pointerId);
    activePointers.set(event.pointerId, { ...prior, x: event.clientX, y: event.clientY });
    const touches = [...activePointers.values()].filter(point => point.type === "touch");
    if (touches.length < 2) return;
    const distance = Math.hypot(touches[0].x - touches[1].x, touches[0].y - touches[1].y);
    if (pinchDistance > 0 && distance > 0) setZoom(camZoom * distance / pinchDistance);
    pinchDistance = distance;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  const endPointer = event => {
    activePointers.delete(event.pointerId);
    if ([...activePointers.values()].filter(point => point.type === "touch").length < 2) pinchDistance = 0;
  };
  stageElement.addEventListener("pointerup", endPointer, true);
  stageElement.addEventListener("pointercancel", endPointer, true);
  stageElement.addEventListener("wheel", event => {
    if (!is3d) return;
    event.preventDefault();
    setZoom(camZoom * (event.deltaY < 0 ? 1.06 : .94));
  }, { passive: false });
  window.addEventListener("keydown", event => {
    if (!is3d || !event.key.startsWith("Arrow")) return;
    const direction = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[event.key];
    if (direction) { event.preventDefault(); panDirection(direction); }
  });
  window.addEventListener("resize", fitRenderer);
  window.addEventListener("alien-defense-resize", fitRenderer);
  updateViewButton();
  if (is3d) setView(true);
  window.renderBattlefield3D = render3D;
  window.boardPoint3D = pointOnBoard;
  window.isBattlefield3D = () => is3d;
  window.refreshBattlefield3D = () => { if (is3d) rebuildWorld(true); };
})();