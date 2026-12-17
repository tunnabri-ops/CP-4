# CP-4

One colour in, a complete palette out. Give CP-4 a single seed colour and it
builds the palette a real interface needs: UI roles, a 50–950 design-token
scale, six harmony sets, WCAG contrast checks with automatic fixing,
colour-vision-deficiency simulation, and exports for CSS, Tailwind, JSON,
SVG and Markdown. Zero dependencies, Node 18+.

Inspired by [ozgurdesign/irogasane](https://github.com/ozgurdesign/irogasane)
(a native Mac app for building colour palettes from one colour). CP-4 is an
original, cross-platform take on the same idea for the terminal, the browser
and AI agents.

## Quick start

```sh
node src/cli.js palette '#2563eb'
node src/cli.js serve            # web studio at http://127.0.0.1:4173
npm test
```

## What you get from one seed

- **Roles** — primary, secondary, accent, success, warning, danger,
  background, surface, ink and muted, each with its nearest colour name and
  contrast ratios on white and on black.
- **Scale** — an 11-step 50–950 ramp in the seed's hue, ready to drop into a
  design system.
- **Harmonies** — complementary, analogous, triadic, split-complementary,
  tetradic and monochromatic sets.
- **Contrast fixing** — `cp4 fix '#93c5fd' '#ffffff'` darkens (or lightens,
  on dark backgrounds) a colour until it meets a WCAG target, keeping hue.
- **Simulation** — protanopia, deuteranopia, tritanopia and achromatopsia
  previews, so a palette can be checked before it ships.
- **Exports** — CSS custom properties, a Tailwind colour object, JSON, an
  SVG swatch sheet and a Markdown table.

Seeds accept `#rgb`, `#rrggbb`, `rgb(r, g, b)`, `hsl(h, s%, l%)` or a basic
colour name such as `teal`.

## CLI

```sh
cp4 palette '#7c3aed' [--json]
cp4 harmony '#7c3aed' triadic
cp4 contrast '#111827' '#ffffff'
cp4 fix '#93c5fd' '#ffffff' 4.5
cp4 simulate '#e11d48'
cp4 mix '#000000' '#ffffff' 0.25
cp4 gradient '#2563eb' '#7c3aed' '#e11d48'
cp4 export '#2563eb' css        # css | tailwind | json | svg | md
cp4 serve 4173                   # local web studio (127.0.0.1)
cp4 mcp                          # MCP stdio server for AI agents
```

## Web studio

`cp4 serve` opens a local studio: pick or type a colour, browse roles, the
scale and every harmony, click any swatch to copy its hex, and copy the
export in the format you need. It binds to 127.0.0.1 only.

## MCP server

`cp4 mcp` speaks MCP over stdio with five read-only tools:
`palette_from_seed`, `harmony`, `contrast_check`, `fix_contrast` and
`export_palette`. Point any MCP client at `node src/cli.js mcp`.

## Limits, stated plainly

- Colour maths is sRGB/HSL based. There is no OKLCH/Lab perceptual
  interpolation, so scale steps are even in lightness, not perfectly even
  perceptually.
- Nearest-name matching uses a small built-in list of 40 names; it is a
  label, not a colour-naming authority.
- Contrast fixing adjusts lightness only. If a target is unreachable while
  keeping the hue, it returns black or white and says so.
- The studio is local-only and single-user by design.

## Development

```sh
npm test        # node:test suite, no dependencies to install
```

## Licence

MIT
