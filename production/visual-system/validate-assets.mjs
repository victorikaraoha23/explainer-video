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

function jpegDimensions(data) {
  let offset = 2;
  const frameMarkers = new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  while (offset + 4 < data.length) {
    if (data[offset] !== 0xff) { offset++; continue; }
    while (offset < data.length && data[offset] === 0xff) offset++;
    const marker = data[offset++];
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > data.length) break;
    const length = data.readUInt16BE(offset);
    if (length < 2 || offset + length > data.length) break;
    if (frameMarkers.has(marker) && length >= 7) {
      return { width: data.readUInt16BE(offset + 5), height: data.readUInt16BE(offset + 3) };
    }
    offset += length;
  }
  return null;
}

const ids = new Set();
for (const asset of manifest.assets || []) {
  if (!asset || typeof asset !== "object") { fail("asset entry must be an object"); continue; }
  for (const key of ["id","file","role","layer","width","height","alpha","continuityId"]) {
    if (!(key in asset)) fail(`${asset.id || "unknown asset"} missing ${key}`);
  }
  if (ids.has(asset.id)) fail(`duplicate asset id: ${asset.id}`);
  ids.add(asset.id);
  if (typeof asset.file !== "string" || path.isAbsolute(asset.file) || asset.file.split(/[\\/]/).includes("..") || !/\.(png|jpe?g)$/i.test(asset.file)) {
    fail(`${asset.id}: file must be a relative PNG or JPEG path inside the asset root`);
    continue;
  }
  const fullPath = path.resolve(root, asset.file);
  if (!fullPath.startsWith(root + path.sep)) { fail(`${asset.id}: path escapes asset root`); continue; }
  if (!fs.existsSync(fullPath)) { fail(`${asset.id}: missing file ${fullPath}`); continue; }
  const data = fs.readFileSync(fullPath);
  let dimensions, hasAlpha = false, format;
  const isPng = data.length >= 26 && data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const isJpeg = data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  if (isPng) {
    dimensions = { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
    const colorType = data[25];
    hasAlpha = colorType === 4 || colorType === 6;
    format = "PNG";
  } else if (isJpeg) {
    dimensions = jpegDimensions(data);
    format = "JPEG";
    if (!dimensions) { fail(`${asset.id}: could not read JPEG dimensions`); continue; }
  } else {
    fail(`${asset.id}: file signature does not match PNG or JPEG`);
    continue;
  }
  if (widthOrZero(asset.width) !== dimensions.width || widthOrZero(asset.height) !== dimensions.height) {
    fail(`${asset.id}: manifest dimensions ${asset.width}x${asset.height} do not match ${format} ${dimensions.width}x${dimensions.height}`);
  }
  if (Boolean(asset.alpha) !== hasAlpha) fail(`${asset.id}: manifest alpha=${asset.alpha} does not match ${format} transparency (actual: ${hasAlpha})`);
  if (dimensions.width < 1008 || dimensions.height < 1792) fail(`${asset.id}: image is below the 1008x1792 portrait benchmark resolution`);
  if (format === "JPEG" && asset.alpha) fail(`${asset.id}: JPEG cannot preserve transparency; use PNG for transparent layers`);
}
function widthOrZero(value) { return Number.isInteger(value) ? value : 0; }
if (process.exitCode) process.exit(process.exitCode);
console.log(`[asset-check] PASS: ${manifest.assets.length} assets validated for ${manifest.styleId} (${manifest.aspect})`);
