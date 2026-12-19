import { validateSceneSpec, createSceneRenderer } from "./scene-spec.js";

export function validateSceneSequence(specs, { maxDuration = 180 } = {}) {
  const errors = [];
  if (!Array.isArray(specs) || specs.length === 0) return ["scenes must be a non-empty array"];
  const ids = new Set();
  let totalDuration = 0;
  for (let index = 0; index < specs.length; index++) {
    const spec = specs[index];
    const prefix = `scene[${index}]`;
    for (const error of validateSceneSpec(spec)) errors.push(`${prefix}: ${error}`);
    if (spec && typeof spec.id === "string") {
      if (ids.has(spec.id)) errors.push(`${prefix}: duplicate scene id "${spec.id}"`);
      ids.add(spec.id);
    }
    if (Number.isFinite(spec?.duration) && spec.duration > 0) totalDuration += spec.duration;
  }
  if (totalDuration > maxDuration) errors.push(`total sequence duration exceeds ${maxDuration} seconds`);
  return errors;
}

export function createSceneSequenceRenderer(stage, specs, options = {}) {
  const errors = validateSceneSequence(specs, options);
  if (errors.length) throw new Error("Invalid scene sequence:\n" + errors.join("\n"));

  const scenes = specs.map((spec) => ({
    id: spec.id,
    start: 0,
    end: 0,
    renderer: createSceneRenderer(stage, spec, options),
  }));
  let cursor = 0;
  for (const scene of scenes) {
    scene.start = cursor;
    cursor += scene.renderer.duration;
    scene.end = cursor;
  }

  const ready = Promise.all(scenes.map((scene) => scene.renderer.ready)).then(() => {
    if (typeof options.onReady === "function") options.onReady();
  });

  const draw = (time) => {
    const t = Math.max(0, Math.min(cursor - 0.000001, Number(time) || 0));
    let active = scenes[scenes.length - 1];
    for (const scene of scenes) {
      if (t < scene.end) { active = scene; break; }
    }
    active.renderer.draw(t - active.start);
  };

  return {
    ready,
    draw,
    duration: cursor,
    scenes: scenes.map(({ id, start, end }) => ({ id, start, end })),
  };
}
