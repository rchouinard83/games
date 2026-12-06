// "Bubble Break": match three, a bank shot, a chain pop, then a goo bomb blasts the middle of the wall.
// Every trapped alien that gets freed drops to the floor and bounces happily.
(() => {
  const TAU = Math.PI * 2;
  const LAYOUT = ["BMGPBMGPB", "GPBMGPBMG", "MBPGMBGPM", "GMBPGBPMB", "PP.BB..GG"];
  const COL = { P: "#ff8bd0", G: "#ffd25d", B: "#4fd1ff", M: "#5dff9b" };
  const TRAPPED = { "1,4": "blip", "8,4": "jelly", "4,4": "runner", "3,2": "goo", "5,3": "chonk" };
  const SHOTS = [
    { land: [2, 4], col: "P", pops: [[0, 4], [1, 4]], word: "POP!" },
    { land: [6, 4], col: "G", pops: [[7, 4], [8, 4]], bank: true, word: "BANK!" },
    { land: [5, 4], col: "B", pops: [[3, 4], [4, 4]], word: "CHAIN!" },
    { land: [4, 4], bomb: true, word: "BOOM!" },
  ];
  const intro = arcadeIntro({
    bg: "#0a0a20",
    title: ["ALIEN", "POP"], titleScale: [0.78, 1.15],
    titleColors: [["#fff6c8", "#ffd25d"], ["#ffe6f4", "#ff8bd0"]],
    beats: [
      { label: "MATCH THREE", ribbon: "#d9559f" }, { label: "BANK SHOT", ribbon: "#d69a1c" },
      { label: "CHAIN POP", ribbon: "#2a9fd6" }, { label: "GOO BOMB!", ribbon: "#2fbf6b" },
    ],
    barColors: ["#ff8bd0", "#ffd25d", "#4fd1ff", "#5dff9b"], runner: "jelly",
    finale: { word: "ALL FREE!", col: "#ff8bd0" },
    tips: ["Drag anywhere to aim, let go to fire.", "Join 3 or more of one colour to pop them.", "Bounce shots off the side walls.",
      "Anything left hanging falls.", "Fill the power ring for your alien's special bubble."],
    sounds: {
      shoot: () => { tone(500, 0.12, "triangle", 0.035, 1.8, 0); },
      hit: () => { [900, 1300, 1700].forEach((f, i) => tone(f, 0.08, "sine", 0.05, 0, i * 0.05)); },
      boom: () => { if (typeof boomSound === "function") boomSound(); tone(120, 0.35, "sawtooth", 0.05, 0.35, 0); },
    },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, slide, delay),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; save(); if (!on && typeof keepAlive !== "undefined" && keepAlive) keepAlive.pause(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = SAVE.sound ? "🔊 Sound: On" : "🔇 Sound: Off"; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      K.sky(c, W, H, t, ["#0a0a20", "#16163f", "#0a0a20"], 40);
      const br = Math.min(R.w / 19, R.h / (5 * 1.75 + 3.4)), gx0 = W / 2 - 9.5 * br, gx1 = W / 2 + 9.5 * br, gy0 = R.y0 + br;
      const at = (col, r) => [gx0 + br + col * 2 * br + (r % 2) * br, gy0 + r * 1.75 * br];
      const floorY = R.y1 - br * 0.3, launcher = [W / 2, R.y1 - br * 1.3];
      c.fillStyle = "rgba(20,20,54,0.85)"; c.beginPath(); c.roundRect(gx0 - br * 0.3, R.y0 - br * 0.2, gx1 - gx0 + br * 0.6, R.h + br * 0.2, br * 0.6); c.fill();
      c.strokeStyle = "#4a4a96"; c.lineWidth = 2; c.stroke();
      // when does each cell pop? (Infinity = never during the intro)
      const hitT = i => (i + HIT) * BEAT, [bx, by] = at(4, 4), popT = {};
      SHOTS.forEach((s, i) => { if (!s.bomb) [...s.pops, s.land].forEach(([col, r]) => { popT[col + "," + r] = hitT(i); }); });
      LAYOUT.forEach((row, r) => [...row].forEach((ch, col) => {
        const k = col + "," + r, [x, y] = at(col, r);
        if (ch !== "." && popT[k] === undefined && Math.hypot(x - bx, y - by) <= br * 4.3) popT[k] = hitT(3);
      }));
      const bubble = (x, y, col, s = 1) => {
        const r = br * 0.94 * s, g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
        g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, col); g.addColorStop(1, K.shade(col, -0.45));
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.lineWidth = Math.max(1, br * 0.08); c.strokeStyle = K.INK; c.stroke();
      };
      const freed = [];
      LAYOUT.forEach((row, r) => [...row].forEach((ch, col) => {
        if (ch === ".") return;
        const k = col + "," + r, [x, y] = at(col, r), tp = popT[k] ?? Infinity, who = TRAPPED[k];
        if (t < tp) {
          bubble(x, y, COL[ch]);
          if (who) { c.save(); c.beginPath(); c.arc(x, y, br * 0.8, 0, TAU); c.clip(); CHARS.draw(c, who, x, y + br * 0.15, br * 0.45, t + col, 0, Math.sin(t * 5 + col) * 0.15); c.restore(); }
        } else {
          const k2 = (t - tp) / 0.3;
          if (k2 < 1) { c.globalAlpha = 1 - k2; c.strokeStyle = COL[ch]; c.lineWidth = 2; c.beginPath(); c.arc(x, y, br * (0.9 + k2 * 0.8), 0, TAU); c.stroke(); c.globalAlpha = 1; }
          if (who) freed.push({ who, x, y, tp, col });
        }
      }));
      // freed aliens drop to the floor and bounce
      freed.forEach(f => {
        const k = K.clamp((t - f.tp) / 0.55), y = K.lerp(f.y, floorY - br * 0.6, K.easeOutBounce(k));
        CHARS.draw(c, f.who, f.x, y, br * 0.55, t * 1.4 + f.col, k >= 1 ? Math.abs(Math.sin(t * 7 + f.col)) * br * 0.5 : 0);
      });
      // the shot: straight, or off the right wall for the bank shot
      const shot = SHOTS[lv], [lx, ly] = at(...shot.land);
      const pts = shot.bank ? [launcher, [gx1 - br, K.lerp(launcher[1], ly, 0.5)], [lx, ly]] : [launcher, [lx, ly]];
      const aim = Math.atan2(pts[1][1] - launcher[1], pts[1][0] - launcher[0]);
      const ball = (x, y) => {
        if (!shot.bomb) return bubble(x, y, COL[shot.col]);
        c.fillStyle = "#3c9a4a"; K.starPath(c, x, y, br * 1.05, 9, 0.75); c.fill(); c.lineWidth = 2; c.strokeStyle = K.INK; c.stroke();
        K.sparkle(c, x + br * 0.6, y - br * 0.8, br * (0.3 + 0.15 * Math.sin(t * 30)), "#ffd25d");
      };
      if (b >= 0.12 && b < HIT) {
        A.play("s" + lv, "shoot");
        const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = lens.reduce((a, v) => a + v, 0);
        let d = (b - 0.12) / (HIT - 0.12) * total, i = 0;
        while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
        const k = d / lens[i]; ball(K.lerp(pts[i][0], pts[i + 1][0], k), K.lerp(pts[i][1], pts[i + 1][1], k));
      }
      // the launcher, with the next shot loaded until it fires
      c.save(); c.translate(launcher[0], launcher[1]); c.rotate(aim + Math.PI / 2); c.fillStyle = "#c9d2ec"; c.strokeStyle = K.INK; c.lineWidth = 2;
      c.beginPath(); c.roundRect(-br * 0.35, -br * 2.2, br * 0.7, br * 1.6, br * 0.2); c.fill(); c.stroke(); c.restore();
      K.saucer(c, launcher[0], launcher[1], br * 1.5, t, "#ff8bd0", 0, "blip");
      if (b < 0.12) ball(launcher[0], launcher[1] - br * 1.6);
      if (b >= HIT) {
        A.play("h" + lv, shot.bomb ? "boom" : "hit");
        K.burst(c, lx, ly, br * (shot.bomb ? 3 : 2), (b - HIT) / 0.42, shot.word, shot.bomb ? "#5dff9b" : COL[shot.col]);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
