# Storybook Paper-Cut Explainer Video System

A focused production system for a YouTube channel about the hidden economics of everyday life: business, money, technology, markets, and consumer psychology.

**One channel. One visual identity. One repeatable production pipeline.**

The signature style is **Storybook Paper-Cut Animation**: expressive articulated characters, layered paper environments, tactile pigment and grain, controlled parallax, motivated camera movement, and clear physical storytelling.

## Start here

Before producing or changing a video, read these documents in order:

1. [Production Playbook](docs/PRODUCTION_PLAYBOOK.md) — the mandatory workflow from research through final QA.
2. [Shot Specification Template](docs/SHOT_SPEC_TEMPLATE.md) — the required detail for every shot.
3. [Style Reference](styles/teded-editorial-cutout/STYLE.md) — palette, art direction, and existing demo.
4. [Architecture](docs/ARCHITECTURE.md) — renderer, audio, infrastructure, and quality gates.
5. [Agent Guide](AGENTS.md) — non-negotiable repository rules.

## Non-negotiable production rule

Do not turn a rough script directly into animation code. Every video must have a supported script, timed beat sheet, detailed shot list, asset manifest, continuity notes, and reviewed storyboard/animatic before final rendering.

The animation engine executes the direction. It does not compensate for missing direction.

## Visual identity

- Paper-cut illustration with tactile texture and subtle pigment variation.
- Warm sage, teal, peach, terracotta, cream, muted yellow, and indigo palette.
- Consistent character rigs and reusable props.
- Distinct foreground, midground, and background planes.
- Motivated camera moves, expressive gestures, physical contact, and readable action.
- Typography supports the story; it never substitutes for the story.

Alternate styles and style selectors have intentionally been removed. This repository is not a general-purpose animation-style catalog.

## Production infrastructure

The existing pipeline uses GitHub Actions, the Cloudflare image-generation Worker/R2 bucket, deterministic Canvas 2D rendering, Gemini narration, caption alignment, and FFmpeg audio/video mastering. Keep this infrastructure stable unless there is a demonstrated reason to change it.

The daily target is one video with approximately $1/day maximum spend. Procedural animation and reusable assets are the default; image-model calls must be selective, justified, and budgeted.

## Repository map

- `docs/PRODUCTION_PLAYBOOK.md` — full production method.
- `docs/SHOT_SPEC_TEMPLATE.md` — shot-level direction contract.
- `styles/teded-editorial-cutout/` — canonical visual reference.
- `pilots/hidden-economics/` — current channel pilot.
- `core/runtime/` — deterministic animation runtime.
- `core/audio/` — narration, caption alignment, sound, and mastering.
- `.github/workflows/` — automated production and QA.

## Local development

```bash
npm install
npm test
```

Use the existing pilot workflow and follow the production playbook before creating a new video. Do not merge changes to `main` without explicit approval.
