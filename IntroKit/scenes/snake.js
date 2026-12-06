// "Rescue Run": the saucer zig-zags across the board, beams up three stranded aliens and tows them home in pods.
(() => {
  const WAY = [[0.03, 0.84], [0.3, 0.84], [0.3, 0.18], [0.62, 0.18], [0.62, 0.8], [0.92, 0.8], [0.92, 0.36]];
  const WHO = ["blip", "jelly", "runner"], COLS = ["#4fd1ff", "#7ab8ff", "#ffd25d"];
  const intro = arcadeIntro({
    bg: "#070b16",
    title: ["ALIEN", "SNAKE"],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e2f7ff", "#4fd1ff"]],
    beats: [
      { label: "RESCUE BLIP", ribbon: "#2a9fd6" }, { label: "RESCUE JELLY", ribbon: "#4f86e0" },
      { label: "RESCUE RUNNER", ribbon: "#d69a1c" }, { label: "TOW THEM HOME", ribbon: "#2fbf6b" },
    ],
    barColors: ["#4fd1ff", "#7ab8ff", "#ffd25d", "#5dff9b"], runner: "jelly",
    finale: { word: "ALL SAFE!", col: "#5dff9b" },
    tips: ["Swipe or use the arrow keys to steer.", "Rescued aliens tow behind you in pods.", "Don't fly into your own pods!",
      "Grab the gold Mayday alien before it drifts away.", "Tow everyone home to finish the level."],
    sounds: { shoot: () => { tone(300, 0.3, "sine", 0.05, 0, 2.5); } },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, delay, slide),
    soundOn: () => soundOn && !!AC && AC.state === "running",
    toggleSound: on => { soundOn = on; store.set("alienSnakeSound", on ? "1" : "0"); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = `Sound: ${soundOn ? "On" : "Off"}`; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      K.sky(c, W, H, t, ["#070b16", "#0e1530", "#070b16"]);
      const cg = R.h / 7;
      c.save(); c.beginPath(); c.roundRect(R.x0, R.y0, R.w, R.h, cg * 0.4); c.fillStyle = "rgba(14,21,48,0.8)"; c.fill(); c.clip();
      c.strokeStyle = "rgba(79,209,255,0.08)"; c.lineWidth = 1;
      for (let x = R.x0 + cg / 2; x < R.x1; x += cg) { c.beginPath(); c.moveTo(x, R.y0); c.lineTo(x, R.y1); c.stroke(); }
      for (let y = R.y0 + cg / 2; y < R.y1; y += cg) { c.beginPath(); c.moveTo(R.x0, y); c.lineTo(R.x1, y); c.stroke(); }
      c.restore();
      c.strokeStyle = "rgba(79,209,255,0.45)"; c.lineWidth = 2; c.beginPath(); c.roundRect(R.x0, R.y0, R.w, R.h, cg * 0.4); c.stroke();
      // the flight path and where the saucer is on it
      const pts = WAY.map(([u, v]) => [R.x0 + u * R.w, R.y0 + v * R.h]), seg = [];
      let L = 0;
      for (let i = 0; i < pts.length - 1; i++) { const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push({ a: pts[i], z: pts[i + 1], s0: L, len }); L += len; }
      const pos = s => {
        s = K.clamp(s, 0, L);
        for (const g of seg) if (s <= g.s0 + g.len) { const k = (s - g.s0) / g.len; return [K.lerp(g.a[0], g.z[0], k), K.lerp(g.a[1], g.z[1], k)]; }
        return pts[pts.length - 1];
      };
      const tEnd = (3 + HIT) * BEAT, v = L / tEnd, s = Math.min(t * v, L), rescueT = i => (i + HIT) * BEAT;
      c.strokeStyle = "rgba(79,209,255,0.16)"; c.lineWidth = cg * 0.5; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath();
      for (let k = 0; k <= 60; k++) { const [x, y] = pos(s * k / 60); k ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
      const [hx, hy] = pos(L), glow = 0.5 + 0.5 * Math.sin(t * 5);
      c.save(); c.shadowColor = "#5dff9b"; c.shadowBlur = cg * (0.3 + 0.4 * glow); c.strokeStyle = "#5dff9b"; c.lineWidth = Math.max(2, cg * 0.08);
      c.beginPath(); c.ellipse(hx, hy + cg * 0.3, cg * 0.75, cg * 0.25, 0, 0, Math.PI * 2); c.stroke(); c.restore();
      K.txt(c, "HOME", hx, hy + cg * 0.85, cg * 0.32, ["#d9ffe8", "#5dff9b"], { outline: 0.2 });
      const [sx, sy] = pos(s);
      // stranded aliens wave from little rocks; the current one gets beamed up
      WHO.forEach((id, i) => {
        if (t >= rescueT(i)) return;
        const [ax, ay] = pos(v * rescueT(i));
        c.fillStyle = "#3a4466"; c.beginPath(); c.ellipse(ax, ay + cg * 0.38, cg * 0.45, cg * 0.14, 0, 0, Math.PI * 2); c.fill();
        let lift = 0;
        if (i === lv && b > 0.35) {
          lift = (b - 0.35) / (HIT - 0.35); A.play("s" + i, "shoot");
          c.fillStyle = `rgba(140,240,255,${0.18 + 0.12 * Math.sin(t * 30)})`;
          c.beginPath(); c.moveTo(sx - cg * 0.18, sy); c.lineTo(sx + cg * 0.18, sy); c.lineTo(ax + cg * 0.5, ay + cg * 0.4); c.lineTo(ax - cg * 0.5, ay + cg * 0.4); c.fill();
        }
        CHARS.draw(c, id, ax, ay - lift * cg * 0.5, cg * 0.32, t + i, Math.abs(Math.sin(t * 5 + i)) * cg * 0.1, Math.sin(t * 6 + i) * 0.15);
        if (i === lv && b < HIT) K.txt(c, "HELP!", ax, ay - cg * 0.9, cg * 0.3, ["#ffffff", "#ffd25d"], { outline: 0.2 });
      });
      // rescued aliens ride in pods on a tether behind the saucer
      const pods = [];
      WHO.forEach((id, i) => { if (t >= rescueT(i)) pods.push({ id, i, lag: (i + 1) * cg * 1.05 * Math.min(1, (t - rescueT(i)) / 0.3) }); });
      c.strokeStyle = "rgba(160,235,255,0.6)"; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(sx, sy);
      pods.forEach(p => { const [px, py] = pos(s - p.lag); c.lineTo(px, py); }); c.stroke(); c.setLineDash([]);
      for (const p of pods.slice().reverse()) {
        const [px, py] = pos(s - p.lag), r = cg * 0.38;
        c.fillStyle = "rgba(120,220,255,0.16)"; c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
        CHARS.draw(c, p.id, px, py + r * 0.1, cg * 0.2, t + p.i, 0, Math.sin(t * 4 + p.i) * 0.1);
        c.strokeStyle = COLS[p.i]; c.lineWidth = Math.max(2, cg * 0.06); c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.stroke();
        c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.ellipse(px - r * 0.35, py - r * 0.45, r * 0.3, r * 0.14, -0.6, 0, Math.PI * 2); c.fill();
      }
      K.saucer(c, sx, sy - cg * 0.1 + Math.sin(t * 4) * cg * 0.05, cg * 0.55, t, "#4fd1ff", 0, "blip");
      if (b >= HIT) {
        A.play("h" + lv, "hit");
        if (lv < 3) { const [ax, ay] = pos(v * rescueT(lv)); K.burst(c, ax, ay - cg * 0.6, cg * 0.85, (b - HIT) / 0.42, "SAVED!", COLS[lv]); }
        else K.burst(c, hx, hy - cg * 0.6, cg * 0.95, (b - HIT) / 0.42, "HOME!", "#5dff9b");
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
