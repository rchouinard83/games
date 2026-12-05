// Cartoon loading screens (variations of "Fleet Approach" and "Route to Earth") + synthesized sound.
// Each draw(c, W, H, t, p, st, fx): t = seconds since this loop started, p = load 0..1,
// st = per-view state, fx = sound hooks (silent unless this view is the audible one).
"use strict";
const LOAD_TIME = 5, CYCLE = 7.5; // load for 5 s, then "tap to play" until the loop restarts

// ======================= sound =======================
const AUDIO = { ctx: null, master: null, musicGain: null, noise: null, on: false, song: null, step: 0, next: 0, timer: 0, hum: null };
function audioOn() {
  if (!AUDIO.ctx) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    AUDIO.master = ctx.createGain(); AUDIO.master.gain.value = 0.55; AUDIO.master.connect(comp);
    AUDIO.musicGain = ctx.createGain(); AUDIO.musicGain.gain.value = 0.45; AUDIO.musicGain.connect(AUDIO.master);
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AUDIO.ctx = ctx; AUDIO.noise = buf;
  }
  AUDIO.ctx.resume(); AUDIO.on = true;
}
function audioOff() { AUDIO.on = false; musicStop(); humSet(0); }
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
function tone(type, f0, f1, dur, vol, when = 0, out = AUDIO.master) {
  const ctx = AUDIO.ctx, t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02); return o;
}
function noise(dur, vol, filter, f0, f1, when = 0, out = AUDIO.master, q = 1) {
  const ctx = AUDIO.ctx, t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = AUDIO.noise; f.type = filter; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const PENTA = [0, 2, 4, 7, 9];
const SFX = {
  pew() { tone("square", 1100, 160, 0.16, 0.12); tone("sine", 1600, 300, 0.1, 0.06); },
  pop() { noise(0.18, 0.5, "bandpass", 2400, 400, 0, undefined, 0.8); tone("sine", 520, 70, 0.2, 0.35); tone("triangle", 1200, 900, 0.08, 0.12, 0.03); },
  boing(i = 0) { const f = midi(60 + PENTA[i % 5] + 12 * Math.floor(i / 5)), ctx = AUDIO.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(f * 0.6, t); o.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.08); o.frequency.exponentialRampToValueAtTime(f, t + 0.35);
    lfo.frequency.value = 22; lg.gain.value = f * 0.06; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(g); g.connect(AUDIO.master); o.start(t); lfo.start(t); o.stop(t + 0.42); lfo.stop(t + 0.42); },
  plink(i = 0) { const f = midi(72 + PENTA[i % 5] + 12 * Math.floor(i / 5)); tone("triangle", f, f, 0.18, 0.18); tone("sine", f * 2, f * 2, 0.1, 0.05); },
  boop(i = 0) { const f = midi(64 + PENTA[i % 5] + 12 * Math.floor(i / 5)); tone("sine", f * 1.5, f, 0.12, 0.25); tone("square", f, f, 0.05, 0.04); },
  tick(p) { tone("sine", 700 + 700 * p, 700 + 700 * p, 0.05, 0.08); },
  ding(i = 0) { const f = midi(84 + [0, 4, 7, 12][i % 4]); tone("sine", f, f, 0.6, 0.18); tone("sine", f * 2.01, f * 2.01, 0.3, 0.05); },
  whoosh(up = true) { noise(0.55, 0.35, "bandpass", up ? 300 : 3000, up ? 3500 : 300, 0, undefined, 2.5); },
  launch() { noise(0.7, 0.4, "lowpass", 400, 2500, 0, undefined, 1); tone("sawtooth", 90, 260, 0.6, 0.08); },
  thud() { tone("sine", 160, 40, 0.3, 0.55); noise(0.15, 0.3, "lowpass", 900, 200); },
  zap() { tone("sawtooth", 1800, 260, 0.2, 0.07); tone("square", 2400, 600, 0.12, 0.04); },
  jingle() { [72, 76, 79, 84].forEach((m, k) => { tone("square", midi(m), midi(m), 0.14, 0.09, k * 0.09); tone("triangle", midi(m), midi(m), 0.2, 0.15, k * 0.09); });
    [72, 76, 79, 84].forEach(m => tone("triangle", midi(m), midi(m), 0.9, 0.12, 0.38)); [96, 100, 103].forEach((m, k) => tone("sine", midi(m), midi(m), 0.4, 0.05, 0.45 + k * 0.08)); },
};
// a low engine hum for the mothership
function humSet(level, freq = 50) {
  if (!AUDIO.ctx) return;
  if (!AUDIO.hum && level > 0) {
    const ctx = AUDIO.ctx, g = ctx.createGain(), f = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator();
    f.type = "lowpass"; f.frequency.value = 380; a.type = "sawtooth"; b.type = "sawtooth"; g.gain.value = 0;
    a.connect(f); b.connect(f); f.connect(g); g.connect(AUDIO.master); a.start(); b.start(); AUDIO.hum = { g, a, b };
  }
  if (AUDIO.hum) { const t = AUDIO.ctx.currentTime; AUDIO.hum.g.gain.setTargetAtTime(level * 0.12, t, 0.1);
    AUDIO.hum.a.frequency.setTargetAtTime(freq, t, 0.2); AUDIO.hum.b.frequency.setTargetAtTime(freq * 1.503, t, 0.2); }
}
// ---- music: tiny 2-bar step sequencer ----
const _ = null;
const SONGS = {
  cartoon: { bpm: 136, lead: "square", bass: [48, _, 48, _, 55, _, 55, _, 57, _, 57, _, 53, _, 55, _, 48, _, 48, _, 55, _, 55, _, 53, _, 53, _, 55, _, 43, _],
    melody: [72, _, 76, 79, 77, _, 76, 74, 72, _, 74, 76, 79, _, _, _, 81, _, 79, 77, 76, _, 74, 72, 74, _, 76, 74, 72, _, _, _], kick: [0, 8, 16, 24], snare: [4, 12, 20, 28], hat: 2 },
  mothership: { bpm: 96, lead: "triangle", bass: [38, _, _, 38, _, _, 41, _, 36, _, _, 36, _, _, 40, _, 38, _, _, 38, _, _, 41, _, 43, _, _, 41, _, 40, _, _],
    melody: [74, _, _, 77, _, 76, _, _, 74, _, 72, _, 69, _, _, _, 74, _, _, 77, _, 79, _, 81, _, 79, _, 77, 76, _, _, _], kick: [0, 6, 16, 22], snare: [8, 24], hat: 4 },
  map: { bpm: 144, lead: "square", bass: [41, _, 53, _, 43, _, 55, _, 45, _, 57, _, 48, _, 60, _, 41, _, 53, _, 43, _, 55, _, 48, _, 46, _, 45, _, 43, _],
    melody: [77, 81, 84, 81, 79, _, 77, _, 76, 79, 81, 79, 77, _, _, _, 77, 81, 84, 86, 84, _, 81, _, 79, 81, 79, 76, 77, _, _, _], kick: [0, 4, 8, 12, 16, 20, 24, 28], snare: [4, 12, 20, 28], hat: 1 },
  rocket: { bpm: 126, lead: "sawtooth", bass: [43, _, 43, 50, _, 50, 47, _, 48, _, 48, 55, _, 55, 50, _, 43, _, 43, 50, _, 50, 47, _, 45, _, 47, _, 48, _, 50, _],
    melody: [79, _, 83, _, 86, _, 83, 81, 79, _, _, 76, 78, _, 79, _, 81, _, 83, _, 86, _, 88, 86, 83, _, 81, _, 79, _, _, _], kick: [0, 8, 10, 16, 24, 26], snare: [4, 12, 20, 28], hat: 2 },
};
function musicStart(name) {
  if (!AUDIO.on || !SONGS[name]) return; if (AUDIO.song === name) return; musicStop();
  AUDIO.song = name; AUDIO.step = 0; AUDIO.next = AUDIO.ctx.currentTime + 0.05;
  AUDIO.timer = setInterval(musicTick, 25);
}
function musicStop() { clearInterval(AUDIO.timer); AUDIO.timer = 0; AUDIO.song = null; }
function musicTick() {
  const S = SONGS[AUDIO.song]; if (!S) return; const ctx = AUDIO.ctx, stepDur = 60 / S.bpm / 4, out = AUDIO.musicGain;
  while (AUDIO.next < ctx.currentTime + 0.12) {
    const k = AUDIO.step % 32, when = AUDIO.next - ctx.currentTime;
    if (S.bass[k] != null) tone("triangle", midi(S.bass[k]), midi(S.bass[k]), stepDur * 1.8, 0.28, when, out);
    if (S.melody[k] != null) { tone(S.lead, midi(S.melody[k]), midi(S.melody[k]), stepDur * 1.5, S.lead === "sawtooth" ? 0.05 : 0.07, when, out); tone("sine", midi(S.melody[k] + 12), midi(S.melody[k] + 12), stepDur, 0.03, when, out); }
    if (S.kick.includes(k)) tone("sine", 150, 45, 0.18, 0.5, when, out);
    if (S.snare.includes(k)) noise(0.12, 0.22, "highpass", 1500, 1200, when, out);
    if (k % S.hat === 0) noise(0.03, 0.08, "highpass", 7000, 7000, when, out);
    AUDIO.step++; AUDIO.next += stepDur;
  }
}

