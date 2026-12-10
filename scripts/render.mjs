// Living Pond Profile · https://github.com/Avrohandri/living-pond-profile
// Copyright (c) 2026 Faisol Rukmana (@Avrohandri). MIT License, see LICENSE.

// Koi pond SVG renderer in a glyph-grid style. Every cell of the pond holds one small
// glyph (dash, dot, pill or ellipse) coloured by what lies there and turned to follow
// its form. Koi are painted smoothly, then seen through a fixed grid of dots, so a
// swimming koi lights up cell by cell.
// Pure function of (contributions, username). No JavaScript runs inside the SVG;
// motion uses SMIL, which GitHub README images play.

export const MAX = 4000;

export const TIERS = [
  { at: 0, name: "Still Water" },
  { at: 1, name: "First Koi" },
  { at: 100, name: "River Stones" },
  { at: 300, name: "Lotus Bloom" },
  { at: 600, name: "Stepping Stones" },
  { at: 1000, name: "Willow Shade" },
  { at: 1500, name: "Dragonfly" },
  { at: 2200, name: "Red Bridge" },
  { at: 3000, name: "Sakura Drift" },
  { at: 4000, name: "Legendary Pond" },
];

// Each koi joins at its threshold, then keeps growing as contributions rise.
export const KOI = [
  { at: 1, variety: "kohaku", label: "Kohaku" },
  { at: 50, variety: "chagoi", label: "Chagoi" },
  { at: 150, variety: "showa", label: "Showa" },
  { at: 300, variety: "sanke", label: "Sanke" },
  { at: 500, variety: "tancho", label: "Tancho" },
  { at: 700, variety: "asagi", label: "Asagi" },
  { at: 950, variety: "ogon", label: "Yamabuki Ogon" },
  { at: 1200, variety: "shusui", label: "Shusui" },
  { at: 1500, variety: "hiutsuri", label: "Hi Utsuri" },
  { at: 1800, variety: "kujaku", label: "Kujaku" },
  { at: 2100, variety: "goshiki", label: "Goshiki" },
  { at: 2450, variety: "platinum", label: "Platinum Ogon" },
  { at: 2800, variety: "butterfly", label: "Butterfly Kohaku" },
  { at: 3200, variety: "kinshowa", label: "Kin Showa" },
  { at: 3600, variety: "ochiba", label: "Ochiba" },
  { at: 4000, variety: "kinryu", label: "Kin Ryu" },
];

const W = 880;
const SH = 336; // scene height
const H = 400;
const CELL = 7;
const COLS = Math.floor(W / CELL);
const ROWS = Math.floor(SH / CELL);
const OX = (W - COLS * CELL) / 2;
const BRIDGE = [640, 690];

// ---------- math ----------

const f = (n) => String(Math.round(n * 10) / 10);
const f2 = (n) => String(Math.round(n * 100) / 100);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const range = (r, a, b) => a + r() * (b - a);
const pick = (r, list) => list[Math.floor(r() * list.length)];

