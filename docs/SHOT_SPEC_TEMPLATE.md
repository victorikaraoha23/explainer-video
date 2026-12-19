# Shot Specification Template

Use one object per shot. This is a planning contract, not renderer code. Keep the specification human-readable and precise. The production playbook defines how to fill it.

```json
{
  "project_id": "example-video",
  "style": "storybook-paper-cut",
  "fps": 30,
  "aspect_ratio": "9:16",
  "shots": [
    {
      "id": "S01",
      "beat_id": "B01",
      "purpose": "Show the surprising physical fact that creates the viewer's question.",
      "narration": {
        "text": "Exact spoken words for this shot.",
        "start": 0.0,
        "end": 3.8
      },
      "shot": {
        "type": "wide",
        "angle": "eye-level, slight three-quarter view",
        "composition": "Describe the complete frame and visual hierarchy.",
        "focal_subject": "shopper",
        "subject_position": {"x": 0.52, "y": 0.56, "scale": 0.72},
        "headroom": "clear space above head for camera movement",
        "screen_direction": "moves left-to-right"
      },
      "environment": {
        "location": "supermarket aisle",
        "foreground": ["near shelf edge"],
        "midground": ["shopper", "cart"],
        "background": ["receding shelves", "far aisle"],
        "depth_notes": "Near shelf moves fastest during camera track; far shelves move least.",
        "lighting": "warm overhead pools with soft paper shadows"
      },
      "characters": [
        {
          "id": "shopper-main",
          "blocking": "Enters from frame-left and stops beside the near shelf.",
          "pose_start": "three-quarter walk, right foot forward",
          "pose_end": "weight settled, torso turned toward milk",
          "expression": "curious, focused",
          "gaze": "milk carton on the middle shelf",
          "action": "walks, notices the carton, reaches with right hand"
        }
      ],
      "props": [
        {
          "id": "cart-main",
          "state_start": "rolling beside shopper",
          "interaction": "wheels rotate; handle remains aligned to both hands",
          "state_end": "stops beside shopper",
          "contact_constraints": ["hands remain attached to handle", "wheels touch floor"]
        }
      ],
      "action_timeline": [
        {"start": 0.0, "end": 0.7, "phase": "establish", "action": "camera reveals aisle depth"},
        {"start": 0.7, "end": 2.5, "phase": "action", "action": "shopper advances; cart rolls in contact"},
        {"start": 2.5, "end": 3.8, "phase": "reveal_hold", "action": "shopper notices milk and settles"}
      ],
      "camera": {
        "move": "slow motivated dolly-in",
        "start": "wide aisle view",
        "end": "medium-wide on shopper and shelf",
        "focus_target": "shopper's gaze and milk carton",
        "easing": "ease-out",
        "motivation": "draw attention to the item that redirects the shopper"
      },
      "transition": {
        "in": "cut from previous shot on narration beat",
        "out": "match-action cut following shopper's reach"
      },
      "sound": {
        "foley": [{"time": 2.6, "cue": "soft paper rustle"}],
        "music": "restrained warm underscore; no competing accent"
      },
      "captions": {
        "text": "Optional concise caption, not a duplicate paragraph.",
        "start": 0.1,
        "end": 3.6,
        "safe_area": "lower third, clear of hands and cart interaction",
        "priority": "secondary"
      },
      "continuity": {
        "character_refs": ["continuity/shopper-main"],
        "asset_refs": ["cart-main", "milk-carton"],
        "screen_direction": "left-to-right",
        "match_from_previous": "cart remains on shopper's right",
        "match_to_next": "shopper's right hand remains extended"
      },
      "asset_decisions": [
        {
          "asset_id": "milk-carton",
          "method": "procedural",
          "reason": "simple geometric prop requiring exact hand contact",
          "image_model": false
        }
      ],
      "qa_checks": [
        "shopper and cart share a believable ground plane",
        "hand visibly contacts the milk carton",
        "milk remains the focal object",
        "caption does not cover the reach"
      ]
    }
  ]
}
```

## Required review questions for every shot
- What single idea does this shot communicate?
- What should the viewer look at first, second, and third?
- Can the action be understood without text?
- Are character scale, pose, gaze, contact, and screen direction explicit?
- Are foreground, midground, and background distinct?
- Is the camera move motivated by information?
- Does the transition preserve or intentionally change spatial continuity?
- Is every image-model call justified by an asset-level need?
- What exact visual defect would cause this shot to be rejected?
