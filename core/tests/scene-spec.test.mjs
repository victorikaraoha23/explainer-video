import assert from "node:assert/strict";
import fs from "node:fs";
import { validateSceneSpec, evaluateBehavior } from "../runtime/scene-spec.js";

const spec = JSON.parse(fs.readFileSync(new URL("../../production/visual-system/examples/lighthouse-establishing-shot.json", import.meta.url), "utf8"));
assert.deepEqual(validateSceneSpec(spec), []);
assert.ok(validateSceneSpec({ ...spec, aspect: "16:9" }).some((x) => x.includes("aspect")));
assert.ok(validateSceneSpec({ ...spec, layers: [{ ...spec.layers[0], asset: "../secret.png" }] }).some((x) => x.includes("unsafe")));
assert.equal(evaluateBehavior({ type: "drift", start: 0, end: 4, amplitude: 20 }, 0), -20);
assert.ok(Math.abs(evaluateBehavior({ type: "fade", start: 0, end: 2, from: 0, to: 1 }, 1) - 0.5) < 0.001);
assert.equal(evaluateBehavior({ type: "pulse", start: 0, end: 2, amplitude: 0.1 }, 0), 1);
console.log("[scene-spec] PASS: schema invariants and deterministic behaviours");
