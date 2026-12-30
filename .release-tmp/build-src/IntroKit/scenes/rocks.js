// "Rock Field Tour": the saucer swings round and blasts a rock in each world (Oort ice, Jupiter, Mars), then an Earth hunter.
(() => {
  const TAU = Math.PI * 2;
  const hash = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const WORLDS = [
    { col: "#9fe8ff", sky: ["#03060f", "#0a1a33", "#03060f"], planet: ["#cdeeff", "#2a5f9e"], word: "CRACK!" },
    { col: "#ffc27a", sky: ["#0d0610", "#2a1430", "#0d0610"], planet: ["#f6cc9d", "#874265"], spot: true, word: "SPLIT!" },
    { col: "#ff9a7a", sky: ["#0f0505", "#2e0d0d", "#0f0505"], planet: ["#ff9276", "#70283d"], word: "SMASH!" },
    { col: "#b8f5d0", sky: ["#03070f", "#0b1d3a", "#03070f"], planet: ["#92efb3", "#2552a0"], word: "GOTCHA!" },
  ];
  const AIM = [-0.55, 3.55, 0.65, 2.45];
  function rockPath(c, x, y, r, seed, rot) {
    c.beginPath();
    for (let k = 0; k < 11; k++) { const a = rot + k / 11 * TAU, rr = r * (0.72 + 0.28 * hash(seed * 17 + k)); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath();
  }
  const intro = arcadeIntro({
    bg: "#03060f",
    title: ["ALIEN", "ROCKS"],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e2f7ff", "#4fd1ff"]],
    beats: [
      { label: "OORT ICE", ribbon: "#2a9fd6" }, { label: "JUPITER", ribbon: "#d97a1c" },
      { label: "MARS", ribbon: "#c9402f" }, { label: "EARTH", ribbon: "#2fbf6b" },
    ],
    barColors: ["#9fe8ff", "#ffc27a", "#ff9a7a", "#b8f5d0"], runner: "blip",
    finale: { word: "CLEAR!", col: "#4fd1ff" },
    tips: ["Left half: drag your thumb like a joystick.", "Right half: hold to fire where you're pointing.", "Big rocks split into smaller ones.",
      "Hold SHIELD to bounce rocks and shots.", "Space has no brakes: you drift!"],
    sounds: {
      shoot: () => { tone(1300, 0.09, "square", 0.025, 0.4, 0); },
      hit: () => { if (typeof boomSound === "function") boomSound(2); tone(160, 0.3, "sawtooth", 0.05, 0.35, 0); },
    },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, slide, delay),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; save(); if (!on && typeof keepAlive !== "undefined" && keepAlive) keepAlive.pause(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = SAVE.sound ? "🔊 Sound: On" : "🔇 Sound: Off"; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, Wd = WORLDS[lv];
      K.sky(c, W, H, t, Wd.sky, 70);
      // this world's planet hangs in the corner
      const pr = R.h * 0.34, pX = W - Math.max(pr * 0.55, W * 0.1), pY = R.y0 + R.h * 0.05;
      const pg = c.createRadialGradient(pX - pr * 0.3, pY - pr * 0.35, pr * 0.1, pX, pY, pr); pg.addColorStop(0, Wd.planet[0]); pg.addColorStop(1, Wd.planet[1]);
      c.globalAlpha = 0.55; c.fillStyle = pg; c.beginPath(); c.arc(pX, pY, pr, 0, TAU); c.fill();
      if (Wd.spot) { c.fillStyle = "#c2453f"; c.beginPath(); c.ellipse(pX - pr * 0.2, pY + pr * 0.25, pr * 0.24, pr * 0.13, 0.1, 0, TAU); c.fill(); }
      c.globalAlpha = 1;
      // drifting background rocks that wrap round the screen
      for (let i = 0; i < 8; i++) {
        const r = R.h * (0.03 + 0.03 * hash(i)), span = W + 4 * r, dir = hash(i + 8) < 0.5 ? -1 : 1;
        const x = ((hash(i + 3) * span + t * (20 + 30 * hash(i + 5)) * dir) % span + span) % span - 2 * r, y = R.y0 - R.h * 0.1 + hash(i + 11) * R.h * 1.2;
        c.globalAlpha = 0.35; c.strokeStyle = Wd.col; c.lineWidth = 1.5; rockPath(c, x, y, r, i + 20, t * 0.3 * dir); c.stroke(); c.globalAlpha = 1;
      }
      const sx = R.cx, sy = R.cy + R.h * 0.05, D = Math.min(R.h * 0.42, R.w * 0.36), rr = R.h * 0.11;
      const tgt = i => [sx + Math.cos(AIM[i]) * D * 1.25 * (i === lv ? 1 - 0.1 * Math.min(b, HIT) : 1), sy + Math.sin(AIM[i]) * D * 0.75];
      const [tx, ty] = tgt(lv), want = Math.atan2(ty - sy, tx - sx);
      const [qx, qy] = lv > 0 ? tgt(lv - 1) : [sx, sy - 1], prev = Math.atan2(qy - sy, qx - sx);
      let d = want - prev; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
      const aim = prev + d * K.easeOutBack(K.clamp(b / 0.3));
      if (b < HIT) {
        if (lv < 3) {
          c.save(); c.fillStyle = "rgba(10,14,30,0.85)"; rockPath(c, tx, ty, rr, lv + 1, t * 0.5); c.fill();
          c.lineWidth = Math.max(2, rr * 0.07); c.strokeStyle = Wd.col; c.shadowColor = Wd.col; c.shadowBlur = rr * 0.4; c.stroke(); c.restore();
        } else {
          c.save(); c.shadowColor = "#ff5d7a"; c.shadowBlur = rr * 0.5;
          K.saucer(c, tx, ty + Math.sin(t * 5) * rr * 0.1, rr * 0.85, t, "#ff5d7a", Math.sin(t * 3) * 0.2, "runner"); c.restore();
          for (let k = 0; k < 3; k++) { const an = t * 4 + k * 2.1; K.sparkle(c, tx + Math.cos(an) * rr * 1.1, ty + Math.sin(an) * rr * 0.5, rr * 0.12, "#ff5d7a"); }
        }
      } else {
        const kk = (b - HIT) / (1 - HIT);
        if (lv < 3) for (let f = 0; f < 3; f++) {
          const a = aim + (f - 1) * 1.15, fx = tx + Math.cos(a) * rr * 2.4 * kk, fy = ty + Math.sin(a) * rr * 2.4 * kk;
          c.globalAlpha = 1 - kk * 0.7; c.lineWidth = 2; c.strokeStyle = Wd.col; rockPath(c, fx, fy, rr * 0.45, lv * 5 + f + 3, t * 2 + f); c.stroke(); c.globalAlpha = 1;
        }
        for (let p = 0; p < 12; p++) { const a = p / 12 * TAU + lv, dd = rr * (0.5 + 2.6 * kk * (0.6 + 0.4 * hash(p + lv * 12))); c.globalAlpha = 1 - kk; c.fillStyle = p % 2 ? "#ffffff" : Wd.col; c.fillRect(tx + Math.cos(a) * dd, ty + Math.sin(a) * dd, 3, 3); }
        c.globalAlpha = 1;
        A.play("h" + lv, "hit");
        K.burst(c, tx, ty, rr * 1.2, kk * 0.95, Wd.word, lv === 3 ? "#ff5d7a" : Wd.col);
      }
      // three quick bolts; the last one lands on the beat
      const gun = R.h * 0.13;
      for (let q = 0; q < 3; q++) {
        const s0 = HIT - 0.22 - (2 - q) * 0.08, k = (b - s0) / 0.22;
        if (k < 0 || k >= 1) continue;
        A.play("s" + lv + q, "shoot");
        const gx = sx + Math.cos(aim) * gun, gy = sy + Math.sin(aim) * gun, bx = K.lerp(gx, tx, k), by = K.lerp(gy, ty, k);
        c.save(); c.strokeStyle = "#ffffff"; c.shadowColor = "#4fd1ff"; c.shadowBlur = 10; c.lineWidth = 3; c.lineCap = "round";
        c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - Math.cos(aim) * gun * 0.5, by - Math.sin(aim) * gun * 0.5); c.stroke(); c.restore();
      }
      const bob = Math.sin(t * 2) * R.h * 0.015;
      c.save(); c.translate(sx, sy + bob); c.rotate(aim); c.fillStyle = "#c9d2ec"; c.strokeStyle = K.INK; c.lineWidth = 2;
      c.beginPath(); c.roundRect(gun * 0.4, -gun * 0.1, gun * 0.65, gun * 0.2, gun * 0.08); c.fill(); c.stroke(); c.restore();
      c.save(); c.shadowColor = "#4fd1ff"; c.shadowBlur = R.h * 0.05; K.saucer(c, sx, sy + bob, R.h * 0.13, t, "#4fd1ff", 0, "blip"); c.restore();
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
