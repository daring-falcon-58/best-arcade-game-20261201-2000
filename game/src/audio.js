// Lumen Drift — sound, synthesized live with WebAudio. No audio files: every
// effect is an oscillator sweep, so the game loads nothing over the network.
// The context starts on the first user gesture; until then it stays silent.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx !== null && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    if (muted) return;
    const ac = ensure();
    if (ac === null) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, freqFrom), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted: () => muted,
    /** Pickup blip: pitch climbs with the chain, so a long chain sings. */
    pickup(chain) {
      const base = 420 + chain * 90;
      tone(base, base * 1.6, 0.12, 'sine', 0.16);
    },
    graze() {
      tone(1400, 1900, 0.07, 'triangle', 0.1);
    },
    dash() {
      tone(900, 180, 0.18, 'sawtooth', 0.08);
    },
    shatter() {
      tone(220, 60, 0.25, 'square', 0.14);
      tone(880, 1760, 0.12, 'sine', 0.1, 0.02);
    },
    hit() {
      tone(160, 40, 0.4, 'sawtooth', 0.2);
    },
    waveUp() {
      tone(523, 523, 0.09, 'triangle', 0.14);
      tone(659, 659, 0.09, 'triangle', 0.14, 0.09);
      tone(784, 784, 0.16, 'triangle', 0.16, 0.18);
    },
    fever() {
      [660, 830, 990, 1320].forEach((f, i) => tone(f, f, 0.1, 'sine', 0.12, i * 0.07));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.94, 0.22, 'triangle', 0.14, i * 0.16));
    },
    start() {
      tone(330, 660, 0.14, 'sine', 0.14);
    },
  };
}
