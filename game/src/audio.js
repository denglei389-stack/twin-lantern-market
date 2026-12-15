// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
// The context is created lazily on the first user gesture so the page
// never autoplays anything.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = "sine", gain = 0.16) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A bright two-note chime; pitch climbs with the combo so a streak sounds
// like it is going somewhere.
export function playFind(combo) {
  const base = 660 * Math.pow(2, Math.min(combo - 1, 7) / 12);
  tone(base, 0, 0.22, "sine", 0.18);
  tone(base * 1.5, 0.07, 0.3, "sine", 0.16);
  tone(base * 2, 0.14, 0.34, "triangle", 0.08);
}

export function playWrong() {
  tone(196, 0, 0.22, "square", 0.05);
  tone(147, 0.1, 0.3, "square", 0.05);
}

export function playHint() {
  tone(880, 0, 0.16, "triangle", 0.12);
  tone(1174, 0.1, 0.22, "triangle", 0.1);
}

export function playTick() {
  tone(1046, 0, 0.07, "sine", 0.07);
}

export function playWin() {
  [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.42, "triangle", 0.15));
}

export function playLose() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.4, "triangle", 0.13));
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
