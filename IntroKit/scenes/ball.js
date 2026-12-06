// "Party Ball": two Sumo beats (bump a rival, the pad's edge crumbles and it falls off), then two Glide beats
// (roll down the ramp and spread your wings, then drop onto the bullseye).
(() => {
  const TAU = Math.PI * 2;
  const intro = arcadeIntro({
    bg: "#0b1736",
    title: ["ALIEN", "BALL"], titleScale: [0.78, 1.1],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e0fff6", "#68e8ca"]],
    beats: [
      { label: "SUMO", ribbon: "#e07a1c" }, { label: "KNOCK-OFF", ribbon: "#d9405f" },
      { label: "GLIDE", ribbon: "#2a8fd6" }, { label: "DROP", ribbon: "#2fbf6b" },
    ],
    barColors: ["#ff9a3c", "#ff5d7a", "#4fd1ff", "#5dff9b"], runner: "chonk",
    finale: { word: "PARTY CHAMP!", col: "#68e8ca" },
    tips: ["Sumo: drag anywhere and your ball rolls that way.", "Every bump adds wobble.", "Roll off the pad and you're out!",
      "Glide: drag up to climb, down to dive.", "Tap DROP to fall onto the target."],
    sounds: { shoot: () => { tone(200, 0.3, "sine", 0.05, 2.2, 0); } },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, slide, delay),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; save(); if (!on && keepAlive) keepAlive.pause(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = SAVE.sound ? "🔊 Sound: On" : "🔇 Sound: Off"; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT, me = (typeof SAVE !== "undefined" && SAVE.char) || "chonk";
      const ball = (x, y, r, id, tt, ground, alpha = 1) => {
        c.save(); c.globalAlpha = alpha;
        if (ground != null) { c.fillStyle = "rgba(0,0,0,0.3)"; c.beginPath(); c.ellipse(x, ground, r * 0.9, r * 0.3, 0, 0, TAU); c.fill(); }
        CHARS.draw(c, id, x, y + r * 0.15, r * 0.5, tt);
        const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, "rgba(255,255,255,0.55)"); g.addColorStop(0.5, "rgba(190,240,255,0.12)"); g.addColorStop(1, "rgba(120,200,255,0.35)");
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = "rgba(220,250,255,0.8)"; c.lineWidth = Math.max(1.5, r * 0.06); c.stroke();
        c.restore();
      };
      if (lv < 2) { // ---- SUMO: a floating pad in space; you dash into Runner, then the edge crumbles and Runner falls
        K.sky(c, W, H, t, ["#0b1736", "#1f2a5a", "#0b1736"], 50);
        const cx = R.cx, cy = R.y0 + R.h * 0.6, rx = Math.min(R.w * 0.44, R.h * 1.0), ry = rx * 0.4, br = R.h * 0.1;
        const crumble = lv === 1 ? K.clamp((b - HIT) / 0.2) : 0, warn = lv === 1 && b > 0.15 && b < HIT;
        const edge = 1 - 0.18 * crumble;
        c.fillStyle = "#2a3560"; c.beginPath(); c.ellipse(cx, cy + ry * 0.25, rx, ry, 0, 0, TAU); c.fill();
        c.fillStyle = warn && Math.floor(t * 10) % 2 ? "#ff5d7a" : "#ff9a3c"; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill();
        c.fillStyle = "#ffd9a8"; c.beginPath(); c.ellipse(cx, cy, rx * edge * 0.86, ry * edge * 0.86, 0, 0, TAU); c.fill();
        c.strokeStyle = "rgba(160,90,40,0.4)"; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy, rx * 0.45, ry * 0.45, 0, 0, TAU); c.stroke();
        if (crumble > 0) for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, d = 1 + crumble * 0.3; c.globalAlpha = 1 - crumble; c.fillStyle = "#ff9a3c"; c.fillRect(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d + crumble * R.h * 0.2, 6, 4); }
        c.globalAlpha = 1;
        const P = (u, v) => [cx + u * rx, cy + v * ry];
        const balls = [];
        // you: dash in on beat 0 and hit Runner on the beat
        const meU = lv === 0 ? K.lerp(-0.7, -0.02, K.clamp((b - 0.15) / (HIT - 0.15)) ** 2) - (b > HIT ? 0.08 * K.clamp((b - HIT) / 0.2) : 0) : -0.1 + Math.sin(t * 2) * 0.05;
        balls.push({ id: me, u: meU, v: 0.15, tt: t * 1.4 });
        // Runner gets shoved toward the edge, then falls when it crumbles
        let ru = 0.15, rv = 0.15, fall = 0;
        if (lv === 0 && b >= HIT) ru = 0.15 + 0.55 * (1 - (1 - K.clamp((b - HIT) / 0.4)) ** 2);
        if (lv === 1) { ru = 0.7 + 0.12 * K.clamp(b / HIT); fall = b >= HIT ? K.clamp((b - HIT) / 0.35) : 0; }
        if (fall < 1) balls.push({ id: "runner", u: ru, v: rv, tt: t * 2, fall });
        balls.push({ id: "jelly", u: -0.35 + Math.sin(t * 1.3) * 0.08, v: -0.45, tt: t }, { id: "goo", u: 0.3 + Math.cos(t * 1.1) * 0.08, v: -0.5, tt: t + 1 });
        balls.sort((a2, b2) => a2.v - b2.v).forEach(o => {
          const [x, y] = P(o.u, o.v), f = o.fall || 0;
          ball(x + f * rx * 0.15, y - br + f * f * R.h * 0.5, br * (1 - f * 0.5), o.id, o.tt, f ? null : y, 1 - f * 0.6);
        });
        if (b >= HIT) {
          A.play("h" + lv, "hit");
          const [hx, hy] = P(lv === 0 ? 0.08 : 0.85, 0.15);
          K.burst(c, hx, hy - br * 2.6, br * 1.3, (b - HIT) / 0.42, lv === 0 ? "BUMP!" : "OUT!", lv === 0 ? "#ff9a3c" : "#ff5d7a");
        }
      } else { // ---- GLIDE: side view; roll down the ramp, wings open at the lip, fly, then drop onto the bullseye
        K.sky(c, W, H, t, ["#16307a", "#3f74c9", "#9fd0ff"], 0);
        for (let k = 0; k < 5; k++) { const x = ((K.hash(k) * 1.4 - t * 0.03) % 1.4 + 1.4) % 1.4 - 0.2; c.fillStyle = "rgba(255,255,255,0.6)"; c.beginPath(); c.ellipse(R.x0 + x * R.w, R.y0 + K.hash(k + 5) * R.h * 0.4, R.w * 0.07, R.h * 0.04, 0, 0, TAU); c.fill(); }
        const X = u => R.x0 + u * R.w, Y = v => R.y0 + v * R.h, br = R.h * 0.07;
        c.fillStyle = "#c9d2ec"; c.beginPath(); c.moveTo(X(0.02), Y(0.25)); c.lineTo(X(0.27), Y(0.58)); c.lineTo(X(0.27), Y(1.05)); c.lineTo(X(0.02), Y(1.05)); c.closePath(); c.fill();
        c.strokeStyle = "#ffd25d"; c.lineWidth = 3; c.beginPath(); c.moveTo(X(0.02), Y(0.25)); c.lineTo(X(0.27), Y(0.58)); c.stroke();
        const isle = (u, v, w, rings) => {
          c.fillStyle = "#3f8a4a"; c.beginPath(); c.ellipse(X(u), Y(v) + R.h * 0.04, R.w * w, R.h * 0.07, 0, 0, Math.PI); c.fill();
          rings.forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.ellipse(X(u), Y(v), R.w * w * (1 - i * 0.24), R.h * 0.05 * (1 - i * 0.24), 0, 0, TAU); c.fill(); });
        };
        const tg = t - 2 * BEAT, landed = lv === 3 && b >= HIT;
        isle(0.47, 0.9, 0.07, ["#ffffff", "#4fd1ff"]); isle(0.97, 0.86, 0.06, ["#ffffff", "#ffd25d"]);
        isle(0.76, 0.88, 0.11, landed && Math.floor(t * 8) % 2 ? ["#ffd25d", "#ffffff", "#ffd25d", "#ffffff"] : ["#ff5d7a", "#ffffff", "#ff5d7a", "#ffffff"]);
        const T1 = HIT * BEAT, T2 = BEAT + 0.3 * BEAT, T3 = BEAT + HIT * BEAT;
        let x, y, wings = 0, tilt = 0;
        if (tg < T1) { const k = (tg / T1) ** 2; x = K.lerp(0.04, 0.26, k); y = K.lerp(0.25, 0.57, k); tilt = 0.9; }
        else if (tg < T2) { const k = (tg - T1) / (T2 - T1); x = K.lerp(0.26, 0.72, k); y = K.lerp(0.57, 0.3, k) - 0.18 * Math.sin(Math.PI * k); wings = 1; tilt = -0.2 + 0.3 * k; }
        else if (tg < T3) { const k = (tg - T2) / (T3 - T2); x = K.lerp(0.72, 0.76, k); y = K.lerp(0.3, 0.82, k * k); wings = 1 - k * 2; }
        else { x = 0.76; y = 0.82 - Math.abs(Math.sin((tg - T3) * 8)) * 0.04 * Math.max(0, 1 - (tg - T3)); }
        const bx = X(x), by = Y(y) - br;
        if (wings > 0) { const flap = Math.sin(t * 10) * 0.15; c.fillStyle = "rgba(255,255,255,0.9)"; c.strokeStyle = "#4f86e0"; c.lineWidth = 2;
          for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(bx + sg * br * 1.4 * wings, by - br * 0.1, br * 1.3 * wings, br * 0.35, sg * (0.2 + flap), 0, TAU); c.fill(); c.stroke(); } }
        ball(bx, by, br, me, t * 1.4, null);
        if (tg >= T1) A.play("s2", "shoot");
        if (b >= HIT) {
          A.play("h" + lv, "hit");
          K.burst(c, lv === 2 ? X(0.3) : X(0.76), lv === 2 ? Y(0.3) : Y(0.55), R.h * 0.14, (b - HIT) / 0.42, lv === 2 ? "TAKEOFF!" : "BULLSEYE!", lv === 2 ? "#4fd1ff" : "#ffd25d");
        }
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
