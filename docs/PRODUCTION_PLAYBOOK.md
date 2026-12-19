# Production Playbook — Storybook Paper-Cut Explainers

This is the source of truth for every video made with this repository. The process is intentionally repeatable. The renderer is an execution engine; it is not the director. Production quality is determined upstream by research, writing, shot design, asset decisions, and visual review.

## 1. Fixed channel identity

**Format:** Storybook Paper-Cut Animation.

**Subject territory:** hidden economics of everyday life — business, money, technology, markets, consumer psychology, and the systems behind familiar experiences.

**Visual grammar**
- Tactile layered paper illustration, cut-paper silhouettes, subtle pigment variation and restrained paper grain.
- Expressive, articulated human characters with consistent anatomy and recognizable wardrobe.
- Carefully layered environments with foreground, midground, and background planes.
- Warm sage, teal, peach, terracotta, cream, muted yellow, and indigo palette. Use contrast to guide attention, not decoration.
- Clear physical staging, motivated camera moves, readable gestures, and deliberate holds.
- Depth comes from scale, overlap, parallax, atmospheric separation, and light/shadow—not random floating cards.
- Typography is editorial support. It must not replace the visual action.

**Not allowed:** switching to stickman, flat infographic, generic vector, 3D product-demo, dark dashboard, photorealistic AI video, or any other style. A scene may use a diagram or data visualization only when it is drawn as an integrated paper-cut object in the same world.

## 2. Production pipeline

The order is mandatory. Do not skip gates to save time.

### Gate A — Topic and evidence
1. State the central question in one sentence.
2. Identify the viewer promise: what will they understand by the end?
3. Research factual claims using reliable primary sources where possible.
4. Create a claim ledger: claim, evidence/source, confidence, caveat, and intended narration beat.
5. Reject unsupported causal claims and oversimplifications. Distinguish correlation, mechanism, and proven effect.
6. Choose one central explanatory mechanism. Do not cram several unrelated ideas into one short video.

**Deliverable:** research brief + claim ledger.

### Gate B — Script
Write for spoken delivery, not as an article.
- Start with a visual contradiction, surprising consequence, or concrete question. No greeting or channel intro.
- Establish the viewer's mental model before adding nuance.
- Each sentence must either advance the explanation, create curiosity, or resolve a question.
- Use concrete nouns and active verbs. Avoid filler, repeated claims, vague transitions, and unsupported superlatives.
- Build a satisfying causal chain: setup → mechanism → consequence → nuance/payoff.
- End with a useful reframing or memorable observation, not a generic subscribe plea.
- Read the script aloud and remove awkward phrasing.
- Time the actual narration. Never assign shot timings from rough word-count estimates alone.

**Deliverable:** locked narration script, source notes, estimated runtime. Script changes after timing require retiming all dependent shots.

### Gate C — Timed beat sheet
Break narration into visual beats. A beat is a meaningful change in the viewer's understanding, not an arbitrary scene boundary.
For each beat record:
- exact narration words;
- start/end time based on aligned narration;
- one takeaway;
- the visual metaphor or physical event that communicates it;
- emotional intent and attention target;
- whether the beat continues an existing action or starts a new one.

A 30-second pilot will commonly need 6–9 shots, but shot count follows the story. Do not force a fixed number. A new shot is justified by a new visual idea, scale, point of view, or meaningful action—not merely because a timer reached four seconds.

**Deliverable:** timed beat sheet.

### Gate D — Directed shot list
Use [SHOT_SPEC_TEMPLATE.md](SHOT_SPEC_TEMPLATE.md) for every shot. Each shot must specify:
- story purpose and exact narration/caption timing;
- shot size and camera angle;
- composition and subject screen coordinates/relative placement;
- character blocking, pose, expression, gaze, and screen direction;
- prop inventory, contact points, and object interactions;
- environment layout and depth planes;
- action broken into timed phases with start/end states;
- camera move, focus target, speed/easing, and motivation;
- transition in and out;
- sound effects and music cue;
- caption safe area and visual hierarchy;
- continuity constraints and references to established assets.

**Direction quality test:** describe the shot so clearly that a competent animator could stage it without inventing the important creative decisions. “Person walks through store” is not direction. Specify where they enter, path, speed, what they look at, what their hands do, how the cart responds, what the camera tracks, and what changes by the end.

### Gate E — Asset manifest and image-model decisions
Make an asset manifest before generation or rendering. Every asset has an ID, purpose, source, reuse policy, dimensions/aspect, style notes, character/prop continuity notes, and destination layer.

Use this decision order:
1. **Procedural drawing** for geometry, shelves, architecture, simple props, text, diagrams, UI-like labels, particles, and objects that need exact motion or many variations.
2. **Reusable rig / vector cutout** for recurring characters, limbs, faces, carts, vehicles, and props requiring articulated motion or precise contact.
3. **Image generation** only when a specific asset materially benefits from painterly detail or would take disproportionate time to draw. Generate an isolated, reusable subject or environment layer with a clear transparent/clean separation where supported. Do not generate every frame.
4. **Existing asset reuse** when it matches the established style and continuity. Never silently substitute an inconsistent asset.

