# Layered Illustration Asset Pipeline

## Goal

Use generated or commissioned still artwork for visual richness, then animate it deterministically. Do not generate full-motion video as the default and do not attempt to create every visual from primitive Canvas shapes.

This pipeline is provider-neutral. No image-generation API, paid provider, credential or spend is assumed. The first benchmark can use approved manually supplied artwork. A generation provider is integrated only after the visual benchmark and per-minute cost are measured.

## Production stages

1. **Script breakdown** — convert narration into beats, emotional intent, characters, locations, props and visual metaphors.
2. **Shot plan** — specify shot duration, framing, action, camera move, continuity dependencies and caption-safe composition.
3. **Storyboard approval** — create one representative composition per shot. Reject weak or generic compositions before asset production.
4. **Asset creation** — create original illustrated characters, environments and props in the locked art direction.
5. **Layer preparation** — separate artwork into independently movable planes and transparent elements.
6. **Asset validation** — check dimensions, alpha channel, naming, required layers, continuity IDs and file size.
7. **Deterministic animation** — rig and animate assets in the existing browser renderer.
8. **Assembly** — use the existing voice, captions, music, SFX and FFmpeg pipeline without changing it.
9. **Creative QA** — inspect storyboard, contact sheet, full video and continuity before approval.

## Layer contract

A shot's layered scene should contain, where relevant:
- `bg_far`: sky, distant skyline, distant landscape.
- `bg_mid`: buildings, room walls, trees, furniture.
- `bg_near`: window frames, foreground foliage, door edges.
- `character_base`: torso/head base or a flattened approved character if no rig is needed.
- `character_parts/*`: separate head, torso, upper/lower arms, hands, hair and facial elements when articulated motion is needed.
- `props/*`: phone, laptop, lamp, speaker, furniture and story objects.
- `fx/*`: isolated illustrated light, smoke, rain, fog or shadow layers.
- `shadow/*`: soft or cut-shape contact/cast shadows.

Do not split every illustration into dozens of layers by default. Only separate elements that need independent movement, depth or lighting. Preserve a flattened preview for visual comparison.

## File conventions

- Raster artwork: PNG, sRGB, preferably 2× final display size for clean camera pushes.
- Transparent moving elements: true alpha channel; no baked checkerboard or fake transparency.
- Keep source artwork and prepared layers in the repository under `assets/visual/` or in an external object store later.
- Stable IDs: `character.<name>.<view>.<pose>.png`, `environment.<location>.<layer>.png`, `prop.<name>.<state>.png`.
- Keep a `manifest.json` beside each asset pack. Include source, prompt/version or artist notes, dimensions, alpha, intended role and continuity ID.
- Never overwrite an approved asset silently. Version it and update the manifest.

## Manifest example

```json
{
  "schemaVersion": 1,
  "styleId": "teded-editorial-cutout",
  "aspect": "9:16",
  "assets": [
    {
      "id": "environment.bedroom.bg_far",
      "file": "environment/bedroom-bg-far.png",
      "role": "background",
      "layer": "bg_far",
      "width": 2160,
      "height": 3840,
      "alpha": false,
      "continuityId": "bedroom-night-v1"
    },
    {
      "id": "character.teenager.three-quarter.phone",
      "file": "characters/teenager-3q-phone.png",
      "role": "character-part",
      "layer": "character_parts",
      "width": 1600,
      "height": 2400,
      "alpha": true,
      "continuityId": "teenager-v1"
    }
  ]
}
```

## Cost and reuse controls

- Generate only assets that the approved shot plan requires.
- Reuse the same character design, location design and props across shots.
- Cache by asset ID plus source/version metadata.
- Camera, timing, caption and animation changes must not trigger artwork regeneration.
- Keep a per-asset and per-finished-minute cost ledger once a provider is selected.
- Do not assume a $1/day budget is feasible until measured. A benchmark must record asset-generation cost, render time, storage and retry waste.

## Lighthouse benchmark scope

The current benchmark is “The Lighthouse That Forgot the Sea”. The approved storyboard contains five 1008×1792 illustrations stored in private R2 under `benchmarks/lighthouse-that-forgot-the-sea/`.

The first motion test is a 20-second vertical sequence using the first three images. It tests motivated camera movement, a rotating illustrated lighthouse beam, lens illumination/fade, storm rain and the appearance of the shoreline lights. The current images are flattened; this first pass is a motion-compositing test, not a claim of full multiplane 2.5D separation.

Next production gate: inspect the rendered MP4 at full resolution. If the motion test passes, prepare independent foreground, midground, lighthouse/lens and atmospheric layers for the full film. Do not scale to 90 seconds until the motion benchmark passes creative QA.
