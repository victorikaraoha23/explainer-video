# Visual Production Bible — Editorial Cutout

**Status:** Mandatory visual direction for all narrative pilots  
**Target:** 9:16 portrait, 1080×1920, 30 FPS  
**Primary visual language:** Original cinematic editorial cutout illustration, based on the repository's `teded-editorial-cutout` technique. This is a style direction, not a recreation of any specific studio's characters or artwork.

## Non-negotiable visual identity

The film must look like a sequence of carefully art-directed illustrated tableaux brought to life as layered paper theatre. It must not look like a UI demo, slideshow, generic motion graphics, neon dashboard, flat icon animation, or primitive-shape screensaver.

Every shot needs:
- A fully designed environment with foreground, midground and background.
- A clear focal subject and readable silhouette at phone size.
- Expressive, story-specific characters or objects with believable scale and material.
- Fine, slightly irregular ink contours; large intentional pigment shapes; selective secondary cut-shape shading.
- Visible depth from overlap, scale, atmospheric value and parallax.
- Motivated camera framing and a specific visual action.
- A deliberate composition with negative space reserved for captions.

## Art direction

### Illustration treatment
- Hand-painted editorial illustration with cut-paper construction.
- Organic silhouettes and subtle contour irregularity; avoid sterile geometric primitives.
- Matte pigment, restrained paper grain and occasional short paper fibres.
- Use secondary shapes for cheek, clothing, foliage, architecture and cast shadows.
- Grain must be deterministic and stationary in world space; never shimmer per frame.
- Avoid glossy 3D plastic, photorealistic stock imagery, generic vector icons and excessive gradients.

### Palette
Use the selected style's palette as the foundation, adapted per story:
- Sage `#A5AF9D`, olive `#5C6D45`
- Celadon `#86AEA2`, teal `#5FB7A5`
- Peach `#F4AC9C`, terracotta `#D76343`
- Powder blue `#B5DAE3`, indigo `#272849`
- Straw `#DACD7E`, amber `#F3AF45`
- Deep ink `#321F19`

For techno-thriller scenes, retain the pigment/cut-paper treatment and warm/cool contrast. Night scenes may use indigo, muted blue-green and warm window/lamplight. Cyan is an accent, not the entire palette. Do not turn every frame into a black background with glowing outlines.

### Lighting and atmosphere
Lighting is illustrated, not physically rendered: broad warm/cool light shapes, layered shadows, window beams, mist, rain and silhouettes. Every effect must have a source and story purpose.

## Character continuity

Create a character sheet before production. Lock:
- Face shape, skin tone, hair silhouette, age impression and body proportions.
- Wardrobe colors and construction.
- Front, profile and three-quarter views.
- Neutral, curious, worried, startled and relieved expressions.
- Standing, seated, reaching, turning and phone-holding poses.

Do not regenerate the protagonist independently for each shot. Reuse the same approved source artwork and articulated components. Character changes require an explicit continuity update.

## Shot design

A 90-second film is not eight static scenes. Build a sequence of motivated shots:
- Establishing wides to orient the viewer.
- Medium shots for character action and relationships.
- Close-ups for emotional decisions and important objects.
- Detail inserts for story evidence.
- Transitions motivated by movement, shape, light or sound.

Change the focal state roughly every 3–5 seconds, but let important emotional beats breathe. Use camera pushes, pans, tracking and controlled reframing only when they clarify the story. Avoid constant zoom drift.

Each shot must answer:
1. What does the viewer need to understand?
2. What is the dominant visual action?
3. What should the viewer feel?
4. Where should the eye look first?
5. What changes between the first and last frame?

## Motion principles

Animate illustrated assets; do not redraw the entire scene from basic shapes.
- 2.5D multiplane parallax for foreground, character/action plane and distant environment.
- Articulated character rigs for head, torso, arms, hands and selected facial features.
- Object interaction: touch, grip, tilt, bounce, screen illumination and environmental response.
- Secondary motion: hair, clothing, curtains, foliage, rain and loose objects.
- Ease-in/ease-out and anticipation, follow-through, overshoot and settling where appropriate.
- Camera movement must preserve composition and caption-safe space.
- Use Three.js only for selected spatial effects or camera/depth support; the illustration remains the visual source of truth.

No decorative particles, random glitches or camera shake unless the story motivates them.

## Typography and captions

The existing narration, audio, subtitle and caption pipeline is approved and must remain unchanged unless a separate defect is demonstrated. Artwork must be composed around the current caption-safe area. Do not bake duplicate captions into artwork.

In-scene text is rare and must be legible, short and part of the world (for example, a phone notification). Do not use text cards as a substitute for visual storytelling.

## Acceptance gate

Reject a shot if any of these are true:
- It could be mistaken for a generic app explainer or a basic Canvas demo.
- The setting is absent or represented by a flat empty background.
- Characters are inconsistent, static or lack a readable action.
- The visual does not communicate the narration without relying entirely on captions.
- Depth is missing or all elements sit on one plane.
- Composition is cluttered, too sparse, or caption-obstructed.
- Motion is decorative rather than motivated.

Automated readcheck is necessary for technical correctness but cannot approve art direction. Every benchmark requires contact-sheet review and full playback review.
