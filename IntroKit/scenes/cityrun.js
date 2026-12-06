// "City Dash": a hover-board run through three 3D city worlds — leap a pod, hurdle a barrier,
// duck a gate, grind a deck rail — then a final sprint home. Side view, drawn from t only.
(() => {
  const TAU = Math.PI * 2;
  const WORLDCOL = ["#a9ec9c", "#9ce7f6", "#8cf7da"]; // trim colours from the game's WORLDS
  const BEATS = [
    { label: "LIVING CANOPY", ribbon: "#3f8f5f", word: "JUMP!", col: "#a9ec9c" },
    { label: "CRYSTAL BADLANDS", ribbon: "#7a5fc0", word: "HURDLE!", col: "#9ce7f6" },
    { label: "TIDAL REEF", ribbon: "#2f8fa8", word: "DUCK!", col: "#8cf7da" },
    { label: "FINAL SPRINT", ribbon: "#c79a1c", word: "GRIND!", col: "#ffd25d" },
  ];
  const intro = arcadeIntro({
    bg: "#101a2c",
    title: ["CITY", "RUN 3D"],
    titleScale: [0.7, 0.86],
    titleColors: [["#eafff2", "#5dff9b"], ["#dbe9ff", "#7ab8ff"]],
    beats: BEATS,
    barColors: WORLDCOL.concat(["#ffd25d"]), runner: "blip",
    finale: { word: "CITY RUN!", col: "#5dff9b" },
    tips: ["Swipe up or press Space to jump the pods.", "Hold to duck under the high gates.",
      "Land on decks to grind the rails.", "Three worlds, rising speed — stay off the hazards.",
      "Beat your best distance to top the board."],
    sounds: {
      jump: () => tone(440, 0.12, "sine", 0.08, 0, 1.5),
      coin: () => { tone(880, 0.08, "triangle", 0.08); tone(1100, 0.1, "triangle", 0.06, 0.06); },
      grind: () => tone(220, 0.06, "sine", 0.04),
    },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, delay, slide),
    soundOn: () => soundOn && !!AC && AC.state === "running",
    toggleSound: on => { soundOn = on; },
    unlock: () => audio(),
    refreshMenu: () => { /* the game shows no sound toggle in its menu */ },
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      const S = Math.min(R.w, R.h);
      const st = WORLDS[Math.min(lv, 2)];
      const hex = v => "#" + v.toString(16).padStart(6, "0");
      // world sky + ground, tinted per world
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, hex(st.sky)); g.addColorStop(1, hex(st.ground));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 18; i++) { c.globalAlpha = 0.2 + 0.35 * Math.abs(Math.sin(t * 2 + i)); c.fillStyle = "#fff"; c.fillRect(K.hash(i) * W, K.hash(i + 31) * R.y0 * 0.8, 1.6, 1.6); }
      c.globalAlpha = 1;
      // parallax skyline strips
      for (let layer = 0; layer < 2; layer++) {
        const base = R.y1 - S * (0.02 + layer * 0.02), bw = S * (0.16 - layer * 0.05);
        c.fillStyle = layer ? K.shade(hex(st.ground), -0.25) : K.shade(hex(st.ground), -0.45);
        for (let k = -1; k < R.w / bw + 2; k++) {
          const x = ((k * bw - t * R.w * (0.12 + layer * 0.1)) % (R.w + bw * 2) + R.w + bw * 2) % (R.w + bw * 2) - bw;
          const h2 = S * (0.08 + K.hash(k * 7 + layer * 13) * 0.22);
          c.fillRect(x, base - h2, bw * 0.8, h2);
        }
      }
      // deck line the rider runs on
      const dy = R.y1 - S * 0.06;
      c.fillStyle = K.shade(hex(st.trim), -0.35); c.fillRect(R.x0, dy, R.w, Math.max(3, S * 0.035));
      c.fillStyle = hex(st.trim); c.fillRect(R.x0, dy, R.w, Math.max(1, S * 0.008));
      // obstacle scroll: crosses the rider at the HIT moment of each beat
      const ox = k => K.lerp(R.x0 + R.w * 0.92, R.x0 + R.w * 0.14, K.clamp(k));
      const rider = CHARS.byId("blip");
      const drawRider = (x, y, duck, air) => {
        c.save(); c.translate(x, y);
        if (duck) { c.scale(1.15, 0.62); c.translate(0, S * 0.06); }
        c.save(); c.translate(0, -S * 0.085); rider.draw(c, t, S * 0.075); c.restore();
        // hoverboard
        c.fillStyle = "#20304a"; c.beginPath(); c.ellipse(0, 0, S * 0.085, S * 0.02, 0, 0, TAU); c.fill();
        c.fillStyle = hex(st.trim) + "88"; c.beginPath(); c.ellipse(0, S * 0.02, S * 0.07, S * 0.012, 0, 0, TAU); c.fill();
        if (air) { c.strokeStyle = "#ffffff55"; c.lineWidth = 2; c.beginPath(); c.moveTo(-S * 0.1, S * 0.03); c.lineTo(-S * 0.16, S * 0.03); c.stroke(); }
        c.restore();
      };
      if (lv < 3) {
        const x = ox(b / HIT * 0.9 + (b > HIT ? (b - HIT) * 0.6 : 0));
        if (lv === 0) { // hazard pod to leap
          c.fillStyle = hex(st.deck); c.beginPath(); c.ellipse(x, dy - S * 0.035, S * 0.055, S * 0.045, 0, Math.PI, TAU); c.fill();
          c.fillStyle = "#ffffff33"; c.beginPath(); c.ellipse(x - S * 0.015, dy - S * 0.05, S * 0.02, S * 0.012, -0.5, 0, TAU); c.fill();
        } else if (lv === 1) { // hurdle
          c.fillStyle = hex(st.trim); c.fillRect(x - S * 0.012, dy - S * 0.09, S * 0.024, S * 0.09);
          c.fillStyle = "#ffffff88"; c.fillRect(x - S * 0.05, dy - S * 0.095, S * 0.1, S * 0.016);
        } else { // gate to duck under
          c.fillStyle = hex(st.deck); c.fillRect(x - S * 0.012, R.y0, S * 0.024, (dy - S * 0.14) - R.y0);
          c.fillStyle = hex(st.trim); c.fillRect(x - S * 0.06, dy - S * 0.15, S * 0.12, S * 0.03);
        }
        // rider trajectory: hop over pod/hurdle, duck under gate
        let y = dy, duck = false, air = false;
        if (b < HIT) {
          const p = b / HIT;
          if (lv === 2) { duck = p > 0.55; }
          else { const arc = Math.sin(K.clamp((p - 0.25) / 0.5) * Math.PI); y = dy - arc * S * 0.16; air = arc > 0.2; }
          if (p > 0.2 && p < 0.5 && lv === 0) A.play("j", "jump");
        }
        drawRider(ox(K.clamp(b)), y, duck, air);
        if (b >= HIT) {
          A.play("h" + lv, "coin");
          K.burst(c, ox(0.85), dy - S * 0.2, S * 0.15, (b - HIT) / 0.42, BEATS[lv].word, BEATS[lv].col);
        }
      } else {
        // final sprint: rider grinds a long deck rail with sparks, world-3 tint
        const p = K.clamp((b - 0.15) / 0.7);
        const rx = ox(p);
        c.fillStyle = K.shade(hex(st.deck), -0.1); c.fillRect(R.x0 + R.w * 0.1, dy - S * 0.09, R.w * 0.8, S * 0.03);
        c.strokeStyle = "#ffe9a0"; c.lineWidth = 2;
        for (let k = 0; k < 7; k++) { const a = t * 30 + k; c.globalAlpha = 0.7 - k * 0.09; c.beginPath(); c.moveTo(rx - S * 0.06 - k * S * 0.02, dy - S * 0.05); c.lineTo(rx - S * 0.09 - k * S * 0.02, dy - S * 0.05 + Math.sin(a) * S * 0.02); c.stroke(); }
        c.globalAlpha = 1;
        drawRider(rx, dy - S * 0.09, false, false);
        if (b > 0.2 && b < 0.85) A.play("g", "grind");
        if (b >= HIT) { A.play("fh", "coin"); K.burst(c, rx, dy - S * 0.22, S * 0.16, (b - HIT) / 0.42, BEATS[3].word, BEATS[3].col); }
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
