import { ExplainerStage } from "../../core/runtime/stage.js";
import { createRng, smoothstep, lerp, noise2D } from "../../core/runtime/motion.js";

const DURATION = 30;
const COLORS = {
  paper: "#F4EBDD", ink: "#38282B", indigo: "#272849",
  sage: "#A5AF9D", olive: "#5C6D45", celadon: "#86AEA2",
  teal: "#5FB7A5", peach: "#F4AC9C", terracotta: "#D76343",
  sky: "#B5DAE3", straw: "#DACD7E", amber: "#F3AF45",
  cream: "#FFF5D8", skin: "#F2C6A8", coat: "#527D83",
};
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (a, b, t) => smoothstep(a, b, t);
const mix = (a, b, t) => lerp(a, b, clamp(t));

function roundedPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function blob(ctx, points, fill, stroke = COLORS.ink, width = 2.2) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    ctx.quadraticCurveTo(p[0], p[1], p[2], p[3]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}
export function path(ctx, d, fill, stroke = COLORS.ink, width = 2) {
  const p = new Path2D(d);
  if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke(p); }
}
export function ellipse(ctx, x, y, rx, ry, fill, stroke = null, width = 1.8, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
export function line(ctx, d, color = COLORS.ink, width = 2) {
  path(ctx, d, null, color, width);
}
export function at(ctx, x, y, scale, rotation, draw, sy = scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, sy);
  draw();
  ctx.restore();
}
export function text(stage, str, x, y, size, color = COLORS.ink, align = "center", maxWidth = null) {
  stage.drawText(str, x, y, {
    size, weight: 800, color, align, baseline: "middle",
    maxWidth, family: 'Georgia, "Times New Roman", serif',
    role: "headline",
  });
}

function makePaper() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  const rng = createRng(9182);
  for (let i = 0; i < 9200; i++) {
    const x = rng() * 1024, y = rng() * 1024;
    ctx.fillStyle = rng() > .5 ? "#fff9e51c" : "#392a2510";
    ctx.beginPath();
    ctx.ellipse(x, y, .35 + rng() * 1.6, .25 + rng() * .7, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 280; i++) {
    const x = rng() * 1024, y = rng() * 1024;
    ctx.strokeStyle = "#fff9e51c";
    ctx.lineWidth = .7;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rng() * 5, y - 1 - rng() * 4); ctx.stroke();
  }
  return canvas;
}
const paper = makePaper();

export function drawPaper(ctx, W, H, alpha = .28) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(paper, 0, 0, W, H);
  ctx.restore();
}

export function drawMilk(ctx, x, y, s = 1, tilt = 0) {
  at(ctx, x, y, s, tilt, () => {
    path(ctx, "M-24-49L-10-68L20-62L28-45L26 47Q2 57-27 45Z", "#F7F0D9", COLORS.ink, 2.4);
    path(ctx, "M-24-49L-10-68L20-62L28-45L-1-39Z", "#E2D5B7", COLORS.ink, 1.6);
    path(ctx, "M-10-68L-6-79L18-74L20-62", COLORS.terracotta, COLORS.ink, 1.5);
    path(ctx, "M-17-8Q0-18 18-8L18 20Q0 29-17 20Z", "#A7C7B5", null);
    line(ctx, "M-12 2Q0-4 13 2", "#527D83", 2);
    ellipse(ctx, 1, 9, 5, 5, COLORS.cream);
    line(ctx, "M-12 32L13 32", "#9C8A70", 1.4);
  });
}

export function drawProduct(ctx, x, y, kind, s = 1, seed = 1) {
  const rng = createRng(seed);
  at(ctx, x, y, s, (rng() - .5) * .08, () => {
    if (kind % 4 === 0) {
      path(ctx, "M-17-36L-12-45L12-45L17-36L16 31Q0 38-16 31Z", "#D98C63", COLORS.ink, 1.8);
      path(ctx, "M-12-45L-8-53L9-53L12-45", COLORS.cream, COLORS.ink, 1.2);
      ellipse(ctx, 0, -2, 9, 8, "#F2C18B");
    } else if (kind % 4 === 1) {
      path(ctx, "M-18-33L-12-43L12-43L18-33L15 34L-15 34Z", "#789A86", COLORS.ink, 1.8);
      path(ctx, "M-10-43L-8-53L8-53L10-43", COLORS.terracotta, COLORS.ink, 1.3);
      path(ctx, "M-12-8Q0-17 12-8L10 12L-10 12Z", COLORS.cream, null);
    } else if (kind % 4 === 2) {
      path(ctx, "M-20-28Q-22-39-11-40L11-40Q22-39 20-28L17 33Q0 40-17 33Z", "#D8B36D", COLORS.ink, 1.8);
      ellipse(ctx, 0, -28, 11, 4, "#8C6044", COLORS.ink, 1.2);
      path(ctx, "M-13-3L13-3L11 14L-11 14Z", "#F5E7C9", null);
    } else {
      path(ctx, "M-22-35L22-35L18 35L-18 35Z", "#C66D55", COLORS.ink, 1.8);
      path(ctx, "M-22-35L-15-44L15-44L22-35Z", "#F3C17A", COLORS.ink, 1.2);
      ellipse(ctx, 0, 0, 8, 8, "#F3D28D");
    }
  });
}

