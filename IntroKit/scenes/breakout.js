// "Jailbreak": the energy ball breaks open a prison cell in each world and the crew inside floats down to the
// paddle; in the last world one shot chains through three cells. Crew cells are "R" in the layouts. Uses the game's own WORLDS layouts and drawCrew.
(() => {
  const TAU = Math.PI * 2;
  const tick = (f, d, type, v, delay = 0, slide = 0) => {
    if (!sound || !audioContext || audioContext.state !== "running") return;
    const t0 = audioContext.currentTime + delay, o = audioContext.createOscillator(), g = audioContext.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(audioContext.destination); o.start(t0); o.stop(t0 + d + 0.05);
  };
  const intro = arcadeIntro({
    bg: "#0a142d",
    title: ["ALIEN", "BREAKOUT"],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e0fff8", "#65f6cd"]],
    beats: WORLDS.slice(0, 4).map((w, i) => ({ label: w.name.toUpperCase(), ribbon: ["#2a8fa0", "#d98a1c", "#c9402f", "#2fbf6b"][i] })),
    barColors: ["#76ebdf", "#ffb84d", "#ff8f5d", "#5dff9b"],
    finale: { word: "CREW FREE!", col: "#65f6cd" },
    tips: ["Move the paddle to keep the energy ball in play.", "Bounce the ball into the prison cells.", "Break a cell to free the crew inside.",
      "Chain hits without touching the paddle.", "Rescue the crew and earn three stars."],
    sounds: { shoot: () => tick(440, 0.06, "square", 0.04) },
    beep: tick,
    soundOn: () => sound && !!audioContext && audioContext.state === "running",
    toggleSound: on => { sound = on; save(); },
    unlock: () => unlockAudio(),
    refreshMenu: () => document.querySelectorAll('button[data-action="sound"]').forEach(b => { b.textContent = `Sound: ${sound ? "On" : "Off"}`; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT, wd = WORLDS[lv];
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, wd.sky[1]); g.addColorStop(1, wd.sky[0]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 2 + i)); c.fillStyle = "#fff6d8"; c.fillRect(K.hash(i) * W, K.hash(i + 40) * H, 1.5, 1.5); }
      c.globalAlpha = 1;
      c.fillStyle = wd.planet; c.globalAlpha = 0.5; c.beginPath(); c.arc(W * 0.86, R.y0 + R.h * 0.1, R.h * 0.25, 0, TAU); c.fill(); c.globalAlpha = 1;
      const rows = wd.levels[0].rows, cols = 10, bw = Math.min(R.w, R.h * 1.25), cw = bw / cols, ch = cw * 0.62, bx0 = W / 2 - bw / 2, by0 = R.y0 + R.h * 0.05;
      const cellAt = (col, r) => [bx0 + (col + 0.5) * cw, by0 + (r + 0.5) * ch];
      // targets: crew cells ("R" = an alien inside) nearest the bottom; the last world chains through three
      const crew = []; rows.forEach((row, r) => [...row].forEach((ch2, col) => { if (ch2 === "R") crew.push([col, r]); }));
      crew.sort((a, b2) => b2[1] - a[1] || Math.abs(a[0] - 4.5) - Math.abs(b2[0] - 4.5));
      const cells = []; rows.forEach((row, r) => [...row].forEach((ch2, col) => { if (ch2 !== ".") cells.push([col, r]); }));
      const first = crew[0] || cells[cells.length - 1];
      const near = cells.filter(([a, b2]) => a !== first[0] || b2 !== first[1]).sort((p, q) => Math.hypot(p[0] - first[0], p[1] - first[1]) - Math.hypot(q[0] - first[0], q[1] - first[1]));
      const targets = lv < 3 ? [first] : [first, ...near.slice(0, 2)]; // the chain: the crew cell plus its two nearest neighbours
      const brokeAt = (col, r) => { const i = targets.findIndex(([a, b2]) => a === col && b2 === r); return i < 0 ? Infinity : (lv + HIT) * BEAT + i * 0.12; };
      const level = { world: wd, wi: lv };
      rows.forEach((row, r) => [...row].forEach((ch2, col) => {
        if (ch2 === ".") return;
        const [x, y] = cellAt(col, r), ta = brokeAt(col, r), age = t - ta;
        if (age >= 0) {
          if (age < 0.3) { c.globalAlpha = 1 - age / 0.3; c.strokeStyle = wd.color; c.lineWidth = 2; c.strokeRect(x - cw * 0.45 - age * 20, y - ch * 0.4 - age * 12, cw * 0.9 + age * 40, ch * 0.8 + age * 24); c.globalAlpha = 1; }
          return;
        }
        c.fillStyle = ch2 === "A" ? K.shade(wd.cell, 0.25) : wd.cell; c.beginPath(); c.roundRect(x - cw * 0.45, y - ch * 0.4, cw * 0.9, ch * 0.8, 4); c.fill();
        c.strokeStyle = K.shade(wd.color, -0.2); c.lineWidth = 1.5; c.stroke();
        c.strokeStyle = "rgba(255,255,255,0.25)"; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x + k * cw * 0.18, y - ch * 0.38); c.lineTo(x + k * cw * 0.18, y + ch * 0.38); c.stroke(); }
        if (ch2 === "R") { c.save(); c.translate(x, y); c.scale(cw / 40, cw / 40); c.translate(-x, -y); drawCrew(x, y, level, c); c.restore(); }
      }));
      // paddle and ball
      const py = R.y1 - R.h * 0.04, pw = bw * 0.18, [tx, ty] = cellAt(...targets[0]);
      const startX = W / 2 + (lv % 2 ? -1 : 1) * bw * 0.15, k = K.clamp((b - 0.1) / (HIT - 0.1));
      let bx, byy;
      if (b < 0.1) { bx = startX; byy = py - 8; }
      else if (b < HIT) { bx = K.lerp(startX, tx, k); byy = K.lerp(py - 8, ty + ch * 0.4, k); A.play("s" + lv, "shoot"); }
      else { const kk = (b - HIT) / (1 - HIT); bx = K.lerp(tx, lv < 3 ? startX : cellAt(...targets[2])[0], kk); byy = K.lerp(ty + ch * 0.4, py - 8, kk); }
      const paddleX = K.lerp(startX, bx, b < HIT ? 0 : 1);
      c.save(); c.shadowColor = wd.color; c.shadowBlur = 12; c.fillStyle = wd.color; c.beginPath(); c.roundRect(paddleX - pw / 2, py, pw, 9, 4.5); c.fill(); c.restore();
      c.save(); c.shadowColor = "#ffffff"; c.shadowBlur = 14; c.fillStyle = "#ffffff"; c.beginPath(); c.arc(bx, byy, 6, 0, TAU); c.fill(); c.restore();
      // freed crew float down to the paddle under little parachutes
      targets.forEach(([col, r], i) => {
        const age = t - brokeAt(col, r); if (age < 0) return;
        const [x, y] = cellAt(col, r), fk = K.clamp(age / 1.1), fy = K.lerp(y, py - 14, fk);
        c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 8, fy - 12); c.lineTo(x, fy); c.lineTo(x + 8, fy - 12); c.stroke();
        c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.arc(x, fy - 13, 9, Math.PI, 0); c.fill();
        drawCrew(x, fy, level, c);
      });
      if (b >= HIT) {
        A.play("h" + lv, "hit");
        K.burst(c, tx, ty + ch * 1.6, cw * 1.4, (b - HIT) / 0.42, lv < 3 ? "FREED!" : "CHAIN ×3!", wd.color);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