// ======================= cartoon drawing kit =======================
const INK = "#160d2b", FONT = '"Lilita One", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
const easeOutBack = x => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
function easeOutBounce(x) { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; }
function cText(c, str, x, y, size, top, bot, opts = {}) { // bubbly outlined text
  c.save(); c.font = `${opts.weight || 400} ${size}px ${FONT}`; c.textAlign = opts.align || "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  if (opts.max) { const w = c.measureText(str).width; if (w > opts.max) { const k = opts.max / w; c.translate(x, y); c.scale(k, k); x = 0; y = 0; } }
  c.lineWidth = size * (opts.outline ?? 0.24); c.strokeStyle = INK; c.strokeText(str, x, y + size * 0.07); c.strokeText(str, x, y);
  const g = c.createLinearGradient(0, y - size / 2, 0, y + size / 2); g.addColorStop(0, top); g.addColorStop(1, bot || top);
  c.fillStyle = g; c.fillText(str, x, y); c.restore();
}
// letters drop in one by one and keep wobbling; calls onLand(i) once per letter
function bounceWord(c, word, cx, y, size, t, start, top, bot, onLand) {
  c.save(); c.font = `400 ${size}px ${FONT}`; const sp = size * 0.04;
  const widths = [...word].map(ch => c.measureText(ch).width + sp), total = widths.reduce((a, b) => a + b, 0); c.restore();
  let x = cx - total / 2;
  [...word].forEach((ch, i) => {
    const lt = t - start - i * 0.07, w = widths[i];
    if (lt > 0) {
      const k = Math.min(1, lt / 0.55), drop = (1 - easeOutBounce(k)) * size * 2.2, sq = lt < 0.6 ? 1 + 0.18 * Math.sin(Math.min(1, lt / 0.6) * Math.PI * 3) * (1 - k) : 1;
      if (lt >= 0.2 && onLand) onLand(i);
      c.save(); c.translate(x + w / 2, y - drop + Math.sin(t * 3 + i * 0.8) * size * 0.03); c.rotate(Math.sin(t * 2 + i) * 0.04); c.scale(1 / sq, sq);
      cText(c, ch, 0, 0, size, top, bot); c.restore();
    }
    x += w;
  });
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function chunkyBar(c, x, y, w, h, p, t, top, bot) {
  rrect(c, x, y + h * 0.15, w, h, h / 2); c.fillStyle = "rgba(0,0,0,0.35)"; c.fill();
  rrect(c, x, y, w, h, h / 2); c.fillStyle = INK; c.fill();
  const ix = x + h * 0.16, iy = y + h * 0.16, iw = w - h * 0.32, ih = h * 0.68;
  rrect(c, ix, iy, iw, ih, ih / 2); c.fillStyle = "#3a2c63"; c.fill();
  const fw = Math.max(ih, iw * p);
  c.save(); rrect(c, ix, iy, fw, ih, ih / 2); c.clip();
  const g = c.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(ix, iy, fw, ih);
  c.fillStyle = "rgba(255,255,255,0.22)"; for (let sx = ix - ih * 2 + ((t * 40) % (ih * 1.4)); sx < ix + fw; sx += ih * 1.4) { c.beginPath(); c.moveTo(sx, iy + ih); c.lineTo(sx + ih * 0.7, iy + ih); c.lineTo(sx + ih * 1.4, iy); c.lineTo(sx + ih * 0.7, iy); c.fill(); }
  c.fillStyle = "rgba(255,255,255,0.35)"; rrect(c, ix + ih * 0.3, iy + ih * 0.12, Math.max(0, fw - ih * 0.6), ih * 0.22, ih * 0.11); c.fill();
  c.restore();
  cText(c, Math.round(p * 100) + "%", x + w / 2, y + h / 2, h * 0.62, "#ffffff", "#e3e9ff", { outline: 0.28 });
}
function star(c, x, y, r, spikes = 5, inner = 0.5) { c.beginPath(); for (let k = 0; k < spikes * 2; k++) { const a = -Math.PI / 2 + k * Math.PI / spikes, rr = k % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
function burst(c, x, y, r, k, col = "#ffe45d") { // comic POW burst, k = 0..1 age
  const s = easeOutBack(Math.min(1, k * 3)) * (1 - Math.max(0, k - 0.6) / 0.4);
  if (s <= 0) return; c.save(); c.translate(x, y); c.rotate(k * 0.6); c.scale(s, s);
  star(c, 0, 0, r, 9, 0.55); c.fillStyle = col; c.fill(); c.lineWidth = r * 0.12; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
  star(c, 0, 0, r * 0.6, 9, 0.55); c.fillStyle = "#ffffff"; c.fill(); c.restore();
  if (k < 0.7) cText(c, "POW!", x, y - r * 0.05, r * 0.55, "#ff5d7a", "#c92a4f", { outline: 0.2 });
}
function confetti(c, W, H, t, k) { // k = seconds since done
  for (let i = 0; i < 26; i++) { const x = hash2(i, 70) * W, y = -20 + (k * (120 + 160 * hash2(i, 71)) + hash2(i, 72) * 60) % (H + 40), r = 5 + 6 * hash2(i, 73);
    c.save(); c.translate(x + Math.sin(k * 3 + i) * 12, y); c.rotate(k * 4 + i); star(c, 0, 0, r, 5, 0.5);
    c.fillStyle = ["#ffe45d", "#ff8bd0", "#7cf0ff", "#7dff8a", "#ffa45d"][i % 5]; c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke(); c.restore(); }
}
function tapButton(c, W, y, h, t, label = "TAP TO PLAY") {
  const s = 1 + 0.05 * Math.sin(t * 7), w = Math.min(W * 0.78, 420);
  c.save(); c.translate(W / 2, y + h / 2); c.scale(s, s);
  rrect(c, -w / 2, -h / 2 + h * 0.12, w, h, h / 2); c.fillStyle = "rgba(0,0,0,0.35)"; c.fill();
  rrect(c, -w / 2, -h / 2, w, h, h / 2); c.fillStyle = INK; c.fill();
  rrect(c, -w / 2 + h * 0.12, -h / 2 + h * 0.12, w - h * 0.24, h * 0.76, h * 0.38);
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, "#8dff6a"); g.addColorStop(1, "#27b54a"); c.fillStyle = g; c.fill();
  c.fillStyle = "rgba(255,255,255,0.35)"; rrect(c, -w / 2 + h * 0.4, -h / 2 + h * 0.2, w - h * 0.8, h * 0.18, h * 0.09); c.fill();
  cText(c, label, 0, 0, h * 0.5, "#ffffff", "#e8ffe0", { max: w - h }); c.restore();
}
function spaceSky(c, W, H, t, top, mid, bot) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(0.6, mid); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { const x = hash2(i, 80) * W, y = hash2(i, 81) * H * 0.8, r = 1 + 2.5 * hash2(i, 82), tw = 0.5 + 0.5 * Math.sin(t * 3 + i);
    c.globalAlpha = 0.4 + 0.6 * tw; c.fillStyle = "#fff6d8"; if (r > 2.6) { star(c, x, y, r * 1.6, 4, 0.35); c.fill(); } else { c.beginPath(); c.arc(x, y, r * 0.6, 0, TAU); c.fill(); } }
  c.globalAlpha = 1;
}
function toonPlanet(c, theme, x, y, r, t, scale = 1) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.fillStyle = "rgba(0,0,0,0.3)"; c.beginPath(); c.arc(r * 0.08, r * 0.12, r, 0, TAU); c.fill();
  planet(c, theme, 0, 0, r, t);
  c.lineWidth = Math.max(3, r * 0.09); c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.45, r * 0.28, r * 0.15, -0.6, 0, TAU); c.fill();
  c.restore();
}
function rocket(c, x, y, s, ang, flame, t) { // our convoy ship, cartoon style
  c.save(); c.translate(x, y); c.rotate(ang);
  if (flame > 0) { const f = flame * (0.8 + 0.3 * Math.sin(t * 40));
    c.fillStyle = "#ffa21f"; c.beginPath(); c.moveTo(-s * 0.7, -s * 0.28); c.quadraticCurveTo(-s * (0.9 + 1.2 * f), 0, -s * 0.7, s * 0.28); c.fill();
    c.fillStyle = "#fff07a"; c.beginPath(); c.moveTo(-s * 0.7, -s * 0.15); c.quadraticCurveTo(-s * (0.8 + 0.7 * f), 0, -s * 0.7, s * 0.15); c.fill(); }
  c.lineJoin = "round"; c.lineWidth = s * 0.12; c.strokeStyle = INK;
  for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(-s * 0.35, sg * s * 0.25); c.lineTo(-s * 0.75, sg * s * 0.6); c.lineTo(-s * 0.7, sg * s * 0.2); c.closePath(); c.fillStyle = "#ff5d7a"; c.fill(); c.stroke(); }
  c.beginPath(); c.moveTo(s, 0); c.quadraticCurveTo(s * 0.4, -s * 0.45, -s * 0.7, -s * 0.3); c.lineTo(-s * 0.7, s * 0.3); c.quadraticCurveTo(s * 0.4, s * 0.45, s, 0); c.closePath();
  const g = c.createLinearGradient(0, -s * 0.4, 0, s * 0.4); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#b8c4e8"); c.fillStyle = g; c.fill(); c.stroke();
  c.beginPath(); c.arc(s * 0.2, 0, s * 0.17, 0, TAU); c.fillStyle = "#4fd1ff"; c.fill(); c.lineWidth = s * 0.08; c.stroke();
  c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.arc(s * 0.15, -s * 0.06, s * 0.05, 0, TAU); c.fill();
  c.restore();
}
function ribbon(c, x, y, w, h, label, col = "#ff5d7a") {
  c.save(); c.lineJoin = "round"; c.lineWidth = h * 0.14; c.strokeStyle = INK;
  for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(x + sg * w / 2, y - h * 0.3); c.lineTo(x + sg * (w / 2 + h * 0.6), y - h * 0.3); c.lineTo(x + sg * (w / 2 + h * 0.4), y + h * 0.1); c.lineTo(x + sg * (w / 2 + h * 0.6), y + h * 0.5); c.lineTo(x + sg * w / 2, y + h * 0.5); c.closePath(); c.fillStyle = "#b8324f"; c.fill(); c.stroke(); }
  rrect(c, x - w / 2, y - h / 2, w, h, h * 0.2); c.fillStyle = col; c.fill(); c.stroke(); c.restore();
  cText(c, label, x, y, h * 0.6, "#ffffff", "#ffe3ea", { outline: 0.2, max: w - h * 0.4 });
}
function puff(c, x, y, r, a) { c.globalAlpha = a; c.fillStyle = "#e8e2f5"; for (const [dx, dy, k] of [[0, 0, 1], [-0.6, 0.2, 0.7], [0.6, 0.15, 0.75]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, r * k, 0, TAU); c.fill(); } c.globalAlpha = 1; }
function titleDrop(c, W, y, size, t, fx) {
  bounceWord(c, "ALIEN", W / 2, y, size, t, 0.15, "#ffe45d", "#ff9a1f", i => fx.once("la" + i, () => fx.sfx("plink", i)));
  bounceWord(c, "DEFENSE", W / 2, y + size * 1.02, size * 0.92, t, 0.55, "#8af4ff", "#2a8cff", i => fx.once("lb" + i, () => fx.sfx("plink", i + 5)));
}
function loadTicks(p, fx) { fx.once("tk" + Math.floor(p * 10), () => p > 0.05 && p < 1 && fx.sfx("tick", p)); }
function finish(c, W, H, t, by, bh, fx, label) {
  const k = t - LOAD_TIME; fx.once("done", () => fx.sfx("jingle"));
  confetti(c, W, H, t, k); tapButton(c, W, by - bh * 0.25, bh * 1.5, t, label);
}

