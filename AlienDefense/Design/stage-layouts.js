"use strict";

const COLS = 10, ROWS = 15;

// ============================================================
//  CAMPAIGN: the four worlds from the backstory (backstory.html)
//  '.' open · '+' buildable scenery · '#' obstacle · '~' hazard · 'S' portal · 'E' base
// ============================================================
const WORLDS = [
  { name: "The Oort Gate", where: "Oort Cloud · 50,000 AU from the Sun", theme: "ice", stage: 0, hpOffset: 0, startGold: 72, goldMul: 1.0,
    desc: "Ice asteroids and debris at the edge of the solar system.",
    story: ["The fleet enters the solar system through the Oort Cloud, a vast frozen shell of ice and rock.",
      "You're the first wall. Your defenses are salvaged from dead stations, cobbled together from debris. But the fleet is spread thin out here, and the cold is your ally.",
      "Buy time. Learn. Survive."],
    obstacles: "Ice asteroids and debris you can build around", enemy: "Their scouts: soft, strange creatures bred for the cold",
    win: "The first attack shatters on the ice. But the fleet is already moving inward, toward the gas giants.",
    rows: ["....S.....", "..........", ".##.......", ".##...##..", "......##..", "..........", "...##.....", "...##.....",
           ".......##.", ".......##.", ".##.......", ".##..##...", ".....##...", "..........", "....E....."] },
  { name: "Jupiter Storm", where: "Jupiter's orbit · 5.2 AU from the Sun", theme: "jupiter", stage: 1, hpOffset: 3, startGold: 108, goldMul: 1.2,
    desc: "Radiation belts and an asteroid ring.",
    story: ["The fleet pushes past the outer worlds. Jupiter looms behind you.",
      "You can't build in the radiation belts. Ground troops have to use the gaps, but flyers cross straight over them.",
      "The hunters are tougher than the Oort scouts. Cover the gaps with ground defenses and keep something that can hit flyers."],
    obstacles: "Radiation belts funnel ground troops · ring asteroids block building", enemy: "Their hunters: fanged, armored and many-eyed",
    win: "Jupiter's storms swallow what's left of the attack. The survivors take to their ships and burn for Mars.",
    rows: ["....S.....", "..........", "..........", "~~~~~~..~~", "..........", "..#....#..", "..........", "~~..~~~~~~",
           "..........", "..#....#..", "..........", "~~~~~~..~~", "..........", "..........", "....E....."] },
  { name: "Mars, the Red Wall", where: "Mars · 1.5 AU from the Sun", theme: "mars", stage: 2, hpOffset: 6, startGold: 200, goldMul: 1.35,
    desc: "Canyon walls and red desert.",
    story: ["The inner solar system. Mars is the last natural barrier before Earth.",
      "The canyons are your kill zones: make them walk the long way through the crevices while your towers fire from above.",
      "The aliens have taken to their ships. Hover pods follow the canyons, while saucers fly straight for the relay. Every ship that gets through is a threat to Earth."],
    obstacles: "Canyon walls that bend their path", enemy: "Their ships: hover pods, speeders, saucers and hover tanks",
    win: "The Red Wall holds. But not every ship was stopped. The Armada is heading for Earth.",
    rows: [".........S", "..........", "..#.......", "..#..###..", "..#.......", "..#.......", "..#####...", "..........",
           "..........", "....#####.", ".......#..", ".......#..", "..###..#..", "..........", "E........."] },
  { name: "Earth, Final Stand", where: "Earth · 1 AU from the Sun", theme: "earth", stage: 3, hpOffset: 9, startGold: 350, goldMul: 1.6,
    desc: "City blocks and narrow streets.",
    story: ["You're home. The fleet is here. Cities burn and the sky is full of their ships.",
      "Your towers are the future you're fighting for: energy weapons, plasma, quantum targeting. Build in the streets between the buildings.",
      "If you hold Earth, the fleet breaks. If you fall, everything ends."],
    obstacles: "City blocks with narrow streets", enemy: "The Armada: their best machines, and the Mothership",
    win: "Earth's relay is still transmitting. The Armada's main assault is over, though scattered ships are still coming through.",
    rows: ["S.........", "..........", ".##.##.##.", ".##.##.##.", "..........", "..##.##.##", "..##.##.##", "..........",
           ".##.##.##.", ".##.##.##.", "..........", "..##..##..", "..##..##..", "..........", "....E....."] },
];
function parseWorld(w) {
  const m = { name: w.name, desc: w.desc, rocks: [], hazards: [], scenery: [] };
  w.rows.forEach((row, y) => { for (let x = 0; x < COLS; x++) { const ch = row[x];
    if (ch === "#") m.rocks.push([x, y]); else if (ch === "~") m.hazards.push([x, y]);
    else if (ch === "+") m.scenery.push([x, y]);
    else if (ch === "S") m.entry = { x, y }; else if (ch === "Z") m.entry2 = { x, y }; else if (ch === "E") m.exit = { x, y }; } });
  return m;
}
const MAPS = WORLDS.map(parseWorld);
const MAP_VARIANTS = 5;
const FIRST_CURRENT_VARIANT = 6; // Original and first-generation layout IDs remain valid for saves.

