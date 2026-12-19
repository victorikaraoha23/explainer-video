#!/usr/bin/env node
/** Minimal renderer CLI for the single-style production pipeline. */
import path from "node:path";
import { renderExplainer } from "./render/render-video.mjs";
import { buildCompleteFilm } from "./build-film.mjs";

function help() {
  console.log(`
Storybook Paper-Cut Explainer Renderer

Usage:
  explainer-video render <html-or-pilot-path> [options]

Options:
  --aspect <16:9|9:16|both>  Output aspect ratio (default 9:16)
  --fps <number>             Frame rate (default 30)
  --duration <seconds>       Optional duration override
  --out <file.mp4>           Output file (default ./out/explainer.mp4)
  --webp <file.webp>         Optional animated WebP preview
  --voice                    Enable narration when supported
  --silent                   Skip audio mastering

All creative direction belongs in the production shot specification.
The renderer executes approved direction; it does not select styles.
`);
}

function option(args, key, fallback) {
  const index = args.indexOf(key);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length || args[0] === "--help" || args[0] === "-h" || args[0] === "help") return help();
  if (args[0] !== "render" || !args[1]) {
    help();
    throw new Error("A render target is required.");
  }
  const target = args[1];
  const aspectArg = option(args, "--aspect", "9:16");
  const aspects = aspectArg === "both" ? ["16:9", "9:16"] : [aspectArg];
  const fps = Number(option(args, "--fps", "30"));
  const durationValue = option(args, "--duration", null);
  const duration = durationValue ? Number(durationValue) : undefined;
  const outArg = option(args, "--out", path.resolve("out/explainer.mp4"));
  const webp = option(args, "--webp", undefined);
  const silent = args.includes("--silent");
  const withVoice = args.includes("--voice");

  for (const aspect of aspects) {
    const suffix = aspect === "9:16" ? "9x16" : "16x9";
    const outMp4 = aspects.length > 1 ? outArg.replace(/\.mp4$/i, `-${suffix}.mp4`) : outArg;
    if (!silent && !duration) {
      await buildCompleteFilm({ target, aspect, fps, outMp4, outWebp: webp, withVoice, skipQa: false });
    } else {
      await renderExplainer({ target, aspect, fps, duration, outMp4, outWebp: webp });
    }
    console.log(`Rendered ${aspect}: ${outMp4}`);
  }
}

main().catch((error) => {
  console.error("explainer-video:", error.message || error);
  process.exitCode = 1;
});
