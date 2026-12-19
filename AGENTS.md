# Animation Production Agent Guide

This repository produces one consistent YouTube channel format: **Storybook Paper-Cut Animation**.

Read these documents before planning or changing a production:
1. [Production Playbook](docs/PRODUCTION_PLAYBOOK.md) — mandatory end-to-end directing process.
2. [Shot Specification](docs/SHOT_SPEC_TEMPLATE.md) — required shot-by-shot planning format.
3. [Style reference](styles/teded-editorial-cutout/STYLE.md) — visual language and implementation constraints.
4. [Architecture](docs/ARCHITECTURE.md) — rendering and audio pipeline.

## Non-negotiable rules
- Do not introduce alternate visual styles, templates, or style selectors. The channel has one recognizable visual identity.
- Never jump from a topic or rough script directly to renderer code. Script, timed beats, shot list, asset manifest, and storyboard/animatic must exist first.
- Direct every shot: composition, subject scale, screen position, blocking, action, camera, depth, lighting, transition, sound, and continuity.
- Use generated images selectively as reusable assets or layers, never as a substitute for directed animation or as a full-frame slideshow.
- Prefer deterministic Canvas 2D drawing and reusable articulated rigs for recurring characters and simple props.
- No full render until the animatic and its visual QA pass.
- Rendered frames must be inspected visually. A green CI run is not proof of good direction.
- Preserve the existing GitHub Actions, Cloudflare image worker/R2, Gemini narration, caption alignment, and FFmpeg mastering unless a change is necessary and explicitly justified.
- Keep the active feature branch isolated. Never merge to `main` without explicit user approval.

## Determinism and quality
- All animation must be seekable and deterministic from time; do not use wall-clock time or unseeded randomness.
- Keep character proportions, wardrobe, palette, prop design, and spatial orientation continuous across shots.
- Every shot must communicate one clear visual idea. If the action is not legible in a still frame, redesign it.
- Automated checks validate technical contracts; human visual review validates storytelling, composition, continuity, and taste.
