'use strict';
const { palette } = require('./color');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function toCss(seed, prefix = 'cp') {
  const p = palette(seed);
  const lines = [':root {'];
  for (const [role, c] of Object.entries(p.roles)) lines.push(`  --${prefix}-${role}: ${c.hex};`);
  for (const s of p.scale) lines.push(`  --${prefix}-primary-${s.step}: ${s.hex};`);
  lines.push('}');
  return lines.join('\n') + '\n';
}
function toTailwind(seed, name = 'brand') {
  const p = palette(seed);
  const scale = Object.fromEntries(p.scale.map(s => [s.step, s.hex]));
  return `// tailwind.config — theme.extend.colors\n${JSON.stringify({ [name]: scale, accent: p.roles.accent.hex, ink: p.roles.ink.hex, surface: p.roles.surface.hex }, null, 2)}\n`;
}
function toJson(seed) { return JSON.stringify(palette(seed), null, 2) + '\n'; }
function toSvg(seed) {
  const p = palette(seed);
  const roles = Object.entries(p.roles);
  const w = 720, sw = w / roles.length, h = 220;
  const cells = roles.map(([role, c], i) =>
    `<rect x="${i * sw}" y="0" width="${sw}" height="150" fill="${c.hex}"/>` +
    `<text x="${i * sw + 8}" y="172" font-family="sans-serif" font-size="13" fill="#111">${esc(role)}</text>` +
    `<text x="${i * sw + 8}" y="192" font-family="monospace" font-size="12" fill="#555">${c.hex}</text>`).join('');
  const scaleCells = p.scale.map((s, i) => `<rect x="${i * (w / p.scale.length)}" y="205" width="${w / p.scale.length}" height="15" fill="${s.hex}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#ffffff"/>${cells}${scaleCells}</svg>\n`;
}
function toMarkdown(seed) {
  const p = palette(seed);
  const rows = Object.entries(p.roles).map(([role, c]) => `| ${role} | \`${c.hex}\` | ${c.name} | ${c.onWhite} | ${c.onBlack} |`).join('\n');
  return `# Palette from ${p.seed.hex} (${p.seed.name})\n\n| Role | Hex | Nearest name | Contrast on white | Contrast on black |\n|---|---|---|---|---|\n${rows}\n`;
}
const EXPORTERS = { css: toCss, tailwind: toTailwind, json: toJson, svg: toSvg, md: toMarkdown };
function exportPalette(seed, format = 'css') {
  const fn = EXPORTERS[format];
  if (!fn) throw new Error(`unknown format: ${format} (use ${Object.keys(EXPORTERS).join(', ')})`);
  return fn(seed);
}
module.exports = { exportPalette, EXPORTERS };
