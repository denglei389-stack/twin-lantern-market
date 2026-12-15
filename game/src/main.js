// Twin Lantern Market — game state, input, timer and the frame loop.
// The pictures themselves are painted by scene.js; this file owns the
// hunt: clicks, the brass keyboard ring, combos, hints and scoring.

import { SCENES, DIFFERENCES, PANEL_W, PANEL_H, findPoints } from "./levels.js";
import { drawScene } from "./scene.js";
import * as sfx from "./audio.js";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const PANELS = [{ x: 24, y: 24 }, { x: 656, y: 24 }];

const el = (id) => document.getElementById(id);
const hud = {
  sceneName: el("scene-name"), left: el("left-num"), time: el("time-num"),
  score: el("score-num"), combo: el("combo-num"), mistakes: el("mistake-num"),
  hintCount: el("hint-count"), overlay: el("overlay"),
  overlayTitle: el("overlay-title"), overlayText: el("overlay-text"),
  overlayButtons: el("overlay-buttons"), toast: el("toast"),
};

const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const game = {
  sceneIndex: 0,
  found: new Set(),
  score: 0,
  sceneStartScore: 0,
  combo: 1,
  mistakesLeft: 3,
  hintsLeft: 3,
  timeLeft: 0,
  state: "title", // title | playing | paused | won | lost
  hintId: null,
  hintUntil: 0,
  wrongMark: null, // {panel, x, y, until}
  particles: [],
  floaters: [],
  ring: { panel: 0, x: 300, y: 256, shown: false },
  lastTickSecond: -1,
  startedAt: 0,
};

function scene() { return SCENES[game.sceneIndex]; }
function remaining() { return scene().diffs.length - game.found.size; }

function toast(text, ms = 2200) {
  hud.toast.textContent = text;
  hud.toast.hidden = false;
  hud.toast.style.opacity = "1";
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { hud.toast.style.opacity = "0"; }, ms - 300);
  setTimeout(() => { hud.toast.hidden = true; }, ms);
}

function formatTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

function refreshHud() {
  hud.sceneName.textContent = scene().subtitle;
  hud.left.textContent = String(remaining());
  hud.time.textContent = formatTime(game.timeLeft);
  hud.time.parentElement.classList.toggle("danger", game.state === "playing" && game.timeLeft <= 20);
  hud.score.textContent = String(game.score);
  hud.combo.textContent = `×${game.combo}`;
  hud.mistakes.textContent = "♥".repeat(game.mistakesLeft) + "♡".repeat(3 - game.mistakesLeft);
  hud.hintCount.textContent = `(${game.hintsLeft})`;
  el("btn-hint").disabled = game.state !== "playing" || game.hintsLeft <= 0;
  document.querySelectorAll("#scene-tabs .tab").forEach((tab, i) => {
    tab.classList.toggle("active", i === game.sceneIndex);
  });
}

function showOverlay(title, text, buttons) {
  hud.overlayTitle.textContent = title;
  hud.overlayText.textContent = text;
  hud.overlayButtons.replaceChildren();
  for (const [label, action, primary] of buttons) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    if (primary) b.className = "primary";
    b.addEventListener("click", action);
    hud.overlayButtons.appendChild(b);
  }
  hud.overlay.hidden = false;
}

function hideOverlay() { hud.overlay.hidden = true; }

function startScene(index, keepScore) {
  game.sceneIndex = index;
  if (!keepScore) game.score = 0;
  game.sceneStartScore = game.score;
  game.found = new Set();
  game.combo = 1;
  game.mistakesLeft = 3;
  game.hintsLeft = scene().hints;
  game.timeLeft = scene().seconds;
  game.hintId = null;
  game.wrongMark = null;
  game.particles = [];
  game.floaters = [];
  game.ring = { panel: 0, x: 300, y: 256, shown: false };
  game.state = "playing";
  game.lastTickSecond = -1;
  hideOverlay();
  refreshHud();
  toast(`${scene().name} — find ${scene().diffs.length} differences`, 2400);
}

