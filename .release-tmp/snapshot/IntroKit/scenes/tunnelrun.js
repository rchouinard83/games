// "Tunnel Dash": the pod flies into the tunnel from above — thread a ring barrier, slalom past a boulder,
// scoop a coin trail, then blast through a final gate. The last beat turns into a top-down mini tunnel that
// mirrors the real game. Uses the game's own CHARS art; the pod hull and tunnel rings are drawn to match.
(() => {
  const TAU = Math.PI * 2;
  const musicDefault = music.value; // remember the player's track before the intro may switch it
  const BEATS = [
    { label: "STEER", ribbon: "#2f7fc4", word: "STEER!", col: "#88f7dc" },
    { label: "DODGE", ribbon: "#b93156", word: "DODGE!", col: "#ff7d88" },
    { label: "COLLECT", ribbon: "#c79a1c", word: "SHINY!", col: "#ffda69" },
    { label: "FULL SPEED", ribbon: "#2fae6b", word: "ZOOM!", col: "#5dff9b" },
  ];
  const intro = arcadeIntro({
    bg: "#070919",
    title: ["ALIEN", "TUNNEL RUN"],
    titleScale: [0.62, 0.82],
    titleColors: [["#fff6c8", "#ffd25d"], ["#d9fff2", "#43cfff"]],
    beats: BEATS,
    barColors: ["#88f7dc", "#ff7d88", "#ffda69", "#5dff9b"], runner: "blip",
    finale: { word: "TUNNEL RUN!", col: "#43cfff" },
    tips: ["Circle the joystick or hold ← / → to steer.", "Fly through the gaps in the ring barriers.",
      "Boulders block the tunnel — steer around them.", "Grab gold coins. Each clear speeds you up.",
      "Every six rings opens a new section."],
    music: false, // the game has its own music tracks; the chiptune loop would fight them
    sounds: {
      ring: () => { playTone(93, "sine", .06, .04); playTone(100, "triangle", .09, .03, .04); },
      coin: () => { playTone(97, "sine", .07, .045); playTone(100, "triangle", .1, .035, .05); },
      whoosh2: () => { playTone(57, "sine", .22, .04); playTone(69, "sine", .18, .03, .06); },
    },
    beep: (f, d, type, v, delay = 0, slide = 0) => { try { playTone(69 + Math.round(12 * Math.log2(f / 440)), type, d, v, delay); } catch { /* audio unavailable */ } },
    soundOn: () => !!audio && audio.state === "running" && music.value !== "off",
    toggleSound: on => { music.value = on ? "pulse" : "off"; try { localStorage.setItem("alien-tunnel-run-music", music.value); } catch { /* session choice only */ } },
    unlock: () => unlockMusic(),
    refreshMenu: () => { music.value = music.value === "off" ? musicDefault || "pulse" : music.value; },
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT;
      const S = Math.min(R.w, R.h);
      K.sky(c, W, H, t, ["#070919", "#10124c", "#070919"], 36);
      // radial tunnel rails converging on the centre, slowly rotating
      const cx = R.cx, cy = R.cy;
      c.save();
      c.strokeStyle = "#17345d"; c.lineWidth = 1;
      for (let k = 0; k < 24; k++) {
        const a = k * TAU / 24 + t * 0.15;
        c.beginPath(); c.moveTo(cx + Math.cos(a) * S * 0.1, cy + Math.sin(a) * S * 0.1);
        c.lineTo(cx + Math.cos(a) * S * 0.85, cy + Math.sin(a) * S * 0.85);
        c.strokeStyle = k % 3 === 0 ? "#2868a8" : "#17345d"; c.lineWidth = k % 3 === 0 ? 1.6 : 1; c.stroke();
      }
      c.restore();
      const pod = (x, y, r, tilt) => { // the game's pod hull, scaled
        c.save(); c.translate(x, y); c.rotate(tilt);
        c.fillStyle = "#43cfff55"; c.beginPath(); c.ellipse(0, r * 0.8, r * 0.56, r, 0, 0, TAU); c.fill();
        const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, "#247fa4"); g.addColorStop(0.52, "#a0ffe4"); g.addColorStop(1, "#2ba988");
        c.fillStyle = g; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 1.2, r * 0.25, r * 0.7, r * 0.7);
        c.lineTo(-r * 0.7, r * 0.7); c.quadraticCurveTo(-r * 1.2, r * 0.25, 0, -r); c.fill();
        CHARS.draw(c, "jelly", 0, -r * 0.1, r * 0.5, t);
        c.restore();
      };
      const ring = (x, y, r, opening, alpha = 1) => { // a barrier ring with a gap, seen head-on
        const wdt = Math.max(3, r * 0.17);
        c.save(); c.globalAlpha = alpha;
        for (const [stroke, th] of [["#311831", wdt + 3], ["#b93156", wdt], ["#ff7d88", wdt * 0.36]]) {
          c.beginPath(); c.arc(x, y, r, opening + 0.5, opening + TAU - 0.5); c.lineWidth = th; c.strokeStyle = stroke; c.stroke();
        }
        c.beginPath(); c.arc(x, y, r, opening + TAU - 0.5, opening + 0.5 + TAU); c.strokeStyle = "#80f9d7"; c.lineWidth = Math.max(1, wdt * 0.19); c.stroke();
        c.restore();
      };
      const coin = (x, y, r) => { c.fillStyle = "#ffda69"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = "#966525"; c.lineWidth = Math.max(1, r * 0.2); c.stroke(); };
      const boulder = (x, y, r, rot) => {
        c.save(); c.translate(x, y); c.rotate(rot);
        const pts = [[-1, -.3], [-.62, -.84], [.16, -.94], [.8, -.61], [1, .19], [.55, .81], [-.34, .9], [-.86, .49]];
        c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px * r, py * r) : c.moveTo(px * r, py * r)); c.closePath();
        c.fillStyle = "#677189"; c.fill(); c.strokeStyle = "#b1bdd6"; c.lineWidth = Math.max(1, r * 0.08); c.stroke();
        c.restore();
      };
      if (lv < 3) {
        // head-on view like the real game: rings close in on the centre and the pod orbits to line up with each gap
        const rr = S * 0.44;
        c.beginPath(); c.arc(cx, cy, rr * 1.12, 0, TAU); c.strokeStyle = "#2868a8"; c.lineWidth = 2; c.stroke();
        const approach = K.clamp(b / HIT);
        const ringR = K.lerp(rr * 1.35, rr * 0.3, approach); // the barrier grows as it rushes toward us
        const gapA = Math.PI / 2 + Math.sin(lv * 2.3 + 1) * 0.9; // where the opening sits on the ring
        // the pod orbits the outer rail, swings into the opening, then shrinks through the ring at the hit
        const podA = K.lerp(gapA + 1.8, gapA, K.clamp(approach / 0.72));
        const podOrbit = K.lerp(rr, ringR, K.clamp((approach - 0.72) / 0.28));
        if (lv === 1) { // boulders riding the ring away from the opening
          for (const off of [1.9, -1.9]) boulder(cx + Math.cos(gapA + off) * ringR, cy + Math.sin(gapA + off) * ringR, S * 0.07, t * 0.9 + off);
        }
        if (lv === 2) { // coins strung along the gap side of the ring
          for (let k = 0; k < 5; k++) {
            const a = gapA + (k - 2) * 0.22, cr = K.lerp(rr * 0.5, ringR, approach);
            coin(cx + Math.cos(a) * cr, cy + Math.sin(a) * cr, Math.max(2.5, S * 0.028));
          }
        }
        // motion streaks behind the pod
        c.strokeStyle = "#82eeff"; c.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          const a = podA + 0.5 + k * 0.16, r1 = podOrbit, r2 = r1 + S * 0.06 * (0.4 + approach);
          c.globalAlpha = 0.5 - k * 0.07;
          c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke();
        }
        c.globalAlpha = 1;
        const px2 = cx + Math.cos(podA) * podOrbit, py2 = cy + Math.sin(podA) * podOrbit;
        pod(px2, py2, S * 0.085, podA - Math.PI / 2);
        if (lv === 0 && approach > 0.35) A.play("w0", "whoosh2");
        if (lv === 1 && approach > 0.3) A.play("w1", "whoosh2");
        if (b >= HIT) {
          A.play("r" + lv, lv === 2 ? "coin" : "ring");
          K.burst(c, cx, cy - rr * 0.55, S * 0.15, (b - HIT) / 0.42, BEATS[lv].word, BEATS[lv].col);
        }
      } else {
        // top-down mini tunnel, like the real game: the pod orbits while rings close in
        const rr = S * 0.42, pr = S * 0.3;
        c.beginPath(); c.arc(cx, cy, rr * 1.15, 0, TAU); c.strokeStyle = "#2868a8"; c.lineWidth = 2; c.stroke();
        const podA = Math.PI / 2 + Math.sin(t * 2.4) * 0.7; // the pod swings around the ring
        const zoom = K.clamp((b - HIT) / 0.4);
        for (let k = 0; k < 3; k++) {
          const depth = ((k * 0.34 + t * 0.5 + zoom) % 1);
          const r2 = K.lerp(rr * 0.2, rr * 1.1, depth), opening = Math.PI / 2 + Math.sin(k * 2.1) * 0.8;
          ring(cx, cy, r2, opening, 1 - depth * 0.55);
          const ca = opening - 0.5 - 0.3;
          coin(cx + Math.cos(ca) * r2, cy + Math.sin(ca) * r2, Math.max(2, r2 * 0.07));
        }
        // motion streaks at full speed
        c.strokeStyle = "#82eeff"; c.lineWidth = 2;
        for (let k = 0; k < 10; k++) {
          const a = k * TAU / 10 + 0.3, r1 = pr * 1.05, r2 = r1 + S * (0.08 + 0.1 * zoom);
          c.globalAlpha = 0.4 + 0.4 * Math.sin(t * 6 + k);
          c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke();
        }
        c.globalAlpha = 1;
        const px2 = cx + Math.cos(podA) * pr, py2 = cy + Math.sin(podA) * pr;
        pod(px2, py2, S * 0.08, podA - Math.PI / 2);
        if (b >= HIT) { A.play("r3", "ring"); K.burst(c, cx, cy - pr * 0.5, S * 0.15, (b - HIT) / 0.42, BEATS[3].word, BEATS[3].col); }
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();