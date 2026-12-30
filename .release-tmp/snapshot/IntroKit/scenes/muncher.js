// "Maze Munch": your alien munches a neon corridor in each of the four stations — snacks ahead,
// patrol drones behind — dodges a warp-pad hop, an ice run and a lava vent, then turns the tables
// on the Overlord. Uses the game's own CHARS / drawDrone / corridor art. Drawn from t only.
(() => {
  const TAU = Math.PI * 2;
  const ST = STAGES; // Moon Base, Comet Station, Lava Works, Earth HQ
  const BEATS = [
    { label: "MOON BASE", ribbon: "#6f7cff", word: "MUNCH!", col: "#b8c4ff" },
    { label: "COMET STATION", ribbon: "#3fc8ff", word: "SKATE!", col: "#7fe8ff" },
    { label: "LAVA WORKS", ribbon: "#ff6a3a", word: "DODGE!", col: "#ff8f5d" },
    { label: "EARTH HQ", ribbon: "#3ad97a", word: "OUTSMART!", col: "#5dff9b" },
  ];
  const intro = arcadeIntro({
    bg: "#05061a",
    title: ["ALIEN", "MUNCHER"],
    titleScale: [0.62, 0.82],
    titleColors: [["#fff6c8", "#ffd25d"], ["#dce4ff", "#6f7cff"]],
    beats: BEATS,
    barColors: ["#b8c4ff", "#7fe8ff", "#ff8f5d", "#5dff9b"], runner: "blip",
    finale: { word: "MAZE CLEARED!", col: "#5dff9b" },
    tips: ["Swipe to steer through the corridors.", "Munch every snack to clear the maze.",
      "Grab a power core to chase the drones yourself.", "Warp pads, ice and lava vents change the chase.",
      "Earn three stars per level to unlock the next stage."],
    sounds: {
      munch: () => { tone(760, 0.05, "square", 0.05); tone(980, 0.06, "square", 0.045, 0, 0.06); },
      core: () => { [523, 659, 784].forEach((f, k) => tone(f, 0.12, "triangle", 0.06, 0, k * 0.08)); },
      warp: () => tone(300, 0.25, "sine", 0.05, 4, 0),
    },
    beep: (f, d, type, v, delay = 0) => tone(f, d, type, v, 0, delay),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch { /* session only */ } },
    unlock: () => audio(),
    refreshMenu: () => { const b = document.querySelector('button[data-act="sound"]'); if (b) b.textContent = SAVE.sound ? "🔊 Sound: On" : "🔇 Sound: Off"; },
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      const S = Math.min(R.w, R.h);
      const st = ST[lv];
      // station sky + corridor walls (game's own corridor art)
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, st.sky[0]); g.addColorStop(1, st.sky[1]);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const y0 = R.y0 + R.h * 0.22, y1 = R.y1 - R.h * 0.1, cy = (y0 + y1) / 2;
      corridor(c, W, H, st.wall, y0, y1);
      // snack trail leading to the beat's action point
      const ax = K.lerp(R.x0 + R.w * 0.75, R.x0 + R.w * 0.55, b);
      for (let k = 0; k < 9; k++) {
        const sx = R.x0 + R.w * 0.12 + k * S * 0.09;
        if (sx < ax - S * 0.12) { c.fillStyle = "#ffe9a8"; c.beginPath(); c.arc(sx, cy + Math.sin(k * 1.4) * S * 0.03, Math.max(2, S * 0.014), 0, TAU); c.fill(); }
      }
      // twist of the station at the hit point
      if (lv === 0) { // warp pad pair: alien pops out the far pad
        const pr = S * 0.045;
        c.strokeStyle = "#7fe8ff"; c.lineWidth = 2;
        for (const px2 of [R.x0 + R.w * 0.2, R.x0 + R.w * 0.82]) { c.beginPath(); c.ellipse(px2, y1 - S * 0.02, pr, pr * 0.4, 0, 0, TAU); c.stroke(); }
      }
      if (lv === 1) { // ice run sheen
        c.fillStyle = "rgba(160,220,255,0.18)"; c.fillRect(R.x0, y1 - S * 0.015, R.w, S * 0.03);
      }
      if (lv === 2) { // lava vent: a jet that opens and closes
        const vx = R.x0 + R.w * 0.82, open = 0.5 + 0.5 * Math.sin(t * 4);
        c.fillStyle = "#ff6a3a"; c.fillRect(vx - S * 0.02, y1 - S * 0.01, S * 0.04, S * 0.02);
        const jh = open * S * 0.2;
        const jg = c.createLinearGradient(0, y1, 0, y1 - jh); jg.addColorStop(0, "#ffd25d"); jg.addColorStop(1, "rgba(255,90,40,0)");
        c.fillStyle = jg; c.fillRect(vx - S * 0.014, y1 - jh, S * 0.028, jh);
      }
      // the runner: munches toward the hit point, then hops/skates/ducks the twist
      const munchBob = tt => Math.abs(Math.sin(tt * 14)) * S * 0.05;
      let rx = K.lerp(R.x0 + R.w * 0.12, R.x0 + R.w * 0.42, K.clamp(b / HIT));
      let ry = cy, hop = 0, tilt = 0;
      if (b < HIT) {
        ry = cy - munchBob(t * 3);
        if (lv === 0 && b > HIT * 0.55) { hop = Math.sin((b - HIT * 0.55) / (HIT * 0.45) * Math.PI) * S * 0.14; if (b > HIT * 0.6 && b < HIT * 0.8) A.play("w", "warp"); }
        if (lv === 1) tilt = Math.sin(t * 3) * 0.16;
        if (lv === 2) ry = cy - Math.abs(Math.sin(t * 5)) * S * 0.1;
        if (b > 0.15) A.play("m" + Math.floor(b * 4), "munch");
      } else {
        rx = K.lerp(R.x0 + R.w * 0.42, R.x0 + R.w * 0.82, K.clamp((b - HIT) / 0.35));
        hop = lv === 0 ? Math.sin(K.clamp((b - HIT) / 0.35) * Math.PI) * S * 0.1 : 0;
      }
      c.save(); c.translate(rx, ry - hop); c.rotate(tilt);
      CHARS.draw(c, SAVE.char, 0, 0, S * 0.085, t); c.restore();
      // patrol drones chase behind; they flee (or get outrun) after the hit
      const scared = b >= HIT || (lv === 3 && b > HIT * 0.5);
      DRONES.slice(0, lv === 3 ? 4 : 3).forEach((D, k) => {
        const back = b < HIT ? S * (0.16 + k * 0.13) : S * (0.16 + k * 0.13) + (b - HIT) * S * (lv === 3 ? 0.5 : 0.3);
        const dx = rx - back, dy = cy + Math.sin(t * 3 + k * 2.1) * S * 0.05;
        drawDrone(c, dx, dy, S * (lv === 3 && k === 3 ? 0.075 : 0.055), D.col, [1, 0], scared ? "fright" : "chase", t, false);
      });
      // the hit: a power core at the action point
      if (b < HIT + 0.1) {
        const cr = S * 0.035 + Math.sin(t * 6) * S * 0.006;
        c.fillStyle = "#bff0ff"; c.beginPath(); c.arc(ax, cy, cr, 0, TAU); c.fill();
      }
      if (b >= HIT) {
        A.play("h" + lv, lv === 0 ? "warp" : "core");
        K.burst(c, ax, cy - S * 0.18, S * 0.16, (b - HIT) / 0.42, BEATS[lv].word, BEATS[lv].col);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
