import { clamp, lerp, Easing } from "./motion.js";

const EASINGS = { linear: Easing.linear, easeInOutCubic: Easing.easeInOutCubic, easeOutCubic: Easing.easeOutCubic };
const clamp01 = (v) => clamp(v, 0, 1);
const progress = (t, start, end) => clamp01((t - start) / Math.max(0.001, end - start));

export function validateSceneSpec(spec) {
  const errors = [];
  if (!spec || typeof spec !== "object") return ["scene must be an object"];
  if (spec.schemaVersion !== 1) errors.push("schemaVersion must be 1");
  if (spec.styleId !== "teded-editorial-cutout") errors.push("unsupported styleId");
  if (spec.aspect !== "9:16") errors.push("aspect must be 9:16");
  if (!(Number.isFinite(spec.duration) && spec.duration > 0 && spec.duration <= 30)) errors.push("duration must be >0 and <=30 seconds");
  if (!Array.isArray(spec.layers) || spec.layers.length === 0) errors.push("layers must be a non-empty array");
  const ids = new Set();
  for (const layer of spec.layers || []) {
    if (!layer || typeof layer !== "object") { errors.push("layer must be an object"); continue; }
    if (!layer.id || ids.has(layer.id)) errors.push("layer ids must be present and unique");
    ids.add(layer.id);
    if (typeof layer.asset !== "string" || layer.asset.startsWith("/") || layer.asset.split(/[\\/]/).includes("..")) errors.push(`${layer.id || "layer"} has an unsafe asset path`);
    for (const key of ["x","y","width","height","depth"]) if (!Number.isFinite(layer[key])) errors.push(`${layer.id || "layer"} missing numeric ${key}`);
    if (!(layer.width > 0 && layer.height > 0)) errors.push(`${layer.id || "layer"} dimensions must be positive`);
    if (layer.depth < 0 || layer.depth > 1) errors.push(`${layer.id || "layer"} depth must be between 0 and 1`);
    for (const b of layer.behavior || []) {
      if (!["float","drift","pulse","rotate","fade"].includes(b.type)) errors.push(`unknown behavior: ${b.type}`);
      if (!(Number.isFinite(b.start) && Number.isFinite(b.end) && b.start >= 0 && b.end > b.start && b.end <= spec.duration)) errors.push(`${layer.id}: invalid behavior time window`);
    }
  }
  if (!spec.camera?.from || !spec.camera?.to) errors.push("camera.from and camera.to are required");
  else for (const state of [spec.camera.from, spec.camera.to]) {
    if (![state.x,state.y,state.zoom].every(Number.isFinite) || state.zoom < 0.5 || state.zoom > 2) errors.push("camera state must have finite x/y and zoom between 0.5 and 2");
  }
  return errors;
}

export function evaluateBehavior(behavior, t) {
  const p = progress(t, behavior.start, behavior.end);
  if (t < behavior.start || t > behavior.end) return behavior.type === "fade" ? (t < behavior.start ? 0 : 1) : 0;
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

export function createSceneRenderer(stage, spec, { assetBase = "./", onReady = () => {} } = {}) {
  const errors = validateSceneSpec(spec);
  if (errors.length) throw new Error("Invalid scene spec:\\n" + errors.join("\\n"));
  const images = new Map();
  const load = (layer) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { images.set(layer.id, img); resolve(); };
    img.onerror = () => reject(new Error(`Failed to load scene asset: ${layer.asset}`));
    img.src = new URL(layer.asset, new URL(assetBase, window.location.href)).href;
  });
  const ready = Promise.all(spec.layers.map(load)).then(onReady);
  const draw = (t) => {
    const ctx = stage.ctx, W = stage.W, H = stage.H;
    const cameraP = EASINGS[spec.camera.easing || "easeInOutCubic"](clamp01(t / spec.duration));
    const cam = {
      x: lerp(spec.camera.from.x, spec.camera.to.x, cameraP),
      y: lerp(spec.camera.from.y, spec.camera.to.y, cameraP),
      zoom: lerp(spec.camera.from.zoom, spec.camera.to.zoom, cameraP),
      t
    };
    stage.useCamera(cam, () => {
      for (const layer of [...spec.layers].sort((a,b) => a.depth - b.depth)) {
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
        ctx.drawImage(img, -layer.width/2, -layer.height/2, layer.width, layer.height);
        ctx.restore();
      }
    });
  };
  return { ready, draw, duration: spec.duration, spec };
}
