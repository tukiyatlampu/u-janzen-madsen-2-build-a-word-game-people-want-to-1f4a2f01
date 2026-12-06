// Tiny WebAudio sound effects, synthesized with oscillators — no sound files, no
// network. Silent until the first user gesture unlocks the audio context.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, startAt, dur, type, vol) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, ac.currentTime + startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + startAt + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(ac.currentTime + startAt);
      osc.stop(ac.currentTime + startAt + dur);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    click() {
      tone(660, 0, 0.06, 'triangle', 0.08);
    },
    forge(points) {
      const base = 440 + Math.min(440, points / 4);
      tone(base, 0, 0.1, 'triangle', 0.12);
      tone(base * 1.25, 0.07, 0.12, 'triangle', 0.12);
      tone(base * 1.5, 0.14, 0.16, 'triangle', 0.1);
    },
    invalid() {
      tone(160, 0, 0.18, 'sawtooth', 0.08);
      tone(120, 0.05, 0.2, 'sawtooth', 0.06);
    },
    heatUp() {
      tone(880, 0, 0.08, 'sine', 0.1);
      tone(1174, 0.08, 0.14, 'sine', 0.1);
    },
    hall() {
      tone(523, 0, 0.12, 'triangle', 0.12);
      tone(659, 0.1, 0.12, 'triangle', 0.12);
      tone(784, 0.2, 0.2, 'triangle', 0.12);
    },
    over() {
      tone(392, 0, 0.15, 'triangle', 0.1);
      tone(523, 0.12, 0.15, 'triangle', 0.1);
      tone(659, 0.24, 0.3, 'triangle', 0.1);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