function endScene(won, reason) {
  game.state = won ? "won" : "lost";
  const total = scene().diffs.length;
  if (won) {
    const timeBonus = Math.ceil(game.timeLeft) * 5;
    const heartBonus = game.mistakesLeft * 100;
    game.score += timeBonus + heartBonus;
    sfx.playWin();
    const best = Number(localStorage.getItem("tlm-best") || 0);
    if (game.score > best) localStorage.setItem("tlm-best", String(game.score));
    const last = game.sceneIndex === SCENES.length - 1;
    showOverlay(
      last ? "The market is yours!" : `${scene().name} complete!`,
      `All ${total} differences found.\nTime bonus +${timeBonus} · hearts bonus +${heartBonus}\nScore ${game.score}` +
        (last ? `\nBest score ${Math.max(best, game.score)}` : ""),
      last
        ? [["Play again from Lantern Row", () => startScene(0, false), true],
           ["Replay Glass Garden", () => startScene(2, false), false]]
        : [[`Next: ${SCENES[game.sceneIndex + 1].name}`, () => startScene(game.sceneIndex + 1, true), true],
           ["Replay this scene", () => { game.score = game.sceneStartScore; startScene(game.sceneIndex, true); }, false]],
    );
  } else {
    sfx.playLose();
    showOverlay(
      reason === "time" ? "The lanterns dim…" : "Too many wrong guesses",
      `You found ${game.found.size} of ${total} differences in ${scene().name}.\n` +
        `The ${remaining()} still hiding are ringed in red — study them, then try again.`,
      [["Try this scene again", () => { game.score = game.sceneStartScore; startScene(game.sceneIndex, true); }, true],
       ["Back to Lantern Row", () => startScene(0, false), false]],
    );
  }
  refreshHud();
}

function burst(panel, x, y) {
  const ox = PANELS[panel].x + x;
  const oy = PANELS[panel].y + y;
  const colors = ["#f2b544", "#35c4b5", "#ef8fb5", "#fff3c4"];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 130;
    game.particles.push({
      x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      life: 0.9, age: 0, r: 2 + Math.random() * 3.4,
      color: colors[i % colors.length],
    });
  }
}

function markAt(panel, x, y) {
  if (game.state !== "playing") return;
  let hit = null;
  let bestDist = Infinity;
  for (const id of scene().diffs) {
    if (game.found.has(id)) continue;
    const d = DIFFERENCES[id];
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) { hit = id; bestDist = dist; }
  }
  if (hit) {
    game.found.add(hit);
    const points = findPoints(game.sceneIndex) * game.combo;
    game.score += points;
    sfx.playFind(game.combo);
    burst(0, DIFFERENCES[hit].x, DIFFERENCES[hit].y);
    burst(1, DIFFERENCES[hit].x, DIFFERENCES[hit].y);
    game.floaters.push({
      x: PANELS[panel].x + DIFFERENCES[hit].x,
      y: PANELS[panel].y + DIFFERENCES[hit].y - 34,
      text: `+${points}`, age: 0,
    });
    toast(`${DIFFERENCES[hit].label} · ${remaining()} left`);
    game.combo = Math.min(game.combo + 1, 8);
    if (game.hintId === hit) game.hintId = null;
    if (remaining() === 0) endScene(true);
  } else {
    game.mistakesLeft -= 1;
    game.combo = 1;
    game.wrongMark = { panel, x, y, until: performance.now() + 650 };
    sfx.playWrong();
    toast(game.mistakesLeft > 0
      ? `Nothing differs there — ${game.mistakesLeft} ${game.mistakesLeft === 1 ? "heart" : "hearts"} left`
      : "Nothing differs there");
    if (game.mistakesLeft <= 0) endScene(false, "mistakes");
  }
  refreshHud();
}