function hash2(i, j, seed) {
  let h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j + 0x9e37, 0x165667b1) ^ Math.imul(seed + 1, 0x61c88647);
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x, y, seed) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - i);
  const v = s(y - j);
  const a = hash2(i, j, seed);
  const b = hash2(i + 1, j, seed);
  const c = hash2(i, j + 1, seed);
  const d = hash2(i + 1, j + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const fbm = (x, y, seed) =>
  vnoise(x, y, seed) * 0.55 + vnoise(x * 2.1, y * 2.1, seed + 7) * 0.3 + vnoise(x * 4.3, y * 4.3, seed + 13) * 0.15;

// Thin bright lines where light focuses through the surface.
const caustic = (x, y, seed) => 1 - Math.abs(2 * fbm(x / 62, y / 48, seed) - 1);

// Sun from the top left, falling off toward the bottom right.
const sunlight = (x, y) => clamp(1.12 - 0.8 * ((x / W) * 0.55 + (y / SH) * 0.6), 0.3, 1.1);

// At night the moon's reflection, top centre, is the light source.
const MOON = [466, 66];
const moonlight = (x, y) => clamp(1.08 - Math.hypot((x - MOON[0]) * 0.8, y - MOON[1]) / 430, 0.32, 1.08);

// ---------- colour ----------

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => [0, 1, 2].map((i) => lerp(a[i], b[i], t));
const shade = (c, k) => c.map((v) => v * k);
function hex(c, step = 1) {
  return (
    "#" +
    c
      .map((v) => clamp(Math.round(v / step) * step, 0, 255).toString(16).padStart(2, "0"))
      .join("")
  );
}
function ramp(stops, t) {
  t = clamp(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(t));
  return mix(stops[i], stops[i + 1], t - i);
}

const DAY = ["#0f3936", "#17504c", "#206861", "#2c8474", "#47a789", "#92dcb4"].map(rgb);
const NIGHT = ["#071324", "#0c1f39", "#14304f", "#204a6b", "#36678a", "#8db3cf"].map(rgb);

// ---------- glyph emitter ----------
// Glyphs sharing colour and width become one <path> of short round-capped segments:
// length 0 draws a dot, a short fat segment a rounded square, a long thin one a dash.

class Glyphs {
  constructor(step = 8) {
    this.step = step;
    this.buckets = new Map();
  }
  add(x, y, angle, len, width, color) {
    const key = `${hex(color, this.step)}|${f(width)}`;
    const dx = Math.round(Math.cos(angle) * len * 10) / 10;
    const dy = Math.round(Math.sin(angle) * len * 10) / 10;
    const seg = dx === 0 && dy === 0 ? `M${f(x)},${f(y)}h.1` : `M${f(x - dx / 2)},${f(y - dy / 2)}l${dx},${dy}`;
    this.buckets.set(key, (this.buckets.get(key) || "") + seg);
  }
  svg(extra = "") {
    let out = "";
    for (const [key, d] of this.buckets) {
      const [color, width] = key.split("|");
      out += `<path stroke="${color}" stroke-width="${width}" d="${d}"/>`;
    }
    return `<g fill="none" stroke-linecap="round"${extra}>${out}</g>`;
  }
}

const cellX = (i) => OX + (i + 0.5) * CELL;
const cellY = (j) => (j + 0.5) * CELL;

// ---------- scene features ----------

function features(tier) {
  const r = rand(4242);
  const pads = [];
  const want = [0, 3, 5, 6, 7, 7, 8, 8, 9, 9][tier];
  const anchors = [
    [792, 246],
    [96, 268],
    [560, 296],
    [806, 92],
    [336, 44],
    [470, 226],
    [140, 150],
    [720, 300],
    [330, 292],
    [600, 66],
  ];
  let big = 0;
  for (const [ax, ay] of anchors) {
    if (big >= want) break;
    const x = ax + range(r, -12, 12);
    const y = ay + range(r, -8, 8);
    if (tier >= 7 && x > BRIDGE[0] - 46 && x < BRIDGE[1] + 46) continue;
    if (tier >= 4 && x > 170 && x < 300) continue;
    big++;
    pads.push({ x, y, r: range(r, 28, 42), notch: range(r, 0, Math.PI * 2) });
    if (r() < 0.6) {
      pads.push({
        x: x + range(r, -44, 44),
        y: y + range(r, 30, 40) * (y > 170 ? -1 : 1),
        r: range(r, 15, 21),
        notch: range(r, 0, 6.28),
      });
    }
  }
  const flowers = [0, 0, 0, 2, 2, 3, 3, 3, 4, 4][tier];
  const lotus = pads
    .filter((p) => p.r > 24)
    .slice(0, flowers)
    .map((p) => ({ x: p.x + p.r * 0.45, y: p.y - p.r * 0.35, r: p.r * 0.78, spin: p.notch }));
  const stones =
    tier >= 4
      ? [
          [214, 324],
          [234, 280],
          [222, 234],
          [244, 190],
          [230, 144],
          [252, 100],
          [238, 54],
          [258, 10],
        ].map(([x, y], i) => ({ x, y, rx: 17 + (i % 3) * 2, ry: 13 + (i % 2) * 2 }))
      : [];
  const rocks =
    tier >= 2
      ? [
          { x: 22, y: 330, rx: 62, ry: 42 },
          { x: 868, y: 4, rx: 54, ry: 34 },
          { x: 430, y: 344, rx: 48, ry: 22 },
          { x: 0, y: 46, rx: 30, ry: 48 },
        ]
      : [];
  return { pads, lotus, stones, rocks };
}

function inPad(p, x, y) {
  const dx = x - p.x;
  const dy = y - p.y;
  const d = Math.hypot(dx, dy);
  if (d > p.r) return null;
  let a = Math.atan2(dy, dx) - p.notch;
  a = Math.atan2(Math.sin(a), Math.cos(a));
  if (Math.abs(a) < 0.22 && d > p.r * 0.08) return null;
  return { d, a: Math.atan2(dy, dx) };
}

function inEllipse(e, x, y, wobble = 0, seed = 0) {
  const v = ((x - e.x) / e.rx) ** 2 + ((y - e.y) / e.ry) ** 2;
  return v + (wobble ? (vnoise(x / 9, y / 9, seed) - 0.5) * wobble : 0) <= 1 ? v : null;
}

function canopyBlobs() {
  const r = rand(3000);
  return Array.from({ length: 9 }, () => ({
    x: range(r, 740, 900),
    y: range(r, -20, 70),
    rx: range(r, 30, 52),
    ry: range(r, 22, 40),
  }));
}

// ---------- static field ----------

function field(tier, night) {
  const pal = night ? NIGHT : DAY;
  const light = night ? moonlight : sunlight;
  const feat = features(tier);
  const canopy = tier >= 8 ? canopyBlobs() : [];
  const water = new Glyphs(8);
  const causticA = new Glyphs(12);
  const causticB = new Glyphs(12);
  const deco = new Glyphs(8);
  const tint = (c) => (night ? mix(c, [c[0] * 0.35, c[1] * 0.45, c[2] * 0.85], 0.6) : c);
  const lit = (c, x, y) => shade(c, 0.72 + 0.38 * light(x, y));

  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const x = cellX(i);
      const y = cellY(j);
      const h = hash2(i, j, 99);

      if (canopy.length && canopy.some((b) => inEllipse(b, x, y, 0.5, 31) !== null)) {
        const n = fbm(x / 30, y / 30, 41);
        const c = ramp(["#8f3a58", "#d97898", "#f4b9ca", "#fde3ea"].map(rgb), n * 1.2 - 0.05 + (h - 0.5) * 0.25);
        deco.add(x, y, h * 3, h < 0.4 ? 2.6 : 0, 3.6, tint(c));
        continue;
      }

      if (tier >= 7 && x > BRIDGE[0] && x < BRIDGE[1]) {
        const arch = 0.72 + 0.45 * Math.sin((Math.PI * y) / SH);
        const rail = x < BRIDGE[0] + 8 || x > BRIDGE[1] - 8;
        const post = rail && j % 6 === 0;
        let c;
        if (post) c = rgb("#7a1c15");
        else if (rail) c = shade(rgb("#c8402e"), arch);
        else c = shade(rgb(j % 2 ? "#7a4f31" : "#93633f"), arch);
        if (post) deco.add(x, y, 0, 1.4, 5, tint(c));
        else deco.add(x, y, rail ? Math.PI / 2 : 0, rail ? 3.4 : 1.4, rail ? 2.6 : 5, tint(c));
        continue;
      }

      const rock = feat.rocks.find((e) => inEllipse(e, x, y, 0.45, 17) !== null);
      if (rock) {
        const n = fbm(x / 22, y / 22, 23);
        let c = mix(rgb("#4f524b"), rgb("#aeac9e"), clamp(n * 1.3 - 0.15));
        if (n > 0.6) c = mix(c, rgb("#5f8a3a"), 0.55);
        deco.add(x, y, 0, 1.2, 5, tint(lit(c, x, y)));
        continue;
      }

      const st = feat.stones.find((e) => inEllipse(e, x, y, 0.3, 5) !== null);
      if (st) {
        const glow = clamp(1.1 - ((x - st.x + st.rx * 0.4) ** 2 + (y - st.y + st.ry * 0.5) ** 2) / (st.rx * st.rx * 1.6));
        const c = mix(rgb("#7a7462"), rgb("#ddd6bf"), glow * 0.8 + h * 0.12);
        deco.add(x, y, 0, 1.3, 5, tint(lit(c, x, y)));
        continue;
      }

      const lo = feat.lotus.find((l) => Math.hypot(x - l.x, y - l.y) <= l.r);
      if (lo) {
        const d = Math.hypot(x - lo.x, y - lo.y) / lo.r;
        const a = Math.atan2(y - lo.y, x - lo.x);
        const petal = 0.6 + 0.4 * Math.abs(Math.cos(3 * (a - lo.spin)));
        if (d <= petal) {
          let c;
          if (d < 0.3) {
            c = mix(rgb("#f6d65a"), rgb("#e0a83a"), h);
            deco.add(x, y, 0, 0, 4, tint(c));
          } else {
            const tip = clamp((d - petal * 0.55) / (petal * 0.45));
            c = mix(rgb("#4f2236"), rgb("#b9768d"), clamp(1 - d) * 0.7 + h * 0.2);
            c = mix(c, rgb("#f3c3cf"), tip * 0.75);
            if (h > 0.94) c = rgb("#fff3f6");
            deco.add(x, y, a, 2.2, 3.8, tint(lit(c, x, y)));
          }
          continue;
        }
      }

      let padHit = null;
      for (const p of feat.pads) {
        const hit = inPad(p, x, y);
        if (hit) {
          padHit = { p, ...hit };
          break;
        }
      }
      if (padHit) {
        const { p, d, a } = padHit;
        const t = d / p.r;
        const glow = clamp(0.55 - (x - p.x + (y - p.y)) / (p.r * 3));
        let c = mix(rgb("#2f6b3b"), rgb("#93cc76"), glow * 0.8 + (1 - t) * 0.15 + (h - 0.5) * 0.12);
        c = lit(c, x, y);
        const veinPhase = Math.abs(((((a - p.notch) % (Math.PI * 2)) + Math.PI * 4) % ((Math.PI * 2) / 9)) - Math.PI / 9);
        const vein = veinPhase < 0.13 && t > 0.18 && t < 0.86;
        if (t > 0.84) {
          deco.add(x, y, a + Math.PI / 2, 4, 2.4, tint(mix(c, rgb("#a8d888"), 0.45)));
        } else if (vein) {
          deco.add(x, y, a, 4, 2.2, tint(mix(c, rgb("#b6e090"), 0.5)));
        } else {
          deco.add(x, y, 0, 1, 5.2, tint(c));
        }
        continue;
      }

      // open water
      const n = fbm(x / 150, y / 95, 1);
      const sun = light(x, y);
      let b = clamp(0.2 + n * 0.6 * sun + (fbm(x / 50 + 40, y / 36, 2) - 0.5) * 0.4);
      let ang = (fbm(x / 210, y / 210, 3) - 0.5) * 0.5;
      // water darkens and curls around pads, rocks and the bridge
      for (const p of feat.pads) {
        const dx = x - p.x;
        const dy = y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < p.r + 18) {
          const wgt = 1 - (d - p.r) / 18;
          if (wgt > 0.35) ang = Math.atan2(dy, dx) + Math.PI / 2;
        }
        if (Math.hypot(dx - 7, dy - 9) < p.r + 3) b *= 0.55;
      }
      if (tier >= 7 && x >= BRIDGE[1] && x < BRIDGE[1] + 24) b *= 0.5;
      if (tier >= 5 && x < 380 && y < 95 + 120 * (1 - x / 380)) b *= 0.8;
      let c = ramp(pal, b);
      let len = lerp(3.8, 0, smooth(0.52, 0.86, b));
      let w = lerp(1.4, 3.7, smooth(0.42, 0.86, b));
      if (tier >= 2 && fbm(x / 26, y / 26, 9) > 0.72) {
        c = mix(c, rgb("#7a6f52"), 0.35);
        len = 0;
        w = Math.max(w, 2.4);
      }
      if (tier >= 8 && h < (night ? 0.008 : 0.03)) {
        c = rgb("#f2b3c3");
        len = 0;
        w = 3;
      }
      water.add(x, y, ang, len, w, c);

      // two caustic patterns that cross-fade, so the light seems to move
      for (const [g, seed] of [
        [causticA, 51],
        [causticB, 52],
      ]) {
        const k = caustic(x, y, seed);
        if (k > 0.95 && hash2(i, j, seed) < 0.75) {
          const cb = clamp(b + 0.22);
          g.add(x, y, ang, 1.2, lerp(2.4, 3.2, cb), mix(ramp(pal, cb), rgb(night ? "#cfe0ff" : "#d8ffe6"), 0.2 * sun));
        }
      }
    }
  }
  return { water, causticA, causticB, deco, feat };
}

