---
name: cp-4
description: Build a complete colour palette from one seed colour — roles, scale, harmonies, WCAG contrast fixing and design-token exports. Use when a user needs a palette, checks contrast, or wants CSS/Tailwind colour tokens.
---

# CP-4

Run `node src/cli.js palette '<seed>' --json` for roles, scale and harmonies,
`node src/cli.js fix '<fg>' '<bg>' 4.5` to make text pass WCAG AA, and
`node src/cli.js export '<seed>' css` (or tailwind/json/svg/md) for tokens.
Seeds accept hex, rgb(), hsl() or a basic colour name. Or connect the MCP
server with `node src/cli.js mcp` and use its five read-only tools.
