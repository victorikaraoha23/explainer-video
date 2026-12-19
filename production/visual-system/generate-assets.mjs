#!/usr/bin/env node
/**
 * Generate approved storyboard assets with Pollinations.
 * Usage: POLLINATIONS_API_KEY=... node production/visual-system/generate-assets.mjs
 *
 * The API key is read only from the environment and is never written to disk or logs.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "../..");
const KEY = process.env.POLLINATIONS_API_KEY;
const MODEL = process.env.POLLINATIONS_IMAGE_MODEL || "bytedance-seed/seedream-5-5";
const API = "https://gen.pollinations.ai/v1/images/generations";
const jobsPath = path.join(HERE, "benchmark-prompts.json");
const outputDir = path.join(REPO, "assets/visual/ai-woke-up");
const maxImages = Number(process.env.MAX_IMAGES || 5);\nconst STYLE_PROMPT = "Original cinematic editorial cut-paper illustration, hand-painted matte pigment, fine irregular ink contours, expressive organic silhouettes, carefully layered foreground/midground/background, subtle stationary paper grain, secondary cut-shape shading, sophisticated storybook art direction. Use a restrained palette of deep indigo, muted teal, sage, warm amber and restrained cyan. Premium illustrated editorial animation artwork; not a UI mockup, generic vector icon art, photorealism, glossy 3D or neon cyberpunk.";

if (!KEY) {
  console.error("Missing POLLINATIONS_API_KEY. Add it as a secret; do not pass it as a CLI argument.");
  process.exit(2);
}
if (!KEY.startsWith("sk_")) {
  console.error("POLLINATIONS_API_KEY must be a Pollinations secret key (sk_...), not an App Key (pk_...).");
  process.exit(2);
}
if (!Number.isInteger(maxImages) || maxImages < 1 || maxImages > 5) {
  console.error("MAX_IMAGES must be an integer from 1 to 5.");
  process.exit(2);
}

const jobs = JSON.parse(await fs.readFile(jobsPath, "utf8"));
if (!Array.isArray(jobs) || jobs.length !== 5) throw new Error("Expected exactly five storyboard prompt jobs.");
await fs.mkdir(outputDir, { recursive: true });

function extractImage(payload) {
  const item = payload?.data?.[0];
  if (item?.b64_json) return Buffer.from(item.b64_json, "base64");
  const url = item?.url;
  if (url) return url;
  throw new Error("Pollinations response did not contain data[0].b64_json or data[0].url.");
}

async function requestImage(job, index) {
  const prompt = [STYLE_PROMPT, job.prompt, "Portrait 9:16 composition. No captions, no lettering, no logos, no watermark. Keep the lower 22 percent visually quiet for subtitles."].filter(Boolean).join("\n\n");
  const body = {
    model: MODEL,
    prompt,
    n: 1,
    size: "1024x1792",\n    resolution: "2k",
    quality: "high",
    output_format: "png",
    response_format: "b64_json",
    safe: true,
  };
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(600000),
      });
      if (!response.ok) {
        const detail = (await response.text()).slice(0, 1000);
        if ((response.status === 429 || response.status >= 500) && attempt < 2) {
          await new Promise(resolve => setTimeout(resolve, 3000 * (attempt + 1)));
          throw new Error(`Retryable HTTP ${response.status}: ${detail}`);
        }
        throw new Error(`HTTP ${response.status}: ${detail}`);
      }
      const payload = await response.json();
      const image = extractImage(payload);
      const out = path.join(outputDir, job.file);
      if (Buffer.isBuffer(image)) await fs.writeFile(out, image);
      else {
        const imageResponse = await fetch(image, { signal: AbortSignal.timeout(120000) });
        if (!imageResponse.ok) throw new Error(`Could not download generated image: HTTP ${imageResponse.status}`);
        await fs.writeFile(out, Buffer.from(await imageResponse.arrayBuffer()));
      }
      console.log(`Generated ${index + 1}/${maxImages}: ${job.file}`);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < 2 && /Retryable/.test(error.message)) continue;
      throw error;
    }
  }
  throw lastError;
}

for (let i = 0; i < Math.min(maxImages, jobs.length); i++) {
  await requestImage(jobs[i], i);
}
console.log(`Completed ${Math.min(maxImages, jobs.length)} Pollinations image job(s) using ${MODEL}.`);
