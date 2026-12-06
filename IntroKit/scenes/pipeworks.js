// "Pipe Up!": a glowing pipeline builds itself across four difficulty rows — the rider flows from
// pump to tank through the finished section while blocked tiles stay clear. Uses the game's own
// CHARS art; pipes drawn to match the metal .arm/.pump/.tank styling. Drawn from t only.
(() => {
  const TAU = Math.PI * 2;
  let AC = null; // private audio context (the game itself is silent)
  function tone(f, dur, type = "sine", vol = 0.08, slideTo = 0, delay = 0) {
    if (!AC || AC.state !== "running") return;
    const s = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, s); if (slideTo) o.frequency.exponentialRampToValueAtTime(f * slideTo, s + dur);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(g).connect(AC.destination); o.start(s); o.stop(s + dur + 0.05);
  }
  const BEATS = [
    { label: "EASY · 4 ROWS", ribbon: "#2fae6b", word: "FLOW!", col: "#5dff9b" },
    { label: "MEDIUM · 6 ROWS", ribbon: "#3f8fd6", word: "DETOUR!", col: "#7ab8ff" },
    { label: "HARD · 8 ROWS", ribbon: "#c07a2a", word: "MAZE!", col: "#ffe35d" },
    { label: "STAR TIMER", ribbon: "#b93156", word: "RESCUED!", col: "#ff8bd0" },
  ];
  const intro = arcadeIntro({
    bg: "#090f20",
    title: ["ALIEN", "PIPEWORKS"],
    titleScale: [0.56, 0.78],
    titleColors: [["#ffe0f0", "#ff8bd0"], ["#dcfff0", "#4fd1ff"]],
    beats: BEATS,
    barColors: ["#5dff9b", "#7ab8ff", "#ffe35d", "#ff8bd0"], runner: "blip",
    finale: { word: "PIPEWORKS!", col: "#4fd1ff" },
    tips: ["Join the pump to the tank around blocked tiles.", "Tap a tile to rotate its pipe.",
      "Three aliens, three grid sizes — Blip starts easy.", "Reach the tank before the star timer expires.",
      "Earn stars for fast routes."],
    // the game itself has no audio; the intro keeps a tiny private context for its clanks
    sounds: {
      clank: () => { tone(520, 0.06, "square", 0.04); tone(390, 0.08, "square", 0.035, 0, 0.05); },
      flow: () => { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); tone(300, 0.22, "sine", 0.04, 2, 0); } catch { /* no audio */ } },
    },
    beep: (f, d, type, v, delay = 0) => { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); tone(f, d, type, v, 0, delay); } catch { /* no audio */ } },
    soundOn: () => { try { return !!AC && AC.state === "running"; } catch { return false; } },
    toggleSound: () => { /* no persisted setting in this game */ },
    unlock: () => { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch { /* no audio */ } },
    refreshMenu: () => { /* no sound control in the menu */ },
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      const S = Math.min(R.w, R.h);
      // backdrop: deep workshop blue with faint grid
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#141436"); g.addColorStop(1, "#090f20");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const rows = [4, 6, 8, 6][lv], cols = 8;
      const pad = S * 0.12, cw = Math.min((R.w - pad * 2) / cols, (R.h - pad * 2) / rows);
      const gx = R.cx - (cols * cw) / 2, gy = R.cy - (rows * cw) / 2;
      c.strokeStyle = "#232355"; c.lineWidth = 1;
      for (let k = 0; k <= cols; k++) { c.beginPath(); c.moveTo(gx + k * cw, gy); c.lineTo(gx + k * cw, gy + rows * cw); c.stroke(); }
      for (let k = 0; k <= rows; k++) { c.beginPath(); c.moveTo(gx, gy + k * cw); c.lineTo(gx + cols * cw, gy + k * cw); c.stroke(); }
      // a winding route through the grid (deterministic per beat)
      const route = [];
      let r2 = Math.floor(rows / 2), cIdx = 0;
      while (cIdx < cols) {
        route.push([r2, cIdx]);
        const h1 = K.hash(lv * 31 + cIdx * 7);
        if (h1 > 0.45 && route.length < rows * cols) { const dir = h1 > 0.72 ? -1 : 1; const nr = K.clamp(r2 + dir, 0, rows - 1) | 0; if (nr !== r2) { r2 = nr; route.push([r2, cIdx]); } }
        cIdx++;
      }
      const cellXY = ([rr, cc]) => [gx + (cc + 0.5) * cw, gy + (rr + 0.5) * cw];
      // blocked tiles
      for (let k = 0; k < 3 + lv; k++) {
        const cc = Math.floor(K.hash(lv * 17 + k * 5) * cols), rr = Math.floor(K.hash(lv * 23 + k * 11) * rows);
        if (route.some(([pr, pc]) => pr === rr && pc === cc)) continue;
        const [bx, by] = cellXY([rr, cc]);
        c.fillStyle = "#2c2c60"; c.fillRect(bx - cw * 0.34, by - cw * 0.34, cw * 0.68, cw * 0.68);
        c.strokeStyle = "#4a4a8a"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(bx - cw * 0.2, by - cw * 0.2); c.lineTo(bx + cw * 0.2, by + cw * 0.2);
        c.moveTo(bx + cw * 0.2, by - cw * 0.2); c.lineTo(bx - cw * 0.2, by + cw * 0.2); c.stroke();
      }
      // pipe build: the route draws itself left→right, section per beat
      const built = Math.floor(K.clamp(b / 0.85) * route.length);
      const pw = Math.max(4, cw * 0.34);
      c.lineCap = "round";
      for (let k = 0; k < built; k++) {
        const [x1, y1] = cellXY(route[k]), [x2, y2] = k ? cellXY(route[k - 1]) : [x1, y1];
        const draw2 = (X1, Y1, X2, Y2) => {
          c.strokeStyle = "#354760"; c.lineWidth = pw + 3; c.beginPath(); c.moveTo(X1, Y1); c.lineTo(X2, Y2); c.stroke();
          c.strokeStyle = "#b9c9d7"; c.lineWidth = pw; c.beginPath(); c.moveTo(X1, Y1); c.lineTo(X2, Y2); c.stroke();
          c.strokeStyle = "#6e829c"; c.lineWidth = pw * 0.35; c.beginPath(); c.moveTo(X1, Y1); c.lineTo(X2, Y2); c.stroke();
        };
        if (k) draw2(x2, y2, x1, y1);
        if (k === built - 1 && built < route.length) A.play("p" + lv, "clank");
      }
      // pump (start) and tank (end)
      const [px0, py0] = cellXY(route[0]), [tx0, ty0] = cellXY(route[route.length - 1]);
      c.strokeStyle = "#9aaec6"; c.lineWidth = 3;
      c.beginPath(); c.arc(px0, py0, cw * 0.3, 0, TAU); c.stroke();
      c.fillStyle = "#77f5cf"; c.beginPath(); c.arc(px0, py0, cw * 0.09, 0, TAU); c.fill();
      c.fillStyle = "#40536c"; c.strokeStyle = "#9aaec6"; c.lineWidth = 2;
      c.beginPath(); (c.roundRect ? c.roundRect(tx0 - cw * 0.32, ty0 - cw * 0.24, cw * 0.64, cw * 0.48, cw * 0.1) : c.rect(tx0 - cw * 0.32, ty0 - cw * 0.24, cw * 0.64, cw * 0.48)); c.fill(); c.stroke();
      // the alien rides the finished pipe
      if (built > 1) {
        const ride = K.clamp((b - 0.2) / 0.65) * (built - 1);
        const seg = Math.min(built - 2, Math.floor(ride)), f = ride - seg;
        const [x1, y1] = cellXY(route[seg]), [x2, y2] = cellXY(route[seg + 1]);
        const ax2 = K.lerp(x1, x2, f), ay2 = K.lerp(y1, y2, f);
        CHARS.draw(c, "blip", ax2, ay2 - cw * 0.3, cw * 0.3, t, Math.abs(Math.sin(t * 10)) * cw * 0.06);
        if (f < 0.1) A.play("r" + seg, "flow");
        // glow trail
        c.strokeStyle = "#77f5cf66"; c.lineWidth = pw * 0.5;
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(ax2, ay2); c.stroke();
      }
      if (b >= HIT) {
        A.play("h" + lv, "clank");
        K.burst(c, tx0, ty0 - cw * 0.6, S * 0.15, (b - HIT) / 0.42, BEATS[lv].word, BEATS[lv].col);
        if (b > HIT + 0.15) CHARS.draw(c, "blip", tx0, ty0 - cw * 0.5, cw * 0.26, t, Math.abs(Math.sin(t * 8)) * 3);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
