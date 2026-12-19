import assert from "node:assert/strict";
import fs from "node:fs";
import { validateSceneSpec, evaluateBehavior, getDepthTransform } from "../runtime/scene-spec.js";

const spec = JSON.parse(fs.readFileSync(new URL("../../production/visual-system/examples/lighthouse-establishing-shot.json", import.meta.url), "utf8"));
assert.deepEqual(validateSceneSpec(spec), [], "the committed example must satisfy the runtime contract");

const economicsSpecs = ["supermarket-essentials", "supermarket-route", "supermarket-basket"].map((id) =>
  JSON.parse(fs.readFileSync(new URL(`../../production/visual-system/examples/${id}.json`, import.meta.url), "utf8"))
);
for (const scene of economicsSpecs) {
  assert.deepEqual(validateSceneSpec(scene), [], `economics scene ${scene.id} must satisfy the runtime contract`);
  assert.equal(scene.styleId, "vikara-economics-editorial");
  assert.ok(scene.layers.length >= 1 && scene.graphics.length > 0);
}

const routeScene = economicsSpecs.find((scene) => scene.id === "supermarket-route");
const foregroundPlane = routeScene.layers.find((layer) => layer.id === "foreground-shelf-endcaps");
assert.ok(foregroundPlane, "supermarket route must include a separate foreground plane");
assert.ok(foregroundPlane.depth > routeScene.layers[0].depth, "foreground must composite in front of the environment");
assert.ok(foregroundPlane.parallax > 1, "foreground plane must move at a distinct parallax rate");
const foregroundSvg = fs.readFileSync(new URL("../../assets/visual/hidden-economics/supermarket-route-foreground.svg", import.meta.url), "utf8");
assert.match(foregroundSvg, /<svg[^>]+viewBox="0 0 1080 1920"/, "foreground SVG must match the scene canvas");
assert.match(foregroundSvg, /<linearGradient/, "foreground SVG must contain editable vector shading");
assert.doesNotMatch(foregroundSvg, /<image\\b|(?:href|xlink:href)=/, "foreground SVG must not depend on external images or network resources");

const graphicBase = { schemaVersion: 1, id: "graphic-test", styleId: "vikara-economics-editorial", aspect: "9:16", duration: 8,
  background: "#F4EBDD", camera: { from: { x: 0, y: 0, zoom: 1 }, to: { x: 0, y: 0, zoom: 1 } } };
const graphicSpec = { ...graphicBase, graphics: [
  { id: "text-one", type: "text", x: 540, y: 200, depth: 0.9, text: "A title", size: 64, color: "#292521" },
  { id: "rect-one", type: "rect", x: 540, y: 500, depth: 0.5, width: 300, height: 160, fill: "#D76343" },
  { id: "circle-one", type: "circle", x: 540, y: 800, depth: 0.5, radius: 80, fill: "#F3AF45" },
  { id: "line-one", type: "line", x: 540, y: 1000, depth: 0.5, points: [[-100, 0], [100, 0]], stroke: "#292521" },
  { id: "polygon-one", type: "polygon", x: 540, y: 1200, depth: 0.5, points: [[0, -80], [80, 80], [-80, 80]], fill: "#86AEA2" }
] };
assert.deepEqual(validateSceneSpec(graphicSpec), [], "all supported graphic primitives must validate");
assert.ok(validateSceneSpec({ ...graphicSpec, graphics: [{ ...graphicSpec.graphics[0], text: "x".repeat(161) }] }).some((e) => e.includes("1–160")));
assert.ok(validateSceneSpec({ ...graphicSpec, graphics: [{ ...graphicSpec.graphics[1], fill: "url(https://invalid)" }] }).some((e) => e.includes("hex color")));
assert.ok(validateSceneSpec({ ...graphicSpec, graphics: [{ ...graphicSpec.graphics[3], points: [[0, 0]] }] }).some((e) => e.includes("invalid line points")));
assert.ok(validateSceneSpec({ ...graphicSpec, graphics: [{ ...graphicSpec.graphics[1], lineWidth: 0 }] }).some((e) => e.includes("lineWidth")));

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

