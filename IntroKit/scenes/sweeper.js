// "Egg Hunt": Blip hops round a buried-egg field: the first dig floods open, then a flag on an egg, a safe dig,
// and the whole field clears. The tiles take each world's colours (Moon, Comet, Lava, Earth).
(() => {
  const TAU = Math.PI * 2, COLS = 9, ROWS = 6;
  const EGGS = [[5, 0], [7, 1], [6, 3], [8, 4], [3, 5], [1, 4], [4, 2]];
  const egg = (x, y) => EGGS.some(([a, b]) => a === x && b === y);
  const NUM = Array.from({ length: ROWS }, (_, y) => Array.from({ length: COLS }, (_, x) => {
    let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && egg(x + dx, y + dy)) n++; return n;
  }));
  // which tiles open on each beat, and how far (in flood steps) each one is from the dig
  const open = {}, flood = (sx, sy, beat) => {
    const q = [[sx, sy, 0]], seen = new Set([sx + "," + sy]);
    while (q.length) {
      const [x, y, d] = q.shift(); if (open[x + "," + y]) continue;
      open[x + "," + y] = { beat, d };
      if (NUM[y][x] === 0) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, k = nx + "," + ny;
        if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && !egg(nx, ny) && !seen.has(k)) { seen.add(k); q.push([nx, ny, d + 1]); }
      }
    }
  };
  flood(0, 0, 0);
  const FLAG = EGGS.find(([x, y]) => [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]].some(([dx, dy]) => open[(x + dx) + "," + (y + dy)])) || EGGS[0];
  let DIG2 = null;
  for (let y = 0; y < ROWS && !DIG2; y++) for (let x = 0; x < COLS && !DIG2; x++) if (!egg(x, y) && !open[x + "," + y] && NUM[y][x] > 0) DIG2 = [x, y];
  open[DIG2[0] + "," + DIG2[1]] = { beat: 2, d: 0 };
  let rest = 0;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!egg(x, y) && !open[x + "," + y]) open[x + "," + y] = { beat: 3, d: rest++ % 6 };
  const SPOTS = [[0, 0], FLAG, DIG2, [4, 3]];
  const NUM_COL = ["", "#4f9dff", "#3fcf6a", "#ff5d7a", "#b06bff", "#ff9a3c"];

  const intro = arcadeIntro({
    bg: "#07081a",
    title: ["ALIEN", "SWEEPER"],
    titleColors: [["#fff6c8", "#ffd25d"], ["#f0e6ff", "#b06bff"]],
    beats: [
      { label: "DIG IN", ribbon: "#6b78d6" }, { label: "FLAG AN EGG", ribbon: "#2a9fd6" },
      { label: "DIG SAFE", ribbon: "#d9622f" }, { label: "CLEAR THE FIELD", ribbon: "#2fbf6b" },
    ],
    barColors: ["#b8c4ff", "#7fe8ff", "#ff8f5d", "#5dff9b"], runner: "blip",
    finale: { word: "FIELD CLEAR!", col: "#b06bff" },
    tips: ["Tap a tile to dig it. Your first dig is always safe.", "A number = how many eggs touch that tile.", "Hold a tile to plant a flag on an egg.",
      "Tap a number once its eggs are flagged to clear around it.", "Every field can be solved without guessing."],
    sounds: { shoot: () => { tone(300, 0.08, "square", 0.03, 1.5, 0); }, dig: k => tone(500 + k * 60, 0.05, "triangle", 0.03, 0, 0) },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, slide, delay),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; save(); if (!on && typeof keepAlive !== "undefined" && keepAlive) keepAlive.pause(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = SAVE.sound ? "🔊 Sound: On" : "🔇 Sound: Off"; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT, st = STAGES[lv];
      K.sky(c, W, H, t, [st.sky[0], st.sky[0], st.sky[1]], 40);
      const cell = Math.min(R.w / (COLS + 0.4), R.h / (ROWS + 0.4)), gw = cell * COLS, gh = cell * ROWS, gx = W / 2 - gw / 2, gy = R.y0 + (R.h - gh) / 2;
      c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.roundRect(gx - cell * 0.15, gy - cell * 0.15, gw + cell * 0.3, gh + cell * 0.3, cell * 0.25); c.fill();
      const opened = (x, y) => { const o = open[x + "," + y]; if (!o) return -1; const at = (o.beat + (o.beat === 0 ? 0.1 + o.d * 0.05 : o.beat === 3 ? HIT + o.d * 0.04 : HIT)) * BEAT; return t >= at ? t - at : -1; };
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const px = gx + x * cell, py = gy + y * cell, age = opened(x, y), pad = cell * 0.05;
        if (age >= 0) {
          c.fillStyle = st.open; c.fillRect(px + pad, py + pad, cell - pad * 2, cell - pad * 2);
          if (age < 0.25) { c.fillStyle = `rgba(255,255,255,${0.5 * (1 - age / 0.25)})`; c.fillRect(px + pad, py + pad, cell - pad * 2, cell - pad * 2); }
          const n = NUM[y][x];
          if (n) K.txt(c, String(n), px + cell / 2, py + cell / 2, cell * 0.55, [NUM_COL[n]], { outline: 0.14 });
          if (age < 0.02 && open[x + "," + y].beat === 0) A.play("d" + x + y, "dig", open[x + "," + y].d);
        } else {
          const g = c.createLinearGradient(px, py, px, py + cell); g.addColorStop(0, st.tile[0]); g.addColorStop(1, st.tile[1]);
          c.fillStyle = g; c.beginPath(); c.roundRect(px + pad, py + pad, cell - pad * 2, cell - pad * 2, cell * 0.14); c.fill();
          c.fillStyle = "rgba(255,255,255,0.28)"; c.fillRect(px + cell * 0.18, py + cell * 0.14, cell * 0.64, cell * 0.08);
          const isEgg = egg(x, y), flagged = isEgg && (lv >= 3 && b >= HIT || (x === FLAG[0] && y === FLAG[1] && (lv > 1 || (lv === 1 && b >= HIT))));
          if (isEgg && t > 3 * BEAT + HIT) { // the cleared field shows where every egg was
            c.fillStyle = "#f4f0ff"; c.beginPath(); c.ellipse(px + cell / 2, py + cell * 0.55, cell * 0.22, cell * 0.28, 0, 0, TAU); c.fill();
            c.fillStyle = "#9fb6ff"; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(px + cell * (0.42 + k * 0.08), py + cell * (0.45 + (k % 2) * 0.15), cell * 0.04, 0, TAU); c.fill(); }
          }
          if (flagged) {
            const pop = x === FLAG[0] && y === FLAG[1] && lv === 1 ? K.easeOutBack(K.clamp((b - HIT) / 0.2)) : 1;
            c.save(); c.translate(px + cell * 0.45, py + cell * 0.8); c.scale(pop, pop);
            c.strokeStyle = "#1c2440"; c.lineWidth = Math.max(1.5, cell * 0.06); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -cell * 0.55); c.stroke();
            c.fillStyle = "#ff4d6a"; c.beginPath(); c.moveTo(0, -cell * 0.55); c.lineTo(cell * 0.3, -cell * 0.44); c.lineTo(0, -cell * 0.32); c.fill(); c.restore();
          }
        }
      }
      // Blip hops from spot to spot, landing on this beat's tile on the beat
      const from = lv > 0 ? SPOTS[lv - 1] : [-1, 0], to = SPOTS[lv], k = K.clamp(b / HIT);
      const cx = s => gx + (s[0] + 0.5) * cell, cy = s => gy + (s[1] + 0.5) * cell;
      const hops = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 2));
      const hx = K.lerp(cx(from), cx(to), k), hy = K.lerp(cy(from), cy(to), k) - Math.abs(Math.sin(k * Math.PI * hops)) * cell * 0.8 * (k < 1 ? 1 : 0);
      const cheer = b >= HIT ? Math.abs(Math.sin(t * 9)) * cell * 0.25 : 0;
      CHARS.draw(c, "blip", hx, hy - cell * 0.15 - cheer, cell * 0.36, t * 1.5);
      if (b >= HIT) {
        A.play("h" + lv, "hit");
        K.burst(c, cx(to), cy(to) - cell * 1.1, cell * 1.1, (b - HIT) / 0.42, ["OPEN!", "FLAG!", "SAFE!", "CLEAR!"][lv], lv === 1 ? "#ff4d6a" : st.color);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