// s / e: column of the portal (top row) and base (bottom row) for that layout.
// s2: column of the second portal on the top row, used on Difficulty 2 and 3 (chosen so both routes still zig-zag).
// Layout rule (zig-zag friendly): obstacles lie in horizontal strips on alternate rows, so they
// act as free wall pieces for the player's switchbacks instead of cutting the lanes between them.
// Each strip leaves at least one opening for the ground route.
const CAMPAIGN_LAYOUTS = [
  [
    { name: "Ice Shelf", s: 4, e: 7, s2: 9, rows: {
      3: "##.....##.", 5: "....###...", 7: ".##....+..", 9: "......##..",
      11: "..###.....", 12: "........+.", 13: "......##..",
    } },
    { name: "Broken Floes", s: 1, e: 8, s2: 5, rows: {
      2: "..#....#..", 4: "...##..##.", 6: "##...+.#..", 8: ".....#..#.",
      10: ".+..###...", 12: "......#..#",
    } },
    { name: "Comet Trail", s: 8, e: 2, s2: 4, rows: {
      1: ".......#..", 3: "..#.+.....", 5: "...##....#", 7: ".......##.",
      9: ".#...##...", 11: "##.......+", 13: "....#.....",
    } },
    { name: "Frozen Basin", s: 6, e: 1, s2: 2, rows: {
      2: "..###.....", 4: ".#.....#..", 6: "..+...##..", 8: "....#...#.",
      10: ".##.....##", 12: "...#..+...",
    } },
    { name: "Shattered Ridge", s: 2, e: 6, s2: 9, rows: {
      3: "...##...+.", 5: ".##....#..", 7: ".....###..", 9: "..#......#",
      11: "..+.###...", 13: ".......#..",
    } },
  ],
  [
    { name: "Outer Belt", s: 8, e: 5, s2: 4, rows: {
      3: "~~~~......", 5: "..#....#..", 7: "......~~~~",
      11: "~~~~......", 13: "..##..+...",
    } },
    { name: "Crossing Lanes", s: 1, e: 2, s2: 5, rows: {
      3: "......~~~~", 5: ".....+..#.", 7: ".~~~......",
      11: "......~~~~", 13: "...#......",
    } },
    { name: "Storm Break", s: 9, e: 8, s2: 5, rows: {
      3: ".~~~......", 5: ".+....#...", 7: "...~~~~...",
      11: "......~~~.", 13: "..##..+...",
    } },
    { name: "Ring Outpost", s: 0, e: 3, s2: 9, rows: {
      3: "...##.....", 5: "......~~~~", 7: ".+.....#..",
      11: "~~~~......", 13: "......+...",
    } },
    { name: "Split Radiation", s: 7, e: 6, s2: 3, rows: {
      3: "~~......~~", 5: "...#...#..", 7: "......~~~.",
      11: ".~~~......", 13: ".+.....##.",
    } },
  ],
  [
    { name: "Dry River", s: 9, e: 0, s2: 0, rows: {
      3: "..#####...", 5: "......###.", 7: "+.##......", 9: "....#####.",
      11: ".##.....+.", 13: "....###...",
    } },
    { name: "Red Mesa", s: 7, e: 2, s2: 3, rows: {
      2: "..+...###.", 4: "..####....", 6: ".....###..", 8: "###.......",
      10: "..+...####", 12: ".####.....",
    } },
    { name: "Twin Ravines", s: 0, e: 9, s2: 9, rows: {
      3: ".###..###.", 5: "......+...", 7: "..#####...", 9: "....+.....",
      11: "...#####..", 13: ".##....##.",
    } },
    { name: "Landing Scar", s: 8, e: 1, s2: 0, rows: {
      1: ".....+....", 3: "....###...", 5: "..###...+.", 7: "......###.",
      9: "+.......#.", 11: ".#####....", 13: ".....##...",
    } },
    { name: "Canyon Steps", s: 1, e: 7, s2: 5, rows: {
      2: "......##..", 4: ".......###", 6: "...####...", 8: "...#....+.",
      10: "###....#..", 12: "..##...##.",
    } },
  ],
  [
    { name: "Central Park", s: 0, e: 4, s2: 4, rows: {
      1: ".###...##.", 3: "....#####.", 5: "##..++++..", 6: "....++++..",
      7: ".....####.", 9: "###.......", 11: "...###.##.", 13: ".##.......",
    } },
    { name: "Grand Avenue", s: 8, e: 3, s2: 0, rows: {
      1: ".###..###.", 3: "..####....", 5: "+....##.##", 7: "....++....",
      9: "###....##.", 11: ".##..####.", 13: "......##..",
    } },
    { name: "Market Square", s: 9, e: 1, s2: 5, rows: {
      2: "..####....", 4: "......###.", 6: "...+++..##", 7: "...+++....",
      8: "...####...", 10: ".###...##.", 12: "......###.",
    } },
    { name: "Old Town", s: 2, e: 9, s2: 9, rows: {
      1: ".##.###...", 3: "....#..##.", 5: "..###.....", 7: "......++..",
      8: "......++..", 9: ".####.....", 11: "......####", 13: ".##...##..",
    } },
    { name: "Civic District", s: 7, e: 0, s2: 3, rows: {
      2: "...##..###", 4: ".###......", 6: "......++..", 7: "......++..",
      8: "####..##..", 10: ".....####.", 12: ".##.......",
    } },
  ],
];

// second = include the layout's second portal (Difficulty 2 and 3)
function variantMap(world, variant, second = true) {
  if (variant === 0) return MAPS[world]; // preserve the original layout for older saves
  if (variant >= FIRST_CURRENT_VARIANT) {
    const layout = CAMPAIGN_LAYOUTS[world][variant - FIRST_CURRENT_VARIANT];
    const rows = Array(ROWS).fill(".".repeat(COLS));
    for (const [row, tiles] of Object.entries(layout.rows)) rows[row] = tiles;
    rows[0] = WORLDS[world].rows[0];
    rows[ROWS - 1] = WORLDS[world].rows[ROWS - 1];
    // each layout can move the portal (top row) and base (bottom row) to its own column
    const mark = (ch, col) => ".".repeat(col) + ch + ".".repeat(COLS - col - 1);
    if (layout.s != null) rows[0] = mark("S", layout.s);
    if (second && layout.s2 != null) rows[0] = rows[0].slice(0, layout.s2) + "Z" + rows[0].slice(layout.s2 + 1); // second portal (Difficulty 2+)
    if (layout.e != null) rows[ROWS - 1] = mark("E", layout.e);
    return parseWorld({ ...WORLDS[world], rows });
  }
  const rows = WORLDS[world].rows.slice();
  let seed = Math.imul(world * MAP_VARIANTS + variant, 0x9e3779b9);
  const pick = size => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * size);
  };
  let beltSide;
  for (let start = 0; start < rows.length; start++) {
    const row = rows[start];
    if (row.includes("~")) {
      // Alternate Jupiter's openings across the board to keep the belts from lining up.
      beltSide ??= pick(2);
      const gap = beltSide * (COLS - 4) + pick(3);
      beltSide = 1 - beltSide;
      rows[start] = "~".repeat(gap) + ".." + "~".repeat(COLS - gap - 2);
      continue;
    }
    if (!row.includes("#")) continue;
    let end = start + 1;
    while (end < rows.length && rows[end].includes("#")) end++;
    // Move whole bands so asteroid clusters, canyon walls and city blocks stay recognizable.
    const mirror = pick(2) === 1;
    const band = rows.slice(start, end).map(line => mirror ? [...line].reverse().join("") : line);
    const left = Math.min(...band.map(line => line.indexOf("#")));
    const right = Math.max(...band.map(line => line.lastIndexOf("#")));
    const offset = pick(COLS - (right - left));
    for (let y = start; y < end; y++) {
      rows[y] = (".".repeat(offset) + band[y - start].slice(left, right + 1)).padEnd(COLS, ".");
    }
    start = end - 1;
  }
  return parseWorld({ ...WORLDS[world], rows });
}