// Soft light and shade beneath the glyphs: pad halos and the shadows they cast.
function underlay(feat, night) {
  let shadows = "";
  let halos = "";
  for (const p of feat.pads) {
    shadows += `<circle cx="${f(p.x + 8)}" cy="${f(p.y + 10)}" r="${f(p.r + 2)}"/>`;
    halos += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(p.r + 5)}"/>`;
  }
  for (const s of feat.stones) shadows += `<ellipse cx="${s.x + 6}" cy="${s.y + 8}" rx="${s.rx}" ry="${s.ry}"/>`;
  for (const l of feat.lotus) halos += `<circle cx="${f(l.x)}" cy="${f(l.y)}" r="${f(l.r + 6)}" fill="#c0607e"/>`;
  return (
    `<g filter="url(#blur8)">` +
    `<g fill="#010807" opacity=".65">${shadows}</g>` +
    `<g fill="${night ? "#2c5a5a" : "#6fae5f"}" opacity=".28">${halos}</g>` +
    `</g>`
  );
}

// ---------- willow ----------

function willow(night) {
  const g = new Glyphs(12);
  const r = rand(1000);
  for (let x = OX + CELL / 2; x < 380; x += CELL * 2) {
    if (r() < 0.2) continue;
    const reach = (70 + 130 * (1 - x / 380)) * range(r, 0.5, 1.05);
    const phase = r() * 6;
    let side = r() < 0.5 ? -1 : 1;
    for (let y = CELL / 2; y < reach; y += CELL) {
      const t = y / reach;
      const sx = x + Math.sin(y / 30 + phase) * 2;
      let stem = mix(rgb("#3f6f2f"), rgb("#2d5324"), t);
      if (night) stem = shade(mix(stem, rgb("#1d3550"), 0.5), 0.7);
      g.add(sx, y, Math.PI / 2, 5.4, 1.2, stem);
      if (r() < 0.82) {
        let c = mix(rgb("#e2e36a"), rgb("#5d9a3c"), clamp(t * 0.65 + r() * 0.4));
        if (night) c = shade(mix(c, rgb("#24405a"), 0.5), 0.75);
        g.add(sx + side * 3, y + 1, Math.PI / 2 - side * 0.75, 4.4, 2.5, c);
        side = -side;
      }
    }
  }
  return `<g><animateTransform attributeName="transform" type="skewX" values="0;1.6;0;-1.1;0" dur="9s" repeatCount="indefinite"/>${g.svg()}</g>`;
}

