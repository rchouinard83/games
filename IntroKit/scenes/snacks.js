// "Snack Drop!": a candy swings on ropes over each of the four stations — slice the rope at the
// right moment, the snack swings through the stars and drops into the hungry alien's mouth.
// Uses the game's own ALIENS / drawSnack / drawStar / rope / drawPin art. Drawn from t only.
(() => {
  const TAU = Math.PI * 2;
  const BEATS = [
    { label: "OORT GATE", ribbon: "#4fd1ff", word: "SNIP!", col: "#7fe8ff" },
    { label: "JUPITER STORM", ribbon: "#c77a2a", word: "FLOAT!", col: "#ffb84d" },
    { label: "MARS, THE RED WALL", ribbon: "#c05a3a", word: "SWING!", col: "#ff8f5d" },
    { label: "EARTH, FINAL STAND", ribbon: "#2fae6b", word: "FEAST!", col: "#5dff9b" },
  ];
  const intro = arcadeIntro({
    bg: "#060c1c",
    title: ["ALIEN", "SNACKS"],
    titleScale: [0.64, 0.84],
    titleColors: [["#fff0c8", "#ffd25d"], ["#ffe0f0", "#ff8bd0"]],
    beats: BEATS,
    barColors: ["#7fe8ff", "#ffb84d", "#ff8f5d", "#5dff9b"], runner: "blip",
    finale: { word: "SNACK TIME!", col: "#ffd25d" },
    tips: ["Swipe across a rope to cut it.", "Time the cut so the snack swings into the stars.",
      "Bubbles float snacks upward — pop them at the right moment.", "Avoid the spikes and crystals.",
      "Feed every alien its favourite snack to earn three stars."],
    sounds: {
      snip: () => { tone(1200, 0.05, "square", 0.05); tone(900, 0.06, "square", 0.04, 0, 0.04); },
      yum: () => { tone(523, 0.1, "triangle", 0.06); tone(784, 0.14, "triangle", 0.06, 0, 0.09); },
      star: () => { tone(1046, 0.07, "triangle", 0.05); tone(1318, 0.09, "triangle", 0.045, 0, 0.05); },
    },
    beep: (f, d, type, v, delay = 0, slide = 1) => tone(f, d, type, v, slide, delay),
    soundOn: () => !!AC && AC.state === "running",
    toggleSound: on => { try { const s = JSON.parse(localStorage.getItem("alienSnacks.v1") || "{}"); s.sound = on; localStorage.setItem("alienSnacks.v1", JSON.stringify(s)); } catch { /* session only */ } },
    unlock: () => audio(),
    refreshMenu: () => { /* menu shows no sound button; choice persists via localStorage */ },
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      const S = Math.min(R.w, R.h);
      const st = STAGES[lv];
      // station sky
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, st.sky[0]); g.addColorStop(1, st.sky[1]);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 20; i++) { c.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(t * 2 + i)); c.fillStyle = "#fff"; c.fillRect(K.hash(i) * W, K.hash(i + 17) * H, 1.5, 1.5); }
      c.globalAlpha = 1;
      // layout: pin near the top of the action band, alien at the bottom
      const pinX = R.cx - S * 0.02, pinY = R.y0 + R.h * 0.08;
      const ex = R.cx + S * 0.12, ey = R.y1 - S * 0.2;
      // the ALIENS art draws around (0,0): move it to the alien's spot first (as the game does)
      c.save(); c.translate(ex, ey);
      ALIENS[st.alien](c, t, S * 0.22, b >= HIT ? 1 : 0.25 + 0.2 * Math.sin(t * 3), { x: (R.cx - ex) / 120, y: -0.6 });
      c.restore();
      // rope + swing: the snack hangs, swings wider as the cut nears, then falls to the alien
      const ropeLen = R.h * 0.4;
      let sx, sy, cut = false;
      if (b < HIT) {
        const p = b / HIT;
        const amp = K.lerp(0.25, 0.85, p); // the swing builds before the snip
        const ang = Math.sin(t * 4.2) * amp * 0.55;
        sx = pinX + Math.sin(ang) * ropeLen; sy = pinY + Math.cos(ang) * ropeLen;
        if (p > 0.75) A.play("s", "snip");
      } else {
        cut = true;
        const f = K.clamp((b - HIT) / 0.45);
        const ang0 = Math.sin((b - 1e-6) * 4.2) * 0.85 * 0.55;
        const x0 = pinX + Math.sin(ang0) * ropeLen, y0 = pinY + Math.cos(ang0) * ropeLen;
        // parabola from the cut point into the alien's mouth
        sx = K.lerp(x0, ex, f); sy = K.lerp(y0, ey - S * 0.05, f) - Math.sin(f * Math.PI) * S * 0.12;
      }
      if (!cut) { rope(c, pinX, pinY, sx, sy); }
      drawPin(c, pinX, pinY);
      // star arc along the flight path
      for (let k = 0; k < 3; k++) {
        const f2 = 0.3 + k * 0.22;
        const ang0 = Math.sin(0.999 * 4.2) * 0.85 * 0.55;
        const x0 = pinX + Math.sin(ang0) * ropeLen, y0 = pinY + Math.cos(ang0) * ropeLen;
        const stx = K.lerp(x0, ex, f2), sty = K.lerp(y0, ey - S * 0.05, f2) - Math.sin(f2 * Math.PI) * S * 0.12;
        drawStar(c, stx, sty, Math.max(7, S * 0.05), t + k);
        if (cut && Math.abs(b - HIT - f2 * 0.45) < 0.08) A.play("st" + k, "star");
      }
      // the snack itself (shrinks into the mouth at the end)
      const shrink = cut ? K.clamp(1 - (b - HIT - 0.4) / 0.12) : 1;
      if (shrink > 0) drawSnack(c, st.snack, sx, sy, Math.max(3, S * 0.13 * shrink), t);
      if (b >= HIT) {
        A.play("h" + lv, "yum");
        K.burst(c, R.cx, R.cy - S * 0.2, S * 0.16, (b - HIT) / 0.42, BEATS[lv].word, BEATS[lv].col);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