export function drawShelf(ctx, x, y, width, height, seed, front = false) {
  const rng = createRng(seed);
  ctx.save();
  ctx.translate(x, y);
  const back = front ? "#76524B" : "#9C7661";
  const shelf = front ? "#A55F50" : "#B88A6A";
  path(ctx, `M0 0Q${width*.24}-13 ${width*.48}0T${width}0L${width} ${height}L0 ${height}Z`, back, COLORS.ink, front ? 3 : 2);
  for (let row = 0; row < 3; row++) {
    const yy = 24 + row * (height - 42) / 3;
    let xx = 13;
    while (xx < width - 20) {
      const pw = 27 + rng() * 24;
      drawProduct(ctx, xx + pw * .5, yy + 5 + rng() * 5, Math.floor(rng() * 8), .62 + rng() * .2, seed + row * 31 + Math.floor(xx));
      xx += pw + 9;
    }
    path(ctx, `M0 ${yy+31}Q${width*.5} ${yy+35} ${width} ${yy+31}L${width} ${yy+38}Q${width*.5} ${yy+42} 0 ${yy+38}Z`, shelf, COLORS.ink, 1.3);
  }
  ctx.restore();
}

export function drawAisle(ctx, W, H, t, portrait, depthShift = 0) {
  const horizon = portrait ? H * .38 : H * .32;
  const ceiling = ctx.createLinearGradient(0, 0, 0, horizon);
  ceiling.addColorStop(0, "#E4D6BD"); ceiling.addColorStop(1, "#C7B99F");
  ctx.fillStyle = ceiling; ctx.fillRect(0, 0, W, H);
  path(ctx, `M0 ${horizon}Q${W*.5} ${horizon-28} ${W} ${horizon}L${W} ${H}L0 ${H}Z`, "#B6A17F", null);
  // A soft vanishing point and long floor boards give the aisle perspective.
  for (let i = 0; i < 7; i++) {
    const y = horizon + (H - horizon) * (i / 7) ** 1.65;
    line(ctx, `M0 ${y}Q${W*.5} ${y-8} ${W} ${y}`, "#8D806B55", 1.3);
  }
  for (let i = 0; i < 6; i++) {
    const x = W * (i / 5);
    line(ctx, `M${W*.5 + (x-W*.5)*.09} ${horizon}L${x} ${H}`, "#8D806B42", 1.1);
  }
  // Far shelves are smaller and softer; near endcaps move at a stronger rate.
  const drift = depthShift * (portrait ? 18 : 26);
  drawShelf(ctx, -W*.12 - drift*.35, horizon + 22, W*.39, H*.48, 40, false);
  drawShelf(ctx, W*.73 - drift*.35, horizon + 22, W*.39, H*.48, 52, false);
  drawShelf(ctx, -W*.23 - drift, H*.46, W*.48, H*.5, 70, true);
  drawShelf(ctx, W*.75 - drift, H*.46, W*.48, H*.5, 82, true);
  // Hanging warm lights recede into the aisle.
  for (let i = 0; i < 4; i++) {
    const u = i / 4;
    const x = W*.5 + (i % 2 ? 1 : -1) * W * (.17 + u * .18);
    const y = horizon * (.22 + u * .57);
    ellipse(ctx, x, y, 13 - i*1.5, 6 - i*.5, "#FFF0C8", null);
    ellipse(ctx, x, y + 3, 22 - i*2, 13 - i, "#F3C87924", null);
  }
}

