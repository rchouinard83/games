// "Fence Them In": force beams shoot across the ice, locking off empty space until the aliens are squeezed into a corner.
(() => {
  const CUTS = [
    { v: true, o: [0.7, 0.45], lock: [0.7, 0, 1, 1], word: "30%" },
    { v: false, o: [0.35, 0.6], lock: [0, 0.6, 0.7, 1], word: "58%" },
    { v: true, o: [0.3, 0.3], lock: [0, 0, 0.3, 0.6], word: "76%" },
  ];
  const FREE = [[0, 0, 1, 1], [0, 0, 0.7, 1], [0, 0, 0.7, 0.6], [0.3, 0, 0.7, 0.6]]; // free space before cut i is FREE[i]
  const WHO = [{ id: "blip", sx: 0.9, sy: 0.7, px: 0.2, py: 0.5 }, { id: "runner", sx: 1.4, sy: 1.1, px: 1.1, py: 0.1 }, { id: "goo", sx: 0.7, sy: 1.5, px: 0.6, py: 1.3 }];
  const tri = u => Math.abs(((u % 2) + 2) % 2 - 1);
  const intro = arcadeIntro({
    bg: "#060c1c",
    title: ["ALIEN", "LOCKDOWN"],
    titleColors: [["#fff6c8", "#ffd25d"], ["#e2f7ff", "#4fd1ff"]],
    beats: [
      { label: "FENCE THEM IN", ribbon: "#2a9fd6" }, { label: "NARROW IT DOWN", ribbon: "#d69a1c" },
      { label: "SQUEEZE!", ribbon: "#2fbf6b" }, { label: "LOCKDOWN!", ribbon: "#d9559f" },
    ],
    barColors: ["#4fd1ff", "#ffd25d", "#5dff9b"], runner: "runner",
    finale: { word: "SEALED!", col: "#4fd1ff" },
    tips: ["Swipe across the arena to fire a force beam.", "Beams grow both ways from your finger.", "An alien touching an unfinished beam breaks it.",
      "Any space with no alien in it locks down.", "Clear 75% on Easy, 85% Medium, 90% Hard."],
    sounds: { shoot: () => { tone(500, 0.35, "sawtooth", 0.025, 2, 0); } },
    beep: (f, d, type, v, delay = 0, slide = 0) => tone(f, d, type, v, slide, delay),
    soundOn: () => !!AC && AC.state === "running",
    unlock: () => audio(),
    scene(c, W, H, t, A) {
      const { lv, b, R, kit: K } = A, HIT = K.HIT;
      K.sky(c, W, H, t, ["#060c1c", "#0c1830", "#060c1c"], 30);
      const aw = Math.min(R.w, R.h * 1.75), ah = Math.min(R.h, aw / 1.75), ax = W / 2 - aw / 2, ay = R.y0 + (R.h - ah) / 2;
      const X = u => ax + u * aw, Y = v => ay + v * ah;
      const g = c.createLinearGradient(0, ay, 0, ay + ah); g.addColorStop(0, "#17345f"); g.addColorStop(1, "#0d1d3c");
      c.fillStyle = g; c.beginPath(); c.roundRect(ax, ay, aw, ah, 8); c.fill();
      c.strokeStyle = "rgba(200,240,255,0.08)"; c.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) { const x = X(K.hash(i)), y = Y(K.hash(i + 9)); c.beginPath(); c.moveTo(x, y); c.lineTo(x + aw * 0.06, y + ah * 0.05); c.lineTo(x + aw * 0.09, y + ah * 0.02); c.stroke(); }
      // locked-down areas: icy hatched fill that flashes when it snaps shut
      CUTS.forEach((cut, i) => {
        if (!(i < lv || (i === lv && b >= HIT))) return;
        const [u0, v0, u1, v1] = cut.lock, fresh = i === lv ? K.clamp(1 - (b - HIT) / 0.3) : 0;
        c.save(); c.beginPath(); c.rect(X(u0), Y(v0), X(u1) - X(u0), Y(v1) - Y(v0)); c.clip();
        c.fillStyle = `rgba(79,209,255,${0.3 + 0.55 * fresh})`; c.fill();
        c.strokeStyle = "rgba(220,248,255,0.28)"; c.lineWidth = 2;
        for (let d = -ah; d < aw; d += ah * 0.09) { c.beginPath(); c.moveTo(ax + d, ay); c.lineTo(ax + d + ah, ay + ah); c.stroke(); }
        c.restore();
        c.strokeStyle = "#bff2ff"; c.lineWidth = Math.max(2, ah * 0.012); c.strokeRect(X(u0), Y(v0), X(u1) - X(u0), Y(v1) - Y(v0));
      });
      c.strokeStyle = "rgba(79,209,255,0.7)"; c.lineWidth = Math.max(2, ah * 0.015); c.beginPath(); c.roundRect(ax, ay, aw, ah, 8); c.stroke();
      // the growing beam: cyan one way, gold the other, like the game
      const beam = (x1, y1, x2, y2, col) => {
        c.save(); c.lineCap = "round"; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = ah * 0.05; c.lineWidth = Math.max(3, ah * 0.025);
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x2, y2, Math.max(3, ah * 0.02), 0, Math.PI * 2); c.fill(); c.restore();
      };
      if (lv < 3 && b >= 0.08 && b < HIT) {
        A.play("s" + lv, "shoot");
        const cut = CUTS[lv], F = FREE[lv], k = (b - 0.08) / (HIT - 0.08), [ou, ov] = cut.o;
        if (cut.v) { beam(X(ou), Y(ov), X(ou), Y(K.lerp(ov, F[1], k)), "#4fd1ff"); beam(X(ou), Y(ov), X(ou), Y(K.lerp(ov, F[3], k)), "#ffd25d"); }
        else { beam(X(ou), Y(ov), X(K.lerp(ou, F[0], k)), Y(ov), "#4fd1ff"); beam(X(ou), Y(ov), X(K.lerp(ou, F[2], k)), Y(ov), "#ffd25d"); }
      }
      // aliens bounce inside the space that is still open (they drift out of the beam's way first)
      const from = FREE[Math.min(lv, 3)], to = FREE[Math.min(lv + 1, 3)], mk = lv < 3 ? K.clamp(b / 0.25) : 1;
      const reg = from.map((v, i) => K.lerp(v, to[i], mk)), as = ah * 0.075;
      WHO.forEach((a, i) => {
        const mx = as * 1.2 / aw, my = as * 1.2 / ah;
        const x = X(reg[0] + mx + tri(t * a.sx * 0.5 + a.px) * Math.max(0, reg[2] - reg[0] - 2 * mx));
        const y = Y(reg[1] + my + tri(t * a.sy * 0.5 + a.py) * Math.max(0, reg[3] - reg[1] - 2 * my)) + as * 0.4;
        const dizzy = lv === 3 && b >= HIT;
        CHARS.draw(c, a.id, x, y, as, t * (dizzy ? 2 : 1) + i, dizzy ? Math.abs(Math.sin(t * 8 + i)) * as * 0.3 : 0, Math.sin(t * 3 + i) * 0.1);
        if (dizzy) for (let s2 = 0; s2 < 3; s2++) { const an = t * 5 + s2 * 2.1; K.sparkle(c, x + Math.cos(an) * as * 0.7, y - as * 1.4 + Math.sin(an) * as * 0.2, as * 0.18, "#ffd25d"); }
      });
      if (b >= HIT) {
        A.play("h" + lv, "hit");
        if (lv < 3) { const [u0, v0, u1, v1] = CUTS[lv].lock; K.burst(c, X((u0 + u1) / 2), Y((v0 + v1) / 2), ah * 0.2, (b - HIT) / 0.42, CUTS[lv].word, "#4fd1ff"); }
        else K.burst(c, X(0.5), Y(0.35), ah * 0.26, (b - HIT) / 0.42, "LOCKED!", "#ffd25d");
      }
    },
  });
  window.__arcadeIntro = intro;
  intro.start();
})();
