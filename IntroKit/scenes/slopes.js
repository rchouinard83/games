// "Downhill Dash": your alien carves an S-curve down each world with the Frost Gobbler bouncing behind it:
// a gate on the Moon, a ramp spin on Comet ice, a jump over a Lava Ridge river, then dodging an Earth sled as the Gobbler lunges.
// Uses the game's own art (drawRider, drawGob, drawSled, drawPole, spriteSet).
(() => {
  const TAU = Math.PI * 2;
  const h01 = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const RIBBON = ["#6b78d6", "#2a9fd6", "#d9622f", "#2fbf6b"];
  const WORDS = ["GATE!", "SPIN!", "JUMP!", "DODGE!"], WORD_COL = ["#b8c4ff", "#7fe8ff", "#ff8f5d", "#5dff9b"];
  const AIR = [0.36, 0.8]; // takeoff and landing (fraction of a beat) for the Comet spin and the Lava jump
  const intro = arcadeIntro({
    bg: "#0a0f22",
    title: ["ALIEN", "SLOPES"],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e8fbff", "#7fe8ff"]],
    beats: STAGES.map((st, i) => ({ label: st.name.toUpperCase(), ribbon: RIBBON[i] })),
    barColors: ["#b8c4ff", "#7fe8ff", "#ff8f5d", "#5dff9b"], runner: "runner",
    finale: { word: "HOME FREE!", col: "#5dff9b" },
    tips: ["Your alien heads toward your finger.", "Ride between the two flags of every gate.", "Hit a ramp to fly. Tap in the air to spin.",
      "Trees, rocks, snowmen and saucers cost a heart.", "The Frost Gobbler rolls right behind you. Keep moving!"],
    sounds: {
      shoot: () => { tone(260, 0.3, "sine", 0.04, 2.4, 0); },
      gate: () => { tone(880, 0.1, "triangle", 0.05, 0, 0); tone(1320, 0.14, "triangle", 0.05, 0, 0.08); },
    },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, slide, delay),
    soundOn: () => SAVE.sound && !!AC && AC.state === "running",
    toggleSound: on => { SAVE.sound = on; save(); if (!on && typeof keepAlive !== "undefined" && keepAlive) keepAlive.pause(); },
    unlock: () => audio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = SAVE.sound ? "🔊 Sound: On" : "🔇 Sound: Off"; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT, st = STAGES[lv];
      // sky and mountain ridge, then the snow slope; the world fades in on each beat
      const top = R.y0 - H * 0.015, fade = K.clamp((t - lv * BEAT) / 0.35);
      const paint = (s2, a) => {
        c.globalAlpha = a;
        const g = c.createLinearGradient(0, 0, 0, top); g.addColorStop(0, s2.sky[1]); g.addColorStop(1, s2.sky[0]); c.fillStyle = g; c.fillRect(0, 0, W, top + 2);
        const sg = c.createLinearGradient(0, top, 0, H); sg.addColorStop(0, "#ffffff"); sg.addColorStop(1, s2.snow); c.fillStyle = sg; c.fillRect(0, top, W, H - top);
        c.globalAlpha = 1;
      };
      paint(STAGES[Math.max(0, lv - (fade < 1 ? 1 : 0))], 1); if (fade < 1 && lv > 0) paint(st, fade);
      for (let i = 0; i < 30; i++) { c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 2 + i)); c.fillStyle = "#fff6d8"; c.fillRect(h01(i) * W, h01(i + 40) * top * 0.9, 1.5, 1.5); }
      c.globalAlpha = 1;
      c.fillStyle = st.snow2; c.beginPath(); c.moveTo(0, top + 2);
      for (let x = 0; x <= W + 40; x += 40) c.lineTo(x, top - 6 - h01(Math.floor(x / 40) + lv * 9) * H * 0.035);
      c.lineTo(W, top + 2); c.closePath(); c.fill();
      // everything below is in game units (the game's art is drawn ~30 px wide), centred on the screen
      const sc = Math.max(1.1, R.h / 210), half = W / 2 / sc, v = 250;
      c.save(); c.beginPath(); c.rect(0, top, W, H - top); c.clip();
      c.translate(W / 2, 0); c.scale(sc, sc);
      const ry = (R.y0 + R.h * 0.62) / sc, amp = Math.min(62, half * 0.42);
      const rx = tt => amp * Math.sin(TAU * (tt / BEAT - HIT)); // one S-curve per beat, crossing the centre on the beat
      const heading = tt => Math.atan2(amp * TAU / BEAT * Math.cos(TAU * (tt / BEAT - HIT)), v);
      const ahead = when => ry + (when - b) * BEAT * v; // where something we reach at beat fraction `when` is now
      const scroll = t * v, set = spriteSet(lv);
      // snow sparkle and side scenery scrolling up past us
      c.fillStyle = "rgba(120,140,190,0.25)";
      for (let i = 0; i < 40; i++) { const y = ((h01(i + 3) * 900 - scroll) % 900 + 900) % 900 + top / sc - 40; c.fillRect((h01(i) - 0.5) * 2 * half, y, 2, 2); }
      const items = [];
      for (let k = 0; k < 18; k++) {
        const side = k % 2 ? 1 : -1, x = side * (amp + 50 + h01(k + 5) * Math.max(10, half - amp - 60)), span = 1100;
        const y = ((k * 61 + h01(k) * 40 - scroll) % span + span) % span + top / sc - 60;
        items.push({ y, f: () => {
          if (lv === 0 && k % 3 === 0) { c.fillStyle = "rgba(60,64,110,0.22)"; c.beginPath(); c.ellipse(x, y, 22, 8, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(255,255,255,0.6)"; c.lineWidth = 1.5; c.stroke(); }
          else stamp(c, k % 4 === 1 ? set.rock : lv === 3 && k % 5 === 2 ? set.snowman : k % 3 ? set.pine : set.sapling, x, y);
        } });
      }
      for (let k = 0; k < 7; k++) { const y = ((k * 157 + h01(k + 30) * 90 - scroll) % 1100 + 1100) % 1100 + top / sc - 30, mx = (h01(k + 60) * 2 - 1) * half * 0.9; c.fillStyle = "rgba(110,130,180,0.16)"; c.beginPath(); c.ellipse(mx, y + 3, 15, 5, 0, 0, TAU); c.fill(); c.fillStyle = "rgba(255,255,255,0.9)"; c.beginPath(); c.ellipse(mx, y, 13, 4.5, 0, 0, TAU); c.fill(); } // moguls
      if (lv === 1) for (let k = 0; k < 4; k++) { const y = ((k * 230 - scroll) % 920 + 920) % 920 + top / sc; c.fillStyle = "rgba(127,232,255,0.28)"; c.beginPath(); c.ellipse(Math.sin(k * 2.3) * amp, y, 46, 16, 0, 0, TAU); c.fill(); }
      // this beat's set piece
      if (lv === 0) { // a gate: red flags turn green as we ride through
        const gy = ahead(HIT), done = b >= HIT;
        c.strokeStyle = done ? "rgba(40,200,110,0.6)" : "rgba(30,40,80,0.25)"; c.setLineDash([5, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(-44, gy - 2); c.lineTo(44, gy - 2); c.stroke(); c.setLineDash([]);
        items.push({ y: gy, f: () => { drawPole(c, -44, gy, done ? "#2fd47a" : "#ff4d6a", -1); drawPole(c, 44, gy, done ? "#2fd47a" : "#ff4d6a", 1); } });
        if (done) A.play("g0", "gate");
      }
      if (lv === 1 || lv === 2) { // a ramp at takeoff
        const ty = ahead(AIR[0]), tx = rx(lv * BEAT + AIR[0] * BEAT);
        c.save(); c.translate(tx, ty); c.fillStyle = "#ffb35c"; c.strokeStyle = "#7a3d12"; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(-18, 10); c.lineTo(18, 10); c.lineTo(14, -10); c.lineTo(-14, -10); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "rgba(255,255,255,0.6)"; for (let k = -1; k <= 1; k++) c.fillRect(k * 9 - 2, -6, 4, 12); c.restore();
      }
      if (lv === 2) { // a lava river across the whole slope, with a rock bridge far to one side
        const ly = ahead(HIT), g = c.createLinearGradient(0, ly - 18, 0, ly + 18);
        g.addColorStop(0, "#ffcf5d"); g.addColorStop(0.5, "#ff5a1f"); g.addColorStop(1, "#c42a0a");
        c.save(); c.shadowColor = "#ff6a2a"; c.shadowBlur = 18; c.fillStyle = g; c.beginPath(); c.moveTo(-half, ly - 16);
        for (let x = -half; x <= half; x += 20) c.lineTo(x, ly - 16 + Math.sin(x * 0.07 + t * 3) * 3);
        for (let x = half; x >= -half; x -= 20) c.lineTo(x, ly + 16 + Math.sin(x * 0.05 - t * 3) * 3);
        c.closePath(); c.fill(); c.restore();
        for (let k = 0; k < 6; k++) { const bx = ((h01(k) * 2 - 1) * half), by = ly + Math.sin(t * 4 + k) * 6; c.fillStyle = "rgba(255,240,170,0.8)"; c.beginPath(); c.arc(bx, by, 2.5, 0, TAU); c.fill(); }
        c.fillStyle = "#6e5a52"; c.fillRect(-half + 10, ly - 18, 40, 36);
      }
      let sled = null;
      if (lv === 3) { // a sled zips across, just missing us
        const sy = ry + 14, sx = (HIT - b) * 420 - amp * 1.7;
        sled = { x: sx, y: sy, vx: -1, col: "#ff5d7a" };
        items.push({ y: sy + 0.1, f: () => drawSled(c, sled, t, false) });
      }
      // our rider: carving, airborne over ramps, spinning on the ice
      let z = 0, spin = 0;
      if ((lv === 1 || lv === 2) && b >= AIR[0] && b <= AIR[1]) { const k = (b - AIR[0]) / (AIR[1] - AIR[0]); z = 4 * (lv === 1 ? 36 : 44) * k * (1 - k); if (lv === 1) spin = k * TAU * 2; }
      if ((lv === 1 || lv === 2) && b >= AIR[0]) A.play("s" + lv, "shoot");
      const x = rx(t), d = heading(t);
      c.strokeStyle = "rgba(120,140,190,0.4)"; c.lineWidth = 1.6; c.beginPath(); let pen = false;
      for (let k = 0; k < 50; k++) {
        const tt = t - k * 0.03, bb = ((tt / BEAT) % 1 + 1) % 1, inAir = (Math.floor(tt / BEAT) === 1 || Math.floor(tt / BEAT) === 2) && bb > AIR[0] && bb < AIR[1];
        const px = rx(tt), py = ry - k * 0.03 * v;
        if (inAir) { pen = false; continue; }
        pen ? c.lineTo(px, py) : c.moveTo(px, py); pen = true;
      }
      c.stroke();
      items.push({ y: ry, f: () => drawRider(c, SAVE.char || "blip", x, ry, z, d, spin, t, 1.3) });
      // the Frost Gobbler bounces along behind; on Earth it lunges and just misses
      const lunge = lv === 3 ? Math.sin(Math.PI * K.clamp((b - 0.15) / 0.7)) : 0;
      const gy = ry - 88 + lunge * 52, gx = rx(t - 0.55) * 0.8;
      items.push({ y: gy, f: () => drawGob(c, gx, gy, 17, t, 0.4 + Math.sin(t * 4) * 0.3 + lunge * 0.5) });
      items.sort((a2, b2) => a2.y - b2.y).forEach(it => it.f());
      c.restore();
      if (b >= HIT) {
        A.play("h" + lv, "hit");
        K.burst(c, W / 2 + (x + (x > 0 ? -70 : 70)) * sc, (ry - 30 - z) * sc, R.h * 0.13, (b - HIT) / 0.42, WORDS[lv], WORD_COL[lv]);
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