// ---------- 1a · Cartoon Defense: travels through the four worlds while it loads ----------
const TOON_LEVELS = [
  { planet: "ice", name: "WORLD 1 · OORT GATE", sky: ["#0b1736", "#1f3f7a", "#5a93cf"], foe: ["flying", 0] },       // Jelly
  { planet: "jupiter", name: "WORLD 2 · JUPITER STORM", sky: ["#1f0f08", "#5e3016", "#c8834a"], foe: ["boss", 1] },  // Hive Queen
  { planet: "mars", name: "WORLD 3 · MARS", sky: ["#1e0808", "#621a12", "#c4502e"], foe: ["flying", 2] },           // Saucer
  { planet: "earth", name: "WORLD 4 · EARTH", sky: ["#090c28", "#1c2d68", "#3f6fc9"], foe: ["flying", 3] },         // Phase Saucer
];
const levelAt = time => Math.max(0, Math.min(3, Math.floor(Math.min(1, time / LOAD_TIME) * 4)));
function shipAt(k, time, W, H) { const T0 = 0.25 + k * 0.62, side = k % 2, dir = side ? -1 : 1, x0 = side ? W + 80 : -80, hit = T0 + 0.95;
  const lv = levelAt(hit), boss = TOON_LEVELS[lv].foe[0] === "boss", speed = W * (boss ? 0.32 : 0.55);
  const tau = time - T0, x = x0 + dir * tau * speed, y = H * (0.3 + 0.12 * hash2(k, 90)) + Math.sin(tau * 4 + k) * 10; return { x, y, T0, hit, dir, lv }; }
