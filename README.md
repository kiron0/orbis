# Orbis

Interactive mathematical string-art generator built with Next.js, React, Tailwind CSS, and HTML5 Canvas.

Orbis places `n` evenly spaced points around a circle and connects each point `i` to `(i × k) mod n`, smoothly interpolating fractional multipliers `k` in real time to reveal cardioid, nephroid, mandala, and spiral envelopes.

## Features

- **Real-time Canvas Engine**: High-DPI 2D canvas rendering with smooth pan, wheel/trackpad zoom, pinch-to-zoom, and animated view reset.
- **Interactive Controls & Animation**: Adjust multiplier `k` (`0–200`), point count `n` (`2–1000`), opacity, line width, glow effect, circle/point guides, and real-time animation speed (`0.25x` to `2x`).
- **24 Built-in Presets & Color Palettes**: Explore classic curves (`Cardioid`, `Nephroid`, `Spiral`, `Mandala`, `Aurora`, `Mesh`, etc.) and curated or randomized color gradients.
- **PNG & SVG Export**: Export patterns as high-DPI PNG images or standalone SVG vector files.
- **Stateless Share Links & Dynamic OG Images**: Encode and title patterns into compact AES-GCM encrypted `?share=` URLs with server-rendered Open Graph previews (`/og`).
- **Theme Support & Local Persistence**: Light and dark themes with animated transitions, plus automatic `localStorage` persistence for editor customizations.

## Environment Variables

Copy `.env.example` to `.env` (or configure in your deployment environment):

```bash
NEXT_PUBLIC_ORBIS_SHARE_SECRET=replace-with-at-least-32-random-characters
```

- `NEXT_PUBLIC_ORBIS_SHARE_SECRET` (**required for sharing**, minimum 32 characters): Used with HKDF + AES-GCM to encode and decode stateless `?share=` pattern tokens and verify `/og` preview requests. Because it uses the `NEXT_PUBLIC_` prefix so share links can be created directly in the browser without a backend database, treat it as client-exposed token obfuscation/integrity rather than a server-only secret.
- `NEXT_PUBLIC_SITE_URL` _(optional)_: Canonical base URL used for metadata, Open Graph URLs, `robots.txt`, and `sitemap.xml` (defaults to `VERCEL_PROJECT_PRODUCTION_URL` or `http://localhost:3000`).

## Development

```bash
bun install
bun dev
```

## Testing & Quality Checks

```bash
bun run test
bun run typecheck
bun run lint
bun run build
```
