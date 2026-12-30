// ---------- Boot intro (same style as the Alien Defense, Bowling, Pool and Dr. Alien intros) ----------
// Plays for about 6 seconds on every load, then fades into the menu. Skip button / Enter / Space / Esc skip it.
// Sound starts on its own when the browser allows it; otherwise it starts on the first tap or key press.
function arcadeIntro(cfg) {
  const DUR = 6.2, HIT = 0.55, BEAT = 1.25, INK = "#0a0f22";
  const FONT = '"Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
  const css = document.createElement("style");
  css.textContent = `#arcadeIntro{position:fixed;inset:0;z-index:9000;background:${cfg.bg || "#070b16"};overflow:hidden;touch-action:none;transition:opacity .45s ease}
#arcadeIntro.leaving{opacity:0;pointer-events:none}#arcadeIntro canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#arcadeIntro button{position:absolute;top:max(12px,env(safe-area-inset-top));z-index:1;min-height:38px;padding:7px 12px;border-radius:10px;border:1px solid #ffffff40;background:#0b1230cc;color:#eef2ff;font:700 14px system-ui,sans-serif;cursor:pointer}
#arcadeIntro [data-k=skip]{left:max(12px,env(safe-area-inset-left))}#arcadeIntro [data-k=sound]{right:max(12px,env(safe-area-inset-right))}`;
  document.head.appendChild(css);
  const root = document.createElement("div");
  root.id = "arcadeIntro";
  root.innerHTML = `<canvas aria-hidden="true"></canvas><button type="button" data-k="skip">Skip intro</button><button type="button" data-k="sound">🔇 Sound: Off</button>`;
  document.body.appendChild(root);
  const canvas = root.querySelector("canvas"), skipBtn = root.querySelector("[data-k=skip]"), soundBtn = root.querySelector("[data-k=sound]");

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const hash = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const easeOutBack = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
  function easeOutBounce(x) {
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const m = f < 0 ? 0 : 255, a = Math.abs(f);
    return `rgb(${Math.round(r + (m - r) * a)},${Math.round(g + (m - g) * a)},${Math.round(b + (m - b) * a)})`;
  }
  function txt(c, str, x, y, size, col, opts = {}) {
    c.save(); c.font = `${opts.weight || 900} ${size}px ${FONT}`; c.textAlign = opts.align || "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    if (opts.max) { const w = c.measureText(str).width; if (w > opts.max) { const k = opts.max / w; c.translate(x, y); c.scale(k, k); x = 0; y = 0; } }
    if ((opts.outline ?? 0.24) > 0) { c.lineWidth = size * (opts.outline ?? 0.24); c.strokeStyle = INK; c.strokeText(str, x, y + size * 0.07); c.strokeText(str, x, y); }
    const g = c.createLinearGradient(0, y - size / 2, 0, y + size / 2); g.addColorStop(0, col[0]); g.addColorStop(1, col[1] || col[0]);
    c.fillStyle = g; c.fillText(str, x, y); c.restore();
  }
  function wordWidth(c, word, size) { c.save(); c.font = `900 ${size}px ${FONT}`; const w = [...word].reduce((a, ch) => a + c.measureText(ch).width + size * 0.04, 0); c.restore(); return w; }
  function bounceWord(c, word, cx, y, size, t, start, col, onLand) {
    c.save(); c.font = `900 ${size}px ${FONT}`; const sp = size * 0.04;
    const widths = [...word].map(ch => c.measureText(ch).width + sp), total = widths.reduce((a, b) => a + b, 0); c.restore();
    let x = cx - total / 2;
    [...word].forEach((ch, i) => {
      const lt = t - start - i * 0.07, w = widths[i];
      if (lt > 0 && ch !== " ") {
        const k = Math.min(1, lt / 0.55), drop = (1 - easeOutBounce(k)) * size * 2.2;
        const sq = lt < 0.6 ? 1 + 0.18 * Math.sin(Math.min(1, lt / 0.6) * Math.PI * 3) * (1 - k) : 1;
        if (lt >= 0.2 && onLand) onLand(i);
        c.save(); c.translate(x + w / 2, y - drop + Math.sin(t * 3 + i * 0.8) * size * 0.03); c.rotate(Math.sin(t * 2 + i) * 0.04); c.scale(1 / sq, sq);
        txt(c, ch, 0, 0, size, col); c.restore();
      }
      x += w;
    });
  }
  function ribbon(c, x, y, w, h, label, col) {
    c.save(); c.lineJoin = "round"; c.lineWidth = h * 0.14; c.strokeStyle = INK;
    for (const sg of [-1, 1]) {
      c.beginPath(); c.moveTo(x + sg * w / 2, y - h * 0.3); c.lineTo(x + sg * (w / 2 + h * 0.6), y - h * 0.3); c.lineTo(x + sg * (w / 2 + h * 0.4), y + h * 0.1);
      c.lineTo(x + sg * (w / 2 + h * 0.6), y + h * 0.5); c.lineTo(x + sg * w / 2, y + h * 0.5); c.closePath(); c.fillStyle = shade(col, -0.35); c.fill(); c.stroke();
    }
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h * 0.2); c.fillStyle = col; c.fill(); c.stroke(); c.restore();
    txt(c, label, x, y, h * 0.6, ["#ffffff", "#eef3ff"], { outline: 0.22, max: w - h * 0.4 });
  }
  function starPath(c, x, y, r, n = 8, inner = 0.45) {
    c.beginPath();
    for (let k = 0; k < n * 2; k++) { const a = k * Math.PI / n - Math.PI / 2, rr = k % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath();
  }
  function sparkle(c, x, y, r, col = "#fff6d8") { starPath(c, x, y, r, 4, 0.3); c.fillStyle = col; c.fill(); }
  function burst(c, x, y, r, k, word, col) { // comic star-burst; k = 0..1 age
    const s = easeOutBack(Math.min(1, k * 3)) * (1 - Math.max(0, k - 0.6) / 0.4);
    if (s <= 0) return;
    c.save(); c.translate(x, y); c.rotate(k * 0.6); c.scale(s, s);
    starPath(c, 0, 0, r); c.fillStyle = col; c.fill(); c.lineWidth = r * 0.12; c.lineJoin = "round"; c.strokeStyle = INK; c.stroke();
    starPath(c, 0, 0, r * 0.6); c.fillStyle = "#ffffff"; c.fill(); c.restore();
    if (word) { c.save(); c.translate(x, y); c.scale(s, s); txt(c, word, 0, 0, r * 0.42, ["#ffffff", shade(col, 0.2)], { outline: 0.24, max: r * 1.9 }); c.restore(); }
  }
  function sky(c, W, H, t, cols, stars = 40) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, cols[0]); g.addColorStop(0.6, cols[1]); g.addColorStop(1, cols[2]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < stars; i++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + i); c.globalAlpha = 0.3 + 0.6 * tw; const x = hash(i) * W, y = hash(i + 50) * H;
      if (hash(i + 99) < 0.2) sparkle(c, x, y, 2 + 2 * hash(i + 7)); else { c.fillStyle = "#fff6d8"; c.fillRect(x, y, 1.5, 1.5); }
    }
    c.globalAlpha = 1;
  }
  // a little flying saucer, side view; tilt in radians
  function saucer(c, x, y, r, t, col = "#4fd1ff", tilt = 0, pilot = "blip") {
    c.save(); c.translate(x, y); c.rotate(tilt);
    c.fillStyle = "rgba(160,235,255,0.25)"; c.beginPath(); c.arc(0, -r * 0.18, r * 0.52, Math.PI, 0); c.fill();
    if (pilot && typeof CHARS !== "undefined") { c.save(); c.beginPath(); c.arc(0, -r * 0.18, r * 0.5, Math.PI, 0); c.clip(); CHARS.draw(c, pilot, 0, -r * 0.2, r * 0.26, t); c.restore(); }
    c.strokeStyle = "rgba(220,250,255,0.8)"; c.lineWidth = Math.max(1.5, r * 0.06); c.beginPath(); c.arc(0, -r * 0.18, r * 0.52, Math.PI, 0); c.stroke();
    const g = c.createLinearGradient(0, -r * 0.3, 0, r * 0.3); g.addColorStop(0, "#dfe6f5"); g.addColorStop(1, "#6f7ea3");
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r, r * 0.34, 0, 0, Math.PI * 2); c.fill();
    c.lineWidth = Math.max(1.5, r * 0.08); c.strokeStyle = INK; c.stroke();
    for (let k = 0; k < 5; k++) { const on = Math.floor(t * 6 + k) % 2 === 0; c.fillStyle = on ? col : shade(col, -0.6); c.beginPath(); c.arc((k - 2) * r * 0.38, r * 0.06, r * 0.08, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  const kit = { clamp, lerp, hash, easeOutBack, easeOutBounce, shade, txt, burst, sparkle, starPath, sky, saucer, INK, FONT, HIT, BEAT };

  // ----- sound -----
  let fired = new Set(), lastBeat = -1, beatT = 0, mode = "off", t0 = 0, raf = 0, musicStep = 0;
  const beep = (...a) => { try { cfg.beep(...a); } catch (e) { /* audio unavailable */ } };
  const canPlay = () => !document.hidden && cfg.soundOn();
  const SOUNDS = Object.assign({
    plink: i => beep(880 * 2 ** ((i % 6) * 2 / 12), 0.07, "triangle", 0.035),
    whoosh: () => [330, 440, 554, 660].forEach((f, i) => beep(f, 0.08, "sine", 0.03, i * 0.03)),
    shoot: () => { beep(620, 0.09, "square", 0.03); beep(930, 0.07, "square", 0.025, 0.04); },
    hit: () => { beep(180, 0.16, "sawtooth", 0.05); beep(660, 0.1, "triangle", 0.05, 0.05); beep(990, 0.12, "triangle", 0.045, 0.1); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.24, "triangle", 0.05, i * 0.09)); beep(1319, 0.5, "sine", 0.04, 0.42); },
  }, cfg.sounds || {});
  function play(key, name, ...args) { if (fired.has(key)) return; fired.add(key); if (canPlay() && SOUNDS[name]) SOUNDS[name](...args); }
  // "Rocket Hop": the chiptune loop the other Alien Arcade intros use
  const BPM = 126, STEP = 60 / BPM / 2;
  const BASS = [43, null, 43, 50, null, 50, 47, null, 48, null, 48, 55, null, 55, 50, null, 43, null, 43, 50, null, 50, 47, null, 45, null, 47, null, 48, null, 50, null];
  const MELODY = [79, null, 83, null, 86, null, 83, 81, 79, null, null, 76, 78, null, 79, null, 81, null, 83, null, 86, null, 88, 86, 83, null, 81, null, 79, null, null, null];
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function music(t) {
    if (!canPlay() || cfg.music === false) { musicStep = Math.ceil(t / STEP); return; }
    while (musicStep * STEP < t + 0.12) {
      const k = musicStep % 32, delay = Math.max(0, musicStep * STEP - t);
      if (musicStep * STEP >= t - 0.05) {
        if (BASS[k] != null) beep(hz(BASS[k]), STEP * 1.6, "triangle", 0.05, delay);
        if (MELODY[k] != null) beep(hz(MELODY[k] + (cfg.transpose || 0)), STEP * 1.4, "square", 0.018, delay);
        if (k % 8 === 0 || k === 10 || k === 26) beep(150, 0.14, "sine", 0.09, delay, 0.3);
        if (k % 8 === 4) beep(1800, 0.05, "square", 0.012, delay);
      }
      musicStep++;
    }
  }
  const soundLabel = () => cfg.soundOn() ? "🔊 Sound: On" : "🔇 Sound: Off";
  function refreshSound() { const s = soundLabel(); if (soundBtn.textContent !== s) soundBtn.textContent = s; }
  soundBtn.addEventListener("click", () => {
    if (cfg.toggleSound && cfg.soundOn()) cfg.toggleSound(false);
    else { if (cfg.toggleSound) cfg.toggleSound(true); cfg.unlock(); }
    if (cfg.refreshMenu) cfg.refreshMenu();
    refreshSound();
  });
  // autoplay: try right away; if the browser blocks it, the first tap or key press anywhere starts it
  const wake = () => { if (mode === "play") cfg.unlock(); };

  // ----- the frame -----
  function draw(c, W, H, t) {
    const p = Math.min(1, t / 5), lv = clamp(Math.floor(p * 4), 0, 3), b = p >= 1 ? 1 : (p * 4) % 1, beat = cfg.beats[lv];
    if (lv !== lastBeat) { if (lastBeat >= 0) play("w" + lv, "whoosh"); lastBeat = lv; beatT = t; }
    const y0 = H * 0.33, y1 = H * 0.77, w = Math.min(W * 0.92, (y1 - y0) * 2.4);
    const R = { x0: (W - w) / 2, x1: (W + w) / 2, y0, y1, w, h: y1 - y0, cx: W / 2, cy: (y0 + y1) / 2 };
    c.save(); cfg.scene(c, W, H, t, { p, lv, b, R, beat, play, kit }); c.restore();
    // title: words bounce in, shrunk to fit narrow screens
    const size = Math.min(W * 0.16, H * 0.075), ty = H * 0.11;
    const [w1, w2] = cfg.title, s1 = Math.min(size * (cfg.titleScale?.[0] ?? 0.78), W * 0.9 / wordWidth(c, w1, 1)), s2 = Math.min(size * (cfg.titleScale?.[1] ?? 1), W * 0.9 / wordWidth(c, w2, 1));
    bounceWord(c, w1, W / 2, ty, s1, t, 0.15, cfg.titleColors[0], i => play("a" + i, "plink", i));
    bounceWord(c, w2, W / 2, ty + size * 0.95, s2, t, 0.42, cfg.titleColors[1], i => play("b" + i, "plink", i + 3));
    const bs = easeOutBack(clamp((t - beatT) / 0.45));
    c.save(); c.translate(W / 2, ty + size * 1.95); c.scale(bs, bs);
    ribbon(c, 0, 0, Math.min(W * 0.62, 330), H < 500 ? Math.max(18, size * 0.5) : Math.max(26, size * 0.42), beat.label, beat.ribbon || beat.col);
    c.restore();
    const bw = Math.min(W * 0.82, 440), bh = Math.max(H < 500 ? 22 : 30, H * 0.045), bx = (W - bw) / 2, by = Math.min(H * 0.84, H - bh * 2.5);
    if (p < 1) {
      c.beginPath(); c.roundRect(bx, by + bh * 0.15, bw, bh, bh / 2); c.fillStyle = "rgba(0,0,0,0.35)"; c.fill();
      c.beginPath(); c.roundRect(bx, by, bw, bh, bh / 2); c.fillStyle = INK; c.fill();
      const ix = bx + bh * 0.16, iy = by + bh * 0.16, iw = bw - bh * 0.32, ih = bh * 0.68, fw = Math.max(ih, iw * p);
      c.save(); c.beginPath(); c.roundRect(ix, iy, fw, ih, ih / 2); c.clip();
      const g = c.createLinearGradient(ix, 0, ix + iw, 0); cfg.barColors.forEach((col, i) => g.addColorStop(i / (cfg.barColors.length - 1), col));
      c.fillStyle = g; c.fillRect(ix, iy, fw, ih);
      c.fillStyle = "rgba(255,255,255,0.22)";
      for (let sx = ix - ih * 2 + ((t * 40) % (ih * 1.4)); sx < ix + fw; sx += ih * 1.4) { c.beginPath(); c.moveTo(sx, iy + ih); c.lineTo(sx + ih * 0.7, iy + ih); c.lineTo(sx + ih * 1.4, iy); c.lineTo(sx + ih * 0.7, iy); c.fill(); }
      c.restore();
      txt(c, Math.round(p * 100) + "%", bx + bw / 2, by + bh / 2, bh * 0.62, ["#ffffff", "#e3e9ff"], { outline: 0.28 });
      if (typeof CHARS !== "undefined") CHARS.draw(c, cfg.runner || "runner", bx + bh * 0.4 + (bw - bh * 0.8) * p, by - bh * 0.62 - Math.abs(Math.sin(t * 9)) * 5, bh * 0.5, t, 0, 0);
      txt(c, cfg.tips[Math.floor(t / 2.5) % cfg.tips.length], W / 2, by + bh * 1.75, Math.max(13, size * 0.22), ["#ffffff", "#d7dcff"], { outline: 0.2, max: W * 0.9 });
    } else {
      play("win", "win");
      const k = ((t - 5) % 1.2) / 1.2;
      burst(c, W / 2, by + bh / 2, Math.min(W, H) * 0.12, Math.min(k, 0.59), null, cfg.finale.col);
      txt(c, cfg.finale.word, W / 2, by + bh / 2, Math.min(W, H) * 0.075, ["#ffffff", cfg.finale.col], { outline: 0.22, max: W * 0.8 });
    }
  }
  function frame(now) {
    if (mode !== "play") return;
    const d = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); }
    const c = canvas.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0);
    const t = (now - t0) / 1000;
    if (Math.floor(t * 2) !== Math.floor((t - 0.02) * 2)) cfg.unlock(); // keep asking: some browsers allow audio a moment later
    music(t);
    draw(c, W, H, Math.min(t, DUR));
    refreshSound();
    if (t >= DUR) finish(); else raf = requestAnimationFrame(frame);
  }
  function finish() {
    if (mode !== "play") return;
    mode = "leaving"; cancelAnimationFrame(raf);
    root.classList.add("leaving");
    window.removeEventListener("keydown", onKey, true);
    document.removeEventListener("pointerdown", wake, true);
    if (cfg.onDone) cfg.onDone();
    setTimeout(() => { root.hidden = true; mode = "off"; }, 450);
  }
  function onKey(event) {
    if (mode !== "play") return;
    event.stopPropagation(); // the menu underneath must not react
    cfg.unlock();
    if (event.key === "Enter" || event.key === " " || event.key === "Escape") { event.preventDefault(); finish(); }
  }
  skipBtn.addEventListener("click", finish);
  function start() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { root.hidden = true; return; }
    mode = "play"; t0 = performance.now(); fired = new Set(); lastBeat = -1; musicStep = 0;
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", wake, true);
    cfg.unlock();
    refreshSound();
    raf = requestAnimationFrame(frame);
  }
  return { start, draw, kit };
}