function skyFill(c, W, H, cols, a = 1) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, cols[0]); g.addColorStop(0.6, cols[1]); g.addColorStop(1, cols[2]); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
function drawCartoonFleet(c, W, H, t, p, st, fx) {
  // which world are we in, and how far into the swap animation
  const lv = p >= 1 ? 3 : levelAt(t);
  if (st.lv == null) { st.lv = lv; st.lvT = -1; st.prev = lv; }
  if (lv !== st.lv) { st.prev = st.lv; st.lv = lv; st.lvT = t; fx.sfx("whoosh"); fx.sfx("boing", lv * 2); }
  const swap = st.lvT < 0 ? 1 : Math.min(1, (t - st.lvT) / 0.7), L = TOON_LEVELS[lv], P = TOON_LEVELS[st.prev];
  skyFill(c, W, H, P.sky); skyFill(c, W, H, L.sky, swap);
  for (let i = 0; i < 40; i++) { const x = hash2(i, 80) * W, y = hash2(i, 81) * H * 0.7, r = 1 + 2.5 * hash2(i, 82), tw = 0.5 + 0.5 * Math.sin(t * 3 + i);
    c.globalAlpha = 0.35 + 0.6 * tw; c.fillStyle = "#fff6d8"; if (r > 2.6) { star(c, x, y, r * 1.6, 4, 0.35); c.fill(); } else { c.beginPath(); c.arc(x, y, r * 0.6, 0, TAU); c.fill(); } }
  c.globalAlpha = 1;
  // the four worlds as little planets along the horizon: the current one glows
  const R = Math.max(W * 0.85, H * 0.45), ex = W / 2, horizon = H * 0.7;
  for (let k = 0; k < 4; k++) { const mx = W * (0.14 + 0.24 * k), my = horizon - H * 0.085 - Math.abs(k - 1.5) * H * 0.012, mr = Math.min(W, H) * 0.035 * (k === lv ? 1.35 : 1);
    if (k === lv) { c.fillStyle = "rgba(255,255,255,0.18)"; c.beginPath(); c.arc(mx, my, mr * 1.7, 0, TAU); c.fill(); }
    c.globalAlpha = k <= lv ? 1 : 0.45; toonPlanet(c, TOON_LEVELS[k].planet, mx, my, mr, t); c.globalAlpha = 1; }
  // ground planet: the old one sinks, the new one bounces up
  const drawGround = (lvl, off) => { const top = horizon + off, ey = top + R, theme = TOON_LEVELS[lvl].planet;
    c.save(); c.beginPath(); c.arc(ex, ey, R, 0, TAU); c.clip(); planet(c, theme, ex, ey, R, t);
    c.fillStyle = "rgba(255,255,255,0.12)"; c.beginPath(); c.ellipse(ex - R * 0.3, top + R * 0.12, R * 0.5, R * 0.08, -0.1, 0, TAU); c.fill();
    if (theme === "earth") for (let k = 0; k < 4; k++) puff(c, ((hash2(k, 95) * W + t * 14 * (k % 2 ? 1 : -1)) % (W + 120) + W + 120) % (W + 120) - 60, top + R * (0.06 + 0.06 * k), R * 0.035, 0.9);
    c.restore(); c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); c.arc(ex, ey, R, 0, TAU); c.stroke(); };
  if (swap < 1) drawGround(st.prev, easeOutBounce(0) + swap * H * 0.35);
  const rise = swap < 1 ? (1 - easeOutBack(swap)) * H * 0.3 : 0; drawGround(lv, rise);
  const ty = horizon + rise + 2, tx = W / 2, cs = Math.min(W, H) * 0.3;
  // the Mothership comes down over Earth and soaks up fire
  let aim = -Math.PI / 2;
  if (lv === 3) { st.mT = st.mT ?? t; const age = t - st.mT, mx = W / 2 + Math.sin(t * 0.7) * W * 0.08, my = H * 0.42 - (1 - easeOutBack(Math.min(1, age / 1.2))) * H * 0.5;
    if (p < 1 || t - LOAD_TIME < 0.7) alien(c, mx, my, cs * 1.25, "boss", 3, t, 1);
    const shot = Math.floor(age / 0.45); if (age > 0.9 && p < 1) { aim = Math.atan2(my - ty, mx - tx); const f = (age % 0.45) / 0.45;
      if (f < 0.5) { const bx = tx + (mx - tx) * f * 2, by = ty + (my - ty) * f * 2; c.fillStyle = "#fff4a8"; c.beginPath(); c.arc(bx, by, 7, 0, TAU); c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); fx.once("mf" + shot, () => fx.sfx("pew")); }
      else { fx.once("mh" + shot, () => fx.sfx("zap")); c.fillStyle = "rgba(140,230,255,0.4)"; c.beginPath(); c.ellipse(mx, my + cs * 0.05, cs * 0.75, cs * 0.35, 0, 0, TAU); c.fill(); } }
    if (p >= 1) { const k = (t - LOAD_TIME) / 0.9; if (k < 1) { fx.once("bigpow", () => { fx.sfx("pop"); fx.sfx("thud"); }); burst(c, mx, my, cs * 0.9, k, "#ff9a1f"); } } }
  // flybys: each world's own flyer (Jelly, Hive Queen, Saucer, Phase Saucer)
  for (let k = 0; k < 9; k++) {
    const s = shipAt(k, t, W, H); if (t < s.T0 || s.hit > LOAD_TIME + 0.3) continue;
    const [type, stage] = TOON_LEVELS[s.lv].foe, size = type === "boss" ? cs * 1.15 : cs;
    if (t < s.hit) { alien(c, s.x, s.y, size, type, stage, t, s.dir); if (t > s.hit - 0.55 && lv !== 3) { const h = shipAt(k, s.hit, W, H); aim = Math.atan2(h.y - ty, h.x - tx); } }
    const fire = s.hit - 0.3; if (t > fire && t < s.hit) { const h = shipAt(k, s.hit, W, H), f = (t - fire) / 0.3, bx = tx + (h.x - tx) * f, by = ty + (h.y - ty) * f;
      fx.once("f" + k, () => fx.sfx("pew"));
      c.strokeStyle = "rgba(255,240,140,0.5)"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(tx + (h.x - tx) * Math.max(0, f - 0.3), ty + (h.y - ty) * Math.max(0, f - 0.3)); c.lineTo(bx, by); c.stroke();
      c.fillStyle = "#fff4a8"; c.beginPath(); c.arc(bx, by, 7, 0, TAU); c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); }
    if (t >= s.hit && t < s.hit + 0.6) { const h = shipAt(k, s.hit, W, H); fx.once("h" + k, () => fx.sfx("pop")); burst(c, h.x, h.y, size * 0.5, (t - s.hit) / 0.6); }
  }
  // turret
  c.save(); c.translate(tx, ty); c.lineJoin = "round"; c.lineWidth = 5; c.strokeStyle = INK;
  c.save(); c.rotate(aim + Math.PI / 2); rrect(c, -9, -54, 18, 46, 6); c.fillStyle = "#c9d2ec"; c.fill(); c.stroke(); rrect(c, -12, -60, 24, 12, 4); c.fillStyle = "#ffd25d"; c.fill(); c.stroke(); c.restore();
  c.beginPath(); c.arc(0, 0, 30, Math.PI, 0); c.closePath(); const tg = c.createLinearGradient(0, -30, 0, 0); tg.addColorStop(0, "#ffe45d"); tg.addColorStop(1, "#ff9a1f"); c.fillStyle = tg; c.fill(); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(-9, -14, 3.5, 0, TAU); c.arc(9, -14, 3.5, 0, TAU); c.fill(); c.restore();
  // title, world banner, bar with Blip running on it
  const size = Math.min(W * 0.17, H * 0.085); titleDrop(c, W, H * 0.1, size, t, fx);
  const bs = st.lvT < 0 ? 1 : easeOutBack(Math.min(1, (t - st.lvT) / 0.45)), bnY = H * 0.1 + size * 1.95;
  c.save(); c.translate(W / 2, bnY); c.scale(bs, bs); ribbon(c, 0, 0, Math.min(W * 0.62, 330), Math.max(26, size * 0.42), L.name, ["#4fa8ff", "#ff9a3c", "#ff5d4a", "#38c46a"][lv]); c.restore();
  const bw = Math.min(W * 0.82, 440), bh = Math.max(30, H * 0.045), bx = (W - bw) / 2, by = H * 0.84;
  if (p < 1) { chunkyBar(c, bx, by, bw, bh, p, t, "#ffe45d", "#ff8a1f"); loadTicks(p, fx);
    alien(c, bx + bh * 0.4 + (bw - bh * 0.8) * p, by - bh * 0.55 - Math.abs(Math.sin(t * 9)) * 6, bh * 1.5, "normal", 0, t, 1); // Blip
    cText(c, TIPS[Math.floor(t / 2.5) % TIPS.length], W / 2, by + bh * 1.75, Math.max(13, size * 0.24), "#ffffff", "#d7dcff", { outline: 0.2, max: W * 0.9 }); }
  else finish(c, W, H, t, by, bh, fx);
}

