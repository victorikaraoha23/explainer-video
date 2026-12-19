import { clamp, lerp, Easing } from "./motion.js";

const EASINGS = {
  linear: Easing.linear,
  easeInOutCubic: Easing.easeInOutCubic,
  easeOutCubic: Easing.easeOutCubic,
};
const BEHAVIORS = new Set(["float", "drift", "pulse", "rotate", "fade", "moveX", "moveY", "draw", "path"]);
const GRAPHIC_TYPES = new Set(["text", "rect", "circle", "line", "polygon"]);
const LAYER_ROLES = new Set(["bg_far", "bg_mid", "bg_near", "subject", "prop", "fx", "shadow", "environment"]);
const ASSET_PATH = /^(?!\/)(?![a-z]+:)[a-zA-Z0-9._/-]+\.(?:png|jpe?g|webp|svg)$/i;
const HEX_COLOR = /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i;
const clamp01 = (v) => clamp(v, 0, 1);
const progress = (t, start, end) => clamp01((t - start) / Math.max(0.001, end - start));

function validateBehaviorList(behavior, duration, id, errors) {
  if (behavior !== undefined && !Array.isArray(behavior)) errors.push(`${id}: behavior must be an array`);
  for (const b of behavior || []) {
    if (!b || typeof b !== "object" || !BEHAVIORS.has(b.type)) { errors.push(`unknown behavior: ${b?.type}`); continue; }
    if (!(Number.isFinite(b.start) && Number.isFinite(b.end) && b.start >= 0 && b.end > b.start && b.end <= duration)) errors.push(`${id}: invalid behavior time window`);
    if (b.frequency !== undefined && !(Number.isFinite(b.frequency) && b.frequency > 0)) errors.push(`${id}: behavior frequency must be positive`);
    for (const key of ["amplitude", "from", "to"]) if (b[key] !== undefined && !Number.isFinite(b[key])) errors.push(`${id}: behavior ${key} must be finite`);
    if (["moveX", "moveY"].includes(b.type) && (![b.from, b.to].every(Number.isFinite) || b.easing !== undefined && !Object.hasOwn(EASINGS, b.easing))) errors.push(`${id}: ${b.type} requires finite from/to and a supported easing`);
    if (b.type === "rotate" && b.easing !== undefined && !Object.hasOwn(EASINGS, b.easing)) errors.push(`${id}: rotate requires a supported easing`);
    if (b.type === "path" && b.orient !== undefined && typeof b.orient !== "boolean") errors.push(`${id}: path orient must be boolean`);
    if (b.type === "path" && (!Array.isArray(b.points) || b.points.length < 2 || b.points.length > 32 || b.points.some((point) => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) || b.easing !== undefined && !Object.hasOwn(EASINGS, b.easing))) errors.push(`${id}: path requires 2–32 finite [x,y] points and a supported easing`);
    if (b.type === "draw" && b.from !== undefined && (b.from < 0 || b.from > 1)) errors.push(`${id}: draw from must be between 0 and 1`);
    if (b.type === "fade" || b.type === "draw") {
      for (const key of ["from", "to"]) if (b[key] !== undefined && (b[key] < 0 || b[key] > 1)) errors.push(`${id}: fade ${key} must be between 0 and 1`);
    }
  }
}

function validColor(value) {
  return typeof value === "string" && HEX_COLOR.test(value);
}