// ---------- koi ----------
// Painted smoothly in local units (head toward +x), then masked by the dot grid.

const BODY =
  "M24,0C24,-6 20,-10 12,-10.5C2,-11 -10,-8 -18,-3.5C-21,-2 -22,-1.6 -23,-1.4L-23,1.4C-22,1.6 -21,2 -18,3.5C-10,8 2,11 12,10.5C20,10 24,6 24,0Z";
const TAIL =
  "M-21,-1.3C-28,-3 -33,-9 -40,-10.5C-37,-5 -36,-1.5 -38.5,0C-36,1.5 -37,5 -40,10.5C-33,9 -28,3 -21,1.3Z";
const TAIL_LONG =
  "M-21,-1.3C-30,-4 -40,-15 -57,-14C-50,-7 -49,-2 -54,0C-49,2 -50,7 -57,14C-40,15 -30,4 -21,1.3Z";
const FIN = "M0,0C-3,-2.2 -10,-4.2 -13.5,-1.2C-10,1.2 -4,1.2 0,0Z";
const FIN_LONG = "M0,0C-4,-3 -15,-7.5 -22,-3C-15,1.5 -5,1.2 0,0Z";
const BOX = `<rect x="-25" y="-12" width="50" height="24"`;

const WHITE = "#f7f1e4";
const RED = "#dd4426";
const SUMI = "#1c1818";