// ---------- 1b · Mothership ----------
const TOWER_COLS = ["#7ee8a0", "#4fd1ff", "#9be7ff", "#ffa45d", "#c78bff", "#ffe45d"];
function drawMothership(c, W, H, t, p, st, fx) {
  spaceSky(c, W, H, t, "#0d0b25", "#3a1c4f", "#c4507a");
  const sun = c.createRadialGradient(W / 2, H * 0.86, 0, W / 2, H * 0.86, W * 0.7); sun.addColorStop(0, "rgba(255,170,90,0.55)"); sun.addColorStop(1, "rgba(255,120,90,0)"); c.fillStyle = sun; c.fillRect(0, 0, W, H);
  const gy = H * 0.86, Rm = Math.min(W * 0.4, H * 0.19), mx = W / 2 + Math.sin(t * 0.6) * W * 0.05, my = H * 0.34 + Math.sin(t * 1.4) * 6;
  // tractor beam
  const bw = Rm * (0.4 + 0.9 * p), sweep = Math.sin(t * 0.9) * W * 0.18;
  const beam = c.createLinearGradient(0, my, 0, gy); beam.addColorStop(0, `rgba(140,255,200,${0.15 + 0.4 * p})`); beam.addColorStop(1, "rgba(140,255,200,0.02)");
  c.fillStyle = beam; c.beginPath(); c.moveTo(mx - Rm * 0.25, my + Rm * 0.2); c.lineTo(mx + Rm * 0.25, my + Rm * 0.2); c.lineTo(mx + sweep + bw, gy); c.lineTo(mx + sweep - bw, gy); c.closePath(); c.fill();
  // city skyline
  c.lineJoin = "round"; c.lineWidth = 4; c.strokeStyle = INK;
  for (let k = 0; k < 9; k++) { const w = W / 9, x = k * w, h = H * (0.07 + 0.09 * hash2(k, 100)); rrect(c, x + 2, gy - h, w - 4, h + 10, 8); c.fillStyle = "#2a1f4a"; c.fill(); c.stroke();
    for (let j = 0; j < 6; j++) if (hash2(k, j + 101) < 0.55) { c.fillStyle = "#ffd76a"; c.fillRect(x + 8 + (j % 2) * (w - 24) * 0.6, gy - h + 10 + Math.floor(j / 2) * 14, 7, 8); } }
  c.fillStyle = "#1a1233"; c.fillRect(0, gy, W, H - gy); c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke();
  // towers pop up as loading progresses, then zap the ship
  const n = Math.min(6, Math.floor(p * 6.2)); st.pop = st.pop || [];
  for (let i = 0; i < 6; i++) {
    if (i < n && st.pop[i] == null) { st.pop[i] = t; fx.sfx("boing", i); }
    if (st.pop[i] == null) continue;
    const age = t - st.pop[i], s = easeOutBack(Math.min(1, age / 0.45)), x = W * (0.1 + 0.16 * i), y = gy, col = TOWER_COLS[i];
    const ang = Math.atan2(my - (y - 40), mx - x);
    c.save(); c.translate(x, y); c.scale(s, s);
    c.save(); c.translate(0, -36); c.rotate(ang + Math.PI / 2); rrect(c, -6, -34, 12, 30, 4); c.fillStyle = "#d6dcf0"; c.fill(); c.stroke(); c.restore();
    rrect(c, -18, -40, 36, 40, 10); const g = c.createLinearGradient(0, -40, 0, 0); g.addColorStop(0, col); g.addColorStop(1, "#3b3f6a"); c.fillStyle = g; c.fill(); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(-6, -26, 3, 0, TAU); c.arc(6, -26, 3, 0, TAU); c.fill(); c.restore();
    const z = (t * 1.3 + i * 0.37) % 1.6, volley = p >= 1 && (t * 4 + i) % 1 < 0.35;
    if ((age > 0.5 && z < 0.12) || volley) { const zx = mx + (hash2(i, Math.floor(t * 3)) - 0.5) * Rm, zy = my + Rm * 0.15;
      fx.once("z" + i + "_" + Math.floor(t / 1.6), () => fx.sfx("zap"));
      c.strokeStyle = col; c.lineWidth = 6; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(x + Math.cos(ang) * 30, y - 36 + Math.sin(ang) * 30); c.lineTo(zx, zy); c.stroke();
      c.strokeStyle = "#ffffff"; c.lineWidth = 2; c.globalAlpha = 1; c.stroke();
      c.fillStyle = "rgba(140,230,255,0.35)"; c.beginPath(); c.ellipse(mx, my, Rm * 1.15, Rm * 0.55, 0, 0, TAU); c.fill(); }
  }
  // the mothership
  c.save(); c.translate(mx, my); c.lineJoin = "round"; c.strokeStyle = INK; c.lineWidth = 6;
  c.beginPath(); c.ellipse(0, -Rm * 0.18, Rm * 0.42, Rm * 0.38, 0, Math.PI, 0); c.closePath(); c.fillStyle = "rgba(124,240,255,0.55)"; c.fill(); c.stroke();
  c.save(); c.beginPath(); c.ellipse(0, -Rm * 0.18, Rm * 0.42, Rm * 0.38, 0, Math.PI, 0); c.clip(); alien(c, 0, -Rm * 0.32, Rm * 0.62, "normal", 3, t, 1); c.restore();
  c.fillStyle = "rgba(255,255,255,0.5)"; c.beginPath(); c.ellipse(-Rm * 0.18, -Rm * 0.4, Rm * 0.1, Rm * 0.05, -0.5, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(0, 0, Rm, Rm * 0.3, 0, 0, TAU); const hg = c.createLinearGradient(0, -Rm * 0.3, 0, Rm * 0.3); hg.addColorStop(0, "#c3c9e6"); hg.addColorStop(1, "#525a8a"); c.fillStyle = hg; c.fill(); c.stroke();
  c.beginPath(); c.ellipse(0, Rm * 0.12, Rm * 0.62, Rm * 0.16, 0, 0, Math.PI); c.fillStyle = "#3a3f68"; c.fill(); c.stroke();
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, on = (k + Math.floor(t * 8)) % 3 === 0; c.fillStyle = on ? "#ffe45d" : "#ff5d7a"; c.beginPath(); c.arc(Math.cos(a) * Rm * 0.8, Math.sin(a) * Rm * 0.16 + 2, Rm * 0.045, 0, TAU); c.fill(); c.lineWidth = 2; c.stroke(); }
  c.restore();
  fx.hum(0.6, 42 + 28 * p);
  const size = Math.min(W * 0.15, H * 0.075); titleDrop(c, W, H * 0.08, size, t, fx);
  const bwid = Math.min(W * 0.82, 440), bh = Math.max(30, H * 0.045), bx = (W - bwid) / 2, by = H * 0.9;
  if (p < 1) { chunkyBar(c, bx, by - bh * 0.4, bwid, bh, p, t, "#8dff6a", "#1fae6a"); loadTicks(p, fx);
    cText(c, "POWERING UP DEFENSES", W / 2, by - bh * 0.95, Math.max(13, size * 0.3), "#ffffff", "#ffd2e0", { outline: 0.22, max: W * 0.9 }); }
  else finish(c, W, H, t, by - bh * 0.6, bh, fx, "TAP TO DEFEND");
}

