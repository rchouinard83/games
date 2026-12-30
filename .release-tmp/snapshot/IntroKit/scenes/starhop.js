// "Star Hop!": the alien hops across four worlds — bounce a jump on Oort ice, ride a gust past
// Jupiter, dash a gap over Mars lava, stomp a Probe on Earth — collecting gems, then a boss-battle
// flourish. Uses the game's own CHARS art; worlds tinted from WORLDS. Drawn from t only.
(() => {
  const TAU = Math.PI * 2;
  const PAL = [
    { sky: ["#0c1e3a", "#050a18"], ground: "#274a72", edge: "#7fe8ff", gem: "#9ce7f6" }, // Oort Gate
    { sky: ["#3a2416", "#160a04"], ground: "#6e4526", edge: "#ffb84d", gem: "#ffd25d" }, // Jupiter
    { sky: ["#38120c", "#140402"], ground: "#5f2a1c", edge: "#ff8f5d", gem: "#ff6a3a" }, // Mars
    { sky: ["#0a2a22", "#020806"], ground: "#1d5240", edge: "#5dff9b", gem: "#5dff9b" }, // Earth
  ];
  const BEATS = [
    { label: "OORT GATE", ribbon: "#4f8fd6", word: "BOING!", col: "#7fe8ff" },
    { label: "JUPITER", ribbon: "#c07a2a", word: "FLOW!", col: "#ffb84d" },
    { label: "MARS", ribbon: "#c05a3a", word: "DASH!", col: "#ff8f5d" },
    { label: "EARTH", ribbon: "#2fae6b", word: "STOMP!", col: "#5dff9b" },
  ];
  const intro = arcadeIntro({
    bg: "#050a18",
    title: ["ALIEN", "STARHOP"],
    titleScale: [0.62, 0.82],
    titleColors: [["#fff6c8", "#ffd25d"], ["#dcfff0", "#5dff9b"]],
    beats: BEATS,
    barColors: ["#7fe8ff", "#ffb84d", "#ff8f5d", "#5dff9b"], runner: "blip",
    finale: { word: "STARHOP!", col: "#5dff9b" },
    tips: ["Tap to jump — tap again mid-air to double jump.", "Hold jump longer to hop higher.",
      "Dash through the air to cross wide gaps.", "Stomp enemies from above; gems unlock aliens.",
      "Beat each world's boss to push on to the next."],
    sounds: {
      jump: () => tone(380, 0.12, "square", 0.04, 0, 1.8),
      gem: () => { tone(988, 0.07, "square", 0.03); tone(1319, 0.1, "square", 0.03, 0.05); },
      stomp: () => tone(300, 0.12, "square", 0.05, 0, 0.5),
      dash: () => tone(900, 0.16, "sawtooth", 0.03, 0, 0.4),
    },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, delay, slide),
    soundOn: () => SAVE.sound && !!actx && actx.state === "running",
    toggleSound: on => { SAVE.sound = on; persist(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = `Sound: ${SAVE.sound ? "On" : "Off"}`; b.setAttribute("aria-pressed", String(SAVE.sound)); }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      const S = Math.min(R.w, R.h), pal = PAL[lv];
      // world sky + stars
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pal.sky[0]); g.addColorStop(1, pal.sky[1]);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 24; i++) { c.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 2 + i)); c.fillStyle = "#fff"; c.fillRect(K.hash(i) * W, K.hash(i + 40) * H * 0.7, 1.6, 1.6); }
      c.globalAlpha = 1;
      // floating platform run: two ledges with a gap the hero clears at the HIT moment
      const gy = R.y1 - S * 0.08;
      const plat = (x0, x1) => {
        c.fillStyle = pal.ground; c.fillRect(x0, gy, x1 - x0, S * 0.06);
        c.fillStyle = pal.edge; c.fillRect(x0, gy, x1 - x0, Math.max(2, S * 0.012));
      };
      const gapC = R.cx + S * 0.05, gapW = S * (lv === 2 ? 0.3 : 0.2);
      plat(R.x0, gapC - gapW / 2); plat(gapC + gapW / 2, R.x0 + R.w);
      // world flavour at the gap
      if (lv === 0) { c.fillStyle = "#7fe8ff55"; c.beginPath(); c.ellipse(gapC, gy + S * 0.02, gapW * 0.4, S * 0.02, 0, 0, TAU); c.fill(); } // ice sheen
      if (lv === 1) { c.strokeStyle = "#ffdaa055"; c.lineWidth = 2; for (let k = 0; k < 5; k++) { const y = gy - S * (0.1 + k * 0.09); c.beginPath(); c.moveTo(gapC - gapW, y + Math.sin(t * 3 + k) * 5); c.lineTo(gapC + gapW, y + Math.cos(t * 3 + k) * 5); c.stroke(); } } // gusts
      if (lv === 2) { const lg = c.createLinearGradient(0, gy, 0, R.y1 + S * 0.1); lg.addColorStop(0, "#ff6a3a"); lg.addColorStop(1, "#ffd25d"); c.fillStyle = lg; c.fillRect(gapC - gapW / 2, gy + S * 0.03, gapW, S * 0.1); } // lava
      if (lv === 3) { // a Probe hovering over the gap to stomp
        const px2 = gapC, py2 = gy - S * 0.16 + Math.sin(t * 4) * S * 0.01;
        c.fillStyle = "#8a94ad"; c.beginPath(); c.ellipse(px2, py2, S * 0.05, S * 0.035, 0, 0, TAU); c.fill();
        c.fillStyle = "#ff5d7a"; c.beginPath(); c.arc(px2, py2, S * 0.014, 0, TAU); c.fill();
      }
      // gems along the arc
      for (let k = 0; k < 3; k++) {
        const f2 = 0.35 + k * 0.15, gx = K.lerp(R.x0 + R.w * 0.2, gapC + gapW * 0.8, f2);
        const gjy = gy - S * 0.08 - Math.sin(f2 * Math.PI) * S * 0.14;
        c.fillStyle = pal.gem; c.save(); c.translate(gx, gjy); c.rotate(t * 2 + k);
        c.fillRect(-S * 0.012, -S * 0.012, S * 0.024, S * 0.024); c.restore();
      }
      // the hero: runs, launches off the ledge, arcs across the gap, lands at HIT+
      const runX = k => K.lerp(R.x0 + R.w * 0.12, gapC - gapW / 2 - S * 0.02, K.clamp(k));
      let hx, hy, hop = 0, flip = 0;
      if (b < HIT) {
        const p = K.clamp(b / (HIT * 0.85));
        if (p < 1) { hx = runX(p); hop = Math.abs(Math.sin(p * R.w * 0.02)) * S * 0.03; if (p > 0.05 && p < 0.2) A.play("r", "jump"); }
        else { const f2 = (p - 1) / (1 - 0.85) * 0 + K.clamp((b - HIT * 0.85) / (HIT * 0.15)); hx = K.lerp(gapC - gapW / 2 - S * 0.02, gapC, f2); hy = -Math.sin(f2 * Math.PI) * S * 0.2; flip = lv === 2 ? 0 : f2; }
        if (lv === 2 && b > HIT * 0.6) A.play("d", "dash");
      } else {
        const f2 = K.clamp((b - HIT) / (1 - HIT));
        hx = K.lerp(gapC, gapC + gapW / 2 + S * 0.1, f2);
        hy = -Math.sin((1 - f2) * Math.PI) * S * 0.06 + (lv === 3 && f2 < 0.3 ? -S * 0.1 * Math.sin(f2 / 0.3 * Math.PI) : 0);
        if (f2 > 0.35) A.play("l" + lv, lv === 3 ? "stomp" : "gem");
      }
      hy = hy || 0;
      c.save(); c.translate(hx ?? R.x0, (gy - S * 0.05) + hy - hop);
      if (flip > 0.2 && flip < 0.8) { c.rotate(flip * TAU); }
      CHARS.draw(c, SAVE.alien, 0, 0, S * 0.075, t); c.restore();
      if (b >= HIT) {
        A.play("h" + lv, lv === 1 ? "dash" : "gem");
        K.burst(c, R.cx, R.cy - S * 0.15, S * 0.16, (b - HIT) / 0.42, BEATS[lv].word, BEATS[lv].col);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
