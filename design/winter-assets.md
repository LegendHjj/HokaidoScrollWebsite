# Winter passage artwork

## First Snow

The opening uses two renderings of the same imagined rail crossing at
Mount Yōtei. Both were generated with the built-in image generator and
encoded as WebP. They are interpretive artwork. The text, controls, seal
and falling snow are separate layers.

- `public/assets/backgrounds/winter-rail.webp` (1672 × 941) frames the
  train below the summit at dusk. Keep the summit near 44% of the height.
- `public/assets/backgrounds/winter-rail-portrait.webp` (852 × 1846)
  pulls back to keep both cars visible on narrow screens. The picture
  element selects it at aspect ratios of 4:5 or narrower.
- `public/assets/backgrounds/winter-bridge.webp` (1672 × 941) and
  `public/assets/backgrounds/winter-bridge-portrait.webp` (852 × 1846)
  are matching views with the train removed using the built-in image
  generator. The two pictures in each pair must use the same crop.

The `#train img` polygons in `src/styles.css` isolate the cars in the rail
artwork. The bridge and cars share the same camera. Only the cars move
horizontally on the rails. If replacing these pictures, update both
polygons and the track coordinates in `sceneLayout` together.

## public/assets/backgrounds/odori-winter.webp

Use case: stylized-concept. Cinematic realistic background plate for Hokkaido winter website, wide 16:9. Odori Park in central Sapporo on a snowy blue-hour evening, photographed from pedestrian eye level looking east down the long straight park promenade. Real modern Japanese urban city blocks with warm office windows on BOTH sides, orderly rows of bare snow-covered deciduous trees, understated amber street lamps and tiny warm winter illuminations, deep clean snow banks along broad path. Vanishing point at horizontal 34 percent of image so an isolated TV tower will be composited there later. NO TOWER in this image. Open blue-black sky occupying upper half, dark uncluttered upper right for white website typography. Rich inky blue palette with restrained copper-gold city lights, atmospheric drifting snow and soft distance haze. Low-rise city skyline not mountain vista. No giant mountains, pagodas, stone shrine lanterns, torii, cherry blossoms, people, text, UI, watermarks. Grounded Sapporo streetscape, premium cinematic matte painting.

Generated with the built-in imagegen tool. Original PNGs are retained in Codex's generated images folder. Production WebP versions preserve alpha on the two foreground cutouts. These are interpretive artwork, not documentary photographs.

## public/assets/foreground/hokkaido-torii.webp

Use case: stylized-concept. Production foreground cutout for a cinematic Hokkaido winter scroll website. One monumental weathered pale gray stone Shinto torii inspired by Hokkaido Jingu, front-facing symmetric eye-level camera. Broad gently curved lintel, heavy cylindrical pillars, thick fresh snow caps on crossbeams and small snow piles around the feet. Muted charcoal stone, icy blue moonlit edges, subtle warm light brushing inner pillars. Gate fills nearly the full image width, entire gate visible with breathing room. Central opening is LARGE and COMPLETELY TRANSPARENT, as is all background and space outside structure. Realistic richly textured cinematic matte painting, premium travel editorial. Landscape 3:2 frame. Isolated architecture ONLY. No scenery, trees, sky, floor plane, people, text, symbols, labels, red pagodas or cherry blossoms. True transparent alpha, not a checkerboard illustration.

## public/assets/backgrounds/yotei-winter.webp

Use case: stylized-concept. Full-bleed cinematic matte painting background for a premium Hokkaido winter travel website, landscape 16:9. Recognizable solitary snow-covered Mount Yotei, a broad symmetrical stratovolcano, rising in the center-right distance beneath an indigo blue-hour winter sky. Hokkaido rolling snowfields, sparse white birch trees and dark Ezo spruce at left and right edges, winding untouched snowy path leading from bottom center toward the mountain. Deep blue atmosphere, soft pale silver moonlight, faint warm horizon, fine drifting snow. Large quiet dark negative space at upper left for HTML typography. Grounded real landscape geography, photorealistic fine texture with painterly cinematic atmosphere. No alpine jagged peaks, torii gates, buildings, cherry blossoms, people, aurora, text, UI, watermarks. One coherent immersive landscape.

## public/assets/backgrounds/maruyama-winter.webp

Use case: stylized-concept. Full-bleed cinematic matte painting environment for a Hokkaido winter travel website, 16:9 landscape. Quiet winter approach to Hokkaido Jingu inspired shrine in Maruyama forest, frontal one-point perspective from a low walking eye level. Deep untouched snow path through tall snow-laden Ezo spruce and bare birch, small traditional stone lanterns with restrained amber light receding symmetrically on both sides. A modest dark timber Japanese shrine with snowy copper-green roof very far away at center, barely visible through blue mist. Cold midnight blue snow and silver-gray forest, subtle amber accents, natural realistic photography with cinematic atmosphere. Large dark negative space on upper left for text, path centered. No torii gate in this image (it will be composited separately), no pagoda, no blossoms, no people, no aurora, no text or UI.

## public/assets/foreground/sapporo-tv-tower-v2.webp

Use case: stylized-concept. Production transparent foreground cutout for cinematic Hokkaido winter website. Sapporo TV Tower in Odori Park, NOT Tokyo Tower or Eiffel Tower. Recognizable red-orange slender steel lattice TV broadcasting tower with ONE wide rectangular enclosed observation deck in the upper-middle, a greenish dark roof on that deck, a thin tall antenna mast above, digital clock just below deck reads '18:00'. Four splayed red steel legs descend to a low rectangular two-storey base building. Full front view, entire tower visible from tip to feet, tall portrait 2:3 composition with small margin. Snow dusts beams and low base roof. Restrained warm amber architectural illumination against cool blue moonlit shadow. Realistic richly detailed cinematic matte painting, authentic architectural proportions. Isolate tower and base building only with true transparent alpha background and transparent lattice gaps. No ground, landscaping, trees, sky, labels, watermarks. No second observation deck, no fantasy architecture.