// ---------- 5a · Level Map ----------
const WORLD_NODES = [["ice", "OORT GATE"], ["jupiter", "JUPITER"], ["mars", "MARS"], ["earth", "EARTH"]];
function catmull(P, n) { const out = []; for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
  for (let k = 0; k < n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u; out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3))); } }
  out.push(P[P.length - 1]); return out; }
function drawLevelMap(c, W, H, t, p, st, fx) {
  spaceSky(c, W, H, t, "#160c3a", "#2b1c6e", "#3b3a9a");
  for (const [x, y, r, col] of [[0.15, 0.3, 0.5, "rgba(255,120,200,0.18)"], [0.85, 0.65, 0.55, "rgba(90,200,255,0.16)"]]) nebula(c, x * W, y * H, r * Math.max(W, H), col);
  const tall = H > W * 1.4, size = Math.min(W * 0.15, H * 0.075);
  const nodes = (tall ? [[0.3, 0.3], [0.72, 0.47], [0.28, 0.64], [0.66, 0.82]] : [[0.16, 0.66], [0.4, 0.42], [0.62, 0.7], [0.85, 0.44]]).map(([x, y]) => [x * W, y * H]);
  const per = 6, path = catmull(nodes, per), N = path.length - 1, r = Math.min(W, H) * (tall ? 0.1 : 0.085);
  const idx = p * N, cur = Math.floor(idx), f = idx - cur;
  path.forEach(([x, y], k) => { if (k % per === 0) return; const done = k <= idx; c.beginPath(); c.arc(x, y, done ? 7 : 5.5, 0, TAU); c.fillStyle = done ? "#ffe45d" : "#ffffff"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); });
  nodes.forEach(([x, y], i) => { const reached = idx >= i * per - 0.01; st.reach = st.reach || [];
    if (reached && st.reach[i] == null) { st.reach[i] = t; fx.sfx("boing", i * 2); }
    const age = st.reach[i] == null ? -1 : t - st.reach[i], bounce = age >= 0 ? 1 + 0.25 * Math.sin(Math.min(1, age / 0.6) * Math.PI * 2.5) * (1 - Math.min(1, age / 0.6)) : 0.9;
    const rr = r * (i === 3 ? 1.25 : 1);
    c.globalAlpha = reached ? 1 : 0.55; toonPlanet(c, WORLD_NODES[i][0], x, y, rr, t, bounce); c.globalAlpha = 1;
    for (let s = 0; s < 3; s++) { const sx = x + (s - 1) * rr * 0.62, sy = y + rr * (s === 1 ? 1.35 : 1.25), lit = age > 0.35 + s * 0.18;
      if (lit) fx.once("s" + i + s, () => fx.sfx("ding", s));
      const pop = lit ? easeOutBack(Math.min(1, (age - 0.35 - s * 0.18) / 0.3)) : 1;
      c.save(); c.translate(sx, sy); c.scale(pop, pop); star(c, 0, 0, rr * 0.24, 5, 0.5); c.fillStyle = lit ? "#ffe45d" : "#3a2c63"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); c.restore(); }
    ribbon(c, x, y - rr - 20, Math.max(80, rr * 1.7), Math.max(22, rr * 0.36), WORLD_NODES[i][1], reached ? "#ff5d7a" : "#5b4f86");
  });
  // the hopping ship
  const a = path[Math.min(N, cur)], b = path[Math.min(N, cur + 1)], hop = Math.sin(Math.PI * f), land = f < 0.15 ? 1 - f / 0.15 : 0;
  if (cur > (st.lastHop ?? -1)) { st.lastHop = cur; if (cur % per && cur < N) fx.sfx("boop", cur % 10); }
  const sx = a[0] + (b[0] - a[0]) * f, sy = a[1] + (b[1] - a[1]) * f - hop * 26;
  c.save(); c.translate(sx, sy); c.scale(1 + land * 0.25, 1 - land * 0.25); rocket(c, 0, 0, Math.max(18, r * 0.42), Math.atan2(b[1] - a[1], b[0] - a[0]) - hop * 0.4, hop, t); c.restore();
  titleDrop(c, W, H * 0.09, size, t, fx);
  const bh = Math.max(30, H * 0.045), by = H * (tall ? 0.93 : 0.9) - bh / 2;
  if (p < 1) { loadTicks(p, fx); const w = WORLD_NODES[Math.min(3, Math.round(idx / per))][1];
    cText(c, `FLYING TO ${w}… ${Math.round(p * 100)}%`, W / 2, by + bh / 2, Math.max(15, size * 0.32), "#ffffff", "#cfe7ff", { outline: 0.22, max: W * 0.9 }); }
  else { finish(c, W, H, t, by + bh * 0.2, bh, fx); }
}

