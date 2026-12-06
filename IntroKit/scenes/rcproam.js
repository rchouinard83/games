// "Stadium Rush!": the green RC buggy laps a stadium dirt track — jump the crest, snipe a nitro
// pickup, side-step a rival, then cross the line for the win. Track geometry echoes the game's
// CTRL loop; car colours match the real grid (YOU / NEON / BOLT / ZIP). Drawn from t only.
(() => {
  const TAU = Math.PI * 2;
  const BEATS = [
    { label: "GRID DROP", ribbon: "#3f8f5f", word: "VROOM!", col: "#39ff88" },
    { label: "BIG CREST", ribbon: "#b93156", word: "AIR!", col: "#ff3d7f" },
    { label: "NITRO RUN", ribbon: "#3f8fa8", word: "BOOST!", col: "#7cc4ff" },
    { label: "FINAL LAP", ribbon: "#c79a1c", word: "WINNER!", col: "#ffce3a" },
  ];
  const intro = arcadeIntro({
    bg: "#1a2a18",
    title: ["RC PRO", "AM"],
    titleScale: [0.7, 0.9],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e8ffe0", "#39ff88"]],
    beats: BEATS,
    barColors: ["#39ff88", "#ff3d7f", "#7cc4ff", "#ffce3a"], runner: "blip",
    finale: { word: "STADIUM RUSH!", col: "#ffd25d" },
    tips: ["Steer with the wheel or ← / → — brake before the tight turns.", "Grab nitro for boost and shields.",
      "Jump the crests to catch air over rivals.", "Three laps. Finish first to take the gold.",
      "Scrapes and hits cost speed — drive clean."],
    sounds: {
      jump: () => { try { Sound.jump(); } catch { /* audio locked */ } },
      nitro: () => { try { Sound.nitro(); } catch { /* audio locked */ } },
      lap: () => { try { Sound.lap(); } catch { /* audio locked */ } },
      hit: () => { try { Sound.hit(); } catch { /* audio locked */ } },
    },
    beep: (f, d, type, v, delay = 0) => { try { Sound.ui(); } catch { /* audio locked */ } },
    soundOn: () => { try { return !Sound.isMuted(); } catch { return false; } },
    toggleSound: on => { try { Sound.setMute(!on); } catch { /* audio locked */ } },
    unlock: () => { try { Sound.init(); Sound.resume(); } catch { /* audio locked */ } },
    refreshMenu: () => { /* no sound control in the menu */ },
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      const S = Math.min(R.w, R.h);
      // stadium night: dark grass, floodlight glow
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0d1a0e"); g.addColorStop(1, "#1a2a18");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 4; i++) { // floodlight cones
        const lx = R.x0 + R.w * (0.15 + i * 0.24);
        const lg = c.createLinearGradient(lx, R.y0, lx, R.y1);
        lg.addColorStop(0, "rgba(255,244,200,0.14)"); lg.addColorStop(1, "rgba(255,244,200,0)");
        c.fillStyle = lg; c.beginPath(); c.moveTo(lx, R.y0); c.lineTo(lx - S * 0.16, R.y1); c.lineTo(lx + S * 0.16, R.y1); c.fill();
      }
      // dirt loop echoing the game's CTRL stadium track
      const tcx = R.cx, tcy = R.cy + S * 0.04, trx = R.w * 0.4, try_ = R.h * 0.33;
      const trackPt = a => [tcx + Math.cos(a) * trx, tcy + Math.sin(a) * try_];
      c.lineJoin = "round";
      c.beginPath();
      for (let k = 0; k <= 48; k++) { const [x, y] = trackPt(k / 48 * TAU); k ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.closePath();
      c.strokeStyle = "#8a6640"; c.lineWidth = S * 0.15; c.stroke();
      c.strokeStyle = "#a67c4e"; c.lineWidth = S * 0.12; c.stroke();
      c.setLineDash([S * 0.04, S * 0.06]); c.strokeStyle = "#e9c68f55"; c.lineWidth = Math.max(2, S * 0.006); c.stroke(); c.setLineDash([]);
      // start/finish line
      const [sfx, sfy] = trackPt(-Math.PI / 2);
      c.save(); c.translate(sfx, sfy);
      for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? "#111" : "#f2f7fb"; c.fillRect(-S * 0.06 + k * S * 0.02, -S * 0.055, S * 0.02, S * 0.11); }
      c.restore();
      // the game's car look, top-down: body gradient + spoiler + nose + wheels
      const car = (x, y, ang, color, boost, air = 0) => {
        c.save(); c.translate(x, y - air); c.rotate(ang);
        const sc = S / 620; c.scale(sc * (1 + air / (S * 6)), sc * (1 + air / (S * 6)));
        c.fillStyle = "rgba(0,0,0,0.33)"; c.beginPath(); c.ellipse(3 + air * 0.1, 6 + air * 0.15, 24, 13, 0, 0, TAU); c.fill();
        c.fillStyle = "#0b0b0e";
        for (const [wx, wy] of [[-15, -13], [-15, 13], [15, -13], [15, 13]]) { c.beginPath(); c.ellipse(wx, wy, 7, 4.5, 0, 0, TAU); c.fill(); }
        if (boost > 0) { c.shadowColor = "#66ddff"; c.shadowBlur = 22; }
        const bg2 = c.createLinearGradient(0, -13, 0, 13);
        bg2.addColorStop(0, K.shade(color, 0.25)); bg2.addColorStop(0.5, color); bg2.addColorStop(1, K.shade(color, -0.25));
        c.fillStyle = bg2; c.beginPath(); (c.roundRect ? c.roundRect(-23, -13, 46, 26, 7) : c.rect(-23, -13, 46, 26)); c.fill();
        c.shadowBlur = 0;
        c.fillStyle = K.shade(color, -0.25); c.fillRect(18, -9, 6, 18);
        c.fillStyle = "rgba(18,28,46,.88)"; c.fillRect(1, -10, 10, 20);
        c.fillStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.arc(-8, 0, 3.2, 0, TAU); c.fill();
        if (boost > 0) { c.fillStyle = "#ffab4d"; c.beginPath(); c.moveTo(-25, -6); c.lineTo(-25 - 14 * boost - 4 * Math.sin(t * 30), 0); c.lineTo(-25, 6); c.fill(); }
        c.restore();
      };
      // car position around the loop; rivals flank on the middle beats
      const aCar = -Math.PI / 2 + K.clamp(b) * TAU * 0.85;
      const [cx2, cy2] = trackPt(aCar), [nx2, ny2] = trackPt(aCar + 0.04);
      const ang = Math.atan2(ny2 - cy2, nx2 - cx2);
      let air = 0;
      if (lv === 1 && b > 0.3 && b < 0.8) air = Math.sin((b - 0.3) / 0.5 * Math.PI) * S * 0.14; // crest jump
      if (lv === 1 && b > 0.35 && b < 0.6) A.play("j", "jump");
      const boost = (lv === 2 && b > 0.3) || lv === 3 ? 0.6 + 0.4 * Math.sin(t * 20) : 0;
      if (lv === 2 && b > 0.35 && b < 0.55) A.play("n", "nitro");
      // rivals: NEON and BOLT jostle nearby, ZIP falls back
      const rivals = [["#ff3d7f", 0.1, 26], ["#ffce3a", -0.06, -30], ["#a06bff", -0.16, 18]];
      if (lv < 3) rivals.forEach(([col, da, off], i) => {
        const [rx, ry] = trackPt(aCar + da);
        const [rnx, rny] = trackPt(aCar + da + 0.04);
        car(rx + (ry - rny) / S * off * 0.1, ry - (rx - rnx) / S * off * 0.1, Math.atan2(rny - ry, rnx - rx), col, lv === 2 && i === 0 ? 0.5 : 0);
      });
      // nitro pickup ahead on beat 2
      if (lv === 2 && b < HIT) {
        const [px2, py2] = trackPt(aCar + 0.55);
        c.fillStyle = "#39ff88"; c.beginPath(); c.arc(px2, py2, S * 0.025 + Math.sin(t * 6) * 2, 0, TAU); c.fill();
        c.fillStyle = "#0d1a0e"; c.font = `900 ${Math.max(9, S * 0.03)}px system-ui`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("N", px2, py2 + 1);
      }
      car(cx2, cy2, ang, "#39ff88", boost, air);
      if (b >= HIT) {
        A.play("h" + lv, lv === 3 ? "lap" : "hit");
        K.burst(c, cx2, cy2 - S * 0.18, S * 0.16, (b - HIT) / 0.42, BEATS[lv].word, BEATS[lv].col);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
