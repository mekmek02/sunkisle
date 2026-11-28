// SUNKISLE's sound, synthesized in code: no audio files. A short thock for a dig, a pop for a
// place, a chime for a shard, a rising chime for a Liftbloom and a low groan as the isle sinks.
// Audio is locked until the first key or pointer press; every call is guarded, so a browser with
// no WebAudio (or one that refuses to start it) simply plays a silent game.
export function createSound() {
  let context = null;
  let master = null;

  function unlock() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      context = new AudioCtor();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      context = null;
    }
  }

  /** One shaped oscillator note: a glide from `from` to `to`, with an attack and a release. */
  function note(from, to, duration, type = 'sine', gain = 1, delay = 0) {
    if (!context) return;
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const env = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(env);
    env.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function play(name) {
    if (!context) return;
    try {
      if (context.state === 'suspended') context.resume().catch(() => {});
      if (name === 'dig') {
        note(150, 74, 0.1, 'triangle', 0.9);
        note(90, 52, 0.07, 'square', 0.25);
      } else if (name === 'place') {
        note(420, 640, 0.09, 'sine', 0.8);
      } else if (name === 'shard') {
        note(880, 880, 0.18, 'sine', 0.7);
        note(1320, 1320, 0.22, 'sine', 0.6, 0.07);
        note(1760, 1760, 0.3, 'sine', 0.5, 0.14);
      } else if (name === 'bloom') {
        note(330, 990, 0.42, 'sine', 0.7);
        note(495, 1485, 0.5, 'triangle', 0.35, 0.06);
      } else if (name === 'sink') {
        note(110, 42, 0.55, 'sawtooth', 0.5);
        note(70, 34, 0.7, 'sine', 0.6, 0.05);
      }
    } catch {
      // A failed sound must never take the game with it.
    }
  }

  return { unlock, play };
}