export function validateSceneSpec(spec) {
  const errors = [];
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) return ["scene must be an object"];
  if (spec.schemaVersion !== 1) errors.push("schemaVersion must be 1");
  if (typeof spec.id !== "string" || !/^[a-z0-9][a-z0-9._-]+$/.test(spec.id)) errors.push("id must be a valid scene identifier");
  if (!["teded-editorial-cutout", "vikara-economics-editorial"].includes(spec.styleId)) errors.push("unsupported styleId");
  if (spec.aspect !== "9:16") errors.push("aspect must be 9:16");
  if (!validColor(spec.background)) errors.push("background must be a hex color");
  if (!(Number.isFinite(spec.duration) && spec.duration > 0 && spec.duration <= 30)) errors.push("duration must be >0 and <=30 seconds");
  if ((!Array.isArray(spec.layers) || spec.layers.length === 0) && (!Array.isArray(spec.graphics) || spec.graphics.length === 0)) {
    errors.push("layers or graphics must be a non-empty array");
  }
  if (spec.layers !== undefined && !Array.isArray(spec.layers)) errors.push("layers must be an array");
  if (spec.graphics !== undefined && !Array.isArray(spec.graphics)) errors.push("graphics must be an array");
  if ((spec.layers?.length || 0) + (spec.graphics?.length || 0) > 120) errors.push("scene cannot exceed 120 visual elements");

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
    if (layer.role !== undefined && !LAYER_ROLES.has(layer.role)) errors.push(`${layer.id}: unsupported layer role`);
    if (layer.parallax !== undefined && (!Number.isFinite(layer.parallax) || layer.parallax < 0 || layer.parallax > 2)) errors.push(`${layer.id}: parallax must be between 0 and 2`);
    if (layer.fit !== undefined && !["contain", "cover", "stretch"].includes(layer.fit)) errors.push(`${layer.id}: unsupported fit mode`);
    validateBehaviorList(layer.behavior, spec.duration, layer.id || "layer", errors);
  }

  for (const graphic of spec.graphics || []) {
    if (!graphic || typeof graphic !== "object" || Array.isArray(graphic)) { errors.push("graphic must be an object"); continue; }
    if (typeof graphic.id !== "string" || !graphic.id || ids.has(graphic.id)) errors.push("graphic ids must be present and unique");
    ids.add(graphic.id);
    if (!GRAPHIC_TYPES.has(graphic.type)) { errors.push(`${graphic.id || "graphic"} has unsupported type`); continue; }
    for (const key of ["x", "y", "depth"]) if (!Number.isFinite(graphic[key])) errors.push(`${graphic.id}: missing numeric ${key}`);
    if (graphic.depth < 0 || graphic.depth > 1) errors.push(`${graphic.id}: depth must be between 0 and 1`);
    if (graphic.opacity !== undefined && (!Number.isFinite(graphic.opacity) || graphic.opacity < 0 || graphic.opacity > 1)) errors.push(`${graphic.id}: opacity must be between 0 and 1`);
    if (graphic.parallax !== undefined && (!Number.isFinite(graphic.parallax) || graphic.parallax < 0 || graphic.parallax > 2)) errors.push(`${graphic.id}: parallax must be between 0 and 2`);
    if (graphic.type === "text") {
      if (typeof graphic.text !== "string" || !graphic.text.trim() || graphic.text.length > 160) errors.push(`${graphic.id}: text must contain 1–160 characters`);
      if (!(Number.isFinite(graphic.size) && graphic.size >= 16 && graphic.size <= 180)) errors.push(`${graphic.id}: text size must be 16–180`);
      if (!validColor(graphic.color)) errors.push(`${graphic.id}: text color must be a hex color`);
      if (graphic.weight !== undefined && !(Number.isInteger(graphic.weight) && graphic.weight >= 400 && graphic.weight <= 900)) errors.push(`${graphic.id}: text weight must be 400–900`);
      if (graphic.align !== undefined && !["left", "center", "right"].includes(graphic.align)) errors.push(`${graphic.id}: unsupported text alignment`);
      if (graphic.maxWidth !== undefined && !(Number.isFinite(graphic.maxWidth) && graphic.maxWidth >= 40 && graphic.maxWidth <= 1000)) errors.push(`${graphic.id}: maxWidth must be 40–1000`);
    } else if (graphic.type === "rect") {
      if (!(Number.isFinite(graphic.width) && graphic.width > 0 && graphic.width <= 2000)) errors.push(`${graphic.id}: invalid rect width`);
      if (!(Number.isFinite(graphic.height) && graphic.height > 0 && graphic.height <= 3000)) errors.push(`${graphic.id}: invalid rect height`);
      if (!validColor(graphic.fill)) errors.push(`${graphic.id}: rect fill must be a hex color`);
      if (graphic.stroke !== undefined && !validColor(graphic.stroke)) errors.push(`${graphic.id}: rect stroke must be a hex color`);
      if (graphic.lineWidth !== undefined && !(Number.isFinite(graphic.lineWidth) && graphic.lineWidth >= 1 && graphic.lineWidth <= 32)) errors.push(`${graphic.id}: lineWidth must be 1–32`);
      if (graphic.radius !== undefined && !(Number.isFinite(graphic.radius) && graphic.radius >= 0 && graphic.radius <= 100)) errors.push(`${graphic.id}: invalid rect radius`);
    } else if (graphic.type === "circle") {
      if (!(Number.isFinite(graphic.radius) && graphic.radius > 0 && graphic.radius <= 1000)) errors.push(`${graphic.id}: invalid circle radius`);
      if (!validColor(graphic.fill)) errors.push(`${graphic.id}: circle fill must be a hex color`);
      if (graphic.stroke !== undefined && !validColor(graphic.stroke)) errors.push(`${graphic.id}: circle stroke must be a hex color`);
      if (graphic.lineWidth !== undefined && !(Number.isFinite(graphic.lineWidth) && graphic.lineWidth >= 1 && graphic.lineWidth <= 32)) errors.push(`${graphic.id}: lineWidth must be 1–32`);
    } else if (graphic.type === "line" || graphic.type === "polygon") {
      const minPoints = graphic.type === "line" ? 2 : 3;
      if (!Array.isArray(graphic.points) || graphic.points.length < minPoints || graphic.points.length > 32 ||
          graphic.points.some((point) => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) {
        errors.push(`${graphic.id}: invalid ${graphic.type} points`);
      }
      if (graphic.type === "line" && !validColor(graphic.stroke)) errors.push(`${graphic.id}: line stroke must be a hex color`);
      if (graphic.type === "polygon" && !validColor(graphic.fill)) errors.push(`${graphic.id}: polygon fill must be a hex color`);
      if (graphic.stroke !== undefined && !validColor(graphic.stroke)) errors.push(`${graphic.id}: stroke must be a hex color`);
      if (graphic.lineWidth !== undefined && !(Number.isFinite(graphic.lineWidth) && graphic.lineWidth >= 1 && graphic.lineWidth <= 32)) errors.push(`${graphic.id}: lineWidth must be 1–32`);
    }
    validateBehaviorList(graphic.behavior, spec.duration, graphic.id || "graphic", errors);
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
  if (t < behavior.start) {
    if (behavior.type === "fade") return behavior.from ?? 0;
    if (behavior.type === "pulse") return 1;
    if (behavior.type === "moveX" || behavior.type === "moveY") return behavior.from;
    if (behavior.type === "path") return 0;
    if (behavior.type === "rotate") return behavior.from ?? 0;
    if (behavior.type === "draw") return behavior.from ?? 0;
    return 0;
  }
  if (t > behavior.end) {
    if (behavior.type === "fade" || behavior.type === "draw") return behavior.to ?? 1;
    if (behavior.type === "pulse") return 1;
    if (behavior.type === "drift") return behavior.amplitude ?? 30;
    if (behavior.type === "rotate") return behavior.to ?? Math.PI * 2;
    if (behavior.type === "moveX" || behavior.type === "moveY") return behavior.to;
    if (behavior.type === "path") return 1;
    return 0;
  }
  const phase = p * Math.PI * 2 * (behavior.frequency || 1);
  switch (behavior.type) {
    case "float": return Math.sin(phase) * (behavior.amplitude ?? 8);
    case "drift": return lerp(0, behavior.amplitude ?? 30, EASINGS.easeInOutCubic(p));
    case "pulse": return 1 + Math.sin(phase) * (behavior.amplitude ?? 0.05);
    case "rotate": return lerp(behavior.from ?? 0, behavior.to ?? Math.PI * 2, EASINGS[behavior.easing || "easeInOutCubic"](p));
    case "fade": return lerp(behavior.from ?? 0, behavior.to ?? 1, EASINGS.easeInOutCubic(p));
    case "moveX":
    case "moveY": return lerp(behavior.from, behavior.to, EASINGS[behavior.easing || "easeInOutCubic"](p));
    case "draw": return lerp(behavior.from ?? 0, behavior.to ?? 1, EASINGS[behavior.easing || "easeInOutCubic"](p));
    case "path": return EASINGS[behavior.easing || "easeInOutCubic"](p);
    default: throw new Error(`Unsupported animation behavior: ${behavior.type}`);
  }
}

export function getDepthTransform(depth, camera, parallaxMultiplier = 1) {
  const normalizedDepth = clamp01(Number.isFinite(depth) ? depth : 0.5);
  const parallax = 0.35 + normalizedDepth * 0.9;
  const zoomDelta = (Number.isFinite(camera?.zoom) ? camera.zoom : 1) - 1;
  return {
    x: (Number(camera?.x) || 0) * (1 - parallax) * parallaxMultiplier,
    y: (Number(camera?.y) || 0) * (1 - parallax) * parallaxMultiplier,
    scale: 1 + zoomDelta * (normalizedDepth - 0.5) * 0.7,
  };
}
function pointOnPath(points, progress) {
  const lengths = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const length = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    lengths.push(length);
    total += length;
  }
  let remaining = clamp01(progress) * total;
  for (let i = 0; i < lengths.length; i++) {
    const length = lengths[i];
    if (remaining <= length || i === lengths.length - 1) {
      const amount = length > 0 ? clamp01(remaining / length) : 0;
      const a = points[i], b = points[i + 1];
      return { x: lerp(a[0], b[0], amount), y: lerp(a[1], b[1], amount), angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }
    remaining -= length;
  }
  return { x: points.at(-1)[0], y: points.at(-1)[1], angle: 0 };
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

function drawGraphic(stage, ctx, graphic, reveal = 1) {
  if (graphic.type === "text") {
    stage.drawText(graphic.text, 0, 0, {
      size: graphic.size,
      weight: graphic.weight ?? 700,
      color: graphic.color,
      align: graphic.align ?? "center",
      baseline: "middle",
      alpha: 1,
      maxWidth: graphic.maxWidth ?? null,
      role: "body",
    });
    return;
  }
  if (graphic.type === "rect") {
    ctx.beginPath();
    const x = -graphic.width / 2, y = -graphic.height / 2;
    const radius = Math.min(graphic.radius ?? 0, graphic.width / 2, graphic.height / 2);
    if (radius > 0) ctx.roundRect(x, y, graphic.width, graphic.height, radius);
    else ctx.rect(x, y, graphic.width, graphic.height);
    ctx.fillStyle = graphic.fill;
    ctx.fill();
    if (graphic.stroke) { ctx.strokeStyle = graphic.stroke; ctx.lineWidth = graphic.lineWidth ?? 2; ctx.stroke(); }
    return;
  }
  if (graphic.type === "circle") {
    ctx.beginPath();
    ctx.arc(0, 0, graphic.radius, 0, Math.PI * 2);
    ctx.fillStyle = graphic.fill;
    ctx.fill();
    if (graphic.stroke) { ctx.strokeStyle = graphic.stroke; ctx.lineWidth = graphic.lineWidth ?? 2; ctx.stroke(); }
    return;
  }
  ctx.beginPath();
  if (graphic.type === "line" && reveal < 1) {
    const segments = [];
    let total = 0;
    for (let i = 1; i < graphic.points.length; i++) {
      const a = graphic.points[i - 1], b = graphic.points[i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segments.push({ a, b, length });
      total += length;
    }
    let remaining = total * clamp01(reveal);
    if (segments.length) ctx.moveTo(...segments[0].a);
    for (const segment of segments) {
      if (remaining <= 0) break;
      const amount = Math.min(1, remaining / Math.max(0.001, segment.length));
      ctx.lineTo(
        lerp(segment.a[0], segment.b[0], amount),
        lerp(segment.a[1], segment.b[1], amount)
      );
      remaining -= segment.length;
    }
  } else {
    graphic.points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  }
  if (graphic.type === "polygon") {
    ctx.closePath();
    ctx.fillStyle = graphic.fill;
    ctx.fill();
  }
  if (graphic.stroke) { ctx.strokeStyle = graphic.stroke; ctx.lineWidth = graphic.lineWidth ?? 3; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(); }
}

export function createSceneRenderer(stage, spec, { assetBase = "./", onReady = () => {} } = {}) {
  const errors = validateSceneSpec(spec);
  if (errors.length) throw new Error("Invalid scene spec:\n" + errors.join("\n"));
  const images = new Map();
  const load = (layer) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = async () => {
      try {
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
  const ready = Promise.all((spec.layers || []).map(load)).then(onReady);
  const drawables = [
    ...(spec.layers || []).map((item) => ({ ...item, kind: "image" })),
    ...(spec.graphics || []).map((item) => ({ ...item, kind: "graphic" })),
  ].sort((a, b) => a.depth - b.depth);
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
      for (const item of drawables) {
        const image = item.kind === "image" ? images.get(item.id) : null;
        if (item.kind === "image" && !image) continue;
        let x = item.x, y = item.y, scale = 1, rotation = 0, opacity = item.opacity ?? 1, reveal = 1;
        for (const behavior of item.behavior || []) {
          const v = evaluateBehavior(behavior, t);
          if (behavior.type === "float") y += v;
          else if (behavior.type === "drift") x += v;
          else if (behavior.type === "pulse") scale *= v;
          else if (behavior.type === "rotate") rotation += v;
          else if (behavior.type === "fade") opacity *= v;
          else if (behavior.type === "moveX") x += v - item.x;
          else if (behavior.type === "moveY") y += v - item.y;
          else if (behavior.type === "draw") reveal *= v;
          else if (behavior.type === "path") {
            const point = pointOnPath(behavior.points, v);
            x = item.x + point.x;
            y = item.y + point.y;
            if (behavior.orient === true) rotation += point.angle;
          }
        }
        const depthTransform = getDepthTransform(item.depth, cam, item.parallax ?? 1);
        scale *= depthTransform.scale;
        ctx.save();
        ctx.globalAlpha *= clamp01(opacity);
        ctx.translate(x + depthTransform.x, y + depthTransform.y);
        ctx.rotate(rotation);
        ctx.scale(scale, scale);
        if (item.kind === "image") drawLayer(ctx, image, item);
        else drawGraphic(stage, ctx, item, clamp01(reveal));
        ctx.restore();
      }
    });
  };
  return { ready, draw, duration: spec.duration, spec };
}
