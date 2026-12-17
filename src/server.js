'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { palette, harmony, contrast, parse, fixContrast, simulate, describe, CVD } = require('./color');
const { exportPalette } = require('./export');

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}
function createServer() {
  return http.createServer((req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      const seed = url.searchParams.get('seed') || '#2563eb';
      if (url.pathname === '/') return send(res, 200, fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html')), 'text/html; charset=utf-8');
      if (url.pathname === '/api/palette') return send(res, 200, JSON.stringify(palette(seed)));
      if (url.pathname === '/api/harmony') return send(res, 200, JSON.stringify(harmony(seed, url.searchParams.get('kind') || 'analogous')));
      if (url.pathname === '/api/contrast') {
        const a = url.searchParams.get('a') || '#000000', b = url.searchParams.get('b') || '#ffffff';
        return send(res, 200, JSON.stringify({ a, b, ratio: +contrast(parse(a), parse(b)).toFixed(2),
          aaNormal: contrast(parse(a), parse(b)) >= 4.5, aaLarge: contrast(parse(a), parse(b)) >= 3,
          fix: fixContrast(a, b, Number(url.searchParams.get('target') || 4.5)) }));
      }
      if (url.pathname === '/api/simulate') {
        const rgb = parse(seed);
        return send(res, 200, JSON.stringify(Object.fromEntries(Object.keys(CVD).map(k => [k, describe(simulate(rgb, k))]))));
      }
      if (url.pathname === '/api/export') return send(res, 200, exportPalette(seed, url.searchParams.get('format') || 'css'), 'text/plain; charset=utf-8');
      return send(res, 404, JSON.stringify({ error: 'not found' }));
    } catch (e) { return send(res, 400, JSON.stringify({ error: e.message })); }
  });
}
module.exports = { createServer };