// ============================================================
//  WORLD THEMES: the ground, obstacles and hazards of each world
// ============================================================
const TAU0 = Math.PI * 2;
function hash2(x, y, k = 0) { const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); }
function rrc(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
function lump(c, x, y, k, rx = 0.38, ry = 0.34) { c.beginPath(); for (let j = 0; j < 9; j++) { const a = j / 9 * TAU0, r = 0.8 + 0.2 * hash2(x, y, j + k); c.lineTo(x + 0.5 + Math.cos(a) * rx * r, y + 0.5 + Math.sin(a) * ry * r); } c.closePath(); }
const THEMES = {
  ice: {
    ground(c) {
      c.fillStyle = "#0a1222"; c.fillRect(0, 0, COLS, ROWS);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (hash2(x, y, 5) < 0.3) { c.fillStyle = "rgba(110,160,230,0.07)"; c.beginPath(); c.ellipse(x + 0.5, y + 0.5, 0.7, 0.45, hash2(x, y, 6) * 3, 0, TAU0); c.fill(); }
        for (let k = 0; k < 2; k++) if (hash2(x, y, k + 1) < 0.45) { c.fillStyle = `rgba(210,230,255,${0.2 + 0.5 * hash2(x, y, k + 3)})`; c.fillRect(x + hash2(x, y, k + 7), y + hash2(x, y, k + 9), 0.035, 0.035); }
      }
    },
    grid: "rgba(150,190,255,0.08)",
    rock(c, x, y) { // ice asteroid
      c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.ellipse(x + 0.55, y + 0.84, 0.4, 0.12, 0, 0, TAU0); c.fill();
      const g = c.createLinearGradient(x, y, x + 1, y + 1); g.addColorStop(0, "#dceeff"); g.addColorStop(1, "#4a6f9e");
      c.fillStyle = g; lump(c, x, y, 0, 0.44, 0.4); c.fill();
      c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 0.03; c.beginPath(); c.moveTo(x + 0.28, y + 0.36); c.lineTo(x + 0.5, y + 0.52); c.lineTo(x + 0.7, y + 0.4); c.stroke();
    },
  },
  jupiter: {
    ground(c) { // Jupiter's cloud tops: wide wavy bands of cream, ochre and rust, with storm ovals
      c.fillStyle = "#24170f"; c.fillRect(0, 0, COLS, ROWS);
      const BANDS = ["#3b2818", "#2a1b12", "#46301d", "#2f1d13", "#3f2a1b", "#271810"];
      const edge = (k, x) => Math.sin(x * (0.55 + 0.25 * hash2(k, 1, 31)) + k * 2.1) * 0.22 + Math.sin(x * 1.7 + k) * 0.07;
      let y = -0.4, k = 0;
      while (y < ROWS) {
        const h = 1.3 + hash2(k, 0, 21) * 2.1;
        c.fillStyle = BANDS[k % BANDS.length]; c.beginPath(); c.moveTo(0, y + edge(k, 0));
        for (let x = 0; x <= COLS + 0.01; x += 0.25) c.lineTo(x, y + edge(k, x));
        c.lineTo(COLS, ROWS + 1); c.lineTo(0, ROWS + 1); c.closePath(); c.fill();
        // turbulent streaks riding the band edge
        c.strokeStyle = k % 2 ? "rgba(255,225,180,0.07)" : "rgba(120,60,30,0.18)"; c.lineWidth = 0.08;
        for (let j = 1; j <= 2; j++) { c.beginPath(); const off = y + j * h / 3;
          for (let x = 0; x <= COLS + 0.01; x += 0.25) c.lineTo(x, off + edge(k + j * 7, x) * 0.7); c.stroke(); }
        y += h; k++;
      }
      // storm ovals: one big rust storm plus a couple of pale ones
      const storm = (cx, cy, rx, ry, inner, outer) => {
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, rx); g.addColorStop(0, inner); g.addColorStop(0.7, outer); g.addColorStop(1, "rgba(0,0,0,0)");
        c.save(); c.translate(cx, cy); c.scale(1, ry / rx); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU0); c.fill();
        c.strokeStyle = "rgba(255,220,180,0.12)"; c.lineWidth = 0.06; c.beginPath(); c.arc(0, 0, rx * 0.55, 0.4, 4.2); c.stroke(); c.restore();
      };
      storm(7.3, 9.6, 1.25, 0.62, "rgba(150,62,34,0.55)", "rgba(110,48,28,0.25)");
      storm(2.2, 4.3, 0.6, 0.3, "rgba(240,215,175,0.16)", "rgba(240,215,175,0.05)");
      storm(4.8, 13.2, 0.5, 0.26, "rgba(240,215,175,0.14)", "rgba(240,215,175,0.04)");
    },
    grid: "rgba(255,230,200,0.045)",
    rock(c, x, y) { // ring asteroid: cool slate rock so it stands off the warm clouds
      c.fillStyle = "rgba(0,0,0,0.4)"; c.beginPath(); c.ellipse(x + 0.55, y + 0.84, 0.4, 0.12, 0, 0, TAU0); c.fill();
      const g = c.createLinearGradient(x + 0.15, y + 0.1, x + 0.85, y + 0.9); g.addColorStop(0, "#aab3c4"); g.addColorStop(0.55, "#646d80"); g.addColorStop(1, "#30364a");
      c.fillStyle = g; lump(c, x, y, 3, 0.42, 0.38); c.fill();
      c.strokeStyle = "#0b0d14"; c.lineWidth = 0.035; c.stroke();
      for (let k = 0; k < 2; k++) { // craters: dark bowl with a lit lower rim
        const cx = x + 0.36 + 0.3 * hash2(x, y, k + 40), cy = y + 0.38 + 0.25 * hash2(x, y, k + 44), r = 0.06 + 0.05 * hash2(x, y, k + 48);
        c.fillStyle = "rgba(25,28,40,0.55)"; c.beginPath(); c.ellipse(cx, cy, r, r * 0.75, 0, 0, TAU0); c.fill();
        c.strokeStyle = "rgba(220,228,245,0.45)"; c.lineWidth = 0.022; c.beginPath(); c.ellipse(cx, cy, r, r * 0.75, 0, 0.2, 2.9); c.stroke();
      }
      c.fillStyle = "rgba(255,255,255,0.22)"; c.beginPath(); c.ellipse(x + 0.33, y + 0.3, 0.12, 0.06, -0.5, 0, TAU0); c.fill();
    },
    hazard(c, x, y) { // radiation belt: violet electric storm that flows from cell to cell
      c.save(); c.beginPath(); c.rect(x, y, 1, 1); c.clip();
      const g = c.createLinearGradient(x, y, x, y + 1); g.addColorStop(0, "#120a26"); g.addColorStop(0.5, "#22124a"); g.addColorStop(1, "#120a26");
      c.fillStyle = g; c.fillRect(x, y, 1, 1);
      const wave = (j, xx) => y + 0.22 + j * 0.28 + Math.sin(xx * 2.3 + j * 1.9 + y * 0.7) * 0.08;
      for (let j = 0; j < 3; j++) {
        c.beginPath(); for (let xx = x - 0.05; xx <= x + 1.05; xx += 0.1) c.lineTo(xx, wave(j, xx));
        c.strokeStyle = "rgba(130,100,255,0.35)"; c.lineWidth = 0.11; c.stroke();
        c.strokeStyle = "rgba(170,215,255,0.55)"; c.lineWidth = 0.03; c.stroke();
      }
      if (hash2(x, y, 60) < 0.3) { // the odd lightning crackle
        c.strokeStyle = "#d8f0ff"; c.lineWidth = 0.035; c.beginPath();
        let px = x + 0.2 + 0.6 * hash2(x, y, 61), py = y + 0.12; c.moveTo(px, py);
        for (let s = 1; s <= 4; s++) { px += (hash2(x, y, 62 + s) - 0.5) * 0.3; py += 0.19; c.lineTo(px, py); } c.stroke();
      }
      c.restore();
    },
    hazardLive(c, x, y, t) { const p = (t * 0.6 + x * 0.11 + y * 0.05) % 1; c.fillStyle = `rgba(140,150,255,${0.2 * Math.sin(p * Math.PI)})`; c.fillRect(x, y, 1, 1); },
  },
  mars: {
    ground(c) {
      c.fillStyle = "#22100b"; c.fillRect(0, 0, COLS, ROWS);
      c.strokeStyle = "rgba(150,65,35,0.2)"; c.lineWidth = 0.1;
      for (let k = 0; k < ROWS * 1.5; k++) { const y0 = k * 0.7; c.beginPath(); c.moveTo(0, y0); for (let x = 0; x <= COLS; x += 0.5) c.lineTo(x, y0 + Math.sin(x * 0.9 + k) * 0.15); c.stroke(); }
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (hash2(x, y, 2) < 0.3) { c.fillStyle = "rgba(90,35,20,0.6)"; c.beginPath(); c.arc(x + hash2(x, y, 3), y + hash2(x, y, 4), 0.05, 0, TAU0); c.fill(); }
    },
    grid: "rgba(255,150,110,0.07)",
    rock(c, x, y) { // canyon wall
      const g = c.createLinearGradient(x, y, x, y + 1); g.addColorStop(0, "#b0573a"); g.addColorStop(1, "#4a1c10");
      c.fillStyle = g; rrc(c, x + 0.02, y + 0.02, 0.96, 0.96, 0.12); c.fill();
      c.strokeStyle = "rgba(60,20,10,0.55)"; c.lineWidth = 0.04;
      for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x + 0.06, y + k * 0.24 + hash2(x, y, k) * 0.05); c.lineTo(x + 0.94, y + k * 0.24 + hash2(x, y, k + 4) * 0.05); c.stroke(); }
      c.fillStyle = "rgba(255,190,150,0.2)"; c.fillRect(x + 0.06, y + 0.06, 0.88, 0.06);
    },
  },
  earth: {
    ground(c) { // ruined city streets: cracked concrete slabs, scorch marks, a few fires
      c.fillStyle = "#1b1e25"; c.fillRect(0, 0, COLS, ROWS);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const v = hash2(x, y, 70);
        if (v < 0.3) { c.fillStyle = `rgba(150,160,180,${0.012 + 0.02 * hash2(x, y, 71)})`; c.fillRect(x, y, 1, 1); }
        if (hash2(x, y, 72) < 0.35) { // crack
          c.strokeStyle = "rgba(0,0,0,0.45)"; c.lineWidth = 0.025; c.beginPath();
          let px = x + hash2(x, y, 73), py = y + hash2(x, y, 74); c.moveTo(px, py);
          for (let k = 0; k < 3; k++) { px += (hash2(x, y, 75 + k) - 0.5) * 0.5; py += (hash2(x, y, 78 + k) - 0.5) * 0.5; c.lineTo(px, py); } c.stroke();
        }
        if (hash2(x, y, 81) < 0.08) { // scorch mark
          const cx = x + 0.5, cy = y + 0.5, g = c.createRadialGradient(cx, cy, 0, cx, cy, 0.7);
          g.addColorStop(0, "rgba(0,0,0,0.5)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - 0.3, y - 0.3, 1.6, 1.6);
        }
        if (hash2(x, y, 2) < 0.022) { // burning debris
          const fx = x + 0.3 + 0.4 * hash2(x, y, 3), fy = y + 0.3 + 0.4 * hash2(x, y, 4), g = c.createRadialGradient(fx, fy, 0, fx, fy, 0.45);
          g.addColorStop(0, "rgba(255,170,80,0.35)"); g.addColorStop(1, "rgba(255,90,40,0)"); c.fillStyle = g; c.fillRect(fx - 0.5, fy - 0.5, 1, 1);
          c.fillStyle = "#ffb15a"; c.beginPath(); c.arc(fx, fy, 0.05, 0, TAU0); c.fill();
        }
        if (hash2(x, y, 84) < 0.25) { c.fillStyle = "rgba(120,125,140,0.35)"; for (let k = 0; k < 3; k++) c.fillRect(x + hash2(x, y, 85 + k), y + hash2(x, y, 88 + k), 0.05, 0.04); }
      }
    },
    grid: "rgba(160,170,200,0.05)",
    rockRun(c, x0, y, n) { // a row of building squares drawn as one city block: sidewalk, one long roof, details along it
      const h = hash2(x0, y, 200), tall = 0.1 + 0.12 * hash2(x0, y, 201);
      const ROOF = [["#7a7f8c", "#41454f"], ["#62707f", "#323c4a"], ["#7d7268", "#433a33"], ["#5d6b62", "#313b35"]][Math.floor(h * 4)];
      // sidewalk around the block
      rrc(c, x0 + 0.02, y + 0.02, n - 0.04, 0.96, 0.1); c.fillStyle = "#3b3f49"; c.fill();
      c.strokeStyle = "rgba(255,255,255,0.08)"; c.lineWidth = 0.02; c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 0.015; for (let k = 1; k < n * 4; k++) { const xx = x0 + k * 0.25; c.beginPath(); c.moveTo(xx, y + 0.03); c.lineTo(xx, y + 0.1); c.moveTo(xx, y + 0.9); c.lineTo(xx, y + 0.97); c.stroke(); }
      // building: shadow length hints at height
      c.fillStyle = "rgba(0,0,0,0.5)"; rrc(c, x0 + 0.1 + tall, y + 0.12 + tall * 0.6, n - 0.2, 0.76, 0.05); c.fill();
      const g = c.createLinearGradient(x0, y, x0 + Math.min(n, 2), y + 1); g.addColorStop(0, ROOF[0]); g.addColorStop(1, ROOF[1]);
      rrc(c, x0 + 0.1, y + 0.12, n - 0.2, 0.76, 0.05); c.fillStyle = g; c.fill(); c.strokeStyle = "#0b0d12"; c.lineWidth = 0.035; c.stroke();
      c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(x0 + 0.18, y + 0.2, n - 0.36, 0.6); // roof inside the parapet
      c.fillStyle = "rgba(255,255,255,0.14)"; c.fillRect(x0 + 0.12, y + 0.14, n - 0.24, 0.035);
      // roof seams between sections
      c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = 0.025; for (let k = 1; k < n; k++) { c.beginPath(); c.moveTo(x0 + k, y + 0.2); c.lineTo(x0 + k, y + 0.8); c.stroke(); }
      const box = (bx, by, w, hh, col) => { c.fillStyle = "rgba(0,0,0,0.4)"; c.fillRect(bx + 0.03, by + 0.03, w, hh); c.fillStyle = col; c.fillRect(bx, by, w, hh); c.strokeStyle = "rgba(0,0,0,0.55)"; c.lineWidth = 0.02; c.strokeRect(bx, by, w, hh); };
      const pad = n >= 3 && hash2(x0, y, 202) < 0.5 ? Math.floor(n / 2) : -1, broken = hash2(x0, y, 203) < 0.35 ? (hash2(x0, y, 204) < 0.5 ? 0 : n - 1) : -1;
      for (let k = 0; k < n; k++) {
        const cx = x0 + k + 0.5, cy = y + 0.5, d = hash2(x0 + k, y, 205);
        if (k === pad) { // helipad
          c.strokeStyle = "rgba(230,200,90,0.8)"; c.lineWidth = 0.035; c.beginPath(); c.arc(cx, cy, 0.22, 0, TAU0); c.stroke();
          c.fillStyle = "rgba(235,230,215,0.85)"; c.fillRect(cx - 0.1, cy - 0.12, 0.045, 0.24); c.fillRect(cx + 0.055, cy - 0.12, 0.045, 0.24); c.fillRect(cx - 0.1, cy - 0.022, 0.2, 0.045);
        } else if (k === broken) { // bomb damage: roof caved in, glowing
          const hg = c.createRadialGradient(cx, cy, 0, cx, cy, 0.26); hg.addColorStop(0, "#ff9a4a"); hg.addColorStop(0.35, "#5a2412"); hg.addColorStop(1, "rgba(20,10,8,0.95)");
          c.fillStyle = hg; c.beginPath(); for (let j = 0; j < 8; j++) { const a = j / 8 * TAU0, r = 0.17 + 0.08 * hash2(x0 + k, y, 210 + j); c.lineTo(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r); } c.closePath(); c.fill();
          c.fillStyle = "#80848e"; for (let j = 0; j < 4; j++) c.fillRect(cx - 0.3 + 0.6 * hash2(x0 + k, y, 220 + j), cy - 0.25 + 0.5 * hash2(x0 + k, y, 224 + j), 0.06, 0.045);
        } else if (d < 0.3) { // AC units
          box(cx - 0.26, cy - 0.17, 0.2, 0.15, "#9aa2b0"); box(cx + 0.04, cy + 0.02, 0.2, 0.15, "#8b93a2");
          c.strokeStyle = "rgba(40,45,55,0.8)"; c.lineWidth = 0.018; c.beginPath(); c.arc(cx - 0.16, cy - 0.095, 0.05, 0, TAU0); c.stroke(); c.beginPath(); c.arc(cx + 0.14, cy + 0.095, 0.05, 0, TAU0); c.stroke();
        } else if (d < 0.5) { // water tank
          c.fillStyle = "rgba(0,0,0,0.4)"; c.beginPath(); c.arc(cx + 0.04, cy + 0.04, 0.16, 0, TAU0); c.fill();
          const t = c.createRadialGradient(cx - 0.05, cy - 0.05, 0, cx, cy, 0.16); t.addColorStop(0, "#b48a64"); t.addColorStop(1, "#5e4330");
          c.fillStyle = t; c.beginPath(); c.arc(cx, cy, 0.16, 0, TAU0); c.fill(); c.strokeStyle = "#1a120c"; c.lineWidth = 0.025; c.stroke();
        } else if (d < 0.72) { // skylight strip
          box(cx - 0.3, cy - 0.12, 0.6, 0.24, "#2b4a63"); c.fillStyle = "rgba(170,210,240,0.3)"; c.fillRect(cx - 0.27, cy - 0.09, 0.25, 0.18);
        } else if (d < 0.85) { // vents
          c.fillStyle = "#2a2e37"; for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(cx - 0.2 + j * 0.2, cy, 0.055, 0, TAU0); c.fill(); }
        } // else: bare roof
      }
      if (hash2(x0, y, 206) < 0.5) { c.fillStyle = "#ff5d5d"; c.beginPath(); c.arc(x0 + n - 0.22, y + 0.24, 0.035, 0, TAU0); c.fill(); } // antenna beacon
    },
    rock(c, x, y) { // building rooftop, seen from above
      const kind = hash2(x, y, 13), tone = hash2(x, y, 14);
      const roofA = tone < 0.33 ? "#6b6f7a" : tone < 0.66 ? "#5d6675" : "#706660", roofB = tone < 0.33 ? "#3a3d47" : tone < 0.66 ? "#323a48" : "#3f3833";
      c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(x + 0.12, y + 0.14, 0.9, 0.9); // shadow falls bottom-right
      const g = c.createLinearGradient(x, y, x + 1, y + 1); g.addColorStop(0, roofA); g.addColorStop(1, roofB);
      rrc(c, x + 0.04, y + 0.04, 0.9, 0.9, 0.05); c.fillStyle = g; c.fill(); c.strokeStyle = "#0b0d12"; c.lineWidth = 0.035; c.stroke();
      c.fillStyle = "rgba(0,0,0,0.28)"; c.fillRect(x + 0.12, y + 0.12, 0.74, 0.74); // inset roof inside the parapet
      c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(x + 0.06, y + 0.06, 0.86, 0.04);
      const box = (bx, by, w, h, col) => { c.fillStyle = "rgba(0,0,0,0.4)"; c.fillRect(x + bx + 0.03, y + by + 0.03, w, h); c.fillStyle = col; c.fillRect(x + bx, y + by, w, h); c.strokeStyle = "rgba(0,0,0,0.5)"; c.lineWidth = 0.02; c.strokeRect(x + bx, y + by, w, h); };
      if (kind < 0.3) { // AC units
        box(0.2, 0.22, 0.24, 0.18, "#9aa2b0"); box(0.52, 0.56, 0.22, 0.18, "#8b93a2");
        c.strokeStyle = "rgba(40,45,55,0.8)"; c.lineWidth = 0.02; c.beginPath(); c.arc(x + 0.32, y + 0.31, 0.06, 0, TAU0); c.arc(x + 0.63, y + 0.65, 0.055, 0, TAU0); c.stroke();
      } else if (kind < 0.55) { // water tank
        c.fillStyle = "rgba(0,0,0,0.4)"; c.beginPath(); c.arc(x + 0.55, y + 0.55, 0.18, 0, TAU0); c.fill();
        const t = c.createRadialGradient(x + 0.44, y + 0.44, 0, x + 0.5, y + 0.5, 0.18); t.addColorStop(0, "#b48a64"); t.addColorStop(1, "#5e4330");
        c.fillStyle = t; c.beginPath(); c.arc(x + 0.5, y + 0.5, 0.18, 0, TAU0); c.fill(); c.strokeStyle = "#1a120c"; c.lineWidth = 0.025; c.stroke();
        c.strokeStyle = "rgba(30,20,12,0.6)"; c.beginPath(); c.arc(x + 0.5, y + 0.5, 0.1, 0, TAU0); c.stroke();
      } else if (kind < 0.72) { // skylight
        box(0.26, 0.3, 0.46, 0.36, "#2b4a63");
        c.fillStyle = "rgba(170,210,240,0.35)"; c.fillRect(x + 0.29, y + 0.33, 0.18, 0.3);
        c.strokeStyle = "rgba(15,25,35,0.8)"; c.lineWidth = 0.02; c.beginPath(); c.moveTo(x + 0.49, y + 0.3); c.lineTo(x + 0.49, y + 0.66); c.stroke();
      } else if (kind < 0.84) { // helipad
        c.strokeStyle = "rgba(230,200,90,0.75)"; c.lineWidth = 0.035; c.beginPath(); c.arc(x + 0.49, y + 0.49, 0.25, 0, TAU0); c.stroke();
        c.fillStyle = "rgba(235,230,215,0.8)"; c.fillRect(x + 0.38, y + 0.36, 0.05, 0.26); c.fillRect(x + 0.55, y + 0.36, 0.05, 0.26); c.fillRect(x + 0.38, y + 0.46, 0.22, 0.05);
      } else { // bombed-out: broken corner, rubble and a smouldering hole
        c.fillStyle = "#1b1e25"; c.beginPath(); c.moveTo(x + 0.95, y + 0.04); c.lineTo(x + 0.95, y + 0.42); c.lineTo(x + 0.72, y + 0.3); c.lineTo(x + 0.6, y + 0.04); c.closePath(); c.fill();
        const h = c.createRadialGradient(x + 0.45, y + 0.55, 0, x + 0.45, y + 0.55, 0.22); h.addColorStop(0, "#ff9a4a"); h.addColorStop(0.35, "#5a2412"); h.addColorStop(1, "rgba(20,10,8,0.9)");
        c.fillStyle = h; c.beginPath(); c.ellipse(x + 0.45, y + 0.55, 0.2, 0.16, 0.4, 0, TAU0); c.fill();
        c.fillStyle = "#7a7e88"; for (let k = 0; k < 4; k++) c.fillRect(x + 0.2 + 0.55 * hash2(x, y, 90 + k), y + 0.2 + 0.6 * hash2(x, y, 94 + k), 0.07, 0.05);
      }
      if (hash2(x, y, 9) < 0.2) { c.fillStyle = "#ff5d5d"; c.beginPath(); c.arc(x + 0.84, y + 0.16, 0.035, 0, TAU0); c.fill(); } // antenna beacon
    },
  },
};