function closedCurve(pts, fmt = f) {
  const n = pts.length;
  let d = `M${fmt(pts[0][0])},${fmt(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += `C${fmt(p1[0] + (p2[0] - p0[0]) / 6)},${fmt(p1[1] + (p2[1] - p0[1]) / 6)} ${fmt(p2[0] - (p3[0] - p1[0]) / 6)},${fmt(p2[1] - (p3[1] - p1[1]) / 6)} ${fmt(p2[0])},${fmt(p2[1])}`;
  }
  return d + "Z";
}

function blob(r, cx, cy, rx, ry, n = 7) {
  const pts = [];
  const off = r() * Math.PI * 2;
  for (let k = 0; k < n; k++) {
    const a = off + (k / n) * Math.PI * 2 + range(r, -0.2, 0.2);
    const m = range(r, 0.8, 1.15);
    pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m]);
  }
  return closedCurve(pts, f2);
}

function redSteps(r, color, big = 1) {
  const xs = r() < 0.5 ? [14, -5] : [16, 3, -12];
  return xs
    .map(
      (x) =>
        `<path d="${blob(r, x + range(r, -2, 2), range(r, -2.5, 2.5), range(r, 6, 8.5) * big, range(r, 8, 11.5) * big)}" fill="${color}"/>`,
    )
    .join("");
}

function spots(r, n, color, sx = 1) {
  let s = "";
  for (let i = 0; i < n; i++) {
    s += `<path d="${blob(r, range(r, -16, 10), range(r, -6.5, 6.5), range(r, 1.6, 3) * sx, range(r, 1.4, 2.6) * sx, 6)}" fill="${color}"/>`;
  }
  return s;
}

const sides = (color) =>
  `<ellipse cx="-2" cy="-10.5" rx="22" ry="4.4" fill="${color}"/><ellipse cx="-2" cy="10.5" rx="22" ry="4.4" fill="${color}"/>`;
const paleHead = `<ellipse cx="18" cy="0" rx="8" ry="10" fill="#ebe6d8"/>`;

function variety(name, r) {
  switch (name) {
    case "kohaku":
    case "butterfly":
      return { base: WHITE, fin: "#f4ede1", art: redSteps(r, RED) };
    case "sanke":
      return { base: WHITE, fin: "#f4ede1", art: redSteps(r, RED) + spots(r, 4, SUMI, 1.3) };
    case "tancho":
      return { base: WHITE, fin: "#f4ede1", art: `<circle cx="14.5" cy="0" r="5.8" fill="${RED}"/>` };
    case "showa":
      return { base: SUMI, fin: "#3e3434", art: redSteps(r, RED, 1.1) + spots(r, 2, WHITE, 2.2) };
    case "kinshowa":
      return {
        base: "#2e2620",
        fin: "#8a7046",
        art: redSteps(r, "#ef7a2e", 1.1) + spots(r, 2, "#f6dc96", 2.2) + `${BOX} fill="url(#gold)" opacity=".32"/>`,
      };
    case "hiutsuri":
      return { base: SUMI, fin: "#3e3434", art: redSteps(r, "#e85a2b", 1.35) };
    case "chagoi":
      return { base: "#a77a4d", fin: "#bf966b", art: `<ellipse rx="22" ry="4" fill="#87603b" opacity=".6"/>` };
    case "asagi":
      return { base: "#7f9cb0", fin: "#e48a5a", art: sides("#e8692e") + paleHead };
    case "shusui":
      return {
        base: "#a9c0ce",
        fin: "#e48a5a",
        art: sides("#e8692e") + paleHead + `<rect x="-20" y="-1.8" width="32" height="3.6" fill="#3d5a73"/>`,
      };
    case "ogon":
      return { base: "url(#gold)", fin: "#efc65d", art: "" };
    case "platinum":
      return { base: "url(#silver)", fin: "#eef0f1", art: "" };
    case "kujaku":
      return { base: "url(#silver)", fin: "#eef0f1", art: spots(r, 3, "#e8742f", 2.6) };
    case "goshiki":
      return { base: "#d9d6d2", fin: "#e9e3d9", art: redSteps(r, "#c8361f") + `${BOX} fill="#22344a" opacity=".22"/>` };
    case "ochiba":
      return { base: "#9fb1bd", fin: "#b7c3ca", art: spots(r, 3, "#b5733a", 2.6) };
    case "kinryu":
      return { base: "url(#gold)", fin: "#f3cf63", art: `<ellipse rx="22" ry="3.4" fill="#b06d12" opacity=".5"/>` };
    default:
      return { base: WHITE, fin: "#f4ede1", art: "" };
  }
}

const spin = (values, dur, begin = 0) =>
  `<animateTransform attributeName="transform" type="rotate" values="${values}" dur="${f2(dur)}s" begin="${f2(-begin)}s" repeatCount="indefinite"/>`;
const anim = (attr, values, dur, begin = 0) =>
  `<animate attributeName="${attr}" values="${values}" dur="${f2(dur)}s" begin="${f2(-begin)}s" repeatCount="indefinite"/>`;

function koiBody(name, r, s) {
  const v = variety(name, r);
  const long = name === "butterfly" || name === "kinryu";
  const beat = range(r, 1.1, 1.6) * (0.8 + s * 0.15);
  const finOp = long ? 0.75 : 0.88;
  const pectoral = (side) => {
    const a = side * (long ? 30 : 35);
    return `<g transform="translate(10,${side * 9})"><path d="${long ? FIN_LONG : FIN}" fill="${v.fin}" opacity="${finOp}">${spin(`${a};${a + side * 22};${a}`, beat * 1.4, r())}</path></g>`;
  };
  return (
    `<g>${spin("-3;3;-3", beat, r())}` +
    pectoral(-1) +
    pectoral(1) +
    `<g>${spin("-13 -21 0;13 -21 0;-13 -21 0", beat, r())}<path d="${long ? TAIL_LONG : TAIL}" fill="${v.fin}" opacity="${finOp}"/></g>` +
    `<use href="#kb" fill="${v.base}"/>` +
    `<g clip-path="url(#kc)">${v.art}</g>` +
    `<use href="#kb" fill="url(#kshade)"/>` +
    `<circle cx="20" cy="-5.6" r="1.2" fill="#100e0e"/><circle cx="20" cy="5.6" r="1.2" fill="#100e0e"/>` +
    `</g>`
  );
}

function swimLoop(r, margin, i, crowd, wide) {
  // spread loop centres over the pond so koi do not crowd the middle,
  // and keep each loop smaller as the pond fills
  const u0 = wide ? 0 : ((i * 0.618 + 0.3) % 1) * 1.64 - 0.82 + range(r, -0.04, 0.04);
  const v0 = wide ? 0 : ((i * 0.382 + 0.5) % 1) * 0.9 - 0.45;
  const k = wide ? 1 : 1 - 0.45 * crowd;
  const a = (wide ? 0.62 : range(r, 0.18, 0.45)) * k;
  const b = (wide ? 0.55 : range(r, 0.3, 0.7)) * k;
  const wob = range(r, -0.18, 0.18);
  const dir = r() < 0.5 ? 1 : -1;
  const n = 9;
  const pts = [];
  const hx = W / 2 - margin;
  const hy = SH / 2 - margin * 0.7;
  for (let k = 0; k < n; k++) {
    const t = dir * (k / n) * Math.PI * 2;
    const j = range(r, -0.12, 0.12);
    const u = clamp(u0 + a * Math.cos(t) * (1 + j), -0.9, 0.9);
    const v = clamp(v0 + b * Math.sin(t) * (1 + j) + wob * Math.sin(2 * t), -0.8, 0.8);
    pts.push([W / 2 + u * hx, SH / 2 + v * hy]);
  }
  let len = 0;
  for (let k = 0; k < n; k++) {
    const p = pts[k];
    const q = pts[(k + 1) % n];
    len += Math.hypot(q[0] - p[0], q[1] - p[1]);
  }
  return { d: closedCurve(pts), len: len * 1.05 };
}

export function koiSize(at, count) {
  return Math.min(1.4, 0.95 + (count - at) / 1400);
}

function koiLayer(count, night) {
  const shadows = [];
  const glows = [];
  const fish = [];
  KOI.forEach((k, i) => {
    if (count < k.at) return;
    const r = rand(1009 + i * 7919);
    const legend = k.variety === "kinryu";
    const s = legend ? 1.8 : koiSize(k.at, count);
    // the first koi swims near the surface; later ones may go deeper and look fainter
    const deep = !legend && i > 0 && r() < 0.35;
    const loop = swimLoop(r, 30 + s * 25, i, KOI.filter((q) => count >= q.at).length / KOI.length, legend);
    const speed = range(r, 16, 26) / (0.7 + s * 0.15);
    const dur = loop.len / speed;
    const motion = `<animateMotion dur="${f2(dur)}s" begin="${f2(-r() * dur)}s" repeatCount="indefinite" rotate="auto" path="${loop.d}"/>`;
    const sc = `scale(${f2(s)})`;
    const off = deep ? "3,4" : "8,11";
    shadows.push(
      `<g transform="translate(${off})"><g>${motion}<g transform="${sc}" opacity="${deep ? 0.5 : 1}"><use href="#kb"/><path d="${legend ? TAIL_LONG : TAIL}"/></g></g></g>`,
    );
    const v = variety(k.variety, rand(1));
    const glowC = legend ? "#ffcf4a" : v.base.startsWith("url") ? (k.variety === "platinum" || k.variety === "kujaku" ? "#e9eef0" : "#f2c552") : v.fin;
    glows.push(
      `<g>${motion}<ellipse transform="${sc}" cx="-2" rx="${legend ? 32 : 28}" ry="${legend ? 16 : 13}" fill="${glowC}" opacity="${legend ? 0.55 : deep ? 0.12 : 0.3}"/></g>`,
    );
    let glints = "";
    if (legend) {
      for (let q = 0; q < 6; q++) {
        glints += `<circle cx="${f(range(r, -18, 18))}" cy="${f(range(r, -5, 5))}" r="1.6" fill="#fff">${anim("opacity", "0;1;0", range(r, 1.2, 2.4), r() * 2)}</circle>`;
      }
    }
    fish.push(
      `<g${deep ? ` opacity="${night ? 0.45 : 0.55}"` : ""}>${motion}<g transform="${sc}">${koiBody(k.variety, r, s)}${glints}</g></g>`,
    );
  });
  return {
    shadows: `<g filter="url(#blur6)" fill="#010605" opacity="${night ? 0.6 : 0.7}">${shadows.join("")}</g>`,
    glows: `<g filter="url(#blur10)">${glows.join("")}</g>`,
    fish: `<g mask="url(#dotMask)"><g filter="url(#soften)"${night ? ` opacity=".9"` : ""}>${fish.join("")}</g></g>`,
    count: fish.length,
  };
}

// ---------- life on the water ----------

function glints(tier, night) {
  const r = rand(512);
  let s = "";
  const n = night ? 8 : 10 + tier * 2;
  const cols = night ? ["#d6e6ff", "#fff3c4"] : ["#ffe7a8", "#fff6d8", "#d9ffd9"];
  for (let g = 0; g < 4; g++) {
    const gl = new Glyphs(1);
    for (let k = 0; k < n / 4; k++) {
      // clusters favour the sunny top left
      const i = Math.floor(Math.pow(r(), 1.4) * (COLS - 4)) + 1;
      const j = Math.floor(Math.pow(r(), 1.3) * (ROWS - 4)) + 1;
      const c = rgb(pick(r, cols));
      const size = r() < 0.6 ? 2 : 1;
      for (let a = 0; a < size; a++) {
        for (let b = 0; b < size; b++) gl.add(cellX(i + a), cellY(j + b), 0, 0, 4, c);
      }
    }
    s += `<g opacity="0" filter="url(#shine)">${anim("opacity", "0;1;.3;0", 4 + g * 1.3, g * 1.5)}${gl.svg()}</g>`;
  }
  return s;
}

function ripples(tier, night) {
  const r = rand(313);
  let s = "";
  const n = 3 + tier;
  for (let i = 0; i < n; i++) {
    const x = range(r, 60, W - 60);
    const y = range(r, 40, SH - 40);
    const dur = range(r, 5, 8);
    const begin = r() * dur;
    for (let j = 0; j < 2; j++) {
      const b = begin + j * 1.3;
      s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="0" ry="0">${anim("rx", "0;36", dur, b)}${anim("ry", "0;16", dur, b)}${anim("stroke-opacity", ".55;0", dur, b)}</ellipse>`;
    }
  }
  return `<g fill="none" stroke="${night ? "#b9d4ef" : "#cff3df"}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0 7">${s}</g>`;
}