// ---------- 5b · Rocket Hop ----------
function drawRocketHop(c, W, H, t, p, st, fx) {
  const gap = Math.max(W * 0.85, 360), R = Math.min(W * 0.2, H * 0.14), py = H * 0.62;
  const hops = 3, seg = Math.min(hops - 0.0001, p * hops), i = Math.floor(seg), u = seg - i;
  const phase = u < 0.2 ? "sit" : u < 0.85 ? "fly" : "land", fu = Math.min(1, Math.max(0, (u - 0.2) / 0.65));
  const x0 = i * gap, x1 = (i + 1) * gap, top0 = py - R, top1 = py - R * (i + 1 === 3 ? 1.2 : 1);
  const arcH = H * 0.28, shipX = phase === "sit" ? x0 : phase === "fly" ? x0 + (x1 - x0) * fu : x1, shipY = phase === "sit" ? top0 - 16 : phase === "fly" ? top0 - 16 + (top1 - top0) * fu - Math.sin(Math.PI * fu) * arcH : top1 - 16;
  const done = p >= 1, camX = done ? 3 * gap : shipX; st.cam = st.cam == null || t < 0.05 ? camX : st.cam + (camX - st.cam) * 0.12;
  const ox = W / 2 - st.cam;
  // parallax sky
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#120a33"); g.addColorStop(1, "#2f2a7a"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const [layer, sp, sz] of [[0, 0.15, 1.2], [1, 0.4, 2.2]]) for (let k = 0; k < 40; k++) { const x = ((hash2(k, 110 + layer) * W * 2 + ox * sp) % (W * 2) + W * 2) % (W * 2) - W * 0.5, y = hash2(k, 112 + layer) * H;
    c.fillStyle = `rgba(255,246,216,${0.4 + 0.5 * hash2(k, 114)})`; c.beginPath(); c.arc(x, y, sz, 0, TAU); c.fill(); }
  // planets
  for (let k = 0; k < 4; k++) { const x = ox + k * gap, rr = R * (k === 3 ? 1.2 : 1); if (x < -rr * 2 || x > W + rr * 2) continue;
    const landed = (k === i + 1 && phase === "land") || (k <= i && !(k === i && phase !== "sit" && false)), wob = k === i + 1 && phase === "land" ? 1 + 0.08 * Math.sin((u - 0.85) / 0.15 * Math.PI * 3) : 1;
    toonPlanet(c, WORLD_NODES[k][0], x, py, rr, t, wob);
    ribbon(c, x, py + rr + 30, Math.max(90, rr * 1.5), Math.max(24, rr * 0.3), WORLD_NODES[k][1], k <= seg + 0.2 ? "#ff5d7a" : "#5b4f86"); }
  // smoke trail
  if (phase === "fly") { for (let j = 1; j <= 7; j++) { const q = fu - j * 0.045; if (q < 0) break; const tx = x0 + (x1 - x0) * q, tyy = top0 - 16 + (top1 - top0) * q - Math.sin(Math.PI * q) * arcH;
    puff(c, ox + tx, tyy + 6, 6 + j * 1.5, 0.6 - j * 0.07); } }
  if (phase === "land") { const k = (u - 0.85) / 0.15; puff(c, ox + x1 - 26 * k - 10, top1 - 4, 8 + 10 * k, 0.7 * (1 - k)); puff(c, ox + x1 + 26 * k + 10, top1 - 4, 8 + 10 * k, 0.7 * (1 - k)); }
  if (phase === "fly") fx.once("L" + i, () => { fx.sfx("launch"); fx.sfx("whoosh"); });
  if (phase === "land") fx.once("D" + i, () => { fx.sfx("thud"); fx.sfx("ding", i + 1); });
  const vx = x1 - x0, vy = (top1 - top0) - Math.cos(Math.PI * fu) * Math.PI * arcH, ang = phase === "fly" ? Math.atan2(vy, vx) : -Math.PI / 2 + Math.sin(t * 3) * 0.06;
  const sq = phase === "land" ? 1 - 0.25 * (1 - (u - 0.85) / 0.15) : 1;
  c.save(); c.translate(ox + shipX, shipY); c.scale(2 - sq, sq); rocket(c, 0, 0, Math.max(22, R * 0.36), ang, phase === "fly" ? 1 : phase === "sit" && u > 0.12 ? 0.5 : 0, t); c.restore();
  // HUD
  const size = Math.min(W * 0.15, H * 0.075); titleDrop(c, W, H * 0.09, size, t, fx);
  const by = H * 0.9, iw = Math.min(W * 0.7, 360), ix = (W - iw) / 2;
  if (p < 1) { loadTicks(p, fx);
    c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.moveTo(ix, by); c.lineTo(ix + iw, by); c.stroke(); c.lineWidth = 3; c.strokeStyle = "#ffe45d"; c.beginPath(); c.moveTo(ix, by); c.lineTo(ix + iw * p, by); c.stroke();
    for (let k = 0; k < 4; k++) { const x = ix + iw * k / 3, on = seg >= k - 0.01; c.beginPath(); c.arc(x, by, on ? 12 : 9, 0, TAU); c.fillStyle = on ? "#ffe45d" : "#3a2c63"; c.fill(); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke(); }
    cText(c, Math.round(p * 100) + "%", W / 2, by - 32, Math.max(18, size * 0.4), "#ffffff", "#cfe7ff", { outline: 0.22 }); }
  else finish(c, W, H, t, by - 30, Math.max(30, H * 0.045), fx);
}