function useHint() {
  if (game.state !== "playing" || game.hintsLeft <= 0) return;
  const unfound = scene().diffs.filter((id) => !game.found.has(id));
  if (!unfound.length) return;
  game.hintId = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintUntil = performance.now() + 2600;
  game.hintsLeft -= 1;
  game.score = Math.max(game.sceneStartScore, game.score - 150);
  game.timeLeft = Math.max(1, game.timeLeft - 10);
  sfx.playHint();
  toast("The brass ring circles one difference…");
  refreshHud();
}

function togglePause() {
  if (game.state === "playing") {
    game.state = "paused";
    showOverlay("Paused", "The market holds its breath.", [
      ["Keep hunting", togglePause, true],
      ["Restart scene", () => { game.score = game.sceneStartScore; startScene(game.sceneIndex, true); }, false],
    ]);
  } else if (game.state === "paused") {
    game.state = "playing";
    hideOverlay();
  }
  refreshHud();
}

// ---- drawing the hunt layer over the two painted panels ----

function drawMarker(panel, d, now, style) {
  const x = PANELS[panel].x + d.x;
  const y = PANELS[panel].y + d.y;
  const pulse = shot ? 0 : Math.sin(now / 320) * 2.2;
  ctx.save();
  if (style === "found") {
    ctx.strokeStyle = "#35e0c8";
    ctx.lineWidth = 3.4;
    ctx.shadowColor = "rgba(53,224,200,0.8)";
    ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(x, y, d.r * 0.72 + pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, d.r * 0.72 + pulse + 4, 0, Math.PI * 2); ctx.stroke();
    // tick badge
    ctx.beginPath(); ctx.arc(x + d.r * 0.52, y - d.r * 0.52, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#35c4b5"; ctx.fill();
    ctx.strokeStyle = "#0d2b28"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x + d.r * 0.52 - 5, y - d.r * 0.52);
    ctx.lineTo(x + d.r * 0.52 - 1.4, y - d.r * 0.52 + 4);
    ctx.lineTo(x + d.r * 0.52 + 5.4, y - d.r * 0.52 - 4.4);
    ctx.stroke();
  } else if (style === "missed") {
    ctx.strokeStyle = "rgba(239,100,97,0.95)";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.arc(x, y, d.r * 0.72, 0, Math.PI * 2); ctx.stroke();
  } else if (style === "hint") {
    const grow = shot ? 0 : (Math.sin(now / 160) * 0.5 + 0.5) * 12;
    ctx.strokeStyle = "#f2b544";
    ctx.lineWidth = 3.6;
    ctx.shadowColor = "rgba(242,181,68,0.9)";
    ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(x, y, d.r * 0.8 + grow, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawFrame(now, dt) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const flipped = new Set(scene().diffs);
  drawScene(ctx, PANELS[0].x, PANELS[0].y, scene(), new Set());
  drawScene(ctx, PANELS[1].x, PANELS[1].y, scene(), flipped);

  // Centre spine: one pip per difference, lit as they are found.
  const total = scene().diffs.length;
  const pipGap = Math.min(34, 440 / total);
  const pipTop = 280 - ((total - 1) * pipGap) / 2;
  scene().diffs.forEach((id, i) => {
    const y = pipTop + i * pipGap;
    ctx.beginPath(); ctx.arc(640, y, 7, 0, Math.PI * 2);
    if (game.found.has(id)) {
      ctx.fillStyle = "#35c4b5"; ctx.fill();
      ctx.strokeStyle = "#bff5ec"; ctx.lineWidth = 1.6; ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(246,234,210,0.14)"; ctx.fill();
      ctx.strokeStyle = "rgba(242,181,68,0.7)"; ctx.lineWidth = 1.6; ctx.stroke();
    }
  });
  ctx.fillStyle = "#f2b544";
  ctx.font = "bold 15px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(`${remaining()}`, 640, pipTop - 26);
  ctx.font = "11px Georgia, serif";
  ctx.fillStyle = "#d8c9a8";
  ctx.fillText("left", 640, pipTop - 12);

  for (const id of game.found) {
    drawMarker(0, DIFFERENCES[id], now, "found");
    drawMarker(1, DIFFERENCES[id], now, "found");
  }
  if (game.state === "lost") {
    for (const id of scene().diffs) {
      if (!game.found.has(id)) {
        drawMarker(0, DIFFERENCES[id], now, "missed");
        drawMarker(1, DIFFERENCES[id], now, "missed");
      }
    }
  }
  if (game.hintId && (shot || now < game.hintUntil)) {
    drawMarker(0, DIFFERENCES[game.hintId], now, "hint");
    drawMarker(1, DIFFERENCES[game.hintId], now, "hint");
  }
  if (game.wrongMark && now < game.wrongMark.until) {
    const { panel, x, y } = game.wrongMark;
    const cx = PANELS[panel].x + x;
    const cy = PANELS[panel].y + y;
    ctx.strokeStyle = "#ef6461"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy - 13); ctx.lineTo(cx + 13, cy + 13);
    ctx.moveTo(cx + 13, cy - 13); ctx.lineTo(cx - 13, cy + 13);
    ctx.stroke();
  }

  // Brass keyboard ring.
  if (game.ring.shown && game.state === "playing") {
    const cx = PANELS[game.ring.panel].x + game.ring.x;
    const cy = PANELS[game.ring.panel].y + game.ring.y;
    ctx.strokeStyle = "#f2b544"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    for (const [dx, dy] of [[0, -38], [0, 38], [-38, 0], [38, 0]]) {
      ctx.moveTo(cx + dx * 0.72, cy + dy * 0.72);
      ctx.lineTo(cx + dx, cy + dy);
    }
    ctx.stroke();
    circleDot(cx, cy);
  }

  // Particles and floating score.
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fillStyle = pt.color; ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = "bold 24px Georgia, serif";
  ctx.textAlign = "center";
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.1);
    ctx.fillStyle = "#ffd98a";
    ctx.fillText(f.text, f.x, f.y - f.age * 44);
  }
  ctx.globalAlpha = 1;

  // Advance effects.
  for (const pt of game.particles) {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 260 * dt;
  }
  game.particles = game.particles.filter((pt) => pt.age < pt.life);
  for (const f of game.floaters) f.age += dt;
  game.floaters = game.floaters.filter((f) => f.age < 1.1);
}