assert.equal(evaluateBehavior({ type: "drift", start: 0, end: 4, amplitude: 20 }, 0), 0);
assert.equal(evaluateBehavior({ type: "drift", start: 0, end: 4, amplitude: 20 }, 4), 20);
assert.equal(evaluateBehavior({ type: "drift", start: 0, end: 4, amplitude: 20 }, 5), 20, "drift must not snap back after its motion window");
assert.equal(evaluateBehavior({ type: "moveX", start: 0, end: 4, from: -100, to: 100 }, 0), -100);
assert.equal(evaluateBehavior({ type: "moveX", start: 0, end: 4, from: -100, to: 100 }, 4), 100);
assert.equal(evaluateBehavior({ type: "rotate", start: 1, end: 3, from: 0.2, to: 1.2 }, 0), 0.2);
assert.equal(evaluateBehavior({ type: "rotate", start: 1, end: 3, from: 0.2, to: 1.2 }, 4), 1.2);
assert.equal(evaluateBehavior({ type: "draw", start: 0, end: 4 }, 0), 0);
assert.equal(evaluateBehavior({ type: "draw", start: 0, end: 4 }, 4), 1);
const pathMotion = { type: "path", start: 1, end: 5, points: [[0, 0], [100, 0], [100, 100]], easing: "linear", orient: true };
assert.equal(evaluateBehavior(pathMotion, 0), 0, "path motion must remain at its origin before its start");
assert.equal(evaluateBehavior(pathMotion, 3), 0.5, "path motion must expose deterministic normalized progress");
assert.equal(evaluateBehavior(pathMotion, 6), 1, "path motion must finish at its final waypoint");
assert.ok(validateSceneSpec({ ...spec, layers: [{ ...spec.layers[0], asset: "assets/foreground-object.webp", behavior: [pathMotion] }] }).length === 0, "WebP layers and path motion must validate");
assert.ok(validateSceneSpec({ ...spec, layers: [{ ...spec.layers[0], asset: "assets/foreground-plane.svg" }] }).length === 0, "transparent SVG planes must validate");
assert.ok(validateSceneSpec({ ...spec, layers: [{ ...spec.layers[0], behavior: [{ ...pathMotion, points: [[0, 0]] }] }] }).some((e) => e.includes("path requires")), "invalid paths must be rejected");

assert.ok(validateSceneSpec({ ...graphicSpec, graphics: [{ ...graphicSpec.graphics[0], parallax: 1.5 }] }).length === 0, "graphic parallax must validate");
assert.ok(validateSceneSpec({ ...graphicSpec, graphics: [{ ...graphicSpec.graphics[0], parallax: 2.1 }] }).some((e) => e.includes("parallax")));
assert.ok(validateSceneSpec({ ...graphicSpec, graphics: [{ ...graphicSpec.graphics[0], behavior: [{ type: "moveX", start: 0, end: 4, from: 0, to: 20 }] }] }).length === 0);
assert.ok(validateSceneSpec({ ...graphicSpec, graphics: [{ ...graphicSpec.graphics[0], behavior: [{ type: "moveX", start: 0, end: 4, from: 0 }] }] }).some((e) => e.includes("finite from/to")));
assert.ok(Math.abs(evaluateBehavior({ type: "fade", start: 0, end: 2, from: 0, to: 1 }, 1) - 0.5) < 0.001);
const backgroundDepth = getDepthTransform(0.08, { x: 100, y: -50, zoom: 1.1 });
const foregroundDepth = getDepthTransform(0.98, { x: 100, y: -50, zoom: 1.1 });
assert.ok(backgroundDepth.x > foregroundDepth.x, "foreground layers should exhibit stronger camera parallax");
assert.ok(backgroundDepth.scale < 1 && foregroundDepth.scale > 1, "camera zoom should separate near and far planes");
const reducedParallax = getDepthTransform(0.08, { x: 100, y: 0, zoom: 1 }, 0.25);
assert.ok(Math.abs(reducedParallax.x) < Math.abs(backgroundDepth.x), "per-layer parallax multiplier must reduce camera travel");
assert.ok(validateSceneSpec({ ...spec, layers: [{ ...spec.layers[0], role: "subject", parallax: 1.5 }] }).length === 0, "semantic roles and bounded parallax must validate");
assert.ok(validateSceneSpec({ ...spec, layers: [{ ...spec.layers[0], role: "unknown" }] }).some((e) => e.includes("unsupported layer role")));
assert.ok(validateSceneSpec({ ...spec, layers: [{ ...spec.layers[0], parallax: 2.1 }] }).some((e) => e.includes("parallax")));
assert.deepEqual(getDepthTransform(0.5, { x: 0, y: 0, zoom: 1 }), { x: 0, y: 0, scale: 1 });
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