// ---------- alternative Earth looks (picked on the stage page) ----------
function drawTree(c, tx, ty, r, light = "#6fa35a", dark = "#2c5232") {
  c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.arc(tx + r * 0.3, ty + r * 0.35, r, 0, TAU0); c.fill();
  const g = c.createRadialGradient(tx - r * 0.35, ty - r * 0.35, 0, tx, ty, r); g.addColorStop(0, light); g.addColorStop(1, dark);
  c.fillStyle = g; c.beginPath(); c.arc(tx, ty, r, 0, TAU0); c.fill(); c.strokeStyle = "rgba(10,25,14,0.7)"; c.lineWidth = 0.02; c.stroke();
}
const EARTH_LOOKS = [
  { key: "earth", name: "Ruins", d: "Bombed-out city at night" },
  { key: "earthGreen", name: "Reclaimed", d: "Nature taking the city back" },
  { key: "earthHome", name: "Hometown", d: "Suburb lawns and house roofs" },
  { key: "earthNeon", name: "Night City", d: "Neon, wet streets, lamp light" },
];
THEMES.earthGreen = {
  ground(c) { // weathered concrete slabs with dirt patches: a real surface for things to stand on
    c.fillStyle = "#5a5a52"; c.fillRect(0, 0, COLS, ROWS);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const v = hash2(x, y, 341); // each slab a slightly different tone, warm or cool
      c.fillStyle = v < 0.33 ? "rgba(120,100,70,0.16)" : v < 0.66 ? "rgba(90,100,110,0.14)" : "rgba(255,255,240,0.05)"; c.fillRect(x, y, 1, 1);
      c.strokeStyle = "rgba(30,30,26,0.35)"; c.lineWidth = 0.02; c.strokeRect(x + 0.01, y + 0.01, 0.98, 0.98); // slab joints
      if (hash2(x, y, 342) < 0.28) { const px = x + 0.25 + 0.5 * hash2(x, y, 343), py = y + 0.25 + 0.5 * hash2(x, y, 344); // dirt patch
        c.fillStyle = "rgba(110,82,52,0.45)"; c.beginPath(); c.ellipse(px, py, 0.22 + 0.15 * hash2(x, y, 345), 0.14 + 0.08 * hash2(x, y, 346), hash2(x, y, 347) * 3, 0, TAU0); c.fill(); }
      if (hash2(x, y, 320) < 0.35) { c.strokeStyle = "rgba(25,24,20,0.6)"; c.lineWidth = 0.025; c.beginPath(); let px = x + hash2(x, y, 321), py = y + hash2(x, y, 322); c.moveTo(px, py);
        for (let k = 0; k < 3; k++) { px += (hash2(x, y, 323 + k) - 0.5) * 0.5; py += (hash2(x, y, 326 + k) - 0.5) * 0.5; c.lineTo(px, py); } c.stroke(); } // crack
      if (hash2(x, y, 336) < 0.3) { c.fillStyle = "rgba(140,135,125,0.6)"; for (let k = 0; k < 3; k++) c.fillRect(x + hash2(x, y, 337 + k), y + hash2(x, y, 340 + k), 0.05, 0.04); } // rubble specks
    }
  },
  grid: "rgba(180,220,170,0.05)",
  rockRun(c, x0, y, n) { // overgrown concrete ruin
    c.fillStyle = "rgba(0,0,0,0.45)"; rrc(c, x0 + 0.14, y + 0.14, n - 0.16, 0.86, 0.06); c.fill();
    const g = c.createLinearGradient(x0, y, x0 + Math.min(n, 2), y + 1); g.addColorStop(0, "#858d80"); g.addColorStop(1, "#464e46");
    rrc(c, x0 + 0.06, y + 0.06, n - 0.12, 0.86, 0.06); c.fillStyle = g; c.fill(); c.strokeStyle = "#0b0f0c"; c.lineWidth = 0.035; c.stroke();
    c.fillStyle = "rgba(0,0,0,0.22)"; c.fillRect(x0 + 0.14, y + 0.14, n - 0.28, 0.7);
    for (let k = 0; k < n * 3; k++) { c.fillStyle = "rgba(85,125,60,0.55)"; c.beginPath(); c.ellipse(x0 + 0.2 + (n - 0.4) * hash2(x0, y, 340 + k), y + 0.2 + 0.6 * hash2(x0, y, 360 + k), 0.12, 0.07, hash2(x0, y, 380 + k) * 3, 0, TAU0); c.fill(); }
    for (let k = 0; k < n; k++) {
      const cx = x0 + k + 0.5, cy = y + 0.5, d = hash2(x0 + k, y, 400);
      if (d < 0.4) drawTree(c, cx + (hash2(x0 + k, y, 401) - 0.5) * 0.2, cy, 0.2 + 0.08 * hash2(x0 + k, y, 402), "#7fb062", "#2c5232");
      else if (d < 0.6) { c.fillStyle = "#151a16"; c.beginPath(); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU0, r = 0.14 + 0.07 * hash2(x0 + k, y, 403 + j); c.lineTo(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r); } c.closePath(); c.fill(); c.fillStyle = "rgba(90,140,60,0.7)"; c.beginPath(); c.arc(cx, cy, 0.07, 0, TAU0); c.fill(); }
      else { c.fillStyle = "#9aa096"; for (let j = 0; j < 3; j++) c.fillRect(cx - 0.25 + 0.5 * hash2(x0 + k, y, 410 + j), cy - 0.2 + 0.4 * hash2(x0 + k, y, 413 + j), 0.07, 0.05); }
    }
    for (let k = 0; k < n * 2; k++) { const vx = x0 + 0.15 + (n - 0.3) * hash2(x0, y, 420 + k), vy = hash2(x0, y, 440 + k) < 0.5 ? y + 0.08 : y + 0.9; c.fillStyle = "#3f6e35"; c.beginPath(); c.arc(vx, vy, 0.05 + 0.04 * hash2(x0, y, 460 + k), 0, TAU0); c.fill(); }
  },
  rock(c, x, y) { this.rockRun(c, x, y, 1); },
};
THEMES.earthHome = {
  ground(c) {
    c.fillStyle = "#213a20"; c.fillRect(0, 0, COLS, ROWS);
    for (let x = 0; x < COLS * 2; x++) if (x % 2) { c.fillStyle = "rgba(150,200,110,0.05)"; c.fillRect(x * 0.5, 0, 0.5, ROWS); }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (hash2(x, y, 500) < 0.25) for (let k = 0; k < 3; k++) { c.fillStyle = ["#e8d26a", "#e88aa0", "#f2f2f2"][k]; c.beginPath(); c.arc(x + hash2(x, y, 501 + k), y + hash2(x, y, 504 + k), 0.025, 0, TAU0); c.fill(); }
      if (hash2(x, y, 510) < 0.06) { c.fillStyle = "rgba(70,120,55,0.55)"; c.beginPath(); c.ellipse(x + 0.3 + 0.4 * hash2(x, y, 511), y + 0.3 + 0.4 * hash2(x, y, 512), 0.13 * 1.4, 0.13 * 0.8, 0, 0, TAU0); c.fill(); } // flat moss, not a tree (trees read as "can't build")
      if (hash2(x, y, 513) < 0.04) { c.fillStyle = "#5a4630"; rrc(c, x + 0.15, y + 0.3, 0.7, 0.4, 0.08); c.fill(); c.fillStyle = "#7fae4a"; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + 0.25 + k * 0.17, y + 0.5, 0.06, 0, TAU0); c.fill(); } }
    }
  },
  grid: "rgba(200,240,170,0.05)",
  rockRun(c, x0, y, n) { for (let k = 0; k < n; k++) this.house(c, x0 + k, y); },
  house(c, x, y) { // one house: hipped roof seen from above, lit top half, chimney or solar panels
    const R = [["#d0694c", "#8a3a28"], ["#6f86ad", "#3b4a66"], ["#a9805a", "#5f4630"], ["#5b5f6b", "#30333b"], ["#c9a15a", "#7d5f2c"]][Math.floor(hash2(x, y, 520) * 5)];
    const L = x + 0.1, T = y + 0.12, W = 0.8, H = 0.76, mid = T + H / 2, hip = 0.2;
    c.fillStyle = "rgba(0,0,0,0.45)"; c.fillRect(L + 0.08, T + 0.08, W, H);
    c.fillStyle = R[0]; c.beginPath(); c.moveTo(L, T); c.lineTo(L + W, T); c.lineTo(L + W - hip, mid); c.lineTo(L + hip, mid); c.closePath(); c.fill();
    c.fillStyle = R[1]; c.beginPath(); c.moveTo(L, T + H); c.lineTo(L + W, T + H); c.lineTo(L + W - hip, mid); c.lineTo(L + hip, mid); c.closePath(); c.fill();
    for (const [ex, ix, shade] of [[L, L + hip, "rgba(0,0,0,0.2)"], [L + W, L + W - hip, "rgba(255,255,255,0.1)"]]) { // hip ends
      c.beginPath(); c.moveTo(ex, T); c.lineTo(ix, mid); c.lineTo(ex, T + H); c.closePath(); c.fillStyle = R[0]; c.fill(); c.fillStyle = shade; c.fill(); }
    c.strokeStyle = "rgba(0,0,0,0.2)"; c.lineWidth = 0.014;
    for (let k = 1; k < 4; k++) { const d = k * 0.09; c.beginPath(); c.moveTo(L + d * 0.65, T + d); c.lineTo(L + W - d * 0.65, T + d); c.moveTo(L + d * 0.65, T + H - d); c.lineTo(L + W - d * 0.65, T + H - d); c.stroke(); }
    c.strokeStyle = "#140c08"; c.lineWidth = 0.035; c.strokeRect(L, T, W, H);
    c.lineWidth = 0.028; c.beginPath(); c.moveTo(L + hip, mid); c.lineTo(L + W - hip, mid); c.moveTo(L, T); c.lineTo(L + hip, mid); c.lineTo(L, T + H); c.moveTo(L + W, T); c.lineTo(L + W - hip, mid); c.lineTo(L + W, T + H); c.stroke();
    const d = hash2(x, y, 530);
    if (d < 0.35) { c.fillStyle = "#1f2f4a"; c.fillRect(L + 0.2, T + 0.06, 0.4, 0.22); c.strokeStyle = "#8fb0d8"; c.lineWidth = 0.014; c.strokeRect(L + 0.2, T + 0.06, 0.4, 0.22); c.beginPath(); c.moveTo(L + 0.4, T + 0.06); c.lineTo(L + 0.4, T + 0.28); c.moveTo(L + 0.2, T + 0.17); c.lineTo(L + 0.6, T + 0.17); c.stroke(); }
    else if (d < 0.75) { const cx = d < 0.55 ? L + 0.56 : L + 0.14; c.fillStyle = "rgba(0,0,0,0.4)"; c.fillRect(cx + 0.03, T + H - 0.25, 0.12, 0.12); c.fillStyle = "#8a5a44"; c.fillRect(cx, T + H - 0.28, 0.12, 0.12); c.strokeStyle = "#140c08"; c.lineWidth = 0.02; c.strokeRect(cx, T + H - 0.28, 0.12, 0.12); }
  },
  rock(c, x, y) { this.rockRun(c, x, y, 1); },
};
THEMES.earthNeon = {
  ground(c) {
    c.fillStyle = "#0c0e16"; c.fillRect(0, 0, COLS, ROWS);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (hash2(x, y, 600) < 0.14) { const px = x + hash2(x, y, 601), py = y + hash2(x, y, 602), col = hash2(x, y, 603) < 0.5 ? "255,80,190" : "60,220,255";
        const g = c.createRadialGradient(px, py, 0, px, py, 0.5); g.addColorStop(0, `rgba(${col},0.22)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.ellipse(px, py, 0.5, 0.25, 0, 0, TAU0); c.fill(); }
      if (hash2(x, y, 604) < 0.07) { const px = x + 0.5, py = y + 0.5, g = c.createRadialGradient(px, py, 0, px, py, 0.75); g.addColorStop(0, "rgba(255,205,130,0.22)"); g.addColorStop(1, "rgba(255,205,130,0)"); c.fillStyle = g; c.fillRect(px - 0.8, py - 0.8, 1.6, 1.6); c.fillStyle = "#ffe2a8"; c.beginPath(); c.arc(px, py, 0.04, 0, TAU0); c.fill(); }
      if (hash2(x, y, 605) < 0.3) { c.strokeStyle = "rgba(0,0,0,0.5)"; c.lineWidth = 0.02; c.beginPath(); c.moveTo(x + hash2(x, y, 606), y + hash2(x, y, 607)); c.lineTo(x + hash2(x, y, 608), y + hash2(x, y, 609)); c.stroke(); }
    }
  },
  grid: "rgba(140,160,255,0.05)",
  rockRun(c, x0, y, n) { // dark tower roof with a glowing sign along its front
    const NEON = ["#ff4fd8", "#3ce0ff", "#ffd25d", "#7dff8a"][Math.floor(hash2(x0, y, 620) * 4)];
    c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(x0 + 0.16, y + 0.16, n - 0.2, 0.84);
    const g = c.createLinearGradient(x0, y, x0 + Math.min(n, 2), y + 1); g.addColorStop(0, "#2c3247"); g.addColorStop(1, "#141826");
    rrc(c, x0 + 0.06, y + 0.06, n - 0.12, 0.84, 0.05); c.fillStyle = g; c.fill(); c.strokeStyle = "#05060b"; c.lineWidth = 0.035; c.stroke();
    c.strokeStyle = "rgba(170,190,255,0.5)"; c.lineWidth = 0.025; c.strokeRect(x0 + 0.14, y + 0.14, n - 0.28, 0.68);
    c.fillStyle = "rgba(190,205,255,0.18)"; c.fillRect(x0 + 0.08, y + 0.08, n - 0.16, 0.04);
    const sx0 = x0 + 0.2, sx1 = x0 + n - 0.2, sy = y + 0.82;
    for (const [w, a] of [[0.16, 0.18], [0.08, 0.45], [0.03, 1]]) { c.strokeStyle = hexToRgba(NEON, a); c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(sx0, sy); c.lineTo(sx1, sy); c.stroke(); }
    c.lineCap = "butt";
    for (let k = 0; k < n; k++) {
      const cx = x0 + k + 0.5, cy = y + 0.42, d = hash2(x0 + k, y, 630);
      if (d < 0.3) { const bg = c.createLinearGradient(cx - 0.25, 0, cx + 0.25, 0); bg.addColorStop(0, hexToRgba(NEON, 0.9)); bg.addColorStop(1, "rgba(120,60,255,0.8)"); c.fillStyle = bg; c.fillRect(cx - 0.26, cy - 0.12, 0.52, 0.2); c.strokeStyle = "#05060b"; c.lineWidth = 0.02; c.strokeRect(cx - 0.26, cy - 0.12, 0.52, 0.2); }
      else if (d < 0.55) { c.fillStyle = "rgba(255,210,120,0.75)"; c.fillRect(cx - 0.2, cy - 0.1, 0.4, 0.18); c.strokeStyle = "#05060b"; c.lineWidth = 0.02; c.beginPath(); c.moveTo(cx, cy - 0.1); c.lineTo(cx, cy + 0.08); c.stroke(); }
      else if (d < 0.8) { c.fillStyle = "#1c2030"; c.fillRect(cx - 0.18, cy - 0.12, 0.16, 0.14); c.fillRect(cx + 0.04, cy - 0.04, 0.16, 0.14); c.strokeStyle = "rgba(150,170,255,0.3)"; c.lineWidth = 0.015; c.strokeRect(cx - 0.18, cy - 0.12, 0.16, 0.14); c.strokeRect(cx + 0.04, cy - 0.04, 0.16, 0.14); }
    }
    c.fillStyle = "#ff3b3b"; c.beginPath(); c.arc(x0 + n - 0.24, y + 0.22, 0.04, 0, TAU0); c.fill();
  },
  rock(c, x, y) { this.rockRun(c, x, y, 1); },
};
function hexToRgba(hex, a) { const v = parseInt(hex.slice(1), 16); return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`; }

function drawScenery(c, theme, x, y) {
  c.save();
  c.translate(x, y);
  if (theme.startsWith("earth")) { // city park: grass with clusters of tree canopies
    c.fillStyle = "#1f3324"; c.fillRect(0, 0, 1, 1);
    for (let k = 0; k < 4; k++) { c.fillStyle = "rgba(90,130,70,0.18)"; c.beginPath(); c.ellipse(hash2(x, y, 100 + k), hash2(x, y, 104 + k), 0.25, 0.15, hash2(x, y, 108 + k) * 3, 0, TAU0); c.fill(); }
    const trees = 2 + Math.floor(hash2(x, y, 110) * 2);
    for (let k = 0; k < trees; k++) {
      const tx = 0.2 + 0.6 * hash2(x, y, 111 + k), ty = 0.2 + 0.6 * hash2(x, y, 115 + k), r = 0.14 + 0.08 * hash2(x, y, 119 + k);
      c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.arc(tx + 0.05, ty + 0.06, r, 0, TAU0); c.fill();
      const g = c.createRadialGradient(tx - r * 0.35, ty - r * 0.35, 0, tx, ty, r); g.addColorStop(0, "#6fa35a"); g.addColorStop(1, "#2c5232");
      c.fillStyle = g; c.beginPath(); c.arc(tx, ty, r, 0, TAU0); c.fill(); c.strokeStyle = "rgba(10,25,14,0.7)"; c.lineWidth = 0.02; c.stroke();
    }
  } else if (theme === "ice") {
    c.fillStyle = "#213d58"; c.beginPath();
    c.moveTo(0.05, 0.7); c.lineTo(0.4, 0.2); c.lineTo(0.95, 0.35); c.lineTo(0.65, 0.85); c.closePath(); c.fill();
    c.strokeStyle = "#769bbd"; c.lineWidth = 0.025;
    c.beginPath(); c.moveTo(0.15, 0.66); c.lineTo(0.48, 0.56); c.lineTo(0.57, 0.33); c.stroke();
  } else if (theme === "jupiter") { // drifting probe wreck: solar panel + strut
    c.translate(0.5, 0.5); c.rotate((hash2(x, y, 11) - 0.5) * 1.2);
    c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(-0.3, -0.08, 0.64, 0.26);
    c.fillStyle = "#1f3556"; c.fillRect(-0.34, -0.15, 0.36, 0.28);
    c.strokeStyle = "#6d93c4"; c.lineWidth = 0.02; c.strokeRect(-0.34, -0.15, 0.36, 0.28);
    c.beginPath(); c.moveTo(-0.16, -0.15); c.lineTo(-0.16, 0.13); c.moveTo(-0.34, -0.01); c.lineTo(0.02, -0.01); c.stroke();
    c.fillStyle = "#7c8496"; c.fillRect(0.02, -0.03, 0.2, 0.06);
    c.fillStyle = "#aab3c4"; c.beginPath(); c.arc(0.26, 0, 0.07, 0, TAU0); c.fill();
  } else {
    c.translate(0.5, 0.5);
    c.rotate((hash2(x, y, 11) - 0.5) * 1.4);
    c.fillStyle = theme === "mars" ? "#745347" : "#777781";
    c.fillRect(-0.29, -0.1, 0.58, 0.2);
    c.fillStyle = "#a58362"; c.fillRect(-0.07, -0.17, 0.14, 0.34);
    c.fillStyle = "#24242c"; c.fillRect(0.14, -0.065, 0.1, 0.13);
  }
  c.restore();
}
