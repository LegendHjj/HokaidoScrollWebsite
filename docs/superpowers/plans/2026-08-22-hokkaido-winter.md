# Hokkaido Winter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-ready cinematic Hokkaido winter journey with continuous scroll-controlled Three.js atmosphere, supplied and generated artwork, accessible navigation, and responsive performance.

**Architecture:** A vanilla Vite site layers a fixed Three.js atmosphere canvas beneath fixed cinematic image plates and semantic scroll chapters. Pure scroll-state functions convert normalized progress into chapter and motion values; the browser loop consumes that state to update WebGL and CSS custom properties.

**Tech Stack:** HTML, CSS, JavaScript ES modules, Vite, Three.js, Node's built-in test runner, ImageGen, Playwright browser verification.

**Spec:** `docs/superpowers/specs/2026-08-22-hokkaido-winter-design.md`

## Global Constraints

- Use relative production paths suitable for a GitHub Pages repository subpath.
- Keep all navigation, headings, and controls as semantic HTML.
- Cap renderer pixel ratio at 1.5 and reduce particles and motion on mobile.
- Respect `prefers-reduced-motion: reduce` without removing chapter content.
- Reuse supplied artwork and generate only missing Hokkaido plates; no stock placeholders.
- The workspace is not a Git repository, so commit steps are omitted unless Git is initialized separately.

---

### Task 1: Visual concepts and production assets

**Files:**
- Create: `design/concepts/chapter-00-first-snow.png`
- Create: `design/concepts/chapter-01-sapporo.png`
- Create: `design/concepts/chapter-02-white-silence.png`
- Create: `design/concepts/chapter-03-snow-sakura.png`
- Create: `design/concepts/chapter-04-northern-light.png`
- Create: `design/concepts/chapter-05-after-snow.png`
- Create: `public/assets/backgrounds/first-snow.webp`
- Create: `public/assets/backgrounds/after-snow.webp`
- Create/modify: descriptive assets under `public/assets/backgrounds/`, `public/assets/foreground/`, and `public/assets/particles/`

**Interfaces:**
- Consumes: supplied PNG artwork in `Assets/` and exact chapter copy from the spec.
- Produces: six section concepts and optimized project-local image assets referenced by `index.html`.

- [ ] Generate one coordinated 16:9 visual concept for each chapter using the approved visual system and exact copy.
- [ ] Inspect all concepts and reject unrelated layouts, extra copy, excessive pink/aurora, or illegible typography.
- [ ] Generate the missing quiet mountain opening and blue-hour closing plates without embedded text.
- [ ] Copy supplied artwork to descriptive project paths and convert delivery copies to WebP while preserving transparency.
- [ ] Record dimensions and verify every referenced asset decodes successfully.

### Task 2: Tested scroll-state model and static foundation

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `src/scene-state.js`
- Create: `test/scene-state.test.js`
- Create: `src/styles.css`

**Interfaces:**
- Produces: `clamp01(value)`, `getChapterState(progress)`, and `interpolateKeyframes(progress, keyframes)` for the render loop.

- [ ] Write failing Node tests proving progress clamps at both bounds, chapter index changes at defined thresholds, local progress stays within `0..1`, and keyframes interpolate linearly.
- [ ] Run `npm test` and confirm failure because `src/scene-state.js` is absent.
- [ ] Implement the three pure functions with the minimum branches needed to satisfy the tests.
- [ ] Run `npm test` and confirm all state tests pass.
- [ ] Add Vite scripts, relative base configuration, semantic loader/navigation/chapter markup, and the shared design tokens extracted from the concepts.
- [ ] Run `npm run build` and confirm the static foundation builds.

### Task 3: Cinematic layer and Three.js renderer

**Files:**
- Create: `src/experience.js`
- Create: `src/main.js`
- Modify: `index.html`
- Modify: `src/styles.css`

**Interfaces:**
- Consumes: `getChapterState(progress)` and project-local assets.
- Produces: `createExperience(canvas, options)` returning `{ update(progress), resize(), dispose() }`.

- [ ] Add fixed background, midground, foreground, tower, sakura, and particle image layers for all chapter assets.
- [ ] Implement one WebGL scene with reused snow point geometries, distant terrain silhouettes, stars, atmospheric color, and chapter-driven camera/wind/light state.
- [ ] Wire normalized scroll progress to Three.js state and CSS variables with eased frame interpolation.
- [ ] Implement real asset-loading progress, WebGL fallback, desktop cursor behavior, chapter navigation, mobile menu, and restart control.
- [ ] Run `npm test` and `npm run build` to confirm the render integration keeps the tested state model and production bundle valid.

### Task 4: Responsive, accessibility, and performance pass

**Files:**
- Modify: `src/styles.css`
- Modify: `src/experience.js`
- Modify: `src/main.js`

**Interfaces:**
- Consumes: browser media queries and viewport dimensions.
- Produces: complete desktop, mobile, reduced-motion, keyboard, and fallback behavior.

- [ ] Recompose each chapter around 390 × 844 with reduced particles, simplified layer transforms, smaller tower, and readable vertical Japanese text.
- [ ] Add visible focus states, correct ARIA state for the menu, decorative-image treatment, and keyboard-operable navigation/restart controls.
- [ ] Disable continuous parallax and most particles under reduced motion while preserving all copy and chapter artwork.
- [ ] Limit device pixel ratio, pause rendering when hidden, and reuse all particle materials and geometries.
- [ ] Run tests and the production build.

### Task 5: Browser and fidelity verification

**Files:**
- Create temporarily, then remove: browser screenshots and QA output.
- Modify: implementation files only when a verified mismatch is found.

**Interfaces:**
- Consumes: production build and accepted chapter concepts.
- Produces: verified responsive experience and final fidelity ledger.

- [ ] Serve the production build and inspect the full journey at 1920 × 1080, 1440 × 900, 1366 × 768, and 390 × 844.
- [ ] Verify navigation, mobile menu, restart, reload at a nonzero scroll position, reduced motion, WebGL fallback, asset requests, and console output.
- [ ] Capture implementation screenshots at concept-native size and use `view_image` on both concepts and renders.
- [ ] Compare copy, layout, typography, palette, asset treatment, spacing, responsive composition, and motion cues; fix every material mismatch.
- [ ] Verify a nested-path production serve has no broken relative asset requests.
- [ ] Run fresh `npm test` and `npm run build`, remove temporary QA artifacts, and record any intentional deviations.
