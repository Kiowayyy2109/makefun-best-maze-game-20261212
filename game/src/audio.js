// Synthesized gamelan colour for The Batik Labyrinth: saron-like metallophone
// plucks on a pelog-flavoured scale, a soft kempul gong for the gate, and a
// low shadow thud when a guard catches you. No audio files, all WebAudio.
const SCALE = [261.63, 293.66, 311.13, 392.0, 440.0, 523.25, 587.33, 622.25];

export function createAudio() {
  let ctx = null;
  let muted = false;
  let noteIndex = 0;

  function ensureContext() {
    if (!ctx && typeof window !== 'undefined' && window.AudioContext) {
      ctx = new window.AudioContext();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function pluck(freq, seconds, gainValue, type = 'triangle') {
    if (muted || !ensureContext()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
    // Bright metallic partial, the saron shimmer.
    const partial = ctx.createOscillator();
    const partialGain = ctx.createGain();
    partial.type = 'sine';
    partial.frequency.value = freq * 2.76;
    partialGain.gain.setValueAtTime(gainValue * 0.35, t);
    partialGain.gain.exponentialRampToValueAtTime(0.0001, t + seconds * 0.45);
    partial.connect(partialGain).connect(ctx.destination);
    partial.start(t);
    partial.stop(t + seconds * 0.5);
  }

  return {
    get muted() { return muted; },
    unlock() { ensureContext(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    stepNote() {
      noteIndex = (noteIndex + 1) % SCALE.length;
      pluck(SCALE[noteIndex] * 2, 0.28, 0.028);
    },
    cantingChime(held) {
      pluck(SCALE[3 + held] * 2, 0.9, 0.09);
      pluck(SCALE[3 + held] * 3, 0.6, 0.04, 'sine');
    },
    gateGong() {
      pluck(130.81, 2.4, 0.16, 'sine');
      pluck(196.0, 1.8, 0.08, 'sine');
      pluck(523.25, 1.2, 0.06);
    },
    caughtThud() {
      pluck(82.41, 0.7, 0.14, 'sine');
      pluck(110.0, 0.5, 0.08, 'sawtooth');
    },
    victoryArpeggio() {
      SCALE.forEach((freq, i) => {
        setTimeout(() => pluck(freq * 2, 1.0, 0.07), i * 130);
      });
    },
  };
}