function dragonfly(night) {
  const g = new Glyphs(1);
  for (let x = -12; x <= 8; x += 2.8) g.add(x, 0, 0, 1.4, 2.8, mix(rgb("#1e6a86"), rgb("#62d4e4"), (x + 12) / 20));
  g.add(10.5, 0, 0, 0, 4, rgb("#2a6f86"));
  let wings = "";
  for (const [a, ox] of [
    [1.2, 4],
    [-1.2, 4],
    [1.85, 0],
    [-1.85, 0],
  ]) {
    wings += `M${ox},0l${f(Math.cos(a) * 15)},${f(Math.sin(a) * 15)}`;
  }
  const path = "M720,60C800,40 840,120 760,150C690,175 560,150 520,110C480,70 600,40 720,60Z";
  return (
    `<g><animateMotion dur="22s" repeatCount="indefinite" rotate="auto" keyPoints="0;.3;.3;.62;.62;1" keyTimes="0;.18;.42;.6;.82;1" calcMode="linear" path="${path}"/>` +
    `<g transform="translate(6,9)" opacity=".35" filter="url(#blur4)"><path d="M-12,0h22" stroke="#000" stroke-width="4"/></g>` +
    `<path d="${wings}" stroke="${night ? "#a8c8e0" : "#e4f6f8"}" stroke-width="4.4" stroke-linecap="round" opacity=".55">${anim("opacity", ".25;.75;.25", 0.18)}</path>` +
    g.svg() +
    `</g>`
  );
}

