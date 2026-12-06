// "Course Tour": one putt per world, each sunk on the beat: a long slide over Oort ice, a curve round a Jupiter
// gravity well, a bank shot past a Mars sand trap, and an Earth windmill hole in one.
(() => {
  const TAU = Math.PI * 2;
  const GREEN = ["#4fae9a", "#8f7fc9", "#c47a55", "#47b05a"], EDGE = ["#2c6f73", "#54457e", "#7a3f2a", "#2a6b35"], FLAG = ["#7fe8ff", "#ffb84d", "#ff8f5d", "#5dff9b"];
  const bez = (p0, c1, p1, k) => [(1 - k) ** 2 * p0[0] + 2 * (1 - k) * k * c1[0] + k * k * p1[0], (1 - k) ** 2 * p0[1] + 2 * (1 - k) * k * c1[1] + k * k * p1[1]];
  const line = pts => k => { // walk a polyline by distance
    const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = lens.reduce((a, b) => a + b, 0);
    let d = k * tot, i = 0; while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
    const q = lens[i] ? d / lens[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q];
  };
  const HOLES = [
    { tee: [0.1, 0.55], cup: [0.88, 0.45], path: k => line([[0.1, 0.55], [0.88, 0.45]])(k), word: "SUNK!" },
    { tee: [0.1, 0.78], cup: [0.88, 0.72], path: k => bez([0.1, 0.78], [0.5, 0.0], [0.88, 0.72], k), well: [0.5, 0.3], word: "SUNK!" },
    { tee: [0.1, 0.8], cup: [0.88, 0.78], path: line([[0.1, 0.8], [0.5, 0.12], [0.88, 0.78]]), bumper: [0.5, 0.08], sand: [0.5, 0.78], word: "SUNK!" },
    { tee: [0.1, 0.5], cup: [0.9, 0.5], path: k => line([[0.1, 0.5], [0.9, 0.5]])(k), mill: [0.5, 0.5], word: "HOLE IN ONE!" },
  ];
  const ROLL = [0.16, 0.55]; // the putt leaves at 0.16 of the beat and drops in on the beat
  const intro = arcadeIntro({
    bg: "#0b1736",
    title: ["ALIEN", "PUTT"], titleScale: [0.78, 1.1],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e8f4ff", "#7fb8ff"]],
    beats: [
      { label: "OORT ICE", ribbon: "#2a8fd6" }, { label: "JUPITER WELLS", ribbon: "#8a5fd6" },
      { label: "MARS BANK SHOT", ribbon: "#c9552f" }, { label: "EARTH WINDMILL", ribbon: "#2fbf6b" },
    ],
    barColors: ["#7fe8ff", "#b06bff", "#ff8f5d", "#5dff9b"], runner: "blip",
    finale: { word: "UNDER PAR!", col: "#7fb8ff" },
    tips: ["Pull back anywhere on the course, let go to putt.", "Longer pull = harder putt.", "Par or better = three stars.",
      "Sand slows · arrows push · portals warp.", "Time your putt through the windmill gap."],
    sounds: { shoot: () => { tone(900, 0.05, "square", 0.04, 0.5, 0); }, hit: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.12, "triangle", 0.05, 0, i * 0.06)); } },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, slide, delay),
    soundOn: () => !!AC && AC.state === "running",
    unlock: () => audio(),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT, hole = HOLES[lv];
      K.sky(c, W, H, t, ["#0b1736", "#13254d", "#0b1736"], 50);
      const gw = Math.min(R.w, R.h * 1.9), gh = R.h * 0.92, gx = W / 2 - gw / 2, gy = R.y0 + R.h * 0.04;
      const P = ([u, v]) => [gx + u * gw, gy + v * gh], S = gh;
      c.fillStyle = EDGE[lv]; c.beginPath(); c.roundRect(gx - S * 0.04, gy - S * 0.04, gw + S * 0.08, gh + S * 0.08, S * 0.12); c.fill();
      const g = c.createLinearGradient(0, gy, 0, gy + gh); g.addColorStop(0, K.shade(GREEN[lv], 0.12)); g.addColorStop(1, K.shade(GREEN[lv], -0.12));
      c.fillStyle = g; c.beginPath(); c.roundRect(gx, gy, gw, gh, S * 0.1); c.fill();
      c.fillStyle = "rgba(255,255,255,0.05)"; for (let k = 0; k < 8; k++) c.fillRect(gx + k * gw / 8, gy, gw / 16, gh);
      // this hole's twist
      if (lv === 0) { const [ix, iy] = P([0.5, 0.5]); c.fillStyle = "rgba(230,250,255,0.55)"; c.beginPath(); c.ellipse(ix, iy, gw * 0.18, gh * 0.3, 0, 0, TAU); c.fill(); }
      if (hole.well) {
        const [wx, wy] = P(hole.well); c.setLineDash([4, 6]); c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 2; c.beginPath(); c.arc(wx, wy, S * 0.3, 0, TAU); c.stroke(); c.setLineDash([]);
        const wg = c.createRadialGradient(wx, wy, 0, wx, wy, S * 0.1); wg.addColorStop(0, "#000"); wg.addColorStop(0.6, "#2a0a4a"); wg.addColorStop(1, "rgba(120,60,200,0)");
        c.fillStyle = wg; c.beginPath(); c.arc(wx, wy, S * 0.1, 0, TAU); c.fill();
        for (let k = 0; k < 3; k++) { const a = -t * 3 + k * 2.1; K.sparkle(c, wx + Math.cos(a) * S * 0.13, wy + Math.sin(a) * S * 0.13, S * 0.02, "#d8b8ff"); }
      }
      if (hole.sand) { const [sx, sy] = P(hole.sand); c.fillStyle = "#e8c98a"; c.beginPath(); c.ellipse(sx, sy, gw * 0.13, gh * 0.16, 0.2, 0, TAU); c.fill(); }
      if (hole.bumper) { const [bx, by] = P(hole.bumper); c.fillStyle = "#b06bff"; c.beginPath(); c.roundRect(bx - gw * 0.07, by - S * 0.035, gw * 0.14, S * 0.07, S * 0.035); c.fill();
        if (b > 0.34 && b < 0.45) { c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); } }
      let millA = 0;
      if (hole.mill) { // timed so a gap lines up as the ball rolls through
        const pass = 3 * BEAT + (ROLL[0] + (ROLL[1] - ROLL[0]) * 0.29) * BEAT; millA = (t - pass) * 2.2 + Math.PI / 4;
      }
      // the cup and its flag (the flag lifts out as the ball drops in)
      const [cx, cy] = P(hole.cup), sunk = b >= HIT, cr = S * 0.05;
      c.fillStyle = "#0a0f1c"; c.beginPath(); c.ellipse(cx, cy, cr, cr * 0.8, 0, 0, TAU); c.fill();
      const lift = sunk ? K.clamp((b - HIT) / 0.2) * S * 0.12 : 0;
      c.strokeStyle = "#e6ecff"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy - lift); c.lineTo(cx, cy - S * 0.28 - lift); c.stroke();
      c.fillStyle = FLAG[lv]; c.beginPath(); c.moveTo(cx, cy - S * 0.28 - lift); c.lineTo(cx + S * 0.13, cy - S * 0.24 - lift + Math.sin(t * 6) * 2); c.lineTo(cx, cy - S * 0.19 - lift); c.fill();
      // ball
      const k = K.clamp((b - ROLL[0]) / (ROLL[1] - ROLL[0])), eased = 1 - (1 - k) * (1 - k);
      const [bx, by] = P(b < ROLL[0] ? hole.tee : hole.path(eased)), br = S * 0.035;
      if (!sunk) {
        c.fillStyle = "rgba(0,0,0,0.25)"; c.beginPath(); c.ellipse(bx + br * 0.3, by + br * 0.5, br, br * 0.5, 0, 0, TAU); c.fill();
        const bg = c.createRadialGradient(bx - br * 0.3, by - br * 0.3, br * 0.1, bx, by, br); bg.addColorStop(0, "#ffffff"); bg.addColorStop(1, "#b8c4e6");
        c.fillStyle = bg; c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill();
      }
      if (hole.mill) { // windmill on top of the ball's path
        const [mx, my] = P(hole.mill);
        c.fillStyle = "#c9d2ec"; c.fillRect(mx - S * 0.06, my - S * 0.06, S * 0.12, S * 0.12);
        c.save(); c.translate(mx, my); c.rotate(millA); c.fillStyle = "#ff5d7a";
        for (let q = 0; q < 4; q++) { c.rotate(Math.PI / 2); c.fillRect(S * 0.03, -S * 0.025, S * 0.26, S * 0.05); } c.restore();
        c.fillStyle = "#ffd25d"; c.beginPath(); c.arc(mx, my, S * 0.03, 0, TAU); c.fill();
      }
      // the golfer: pulls the putter back, then follows through
      const [tx, ty] = P(hole.tee), back = b < ROLL[0] ? b / ROLL[0] : Math.max(0, 1 - (b - ROLL[0]) / 0.06) * -0.4;
      const aimA = Math.atan2(P(hole.path(0.05))[1] - ty, P(hole.path(0.05))[0] - tx);
      if (b < ROLL[0]) { c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx - Math.cos(aimA) * S * 0.25 * back, ty - Math.sin(aimA) * S * 0.25 * back); c.stroke(); c.setLineDash([]); }
      if (b >= ROLL[0]) A.play("s" + lv, "shoot");
      const gxp = tx - S * 0.12, gyp = ty - S * 0.02;
      c.strokeStyle = "#e6ecff"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(gxp + S * 0.04, gyp - S * 0.06); c.lineTo(tx - Math.cos(aimA) * S * 0.08 * (back + 0.3), ty + S * 0.01); c.stroke();
      CHARS.draw(c, ["blip", "jelly", "runner", "goo"][lv], gxp, gyp, S * 0.09, t, sunk ? Math.abs(Math.sin(t * 9)) * S * 0.06 : 0);
      if (sunk) {
        A.play("h" + lv, "hit");
        K.burst(c, cx, cy - S * 0.4, S * 0.2, (b - HIT) / 0.42, hole.word, FLAG[lv]);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
