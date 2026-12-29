# Hokkaido — A Winter Journey

A cinematic, scroll-driven Hokkaido story built with Three.js and Vite.

Scroll or swipe to move through the six scenes. The side dots, chapter menu,
arrow controls and left/right keys jump between stops. Ambient audio is
synthesized locally with Web Audio and stays off until enabled.

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm test
npm run build
npm run preview
```

Vite writes the static site to `dist/client` with relative asset paths and
the Cloudflare worker to `dist/server`.

## Motion

- Each existing fragment from `#chapter-00` to `#chapter-05` lands on a
  composed scene. The visible counter runs from 01 to 06.
- `src/scene-state.js` maps scroll position to the two visible scenes,
  camera movement, landmark positions and caption timing. The same functions
  drive reverse scrolling and direct chapter changes.
- The train runs along a separate bridge layer. The Sapporo camera moves
  the tower and avenue together, turning toward the observation deck. At
  the shrine, the gateposts move past the camera faster than the distant
  path while the aurora appears through the opening.
- `src/main.js` moves a soft mask over the incoming image while moving the
  image back by the same distance. This keeps the horizon steady during a
  reveal. The landscape underneath stays opaque.
- Three.js loads separately for the snowfall. Without WebGL the journey still
  works. Reduced motion shows each scene at rest and pauses the renderer.

