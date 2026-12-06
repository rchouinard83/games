// "Traffic Control": a finger draws each ship's route and the ship follows it in: a saucer to the blue pad,
// a manta onto the orange runway over its arrows, a gyro pod chasing the purple carrier, then a smoking Mayday
// ship landing before its clock runs out. Uses the game's own drawShip art and colour families.
(() => {
  const TAU = Math.PI * 2;
  const GROUND = ["#1d3550", "#3a2a3e", "#4a241c", "#1f3b2e"];
  const intro = arcadeIntro({
    bg: "#070b16",
    title: ["ALIEN", "LANDING"],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e2f7ff", "#4fd1ff"]],
    beats: [
      { label: "BLUE PAD", ribbon: "#2a8fd6" }, { label: "ORANGE RUNWAY", ribbon: "#d98a1c" },
      { label: "PURPLE CARRIER", ribbon: "#8a4fd6" }, { label: "MAYDAY!", ribbon: "#d9405f" },
    ],
    barColors: ["#4fd1ff", "#ffb84d", "#c77dff", "#ff5d7a"], runner: "jelly",
    finale: { word: "ALL LANDED!", col: "#5dff9b" },
    tips: ["Touch a ship and drag to draw its route.", "Lead each ship to the spot that matches its colour.", "Runway ships fly in over the arrows.",
      "A red ring means two ships are too close!", "Land Mayday ships before their clock hits zero."],
    sounds: { shoot: () => { tone(700, 0.12, "triangle", 0.03, 0, 1.4); }, chime: () => { tone(880, 0.12, "sine", 0.05); tone(1320, 0.18, "sine", 0.05, 0.1); } },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, delay, slide),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; save(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"], button[data-act="sound2"]').forEach(b => { b.textContent = `Sound: ${SAVE.sound ? "On" : "Off"}`; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      K.sky(c, W, H, t, ["#070b16", "#0c1430", "#070b16"], 40);
      const fw = Math.min(R.w, R.h * 1.6), fh = R.h, fx = W / 2 - fw / 2, fy = R.y0;
      const X = u => fx + u * fw, Y = v => fy + v * fh, S = Math.min(fw, fh);
      c.fillStyle = GROUND[lv]; c.beginPath(); c.roundRect(fx, fy, fw, fh, 14); c.fill();
      c.strokeStyle = "rgba(255,255,255,0.05)"; c.lineWidth = 1;
      for (let u = 0.1; u < 1; u += 0.1) { c.beginPath(); c.moveTo(X(u), fy); c.lineTo(X(u), fy + fh); c.stroke(); }
      for (let v = 0.125; v < 1; v += 0.125) { c.beginPath(); c.moveTo(fx, Y(v)); c.lineTo(fx + fw, Y(v)); c.stroke(); }
      // the three landing spots
      const pad = [X(0.22), Y(0.32)], padR = S * 0.11;
      c.fillStyle = "rgba(79,209,255,0.18)"; c.beginPath(); c.arc(pad[0], pad[1], padR, 0, TAU); c.fill();
      c.strokeStyle = FAM.pad.color; c.lineWidth = 3; c.stroke(); K.txt(c, "H", pad[0], pad[1], padR * 0.9, [FAM.pad.light, FAM.pad.color], { outline: 0.12 });
      const rw0 = X(0.38), rw1 = X(0.9), rwy = Y(0.78), rwh = S * 0.11;
      c.fillStyle = "#2b2f3d"; c.fillRect(rw0, rwy - rwh / 2, rw1 - rw0, rwh); c.strokeStyle = FAM.runway.color; c.lineWidth = 2; c.strokeRect(rw0, rwy - rwh / 2, rw1 - rw0, rwh);
      c.fillStyle = "rgba(255,255,255,0.6)"; for (let x = rw0 + rwh; x < rw1 - rwh; x += rwh * 0.9) c.fillRect(x, rwy - 1.5, rwh * 0.45, 3);
      c.fillStyle = FAM.runway.color; for (let k = 0; k < 3; k++) { const ax = rw0 + rwh * (0.3 + k * 0.45); c.beginPath(); c.moveTo(ax, rwy - rwh * 0.3); c.lineTo(ax + rwh * 0.3, rwy); c.lineTo(ax, rwy + rwh * 0.3); c.fill(); }
      const carX = tt => X(0.62 + 0.14 * Math.sin(tt * 0.9)), carY = Y(0.28), cw = S * 0.34, chh = S * 0.11;
      const cx = carX(t);
      c.save(); c.translate(cx, carY); c.fillStyle = "#3b2a55"; c.beginPath(); c.roundRect(-cw / 2, -chh / 2, cw, chh, chh * 0.4); c.fill();
      c.strokeStyle = FAM.carrier.color; c.lineWidth = 2.5; c.stroke(); c.fillStyle = FAM.carrier.color;
      for (let k = 0; k < 3; k++) { const ax = -cw * 0.3 + k * cw * 0.15; c.beginPath(); c.moveTo(ax, -chh * 0.25); c.lineTo(ax + chh * 0.3, 0); c.lineTo(ax, chh * 0.25); c.fill(); }
      c.restore();
      // routes: [ship type, start, control point, end (a function of time for the carrier), size]
      const runIn = [rw0 + rwh * 0.4, rwy];
      const ROUTES = [
        { type: "saucer", p0: [X(-0.02), Y(0.95)], c1: [X(0.05), Y(0.45)], p1: () => pad, r: S * 0.06 },
        { type: "manta", p0: [X(0.05), Y(0.02)], c1: [X(0.0), Y(0.78)], p1: () => runIn, r: S * 0.065 },
        { type: "gyro", p0: [X(1.02), Y(0.95)], c1: [X(0.98), Y(0.3)], p1: tt => [carX(tt), carY], r: S * 0.055 },
        { type: "skycrane", p0: [X(0.6), Y(1.02)], c1: [X(0.25), Y(0.75)], p1: () => pad, r: S * 0.07, mayday: true },
      ];
      const bez = (R2, k, tt) => { const p1 = R2.p1(tt), u = 1 - k; return [u * u * R2.p0[0] + 2 * u * k * R2.c1[0] + k * k * p1[0], u * u * R2.p0[1] + 2 * u * k * R2.c1[1] + k * k * p1[1]]; };
      const hitT = i => (i + HIT) * BEAT;
      // finished landings stay as small parked ships
      ROUTES.forEach((r2, i) => {
        if (i >= lv && !(i === lv && b >= HIT)) return;
        const age = t - hitT(i), [px, py] = r2.p1(i === 2 ? t : hitT(i));
        if (i === 0 && lv === 3) return; // the pad is cleared for the Mayday ship
        const sink = i === 1 ? Math.min(1, age / 0.6) : 0, scale = 0.75;
        c.save(); c.translate(px + sink * (rw1 - rw0) * 0.6, py); c.scale(scale, scale); drawShip(c, r2.type, r2.r, 0, t * 2, t); c.restore();
      });
      if (b < HIT) {
        const r2 = ROUTES[lv], drawK = K.clamp((b - 0.03) / 0.27), flyK = K.clamp((b - 0.3) / (HIT - 0.3));
        c.strokeStyle = r2.mayday ? "#ff5d7a" : FAM[SHIPS[r2.type].fam].color; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath();
        for (let k = flyK; k <= drawK + 1e-6; k += 0.02) { const [px, py] = bez(r2, k, t); k === flyK ? c.moveTo(px, py) : c.lineTo(px, py); }
        c.stroke(); c.setLineDash([]);
        if (drawK < 1) { const [px, py] = bez(r2, drawK, t); c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.arc(px, py, S * 0.05, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); }
        else A.play("s" + lv, "shoot");
        const [sx, sy] = bez(r2, flyK, t), [nx, ny] = bez(r2, Math.min(1, flyK + 0.02), t), h = Math.atan2(ny - sy, nx - sx);
        if (r2.mayday) {
          for (let k = 0; k < 6; k++) { const [qx, qy] = bez(r2, Math.max(0, flyK - k * 0.035), t); c.fillStyle = `rgba(150,150,160,${0.35 - k * 0.05})`; c.beginPath(); c.arc(qx + Math.sin(t * 5 + k) * 3, qy, S * (0.02 + k * 0.008), 0, TAU); c.fill(); }
          const left = 1 - flyK; c.strokeStyle = "#ff5d7a"; c.lineWidth = 3; c.beginPath(); c.arc(sx, sy, r2.r * 1.5, -Math.PI / 2, -Math.PI / 2 + TAU * left); c.stroke();
        }
        c.save(); c.translate(sx, sy); drawShip(c, r2.type, r2.r, h, t * 3, t); c.restore();
      } else {
        A.play("h" + lv, "chime"); A.play("x" + lv, "hit");
        const [px, py] = ROUTES[lv].p1(t);
        if (lv === 3) { c.save(); c.translate(px, py); drawShip(c, "skycrane", ROUTES[3].r * 0.8, 0, 0, t); c.restore(); }
        K.burst(c, px, py - S * 0.16, S * 0.14, (b - HIT) / 0.42, lv === 3 ? "DOUBLE!" : "LANDED!", lv === 3 ? "#ff5d7a" : FAM[SHIPS[ROUTES[lv].type].fam].color);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
