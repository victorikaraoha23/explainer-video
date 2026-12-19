import assert from "node:assert/strict";
import fs from "node:fs";
import { validateSceneSpec, evaluateBehavior } from "../runtime/scene-spec.js";

const spec = JSON.parse(fs.readFileSync(new URL("../../production/visual-system/examples/lighthouse-establishing-shot.json", import.meta.url), "utf8"));
assert.deepEqual(validateSceneSpec(spec), [], "the committed example must satisfy the runtime contract");

const invalidCases = [
  [{ ...spec, aspect: "16:9" }, "aspect"],
  [{ ...spec, id: "../escape" }, "identifier"],
  [{ ...spec, background: "url(https://evil.example)" }, "background"],
  [{ ...spec, camera: { ...spec.camera, easing: "run-arbitrary-code" } }, "easing"],
  [{ ...spec, layers: [{ ...spec.layers[0], asset: "../secret.png" }] }, "unsafe"],
  [{ ...spec, layers: [{ ...spec.layers[0], asset: "https://evil.example/a.png" }] }, "unsafe"],
  [{ ...spec, layers: [{ ...spec.layers[0], asset: "assets\\\\secret.png" }] }, "unsafe"],
  [{ ...spec, layers: [{ ...spec.layers[0], opacity: 2 }] }, "opacity"],
  [{ ...spec, layers: [{ ...spec.layers[0], fit: "magic" }] }, "fit"],
  [{ ...spec, layers: [{ ...spec.layers[0], behavior: [{ type: "float", start: 0, end: 9, frequency: 0 }] }] }, "frequency"],
  [{ ...spec, layers: [{ ...spec.layers[0], behavior: [{ type: "fade", start: 0, end: 4, to: 3 }] }] }, "fade"],
  [{ ...spec, effects: [{ type: "grain", start: 0, end: 8 }] }, "effects"],
];
for (const [candidate, expected] of invalidCases) {
  assert.ok(validateSceneSpec(candidate).some((message) => message.includes(expected)), `expected validation error containing "${expected}"`);
}

assert.equal(evaluateBehavior({ type: "drift", start: 0, end: 4, amplitude: 20 }, 0), -20);
assert.ok(Math.abs(evaluateBehavior({ type: "fade", start: 0, end: 2, from: 0, to: 1 }, 1) - 0.5) < 0.001);
assert.equal(evaluateBehavior({ type: "pulse", start: 0, end: 2, amplitude: 0.1 }, 0), 1);
assert.equal(evaluateBehavior({ type: "pulse", start: 1, end: 3, amplitude: 0.1 }, 0.5), 1, "pulse must preserve neutral scale before its start");
assert.equal(evaluateBehavior({ type: "pulse", start: 1, end: 3, amplitude: 0.1 }, 3.5), 1, "pulse must preserve neutral scale after its end");
assert.equal(evaluateBehavior({ type: "fade", start: 1, end: 2 }, 0), 0);
assert.equal(evaluateBehavior({ type: "fade", start: 1, end: 2 }, 3), 1);
assert.equal(evaluateBehavior({ type: "fade", start: 4.5, end: 7, from: 1, to: 0.72 }, 0), 1);
assert.ok(Math.abs(evaluateBehavior({ type: "fade", start: 4.5, end: 7, from: 1, to: 0.72 }, 7) - 0.72) < 0.001);
assert.equal(evaluateBehavior({ type: "fade", start: 1, end: 2, from: 0.25, to: 0.8 }, 0), 0.25);
assert.equal(evaluateBehavior({ type: "fade", start: 1, end: 2, from: 0.25, to: 0.8 }, 3), 0.8);
console.log(`[scene-spec] PASS: valid contract, ${invalidCases.length} rejection cases, and deterministic behaviours`);


// A loaded image is not necessarily decoded and drawable yet. Readiness must wait for decode.
const originalImage = globalThis.Image;
const originalWindow = globalThis.window;
let finishDecode;
class DecodeDelayedImage {
  naturalWidth = 100;
  naturalHeight = 100;
  set src(_value) { queueMicrotask(() => this.onload()); }
  decode() { return new Promise((resolve) => { finishDecode = resolve; }); }
}
globalThis.Image = DecodeDelayedImage;
globalThis.window = { location: { href: "https://example.test/pilots/scene-timeline/" } };
try {
  const { createSceneRenderer } = await import("../runtime/scene-spec.js");
  const renderer = createSceneRenderer({}, spec, { assetBase: "https://example.test/" });
  let ready = false;
  renderer.ready.then(() => { ready = true; });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(ready, false, "renderer readiness must wait for image decoding");
  assert.equal(typeof finishDecode, "function", "image decode should have started");
  finishDecode();
  await renderer.ready;
  assert.equal(ready, true, "renderer becomes ready after image decode");
} finally {
  globalThis.Image = originalImage;
  if (originalWindow === undefined) delete globalThis.window;
  else globalThis.window = originalWindow;
}
