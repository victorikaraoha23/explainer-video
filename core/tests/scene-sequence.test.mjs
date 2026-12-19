import assert from "node:assert/strict";
import fs from "node:fs";
import { validateSceneSequence } from "../runtime/scene-sequence.js";

const base = JSON.parse(fs.readFileSync(new URL("../../production/visual-system/examples/lighthouse-establishing-shot.json", import.meta.url), "utf8"));
const second = { ...base, id: "lighthouse-storm", duration: 12 };
assert.deepEqual(validateSceneSequence([base, second]), []);
assert.ok(validateSceneSequence([]).some((e) => e.includes("non-empty")));
assert.ok(validateSceneSequence([base, base]).some((e) => e.includes("duplicate")));
assert.ok(validateSceneSequence([{ ...base, duration: 31 }]).some((e) => e.includes("<=30")));
assert.ok(validateSceneSequence([base, { ...second, aspect: "16:9" }]).some((e) => e.includes("aspect")));
assert.ok(validateSceneSequence(Array.from({ length: 7 }, (_, i) => ({ ...base, id: `scene-${i}`, duration: 30 }))).some((e) => e.includes("exceeds 180")));
console.log("[scene-sequence] PASS: sequence shape, scene validation, unique IDs, and duration ceiling");
