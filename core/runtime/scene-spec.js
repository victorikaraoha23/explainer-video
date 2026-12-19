import { clamp, lerp, Easing } from "./motion.js";

const EASINGS = {
  linear: Easing.linear,
  easeInOutCubic: Easing.easeInOutCubic,
  easeOutCubic: Easing.easeOutCubic,
};
const BEHAVIORS = new Set(["float", "drift", "pulse", "rotate", "fade"]);
const ASSET_PATH = /^(?!\/)(?![a-z]+:)[a-zA-Z0-9._/-]+\.(?:png|jpe?g)$/i;
const clamp01 = (v) => clamp(v, 0, 1);
const progress = (t, start, end) => clamp01((t - start) / Math.max(0.001, end - start));

export function validateSceneSpec(spec) {
  const errors = [];
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) return ["scene must be an object"];
  if (spec.schemaVersion !== 1) errors.push("schemaVersion must be 1");
  if (typeof spec.id !== "string" || !/^[a-z0-9][a-z0-9._-]+$/.test(spec.id)) errors.push("id must be a valid scene identifier");
  if (spec.styleId !== "teded-editorial-cutout") errors.push("unsupported styleId");
  if (spec.aspect !== "9:16") errors.push("aspect must be 9:16");
  if (typeof spec.background !== "string" || !/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(spec.background)) errors.push("background must be a hex color");
  if (!(Number.isFinite(spec.duration) && spec.duration > 0 && spec.duration <= 30)) errors.push("duration must be >0 and <=30 seconds");
  if (!Array.isArray(spec.layers) || spec.layers.length === 0) errors.push("layers must be a non-empty array");

  const ids = new Set();
  for (const layer of spec.layers || []) {
    if (!layer || typeof layer !== "object" || Array.isArray(layer)) { errors.push("layer must be an object"); continue; }
    if (typeof layer.id !== "string" || !layer.id || ids.has(layer.id)) errors.push("layer ids must be present and unique");
    ids.add(layer.id);
    if (typeof layer.asset !== "string" || !ASSET_PATH.test(layer.asset) || layer.asset.split("/").includes("..") || layer.asset.includes("\\\\")) {
      errors.push(`${layer.id || "layer"} has an unsafe asset path`);
    }
    for (const key of ["x", "y", "width", "height", "depth"]) {
      if (!Number.isFinite(layer[key])) errors.push(`${layer.id || "layer"} missing numeric ${key}`);
    }
    if (!(layer.width > 0 && layer.height > 0)) errors.push(`${layer.id || "layer"} dimensions must be positive`);
    if (layer.depth < 0 || layer.depth > 1) errors.push(`${layer.id || "layer"} depth must be between 0 and 1`);
    if (layer.opacity !== undefined && (!Number.isFinite(layer.opacity) || layer.opacity < 0 || layer.opacity > 1)) errors.push(`${layer.id}: opacity must be between 0 and 1`);
    if (layer.fit !== undefined && !["contain", "cover", "stretch"].includes(layer.fit)) errors.push(`${layer.id}: unsupported fit mode`);
    if (layer.behavior !== undefined && !Array.isArray(layer.behavior)) errors.push(`${layer.id}: behavior must be an array`);
    for (const b of layer.behavior || []) {
      if (!b || typeof b !== "object" || !BEHAVIORS.has(b.type)) { errors.push(`unknown behavior: ${b?.type}`); continue; }
      if (!(Number.isFinite(b.start) && Number.isFinite(b.end) && b.start >= 0 && b.end > b.start && b.end <= spec.duration)) errors.push(`${layer.id}: invalid behavior time window`);
      if (b.frequency !== undefined && !(Number.isFinite(b.frequency) && b.frequency > 0)) errors.push(`${layer.id}: behavior frequency must be positive`);
      for (const key of ["amplitude", "from", "to"]) if (b[key] !== undefined && !Number.isFinite(b[key])) errors.push(`${layer.id}: behavior ${key} must be finite`);
      if (b.type === "fade") {
        for (const key of ["from", "to"]) if (b[key] !== undefined && (b[key] < 0 || b[key] > 1)) errors.push(`${layer.id}: fade ${key} must be between 0 and 1`);
      }
    }
  }

  if (!spec.camera?.from || !spec.camera?.to) errors.push("camera.from and camera.to are required");
  else for (const state of [spec.camera.from, spec.camera.to]) {
    if (![state.x, state.y, state.zoom].every(Number.isFinite) || state.zoom < 0.5 || state.zoom > 2) errors.push("camera state must have finite x/y and zoom between 0.5 and 2");
  }
  if (spec.camera?.easing !== undefined && !Object.hasOwn(EASINGS, spec.camera.easing)) errors.push("unsupported camera easing");
  if (spec.effects !== undefined && (!Array.isArray(spec.effects) || spec.effects.length > 0)) errors.push("effects are not supported by scene runtime v1");
  return errors;
}

