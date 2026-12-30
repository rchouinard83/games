// Three-quarter view towers: seen from above at an angle, with real height, and weapons that turn
// on the ground plane to track a target. Draws into a 1×1 board cell at the origin (same contract as
// the other tower art): QUARTER.draw(c, type, era, state, aim)
//   type: people | bolt | frost | cannon | arc     era: 0 Medieval, 1 Modern, 2 Futuristic
//   state: { t, fire (1→0 after a shot), charge (0→1) }   aim: angle on the ground plane (0 = right, +y = toward viewer)
"use strict";
const QUARTER = (() => {
  const TAU = Math.PI * 2, Y = 0.55, INK = "#070a12";   // Y: how much the ground plane is squashed
  const COL = { people: "#7ee8a0", bolt: "#4fd1ff", frost: "#9be7ff", cannon: "#ffa45d", arc: "#c78bff" };
  const GX = 50, GY = 74; // ground centre of the cell, in 100-unit cell space

  // ---------- helpers ----------
  function hx(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const m = f < 0 ? 0 : 255, a = Math.abs(f);
    r = Math.round(r + (m - r) * a); g = Math.round(g + (m - g) * a); b = Math.round(b + (m - b) * a); return `rgb(${r},${g},${b})`; }
  function ha(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`; }
  const ell = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, TAU); };
  const ink = (c, w = 1.8) => { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); };
  const lin = (c, x0, y0, x1, y1, ...cs) => { const g = c.createLinearGradient(x0, y0, x1, y1); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };
  const glowOn = (c, col, b) => { c.shadowColor = col; c.shadowBlur = b * GL; }, glowOff = c => { c.shadowBlur = 0; };
  let GL = 1, NOBEAM = false; // NOBEAM: the game draws its own beams to the target
  // ground point (plane coords px,py relative to ground centre) -> screen
  const P = (px, py, h = 0) => [GX + px, GY + py * Y - h];
  // upright cylinder standing at plane point, radius r, height h
  function cylinder(c, px, py, r, h, top, side, sideDark, w = 1.6, h0 = 0) {
    const [x, y] = P(px, py, h0), ry = r * Y;
    c.beginPath(); c.moveTo(x - r, y - h); c.lineTo(x - r, y); c.ellipse(x, y, r, ry, 0, Math.PI, 0, true); c.lineTo(x + r, y - h); c.closePath();
    c.fillStyle = lin(c, x - r, 0, x + r, 0, side, sideDark); c.fill(); ink(c, w);
    ell(c, x, y - h, r, ry); c.fillStyle = top; c.fill(); ink(c, w);
  }
  // cone frustum (r0 at the base, r1 at the top)
  function frustum(c, px, py, r0, r1, h, top, side, sideDark) {
    const [x, y] = P(px, py);
    c.beginPath(); c.moveTo(x - r1, y - h); c.lineTo(x - r0, y); c.ellipse(x, y, r0, r0 * Y, 0, Math.PI, 0, true); c.lineTo(x + r1, y - h); c.closePath();
    c.fillStyle = lin(c, x - r0, 0, x + r0, 0, side, sideDark); c.fill(); ink(c);
    ell(c, x, y - h, r1, r1 * Y); c.fillStyle = top; c.fill(); ink(c);
  }
  // a flat shape drawn on the ground plane at height h, rotated by `ang`, extruded `depth` downward
  function onPlane(c, px, py, h, ang, depth, shape) {
    const [x, y] = P(px, py, h);
    for (let k = depth; k > 0; k -= Math.max(0.8, depth / 6)) { c.save(); c.translate(x, y + k); c.scale(1, Y); c.rotate(ang); shape(c, true); c.restore(); }
    c.save(); c.translate(x, y); c.scale(1, Y); c.rotate(ang); shape(c, false); c.restore();
  }
  // a point on the plane `d` units ahead along `ang`, at height h
  const ahead = (ang, d, h = 0, px = 0, py = 0) => P(px + Math.cos(ang) * d, py + Math.sin(ang) * d, h);
  // 3D point in a frame turned toward the aim: f = forward, sd = sideways, h = height
  const W3 = ang => (f, sd, h) => P(f * Math.cos(ang) - sd * Math.sin(ang), f * Math.sin(ang) + sd * Math.cos(ang), h);
  const depthOf = (ang, f, sd) => f * Math.sin(ang) + sd * Math.cos(ang); // bigger = nearer the viewer
  function beam(c, p0, p1, w, col, dark) { c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = w + 2.4; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
    c.strokeStyle = dark ? lin(c, p0[0], p0[1] - w, p0[0], p0[1] + w, col, dark) : col; c.lineWidth = w; c.stroke(); }
  function castShadow(c, r, k = 1) { const [x, y] = P(6 * k, 5 * k); c.fillStyle = "rgba(0,0,0,0.38)"; ell(c, x, y, r * 1.05, r * Y * 0.95); c.fill(); }
  function flash(c, x, y, r, f, col = "#ffe08a") { if (f <= 0.45) return; glowOn(c, col, 6); c.fillStyle = col; c.beginPath();
    for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7, d = k % 2 ? r * 0.4 : r; c.lineTo(x + Math.cos(a) * d * f, y + Math.sin(a) * d * f); } c.closePath(); c.fill(); glowOff(c); }
  function zig(c, x0, y0, x1, y1, n, amp, seed) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; c.beginPath(); c.moveTo(x0, y0);
    for (let k = 1; k < n; k++) { const o = ((Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1) * amp; c.lineTo(x0 + dx * k / n + nx * o, y0 + dy * k / n + ny * o); } c.lineTo(x1, y1); }

  // ---------- bases, one per era ----------
  function base(c, era, col, t, r = 40) {
    castShadow(c, r);
    if (era === 0) { // round stone platform
      cylinder(c, 0, 0, r, 7, lin(c, GX - r, GY - 20, GX + r, GY + 10, "#c9b38c", "#7a6446"), "#7c6648", "#4a3a26");
      const [x, y] = P(0, 0, 7); c.strokeStyle = "rgba(60,44,26,0.55)"; c.lineWidth = 1.1;
      ell(c, x, y, r * 0.55, r * 0.55 * Y); c.stroke();
      for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + 0.2; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55 * Y); c.lineTo(x + Math.cos(a) * r * 0.98, y + Math.sin(a) * r * 0.98 * Y); c.stroke(); }
    } else if (era === 1) { // steel plate with hazard stripes round the edge
      const [x, y] = P(0, 0);
      c.save(); c.beginPath(); c.moveTo(x - r, y - 7); c.lineTo(x - r, y); c.ellipse(x, y, r, r * Y, 0, Math.PI, 0, true); c.lineTo(x + r, y - 7); c.closePath(); c.clip();
      for (let k = -12; k < 14; k++) { c.fillStyle = k % 2 ? "#ffd25d" : "#141826"; c.beginPath(); const x0 = x + k * 6; c.moveTo(x0, y + 25); c.lineTo(x0 + 6, y - 8); c.lineTo(x0 + 12, y - 8); c.lineTo(x0 + 6, y + 25); c.fill(); }
      c.restore();
      c.beginPath(); c.moveTo(x - r, y - 7); c.lineTo(x - r, y); c.ellipse(x, y, r, r * Y, 0, Math.PI, 0, true); c.lineTo(x + r, y - 7); ink(c);
      ell(c, x, y - 7, r, r * Y); c.fillStyle = lin(c, x - r, y - 25, x + r, y + 10, "#aab4d0", "#3c4668"); c.fill(); ink(c);
      c.strokeStyle = ha(col, 0.9); c.lineWidth = 1.6; ell(c, x, y - 7, r * 0.72, r * 0.72 * Y); c.stroke();
      c.fillStyle = "#1c2238"; for (const a of [0.6, 2.2, 3.8, 5.4]) { c.beginPath(); c.arc(x + Math.cos(a) * r * 0.86, y - 7 + Math.sin(a) * r * 0.86 * Y, 1.6, 0, TAU); c.fill(); }
    } else { // glowing hover pad
      const p = 0.5 + 0.5 * Math.sin(t * 2.4), [x, y] = P(0, 0);
      glowOn(c, col, 10); c.fillStyle = ha(col, 0.22 + 0.2 * p); ell(c, x, y + 2, r * 1.05, r * Y * 1.05); c.fill(); glowOff(c);
      cylinder(c, 0, 0, r * 0.88, 5, lin(c, x - r, y - 20, x + r, y + 10, "#4a5578", "#161b30"), "#2a3150", "#0e1222");
      c.strokeStyle = ha(col, 0.95); c.lineWidth = 2; ell(c, x, y - 5, r * 0.68, r * 0.68 * Y); c.stroke();
    }
  }
  function flag(c, px, py, h, col, t) {
    const [x, y] = P(px, py); c.strokeStyle = "#2a2f42"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke();
    c.beginPath(); c.moveTo(x, y - h); for (let k = 0; k <= 5; k++) c.lineTo(x + k * 3.6, y - h + Math.sin(t * 6 - k * 0.9) * 1.6);
    for (let k = 5; k >= 0; k--) c.lineTo(x + k * 3.6, y - h + 10 + Math.sin(t * 6 - k * 0.9) * 1.6); c.closePath(); c.fillStyle = col; c.fill(); ink(c, 1.2);
  }

  // ---------- PEOPLE: a squad of three on a pad ----------
  function people(c, era, s, aim) {
    const col = COL.people; base(c, era, col, s.t, 36);
    flag(c, -22, -14, 52, ["#c8402e", "#4fd1ff", "#5dbb73"][era], s.t);
    const BODY = [["#8a5a3a", "#5a3a22"], ["#5a6a8c", "#2e3852"], ["#2f3a5a", "#151b2e"]][era];
    const HEAD = ["#f0c49a", "#55627e", "#cfd6ea"][era];
    const squad = [[0, -12], [-15, 8], [15, 8]].sort((a, b) => a[1] - b[1]);
    for (const [px, py] of squad) {
      const bob = Math.abs(Math.sin(s.t * 4 + px)) * 0.8, [x, y] = P(px, py, 10);
      c.fillStyle = "rgba(0,0,0,0.35)"; const [sx, sy] = P(px + 2, py + 2); ell(c, sx, sy, 7, 7 * Y); c.fill();
      cylinder(c, px, py, 6.5, 14 + bob, BODY[0], BODY[0], BODY[1], 1.4);
      // weapon pointing along the aim on the ground plane
      const [hx0, hy0] = P(px, py, 12 + bob), reach = era === 0 ? 24 : 15, [tx, ty] = ahead(aim, reach, 13 + bob, px, py);
      c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = era === 0 ? 3.4 : 4.6; c.beginPath(); c.moveTo(hx0, hy0); c.lineTo(tx, ty); c.stroke();
      c.strokeStyle = era === 0 ? "#b48a52" : era === 1 ? "#2a2f42" : "#36405e"; c.lineWidth = era === 0 ? 1.8 : 3; c.stroke();
      if (era === 0) { c.fillStyle = "#e6ecf5"; c.beginPath(); c.moveTo(tx + Math.cos(aim) * 5, ty + Math.sin(aim) * 5 * Y); c.lineTo(tx - Math.sin(aim) * 2.5, ty + Math.cos(aim) * 2.5 * Y); c.lineTo(tx + Math.sin(aim) * 2.5, ty - Math.cos(aim) * 2.5 * Y); c.closePath(); c.fill(); ink(c, 1);
        const [shx, shy] = ahead(aim + 1.4, 6, 9 + bob, px, py); ell(c, shx, shy, 5.5, 5.5); c.fillStyle = "#b8402e"; c.fill(); ink(c, 1.3); c.fillStyle = "#e8c070"; ell(c, shx, shy, 1.8, 1.8); c.fill(); }
      if (era === 2) { glowOn(c, col, 6); c.fillStyle = col; ell(c, tx, ty, 2.2, 2.2); c.fill(); glowOff(c); }
      if (era > 0) flash(c, tx + Math.cos(aim) * 3, ty + Math.sin(aim) * 3 * Y, 6, s.fire, era === 2 ? col : "#ffe08a");
      // head / helmet
      ell(c, x, y - 8, 5, 5); c.fillStyle = HEAD; c.fill(); ink(c, 1.3);
      if (era === 0) { c.fillStyle = "#9aa3b5"; c.beginPath(); c.ellipse(x, y - 9.5, 5.4, 3.6, 0, Math.PI, 0); c.fill(); ink(c, 1); }
      if (era === 1) { c.fillStyle = "#3c4866"; c.beginPath(); c.ellipse(x, y - 9, 5.8, 4.2, 0, Math.PI, 0); c.fill(); ink(c, 1); }
      if (era === 2) { glowOn(c, col, 5); c.fillStyle = col; c.fillRect(x - 4.2, y - 9.5, 8.4, 2.4); glowOff(c); }
    }
  }

  // ---------- BOLT ----------
  function bolt(c, era, s, aim) {
    const col = COL.bolt;
    if (era === 0) { // round stone tower with a crossbow on the battlements
      base(c, 0, col, s.t, 32);
      cylinder(c, 0, 0, 20, 34, "#b8a37c", "#c4b494", "#6e5e44");
      const [x, y] = P(0, 0, 34); c.strokeStyle = "rgba(50,38,24,0.5)"; c.lineWidth = 1;
      for (let k = 1; k < 4; k++) { const yy = y + k * 8.5; c.beginPath(); c.ellipse(x, yy, 20, 20 * Y, 0, 0.1, Math.PI - 0.1); c.stroke(); }
      // merlons round the top: back ones, crossbow, front ones
      const merlon = a => { const px = Math.cos(a) * 16, py = Math.sin(a) * 16; cylinder(c, px, py, 4, 7, "#c9b48e", "#a8885a", "#5a4327", 1.1, 34); };
      const ms = Array.from({ length: 8 }, (_, k) => k * TAU / 8 + 0.2);
      ms.filter(a => Math.sin(a) < 0).forEach(merlon);
      const kick = s.fire * 3;
      onPlane(c, 0, 0, 38, aim, 2, (c, d) => { // crossbow lying on the plane
        c.fillStyle = d ? "#3a2a18" : "#9a7650"; c.beginPath(); c.roundRect(-10 - kick, -2.2, 26, 4.4, 1.5); c.fill(); if (!d) ink(c, 1.2);
        c.strokeStyle = d ? "#3a2a18" : "#dccaa0"; c.lineWidth = 3; c.beginPath(); c.moveTo(12, -13); c.quadraticCurveTo(18, 0, 12, 13); c.stroke();
        if (!d) { c.strokeStyle = "#f6f0e2"; c.lineWidth = 1; c.beginPath(); c.moveTo(12, -13); c.lineTo(12 - 10 * (1 - s.fire), 0); c.lineTo(12, 13); c.stroke();
          if (s.fire < 0.2) { c.fillStyle = col; c.beginPath(); c.moveTo(22, 0); c.lineTo(16, -3); c.lineTo(16, 3); c.closePath(); c.fill(); } } });
      ms.filter(a => Math.sin(a) >= 0).forEach(merlon);
      flag(c, 14, -14, 60, col, s.t);
    } else if (era === 1) { // machine-gun turret
      base(c, 1, col, s.t, 40);
      cylinder(c, 0, 0, 10, 22, "#4a5578", "#5a6688", "#262d45");
      const kick = s.fire * 6;
      onPlane(c, 0, 0, 28, aim, 8, (c, d) => {
        for (const by of [-6, 6]) { c.beginPath(); c.roundRect(8 - kick, by - 3.5, 40, 7, 2); c.fillStyle = d ? "#2a3048" : "#b4bdd6"; c.fill(); if (!d) ink(c, 1.4); }
        c.beginPath(); c.roundRect(44 - kick, -10, 8, 20, 2); c.fillStyle = d ? "#1a1f30" : "#2a3350"; c.fill(); if (!d) ink(c, 1.4);
        c.beginPath(); c.roundRect(-24, -18, 40, 36, 10); c.fillStyle = d ? "#2c3452" : "#8a96ba"; c.fill(); if (!d) { ink(c, 1.6);
          c.fillStyle = col; c.fillRect(-18, -3, 28, 6); c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.roundRect(-20, -15, 30, 5, 2); c.fill(); } });
      const [mx, my] = ahead(aim, 56 - kick, 28); flash(c, mx, my, 10, s.fire);
    } else { // energy turret: pylon, floating ring, aiming emitter
      base(c, 2, col, s.t, 36);
      cylinder(c, 0, 0, 6, 26, "#3a4566", "#4e5a7e", "#1a2036");
      const [x, y] = P(0, 0, 14); glowOn(c, col, 6); c.fillStyle = col; c.fillRect(x - 6, y - 2, 12, 2.5); c.fillRect(x - 6, y + 5, 12, 2.5); glowOff(c);
      const hy = 36 + Math.sin(s.t * 2) * 2;
      const [rx, ry] = P(0, 0, hy); c.strokeStyle = ha(col, 0.9); c.lineWidth = 2.5; c.beginPath(); c.ellipse(rx, ry + 2, 22, 22 * Y, 0, 0, Math.PI); c.stroke();
      onPlane(c, 0, 0, hy, aim, 6, (c, d) => {
        c.beginPath(); c.moveTo(26, 0); c.lineTo(8, -11); c.lineTo(-14, -9); c.lineTo(-14, 9); c.lineTo(8, 11); c.closePath();
        c.fillStyle = d ? "#1c2238" : lin(c, -14, -11, 20, 11, "#c0c9e2", "#4e5a7e"); c.fill(); if (!d) { ink(c, 1.4); glowOn(c, col, 8); c.fillStyle = col; c.beginPath(); c.arc(16, 0, 4 + s.charge * 2, 0, TAU); c.fill(); glowOff(c); } });
      c.strokeStyle = ha(col, 0.9); c.lineWidth = 2.5; c.beginPath(); c.ellipse(rx, ry + 2, 22, 22 * Y, 0, Math.PI, TAU); c.stroke();
      if (!NOBEAM && s.fire > 0.4) { const [bx, by] = ahead(aim, 30, hy); const [ex, ey] = ahead(aim, 70, hy); c.strokeStyle = ha(col, s.fire); c.lineWidth = 4; glowOn(c, col, 8); c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke(); glowOff(c); }
    }
  }

  // ---------- FROST ----------
  function crystal(c, x, y, w, h, tilt) {
    c.save(); c.translate(x, y); c.rotate(tilt);
    c.beginPath(); c.moveTo(0, -h); c.lineTo(w, -h * 0.3); c.lineTo(w * 0.6, 0); c.lineTo(-w * 0.6, 0); c.lineTo(-w, -h * 0.3); c.closePath();
    c.fillStyle = lin(c, -w, -h, w, 0, "#ffffff", "#7fd4ef", "#3a8fc0"); c.fill(); ink(c, 1.4);
    c.fillStyle = "rgba(255,255,255,0.7)"; c.beginPath(); c.moveTo(-w * 0.2, -h * 0.9); c.lineTo(w * 0.15, -h * 0.35); c.lineTo(-w * 0.35, -h * 0.3); c.closePath(); c.fill();
    c.restore();
  }
  function frost(c, era, s, aim) {
    const col = COL.frost;
    if (era === 0) { // stone tower with a frosty rim and crystal cluster
      base(c, 0, col, s.t, 30);
      cylinder(c, 0, 0, 19, 28, "#dfe6f2", "#cfd4df", "#646c82");
      const [x, y] = P(0, 0, 28); c.strokeStyle = "rgba(55,60,78,0.5)"; c.lineWidth = 1;
      for (let k = 1; k < 3; k++) { c.beginPath(); c.ellipse(x, y + k * 9, 19, 19 * Y, 0, 0.1, Math.PI - 0.1); c.stroke(); }
      c.strokeStyle = "#f2fbff"; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 19, 19 * Y, 0, 0, TAU); c.stroke();
      c.fillStyle = "#f2fbff"; for (let k = 0; k < 6; k++) { const a = 0.4 + k * 0.42, ix = x + Math.cos(a) * 19, iy = y + Math.sin(a) * 19 * Y; c.beginPath(); c.moveTo(ix - 2, iy); c.lineTo(ix + 2, iy); c.lineTo(ix, iy + 5 + (k % 2) * 3); c.fill(); }
      glowOn(c, col, 8 + 8 * s.fire); crystal(c, x - 9, y + 1, 6, 20, -0.35); crystal(c, x + 9, y + 1, 6, 18, 0.35); crystal(c, x, y + 2, 8, 34, 0); glowOff(c);
      for (let k = 0; k < 5; k++) { const a = s.t * 1.8 + k * 1.26; c.fillStyle = "#f0fbff"; ell(c, x + Math.cos(a) * 26, y - 14 + Math.sin(a) * 26 * Y, 1.8, 1.8); c.fill(); }
      if (s.fire > 0) { c.strokeStyle = ha(col, s.fire); c.lineWidth = 2; ell(c, x, y - 16, 14 + (1 - s.fire) * 26, (14 + (1 - s.fire) * 26) * Y); c.stroke(); }
    } else if (era === 1) { // Polar Turbine: a fan drum on a post that turns to point at the target
      base(c, 1, col, s.t, 38);
      cylinder(c, 0, 0, 7, 22, "#4a5578", "#6a7698", "#262d45");
      const hub = P(0, 0, 37), R = 18, D = 14;                       // drum radius and depth
      const dx = Math.cos(aim), dy = Math.sin(aim) * Y;               // drum axis on screen (toward the target)
      const ux = -Math.sin(aim), uy = Math.cos(aim) * Y;              // across the drum face, on screen
      const face = (k) => [hub[0] + dx * D * k, hub[1] + dy * D * k]; // k = +0.5 front, -0.5 back
      const disc = (cx, cy, r, fill, w) => { c.save(); c.translate(cx, cy); c.transform(ux, uy, 0, 1, 0, 0); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.restore(); c.fillStyle = fill; c.fill(); if (w) ink(c, w); };
      const towardViewer = Math.sin(aim) > 0;                          // is the fan face toward us?
      // yoke from the post to the drum's sides
      const top = P(0, 0, 24); c.strokeStyle = INK; c.lineWidth = 5.5; c.lineCap = "round";
      c.beginPath(); c.moveTo(hub[0] - ux * (R + 3), hub[1] - uy * (R + 3) + 2); c.lineTo(top[0], top[1]); c.lineTo(hub[0] + ux * (R + 3), hub[1] + uy * (R + 3) + 2); c.stroke();
      c.strokeStyle = "#7a86a8"; c.lineWidth = 3; c.stroke();
      // drum body: slices from the far end to the near end
      const far = towardViewer ? -0.5 : 0.5, near = -far, steps = 8;
      for (let i = 0; i <= steps; i++) { const k = far + (near - far) * i / steps, [x, y] = face(k);
        disc(x, y, R, i === 0 ? "#3a4466" : lin(c, x - R, y - R, x + R, y + R, "#aab4d0", "#3c4668"), i === 0 || i === steps ? 0 : 0); }
      const [nx, ny] = face(near);
      // outline the whole silhouette once
      disc(...face(far), R, "rgba(0,0,0,0)", 2); disc(nx, ny, R, "rgba(0,0,0,0)", 2);
      c.strokeStyle = INK; c.lineWidth = 2; for (const sgn of [-1, 1]) { const [ax, ay] = face(far), [bx, by] = face(near);
        const ox = -uy, oy = ux, L = Math.hypot(ox, oy) || 1; // edge of the drum seen side-on
        c.beginPath(); c.moveTo(ax + sgn * ux * R, ay + sgn * uy * R); c.lineTo(bx + sgn * ux * R, by + sgn * uy * R); c.stroke();
        c.beginPath(); c.moveTo(ax, ay - R); c.lineTo(bx, by - R); c.stroke(); c.beginPath(); c.moveTo(ax, ay + R); c.lineTo(bx, by + R); c.stroke(); }
      if (towardViewer) { // fan face
        disc(nx, ny, R, lin(c, nx - R, ny - R, nx + R, ny + R, "#dbe2f2", "#4a5578"), 2);
        disc(nx, ny, R - 5, "#0e2236", 1.2);
        c.save(); c.translate(nx, ny); c.transform(ux, uy, 0, 1, 0, 0);
        glowOn(c, col, 6); c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, R - 2.5, 0, TAU); c.stroke(); glowOff(c);
        c.rotate(s.t * (6 + s.fire * 10));
        for (let k = 0; k < 5; k++) { c.rotate(TAU / 5); c.beginPath(); c.moveTo(0, 1.5); c.lineTo(4, -12); c.lineTo(11.5, -10.5); c.lineTo(7.5, -3); c.closePath(); c.fillStyle = lin(c, 0, -15, 12, 0, "#ffffff", "#a8ecff", "#4a8fc0"); c.fill(); ink(c, 1); }
        c.restore();
        glowOn(c, col, 8); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(nx, ny, 4, 0, TAU); c.fill(); glowOff(c);
      } else { // vented back cap
        disc(nx, ny, R, lin(c, nx - R, ny - R, nx + R, ny + R, "#c3cbe0", "#4a5578"), 2);
        c.save(); c.translate(nx, ny); c.transform(ux, uy, 0, 1, 0, 0); c.strokeStyle = "#262d45"; c.lineWidth = 2;
        for (let k = -2; k <= 2; k++) { const h = Math.sqrt(Math.max(0, (R - 6) ** 2 - (k * 6) ** 2)); c.beginPath(); c.moveTo(k * 6, -h); c.lineTo(k * 6, h); c.stroke(); }
        c.restore();
        c.strokeStyle = col; c.lineWidth = 1.6; c.save(); c.translate(nx, ny); c.transform(ux, uy, 0, 1, 0, 0); c.beginPath(); c.arc(0, 0, R - 2, 0, TAU); c.restore(); c.stroke();
      }
      // cold air blowing out of the front toward the target
      const [fx, fy] = face(0.5), k = s.fire > 0 ? s.fire : 0.3;
      for (let j = 0; j < 4; j++) { const d = (s.t * 0.9 + j / 4) % 1, spread = (j - 1.5) * 0.18, mx = fx + (Math.cos(aim + spread) * (6 + d * 34)), my = fy + Math.sin(aim + spread) * (6 + d * 34) * Y;
        c.fillStyle = `rgba(225,245,255,${(1 - d) * (0.3 + 0.5 * k)})`; ell(c, mx, my, 4 + d * 7, (4 + d * 7) * 0.8); c.fill(); }
    } else { // Quantum Freezer: floating snowflake with orbit rings
      base(c, 2, col, s.t, 34);
      const hy = 44 + Math.sin(s.t * 1.6) * 3, [x, y] = P(0, 0, hy), spin = s.t * 0.8;
      const ring = (r, a0, a1, tilt) => { c.save(); c.translate(x, y); c.rotate(tilt); c.strokeStyle = ha(col, 0.85); c.lineWidth = 1.8; c.beginPath(); c.ellipse(0, 0, r, r * 0.32, 0, a0, a1); c.stroke(); c.restore(); };
      ring(26, Math.PI, TAU, 0.25); ring(22, Math.PI, TAU, -0.35);
      glowOn(c, col, 12 + 8 * s.fire); c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.lineCap = "round";
      for (let k = 0; k < 6; k++) { const a = spin + k * TAU / 6, ex = x + Math.cos(a) * 18, ey = y + Math.sin(a) * 18;
        c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
        for (const sd of [-1, 1]) { const bx = x + Math.cos(a) * 11, by = y + Math.sin(a) * 11; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + sd * 0.8) * 6, by + Math.sin(a + sd * 0.8) * 6); c.stroke(); } }
      c.fillStyle = col; ell(c, x, y, 5, 5); c.fill(); glowOff(c);
      ring(26, 0, Math.PI, 0.25); ring(22, 0, Math.PI, -0.35);
      c.strokeStyle = ha(col, 0.35); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 8); c.lineTo(...P(0, 0, 6)); c.stroke();
    }
  }

  // ---------- CANNON ----------
  function cannon(c, era, s, aim) {
    const col = COL.cannon;
    if (era === 0) { // trebuchet: base frame, A-frame trusses, long throwing arm with counterweight and sling
      castShadow(c, 34);
      const p = W3(aim), WOOD = "#9a7046", DARK = "#5a3e22", H = 44;
      const sides = [-13, 13].sort((a, b) => depthOf(aim, 0, a) - depthOf(aim, 0, b)); // far side first
      // base frame on the ground
      for (const sd of sides) beam(c, p(-26, sd, 4), p(26, sd, 4), 5, WOOD, DARK);
      for (const f of [-24, 24]) beam(c, p(f, -13, 4), p(f, 13, 4), 4.5, WOOD, DARK);
      const truss = sd => { beam(c, p(-18, sd, 4), p(0, sd, H), 4.2, WOOD, DARK); beam(c, p(18, sd, 4), p(0, sd, H), 4.2, WOOD, DARK); beam(c, p(-9, sd, 24), p(9, sd, 24), 3.2, WOOD); };
      truss(sides[0]);
      // arm angle in its upright plane: cocked = long end down behind, fired = long end up in front
      const k = s.fire > 0 ? Math.pow(1 - s.fire, 0.6) : 1, cocked = Math.PI + 0.55, fired = 1.15, th = fired + (cocked - fired) * k;
      const L = 40, Sh = 14, longEnd = p(Math.cos(th) * L, 0, H + Math.sin(th) * L), shortEnd = p(-Math.cos(th) * Sh, 0, H - Math.sin(th) * Sh);
      beam(c, p(0, -13, H), p(0, 13, H), 3.4, "#6a6f80"); // axle
      // counterweight box hanging from the short end
      const cw = [shortEnd[0], shortEnd[1] + 4];
      c.fillStyle = "#4a3a2a"; c.beginPath(); c.roundRect(cw[0] - 9, cw[1], 18, 16, 2); c.fill(); ink(c, 1.6);
      c.fillStyle = "#6a5440"; c.fillRect(cw[0] - 9, cw[1], 18, 4); c.strokeStyle = "#2a2018"; c.lineWidth = 1; c.beginPath(); c.moveTo(cw[0] - 5, cw[1] + 5); c.lineTo(cw[0] - 5, cw[1] + 15); c.moveTo(cw[0] + 5, cw[1] + 5); c.lineTo(cw[0] + 5, cw[1] + 15); c.stroke();
      beam(c, shortEnd, longEnd, 4.6, "#b48a5a", "#6a4a2a");
      // sling and stone (the stone is gone just after a throw)
      if (k > 0.35) { const st = [longEnd[0], longEnd[1] + 10 * k]; c.strokeStyle = "#d8c8a0"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(longEnd[0], longEnd[1]); c.lineTo(st[0], st[1]); c.stroke(); c.fillStyle = "#8a8f9c"; ell(c, st[0], st[1], 5, 5); c.fill(); ink(c, 1.2); }
      c.fillStyle = col; ell(c, ...p(0, 0, H), 3, 3); c.fill(); ink(c, 1.1);
      truss(sides[1]);
    } else if (era === 1) { // howitzer
      base(c, 1, col, s.t, 40);
      cylinder(c, 0, 0, 18, 14, "#4a5578", "#6a7698", "#2c3450");
      const kick = s.fire * 8;
      onPlane(c, 0, 0, 22, aim, 10, (c, d) => {
        c.beginPath(); c.roundRect(4 - kick, -6, 50, 12, 3); c.fillStyle = d ? "#2a3048" : lin(c, 0, -6, 0, 6, "#c0c8de", "#4a5578"); c.fill(); if (!d) ink(c, 1.5);
        c.beginPath(); c.roundRect(50 - kick, -9, 9, 18, 2); c.fillStyle = d ? "#1a1f30" : "#2a3350"; c.fill(); if (!d) ink(c, 1.4);
        c.beginPath(); c.roundRect(-22, -17, 34, 34, 9); c.fillStyle = d ? "#2c3452" : "#97a2c2"; c.fill(); if (!d) { ink(c, 1.6); c.fillStyle = col; c.fillRect(-16, -3, 22, 6); } });
      const [mx, my] = ahead(aim, 62 - kick, 22); flash(c, mx, my, 12, s.fire); if (s.fire > 0.3) { c.fillStyle = `rgba(200,200,210,${s.fire * 0.5})`; ell(c, mx + 4, my - 6, 8, 6); c.fill(); }
    } else { // Plasma Bombardier: armoured hex base, turning turret block, three mortar tubes angled up
      castShadow(c, 40);
      const pulse = 0.5 + 0.5 * Math.sin(s.t * 3);
      onPlane(c, 0, 0, 12, 0, 12, (c, d) => { c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + Math.PI / 6; c.lineTo(Math.cos(a) * 38, Math.sin(a) * 38); } c.closePath();
        c.fillStyle = d ? "#141826" : lin(c, -38, -38, 38, 38, "#6a7698", "#1e2438"); c.fill(); if (!d) { ink(c, 2);
          for (let k = 0; k < 6; k++) { const a = k * TAU / 6; c.fillStyle = ha(col, 0.45 + 0.45 * pulse); c.beginPath(); c.roundRect(Math.cos(a) * 28 - 5, Math.sin(a) * 28 - 2.5, 10, 5, 2); c.fill(); } } });
      const p = W3(aim), kick = s.fire;
      // turret block that turns toward the target
      onPlane(c, 0, 0, 22, aim, 10, (c, d) => { c.beginPath(); c.roundRect(-20, -22, 34, 44, 8); c.fillStyle = d ? "#20263a" : lin(c, -20, -22, 14, 22, "#aab4d0", "#3c4668"); c.fill(); if (!d) { ink(c, 1.8); c.fillStyle = col; c.fillRect(-14, -16, 4, 32); } });
      // three tubes, far ones first, angled up toward the target
      const el = 1.0, dirF = Math.cos(el), dirH = Math.sin(el);
      const tubes = [-12, 0, 12].map(sd => ({ sd, z: depthOf(aim, 0, sd) })).sort((a, b) => a.z - b.z);
      for (const { sd } of tubes) {
        const mid = sd === 0, len = mid ? 34 : 28, back = (mid ? 5 : 2) * kick, b0 = p(-2 - back * dirF, sd, 24 - back * dirH), b1 = p(-2 + (len - back) * dirF, sd, 24 + (len - back) * dirH);
        beam(c, b0, b1, mid ? 12 : 10, "#c0c8de", "#3a4568");
        const ring = p(-2 + (len - 6 - back) * dirF, sd, 24 + (len - 6 - back) * dirH); beam(c, ring, b1, mid ? 13 : 11, hx(col, 0.1), hx(col, -0.4));
        ell(c, b1[0], b1[1], mid ? 7 : 6, mid ? 4.5 : 4); c.fillStyle = "#141826"; c.fill(); ink(c, 1.4);
        glowOn(c, col, 8); c.fillStyle = ha(col, 0.45 + 0.5 * s.charge); ell(c, b1[0], b1[1], mid ? 4.5 : 3.6, mid ? 2.8 : 2.2); c.fill(); glowOff(c);
        if (mid) flash(c, b1[0], b1[1] - 5, 13, s.fire, "#ffd25d");
      }
    }
  }

  // ---------- ARC ----------
  function arc(c, era, s, aim) {
    const col = COL.arc, seed = Math.floor(s.t * 24);
    if (era === 0) { // tapered stone spire with horns and a floating crystal
      base(c, 0, col, s.t, 30);
      frustum(c, 0, 0, 18, 9, 46, "#9a9fb2", "#c8ccd9", "#5a5e74");
      const [x, y] = P(0, 0, 46); c.strokeStyle = "rgba(55,58,78,0.45)"; c.lineWidth = 1;
      for (let k = 1; k < 5; k++) { const r = 9 + 9 * k / 5; c.beginPath(); c.ellipse(x, y + k * 9.2, r, r * Y, 0, 0.1, Math.PI - 0.1); c.stroke(); }
      for (const sd of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = "round"; c.beginPath(); c.moveTo(x + sd * 7, y); c.quadraticCurveTo(x + sd * 18, y - 10, x + sd * 12, y - 24); c.stroke(); c.strokeStyle = "#8a8fa6"; c.lineWidth = 2.4; c.stroke(); }
      const g = 0.4 + 0.6 * Math.max(s.charge, s.fire), cy = y - 18 + Math.sin(s.t * 2) * 1.5;
      glowOn(c, col, 12 * g); c.beginPath(); c.moveTo(x, cy - 12); c.lineTo(x + 7, cy); c.lineTo(x, cy + 10); c.lineTo(x - 7, cy); c.closePath(); c.fillStyle = lin(c, x - 7, cy - 12, x + 7, cy + 10, "#f6ecff", col); c.fill(); ink(c, 1.3); glowOff(c);
      if (Math.sin(s.t * 13) > 0.2 || s.charge > 0.7) { c.strokeStyle = ha(col, 0.95); c.lineWidth = 1.4; zig(c, x - 12, y - 24, x + 12, y - 24, 5, 4, seed); c.stroke(); }
      if (!NOBEAM && s.fire > 0.3) { const [ex, ey] = ahead(aim, 60, 30); c.strokeStyle = ha("#f0e0ff", s.fire); c.lineWidth = 2; glowOn(c, col, 8); zig(c, x, cy, ex, ey, 7, 6, seed); c.stroke(); glowOff(c); }
    } else if (era === 1) { // tesla coil
      base(c, 1, col, s.t, 36);
      cylinder(c, 0, 0, 14, 10, "#4a5578", "#6a7698", "#2c3450");
      cylinder(c, 0, 0, 7, 40, "#5a4630", "#8a6a48", "#4a3420", 1.2);
      const [x, y] = P(0, 0, 10);
      for (let k = 0; k < 7; k++) { c.strokeStyle = k % 2 ? "#e0a060" : "#b87838"; c.lineWidth = 2.2; c.beginPath(); c.ellipse(x, y - 4 - k * 4.4, 8.5, 8.5 * Y, 0, 0, Math.PI); c.stroke(); }
      const [tx, ty] = P(0, 0, 44);
      c.strokeStyle = INK; c.lineWidth = 9; ell(c, tx, ty, 16, 16 * Y); c.stroke(); c.strokeStyle = lin(c, tx - 16, 0, tx + 16, 0, "#e4e8f4", "#6a7088"); c.lineWidth = 6; c.stroke();
      glowOn(c, col, 6); c.fillStyle = col; ell(c, tx, ty - 1, 4, 3); c.fill(); glowOff(c);
      c.strokeStyle = ha(col, 0.9); c.lineWidth = 1.4;
      for (let k = 0; k < 2; k++) { const a = s.t * 3 + k * 3; if (Math.sin(s.t * 11 + k) > 0) { zig(c, tx + Math.cos(a) * 16, ty + Math.sin(a) * 16 * Y, tx + Math.cos(a) * 30, ty + Math.sin(a) * 30 * Y - 6, 4, 5, seed + k); c.stroke(); } }
      if (!NOBEAM && s.fire > 0.3) { const [ex, ey] = ahead(aim, 62, 30); c.strokeStyle = ha("#f0e0ff", s.fire); c.lineWidth = 2.2; glowOn(c, col, 8); zig(c, tx, ty, ex, ey, 8, 7, seed); c.stroke(); glowOff(c); }
    } else { // crystal beam between two pylons
      base(c, 2, col, s.t, 36);
      const perp = aim + Math.PI / 2, side = [-1, 1].map(sd => [Math.cos(perp) * 22 * sd, Math.sin(perp) * 22 * sd]).sort((a, b) => a[1] - b[1]);
      const pylon = ([px, py]) => { cylinder(c, px, py, 4.5, 34, "#3a4566", "#5a6688", "#1e2438", 1.2); const [x, y] = P(px, py, 34); glowOn(c, col, 6); c.fillStyle = col; ell(c, x, y, 3, 2.2); c.fill(); glowOff(c); };
      pylon(side[0]);
      const hy = 40 + Math.sin(s.t * 1.8) * 3, [x, y] = P(0, 0, hy), g = 0.5 + 0.5 * Math.max(s.charge, s.fire);
      c.strokeStyle = ha(col, 0.8); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 14, 16, 16 * Y, 0, 0, TAU); c.stroke();
      glowOn(c, col, 14 * g); c.beginPath(); c.moveTo(x, y - 22); c.lineTo(x + 9, y - 2); c.lineTo(x, y + 14); c.lineTo(x - 9, y - 2); c.closePath();
      c.fillStyle = lin(c, x - 9, y - 22, x + 9, y + 14, "#f6ecff", col, hx(col, -0.35)); c.fill(); ink(c, 1.4); glowOff(c);
      c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.moveTo(x, y - 16); c.lineTo(x + 3, y - 3); c.lineTo(x, y + 6); c.lineTo(x - 3, y - 3); c.closePath(); c.fill();
      pylon(side[1]);
      if (!NOBEAM && s.fire > 0.3) { const [ex, ey] = ahead(aim, 70, 30); glowOn(c, col, 10); c.strokeStyle = ha(col, s.fire); c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = ha("#ffffff", s.fire); c.lineWidth = 2; c.stroke(); glowOff(c); }
    }
  }

  const DRAW = { people, bolt, frost, cannon, arc };
  return {
    COL,
    draw(c, type, era, state, aim = 0.4, glowScale = 1, opts = {}) {
      GL = glowScale; NOBEAM = !!opts.noBeam;
      c.save(); c.scale(0.01, 0.01); // 100 units = 1 cell
      DRAW[type](c, era, state, aim);
      c.restore(); c.shadowBlur = 0;
    },
    // where a shot leaves the weapon, in cell units (0..1), for the current aim on the ground plane
    muzzle(type, era, aim) {
      const at = (d, h) => { const [x, y] = P(Math.cos(aim) * d, Math.sin(aim) * d, h); return [x / 100, y / 100]; };
      const M = {
        people: [() => at(20, 13), () => at(18, 13), () => at(18, 13)],
        bolt: [() => at(22, 38), () => at(56, 28), () => at(20, 37)],
        frost: [() => at(0, 58), () => at(8, 37), () => at(0, 44)],
        cannon: [() => at(14, 82), () => at(62, 22), () => at(16, 53)],
        arc: [() => at(0, 64), () => at(0, 44), () => at(0, 40)],
      };
      return (M[type] || M.bolt)[Math.max(0, Math.min(2, era))]();
    },
    planeAim(tx, ty, ex, ey) { return Math.atan2((ey - ty) / Y, ex - tx); }, // aim from a tower cell centre to a target (cell units)
  };
})();
