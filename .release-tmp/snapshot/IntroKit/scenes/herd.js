// "Herd Rescue": the herd drops from the hatch and follows its leader: a Basher tunnels through a wall, a Builder
// bridges the lava, a Digger digs down through the rock, and the rescue saucer beams everyone up.
// Uses the game's own alienArt and saucerArt.
(() => {
  const TAU = Math.PI * 2;
  const intro = arcadeIntro({
    bg: "#0b1837",
    title: ["ALIEN", "HERD"], titleScale: [0.78, 1.1],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e8ffef", "#5dff9b"]],
    beats: [
      { label: "BASHER", ribbon: "#d6a21c" }, { label: "BUILDER", ribbon: "#2a8fd6" },
      { label: "DIGGER", ribbon: "#c9862f" }, { label: "BEAM THEM UP", ribbon: "#2fbf6b" },
    ],
    barColors: ["#ffd25d", "#4fd1ff", "#5dff9b"], runner: "runner",
    finale: { word: "HERD SAVED!", col: "#5dff9b" },
    tips: ["Aliens walk on their own and turn at walls.", "Tap a job, then tap an alien.", "Digger digs down. Basher tunnels sideways.",
      "Builder makes stairs over gaps. Blocker turns everyone back.", "Walk them into the rescue beam."],
    beep: (f, d, type, v, delay = 0, slide = 0) => {
      if (!AC || !soundOn) return;
      const t0 = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + d);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + d + 0.05);
    },
    soundOn: () => soundOn && !!AC && AC.state === "running",
    toggleSound: on => { soundOn = on; try { localStorage.setItem("alienHerd.sound", on ? "1" : "0"); } catch (e) {} },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = soundOn ? "🔊 Sound: On" : "🔇 Sound: Off"; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT, hitT = i => (i + HIT) * BEAT;
      K.sky(c, W, H, t, ["#0b1837", "#253d63", "#0b1837"], 40);
      const X = u => R.x0 + u * R.w, yu = R.y0 + R.h * 0.5, yl = R.y0 + R.h * 0.9, k = R.h * 0.0085;
      const ROCK = "#71728a", ROCK2 = "#4d5070", CAVE = "#0e1c3a";
      const rock = (x0, y0, x1, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, ROCK); g.addColorStop(1, ROCK2); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
      // terrain: left shelf, lava gap, a rock block to dig through, the low ground with the rescue saucer
      rock(X(0), yu, X(0.4), R.y1 + R.h * 0.05); rock(X(0.4), yl, X(1), R.y1 + R.h * 0.05); rock(X(0.52), yu, X(0.8), yl);
      const lg = c.createLinearGradient(0, yu + R.h * 0.15, 0, yl); lg.addColorStop(0, "#ffcf5d"); lg.addColorStop(1, "#ff4a1a");
      c.save(); c.shadowColor = "#ff6a2a"; c.shadowBlur = 14; c.fillStyle = lg; c.beginPath(); c.moveTo(X(0.4), yu + R.h * 0.2);
      for (let u = 0.4; u <= 0.52; u += 0.02) c.lineTo(X(u), yu + R.h * 0.2 + Math.sin(u * 60 + t * 3) * 2);
      c.lineTo(X(0.52), yl); c.lineTo(X(0.4), yl); c.closePath(); c.fill(); c.restore();
      // the wall the Basher tunnels through
      const wallP = K.clamp((t - 0.4) / (hitT(0) - 0.4)), wx0 = X(0.22), wx1 = X(0.27), wh = R.h * 0.3, th = R.h * 0.13;
      rock(wx0, yu - wh, wx1, yu);
      if (wallP > 0) { c.fillStyle = CAVE; c.beginPath(); c.roundRect(wx0, yu - th, (wx1 - wx0) * wallP, th, th * 0.4); c.fill(); }
      // the Builder's bridge
      const brP = K.clamp((t - 1.4) / (hitT(1) - 1.4)), bw = X(0.52) - X(0.4), brick = bw / 6;
      for (let i = 0; i < Math.floor(brP * 6 + 1e-6); i++) { c.fillStyle = i % 2 ? "#c8744e" : "#b0603c"; c.fillRect(X(0.4) + i * brick, yu - R.h * 0.025, brick + 1, R.h * 0.03); }
      // the Digger's shaft
      const dgP = K.clamp((t - 2.62) / (hitT(2) - 2.62)), sx = X(0.66), sw = R.w * 0.045;
      if (dgP > 0) { c.fillStyle = CAVE; c.fillRect(sx - sw / 2, yu - 1, sw, (yl - yu) * dgP + 1); }
      // hatch and the rescue saucer (its beam reaches the low ground)
      const hx = X(0.06), hy = R.y0 + R.h * 0.08;
      c.fillStyle = "#3a4568"; c.beginPath(); c.roundRect(hx - 12 * k, hy - 6 * k, 24 * k, 8 * k, 2 * k); c.fill();
      c.fillStyle = Math.floor(t * 4) % 2 ? "#5dff9b" : "#2f7a5c"; c.beginPath(); c.arc(hx, hy - 2 * k, 1.5 * k, 0, TAU); c.fill();
      const ex = X(0.92); saucerArt(c, ex / k, yl / k, k, t * 2);
      // the leader's route: [time, u, y, job]
      const KEYS = [[0, 0.06, hy, "fall"], [0.3, 0.06, yu, "walk"], [0.42, 0.205, yu, "bash"], [hitT(0), 0.27, yu, "walk"], [1.4, 0.4, yu, "build"],
        [hitT(1), 0.52, yu, "walk"], [2.62, 0.66, yu, "dig"], [hitT(2), 0.66, yl, "walk"], [4.25, 0.9, yl, "beam"]];
      const at = tt => {
        if (tt <= 0) return null;
        if (tt >= KEYS[KEYS.length - 1][0]) { const up = tt - KEYS[KEYS.length - 1][0]; return up > 0.5 ? null : { u: 0.9, y: yl - up * R.h * 0.5, job: "beam", up }; }
        let i = 0; while (KEYS[i + 1][0] <= tt) i++;
        const [t0, u0, y0, job] = KEYS[i], [t1, u1, y1] = KEYS[i + 1], q = (tt - t0) / (t1 - t0);
        return { u: K.lerp(u0, u1, q), y: job === "fall" ? K.lerp(y0, y1, q * q) : K.lerp(y0, y1, q), job };
      };
      for (let n = 3; n >= 0; n--) {
        const p = at(t - n * 0.45); if (!p) continue;
        let job = p.job;
        if (n > 0 && ["bash", "build", "dig"].includes(job)) job = job === "dig" ? "fall" : "walk"; // only the leader works
        const state = job === "beam" ? "fall" : job;
        c.save(); if (p.up) { c.globalAlpha = 1 - p.up / 0.5; }
        alienArt(c, X(p.u) / k, p.y / k, k, 1, state === "fall" && p.job === "fall" ? "fall" : state, t * 12 + n * 3, false); c.restore();
      }
      if (b >= HIT) {
        A.play("h" + lv, "hit");
        const spots = [[X(0.27), yu - th], [X(0.52), yu - R.h * 0.1], [sx, yl - R.h * 0.1], [ex, yl - R.h * 0.45]];
        K.burst(c, spots[lv][0], spots[lv][1] - R.h * 0.12, R.h * 0.14, (b - HIT) / 0.42, ["BASH!", "BUILD!", "DIG!", "SAVED!"][lv], ["#ffd25d", "#4fd1ff", "#ffd25d", "#5dff9b"][lv]);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
