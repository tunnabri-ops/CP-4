#!/usr/bin/env node
'use strict';
const { palette, harmony, contrast, parse, fixContrast, simulate, describe, gradient, mix } = require('./color');
const { exportPalette } = require('./export');
const { createServer } = require('./server');
const { runMcp } = require('./mcp');

const HELP = `CP-4 — one colour in, a complete palette out

Usage:
  cp4 palette <seed> [--json]        roles, 50-950 scale and harmonies
  cp4 harmony <seed> [kind]          analogous|triadic|complementary|tetradic|split-complementary|monochromatic
  cp4 contrast <a> <b>               WCAG ratio + AA/AAA verdicts
  cp4 fix <fg> <bg> [target]         adjust fg until it meets the contrast target (default 4.5)
  cp4 simulate <seed>                colour-vision-deficiency simulations
  cp4 mix <a> <b> [t]                blend two colours (t 0..1)
  cp4 gradient <a> <b> [c...]        CSS linear-gradient
  cp4 export <seed> [css|tailwind|json|svg|md]
  cp4 serve [port]                   local web studio (default 4173, 127.0.0.1)
  cp4 mcp                            MCP stdio server for AI agents

Seeds accept #rgb, #rrggbb, rgb(r, g, b), hsl(h, s%, l%) or a basic colour name.`;
const swatch = c => `${c.hex}  ${c.name.padEnd(10)} on-white ${String(c.onWhite).padStart(5)}  on-black ${String(c.onBlack).padStart(5)}`;

function main(argv) {
  const [cmd, ...args] = argv;
  const json = args.includes('--json');
  const pos = args.filter(a => a !== '--json');
  switch (cmd) {
    case undefined: case 'help': case '--help': console.log(HELP); return;
    case 'palette': {
      const p = palette(pos[0] || '#2563eb');
      if (json) return console.log(JSON.stringify(p, null, 2));
      console.log(`Seed ${p.seed.hex} (${p.seed.name})\n\nRoles`);
      for (const [role, c] of Object.entries(p.roles)) console.log(`  ${role.padEnd(11)} ${swatch(c)}`);
      console.log('\nScale');
      for (const s of p.scale) console.log(`  ${String(s.step).padEnd(11)} ${swatch(s)}`);
      return;
    }
    case 'harmony': {
      const list = harmony(pos[0], pos[1] || 'analogous');
      if (json) return console.log(JSON.stringify(list, null, 2));
      list.forEach(c => console.log(swatch(c))); return;
    }
    case 'contrast': {
      const r = contrast(parse(pos[0]), parse(pos[1]));
      console.log(`${pos[0]} on ${pos[1]}: ${r.toFixed(2)}:1  AA normal ${r >= 4.5 ? 'pass' : 'fail'} · AA large ${r >= 3 ? 'pass' : 'fail'} · AAA normal ${r >= 7 ? 'pass' : 'fail'}`);
      return;
    }
    case 'fix': { const f = fixContrast(pos[0], pos[1], Number(pos[2] || 4.5)); console.log(`${f.hex} (${f.name}) ratio ${f.ratio}:1${f.changed ? '' : ' — already passing'}${f.note ? ' — ' + f.note : ''}`); return; }
    case 'simulate': {
      const rgb = parse(pos[0]);
      for (const kind of ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'])
        console.log(`${kind.padEnd(15)} ${describe(simulate(rgb, kind)).hex}`);
      return;
    }
    case 'mix': console.log(swatch(mix(pos[0], pos[1], pos[2] === undefined ? 0.5 : Number(pos[2])))); return;
    case 'gradient': console.log(gradient(pos)); return;
    case 'export': process.stdout.write(exportPalette(pos[0], pos[1] || 'css')); return;
    case 'serve': {
      const port = Number(pos[0] || 4173);
      createServer().listen(port, '127.0.0.1', () => console.log(`CP-4 studio at http://127.0.0.1:${port}`));
      return;
    }
    case 'mcp': runMcp(); return;
    default: console.error(`unknown command: ${cmd}\n\n${HELP}`); process.exitCode = 1;
  }
}
if (require.main === module) {
  try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { main };
