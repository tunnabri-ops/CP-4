'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { parse, toHex, rgbToHsl, hslToRgb, contrast, harmony, scale, palette, fixContrast, simulate, mix, gradient, nearestName } = require('../src/color');
const { exportPalette } = require('../src/export');
const { call } = require('../src/mcp');
const { createServer } = require('../src/server');

test('parse hex short, long, rgb, hsl, name', () => {
  assert.deepStrictEqual(parse('#f00'), { r: 255, g: 0, b: 0 });
  assert.deepStrictEqual(parse('#2563eb'), { r: 37, g: 99, b: 235 });
  assert.deepStrictEqual(parse('rgb(1, 2, 3)'), { r: 1, g: 2, b: 3 });
  assert.deepStrictEqual(parse('hsl(0, 100%, 50%)'), { r: 255, g: 0, b: 0 });
  assert.deepStrictEqual(parse('red'), { r: 255, g: 0, b: 0 });
});
test('parse rejects junk', () => assert.throws(() => parse('banana-ish'), /cannot parse/));
test('hsl round trip', () => {
  for (const hex of ['#2563eb', '#16a34a', '#f59e0b', '#111827']) assert.strictEqual(toHex(hslToRgb(rgbToHsl(parse(hex)))), hex);
});
test('contrast black/white is 21, same colour is 1', () => {
  assert.ok(Math.abs(contrast(parse('#000'), parse('#fff')) - 21) < 0.01);
  assert.strictEqual(contrast(parse('#123456'), parse('#123456')), 1);
});
test('complementary flips hue 180', () => {
  const [a, b] = harmony('#ff0000', 'complementary');
  assert.strictEqual(a.hex, '#ff0000'); assert.strictEqual(b.hex, '#00ffff');
});
test('triadic and analogous sizes', () => {
  assert.strictEqual(harmony('#2563eb', 'triadic').length, 3);
  assert.strictEqual(harmony('#2563eb', 'tetradic').length, 4);
  assert.strictEqual(harmony('#2563eb', 'monochromatic').length, 5);
  assert.throws(() => harmony('#fff', 'nope'), /unknown harmony/);
});
test('scale has 11 steps, light to dark', () => {
  const s = scale('#2563eb');
  assert.strictEqual(s.length, 11); assert.strictEqual(s[0].step, 50); assert.strictEqual(s[10].step, 950);
  assert.ok(s[0].onBlack > s[10].onBlack);
});
test('palette roles complete', () => {
  const p = palette('#7c3aed');
  for (const role of ['primary', 'secondary', 'accent', 'success', 'warning', 'danger', 'background', 'surface', 'ink', 'muted'])
    assert.match(p.roles[role].hex, /^#[0-9a-f]{6}$/);
  assert.strictEqual(p.roles.primary.hex, '#7c3aed');
  assert.ok(contrast(parse(p.roles.ink.hex), parse(p.roles.background.hex)) >= 7);
});
test('fixContrast reaches AA and leaves passing colour alone', () => {
  const fixed = fixContrast('#93c5fd', '#ffffff', 4.5);
  assert.ok(fixed.ratio >= 4.5 && fixed.changed);
  const ok = fixContrast('#000000', '#ffffff', 4.5);
  assert.strictEqual(ok.changed, false); assert.strictEqual(ok.hex, '#000000');
});
test('fixContrast lightens on dark background', () => {
  const fixed = fixContrast('#1e3a8a', '#000000', 4.5);
  assert.ok(fixed.ratio >= 4.5);
});
test('simulate changes red under deuteranopia, grey stays grey', () => {
  assert.notStrictEqual(toHex(simulate(parse('#ff0000'), 'deuteranopia')), '#ff0000');
  const grey = simulate(parse('#808080'), 'achromatopsia');
  assert.strictEqual(grey.r, grey.g); assert.strictEqual(grey.g, grey.b);
  assert.throws(() => simulate(parse('#fff'), 'x'), /unknown simulation/);
});
test('mix midpoint and endpoints', () => {
  assert.strictEqual(mix('#000000', '#ffffff').hex, '#808080');
  assert.strictEqual(mix('#ff0000', '#0000ff', 0).hex, '#ff0000');
});
test('gradient css', () => {
  assert.strictEqual(gradient(['#000', '#fff']), 'linear-gradient(90deg, #000000 0%, #ffffff 100%)');
  assert.throws(() => gradient(['#000']), /at least 2/);
});
test('nearest name', () => { assert.strictEqual(nearestName(parse('#fe0101')), 'red'); });
test('exports contain seed-derived values', () => {
  assert.match(exportPalette('#2563eb', 'css'), /--cp-primary: #2563eb/);
  assert.match(exportPalette('#2563eb', 'tailwind'), /"500"/);
  assert.match(exportPalette('#2563eb', 'svg'), /<svg/);
  assert.match(exportPalette('#2563eb', 'md'), /#2563eb/);
  assert.strictEqual(JSON.parse(exportPalette('#2563eb', 'json')).seed.hex, '#2563eb');
  assert.throws(() => exportPalette('#fff', 'png'), /unknown format/);
});
test('mcp tools callable', () => {
  assert.strictEqual(call('palette_from_seed', { seed: '#2563eb' }).seed.hex, '#2563eb');
  assert.strictEqual(call('contrast_check', { a: '#000', b: '#fff' }).aaNormal, true);
  assert.throws(() => call('nope', {}), /unknown tool/);
});
test('server serves studio and api', async () => {
  const server = createServer();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const home = await (await fetch(base + '/')).text();
    assert.match(home, /CP-4/);
    const p = await (await fetch(base + '/api/palette?seed=%232563eb')).json();
    assert.strictEqual(p.roles.primary.hex, '#2563eb');
    const bad = await fetch(base + '/api/palette?seed=nope');
    assert.strictEqual(bad.status, 400);
    const css = await (await fetch(base + '/api/export?seed=%232563eb&format=css')).text();
    assert.match(css, /--cp-primary/);
  } finally { server.close(); }
});
