#!/usr/bin/env node
/** Focused regression suite for the single-style Storybook Paper-Cut pipeline. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { clamp, lerp, spring, createRng, noise2D, Easing } from "../runtime/motion.js";
import { CANONICAL_STYLE_ID, loadAllStyles } from "../scripts/build-catalog.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let passed = 0;
function pass(name) { passed++; console.log(`✓ ${name}`); }

assert.equal(clamp(1.5, 0, 1), 1);
assert.equal(lerp(10, 20, 0.5), 15);
assert.ok(Math.abs(spring(4) - 1) < 0.002);
assert.equal(Easing.easeOutExpo(1), 1);
const a = createRng("paper-cut"), b = createRng("paper-cut");
for (let i = 0; i < 30; i++) assert.equal(a(), b());
assert.equal(noise2D(1.2, 4.5, 9), noise2D(1.2, 4.5, 9));
pass("deterministic motion primitives");

const styles = loadAllStyles();
assert.equal(styles.length, 1, "Only one canonical visual style may exist");
assert.equal(styles[0].id, CANONICAL_STYLE_ID);
for (const rel of ["STYLE.md", "style.json", "demo/index.html"]) assert.ok(fs.existsSync(path.join(ROOT, "styles", CANONICAL_STYLE_ID, rel)));
const styleDemo = fs.readFileSync(path.join(ROOT, "styles", CANONICAL_STYLE_ID, "demo/index.html"), "utf8");
assert.doesNotMatch(styleDemo, /Math\.random\s*\(|Date\.now\s*\(/);
pass("single canonical style and deterministic demo");

for (const rel of ["AGENTS.md", "docs/PRODUCTION_PLAYBOOK.md", "docs/SHOT_SPEC_TEMPLATE.md", "docs/ARCHITECTURE.md", "skills/explainer-video/SKILL.md", "skills/explainer-video/references/director-playbook.md"]) {
  assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing production instruction: ${rel}`);
}
const playbook = fs.readFileSync(path.join(ROOT, "docs/PRODUCTION_PLAYBOOK.md"), "utf8");
for (const phrase of ["claim ledger", "timed beat sheet", "asset manifest", "storyboard", "image generation", "continuity", "visual QA"]) assert.ok(playbook.toLowerCase().includes(phrase.toLowerCase()), `Playbook missing ${phrase}`);
pass("production instructions and directing gates");

for (const rel of ["pilots/hidden-economics/supermarket-paper-cutout.js", "core/mcp/server.mjs", "core/cli.mjs"]) {
  const result = spawnSync(process.execPath, ["--check", path.join(ROOT, rel)], { encoding: "utf8" });
  assert.equal(result.status, 0, `Syntax error in ${rel}: ${result.stderr}`);
}
pass("pilot, MCP server, and CLI syntax");

const sceneSpec = spawnSync(process.execPath, [path.join(ROOT, "core/tests/scene-spec.test.mjs")], { encoding: "utf8" });
assert.equal(sceneSpec.status, 0, sceneSpec.stdout + sceneSpec.stderr);
const sceneSequence = spawnSync(process.execPath, [path.join(ROOT, "core/tests/scene-sequence.test.mjs")], { encoding: "utf8" });
assert.equal(sceneSequence.status, 0, sceneSequence.stdout + sceneSequence.stderr);
pass("scene specification and sequence contracts");

const mcp = spawnSync(process.execPath, [path.join(ROOT, "core/mcp/server.mjs")], {
  input: [
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
    JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_production_document", arguments: { document: "production_playbook" } } }),
  ].join("\n") + "\n",
  encoding: "utf8",
});
assert.equal(mcp.status, 0, mcp.stderr);
const lines = mcp.stdout.trim().split("\n").map((line) => JSON.parse(line));
assert.equal(lines.length, 3);
assert.equal(lines[1].result.tools.length, 2);
assert.ok(lines[2].result.content[0].text.includes("Production Playbook"));
pass("MCP production-document interface");

console.log(`\nAll ${passed} focused test groups passed.`);
