// The painter. One market-stall layout, repainted per scene palette; the
// right-hand panel is drawn with a set of flipped difference ids, the left
// with none, so the two pictures differ exactly where levels.js says.

import { PANEL_W, PANEL_H } from "./levels.js";

// Small deterministic hash so both panels (and every frame) agree on where
// the stars, windows and cobbles fall.
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function rr(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawSky(ctx, scene, flipped) {
  const p = scene.palette;
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, p.skyTop);
  g.addColorStop(0.55, p.skyMid);
  g.addColorStop(1, p.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // Star field (identical in both panels).
  for (let i = 0; i < 90; i++) {
    const x = hash(scene.seed * 100 + i) * PANEL_W;
    const y = hash(scene.seed * 200 + i) * 250;
    const r = 0.8 + hash(i * 7) * 1.6;
    ctx.globalAlpha = 0.35 + hash(i * 13) * 0.6;
    circle(ctx, x, y, r, "#fff6dd");
  }
  ctx.globalAlpha = 1;

  // The one bright star that can vanish.
  if (!flipped.has("star")) {
    glow(ctx, 446, 52, 34, "rgba(255,240,190,0.55)");
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? 15 : 4.5;
      const x = 446 + Math.cos(a) * rad;
      const y = 52 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Moon: crescent on the left, full on the right when flipped.
  glow(ctx, 512, 74, 78, "rgba(248,236,200,0.35)");
  if (flipped.has("moon")) {
    circle(ctx, 512, 74, 30, p.moon);
    circle(ctx, 502, 64, 6, "rgba(190,170,130,0.5)");
    circle(ctx, 522, 84, 4.5, "rgba(190,170,130,0.5)");
    circle(ctx, 516, 58, 3.5, "rgba(190,170,130,0.45)");
  } else {
    ctx.beginPath();
    ctx.arc(512, 74, 30, Math.PI * 0.32, Math.PI * 1.68);
    ctx.arc(528, 68, 25, Math.PI * 1.52, Math.PI * 0.48, true);
    ctx.closePath();
    ctx.fillStyle = p.moon;
    ctx.fill();
  }

  // Birds: three silhouettes, two when flipped.
  const birds = flipped.has("birds") ? [[150, 82], [214, 58]] : [[150, 82], [182, 66], [214, 58]];
  ctx.strokeStyle = "rgba(20,14,36,0.85)";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  for (const [x, y] of birds) {
    ctx.beginPath();
    ctx.arc(x - 9, y, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.arc(x + 9, y, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}

function drawBuildings(ctx, scene, flipped) {
  const p = scene.palette;

  // Far skyline.
  ctx.fillStyle = p.far;
  const far = [[0, 210, 70], [64, 176, 56], [250, 196, 64], [404, 170, 58], [540, 204, 60]];
  for (const [x, top, w] of far) ctx.fillRect(x, top, w, 300);

  // Clock tower, left.
  ctx.fillStyle = p.building2;
  ctx.fillRect(38, 132, 88, 330);
  ctx.fillStyle = p.roof;
  ctx.beginPath();
  ctx.moveTo(28, 134); ctx.lineTo(82, 88); ctx.lineTo(136, 134); ctx.closePath(); ctx.fill();
  circle(ctx, 82, 168, 27, "#f6ead2");
  ctx.strokeStyle = p.roof; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(82, 168, 27, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circle(ctx, 82 + Math.cos(a) * 21, 168 + Math.sin(a) * 21, 1.8, p.roof);
  }
  const hourA = flipped.has("clock") ? -0.4 : -2.2;   // ~7:00 vs ~1:00
  const minA = flipped.has("clock") ? 2.6 : 0.5;
  ctx.strokeStyle = "#33204f"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(82, 168); ctx.lineTo(82 + Math.cos(hourA) * 14, 168 + Math.sin(hourA) * 14); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(82, 168); ctx.lineTo(82 + Math.cos(minA) * 20, 168 + Math.sin(minA) * 20); ctx.stroke();
  circle(ctx, 82, 168, 3.4, "#ef6461");

  // Three shopfronts.
  const blocks = [
    { x: 150, top: 182, w: 130, fill: p.building },
    { x: 296, top: 150, w: 124, fill: p.building2 },
    { x: 436, top: 198, w: 126, fill: p.building },
  ];
  for (const b of blocks) {
    ctx.fillStyle = b.fill;
    ctx.fillRect(b.x, b.top, b.w, 462 - b.top);
    ctx.fillStyle = p.roof;
    ctx.beginPath();
    ctx.moveTo(b.x - 8, b.top + 4);
    ctx.lineTo(b.x + b.w / 2, b.top - 34);
    ctx.lineTo(b.x + b.w + 8, b.top + 4);
    ctx.closePath(); ctx.fill();
  }

  // Chimney and its smoke curl.
  ctx.fillStyle = p.roof;
  ctx.fillRect(340, 104, 24, 34);
  ctx.fillRect(336, 98, 32, 9);
  const dir = flipped.has("smoke") ? -1 : 1;
  ctx.strokeStyle = "rgba(240,235,225,0.75)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(352, 96);
  ctx.bezierCurveTo(352 + dir * 16, 80, 352 - dir * 14, 70, 352 + dir * 10, 52);
  ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(352 + dir * 10, 52);
  ctx.bezierCurveTo(352 + dir * 24, 42, 352 + dir * 6, 34, 352 + dir * 20, 24);
  ctx.stroke();

  // Windows. The one at (214,238) is the difference; the rest follow a
  // fixed lit pattern both panels share.
  const windows = [];
  for (const cx of [176, 214, 252]) for (const cy of [214, 238, 266]) windows.push([cx, cy]);
  for (const cx of [322, 358, 394]) for (const cy of [186, 220, 254]) windows.push([cx, cy]);
  for (const cx of [462, 499, 536]) for (const cy of [232, 264]) windows.push([cx, cy]);
  for (const cx of [64, 100]) for (const cy of [224, 262, 300]) windows.push([cx, cy]);
  windows.forEach(([cx, cy], i) => {
    let lit = hash(scene.seed * 31 + i * 3) > 0.42;
    if (cx === 214 && cy === 238) lit = !flipped.has("window");
    rr(ctx, cx - 11, cy - 14, 22, 28, 9, lit ? p.windowLit : p.windowDark);
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy + 14); ctx.stroke();
    if (lit) glow(ctx, cx, cy, 26, "rgba(255,217,138,0.28)");
  });
}

function bulbPoint(t) {
  // Two sagging spans meeting near the middle bulb at (302,130).
  if (t < 0.5) {
    const u = t * 2;
    return [30 + u * 272, 96 + Math.sin(u * Math.PI) * 30 + u * 34];
  }
  const u = (t - 0.5) * 2;
  return [302 + u * 268, 130 + Math.sin(u * Math.PI) * 26 - u * 38];
}

function drawStringLights(ctx, scene, flipped) {
  ctx.strokeStyle = "rgba(15,10,28,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const [x, y] = bulbPoint(i / 60);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const colors = ["#ffd98a", "#ef8fb5", "#8fe3d8", "#ffb454"];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const [x, y] = bulbPoint(t);
    let color = colors[i % colors.length];
    if (i === 8) color = flipped.has("bulb") ? "#ef6461" : "#35c4b5";
    ctx.strokeStyle = "rgba(15,10,28,0.8)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 7); ctx.stroke();
    glow(ctx, x, y + 12, 17, "rgba(255,220,150,0.35)");
    circle(ctx, x, y + 12, 5.2, color);
    circle(ctx, x - 1.6, y + 10.4, 1.7, "rgba(255,255,255,0.85)");
  }
}

function drawLantern(ctx, x, y, color, flippedColor, isFlipped) {
  const body = isFlipped ? flippedColor : color;
  glow(ctx, x, y, 72, "rgba(255,205,120,0.4)");
  ctx.strokeStyle = "rgba(15,10,28,0.85)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 58); ctx.lineTo(x, y - 30); ctx.stroke();
  rr(ctx, x - 13, y - 34, 26, 8, 3, "#33204f");
  ctx.beginPath();
  ctx.ellipse(x, y, 25, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.lineWidth = 1.6;
  for (const s of [-0.62, -0.3, 0, 0.3, 0.62]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(3, 25 * Math.cos(s * 1.4)), 30, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(x, y, 25, 30, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 2; ctx.stroke();
  circle(ctx, x, y, 8, "rgba(255,244,200,0.9)");
  rr(ctx, x - 11, y + 28, 22, 7, 3, "#33204f");
  ctx.strokeStyle = "#f2b544"; ctx.lineWidth = 2.4;
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y + 35); ctx.lineTo(x + dx, y + 50); ctx.stroke();
  }
}

function drawStall(ctx, scene, flipped) {
  const p = scene.palette;

  // Parasol, right foreground.
  ctx.strokeStyle = "#3a2a20"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(524, 312); ctx.lineTo(536, 470); ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(462, 316);
  ctx.quadraticCurveTo(524, 238, 586, 316);
  ctx.quadraticCurveTo(555, 300, 524, 316);
  ctx.quadraticCurveTo(493, 300, 462, 316);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 8; i++) {
    const swap = flipped.has("parasol") ? 1 : 0;
    ctx.fillStyle = (i + swap) % 2 === 0 ? p.accent2 : "#fdf3dd";
    ctx.fillRect(462 + i * 16, 240, 16, 84);
  }
  ctx.restore();
  circle(ctx, 524, 262, 5, p.accent);

  // Awning with scalloped hem.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(84, 344); ctx.lineTo(112, 294); ctx.lineTo(488, 294); ctx.lineTo(516, 344);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 18; i++) {
    const swap = flipped.has("awning") ? 1 : 0;
    ctx.fillStyle = (i + swap) % 2 === 0 ? p.awningA : p.awningB;
    ctx.fillRect(84 + i * 25, 290, 25, 60);
  }
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  ctx.fillRect(84, 330, 432, 16);
  ctx.restore();
  for (let i = 0; i < 12; i++) {
    const swap = flipped.has("awning") ? 1 : 0;
    ctx.beginPath();
    ctx.arc(102 + i * 36, 344, 18, 0, Math.PI);
    ctx.fillStyle = (i + swap) % 2 === 0 ? p.awningB : p.awningA;
    ctx.fill();
  }

  // Posts and the hanging bell.
  ctx.fillStyle = "#4a3125";
  ctx.fillRect(94, 344, 9, 116);
  ctx.fillRect(497, 344, 9, 116);
  ctx.strokeStyle = "rgba(15,10,28,0.8)"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(108, 346); ctx.lineTo(108, 360); ctx.stroke();
  if (!flipped.has("bell")) {
    glow(ctx, 108, 368, 20, "rgba(255,217,138,0.4)");
    ctx.beginPath();
    ctx.moveTo(96, 376);
    ctx.quadraticCurveTo(98, 356, 108, 356);
    ctx.quadraticCurveTo(118, 356, 120, 376);
    ctx.closePath();
    ctx.fillStyle = "#f2b544"; ctx.fill();
    rr(ctx, 94, 374, 28, 6, 3, "#c98a2b");
    circle(ctx, 108, 384, 4, "#8a5a17");
  }

  // Shop sign hanging on the awning front: a fish mark, or a star when flipped.
  ctx.strokeStyle = "rgba(15,10,28,0.85)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(262, 294); ctx.lineTo(268, 306); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(338, 294); ctx.lineTo(332, 306); ctx.stroke();
  rr(ctx, 244, 304, 112, 46, 9, p.signBoard);
  ctx.strokeStyle = p.signInk; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(244, 304, 112, 46, 9); ctx.stroke();
  if (flipped.has("sign")) {
    ctx.fillStyle = p.signInk;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const rad = i % 2 === 0 ? 13 : 5.5;
      const x = 300 + Math.cos(a) * rad;
      const y = 322 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = p.signInk;
    ctx.beginPath();
    ctx.ellipse(296, 322, 17, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(311, 322); ctx.lineTo(324, 312); ctx.lineTo(324, 332); ctx.closePath(); ctx.fill();
    circle(ctx, 288, 319, 2.4, p.signBoard);
  }
  ctx.fillStyle = p.signInk;
  ctx.font = "bold 10px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(scene.signWord, 300, 344);

  // Counter.
  rr(ctx, 86, 388, 428, 14, 5, p.counterTop);
  ctx.fillStyle = p.counter;
  ctx.fillRect(94, 402, 412, 58);
  ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.strokeRect(106 + i * 80, 410, 66, 42);
  }
  glow(ctx, 300, 410, 190, "rgba(255,205,120,0.16)");
}

function drawJar(ctx, x, baseY, color, tall) {
  const h = tall ? 44 : 34;
  rr(ctx, x - 15, baseY - h, 30, h, 9, color);
  rr(ctx, x - 10, baseY - h - 7, 20, 9, 4, "#8a5a3a");
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(x - 9, baseY - h + 7, 6, h - 16);
  circle(ctx, x, baseY - h / 2, 6.5, "rgba(255,246,221,0.85)");
}

function drawCat(ctx, flipped) {
  const x = 468, baseY = 392;
  // Tail curling round the front.
  ctx.strokeStyle = "#2e2438"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 22, baseY - 8);
  ctx.quadraticCurveTo(x + 44, baseY - 2, x + 30, baseY - 26);
  ctx.stroke();
  // Body and head.
  ctx.beginPath(); ctx.ellipse(x, baseY - 26, 24, 28, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#3a2f47"; ctx.fill();
  circle(ctx, x, baseY - 64, 19, "#3a2f47");
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 16, baseY - 74);
    ctx.lineTo(x + s * 19, baseY - 92);
    ctx.lineTo(x + s * 4, baseY - 80);
    ctx.closePath();
    ctx.fillStyle = "#3a2f47"; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + s * 13.5, baseY - 76);
    ctx.lineTo(x + s * 15.5, baseY - 86);
    ctx.lineTo(x + s * 7, baseY - 79);
    ctx.closePath();
    ctx.fillStyle = "#ef8fb5"; ctx.fill();
  }
  // Eyes, nose, whiskers.
  circle(ctx, x - 7, baseY - 66, 2.6, "#ffd98a");
  circle(ctx, x + 7, baseY - 66, 2.6, "#ffd98a");
  ctx.beginPath();
  ctx.moveTo(x - 2.4, baseY - 59); ctx.lineTo(x + 2.4, baseY - 59); ctx.lineTo(x, baseY - 55.6);
  ctx.closePath(); ctx.fillStyle = "#ef8fb5"; ctx.fill();
  ctx.strokeStyle = "rgba(246,234,210,0.7)"; ctx.lineWidth = 1.2;
  for (const s of [-1, 1]) for (const dy of [-2, 2]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 10, baseY - 58 + dy);
    ctx.lineTo(x + s * 24, baseY - 60 + dy * 2);
    ctx.stroke();
  }
  // The scarf is the difference.
  const scarf = flipped.has("cat") ? "#35c4b5" : "#ef6461";
  ctx.beginPath(); ctx.ellipse(x, baseY - 46, 17, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = scarf; ctx.fill();
  rr(ctx, x + 8, baseY - 46, 10, 24, 4, scarf);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fillRect(x + 8, baseY - 30, 10, 4);
  // Paws.
  ctx.beginPath(); ctx.ellipse(x - 11, baseY - 3, 9, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#3a2f47"; ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 11, baseY - 3, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
}

function drawGoods(ctx, scene, flipped) {
  const p = scene.palette;
  // Jars on the counter; the middle one only exists when flipped.
  drawJar(ctx, 150, 390, "#35c4b5", true);
  if (flipped.has("jars")) drawJar(ctx, 206, 390, "#ef8fb5", false);
  drawJar(ctx, 262, 390, "#f2b544", true);
  // Small bowls between the jars and the teapot.
  for (const [x, c] of [[300, "#ef6461"], [322, "#8fe3d8"]]) {
    ctx.beginPath(); ctx.arc(x, 384, 11, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
    circle(ctx, x, 380, 5, "#fff3c4");
  }
  // Teapot.
  const pot = flipped.has("teapot") ? "#7a5fd0" : "#c94f4f";
  ctx.beginPath(); ctx.ellipse(352, 374, 21, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = pot; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(334, 368); ctx.lineTo(318, 356); ctx.lineTo(330, 380); ctx.closePath();
  ctx.fillStyle = pot; ctx.fill();
  ctx.strokeStyle = pot; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(376, 372, 10, -1.2, 1.2); ctx.stroke();
  rr(ctx, 343, 354, 18, 7, 3, "#33204f");
  circle(ctx, 352, 352, 4.5, "#f2b544");
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(320, 352);
  ctx.bezierCurveTo(314, 342, 326, 338, 320, 328);
  ctx.stroke();

  drawCat(ctx, flipped);

  // Crates in front of the counter, right side.
  const crate = (x, y, w, h) => {
    rr(ctx, x, y, w, h, 4, "#7a5638");
    ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 2.4;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + w - 3, y + h - 3);
    ctx.moveTo(x + w - 3, y + 3); ctx.lineTo(x + 3, y + h - 3);
    ctx.stroke();
  };
  crate(416, 420, 84, 40);
  crate(428, 384, 62, 38);
  // The marking on the top crate is the difference.
  ctx.strokeStyle = p.accent; ctx.lineWidth = 3.4;
  if (flipped.has("crates")) {
    ctx.beginPath();
    ctx.moveTo(448, 392); ctx.lineTo(470, 414);
    ctx.moveTo(470, 392); ctx.lineTo(448, 414);
    ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(459, 403, 11, 0, Math.PI * 2); ctx.stroke();
    circle(ctx, 459, 403, 3.4, p.accent);
  }
}

function drawGround(ctx, scene, flipped) {
  const p = scene.palette;
  ctx.fillStyle = p.ground;
  ctx.fillRect(0, 458, PANEL_W, PANEL_H - 458);
  ctx.fillStyle = p.groundLine;
  ctx.fillRect(0, 458, PANEL_W, 4);
  // Cobbles.
  ctx.strokeStyle = "rgba(255,255,255,0.09)"; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = hash(scene.seed * 7 + i) * PANEL_W;
    const y = 470 + hash(i * 3) * 36;
    ctx.beginPath(); ctx.ellipse(x, y, 22 + hash(i) * 16, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }

  // Puddle reflecting a lantern.
  ctx.beginPath(); ctx.ellipse(122, 490, 52, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(120,170,230,0.32)"; ctx.fill();
  const refl = flipped.has("puddle") ? "#35c4b5" : "#ef6461";
  ctx.fillStyle = refl;
  ctx.globalAlpha = 0.75;
  for (let i = 0; i < 4; i++) {
    const w = 30 - i * 6;
    rr(ctx, 122 - w / 2, 482 + i * 5, w, 3, 2, refl);
  }
  ctx.globalAlpha = 1;
  circle(ctx, 96, 486, 3, "rgba(255,243,196,0.9)");

  // Rug with a row of diamonds; the middle one can go missing.
  ctx.beginPath();
  ctx.moveTo(212, 468); ctx.lineTo(392, 468); ctx.lineTo(414, 504); ctx.lineTo(190, 504);
  ctx.closePath();
  ctx.fillStyle = "#7a2f4d"; ctx.fill();
  ctx.strokeStyle = "#f2b544"; ctx.lineWidth = 2.4; ctx.stroke();
  for (let i = 0; i < 5; i++) {
    if (i === 2 && flipped.has("rug")) continue;
    const x = 238 + i * 32;
    const y = 486;
    ctx.beginPath();
    ctx.moveTo(x, y - 10); ctx.lineTo(x + 11, y); ctx.lineTo(x, y + 10); ctx.lineTo(x - 11, y);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? "#f2b544" : "#35c4b5";
    ctx.fill();
  }

  // Potted plant, left foreground.
  ctx.strokeStyle = "#2c6b47"; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (const [dx, dy] of [[-26, -38], [-12, -52], [2, -58], [16, -48], [28, -34]]) {
    ctx.beginPath();
    ctx.moveTo(72, 456);
    ctx.quadraticCurveTo(72 + dx * 0.6, 456 + dy * 0.7, 72 + dx, 456 + dy);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(72 + dx, 456 + dy, 11, 6, dx * 0.03, 0, Math.PI * 2);
    ctx.fillStyle = "#35855a"; ctx.fill();
  }
  const flower = flipped.has("plant") ? "#fdf3dd" : "#ef8fb5";
  for (const [dx, dy] of [[-20, -44], [4, -62], [24, -40], [-4, -36]]) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      circle(ctx, 72 + dx + Math.cos(a) * 6, 456 + dy + Math.sin(a) * 6, 5, flower);
    }
    circle(ctx, 72 + dx, 456 + dy, 3.6, "#f2b544");
  }
  ctx.beginPath();
  ctx.moveTo(46, 456); ctx.lineTo(98, 456); ctx.lineTo(90, 492); ctx.lineTo(54, 492);
  ctx.closePath();
  ctx.fillStyle = "#b45a38"; ctx.fill();
  rr(ctx, 42, 450, 60, 12, 5, "#c96a42");
}

// Draw one panel at (ox, oy). `flipped` is the set of difference ids this
// panel shows in their changed state (empty for the left panel).
export function drawScene(ctx, ox, oy, scene, flipped) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.beginPath();
  ctx.roundRect(0, 0, PANEL_W, PANEL_H, 14);
  ctx.clip();
  drawSky(ctx, scene, flipped);
  drawBuildings(ctx, scene, flipped);
  drawStringLights(ctx, scene, flipped);
  drawLantern(ctx, 196, 160, "#ef6461", "#35c4b5", flipped.has("lanternL"));
  drawLantern(ctx, 408, 148, "#35c4b5", "#f2b544", flipped.has("lanternR"));
  drawStall(ctx, scene, flipped);
  drawGoods(ctx, scene, flipped);
  drawGround(ctx, scene, flipped);
  // Soft inner shade so the panel reads as a framed picture.
  const v = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  v.addColorStop(0, "rgba(0,0,0,0.10)");
  v.addColorStop(0.18, "rgba(0,0,0,0)");
  v.addColorStop(0.86, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.restore();
  ctx.strokeStyle = "rgba(242,181,68,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(ox, oy, PANEL_W, PANEL_H, 14);
  ctx.stroke();
}
