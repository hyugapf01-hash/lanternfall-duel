// Tiny WebAudio synth: every sound is an oscillator envelope, no files.
// Sounds are created lazily on the first user gesture, and M / the speaker
// button mutes everything.

let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slide = 0, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0.07, { type: 'triangle', gain: 0.08 }); },
  select() { tone(880, 0.08, { type: 'triangle', gain: 0.07 }); },
  draw() { tone(520, 0.12, { type: 'sine', gain: 0.06, slide: 240 }); },
  play() { tone(392, 0.16, { type: 'triangle', gain: 0.14 }); tone(587, 0.2, { type: 'triangle', gain: 0.1, delay: 0.05 }); },
  chain(n) { const base = 523 * Math.pow(1.122, Math.min(n, 6)); tone(base, 0.18, { type: 'triangle', gain: 0.13 }); tone(base * 1.5, 0.24, { type: 'triangle', gain: 0.1, delay: 0.06 }); },
  hit() { tone(160, 0.18, { type: 'square', gain: 0.1, slide: -90 }); tone(90, 0.22, { type: 'sine', gain: 0.16, slide: -40 }); },
  heroHit() { tone(220, 0.25, { type: 'sawtooth', gain: 0.09, slide: -140 }); tone(110, 0.3, { type: 'sine', gain: 0.18, slide: -50 }); },
  death() { tone(440, 0.35, { type: 'triangle', gain: 0.11, slide: -300 }); },
  heal() { tone(523, 0.2, { type: 'sine', gain: 0.09 }); tone(784, 0.3, { type: 'sine', gain: 0.09, delay: 0.09 }); },
  spark() { tone(1200, 0.14, { type: 'sawtooth', gain: 0.06, slide: -800 }); },
  ward() { tone(990, 0.16, { type: 'sine', gain: 0.1 }); tone(1320, 0.2, { type: 'sine', gain: 0.07, delay: 0.05 }); },
  error() { tone(196, 0.16, { type: 'square', gain: 0.07 }); },
  turn() { tone(440, 0.14, { type: 'triangle', gain: 0.08 }); tone(659, 0.18, { type: 'triangle', gain: 0.08, delay: 0.08 }); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, { type: 'triangle', gain: 0.13, delay: i * 0.13 })); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, { type: 'triangle', gain: 0.12, delay: i * 0.16 })); },
};
