// "Hold the Line": one wave per sector. Intercept a meteor, lead a fast probe, catch three meteors in one chain
// blast, then crack an armored meteor with two blasts. The cities below stay lit. Uses the game's SECTORS colours.
(() => {
  const TAU = Math.PI * 2;
  const tick = (f, d, type, v, delay = 0, slide = 0) => {
    if (!sound || !audio || audio.state !== "running") return;
    const t0 = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + d + 0.05);
  };
  // each wave: threats [where they are on the beat (fractions), velocity, kind] and the shots [fire time, blast time]
  const WAVES_ = [
    { threats: [{ at: [0.62, 0.42], v: [-0.08, 0.45] }], shots: [[0.22, 0.4]], word: "BOOM!" },
    { threats: [{ at: [0.32, 0.5], v: [0.35, 0.9], probe: true }], shots: [[0.25, 0.42]], word: "LEAD IT!" },
    { threats: [{ at: [0.48, 0.4], v: [0.05, 0.4] }, { at: [0.56, 0.36], v: [-0.06, 0.42] }, { at: [0.52, 0.47], v: [0.02, 0.38] }], shots: [[0.22, 0.4]], word: "CHAIN ×3!" },
    { threats: [{ at: [0.7, 0.45], v: [-0.12, 0.35], armor: true }], shots: [[0.04, 0.2], [0.28, 0.42]], word: "ARMOR DOWN!" },
  ];
  const intro = arcadeIntro({
    bg: "#0b142c",
    title: ["ORBIT", "GUARD"], titleScale: [0.85, 1.05],
    titleColors: [["#e0fff8", "#74eed5"], ["#fff6c8", "#ffd25d"]],
    beats: SECTORS.slice(0, 4).map((s, i) => ({ label: s.name.toUpperCase(), ribbon: ["#2a8fa0", "#8a4fd6", "#c9402f", "#2a7fd6"][i] })),
    barColors: ["#74eed5", "#e7a4ff", "#ff916c", "#7edccc"],
    finale: { word: "CITIES SAFE!", col: "#74eed5" },
    tips: ["Tap ahead of a rocket to blast it.", "Close hits can chain.", "Armor takes two blasts.",
      "Probes are fast: lead them even more.", "Survive three waves. Each city standing earns a star."],
    sounds: { shoot: () => tick(880, 0.12, "triangle", 0.04, 0, 0.5), hit: () => { tick(120, 0.35, "sawtooth", 0.05, 0, 0.4); tick(660, 0.12, "triangle", 0.04, 0.05); } },
    beep: tick,
    soundOn: () => sound && !!audio && audio.state === "running",
    toggleSound: on => { sound = on; save(); },
    unlock: () => wakeAudio(),
    refreshMenu: () => document.querySelectorAll('button[data-act="sound"]').forEach(b => { b.textContent = `Sound: ${sound ? "On" : "Off"}`; }),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT, BEAT = K.BEAT, sec = SECTORS[lv], wave = WAVES_[lv];
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sec.sky[0]); g.addColorStop(0.8, sec.sky[1]); g.addColorStop(1, sec.sky[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = "#a9c5dd"; for (let i = 0; i < 60; i++) c.fillRect(K.hash(i) * W, K.hash(i + 60) * H * 0.85, 1.3, 1.3);
      const X = u => R.x0 + u * R.w, Y = v => R.y0 + v * R.h, ground = Y(0.9);
      const mr = R.h * 0.18, mg = c.createRadialGradient(X(0.82) - mr * 0.3, Y(0.12) - mr * 0.3, 2, X(0.82), Y(0.12), mr);
      mg.addColorStop(0, sec.moon[0]); mg.addColorStop(1, sec.moon[1]); c.fillStyle = mg; c.beginPath(); c.arc(X(0.82), Y(0.12), mr, 0, TAU); c.fill();
      c.fillStyle = "#193c50"; for (let i = 0; i < 40; i++) { const h = R.h * (0.03 + ((i * 19) % 50) / 600); c.fillRect(X(i / 40), ground - h, R.w / 48, h); }
      c.fillStyle = "#102334"; c.fillRect(0, ground, W, H - ground);
      c.strokeStyle = "#6bd9cb"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, ground); c.lineTo(W, ground); c.stroke();
      for (const u of [0.12, 0.28, 0.72, 0.88]) for (let i = -2; i <= 2; i++) {
        const x = X(u) + i * R.w * 0.022, h = R.h * (0.05 + ((i + 2) * 13 % 28) / 300);
        c.fillStyle = "#18374b"; c.fillRect(x - R.w * 0.009, ground - h, R.w * 0.018, h);
        c.fillStyle = "#89f4df"; for (let y = ground - h + 4; y < ground - 2; y += 7) c.fillRect(x - 2, y, 4, 2);
      }
      const lx = X(0.5), ly = ground - 10;
      c.fillStyle = "#467d94"; c.beginPath(); c.roundRect(lx - 17, ground - 12, 34, 16, 4); c.fill(); c.fillStyle = "#b5f8eb"; c.fillRect(lx - 4, ground - 23, 8, 13);
      // threats: a streak and a glowing head, flying toward the cities until the blast catches them
      const blastR = R.h * 0.11;
      wave.threats.forEach((th, i) => {
        if (b >= HIT + i * 0.05) return;
        const dt = (b - HIT) * BEAT, x = X(th.at[0] + th.v[0] * dt), y = Y(th.at[1] + th.v[1] * dt);
        const tailX = X(th.at[0] + th.v[0] * (dt - 0.35)), tailY = Y(th.at[1] + th.v[1] * (dt - 0.35));
        c.strokeStyle = th.probe ? "#e7a4ff" : "#ff916c"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(tailX, tailY); c.lineTo(x, y); c.stroke();
        c.fillStyle = th.probe ? "#f6d5ff" : "#ffe6b1"; c.beginPath(); c.arc(x, y, th.probe ? 4.7 : 4, 0, TAU); c.fill();
        if (th.armor && b < wave.shots[0][1] + 0.12) { c.strokeStyle = "#ffde77"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.stroke(); }
      });
      // interceptors: a crosshair where you tap, the shot climbs, then the blast blooms on the target point
      wave.shots.forEach(([fire, blast], si) => {
        const th = wave.threats[0], dt = (blast + (HIT - blast) * (si === wave.shots.length - 1 ? 1 : 0) - HIT) * BEAT;
        const target = si === wave.shots.length - 1 ? [X(th.at[0]), Y(th.at[1])] : [X(th.at[0] + th.v[0] * (blast + 0.1 - HIT) * BEAT), Y(th.at[1] + th.v[1] * (blast + 0.1 - HIT) * BEAT)];
        if (b >= fire && b < blast) {
          A.play(`s${lv}_${si}`, "shoot");
          const k = (b - fire) / (blast - fire), sx = K.lerp(lx, target[0], k), sy = K.lerp(ly - 12, target[1], k);
          c.strokeStyle = "#76efdc"; c.lineWidth = 2; c.beginPath(); c.moveTo(K.lerp(lx, target[0], Math.max(0, k - 0.15)), K.lerp(ly - 12, target[1], Math.max(0, k - 0.15))); c.lineTo(sx, sy); c.stroke();
          c.strokeStyle = "#81b6be"; c.strokeRect(target[0] - 4, target[1] - 4, 8, 8);
        }
        const end = si === wave.shots.length - 1 ? HIT + 0.25 : blast + 0.2;
        if (b >= blast && b < end) {
          const k = (b - blast) / (end - blast), r = blastR * Math.sin(Math.PI * Math.min(1, k * 1.1));
          const bg = c.createRadialGradient(target[0], target[1], 0, target[0], target[1], Math.max(1, r)); bg.addColorStop(0, "rgba(255,255,255,0.95)"); bg.addColorStop(0.5, "rgba(118,239,220,0.7)"); bg.addColorStop(1, "rgba(118,239,220,0)");
          c.fillStyle = bg; c.beginPath(); c.arc(target[0], target[1], Math.max(1, r), 0, TAU); c.fill();
          if (si < wave.shots.length - 1) A.play(`c${lv}_${si}`, "plink", 2);
        }
        void dt;
      });
      if (lv === 2 && b >= HIT) wave.threats.forEach((th, i) => { // the chain: each caught meteor pops its own little blast
        const k = K.clamp((b - HIT - i * 0.05) / 0.25); if (k <= 0 || k >= 1) return;
        c.fillStyle = `rgba(255,200,140,${0.8 * (1 - k)})`; c.beginPath(); c.arc(X(th.at[0]), Y(th.at[1]), blastR * 0.6 * Math.sin(Math.PI * k), 0, TAU); c.fill();
      });
      if (b >= HIT) {
        A.play("h" + lv, "hit");
        const th = wave.threats[0];
        K.burst(c, X(th.at[0]), Y(th.at[1]) - R.h * 0.2, R.h * 0.14, (b - HIT) / 0.42, wave.word, lv === 1 ? "#e7a4ff" : "#74eed5");
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