function fallingPetals(night) {
  const r = rand(3030);
  let s = "";
  for (let i = 0; i < (night ? 5 : 16); i++) {
    const x0 = range(r, 740, 880);
    const y0 = range(r, 0, 60);
    const x1 = x0 - range(r, 220, 620);
    const y1 = y0 + range(r, 120, 280);
    const dur = range(r, 10, 16);
    const b = r() * dur;
    s +=
      `<g opacity="0"><animateMotion dur="${f2(dur)}s" begin="${f2(-b)}s" repeatCount="indefinite" path="M${f(x0)},${f(y0)}C${f(x0 - 60)},${f(y0 + 50)} ${f(x1 + 120)},${f(y1 - 90)} ${f(x1)},${f(y1)}"/>` +
      `<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.8;1" dur="${f2(dur)}s" begin="${f2(-b)}s" repeatCount="indefinite"/>` +
      `<path d="M-1.2,0h2.4" stroke="#f6bccb" stroke-width="3.6" stroke-linecap="round">${spin("0;360", range(r, 2.5, 4.5), r() * 3)}</path></g>`;
  }
  return s;
}

function moon() {
  const r = rand(77);
  const ci = Math.round((MOON[0] - OX) / CELL - 0.5);
  const cj = Math.round(MOON[1] / CELL - 0.5);
  let s = "";
  // a round disc of bright dots, with faint shimmer trailing to each side
  for (let row = -3; row <= 3; row++) {
    const g = new Glyphs(1);
    const disc = Math.round(Math.sqrt(1 - (row / 3.6) ** 2) * 4.2);
    const trail = disc + 3 + ((row + 3) % 3);
    for (let k = -trail; k <= trail; k++) {
      const inDisc = Math.abs(k) <= disc;
      const t = inDisc ? Math.hypot(k / 4.2, row / 3.6) : 1;
      if (!inDisc && hash2(k, row, 7) < 0.35) continue;
      g.add(
        cellX(ci + k),
        cellY(cj + row),
        0,
        inDisc ? 0 : 3.4,
        inDisc ? lerp(4.4, 3.2, t) : 1.6,
        inDisc ? mix(rgb("#fffbe8"), rgb("#cdd9ee"), t) : rgb("#8ea6c8"),
      );
    }
    s += `<g>${anim("opacity", ".45;1;.6;.45", range(r, 2.5, 4), r() * 3)}${g.svg()}</g>`;
  }
  return (
    `<ellipse cx="${MOON[0]}" cy="${MOON[1]}" rx="90" ry="34" fill="#c9d8ff" opacity=".16" filter="url(#blur10)"/>` +
    `<g filter="url(#shine)">${s}</g>`
  );
}

function fireflies() {
  const r = rand(4000);
  let s = "";
  for (let i = 0; i < 11; i++) {
    const x = range(r, 30, W - 30);
    const y = range(r, 20, SH - 20);
    const p = closedCurve(
      Array.from({ length: 5 }, (_, k) => {
        const a = (k / 5) * Math.PI * 2;
        return [x + Math.cos(a) * range(r, 10, 30), y + Math.sin(a) * range(r, 6, 18)];
      }),
    );
    const dur = range(r, 7, 13);
    s += `<circle r="2.2" fill="#fff1a0" filter="url(#shine)"><animateMotion dur="${f2(dur)}s" begin="${f2(-r() * dur)}s" repeatCount="indefinite" path="${p}"/>${anim("opacity", ".1;1;.1", range(r, 1.6, 3.2), r() * 3)}</circle>`;
  }
  return s;
}

// A soft band of light that only lights the water glyphs it passes over.
function lightSweep(night) {
  const band = (width, opacity, begin) =>
    `<rect x="-260" y="0" width="${width}" height="${SH}" fill="url(#sweep)" transform="skewX(-18)" opacity="${opacity}">` +
    `<animateTransform attributeName="transform" type="translate" values="0,0;${W + 520},0" additive="sum" dur="16s" begin="${begin}s" repeatCount="indefinite"/></rect>`;
  return `<g mask="url(#sweepMask)">${band(240, night ? 0.4 : 0.55, 0)}${band(160, night ? 0.25 : 0.35, -8)}</g>`;
}

// ---------- code bar ----------

function codeBar({ count, user, tier, koi }) {
  const t = TIERS[tier];
  const next = TIERS[tier + 1];
  const pct = next ? (count - t.at) / (next.at - t.at) : 1;
  const n = (v) => v.toLocaleString("en-US");
  const y0 = SH;
  const font = `font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace" font-size="13"`;
  const K = "#ff8a6a";
  const P = "#9fd8cb";
  const N = "#c7a8ff";
  const S = "#f2d272";
  const comment = next ? `// next: ${next.name} at ${n(next.at)}` : `// every tier unlocked`;
  let bar = "";
  const segs = 20;
  for (let i = 0; i < segs; i++) {
    const on = i < Math.round(pct * segs);
    const c = on ? hex(mix(rgb("#ff8a6a"), rgb("#f2d272"), i / (segs - 1))) : "#24423d";
    bar += `<path d="M${f(668 + i * 8)},${y0 + 46}h3" stroke="${c}"/>`;
  }
  return (
    `<rect y="${y0}" width="${W}" height="${H - SH}" fill="#0f2422"/>` +
    `<rect y="${y0}" width="${W}" height="2" fill="url(#barTop)"/>` +
    `<g ${font}>` +
    `<text x="16" y="${y0 + 26}" fill="#47665f">1</text>` +
    `<text x="40" y="${y0 + 26}" fill="#d9e6e1"><tspan fill="${K}">const</tspan> pond = { <tspan fill="${P}">contributions</tspan>: <tspan fill="${N}">${count}</tspan>, <tspan fill="${P}">tier</tspan>: <tspan fill="${S}">"${t.name}"</tspan>, <tspan fill="${P}">koi</tspan>: <tspan fill="${N}">${koi}</tspan> };</text>` +
    `<text x="${W - 16}" y="${y0 + 26}" fill="#5d7c74" text-anchor="end">@${escape(user)}</text>` +
    `<text x="16" y="${y0 + 50}" fill="#47665f">2</text>` +
    `<text x="40" y="${y0 + 50}" fill="#7f9f88">${escape(comment)}</text>` +
    `<text x="${W - 16}" y="${y0 + 50}" fill="#5d7c74" text-anchor="end">${Math.floor(pct * 100)}%</text>` +
    `</g>` +
    `<g stroke-width="4" stroke-linecap="round">${bar}</g>`
  );
}