function circleDot(x, y) {
  ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#f2b544"; ctx.fill();
}

// ---- input ----

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener("pointerdown", (event) => {
  const pt = canvasPoint(event);
  for (let panel = 0; panel < 2; panel++) {
    const x = pt.x - PANELS[panel].x;
    const y = pt.y - PANELS[panel].y;
    if (x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H) {
      game.ring = { panel, x, y, shown: game.ring.shown };
      markAt(panel, x, y);
      return;
    }
  }
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  if (key === "h") return useHint();
  if (key === "p" || key === "escape") return togglePause();
  if (key === "r" && game.state !== "title") {
    game.score = game.sceneStartScore;
    return startScene(game.sceneIndex, true);
  }
  if (key === "m") return toggleSound();
  if (["1", "2", "3"].includes(key)) return startScene(Number(key) - 1, false);
  if (game.state !== "playing") return;
  const step = event.shiftKey ? 52 : 18;
  const ring = game.ring;
  if (key === "arrowleft") { ring.x -= step; ring.shown = true; }
  else if (key === "arrowright") { ring.x += step; ring.shown = true; }
  else if (key === "arrowup") { ring.y -= step; ring.shown = true; }
  else if (key === "arrowdown") { ring.y += step; ring.shown = true; }
  else if (key === "tab") {
    event.preventDefault();
    ring.panel = 1 - ring.panel;
    ring.shown = true;
  } else if (key === "enter" || key === " ") {
    ring.shown = true;
    markAt(ring.panel, ring.x, ring.y);
  } else return;
  // Crossing the spine hops the ring to the other picture.
  if (ring.x < 0 && ring.panel === 1) { ring.panel = 0; ring.x += PANEL_W; }
  if (ring.x > PANEL_W && ring.panel === 0) { ring.panel = 1; ring.x -= PANEL_W; }
  ring.x = Math.max(0, Math.min(PANEL_W, ring.x));
  ring.y = Math.max(0, Math.min(PANEL_H, ring.y));
});

