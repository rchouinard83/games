// "Rally Spin!": a buggy tears around a top-down rally loop — drift the hairpin, boost through the
// ice-slick stretch, side-step crates, snatch the cargo drop, then take the flag on the final lap.
// Uses the game's ROVERS art colours; the track is drawn from GLACIER-style geometry. From t only.
(() => {
  const TAU = Math.PI * 2;
  let AC = null; // private audio context (the game itself is silent)
  function tone(f, dur, type = "sine", vol = 0.08, slideTo = 0, delay = 0) {
    if (!AC || AC.state !== "running") return;
    const s = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, s); if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slideTo), s + dur);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(g).connect(AC.destination); o.start(s); o.stop(s + dur + 0.05);
  }
  // glacier-loop palette (the game's defaults for the home circuit)
  const SKY = ["#101b37", "#476c87", "#305269", "#173349"], HILLS = ["#668da3", "#456b85", "#34566e"], ROAD = "#3c4a5c", EDGE = "#8fb8d6";
  const BEATS = [
    { label: "WARM UP LAP", ribbon: "#4f8fd6", word: "DRIVE!", col: "#65f3b7" },
    { label: "HAIRPIN", ribbon: "#b93156", word: "DRIFT!", col: "#ff8bd0" },
    { label: "ICE SLICKS", ribbon: "#3f8fa8", word: "SLIDE!", col: "#82ddff" },
    { label: "CARGO RUN", ribbon: "#c79a1c", word: "GRAB!", col: "#ffd25d" },
    { label: "FINAL LAP", ribbon: "#2fae6b", word: "WINNER!", col: "#5dff9b" },
  ];
  const intro = arcadeIntro({
    bg: "#101b37",
    title: ["ALIEN", "RALLY"],
    titleScale: [0.66, 0.86],
    titleColors: [["#eafff5", "#65f3b7"], ["#e2f2ff", "#7bbdff"]],
    beats: BEATS.slice(1),
    barColors: ["#ff8bd0", "#82ddff", "#ffd25d", "#5dff9b"], runner: "blip",
    finale: { word: "RALLY!", col: "#65f3b7" },
    tips: ["Steer with the wheel or ← / → — brake into the corners.", "Grab boost pads for extra speed.",
      "Dodge crates and ice slicks; they cost hull and grip.", "Collect the crossing cargo drops.",
      "Two laps. Beat your best time on each circuit."],
    // the game itself is silent; the intro keeps a tiny private context for its beeps
    sounds: {
      boost: () => { tone(280, 0.3, "sawtooth", 0.08, 3, 0); },
      grab: () => { tone(660, 0.09, "square", 0.09); tone(990, 0.12, "square", 0.08, 0, 0.07); },
      skid: () => tone(160, 0.5, "sawtooth", 0.04, 0.6, 0),
    },
    beep: (f, d, type, v, delay = 0) => tone(f, d, type, v, 0, delay),
    soundOn: () => { try { return !!AC && AC.state === "running"; } catch { return false; } },
    toggleSound: () => { /* no persisted setting in this game */ },
    unlock: () => { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch { /* no audio */ } },
    refreshMenu: () => { /* no sound control in the menu */ },
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      const S = Math.min(R.w, R.h);
      // sky + hills backdrop like the game's perspective view
      const g = c.createLinearGradient(0, 0, 0, H);
      [0, 0.32, 0.35, 1].forEach((s2, i) => g.addColorStop(s2, SKY[i]));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 30; i++) { c.globalAlpha = 0.3 + 0.4 * Math.abs(Math.sin(t * 2 + i)); c.fillStyle = "#d3eef9"; c.fillRect(K.hash(i) * W, K.hash(i + 9) * H * 0.28, i % 7 === 0 ? 2 : 1, 1); }
      c.globalAlpha = 1;
      const mx = W * 0.78, my = H * 0.14, mr = H * 0.06;
      const mg = c.createRadialGradient(mx - mr * 0.36, my - mr * 0.32, 1, mx, my, mr);
      mg.addColorStop(0, "#f1fbff"); mg.addColorStop(1, "#789bc7");
      c.fillStyle = mg; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
      for (let layer = 0; layer < 3; layer++) {
        const horizon = R.y0 + R.h * (0.02 + layer * 0.06);
        c.fillStyle = HILLS[layer]; c.beginPath(); c.moveTo(0, horizon + S * 0.1);
        for (let i = 0; i <= 8; i++) c.lineTo(R.x0 + (i / 8) * R.w, horizon + Math.sin(i * 2.4 + layer * 5) * S * 0.035);
        c.lineTo(W, R.y1); c.lineTo(0, R.y1); c.fill();
      }
      // the rally loop, seen from a high chase angle: a wide flattened oval in the action band
      const tcx = R.cx, tcy = R.cy + S * 0.05, trx = R.w * 0.4, try_ = R.h * 0.34;
      const trackPt = a => [tcx + Math.cos(a) * trx, tcy + Math.sin(a) * try_];
      c.lineCap = "round";
      c.beginPath();
      for (let k = 0; k <= 48; k++) { const [x, y] = trackPt(k / 48 * TAU); k ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.closePath();
      c.strokeStyle = EDGE; c.lineWidth = S * 0.13; c.stroke();
      c.strokeStyle = ROAD; c.lineWidth = S * 0.1; c.stroke();
      c.setLineDash([S * 0.05, S * 0.05]); c.strokeStyle = "#dce8f2aa"; c.lineWidth = Math.max(2, S * 0.008);
      c.stroke(); c.setLineDash([]);
      // start/finish line at the top of the oval
      const [sfx, sfy] = trackPt(-Math.PI / 2);
      c.save(); c.translate(sfx, sfy);
      for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? "#0d1420" : "#f2f7fb"; c.fillRect(-S * 0.055 + k * S * 0.018, -S * 0.05, S * 0.018, S * 0.1); }
      c.restore();
      // beat props on the track ahead
      const aHead = -Math.PI / 2 + K.clamp(b) * TAU * 0.8; // where the car has reached
      const propA = aHead + 0.9;
      const drawProp = (ang, fn) => { const [x, y] = trackPt(ang); c.save(); c.translate(x, y); fn(); c.restore(); };
      if (b < HIT + 0.1) {
        if (lv === 0) drawProp(propA, () => { c.fillStyle = "#65f3b7"; c.beginPath(); c.moveTo(0, -S * 0.04); c.lineTo(S * 0.03, S * 0.02); c.lineTo(-S * 0.03, S * 0.02); c.fill(); }); // boost pad arrow
        if (lv === 1) for (const o of [-0.12, 0, 0.12]) drawProp(propA + o, () => { c.fillStyle = "#8a6640"; c.fillRect(-S * 0.02, -S * 0.02, S * 0.04, S * 0.04); }); // crates
        if (lv === 2) drawProp(propA, () => { c.fillStyle = "rgba(130,221,255,0.5)"; c.beginPath(); c.ellipse(0, 0, S * 0.05, S * 0.03, 0, 0, TAU); c.fill(); }); // ice slick
        if (lv === 3) drawProp(propA, () => { c.fillStyle = "#c9a06a"; c.fillRect(-S * 0.025, -S * 0.025, S * 0.05, S * 0.05); c.strokeStyle = "#7c5a30"; c.lineWidth = 2; c.strokeRect(-S * 0.025, -S * 0.025, S * 0.05, S * 0.05); c.beginPath(); c.moveTo(-S * 0.025, 0); c.lineTo(S * 0.025, 0); c.stroke(); }); // cargo crate
      }
      // the rover: races the oval, drifts wide on the hairpin, boosts on the final lap
      const drift = (lv === 1 && b > 0.35 && b < 0.8) ? Math.sin((b - 0.35) / 0.45 * Math.PI) * 0.5 : 0;
      const lap = lv === 3 ? 1.18 : 1;
      const aCar = -Math.PI / 2 + K.clamp(b) * TAU * 0.8 * lap - drift * 0.25;
      const [cx2, cy2] = trackPt(aCar);
      const [nx2, ny2] = trackPt(aCar + 0.05);
      const rover = ROVERS[0]; // Blip's Comet Buggy
      c.save(); c.translate(cx2, cy2); c.rotate(Math.atan2(ny2 - cy2, nx2 - cx2) + Math.PI / 2 + drift);
      // dust / boost trail
      if (lv === 3 || (lv === 0 && b > 0.5)) { c.fillStyle = "#65f3b766"; c.beginPath(); c.moveTo(-S * 0.02, S * 0.05); c.lineTo(0, S * (0.09 + 0.04 * Math.sin(t * 30))); c.lineTo(S * 0.02, S * 0.05); c.fill(); }
      if (drift > 0.2) { c.strokeStyle = "#ffffff66"; c.lineWidth = 2; c.beginPath(); c.arc(0, S * 0.06, S * 0.05, 0.4, 2.4); c.stroke(); }
      // the buggy, top-down: pod + wheels in the rover's colours
      const bw = S * 0.055, bl = S * 0.085;
      c.fillStyle = "#1a222e";
      for (const [wx, wy] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) { c.beginPath(); c.ellipse(wx * bw, wy * bl * 0.55, bw * 0.28, bl * 0.2, 0, 0, TAU); c.fill(); }
      c.fillStyle = rover.side; c.beginPath(); c.ellipse(0, 0, bw * 0.85, bl, 0, 0, TAU); c.fill();
      c.fillStyle = rover.light; c.beginPath(); c.ellipse(0, -bl * 0.35, bw * 0.6, bl * 0.45, 0, 0, TAU); c.fill();
      c.fillStyle = rover.trim; c.fillRect(-bw * 0.85, -bl * 0.1, bw * 1.7, bl * 0.16);
      c.fillStyle = rover.pod; c.beginPath(); c.ellipse(0, bl * 0.25, bw * 0.45, bl * 0.3, 0, 0, TAU); c.fill();
      c.restore();
      if (lv === 3 && b > 0.4 && b < 0.6) A.play("bo", "boost");
      if (lv === 1 && drift > 0.3) A.play("sk", "skid");
      if (b >= HIT) {
        A.play("h" + lv, lv === 3 ? "grab" : "boost");
        K.burst(c, cx2, cy2 - S * 0.16, S * 0.16, (b - HIT) / 0.42, BEATS[lv + 1].word, BEATS[lv + 1].col);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
