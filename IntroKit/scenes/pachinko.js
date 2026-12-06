// "Peg Party": the saucer cannon drops a ball through the pegs (they light up), pops an orange pod and frees an alien;
// the last ball drops into the sliding catcher saucer for a free ball.
(() => {
  const TAU = Math.PI * 2;
  const hash = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const PODS = [{ u: 0.2, id: "blip" }, { u: 0.8, id: "jelly" }, { u: 0.5, id: "goo" }];
  const intro = arcadeIntro({
    bg: "#0a0618",
    title: ["ALIEN", "PACHINKO"],
    titleColors: [["#fff6c8", "#ffd25d"], ["#ffe7d0", "#ff9a3c"]],
    beats: [
      { label: "AIM", ribbon: "#e07a1c" }, { label: "BOUNCE", ribbon: "#4f86e0" },
      { label: "POP THE PODS", ribbon: "#d69a1c" }, { label: "FREE BALL!", ribbon: "#2fbf6b" },
    ],
    barColors: ["#ff9a3c", "#ffd25d", "#7ab8ff"], runner: "goo",
    finale: { word: "FEVER!", col: "#ff9a3c" },
    tips: ["Touch the board to point the cannon, let go to fire.", "Orange pods have aliens trapped inside.", "Pegs you hit light up, then vanish.",
      "Land in the sliding catcher saucer for a free ball.", "Green pegs fire your alien's power."],
    sounds: {
      shoot: () => { tone(220, 0.18, "square", 0.035, 2.2, 0); },
      peg: k => tone(1000 + k * 140, 0.06, "triangle", 0.035, 0, 0),
    },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, slide, delay),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; save(); if (!on && typeof keepAlive !== "undefined" && keepAlive) keepAlive.pause(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = SAVE.sound ? "🔊 Sound: On" : "🔇 Sound: Off"; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      K.sky(c, W, H, t, ["#0a0618", "#1a0f3a", "#0a0618"], 40);
      const bw = Math.min(R.w, R.h * 1.3), bx0 = W / 2 - bw / 2, sp = bw / 8, pr = Math.max(2.5, sp * 0.09), br = Math.max(4, sp * 0.15);
      c.fillStyle = "rgba(22,15,48,0.88)"; c.beginPath(); c.roundRect(bx0, R.y0, bw, R.h, sp * 0.3); c.fill();
      c.strokeStyle = "#5a4796"; c.lineWidth = 2; c.stroke();
      const ROWS = 5, rowY = r => R.y0 + R.h * (0.24 + r * 0.125), pegs = [];
      for (let r = 0; r < ROWS; r++) {
        const off = (r % 2) * sp / 2;
        for (let j = 0; ; j++) { const x = bx0 + sp * (0.5 + j) + off; if (x > bx0 + bw - sp * 0.3) break; pegs.push({ x, y: rowY(r), r, id: pegs.length }); }
      }
      const cannon = [W / 2, R.y0 + R.h * 0.07], podY = R.y0 + R.h * 0.88, catchY = R.y0 + R.h * 0.95;
      const catchX = tt => W / 2 + Math.sin(tt * 1.6) * bw * 0.32;
      const target = i => i < 3 ? [bx0 + bw * PODS[i].u, podY] : [catchX((3 + HIT) * BEAT), catchY - br];
      const path = i => {
        const [ex, ey] = target(i), pts = [{ x: cannon[0], y: cannon[1] + sp * 0.3 }];
        for (let r = 0; r < ROWS; r++) {
          const x = K.lerp(cannon[0], ex, (r + 1) / (ROWS + 1)) + (hash(i * 7 + r) - 0.5) * sp * 0.9;
          let best = null; for (const p of pegs) if (p.r === r && (!best || Math.abs(p.x - x) < Math.abs(best.x - x))) best = p;
          const side = (r + i) % 2 ? 1 : -1;
          pts.push({ x: best.x + side * pr * 0.9, y: best.y - pr - br, peg: best.id });
        }
        pts.push({ x: ex, y: ey });
        return pts;
      };
      const lit = new Set();
      let ball = null, aimAt = null;
      for (let i = 0; i <= Math.min(lv, 3); i++) {
        const pts = path(i);
        if (i === lv) aimAt = pts[1];
        if (i < lv || b >= HIT) { pts.forEach(p => p.peg != null && lit.add(p.peg)); continue; }
        if (b < 0.06) continue;
        const u = (b - 0.06) / (HIT - 0.06) * (pts.length - 1), sg = Math.min(pts.length - 2, Math.floor(u)), f = u - sg, P = pts[sg], Q = pts[sg + 1];
        for (let k = 1; k <= sg; k++) { lit.add(pts[k].peg); A.play(`p${i}_${k}`, "peg", k); }
        if (sg === 0) A.play("s" + i, "shoot");
        ball = [K.lerp(P.x, Q.x, f), K.lerp(P.y, Q.y, f) - (sg > 0 ? sp * 0.35 * Math.sin(Math.PI * f) : 0)];
      }
      for (const p of pegs) {
        const on = lit.has(p.id);
        c.save(); if (on) { c.shadowColor = "#ff9a3c"; c.shadowBlur = pr * 4; }
        c.fillStyle = on ? "#ffb35c" : "#6d8fe0"; c.beginPath(); c.arc(p.x, p.y, pr, 0, TAU); c.fill(); c.restore();
      }
      // orange pods with trapped aliens; freed aliens hop where their pod was
      PODS.forEach((pd, i) => {
        const x = bx0 + bw * pd.u, freed = t >= (i + HIT) * BEAT, r = sp * 0.42;
        if (!freed) {
          CHARS.draw(c, pd.id, x, podY + r * 0.15, sp * 0.22, t + i, 0, Math.sin(t * 5 + i) * 0.12);
          c.save(); c.fillStyle = "rgba(255,154,60,0.28)"; c.beginPath(); c.arc(x, podY, r, 0, TAU); c.fill();
          c.strokeStyle = "#ff9a3c"; c.lineWidth = Math.max(2, sp * 0.06); c.shadowColor = "#ff9a3c"; c.shadowBlur = sp * 0.3; c.stroke(); c.restore();
          c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.ellipse(x - r * 0.35, podY - r * 0.45, r * 0.3, r * 0.13, -0.6, 0, TAU); c.fill();
        } else {
          CHARS.draw(c, pd.id, x, podY + r * 0.2, sp * 0.26, t * 1.5 + i, Math.abs(Math.sin(t * 7 + i)) * sp * 0.25);
          K.sparkle(c, x + Math.sin(t * 3 + i) * r, podY - r * 1.2, sp * 0.08);
        }
      });
      // the sliding catcher saucer
      const cx = catchX(t);
      c.save(); c.shadowColor = "#4fd1ff"; c.shadowBlur = sp * (lv === 3 && b >= HIT ? 0.8 : 0.3);
      c.fillStyle = "#2a3f7a"; c.beginPath(); c.ellipse(cx, catchY, sp * 0.75, sp * 0.2, 0, 0, TAU); c.fill();
      c.strokeStyle = "#4fd1ff"; c.lineWidth = 2; c.stroke(); c.restore();
      if (ball) {
        const g = c.createRadialGradient(ball[0] - br * 0.35, ball[1] - br * 0.35, br * 0.1, ball[0], ball[1], br);
        g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#8f9cc4"); c.fillStyle = g; c.beginPath(); c.arc(ball[0], ball[1], br, 0, TAU); c.fill();
      }
      // the saucer cannon at the top, aimed at the first peg
      const aim = aimAt ? Math.atan2(aimAt.y - cannon[1], aimAt.x - cannon[0]) : Math.PI / 2;
      c.save(); c.translate(cannon[0], cannon[1]); c.rotate(aim - Math.PI / 2); c.fillStyle = "#c9d2ec"; c.strokeStyle = K.INK; c.lineWidth = 2;
      c.beginPath(); c.roundRect(-sp * 0.1, 0, sp * 0.2, sp * 0.5, sp * 0.06); c.fill(); c.stroke(); c.restore();
      K.saucer(c, cannon[0], cannon[1], sp * 0.45, t, "#ff9a3c", 0, "blip");
      if (b >= HIT) {
        A.play("h" + lv, "hit");
        const [hx, hy] = target(lv);
        K.burst(c, hx, hy - sp * 0.5, sp * 0.8, (b - HIT) / 0.42, lv < 3 ? "FREE!" : "FREE BALL!", lv < 3 ? "#ff9a3c" : "#5dff9b");
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