function toggleSound() {
  const muted = sfx.toggleMute();
  el("btn-sound").firstChild.textContent = muted ? "Muted " : "Sound ";
  toast(muted ? "Sound off" : "Sound on", 1200);
}

el("btn-hint").addEventListener("click", useHint);
el("btn-pause").addEventListener("click", togglePause);
el("btn-restart").addEventListener("click", () => {
  game.score = game.sceneStartScore;
  startScene(game.sceneIndex, true);
});
el("btn-sound").addEventListener("click", toggleSound);
document.querySelectorAll("#scene-tabs .tab").forEach((tab) => {
  tab.addEventListener("click", () => startScene(Number(tab.dataset.scene), false));
});

// ---- showcase presets for screenshots (shots.json) ----

function applyShot(name) {
  const presets = {
    cover:  { scene: 1, found: ["star", "window", "lanternR", "teapot"], score: 1240, combo: 3, time: 107, hints: 2, mistakes: 2 },
    row:    { scene: 0, found: ["moon", "cat"], score: 300, combo: 2, time: 132, hints: 3, mistakes: 3, ring: { panel: 0, x: 196, y: 160 } },
    garden: { scene: 2, found: ["moon", "sign", "jars", "plant", "parasol"], score: 2180, combo: 4, time: 96, hints: 1, mistakes: 2, hint: "cat" },
    finale: { scene: 2, found: "all", score: 3420, combo: 8, time: 74, hints: 1, mistakes: 2 },
  };
  const preset = presets[name];
  if (!preset) return false;
  game.sceneIndex = preset.scene;
  game.found = new Set(preset.found === "all" ? scene().diffs : preset.found);
  game.score = preset.score;
  game.sceneStartScore = 0;
  game.combo = preset.combo;
  game.timeLeft = preset.time;
  game.hintsLeft = preset.hints;
  game.mistakesLeft = preset.mistakes;
  game.state = "playing";
  if (preset.ring) game.ring = { ...preset.ring, shown: true };
  if (preset.hint) { game.hintId = preset.hint; game.hintUntil = Infinity; }
  hideOverlay();
  hud.toast.hidden = true;
  if (name === "finale") {
    game.state = "won";
    showOverlay("The market is yours!",
      `All ${scene().diffs.length} differences found in Glass Garden.\nTime bonus +370 · hearts bonus +200\nScore ${game.score}\nBest score ${game.score}`,
      [["Play again from Lantern Row", () => startScene(0, false), true],
       ["Replay Glass Garden", () => startScene(2, false), false]]);
  }
  refreshHud();
  return true;
}

// ---- boot and loop ----

if (!shot || !applyShot(shot)) {
  game.sceneIndex = 0;
  game.timeLeft = scene().seconds;
  game.hintsLeft = scene().hints;
  game.state = "title";
  refreshHud();
  showOverlay("Twin Lantern Market",
    "Two pictures of the same market stall — almost.\n" +
    "Find every difference before the lanterns dim.\n" +
    "Three scenes, rising difficulty: 7, then 10, then 12 differences.\n" +
    "Click either picture, or hunt with the arrow keys and Enter.",
    [["Start hunting", () => startScene(0, false), true],
     ["Scene 2 · Harbor Dawn", () => startScene(1, false), false],
     ["Scene 3 · Glass Garden", () => startScene(2, false), false]]);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.state === "playing" && !shot) {
    game.timeLeft -= dt;
    const whole = Math.ceil(game.timeLeft);
    if (whole <= 10 && whole >= 1 && whole !== game.lastTickSecond) {
      game.lastTickSecond = whole;
      sfx.playTick();
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      endScene(false, "time");
    }
    refreshHud();
  }
  drawFrame(now, shot ? 0 : dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
