// "Word Hunt": the aliens find four words in a glowing grid: across, down, diagonal, then backwards.
(() => {
  const hash = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const COLS = 8, ROWS = 5, FILL = "QZXKVWJPHUFYDGCBLMTSRNAEIO";
  const WORDS = [
    { word: "ALIEN", cells: [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0]], col: "#8fe9dc", who: "blip", perch: [1, 0] },
    { word: "MOON", cells: [[1, 1], [1, 2], [1, 3], [1, 4]], col: "#ffd25d", who: "goo", perch: [0, 1] },
    { word: "STAR", cells: [[2, 1], [3, 2], [4, 3], [5, 4]], col: "#7ab8ff", who: "jelly", perch: [0.75, 0.9] },
    { word: "ORBIT", cells: [[6, 4], [5, 4], [4, 4], [3, 4], [2, 4]], col: "#ff8bd0", who: "runner", perch: [0, 1] },
  ];
  const GRID = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, col) => FILL[Math.floor(hash(r * 13 + col * 7 + 3) * FILL.length)]));
  WORDS.forEach(w => w.cells.forEach(([col, r], i) => { GRID[r][col] = w.word[i]; }));

  const intro = arcadeIntro({
    bg: "#090c24",
    title: ["ALIEN", "WORD SEARCH"], titleScale: [0.78, 0.92],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e8fffb", "#8fe9dc"]],
    beats: [
      { label: "ACROSS", ribbon: "#249a8c" }, { label: "DOWN", ribbon: "#d69a1c" },
      { label: "DIAGONAL", ribbon: "#4f86e0" }, { label: "BACKWARDS", ribbon: "#d9559f" },
    ],
    barColors: ["#8fe9dc", "#ffd25d", "#7ab8ff", "#ff8bd0"], runner: "blip",
    finale: { word: "FOUND 'EM!", col: "#8fe9dc" },
    tips: ["Drag across a word, or tap its first and last letter.", "Blip keeps it easy. Jelly adds diagonals.", "Runner hides words backwards.",
      "8 worlds and 120 levels of words.", "Hints cost a star, so look hard first."],
    sounds: { shoot: () => {} },
    beep: (f, d, type, v, delay = 0) => tone(f, d, type, v, delay),
    soundOn: () => SAVE.sound && !!actx && actx.state === "running",
    toggleSound: on => { SAVE.sound = on; persist(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = `Sound: ${SAVE.sound ? "On" : "Off"}`; b.setAttribute("aria-pressed", SAVE.sound); }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT;
      K.sky(c, W, H, t, ["#141436", "#10153d", "#090c24"]);
      const cell = Math.min(R.w / (COLS + 0.6), R.h / (ROWS + 0.9));
      const gw = cell * COLS, gh = cell * ROWS, gx = W / 2 - gw / 2, gy = R.y0 + cell * 0.2;
      const at = (col, r) => [gx + (col + 0.5) * cell, gy + (r + 0.5) * cell];
      c.save(); c.shadowColor = "#8fe9dc"; c.shadowBlur = cell * 0.6; c.fillStyle = "#0d1230";
      c.beginPath(); c.roundRect(gx - cell * 0.22, gy - cell * 0.22, gw + cell * 0.44, gh + cell * 0.44, cell * 0.35); c.fill(); c.restore();
      c.strokeStyle = "rgba(143,233,220,0.5)"; c.lineWidth = 2; c.stroke();
      // how far each word's highlighter has swept: 0 = not yet, 1 = found
      const k = WORDS.map((w, i) => i < lv || (i === lv && b >= HIT) ? 1 : i === lv && b >= 0.1 ? (b - 0.1) / (HIT - 0.1) : 0);
      WORDS.forEach((w, i) => {
        if (k[i] <= 0) return;
        const [ax, ay] = at(...w.cells[0]), [ex, ey] = at(...w.cells[w.cells.length - 1]);
        const len = Math.hypot(ex - ax, ey - ay) * k[i], r = cell * 0.4;
        c.save(); c.translate(ax, ay); c.rotate(Math.atan2(ey - ay, ex - ax));
        c.beginPath(); c.roundRect(-r, -r, len + 2 * r, 2 * r, r);
        c.globalAlpha = 0.26; c.fillStyle = w.col; c.fill(); c.globalAlpha = 1;
        c.lineWidth = Math.max(2, cell * 0.06); c.strokeStyle = w.col; c.shadowColor = w.col; c.shadowBlur = cell * 0.3; c.stroke();
        c.restore();
        if (i === lv && b >= 0.1) A.play("s" + i, "plink", i + 1);
      });
      const lit = new Map();
      WORDS.forEach((w, i) => w.cells.forEach(([col, r], j) => {
        if (k[i] >= 1 || (k[i] > 0 && j / (w.cells.length - 1) <= k[i] + 1e-6)) lit.set(col + "," + r, { w, i, done: k[i] >= 1 });
      }));
      for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
        const f = lit.get(col + "," + r), [x, y] = at(col, r);
        let s = cell * 0.56, dy = 0;
        if (f && f.done) {
          if (f.i === lv && b >= HIT) s *= 1 + 0.45 * Math.max(0, 1 - (b - HIT) / 0.25);
          if (t > 4.4) dy = Math.sin(t * 6 - col * 0.6) * cell * 0.07;
        }
        K.txt(c, GRID[r][col], x, y + dy, s, f ? ["#ffffff", f.done ? f.w.col : "#ffffff"] : ["#8e97cc"], { outline: f ? 0.18 : 0 });
      }
      // each alien rides its highlighter, then perches at the end of its word
      WORDS.forEach((w, i) => {
        if (k[i] <= 0) return;
        const [ax, ay] = at(...w.cells[0]), [ex, ey] = at(...w.cells[w.cells.length - 1]);
        if (k[i] < 1) {
          const hx = ax + (ex - ax) * k[i], hy = ay + (ey - ay) * k[i];
          CHARS.draw(c, w.who, hx, hy - cell * 0.62, cell * 0.3, t * 2, Math.abs(Math.sin(t * 12)) * cell * 0.08);
        } else {
          const px = ex + w.perch[0] * cell * 0.85, py = ey + w.perch[1] * cell * 0.85;
          CHARS.draw(c, w.who, px, py, cell * 0.27, t + i, Math.abs(Math.sin(t * 4 + i)) * cell * 0.1);
        }
      });
      if (b >= HIT && lv < 4) {
        const w = WORDS[lv], [ax, ay] = at(...w.cells[0]), [ex, ey] = at(...w.cells[w.cells.length - 1]);
        A.play("h" + lv, "hit");
        K.burst(c, (ax + ex) / 2, (ay + ey) / 2 - cell * 0.2, cell * 1.25, (b - HIT) / 0.42, w.word + "!", w.col);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
