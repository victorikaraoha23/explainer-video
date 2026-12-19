# Layered Illustration and Motion-Graphics Asset Pipeline

## Goal

Use original generated illustrations for visual richness, then animate them deterministically in the existing browser renderer. Use native text, shapes, charts and diagrams for information that must remain exact and editable. Do not generate full-motion video as the default.

## Current generation path

The existing Cloudflare Worker animation-image-generator calls FLUX.2 Klein 4B and stores generated outputs in the youtube-animation-assets R2 bucket. GitHub Actions accesses it through the authenticated worker endpoint. Keep credentials in GitHub Secrets; never put bearer tokens in scene specs, prompts, logs or repository files.

The current image worker is a generation primitive, not a complete asset pipeline. It does not yet perform semantic layer extraction, character consistency approval or cost accounting. Those remain explicit pipeline steps.

## Production stages

1. **Research and script** — record source URLs, factual claims, dates and uncertainty.
2. **Visual beat breakdown** — convert narration into beats, visual metaphors, entities, locations, data and continuity dependencies.
3. **Shot plan** — define duration, framing, action, camera move, caption-safe composition and asset requirements.
4. **Storyboard approval** — approve representative compositions before generating a full asset pack.
5. **Asset generation** — generate only the illustrations required by approved shots; reuse recurring environments, objects and characters.
6. **Layer preparation** — separate only elements that need independent movement or depth. Preserve a flattened reference image.
7. **Asset validation** — check dimensions, alpha, naming, continuity IDs, file size and visual quality.
8. **Deterministic animation** — composite image layers with camera movement, parallax and the scene graphics system.
9. **Assembly** — retain the existing Gemini TTS, caption, music, SFX and FFmpeg pipeline.
10. **Creative QA** — review storyboard, contact sheet and full video before human approval.

## Layer contract

Use only the layers needed by the shot. Each scene-spec image layer may declare a `role` and a `parallax` multiplier (0–2; default 1). Depth remains the back-to-front sort key; role is semantic metadata, not a substitute for depth. Transparent PNG or SVG assets are supported for independently moving cut-outs. SVG is preferred for deterministic, low-cost vector foreground elements; use raster cut-outs for painterly subjects that need organic texture. The renderer composites each layer separately and applies its own camera transform.

- bg_far: sky, distant skyline or landscape.
- bg_mid: room walls, shelves, buildings or furniture.
- bg_near: window frames, foreground objects or aisle edges.
- subject: person, product, vehicle or central object.
- props/*: independently moving props.
- fx/*: isolated illustrated light, smoke, rain or atmosphere.
- shadow/*: contact and cast shadows.

Do not split every illustration into dozens of layers. Only separate elements that need independent movement, depth or lighting. A single opaque environment image is still a flat plate, even when assigned a depth value; do not describe it as a multiplane scene until at least two independently moving image planes with meaningful overlap are present.

## File conventions

- Raster artwork: PNG, sRGB; preferably 2× final display size for camera pushes.
- Vector cut-outs: SVG with a transparent viewBox; avoid embedded external resources and fonts.
- Transparent moving elements: true alpha channel; no fake checkerboard transparency.
- Keep approved source artwork and prepared layers under assets/visual/ or in R2.
- Stable IDs: environment.<location>.<layer>.png, subject.<entity>.<view>.png, prop.<name>.<state>.png.
- Keep a manifest.json beside each asset pack with prompt/version, dimensions, alpha, role and continuity ID.
- Never overwrite an approved asset silently. Version it and update the manifest.

## Cost and reuse controls

- Generate only assets required by the approved shot plan.
- Reuse the same environment, subject design and props across scenes.
- Cache by asset ID plus prompt/version metadata.
- Camera, timing, caption and animation changes must not trigger artwork regeneration.
- Record image-generation neurons, retries, render time and R2 storage per finished video.
- The $1/day target is a hard budget, not a proven cost. Measure a complete 1–3 minute episode before enabling daily production.
