'use strict';
// Minimal MCP stdio server (JSON-RPC 2.0, newline-delimited). Read-only tools.
const readline = require('node:readline');
const { palette, harmony, contrast, parse, fixContrast } = require('./color');
const { exportPalette } = require('./export');

const TOOLS = [
  { name: 'palette_from_seed', description: 'Build a full UI palette (roles, 50-950 scale, harmonies) from one seed colour', inputSchema: { type: 'object', properties: { seed: { type: 'string' } }, required: ['seed'] } },
  { name: 'harmony', description: 'Colour harmony set for a seed (analogous, triadic, complementary, tetradic, split-complementary, monochromatic)', inputSchema: { type: 'object', properties: { seed: { type: 'string' }, kind: { type: 'string' } }, required: ['seed'] } },
  { name: 'contrast_check', description: 'WCAG contrast ratio between two colours with AA pass/fail', inputSchema: { type: 'object', properties: { a: { type: 'string' }, b: { type: 'string' } }, required: ['a', 'b'] } },
  { name: 'fix_contrast', description: 'Adjust a foreground colour until it meets a contrast target on a background', inputSchema: { type: 'object', properties: { fg: { type: 'string' }, bg: { type: 'string' }, target: { type: 'number' } }, required: ['fg', 'bg'] } },
  { name: 'export_palette', description: 'Export a seed palette as css, tailwind, json, svg or md', inputSchema: { type: 'object', properties: { seed: { type: 'string' }, format: { type: 'string' } }, required: ['seed'] } }
];
function call(name, args = {}) {
  switch (name) {
    case 'palette_from_seed': return palette(args.seed);
    case 'harmony': return harmony(args.seed, args.kind || 'analogous');
    case 'contrast_check': { const r = contrast(parse(args.a), parse(args.b)); return { ratio: +r.toFixed(2), aaNormal: r >= 4.5, aaLarge: r >= 3, aaaNormal: r >= 7 }; }
    case 'fix_contrast': return fixContrast(args.fg, args.bg, args.target || 4.5);
    case 'export_palette': return exportPalette(args.seed, args.format || 'css');
    default: throw new Error(`unknown tool: ${name}`);
  }
}
function runMcp() {
  const rl = readline.createInterface({ input: process.stdin });
  rl.on('line', line => {
    if (!line.trim()) return;
    let msg; try { msg = JSON.parse(line); } catch { return; }
    const reply = result => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id ?? null, result }) + '\n');
    const fail = message => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id ?? null, error: { code: -32000, message } }) + '\n');
    try {
      if (msg.method === 'initialize') reply({ protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'cp-4', version: '1.0.0' } });
      else if (msg.method === 'tools/list') reply({ tools: TOOLS });
      else if (msg.method === 'tools/call') {
        const out = call(msg.params.name, msg.params.arguments);
        reply({ content: [{ type: 'text', text: typeof out === 'string' ? out : JSON.stringify(out, null, 2) }] });
      } else if (msg.id !== undefined) fail(`unknown method: ${msg.method}`);
    } catch (e) { fail(e.message); }
  });
}
module.exports = { runMcp, TOOLS, call };
