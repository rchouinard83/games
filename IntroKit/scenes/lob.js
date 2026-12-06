// "Goo Duel": you and a rival trade goo lobs across the skyline of each world. A crater in the rival's tower,
// a miss from the rival, a direct hit in the wind, then the ground blown out from under the rival.
(() => {
  const TAU = Math.PI * 2;
  const SHOTS = [ // who throws, where it lands (fractions of the action area), wind, crater size, burst word
    { by: 0, to: [0.81, 0.42], wind: 0.3, crater: 0.09, word: "SPLAT!" },
    { by: 1, to: [0.47, 0.62], wind: -0.5, crater: 0.08, word: "MISSED!" },
    { by: 0, to: [0.87, 0.3], wind: 0.9, crater: 0.06, word: "DIRECT HIT!" },
    { by: 0, to: [0.87, 0.42], wind: -0.2, crater: 0.13, word: "KNOCKOUT!" },
  ];
  const intro = arcadeIntro({
    bg: "#04080f",
    title: ["ALIEN", "LOB"], titleScale: [0.78, 1.15],
    titleColors: [["#fff6c8", "#ffd25d"], ["#eaffd8", "#8fd44f"]],
    beats: [
      { label: "THE OORT GATE", ribbon: "#2a7fd6" }, { label: "JUPITER STORM", ribbon: "#d97a1c" },
      { label: "MARS", ribbon: "#c9402f" }, { label: "EARTH", ribbon: "#2fbf6b" },
    ],
    barColors: ["#7fb8ff", "#ffb84d", "#ff8f5d", "#8fd44f"], runner: "goo",
    finale: { word: "YOU WIN!", col: "#8fd44f" },
    tips: ["Pull back anywhere and let go to throw goo.", "Longer pull = harder throw.", "Watch the wind gauge: it shifts between turns.",
      "Each planet has its own gravity.", "Blow away the ground under an alien and it falls!"],
    sounds: {
      shoot: () => { tone(180, 0.25, "sine", 0.05, 2.5, 0); },
      hit: () => { tone(140, 0.3, "sawtooth", 0.05, 0.35, 0); tone(500, 0.12, "square", 0.03, 0.5, 0.05); },
    },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, slide, delay),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; save(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = SAVE.sound ? "🔊 Sound: On" : "🔇 Sound: Off"; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT, st = STAGES[Math.min(lv, STAGES.length - 1)];
      const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, st.sky[1]); sky.addColorStop(0.7, st.sky[0]); sky.addColorStop(1, st.sky[0]);
      c.fillStyle = sky; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 2 + i)); c.fillStyle = "#fff6d8"; c.fillRect(K.hash(i) * W, K.hash(i + 40) * H * 0.7, 1.5, 1.5); }
      c.globalAlpha = 1;
      const X = u => R.x0 + u * R.w, Y = v => R.y0 + v * R.h, rk = st.rock;
      // the skyline: your tower, a few low blocks, the rival's tower; craters are holes filled with the sky
      const block = (u0, u1, v0) => { const g = c.createLinearGradient(0, Y(v0), 0, H); g.addColorStop(0, rk[0]); g.addColorStop(1, rk[1]); c.fillStyle = g; c.fillRect(X(u0), Y(v0), X(u1) - X(u0), H - Y(v0)); };
      block(0.04, 0.22, 0.48); block(0.3, 0.4, 0.72); block(0.42, 0.56, 0.62); block(0.6, 0.7, 0.78); block(0.78, 0.96, 0.42);
      c.fillStyle = "rgba(0,0,0,0.18)"; for (const [u0, v0] of [[0.04, 0.48], [0.78, 0.42]]) for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) c.fillRect(X(u0 + 0.025 + j * 0.055), Y(v0 + 0.1 + k * 0.12), R.w * 0.025, R.h * 0.05);
      SHOTS.forEach((s, i) => { if (t >= (i + HIT) * BEAT) { c.fillStyle = sky; c.beginPath(); c.arc(X(s.to[0]), Y(s.to[1]), R.h * s.crater * K.easeOutBack(K.clamp((t - (i + HIT) * BEAT) / 0.25)), 0, TAU); c.fill(); } });
      // the duellists, with shields; the rival falls when its ground is blasted away
      const as = R.h * 0.07, youX = X(0.13), youY = Y(0.48), foeX = X(0.87);
      const fallK = lv === 3 && b >= HIT ? K.clamp((b - HIT) / 0.35) : 0, foeY = Y(0.42) + fallK * fallK * R.h * 0.6;
      const hitFoe = lv === 2 && b >= HIT && b < HIT + 0.2;
      const lose = lv > 2 || (lv === 2 && b >= HIT) ? 1 : 0;
      CHARS.draw(c, "blip", youX, youY - as, as, t, b >= HIT && SHOTS[lv].by === 0 ? Math.abs(Math.sin(t * 9)) * as * 0.3 : 0);
      c.save(); if (hitFoe) c.globalAlpha = Math.floor(t * 20) % 2 ? 0.4 : 1;
      CHARS.draw(c, "runner", foeX, foeY - as, as, t + 1, 0, fallK * 2.5, hitFoe ? 1 : 0); c.restore();
      const shields = (x, y, n) => { for (let k = 0; k < 3; k++) K.txt(c, "♥", x + (k - 1) * as * 0.5, y - as * 2.3, as * 0.4, k < n ? ["#ff7d99", "#ff5d7a"] : ["#4a4f6a"], { outline: 0.2 }); };
      shields(youX, youY, 3); if (fallK < 0.3) shields(foeX, Y(0.42), 3 - lose);
      // wind gauge
      const wd = SHOTS[lv].wind, wy = Y(0.04), wx = R.cx;
      K.txt(c, "WIND", wx, wy, R.h * 0.045, ["#d7dcff"], { outline: 0.18 });
      c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(wx, wy + R.h * 0.06); c.lineTo(wx + wd * R.w * 0.12, wy + R.h * 0.06); c.stroke();
      if (wd) { const ex = wx + wd * R.w * 0.12, sg = Math.sign(wd); c.beginPath(); c.moveTo(ex, wy + R.h * 0.06); c.lineTo(ex - sg * 8, wy + R.h * 0.06 - 6); c.moveTo(ex, wy + R.h * 0.06); c.lineTo(ex - sg * 8, wy + R.h * 0.06 + 6); c.stroke(); }
      // the throw: aim dots first, then the goo arcs over, pushed by the wind
      const s = SHOTS[lv], sx = s.by ? foeX - as * 0.6 : youX + as * 0.6, sy = (s.by ? Y(0.42) : youY) - as * 1.4, ex = X(s.to[0]), ey = Y(s.to[1]);
      const arc = R.h * 0.55, path = k => [K.lerp(sx, ex, k) + s.wind * R.w * 0.08 * Math.sin(k * Math.PI), K.lerp(sy, ey, k) - arc * 4 * k * (1 - k)];
      if (b < 0.14) for (let k = 1; k <= 4; k++) { const [px, py] = path(k * 0.04); c.fillStyle = "rgba(255,255,255,0.7)"; c.beginPath(); c.arc(px, py, 2.5, 0, TAU); c.fill(); }
      else if (b < HIT) {
        A.play("s" + lv, "shoot");
        const k = (b - 0.14) / (HIT - 0.14);
        for (let g = 6; g >= 0; g--) {
          const kk = k - g * 0.03; if (kk < 0) continue; const [px, py] = path(kk);
          c.globalAlpha = g ? 0.12 * (7 - g) / 7 : 1; c.fillStyle = "#8fd44f"; c.beginPath(); c.arc(px, py, R.h * 0.028, 0, TAU); c.fill();
        }
        c.globalAlpha = 1; const [px, py] = path(k); c.fillStyle = "rgba(255,255,255,0.6)"; c.beginPath(); c.arc(px - R.h * 0.008, py - R.h * 0.008, R.h * 0.009, 0, TAU); c.fill();
      } else {
        A.play("h" + lv, "hit");
        const kk = (b - HIT) / (1 - HIT);
        for (let p = 0; p < 10; p++) { const a = p / 10 * TAU, d = R.h * (0.05 + 0.18 * kk); c.globalAlpha = 1 - kk; c.fillStyle = "#8fd44f"; c.beginPath(); c.arc(ex + Math.cos(a) * d, ey + Math.sin(a) * d * 0.7 + kk * kk * R.h * 0.2, R.h * 0.015, 0, TAU); c.fill(); }
        c.globalAlpha = 1;
        K.burst(c, ex, ey - R.h * 0.12, R.h * 0.15, (b - HIT) / 0.42, s.word, lv === 1 ? "#ffb84d" : "#8fd44f");
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