function escape(s) {
  return String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// ---------- entry ----------

export function tierFor(count) {
  let t = 0;
  TIERS.forEach((tier, i) => {
    if (count >= tier.at) t = i;
  });
  return t;
}

export function renderPond(count, user = "github") {
  count = Math.max(0, Math.floor(count));
  const tier = tierFor(count);
  const night = tier >= 9;
  const { water, causticA, causticB, deco, feat } = field(tier, night);
  const koi = koiLayer(count, night);
  const visible = KOI.filter((k) => count >= k.at).map((k) => k.label);
  const blur = (id, sd, pad = 50) =>
    `<filter id="${id}" x="-${pad}%" y="-${pad}%" width="${100 + 2 * pad}%" height="${100 + 2 * pad}%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;

  const defs =
    `<defs>` +
    `<clipPath id="card"><rect width="${W}" height="${H}" rx="14"/></clipPath>` +
    `<clipPath id="scene"><rect width="${W}" height="${SH}"/></clipPath>` +
    blur("haze", 7, 5) +
    blur("bloom", 2.6, 5) +
    blur("blur4", 4) +
    blur("blur6", 6) +
    blur("blur8", 8) +
    blur("blur10", 10) +
    `<filter id="soften" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation=".8"/></filter>` +
    `<filter id="shine" x="-300%" y="-300%" width="700%" height="700%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<path id="kb" d="${BODY}"/>` +
    `<clipPath id="kc"><path d="${BODY}"/></clipPath>` +
    `<linearGradient id="kshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".28"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>` +
    `<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9781f"/><stop offset=".33" stop-color="#f3cf63"/><stop offset=".5" stop-color="#fff1b5"/><stop offset=".67" stop-color="#f0c457"/><stop offset="1" stop-color="#a9691a"/></linearGradient>` +
    `<linearGradient id="silver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#aab2b9"/><stop offset=".4" stop-color="#f1f4f5"/><stop offset=".55" stop-color="#ffffff"/><stop offset="1" stop-color="#a3acb4"/></linearGradient>` +
    `<pattern id="dots" x="${OX}" y="0" width="${CELL}" height="${CELL}" patternUnits="userSpaceOnUse"><ellipse cx="${CELL / 2}" cy="${CELL / 2}" rx="3" ry="2.7" fill="#fff"/></pattern>` +
    `<mask id="dotMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${SH}"><rect width="${W}" height="${SH}" fill="url(#dots)"/></mask>` +
    `<mask id="sweepMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${SH}"><use href="#water"/></mask>` +
    `<linearGradient id="sweep" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    (night
      ? `<radialGradient id="sun" cx=".53" cy=".2" r=".55"><stop offset="0" stop-color="#c9d8ff" stop-opacity=".2"/><stop offset="1" stop-color="#c9d8ff" stop-opacity="0"/></radialGradient>`
      : `<radialGradient id="sun" cx=".12" cy="0" r=".9"><stop offset="0" stop-color="#ffe9a6" stop-opacity=".16"/><stop offset="1" stop-color="#ffe9a6" stop-opacity="0"/></radialGradient>`) +
    `<linearGradient id="depth" x1="0" y1="0" x2=".7" y2="1"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>` +
    `<radialGradient id="vignette" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>` +
    `<linearGradient id="barTop" x1="0" x2="1"><stop offset="0" stop-color="#ff8a6a"/><stop offset=".5" stop-color="#f2d272"/><stop offset="1" stop-color="#6fd0b0"/></linearGradient>` +
    `</defs>`;

  const scene =
    `<rect width="${W}" height="${SH}" fill="${night ? "#030913" : "#061716"}"/>` +
    `<use href="#water" filter="url(#haze)" opacity=".85"/>` +
    `<use href="#deco" filter="url(#haze)" opacity=".7"/>` +
    underlay(feat, night) +
    koi.shadows +
    `<use href="#water" filter="url(#bloom)" opacity=".45"/>` +
    water.svg(` id="water"`) +
    `<g opacity="0">${anim("opacity", "0;1;0", 9)}${causticA.svg()}</g>` +
    `<g>${anim("opacity", "1;0;1", 9)}${causticB.svg()}</g>` +
    lightSweep(night) +
    ripples(tier, night) +
    koi.glows +
    koi.fish +
    `<use href="#deco" filter="url(#bloom)" opacity=".55"/>` +
    deco.svg(` id="deco"`) +
    (tier >= 5 ? willow(night) : "") +
    (tier >= 6 ? dragonfly(night) : "") +
    (tier >= 8 ? fallingPetals(night) : "") +
    glints(tier, night) +
    (night ? moon() + fireflies() : "") +
    `<rect width="${W}" height="${SH}" fill="url(#sun)"/>` +
    `<rect width="${W}" height="${SH}" fill="url(#depth)"/>` +
    `<rect width="${W}" height="${SH}" fill="url(#vignette)"/>`;

  const desc = `${count} contributions. Tier ${tier}: ${TIERS[tier].name}. Koi: ${visible.length ? visible.join(", ") : "none yet"}.`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">` +
    `<title id="t">Koi pond for @${escape(user)}</title><desc id="d">${escape(desc)}</desc>` +
    defs +
    `<g clip-path="url(#card)"><g clip-path="url(#scene)">${scene}</g>${codeBar({ count, user, tier, koi: koi.count })}</g>` +
    `</svg>\n`
  );
}