Image generation request must specify: asset ID, exact subject, pose, camera/perspective, composition, palette, texture, lighting, background treatment, crop/safe margins, exclusions (especially text/logos), and how it will be animated. Generate variants only when the design decision is unresolved and the budget permits.

**Do not invoke an image model** for a simple shape, a label, a chart, a repeated background, or an object whose correctness depends on precise geometry/contact. Do not invoke it just because a shot exists.

Generated imagery must remain an asset in the scene graph. It must not become a complete static scene or replace character animation.

**Deliverable:** approved asset manifest and generation queue with cost estimate.

### Gate F — Storyboard / animatic
Build a low-cost storyboard or rough animatic from the shot specs before full-quality rendering.
- Review every shot at its key pose and every transition.
- Review the full sequence in order with narration scratch track.
- Confirm that the story reads without relying on captions.
- Confirm subject scale, eyelines, screen direction, spatial geography, and visual continuity.
- Confirm no shot is just a static poster with text.
- Confirm camera movement reveals information and does not drift aimlessly.
- Confirm the viewer can identify the main action within roughly one second.
- Check portrait composition as a native layout; do not rely on cropping a landscape frame.

**Hard stop:** do not begin final rendering until storyboard/animatic review is approved. Fix the plan before adding renderer complexity.

### Gate G — Animation and render
The renderer executes the approved plan. It should not invent story beats or redesign compositions.
- Animate characters with articulated joints, anticipation, clear action, follow-through, and settled holds.
- Use Bézier paths and easing for purposeful movement.
- Maintain layered parallax with coherent depth and camera perspective.
- Animate contact: hands grasp objects, feet meet the floor, carts roll on wheels, props respond to forces.
- Avoid disconnected floating props, sliding feet, teleporting characters, unmotivated zooms, and inconsistent scale.
- Use deterministic time-based animation. A frame must render identically when sought directly.
- Keep existing narration, caption alignment, audio mix, and mastering stages.

**Deliverable:** final video, caption file, audio master, contact sheet, render metadata.

### Gate H — Visual QA and release
Review actual rendered video, not only source or test output.
1. Inspect a contact sheet containing every shot's key frames.
2. Watch the full video at normal speed with audio.
3. Inspect action-critical frames and transitions frame-by-frame.
4. Run technical tests, readcheck, duration/resolution/fps/audio checks.
5. Record issues by severity: blocker, major, minor.
6. Fix blockers and major issues; rerender and repeat review.
7. Confirm the final asset is within the daily budget.

**Reject the render if:** an action is unclear, characters/props disconnect, scale jumps without motivation, a key object floats, scene geography breaks, captions cover the action, the video feels like a slideshow, or the visual style drifts.

## 3. Continuity bible

Create and maintain a project continuity file for each recurring series:
- character IDs, body proportions, face construction, wardrobe, palette, accessories, default poses, and permitted expressions;
- prop IDs, dimensions, materials, grip/contact points, and motion behavior;
- location layout, perspective rules, recurring set dressing, and palette;
- screen-direction conventions and camera language;
- approved generated asset references and exact asset versions.

Never regenerate a recurring character from scratch for each shot. Reuse the same rig or reference-controlled asset. When an intentional change occurs, document it.

## 4. Shot density and pacing

- Change the visual idea when the explanation changes; avoid arbitrary cuts.
- Use wide shots to establish geography, medium shots for interaction, close-ups for meaningful detail, and inserts for evidence or mechanisms.
- Hold long enough for the viewer to read the action. Do not cut away immediately after a reveal.
- Avoid filling every second with movement. Contrast active movement with composed holds.
- Narration, action, and camera should reinforce the same point. If they compete, simplify.
- Captions should be concise, synchronized, and secondary to the visual storytelling.

## 5. Budget discipline

The production target is one video per day with a hard target of approximately $1/day. Prefer deterministic procedural rendering and reusable assets. Image generation calls must be planned, justified, and counted before execution. Do not spend budget generating decorative alternatives. Reuse character rigs, props, textures, and environment modules across videos where the story allows.

## 6. Reusable production folder

Each video should have a self-contained planning and output folder:

```text
production/<video-id>/
  research.md
  claim-ledger.md
  script.md
  beat-sheet.json
  shot-list.json
  asset-manifest.json
  continuity.md
  storyboard/
  animatic/
  render/
  qa/
```

Keep planning artifacts versioned with the source. A later agent should be able to understand why each shot, asset, and model call exists without relying on chat history.

## 7. Definition of done

A video is done only when:
- every factual claim is supported or qualified;
- narration is timed and aligned;
- every shot has complete direction;
- assets are manifested and continuity-safe;
- storyboard/animatic was reviewed before final render;
- the rendered video tells the story without depending on text;
- actual footage and audio passed human visual review;
- technical QA passes;
- spend and output artifacts are recorded.