export function drawShopper(ctx, x, y, s, walk, reach = 0, turn = 0) {
  const phase = walk * Math.PI * 2;
  const stride = Math.sin(phase);
  const counterStride = Math.sin(phase + Math.PI);
  const bounce = Math.abs(Math.sin(phase)) * 2.4;
  at(ctx, x, y + bounce * s, s, 0, () => {
    // Hip-driven alternating gait. Bent knees and angled shoes make each step legible.
    at(ctx, -10, 42, 1, stride * .34, () => {
      path(ctx, "M0 0Q-7 17 -8 30L-13 48", null, "#51413B", 7);
      path(ctx, "M-20 45Q-9 39 0 46L4 54L-22 56Z", COLORS.indigo, COLORS.ink, 1.7);
    });
    at(ctx, 10, 42, 1, counterStride * .34, () => {
      path(ctx, "M0 0Q7 17 8 30L13 48", null, "#51413B", 7);
      path(ctx, "M-4 45Q9 39 19 46L23 54L-4 56Z", COLORS.indigo, COLORS.ink, 1.7);
    });
    // The coat follows the gait with a small opposing shoulder rotation.
    at(ctx, 0, 0, 1, -stride * .025, () => {
      path(ctx, "M-31-7Q-34-39-15-49L18-47Q38-33 31 6L24 48Q0 58-25 45Z", COLORS.coat, COLORS.ink, 2.5);
      path(ctx, "M-20-38Q0-48 20-38L9-6L-8-6Z", "#E7D8BD", null);
      path(ctx, "M-9-53L-8-66L10-66L12-51", COLORS.skin, COLORS.ink, 1.5);
      at(ctx, 0, -80 - bounce * .35, 1, turn + stride * .018, () => {
        path(ctx, "M-26-7Q-36-28-24-47Q-14-65 8-59Q34-55 31-29L26-4Q14 11-9 5Z", COLORS.skin, COLORS.ink, 2);
        path(ctx, "M-27-32Q-37-63-8-71Q25-78 34-48L25-40Q11-57-9-48Q-19-42-27-32Z", "#47332F", COLORS.ink, 1.6);
        ellipse(ctx, 9, -28, 2.5, 3.8, COLORS.ink);
        path(ctx, "M8-13Q15-9 20-15", null, "#9C594B", 1.5);
        ellipse(ctx, 27, -18, 5, 8, COLORS.skin, COLORS.ink, 1.1);
      });
    });
    // Arms counter-swing naturally; the reaching arm overrides its swing at the shelf.
    at(ctx, -27, -28, 1, -.18 + stride * .22 - reach * .85, () => {
      line(ctx, "M0 0Q-10 26 -6 48", COLORS.skin, 8);
      ellipse(ctx, -6, 50, 6, 8, COLORS.skin, COLORS.ink, 1.3);
    });
    at(ctx, 27, -28, 1, .2 - stride * .2 + reach * .6, () => {
      line(ctx, `M0 0Q${reach ? 17 : 8} 18 ${reach ? 37 : 15} ${reach ? -12 : 48}`, COLORS.skin, 8);
      ellipse(ctx, reach ? 37 : 15, reach ? -12 : 48, 6, 8, COLORS.skin, COLORS.ink, 1.3);
    });
  });
}

export function drawCart(ctx, x, y, s, roll, milk = false) {
  at(ctx, x, y, s, 0, () => {
    line(ctx, "M-55-45L-39 15L48 15L63-39", "#6A5144", 4);
    path(ctx, "M-47-40L59-40L43 7L-34 7Z", "#B7D2C4A8", COLORS.ink, 2);
    for (let i = 0; i < 5; i++) line(ctx, `M${-32+i*18}-38L${-25+i*15}5`, "#6F8174", 1.2);
    line(ctx, "M-40 15L-54 54M42 15L55 54", "#6A5144", 3.4);
    // Spoked wheels visibly rotate as the cart travels; the basket gently follows the handle.
    const wheelAngle = roll * Math.PI * 5;
    for (const wx of [-55, 55]) {
      ellipse(ctx, wx, 57, 8, 8, COLORS.indigo, COLORS.ink, 1);
      at(ctx, wx, 57, 1, wheelAngle, () => {
        line(ctx, "M-5 0L5 0M0-5L0 5", COLORS.cream, 1.4);
      });
    }
    if (milk) drawMilk(ctx, 2, -33 + Math.sin(roll * Math.PI * 2) * 1.5, .43, -.08);
    if (roll) {
      const rng = createRng(8);
      for (let i = 0; i < 4; i++) drawProduct(ctx, -24 + i*19, -31 - (i%2)*5, i, .33, i+4);
    }
  });
}

