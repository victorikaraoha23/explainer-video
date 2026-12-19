# Vikara Visual Production Bible — Hidden Economics

**Status:** Locked creative direction for all channel pilots  
**Format:** Vertical 9:16, 1080×1920, 30 FPS  
**Signature style:** `teded-editorial-cutout` — Storybook Paper-Cut Animation  
**Initial pilot:** 30 seconds for pipeline verification; target episodes are 1–3 minutes after the visual and cost gates pass.  
**Channel premise:** Explain the hidden economics of everyday life — business models, money, technology, consumer psychology and the systems shaping ordinary decisions.

## Creative identity

Create original cinematic editorial explainer videos in the selected TED-Ed-inspired paper-cut illustration style. The core animation system is the deterministic 2D Canvas renderer and the style's procedural drawing/animation techniques. The style demo is the visual and technical reference.

Image generation is optional supporting infrastructure. Call it only when a specific shot benefits from a generated prop, background plate, or illustrated asset that is difficult or inefficient to draw procedurally. Generated images do not replace scene composition, animation, camera direction, object motion, transitions, or rendering.

The film should feel like a premium illustrated editorial story, not a generic AI slideshow, talking-head substitute, dashboard, icon pack or sequence of disconnected text cards.

### Visual hierarchy

1. **Story illustration:** the setting, person, product or system that makes the idea tangible.
2. **Explanatory graphics:** restrained diagrams, maps, charts and labels that clarify the mechanism.
3. **Typography:** short labels, numbers and emphasis; never a substitute for the story.
4. **Motion:** motivated camera movement, parallax, object action, reveals and transitions with a clear narrative purpose.

Do not force a character into every shot. A supermarket aisle, a receipt, a phone, a delivery network or a moving price tag can be the protagonist.

## Art direction

### Illustration treatment
- Storybook paper-cut shapes with matte pigment, fine irregular ink contours and restrained paper grain.
- Layered foreground, midground and background; visible depth through overlap, scale, value and parallax.
- Selective secondary cut-shape shading and tactile surface detail.
- Objects should have recognizable silhouettes and deliberate proportions.
- Preserve the signature palette and visual grammar of `styles/teded-editorial-cutout/STYLE.md` and its demo.
- Any generated artwork must be composed for the exact shot and leave negative space for captions and overlays.
- Keep artwork free of baked-in text, labels, logos and numerical claims. Add those deterministically in the renderer.
- Avoid generic stock-photo collages, glossy plastic 3D, default AI-video morphing, neon dashboard aesthetics and decorative particles.

### Palette
Use a consistent warm editorial palette:
- Warm paper #F4EBDD
- Ink #292521
- Deep indigo #272849
- Sage #A5AF9D
- Celadon #86AEA2
- Muted teal #4E8981
- Terracotta #D76343
- Peach #F4AC9C
- Amber #F3AF45
- Straw #DACD7E

Use warm paper and ink as the base. Use terracotta and amber to highlight friction, cost, incentives or the key reveal. Teal and sage support neutral systems. Avoid using every accent in every frame.

### Lighting and atmosphere
Use illustrated light, broad pigment shapes, atmospheric value and intentional shadows. Light should support the story and maintain readable contrast on a phone screen.

## Motion language

- The style's Canvas 2D drawing and deterministic animation are the primary scene implementation.
- Use meaningful multiplane movement: independently animate foreground, midground, background, subjects and props when the shot calls for depth.
- Use slow, motivated camera pushes, pans and tracking moves; do not add constant zoom drift.
- Animate objects when their movement explains a mechanism: products enter a basket, money flows between parties, a route branches, a price changes.
- Use charts and diagrams for causal explanation, not decoration.
- Reveal information in a deliberate sequence. A graphic should enter when the narration introduces it and leave when it stops being useful.
- Use easing, anticipation, follow-through and settling. Avoid random jitter and arbitrary bounce.
- Full skeletal character rigs are not a first-milestone requirement. Use simple articulated actions only when a character materially improves the explanation.

## Story structure

For a 60–120 second short:
- **0–4s — Hook:** a surprising question, contradiction or concrete visual.
- **4–18s — Setup:** establish the familiar situation and the tension.
- **18–65s — Mechanism:** explain how the system works, one visual beat at a time.
- **65–95s — Reveal:** show the incentive, trade-off or hidden consequence.
- **Final beat — Payoff:** leave one memorable insight, not a generic subscribe request.

For 1–3 minute episodes, expand the mechanism with additional evidence and visual beats; do not pad scenes.

## Factual and visual integrity

- Every factual number, comparison, quote and causal claim must be supported by research recorded with the script.
- Never invent chart values to make a visual more compelling.
- Distinguish measured data from conceptual diagrams. Label illustrative diagrams when a viewer could mistake them for measured data.
- Do not imitate another channel's scripts, artwork, branding, characters or exact visual identity. References guide storytelling and clarity only.

## Production acceptance gate

A pilot is not approved until:
- The hook is understandable with sound off.
- The central mechanism is visually explained, not merely narrated.
- The selected paper-cut style is recognizable throughout the film, not only in a title card or generated background.
- The focal subject is legible at phone size.
- Composition and captions stay inside the safe area.
- Scene transitions preserve visual continuity.
- No chart or statistic is unsupported.
- The full video has been watched, not just checked by automated metrics.
- The actual generation, render and storage costs are recorded.
