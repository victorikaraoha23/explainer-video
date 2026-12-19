# Technical Architecture

This repository is a single-style, deterministic animation production system for **Storybook Paper-Cut explainers**. It is not a multi-style template gallery.

## Production architecture

```text
Research + claim ledger
       ↓
Narration script
       ↓
Timed narration / caption alignment
       ↓
Beat sheet
       ↓
Director shot specifications
       ↓
Asset manifest + selective image generation
       ↓
Storyboard / animatic review gate
       ↓
Deterministic Canvas 2D / layered 2.5D animation
       ↓
Gemini narration + aligned captions + Foley / BGM
       ↓
FFmpeg mastering and MP4 render
       ↓
Automated QA + human visual review
       ↓
Approved video artifact
```

The pre-production artifacts are first-class inputs. The renderer must execute the approved shot plan; it must not invent compositions or narrative structure.

## Visual implementation

- Primary renderer: native Canvas 2D paper-cut artwork and articulated character/prop rigs.
- Depth: layered foreground, midground, and background planes with controlled parallax.
- Motion: deterministic time-based functions, Bézier paths, easing, anticipation, follow-through, and settled holds.
- Generated images: optional isolated reusable assets/layers only. Never use generated full-frame images as a replacement for animated scenes.
- Existing reference implementation: `styles/teded-editorial-cutout/`.
- Main production pilot: `pilots/hidden-economics/`.

## Existing infrastructure

Preserve the current production path unless a measured problem requires change:
- GitHub Actions orchestrates the pilot workflow and tests.
- Cloudflare Worker `animation-image-generator` provides authenticated image generation and R2 asset storage.
- Gemini handles narration/TTS where configured.
- Caption alignment and audio mastering remain in `core/audio/`.
- FFmpeg produces the final H.264 MP4 and audio master.

Do not move rendering infrastructure or introduce new hosting services as part of a directing/documentation change.

## Deterministic time contract

Every animated state must be a pure function of the requested time. Avoid `Date.now()`, unseeded `Math.random()`, network calls during frame rendering, and state that depends on the order frames are requested. Use seeded randomness for stable texture and variation.

A frame requested at time `t` must be visually identical whether the renderer reached it sequentially or sought directly.

## Quality gates

1. Script and factual evidence approved.
2. Narration timed and captions aligned.
3. Shot list and asset manifest complete.
4. Storyboard/animatic visually reviewed.
5. Automated scene/readability/runtime tests pass.
6. Final contact sheet and full video manually reviewed.
7. Final audio/video contract passes.

A passing test suite verifies technical correctness, not editorial quality. Visual review is mandatory.