function sceneOne(stage, ctx, t, W, H, P) {
  const reveal = ease(0, 4.2, t);
  drawAisle(ctx, W, H, t, P, reveal);
  const shelfY = P ? H*.44 : H*.42;
  // The milk carton is a small destination deep in the aisle.
  at(ctx, W*.51, shelfY - reveal*9, .72, -.04, () => drawMilk(ctx, 0, 0, 1, 0));
  if (P) {
    text(stage, "JUST ONE THING.", W*.5, H*.105, 35, COLORS.indigo, "center", W*.8);
    text(stage, "MILK.", W*.5, H*.155, 70, COLORS.terracotta, "center", W*.8);
    drawShopper(ctx, W*.43, H*.755, 1.72, t*1.1, ease(3.1, 4.6, t), 0);
    drawCart(ctx, W*.72, H*.82, 1.22, t, false);
  } else {
    text(stage, "JUST ONE THING.", W*.5, H*.12, 36, COLORS.indigo, "center", W*.7);
    drawShopper(ctx, W*.37, H*.74, 1.58, t*1.1, ease(3.1, 4.6, t), 0);
    drawCart(ctx, W*.65, H*.79, 1.18, t, false);
  }
}

function sceneTwo(stage, ctx, t, W, H, P) {
  const travel = ease(0, 9.6, t);
  drawAisle(ctx, W, H, t, P, travel);
  const shopperX = mix(W*.27, W*.65, ease(.4, 8.8, t));
  const shopperY = P ? H*.73 : H*.71;
  // Product movement stays attached to the shelf planes; no floating props.
  drawShopper(ctx, shopperX, shopperY, P ? 1.58 : 1.25, t*1.25, 0, ease(7.3, 9.6, t));
  drawCart(ctx, shopperX + (P ? 158 : 132), shopperY + 92, P ? 1.08 : .92, t, false);
  if (P) {
    text(stage, "THE LONG WAY", W*.5, H*.115, 39, COLORS.indigo, "center", W*.86);
    text(stage, "PAST MORE SHELVES.", W*.5, H*.16, 32, COLORS.terracotta, "center", W*.9);
  } else {
    text(stage, "THE LONG WAY PAST MORE SHELVES", W*.5, H*.13, 39, COLORS.indigo, "center", W*.88);
  }
  // Three shelf planes move at different rates, creating true layered parallax.
  ctx.save();
  ctx.globalAlpha = .2;
  path(ctx, `M0 ${H*.92}Q${W*.5} ${H*.85} ${W} ${H*.92}L${W} ${H}L0 ${H}Z`, "#6B5945", null);
  ctx.restore();
}

export function drawDisplay(ctx, x, y, s, t) {
  at(ctx, x, y, s, 0, () => {
    path(ctx, "M-84 0Q-80-12-69-12L69-12Q83-12 84 0L73 109L-72 109Z", "#B56A55", COLORS.ink, 2.2);
    path(ctx, "M-94-3L0-39L95-3L82 10L0-19L-83 10Z", "#D88D69", COLORS.ink, 2);
    for (let i = 0; i < 5; i++) {
      at(ctx, -48 + i*24, 48 + (i%2)*7, .75, (i-2)*.025, () => drawProduct(ctx, 0, 0, i, 1, 40+i));
    }
    const glint = .35 + .25 * Math.sin(t*2.1);
    line(ctx, "M-63 21Q0 8 61 21", `rgba(255,245,216,${glint})`, 2.5);
  });
}

