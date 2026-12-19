#!/usr/bin/env node
// The channel intentionally has one canonical visual system, not a style catalog.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const CANONICAL_STYLE_ID = "teded-editorial-cutout";

export function loadAllStyles() {
  const dir = path.join(ROOT, "styles", CANONICAL_STYLE_ID);
  const meta = JSON.parse(fs.readFileSync(path.join(dir, "style.json"), "utf8"));
  return [meta];
}

export function groupByStation(styles = loadAllStyles()) {
  return [{ id: "storybook-paper-cut", titleEn: "Storybook Paper-Cut", titleZh: "纸艺绘本动画", styles }];
}
