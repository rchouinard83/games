// "Liftoff!": the lander climbs through a themed obstacle in each world — thread an ice-spire gate on Oort,
// ride past a Jupiter storm wall, duck a Mars boulder arch, weave Earth skyscraper gates — then touches down
// with a burst word. Uses the game's own art (lander, column, fuelCell). Drawn fresh each frame from t only.
(() => {
  const TAU = Math.PI * 2;
  const RIBBON = ["#4f8fd6", "#c07a2a", "#c05a3a", "#2fae6b"];
  const WORDS = ["GATE!", "GUST!", "DIP!", "PERFECT!"], WORD_COL = ["#7fe8ff", "#ffb84d", "#ff8f5d", "#5dff9b"];
  const GAP = [0.5, 0.36, 0.56, 0.46]; // where the ship passes through the obstacle, per world
  const intro = arcadeIntro({
    bg: "#070b16",
    title: ["ALIEN", "LAUNCH"],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e2f7ff", "#4fd1ff"]],
    beats: [
      { label: "OORT GATE", ribbon: RIBBON[0] }, { label: "JUPITER STORM", ribbon: RIBBON[1] },
      { label: "MARS, THE RED WALL", ribbon: RIBBON[2] }, { label: "EARTH, FINAL STAND", ribbon: RIBBON[3] },
    ],
    barColors: ["#7fe8ff", "#ffb84d", "#ff8f5d", "#5dff9b"], runner: "blip",
    finale: { word: "TOUCHDOWN!", col: "#5dff9b" },
    tips: ["Hold to lift off and climb. Tap to boost.", "Thread the gaps between the obstacles.",
      "Grab glowing fuel cells to keep the thruster running.", "Watch for wind gusts and rain squalls.",
      "Hold to brake and keep the speed meter green on the pad."],
    sounds: {
      gate: () => { tone(880, 0.08, "triangle", 0.05); tone(1320, 0.1, "triangle", 0.04, 0.06); },
      wind: () => { tone(300, 0.25, "sine", 0.035, 0, 1.8); tone(520, 0.2, "sine", 0.03, 0.08, 1.5); },
    },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, delay, slide),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; save(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = `Sound: ${SAVE.sound ? "On" : "Off"}`; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      const st = STAGES[lv], S = Math.min(R.w, R.h), shipR = S * 0.062;
      // world sky cross-fading in as each beat starts
      const fade = K.clamp((t - lv * BEAT) / 0.35);
      const paint = (s2, a) => {
        c.globalAlpha = a;
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, s2.sky[1]); g.addColorStop(1, s2.sky[0]);
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.globalAlpha = 1;
      };
      paint(STAGES[Math.max(0, lv - (fade < 1 ? 1 : 0))], 1);
      if (fade < 1 && lv > 0) paint(st, fade);
      for (let i = 0; i < 26; i++) { c.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 2 + i)); c.fillStyle = "#fff6d8"; c.fillRect(K.hash(i) * W, K.hash(i + 40) * R.y0 * 0.9, 1.5, 1.5); }
      c.globalAlpha = 1;
      // ground strip across the bottom of the action band
      const gy = R.y1 - S * 0.045;
      const gg = c.createLinearGradient(0, gy, 0, R.y1 + 4); gg.addColorStop(0, st.ground[0]); gg.addColorStop(1, st.ground[1]);
      c.fillStyle = gg; c.fillRect(0, gy, W, R.y1 - gy + 4);
      // flight path: ship travels left to right, crossing the obstacle at the beat's HIT moment
      const px = k => K.lerp(R.x0 + R.w * 0.1, R.x0 + R.w * 0.9, k);
      const gapCy = R.y0 + GAP[lv] * R.h;
      const py = k => {
        const base = K.lerp(gy - shipR * 2.2, gapCy, K.clamp(k / HIT)); // climbs to gap height
        const dip = Math.max(0, k - HIT) / (1 - HIT);
        return base + Math.sin(K.clamp(k) * Math.PI) * -R.h * 0.04 + dip * dip * R.h * 0.3; // gentle arc, sinks after the gate
      };
      const tilt = k => K.clamp((py(k + 0.02) - py(k - 0.02)) / (S * 0.3), -1, 1) * 0.3;
      const drawShip = (x, y, tl, thrust) => {
        if (thrust) { // flame under the pod
          const fl = 0.7 + 0.3 * Math.sin(t * 40);
          c.save(); c.translate(x, y); c.rotate(tl);
          const fg = c.createLinearGradient(0, shipR * 0.6, 0, shipR * (1.6 + fl * 0.8));
          fg.addColorStop(0, "#fff6c0"); fg.addColorStop(0.4, "#ffb84d"); fg.addColorStop(1, "rgba(255,90,40,0)");
          c.fillStyle = fg; c.beginPath(); c.moveTo(-shipR * 0.35, shipR * 0.6); c.quadraticCurveTo(0, shipR * (1.6 + fl * 0.8), shipR * 0.35, shipR * 0.6); c.fill();
          c.restore();
        }
        lander(c, x, y, shipR, tl, t, false);
      };
      // the obstacle: themed columns top and bottom with a gap
      const drawObstacle = (x) => {
        const cw = shipR * 1.4, gap = shipR * 4.4;
        column(c, x, R.y0 - 4, gapCy - gap / 2, cw, st.theme, 2 + lv, t, true);
        column(c, x, gapCy + gap / 2, gy, cw, st.theme, 5 + lv, t, false);
        if (lv === 1 && Math.sin(t * 3) > 0.8) { // storm-wall lightning
          c.strokeStyle = "#fffbe0"; c.lineWidth = 2; c.beginPath();
          c.moveTo(x - cw * 0.8, R.y0 + R.h * 0.08); c.lineTo(x + cw * 0.4, R.y0 + R.h * 0.18); c.lineTo(x - cw * 0.2, R.y0 + R.h * 0.26); c.stroke();
        }
      };
      // fuel cells: one ahead on the approach (Oort, Earth), one just past the gate
      if (lv === 0 || lv === 3) { const k = 0.42; fuelCell(c, px(k), py(k) - shipR * 1.7, shipR * 0.5, t); }
      if (b < HIT + 0.12) { const k = HIT + 0.18; fuelCell(c, px(k), py(k) - shipR * 1.7, shipR * 0.5, t); }
      // wind streaks on Jupiter's approach
      if (lv === 1) {
        c.strokeStyle = "rgba(255,230,200,0.3)"; c.lineWidth = 2;
        for (let k = 0; k < 8; k++) {
          const x = ((K.hash(k) * R.w + t * R.w * 0.6) % R.w) + R.x0, y = R.y0 + K.hash(k + 20) * R.h * 0.7;
          c.beginPath(); c.moveTo(x, y); c.lineTo(x - S * 0.08, y + Math.sin(t * 4 + k) * 6); c.stroke();
        }
      }
      drawObstacle(px(HIT));
      // the ship: climbs to the gate, crosses at HIT, then sinks toward the ground
      if (b < HIT) {
        const k = K.clamp(b / HIT);
        drawShip(px(k), py(k), tilt(k), true);
        if (lv === 1 && k > 0.25) A.play("w", "wind");
      } else {
        A.play("h" + lv, lv === 1 ? "wind" : "gate");
        const kk = K.clamp(HIT + (b - HIT));
        const y = Math.min(py(kk), gy - shipR);
        drawShip(px(kk), y, tilt(kk) * 0.5, b - HIT < 0.25);
        K.burst(c, px(HIT), gapCy - shipR * 3.1, S * 0.15, (b - HIT) / 0.42, WORDS[lv], WORD_COL[lv]);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();