function sceneThree(stage, ctx, t, W, H, P) {
  const reveal = ease(0, 3.6, t);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#E8C9B2"); bg.addColorStop(.55, "#D6B39A"); bg.addColorStop(1, "#9C806C");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // Checkout counter and a rear shelf remain distinct planes.
  path(ctx, `M0 ${H*.48}Q${W*.5} ${H*.43} ${W} ${H*.48}L${W} ${H*.69}L0 ${H*.69}Z`, "#8D6557", COLORS.ink, 2);
  drawShelf(ctx, W*.04, H*.28, W*.92, H*.22, 121, false);
  path(ctx, `M0 ${H*.68}Q${W*.5} ${H*.64} ${W} ${H*.68}L${W} ${H}L0 ${H}Z`, "#B69A7B", null);
  // The shopper's basket fills with the intended staple plus a few incidental items.
  const basketX = W*.5, basketY = P ? H*.71 : H*.72;
  drawCart(ctx, basketX, basketY, P ? 1.48 : 1.2, t, true);
  drawDisplay(ctx, W*.79, H*.59, P ? .83 : .76, t);
  drawShopper(ctx, W*.25, H*.72, P ? .96 : .85, t, ease(1.8, 4.1, t), 0);
  if (P) {
    text(stage, "MORE CHANCES", W*.5, H*.105, 42, COLORS.indigo, "center", W*.9);
    text(stage, "TO NOTICE.", W*.5, H*.15, 42, COLORS.terracotta, "center", W*.9);
    if (t > 5.2) text(stage, "NOT A GUARANTEE.", W*.5, H*.87, 30, COLORS.indigo, "center", W*.9);
  } else {
    text(stage, "MORE CHANCES TO NOTICE", W*.5, H*.12, 38, COLORS.indigo, "center", W*.9);
    if (t > 5.2) text(stage, "A LAYOUT CAN INFLUENCE — NOT CONTROL — A CHOICE.", W*.5, H*.86, 23, COLORS.indigo, "center", W*.9);
  }
  // A hand-sized impulse item lifts briefly, then settles beside the milk.
  const lift = ease(2.2, 3.8, t) * (1 - ease(4.6, 5.8, t));
  at(ctx, W*.72, H*.64 - lift*H*.045, 1, -.16*lift, () => drawProduct(ctx, 0, 0, 2, P ? .76 : .65, 72));
  ctx.save(); ctx.globalAlpha = reveal;
  line(ctx, `M${W*.63} ${H*.57}Q${W*.72} ${H*.49} ${W*.81} ${H*.56}`, "#F7E7C7", 2);
  ctx.restore();
}

function drawScene(stage, time) {
  const ctx = stage.ctx, W = stage.W, H = stage.H;
  const P = stage.isPortrait;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  const scene = time < 8 ? 0 : time < 19 ? 1 : 2;
  const local = scene === 0 ? time : scene === 1 ? time - 8 : time - 19;
  // Camera movement is applied to the illustration plane; captions stay screen-space.
  const zoom = scene === 0 ? 1 + .018 * ease(0, 7.5, local)
    : scene === 1 ? 1.015 + .012 * Math.sin(Math.PI * ease(0, 11, local))
    : 1 + .012 * ease(0, 8, local);
  const cameraX = scene === 1 ? (ease(0, 11, local) - .5) * W * .035 : 0;
  stage.useCamera({ zoom, x: cameraX, t: time }, () => {
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    // The paper-cut scene is drawn on its own deterministic canvas pass.
    if (scene === 0) sceneOne(stage, ctx, local, W, H, P);
    else if (scene === 1) sceneTwo(stage, ctx, local, W, H, P);
    else sceneThree(stage, ctx, local, W, H, P);
    drawPaper(ctx, W, H, .2);
    ctx.restore();
  });
}

export function createSupermarketPaperCutout(stage) {
  const narration = "Milk is a staple. In many supermarkets, it is placed deep in the store. That can send you past more shelves before you reach it. Those shelves are not neutral: retailers use product placement and end-of-aisle displays to win attention. Research shows display location can change what shoppers buy, but a clever layout does not guarantee everyone spends more. So next time you walk in for milk, notice what the store puts in your path.";
  const events = [
    { t: 2.5, sfx: "paper_flip" },
    { t: 8.1, sfx: "whoosh" },
    { t: 19.1, sfx: "pop" },
    { t: 25.4, sfx: "chime" },
  ];
  stage.meta.duration = DURATION;
  stage.meta.id = "why-supermarkets-put-milk-at-the-back";
  stage.meta.title = "Why Supermarkets Put Milk at the Back";
  stage.meta.narration = narration;
  stage.meta.lang = "en";
  stage.meta.bgm = "minimal_pad";
  stage.meta.events = events;
  window.DUR = DURATION;
  window.EV = events;
  stage.meta.chapters = [
    { title: "The destination", start: 0, end: 8 },
    { title: "The route", start: 8, end: 19 },
    { title: "The incentive", start: 19, end: 30 },
  ];
  stage.start((time) => {
    drawScene(stage, Math.max(0, Math.min(DURATION, time)));
    stage.drawCaptions(time, stage.meta.captions, {
      bg: "rgba(56,40,43,.82)", accent: COLORS.amber,
      color: COLORS.cream, size: stage.isPortrait ? 30 : 26,
      y: stage.safe.bottom - (stage.isPortrait ? 68 : 38),
    });
    stage.drawChapterRail(time, stage.meta.chapters, { accent: COLORS.terracotta, height: 5 });
  });
  window.READY = true;
  return { duration: DURATION, draw: (t) => drawScene(stage, t) };
}