export function evaluateBehavior(behavior, t) {
  const p = progress(t, behavior.start, behavior.end);
  if (t < behavior.start) return behavior.type === "fade" ? (behavior.from ?? 0) : behavior.type === "pulse" ? 1 : 0;
  if (t > behavior.end) return behavior.type === "fade" ? (behavior.to ?? 1) : behavior.type === "pulse" ? 1 : 0;
  const phase = p * Math.PI * 2 * (behavior.frequency || 1);
  switch (behavior.type) {
    case "float": return Math.sin(phase) * (behavior.amplitude ?? 8);
    case "drift": return (p - 0.5) * 2 * (behavior.amplitude ?? 30);
    case "pulse": return 1 + Math.sin(phase) * (behavior.amplitude ?? 0.05);
    case "rotate": return p * (behavior.to ?? Math.PI * 2) + (behavior.from ?? 0);
    case "fade": return lerp(behavior.from ?? 0, behavior.to ?? 1, EASINGS.easeInOutCubic(p));
    default: throw new Error(`Unsupported animation behavior: ${behavior.type}`);
  }
}

function drawLayer(ctx, image, layer) {
  const width = layer.width, height = layer.height;
  const fit = layer.fit || "stretch";
  if (fit === "stretch") {
    ctx.drawImage(image, -width / 2, -height / 2, width, height);
    return;
  }
  const scale = fit === "contain"
    ? Math.min(width / image.naturalWidth, height / image.naturalHeight)
    : Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  ctx.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
}

export function createSceneRenderer(stage, spec, { assetBase = "./", onReady = () => {} } = {}) {
  const errors = validateSceneSpec(spec);
  if (errors.length) throw new Error("Invalid scene spec:\\n" + errors.join("\\n"));
  const images = new Map();
  const load = (layer) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = async () => {
      try {
        // load fires when bytes arrive; decode() ensures the first captured frame can draw the image.
        await img.decode();
        images.set(layer.id, img);
        resolve();
      } catch (error) {
        reject(new Error(`Failed to decode scene asset: ${layer.asset}: ${error.message}`));
      }
    };
    img.onerror = () => reject(new Error(`Failed to load scene asset: ${layer.asset}`));
    img.src = new URL(layer.asset, new URL(assetBase, window.location.href)).href;
  });
  const ready = Promise.all(spec.layers.map(load)).then(onReady);
  const draw = (t) => {
    const ctx = stage.ctx, W = stage.W, H = stage.H;
    ctx.save();
    ctx.fillStyle = spec.background;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const cameraP = EASINGS[spec.camera.easing || "easeInOutCubic"](clamp01(t / spec.duration));
    const cam = {
      x: lerp(spec.camera.from.x, spec.camera.to.x, cameraP),
      y: lerp(spec.camera.from.y, spec.camera.to.y, cameraP),
      zoom: lerp(spec.camera.from.zoom, spec.camera.to.zoom, cameraP),
      t
    };
    stage.useCamera(cam, () => {
      for (const layer of [...spec.layers].sort((a, b) => a.depth - b.depth)) {
        const img = images.get(layer.id);
        if (!img) continue;
        let x = layer.x, y = layer.y, scale = 1, rotation = 0, opacity = layer.opacity ?? 1;
        for (const behavior of layer.behavior || []) {
          const v = evaluateBehavior(behavior, t);
          if (behavior.type === "float") y += v;
          else if (behavior.type === "drift") x += v;
          else if (behavior.type === "pulse") scale *= v;
          else if (behavior.type === "rotate") rotation += v;
          else if (behavior.type === "fade") opacity *= v;
        }
        const parallax = 0.35 + layer.depth * 0.9;
        ctx.save();
        ctx.globalAlpha *= clamp01(opacity);
        ctx.translate(x + cam.x * (1 - parallax), y + cam.y * (1 - parallax));
        ctx.rotate(rotation);
        ctx.scale(scale, scale);
        drawLayer(ctx, img, layer);
        ctx.restore();
      }
    });
  };
  return { ready, draw, duration: spec.duration, spec };
}
