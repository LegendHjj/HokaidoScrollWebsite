# Hokkaido — A Journey Through Winter

## Purpose

Create an original, production-ready cinematic scroll experience about Hokkaido winter. The site should feel like a living editorial art book rather than a tourism landing page. Kage is an interaction reference only; no source, artwork, branding, copy, or Kyoto-specific composition will be reused.

## Experience

The page is one continuous journey through six chapters:

1. **First Snow / 初雪** — near-dark mountain opening, sparse snow, moonlight, and fog gradually revealing the landscape.
2. **Sapporo / 札幌** — a warm city emerging through snow, with Odori Park-inspired depth and the tower as the landmark.
3. **White Silence / 雪原** — city light recedes into a wide blue forest and snowfield with stronger wind.
4. **Snow Sakura / 雪桜** — restrained pink blossoms and petals cross the dominant winter-blue atmosphere.
5. **Northern Light / 北の光** — mountains, stars, moon, and a subtle teal/purple aurora.
6. **After Snow / 雪のあと** — snow and wind ease into a clear early-blue panorama and a restart control.

Scroll progress drives a continuous interpolation rather than scene cuts. Chapters overlap through fog, depth, light, foreground movement, and camera travel.

## Visual System

- Palette: blue-black, Hokkaido navy, moonlit blue, snow white, amber practical lights, sparse sakura pink, and muted aurora teal.
- Typography: large editorial English display type, compact uppercase metadata, chapter numbers, thin rules, and vertical Japanese labels.
- Layout: asymmetric compositions with generous negative space; text remains HTML for clarity, accessibility, and responsiveness.
- Motion: slow and atmospheric. Foreground layers move most, background plates least, and transitions pass elements near the camera to imply travel.

## Technical Architecture

Use vanilla JavaScript, CSS, semantic HTML, Vite, and Three.js. React, routing, backend services, and data storage are unnecessary.

- A fixed WebGL canvas renders procedural snow, fog-like atmospheric layers, subtle terrain/mountain silhouettes, stars, and chapter lighting.
- Fixed image layers provide cinematic background plates and transparent foreground depth.
- Semantic full-viewport chapter sections provide scroll height, headings, navigation targets, and accessible reading order.
- One normalized scroll value maps to chapter keyframes. A small interpolation loop derives camera, snow, wind, fog, lighting, asset opacity, scale, and position from those keyframes.
- CSS custom properties receive scroll-driven values for image and typography parallax.
- Vite uses relative asset paths and a relative production base so the output works under a GitHub Pages repository subpath.

## Asset Strategy

Reuse the supplied artwork after renaming it to stable descriptive filenames and optimizing it for delivery. Existing assets cover Sapporo plates, a tower cutout, aurora mountains, forest and park foregrounds, lanterns, snow-and-petal overlays, and a snow-covered sakura branch.

Generate only the missing major plates with ImageGen in the same photoreal cinematic style:

- a dark, quiet Hokkaido mountain opening with clear negative space;
- an early blue-hour Hokkaido closing panorama with reduced snowfall.

No random stock imagery or generic placeholders will be used. Generated project assets will be saved inside the workspace.

## Loading and Navigation

The loader shows 北海道, HOKKAIDO, a short landscape-building status line, and real asset-loading progress. It fades only after critical assets and the renderer are ready. If WebGL initialization fails, the image layers and full editorial reading experience remain available.

Desktop navigation is a restrained edge list with chapter numbers. Mobile uses a compact accessible menu. Links scroll to semantic chapter anchors. A small custom cursor is desktop-pointer-only.

## Responsive and Accessibility Behavior

At narrow widths, typography and compositions are recomposed rather than scaled uniformly. Particle count, renderer resolution, foreground layers, and camera travel are reduced around the 390 × 844 target.

The implementation includes semantic landmarks, proper heading order, visible keyboard focus, accessible navigation labels, sufficient contrast, usable controls, and decorative-image treatment. Under `prefers-reduced-motion: reduce`, smooth camera/parallax travel and most particles stop while every chapter remains readable and visually distinct.

## Performance

- Limit renderer pixel ratio to 1.5 on desktop and lower it on small screens.
- Reuse Three.js geometries and materials.
- Use a few batched point systems rather than per-flake objects.
- Load the opening assets first and defer later plates where practical.
- Convert delivery artwork to appropriately sized WebP while retaining source PNGs only when useful.
- Avoid post-processing passes and heavy 3D modeling.

## Verification

Verify the production build at 1920 × 1080, 1440 × 900, 1366 × 768, and 390 × 844. Check the full scroll, chapter navigation, mobile menu, restart control, cursor, reduced motion, WebGL fallback, transparent assets, direct reload at nonzero scroll, nested-path asset loading, browser console, and missing requests.

Final visual review compares the approved generated concepts with browser screenshots and checks composition, typography, color, imagery, depth, motion cues, and mobile adaptation before handoff.
