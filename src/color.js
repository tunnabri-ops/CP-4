'use strict';
// Colour maths: parsing, conversion, harmony, scales, accessibility.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wrapHue = h => ((h % 360) + 360) % 360;

function parse(input) {
  if (typeof input !== 'string') throw new Error('colour must be a string');
  const s = input.trim().toLowerCase();
  let m = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (m) {
    let hex = m[1];
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16) };
  }
  m = s.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/);
  if (m) return { r: clamp(+m[1], 0, 255), g: clamp(+m[2], 0, 255), b: clamp(+m[3], 0, 255) };
  m = s.match(/^hsl\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%\s*\)$/);
  if (m) return hslToRgb({ h: +m[1], s: +m[2] / 100, l: +m[3] / 100 });
  const named = NAMED.find(n => n[0] === s);
  if (named) return parse(named[1]);
  throw new Error(`cannot parse colour: ${input}`);
}
const toHex = ({ r, g, b }) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');

function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}
function hslToRgb({ h, s, l }) {
  h = wrapHue(h); s = clamp(s, 0, 1); l = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  let rgb;
  if (h < 60) rgb = [c, x, 0]; else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x]; else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c]; else rgb = [c, 0, x];
  return { r: Math.round((rgb[0] + m) * 255), g: Math.round((rgb[1] + m) * 255), b: Math.round((rgb[2] + m) * 255) };
}
const shift = (rgb, dh, ds = 0, dl = 0) => {
  const hsl = rgbToHsl(rgb);
  return hslToRgb({ h: hsl.h + dh, s: clamp(hsl.s + ds, 0, 1), l: clamp(hsl.l + dl, 0, 1) });
};
function luminance({ r, g, b }) {
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function describe(rgb) {
  const hsl = rgbToHsl(rgb);
  return {
    hex: toHex(rgb), rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    hsl: `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s * 100)}%, ${Math.round(hsl.l * 100)}%)`,
    name: nearestName(rgb),
    onWhite: +contrast(rgb, { r: 255, g: 255, b: 255 }).toFixed(2),
    onBlack: +contrast(rgb, { r: 0, g: 0, b: 0 }).toFixed(2),
    textOnIt: contrast(rgb, { r: 255, g: 255, b: 255 }) >= contrast(rgb, { r: 0, g: 0, b: 0 }) ? '#ffffff' : '#000000'
  };
}
const HARMONIES = {
  complementary: [0, 180], analogous: [-30, 0, 30], triadic: [0, 120, 240],
  'split-complementary': [0, 150, 210], tetradic: [0, 90, 180, 270],
  square: [0, 90, 180, 270], monochromatic: [0]
};
function harmony(seed, kind = 'analogous') {
  const rgb = parse(seed);
  if (kind === 'monochromatic') return [-0.3, -0.15, 0, 0.15, 0.3].map(dl => describe(shift(rgb, 0, 0, dl)));
  const offsets = HARMONIES[kind];
  if (!offsets) throw new Error(`unknown harmony: ${kind} (use ${Object.keys(HARMONIES).join(', ')})`);
  return offsets.map(dh => describe(shift(rgb, dh)));
}
// 50..950 design-token scale around the seed, seed anchored at its nearest step.
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const STEP_L = [0.97, 0.93, 0.86, 0.76, 0.64, 0.52, 0.42, 0.33, 0.25, 0.17, 0.11];
function scale(seed) {
  const hsl = rgbToHsl(parse(seed));
  return STEPS.map((step, i) => ({
    step, ...describe(hslToRgb({ h: hsl.h, s: clamp(hsl.s * (i < 5 ? 0.85 : 1.05), 0, 1), l: STEP_L[i] }))
  }));
}
// Full palette with UI roles derived from one seed colour.
function palette(seed) {
  const rgb = parse(seed), hsl = rgbToHsl(rgb);
  const at = (dh, s, l) => describe(hslToRgb({ h: hsl.h + dh, s: clamp(s, 0, 1), l: clamp(l, 0, 1) }));
  const roles = {
    primary: describe(rgb),
    secondary: at(40, hsl.s * 0.8, hsl.l),
    accent: at(180, Math.max(hsl.s, 0.55), 0.52),
    success: describe(hslToRgb({ h: 145, s: 0.55, l: 0.38 })),
    warning: describe(hslToRgb({ h: 38, s: 0.9, l: 0.45 })),
    danger: describe(hslToRgb({ h: 4, s: 0.72, l: 0.48 })),
    background: at(0, Math.min(hsl.s, 0.25), 0.98),
    surface: at(0, Math.min(hsl.s, 0.2), 0.94),
    ink: at(0, Math.min(hsl.s, 0.35), 0.12),
    muted: at(0, Math.min(hsl.s, 0.2), 0.45)
  };
  return { seed: describe(rgb), roles, scale: scale(seed),
    harmonies: Object.fromEntries(Object.keys(HARMONIES).map(k => [k, harmony(seed, k)])) };
}
// Nudge foreground lightness until it meets a contrast target on background.
function fixContrast(fg, bg, target = 4.5) {
  const bgRgb = parse(bg); let hsl = rgbToHsl(parse(fg));
  if (contrast(parse(fg), bgRgb) >= target) return { ...describe(parse(fg)), ratio: +contrast(parse(fg), bgRgb).toFixed(2), changed: false };
  const dir = luminance(bgRgb) > 0.18 ? -1 : 1; // darken on light bg, lighten on dark
  for (let i = 0; i <= 100; i++) {
    const l = clamp(hsl.l + dir * i * 0.01, 0, 1);
    const cand = hslToRgb({ ...hsl, l });
    if (contrast(cand, bgRgb) >= target) return { ...describe(cand), ratio: +contrast(cand, bgRgb).toFixed(2), changed: true };
    if (l === 0 || l === 1) break;
  }
  const extreme = dir < 0 ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 };
  return { ...describe(extreme), ratio: +contrast(extreme, bgRgb).toFixed(2), changed: true, note: 'target unreachable keeping hue; returned black/white' };
}
// Colour-vision-deficiency simulation (Machado-style matrices, severity 1).
const CVD = {
  protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525],
  achromatopsia: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114]
};
function simulate(rgb, kind) {
  const m = CVD[kind];
  if (!m) throw new Error(`unknown simulation: ${kind} (use ${Object.keys(CVD).join(', ')})`);
  return { r: clamp(Math.round(m[0] * rgb.r + m[1] * rgb.g + m[2] * rgb.b), 0, 255),
           g: clamp(Math.round(m[3] * rgb.r + m[4] * rgb.g + m[5] * rgb.b), 0, 255),
           b: clamp(Math.round(m[6] * rgb.r + m[7] * rgb.g + m[8] * rgb.b), 0, 255) };
}
const NAMED = [['black','#000000'],['white','#ffffff'],['red','#ff0000'],['crimson','#dc143c'],['orange','#ff7f00'],['amber','#ffbf00'],['gold','#ffd700'],['yellow','#ffff00'],['lime','#a6ff00'],['green','#008000'],['emerald','#50c878'],['teal','#008080'],['cyan','#00ffff'],['sky','#38bdf8'],['blue','#0000ff'],['navy','#000080'],['indigo','#4b0082'],['violet','#8b00ff'],['purple','#800080'],['magenta','#ff00ff'],['pink','#ffc0cb'],['rose','#ff007f'],['brown','#8b4513'],['tan','#d2b48c'],['beige','#f5f5dc'],['grey','#808080'],['slate','#64748b'],['silver','#c0c0c0'],['olive','#808000'],['maroon','#800000'],['coral','#ff7f50'],['salmon','#fa8072'],['khaki','#c3b091'],['lavender','#e6e6fa'],['mint','#98ff98'],['turquoise','#40e0d0'],['charcoal','#36454f'],['cream','#fffdd0'],['peach','#ffe5b4'],['lilac','#c8a2c8']];
function nearestName(rgb) {
  let best = null, bestD = Infinity;
  for (const [name, hex] of NAMED) {
    const c = parse(hex);
    const d = (rgb.r - c.r) ** 2 + (rgb.g - c.g) ** 2 + (rgb.b - c.b) ** 2;
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
}
function mix(a, b, t = 0.5) {
  const ca = parse(a), cb = parse(b); t = clamp(t, 0, 1);
  return describe({ r: ca.r + (cb.r - ca.r) * t, g: ca.g + (cb.g - ca.g) * t, b: ca.b + (cb.b - ca.b) * t });
}
function gradient(stops, angle = 90) {
  if (!Array.isArray(stops) || stops.length < 2) throw new Error('gradient needs at least 2 stops');
  const css = stops.map((s, i) => `${toHex(parse(s))} ${Math.round(i / (stops.length - 1) * 100)}%`).join(', ');
  return `linear-gradient(${angle}deg, ${css})`;
}
module.exports = { parse, toHex, rgbToHsl, hslToRgb, luminance, contrast, describe, harmony, scale, palette, fixContrast, simulate, CVD, nearestName, mix, gradient, HARMONIES, STEPS };
