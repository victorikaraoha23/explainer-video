---
name: explainer-video
description: >-
  Produce evidence-backed YouTube explainers in one consistent Storybook Paper-Cut Animation style.
  Use the mandatory production workflow: research, script, timed beats, detailed shot direction,
  asset manifest, storyboard/animatic review, deterministic animation, and visual QA.
---

# Storybook Paper-Cut Explainer Production

This skill produces one channel format: **Storybook Paper-Cut Animation**. Do not browse or select alternate styles. Do not jump directly from a topic to renderer code.

## Required reading

Read these repository documents before starting:
- `docs/PRODUCTION_PLAYBOOK.md` — mandatory end-to-end process.
- `docs/SHOT_SPEC_TEMPLATE.md` — shot-level direction contract.
- `styles/teded-editorial-cutout/STYLE.md` — visual reference.
- `docs/ARCHITECTURE.md` — technical architecture and infrastructure.

## Workflow (all gates required)

1. **Research:** establish the central question, viewer promise, evidence, claim ledger, and caveats.
2. **Script:** write concise spoken narration with a strong visual hook and causal explanation. Verify claims and read it aloud.
3. **Timing:** generate/align narration and captions. Use actual word/audio timings, not estimated sentence lengths.
4. **Beat sheet:** divide the narration into meaningful explanatory beats.
5. **Shot direction:** specify every shot using the complete schema. Include composition, camera, blocking, character pose/expression/gaze, prop interaction/contact, environment depth, action phases, transitions, captions, sound, and continuity.
6. **Asset manifest:** decide procedural vs reusable rig vs image generation for each asset. Justify every image-model call and estimate its cost.
7. **Storyboard/animatic:** render low-cost keyframes and review the sequence with scratch narration. Do not proceed until the plan is visually approved.
8. **Animation:** implement only what the approved direction requires. Use deterministic Canvas 2D and layered parallax as the default.
9. **QA:** run automated tests, inspect key frames/contact sheet, watch the full video with audio, fix defects, and repeat.

## Image model decision policy

Image generation is not the default. Prefer procedural drawing for simple geometry, exact props, labels, diagrams, and objects requiring precise motion/contact. Prefer reusable articulated rigs for recurring characters and moving props. Generate isolated reusable assets only when painterly detail materially improves the result. Never generate a complete scene for use as a static video frame, and never regenerate a recurring character without continuity references.

## Renderer contract

- The renderer executes the approved shot specification. It must not invent story, blocking, composition, or camera decisions.
- Animation is deterministic and seekable from time.
- Character and prop contact must be physically legible.
- Foreground, midground, and background must have intentional depth.
- Camera movement must be motivated by a story reveal.
- A successful workflow run is not visual approval.

## Release gate

Do not deliver or schedule a video until script evidence, shot direction, asset continuity, storyboard review, rendered footage, audio, and technical QA all pass. Follow the daily spend target in the production playbook.
