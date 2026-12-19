# Paper-Cut Animation and Supporting Asset Pipeline

## Goal

Build each shot with the selected `teded-editorial-cutout` 2D animation style. Procedural Canvas drawing, scene composition, character/prop animation, camera direction, transitions and final rendering are the core production system. Generated images are optional supporting assets—not the animation engine.

## Core implementation

Use `styles/teded-editorial-cutout/STYLE.md`, `style.json` and `demo/index.html` as the authoritative visual and technical reference. The demo establishes the style's Canvas 2D drawing language, articulated cutout characters, seeded paper grain, layered scenery, Bézier motion paths, motivated camera moves and native 16:9/9:16 composition.

Author each scene as deterministic code driven by the scene timestamp. Keep drawing and animation functions reproducible: no `Math.random()` or wall-clock time in frame rendering. Use seeded randomness for texture and variation. Recompose portrait scenes for 9:16; do not crop landscape compositions.

The generic `scene-spec.js` image/shape renderer remains useful for simple asset-compositing tasks and tests, but it is not a substitute for the selected style's full drawing and animation capabilities. Do not force expressive paper-cut scenes into a flat list of rectangles, labels and image plates.

## Optional image-generation path

The Cloudflare Worker `animation-image-generator` calls FLUX.2 Klein 4B and stores generated outputs in the `youtube-animation-assets` R2 bucket. GitHub Actions accesses it through the authenticated worker endpoint. Keep credentials in GitHub Secrets; never put bearer tokens in scene specs, prompts, logs or repository files.

Call this worker only when a concrete shot asset benefits from image generation—for example, a distinctive background painting, a complex prop, or a painterly object that would be disproportionately expensive to draw. Prefer native procedural drawing for elements that need precise timing, articulation, repeatability or exact visual state. Do not generate whole video clips as the default.

## Production stages

1. **Research and script** — record source URLs, factual claims, dates and uncertainty.
2. **Visual beat breakdown** — convert narration into beats, visual metaphors, entities, locations, data and continuity dependencies.
3. **Shot plan** — define duration, framing, action, camera move, caption-safe composition and whether any asset genuinely needs image generation.
4. **Storyboard approval** — approve representative compositions before building a full episode.
5. **Style-native scene authoring** — implement environments, subjects, props, paper texture, camera moves, transitions and animation in the selected Canvas style.
6. **Optional asset generation** — generate only approved supporting assets; reuse recurring environments, objects and characters.
7. **Layer preparation** — separate only elements that need independent movement or depth. Preserve a flattened reference image when generated artwork is used.
8. **Asset validation** — check dimensions, alpha, naming, continuity IDs, file size and visual quality.
9. **Deterministic animation and assembly** — render scene motion and retain the existing Gemini TTS, caption, music, SFX and FFmpeg pipeline.
10. **Creative QA** — review storyboard, contact sheet and full video before human approval.

## Depth and layer contract

Use only the planes needed by the shot. Independently moving foreground, midground, background, subjects, props and effects create actual parallax. A single opaque image does not become a multiplane scene merely because it has a depth value. Procedurally drawn elements can be placed on separate canvas passes/planes; image layers are optional and should be used when they add value.

For generated cut-outs:
- Raster artwork: PNG, sRGB; preferably 2× final display size for camera pushes.
- Vector cut-outs: SVG with a transparent viewBox; avoid embedded external resources and fonts.
- Transparent moving elements: true alpha channel; no fake checkerboard transparency.
- Keep approved source artwork and prepared layers under `assets/visual/` or in R2.
- Stable IDs: `environment.<location>.<layer>.png`, `subject.<entity>.<view>.png`, `prop.<name>.<state>.png`.
- Keep a `manifest.json` beside each asset pack with prompt/version, dimensions, alpha, role and continuity ID.
- Never overwrite an approved asset silently. Version it and update the manifest.

## Cost and reuse controls

- Prefer procedural drawing when it meets the art direction and is cheaper to maintain.
- Generate only assets required by the approved shot plan.
- Reuse the same environment, subject design and props across scenes.
- Camera, timing, caption and animation changes must not trigger artwork regeneration.
- Record image-generation neurons, retries, render time and R2 storage per finished video.
- The $1/day target is a hard budget, not a proven cost. Measure a complete 1–3 minute episode before enabling daily production.
