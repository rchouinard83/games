// "Rush Hour Hop": your alien hops lane by lane to the landing pad while the world changes each beat:
// dodge a car (Oort), ride a raft across the river (Jupiter), wait for the maglev to whoosh past (Mars),
// then hop over the tracks onto the pad (Earth). Every vehicle shows headlights in front and red lights behind.
(() => {
  const TAU = Math.PI * 2;
  const THEME = [ // safe strip, road, river, vehicle colours, platform colour
    { safe: "#3a4f78", road: "#1f2b45", river: "#1d4f7a", cars: ["#7fe8ff", "#b8c4ff"], raft: "#e6f6ff" },
    { safe: "#6a4a5a", road: "#3a2a3a", river: "#c9a27a", cars: ["#ffb84d", "#ff8bd0"], raft: "#ffffff" },
    { safe: "#7a4a3a", road: "#3a2220", river: "#ff6a2a", cars: ["#ffd25d", "#c9d2ec"], raft: "#7a5a4a" },
    { safe: "#3f7a4a", road: "#33363f", river: "#2a6ab0", cars: ["#ff5d7a", "#4fd1ff"], raft: "#c8744e" },
  ];
  // hops: [start time, row, x offset as a fraction of the width]
  const HOPS = [[0.25, 1], [0.5, 2], [0.75, 3], [1.5, 4], [2.2, 5], [3.9, 6], [4.26, 7]];
  const HOP = 0.18, RIDE_AT = 1.68, RAFT_V = 0.15, TRAIN_AT = 3.05, TRAIN_V = 3.2, TRAIN_LEN = 1.3;
  const intro = arcadeIntro({
    bg: "#070b16",
    title: ["ALIEN", "CROSSING"],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e8ffef", "#5dff9b"]],
    beats: [
      { label: "THE OORT GATE", ribbon: "#2a8fd6" }, { label: "JUPITER STORM", ribbon: "#d98a1c" },
      { label: "MARS", ribbon: "#c9402f" }, { label: "EARTH", ribbon: "#2fbf6b" },
    ],
    barColors: ["#7fe8ff", "#ffb84d", "#ff8f5d", "#5dff9b"], runner: "blip",
    finale: { word: "SAFE HOME!", col: "#5dff9b" },
    tips: ["Swipe to hop one tile. Tap = hop forward.", "Anything driving along a lane hurts.", "Ride the platforms over hazard rivers.",
      "Red lights flash before a super-fast one.", "Reach the landing pad at the top."],
    sounds: { hop: () => tone(520, 0.06, "square", 0.03, 1.5, 0), shoot: () => { tone(900, 0.4, "sawtooth", 0.03, 0.3, 0); } },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, slide, delay),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; save(); if (!on && keepAlive) keepAlive.pause(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = SAVE.sound ? "🔊 Sound: On" : "🔇 Sound: Off"; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, th = THEME[lv];
      c.fillStyle = "#070b16"; c.fillRect(0, 0, W, H);
      K.sky(c, W, H, t, ["#070b16", "#0c1430", "#070b16"], 30);
      const rows = 8, rh = R.h / rows, Y = r => R.y1 - (r + 0.5) * rh, cx = W / 2, U = R.w;
      // lanes, bottom to top: start, road →, road ←, safe, river, safe, maglev track, landing pad
      const kinds = ["safe", "road", "road", "safe", "river", "safe", "track", "pad"];
      kinds.forEach((kd, r) => {
        const y = Y(r) - rh / 2;
        c.fillStyle = kd === "road" || kd === "track" ? th.road : kd === "river" ? th.river : kd === "pad" ? "#14324a" : th.safe;
        c.fillRect(R.x0, y, R.w, rh + 1);
        if (kd === "road") { c.fillStyle = "rgba(255,255,255,0.35)"; for (let x = R.x0; x < R.x1; x += rh * 1.2) c.fillRect(x, y + rh - 2, rh * 0.6, 2); }
        if (kd === "track") { c.fillStyle = "#8a93a8"; c.fillRect(R.x0, y + rh * 0.3, R.w, 2); c.fillRect(R.x0, y + rh * 0.7, R.w, 2); }
        if (kd === "river") { c.fillStyle = "rgba(255,255,255,0.15)"; for (let k = 0; k < 8; k++) c.fillRect(R.x0 + ((K.hash(k) * R.w + t * 30) % R.w), y + K.hash(k + 9) * rh, rh * 0.5, 2); }
      });
      const [px, py] = [cx, Y(7)];
      c.strokeStyle = "#5dff9b"; c.lineWidth = 3; c.shadowColor = "#5dff9b"; c.shadowBlur = 10; c.beginPath(); c.ellipse(px, py, rh * 0.9, rh * 0.32, 0, 0, TAU); c.stroke(); c.shadowBlur = 0;
      c.save(); c.beginPath(); c.rect(R.x0, R.y0, R.w, R.h); c.clip();
      // a vehicle seen from above: body, windscreen at the front, headlights in front, red lights behind
      const car = (x, y, len, dir, col) => {
        const h = rh * 0.62;
        c.fillStyle = col; c.beginPath(); c.roundRect(x - len / 2, y - h / 2, len, h, h * 0.3); c.fill();
        c.fillStyle = "rgba(20,30,60,0.75)"; c.fillRect(x + dir * len * 0.12 - (dir > 0 ? 0 : len * 0.22), y - h * 0.32, len * 0.22, h * 0.64);
        c.fillStyle = "#fff7b0"; c.fillRect(x + dir * len / 2 - (dir > 0 ? 3 : 0), y - h * 0.38, 3, h * 0.2); c.fillRect(x + dir * len / 2 - (dir > 0 ? 3 : 0), y + h * 0.18, 3, h * 0.2);
        c.fillStyle = "rgba(255,240,170,0.25)"; c.beginPath(); c.moveTo(x + dir * len / 2, y - h * 0.3); c.lineTo(x + dir * (len / 2 + rh * 0.7), y - h * 0.55); c.lineTo(x + dir * (len / 2 + rh * 0.7), y + h * 0.55); c.lineTo(x + dir * len / 2, y + h * 0.3); c.fill();
        c.fillStyle = "#ff3b5c"; c.fillRect(x - dir * len / 2 - (dir > 0 ? 0 : 3), y - h * 0.38, 3, h * 0.2); c.fillRect(x - dir * len / 2 - (dir > 0 ? 0 : 3), y + h * 0.18, 3, h * 0.2);
      };
      const lane = (r, v, passAt, len, col) => { // two vehicles per lane; one crosses the middle at passAt
        const span = R.w + len * 2;
        for (let i = 0; i < 2; i++) { let x = cx + v * U * (t - passAt) + i * span / 2; x = ((x - (R.x0 - len)) % span + span) % span + R.x0 - len; car(x, Y(r), len, Math.sign(v), col); }
      };
      lane(1, 0.5, HIT * K.BEAT + 0.04, U * 0.13, th.cars[0]);
      lane(2, -0.6, 1.0, U * 0.16, th.cars[1]);
      // river rafts drift right; one is under the middle when we land on it
      const raftLen = U * 0.24, raftSpan = R.w + raftLen * 2;
      const raftX = i => { const x = cx + RAFT_V * U * (t - RIDE_AT) + i * raftSpan / 2; return ((x - (R.x0 - raftLen)) % raftSpan + raftSpan) % raftSpan + R.x0 - raftLen; };
      for (let i = 0; i < 2; i++) { const x = raftX(i); c.fillStyle = th.raft; c.beginPath(); c.roundRect(x - raftLen / 2, Y(4) - rh * 0.34, raftLen, rh * 0.68, rh * 0.25); c.fill(); c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 2; c.stroke(); }
      // maglev: warning lights, then a very long, very fast train
      const warn = t > 2.55 && t < TRAIN_AT + TRAIN_LEN / TRAIN_V + 0.1;
      for (const sx of [R.x0 + rh * 0.3, R.x1 - rh * 0.3]) { c.fillStyle = warn && Math.floor(t * 8) % 2 ? "#ff3b5c" : "#4a2030"; c.beginPath(); c.arc(sx, Y(6), rh * 0.18, 0, TAU); c.fill(); }
      const front = cx - TRAIN_V * U * (t - TRAIN_AT);
      if (front < R.x1 + U && front + TRAIN_LEN * U > R.x0 - U * 0.1) {
        const len = TRAIN_LEN * U, h = rh * 0.7, y = Y(6);
        c.fillStyle = "#e6ecff"; c.beginPath(); c.roundRect(front, y - h / 2, len, h, [h / 2, 4, 4, h / 2]); c.fill();
        c.fillStyle = "#4fd1ff"; c.fillRect(front + h * 0.4, y - h * 0.08, len - h * 0.4, h * 0.16);
        c.fillStyle = "#fff7b0"; c.fillRect(front + 1, y - h * 0.2, 3, h * 0.4);
        c.fillStyle = "#ff3b5c"; c.fillRect(front + len - 4, y - h * 0.25, 3, h * 0.5);
        c.fillStyle = "rgba(200,240,255,0.2)"; c.fillRect(front + len, y - h * 0.3, U * 0.3, h * 0.6);
      }
      c.restore();
      // our alien: hops between rows, rides the raft, lands on the pad
      let row = 0, x = cx, hopK = 0;
      for (const [ts, r] of HOPS) if (t >= ts) { row = r; hopK = K.clamp((t - ts) / HOP); }
      const last = HOPS.filter(([ts]) => t >= ts).pop();
      const prevRow = last ? (HOPS[HOPS.indexOf(last) - 1]?.[1] ?? 0) : 0;
      const rideEnd = HOPS[4][0], drift = RAFT_V * U * (Math.min(t, rideEnd) - RIDE_AT);
      if (t >= RIDE_AT) x = cx + Math.max(0, drift);
      if (t >= HOPS[5][0]) x = K.lerp(cx + RAFT_V * U * (rideEnd - RIDE_AT), cx, K.clamp((t - HOPS[5][0]) / 0.5));
      const y = last ? K.lerp(Y(prevRow), Y(row), hopK) - Math.sin(Math.PI * hopK) * rh * 0.5 : Y(0);
      HOPS.forEach(([ts], i) => { if (t >= ts) A.play("hop" + i, "hop"); });
      if (t > TRAIN_AT - 0.1) A.play("train", "shoot");
      CHARS.draw(c, (typeof SAVE !== "undefined" && SAVE.char) || "blip", x, y + rh * 0.1, rh * 0.36, t, 0, 0);
      if (b >= HIT) {
        A.play("h" + lv, "hit");
        const spots = [[cx + U * 0.12, Y(1)], [x, Y(4)], [cx, Y(6)], [px, py]];
        K.burst(c, spots[lv][0], spots[lv][1] - rh * 1.3, rh * 1.2, (b - HIT) / 0.42, ["DODGE!", "RIDE!", "WHOOSH!", "LANDED!"][lv], ["#7fe8ff", "#ffb84d", "#ff8f5d", "#5dff9b"][lv]);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
