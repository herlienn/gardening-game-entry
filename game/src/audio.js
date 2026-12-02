// Tiny synthesised sounds for Sprout & Season: no audio files, just the
// Web Audio oscillator, so the game still loads nothing over the network.

let audioCtx = null;

function ctx() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function blip(freq, durMs, type, gain, whenMs = 0) {
  const ac = ctx();
  if (!ac) return;
  const t0 = ac.currentTime + whenMs / 1000;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + durMs / 1000);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + durMs / 1000 + 0.02);
}

/** Play a named effect. Muted when `muted` is true. */
export function playSound(name, muted) {
  if (muted) return;
  try {
    if (name === 'plant') blip(220, 90, 'triangle', 0.12);
    else if (name === 'water') {
      blip(520, 70, 'sine', 0.07);
      blip(660, 90, 'sine', 0.06, 70);
    } else if (name === 'harvest') {
      blip(440, 80, 'triangle', 0.12);
      blip(660, 110, 'triangle', 0.1, 80);
    } else if (name === 'coin') {
      blip(880, 90, 'sine', 0.1);
      blip(1320, 140, 'sine', 0.09, 90);
    } else if (name === 'click') blip(330, 50, 'square', 0.04);
    else if (name === 'error') blip(140, 140, 'sawtooth', 0.05);
  } catch {
    // Sound is garnish: a failure here never breaks the game.
  }
}
