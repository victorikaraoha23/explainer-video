#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const manifestPath = process.argv[2] || "assets/visual/manifest.json";
const root = path.resolve(process.argv[3] || process.cwd());
const fail = (message) => { console.error(`[asset-check] FAIL: ${message}`); process.exitCode = 1; };
let manifest;
try { manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")); }
catch (error) { fail(`cannot read manifest ${manifestPath}: ${error.message}`); process.exit(); }

if (manifest.schemaVersion !== 1) fail("schemaVersion must be 1");
if (manifest.styleId !== "teded-editorial-cutout") fail("styleId must be teded-editorial-cutout");
if (manifest.aspect !== "9:16") fail("aspect must be 9:16");
if (!Array.isArray(manifest.assets) || manifest.assets.length === 0) fail("assets must be a non-empty array");

const ids = new Set();
for (const asset of manifest.assets || []) {
  if (!asset || typeof asset !== "object") { fail("asset entry must be an object"); continue; }
  for (const key of ["id","file","role","layer","width","height","alpha","continuityId"]) {
    if (!(key in asset)) fail(`${asset.id || "unknown asset"} missing ${key}`);
  }
  if (ids.has(asset.id)) fail(`duplicate asset id: ${asset.id}`);
  ids.add(asset.id);
  if (typeof asset.file !== "string" || path.isAbsolute(asset.file) || asset.file.split(/[\\/]/).includes("..") || !asset.file.toLowerCase().endsWith(".png")) {
    fail(`${asset.id}: file must be a relative PNG path inside the asset root`);
    continue;
  }
  const fullPath = path.resolve(root, asset.file);
  if (!fullPath.startsWith(root + path.sep)) { fail(`${asset.id}: path escapes asset root`); continue; }
  if (!fs.existsSync(fullPath)) { fail(`${asset.id}: missing file ${fullPath}`); continue; }
  const data = fs.readFileSync(fullPath);
  const signature = Buffer.from([137,80,78,71,13,10,26,10]);
  if (data.length < 26 || !data.subarray(0,8).equals(signature)) { fail(`${asset.id}: invalid PNG file`); continue; }
  const width = data.readUInt32BE(16), height = data.readUInt32BE(20), colorType = data[25];
  const hasAlpha = colorType === 4 || colorType === 6;
  if (width !== asset.width || height !== asset.height) fail(`${asset.id}: manifest dimensions ${asset.width}x${asset.height} do not match PNG ${width}x${height}`);
  if (Boolean(asset.alpha) !== hasAlpha) fail(`${asset.id}: manifest alpha=${asset.alpha} does not match PNG color type ${colorType}`);
  if (width < 1080 || height < 1920) fail(`${asset.id}: image is below 1080x1920; use higher resolution for camera pushes`);
}
if (process.exitCode) process.exit(process.exitCode);
console.log(`[asset-check] PASS: ${manifest.assets.length} assets validated for ${manifest.styleId} (${manifest.aspect})`);
