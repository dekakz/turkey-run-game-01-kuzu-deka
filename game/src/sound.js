// All sound is synthesized with WebAudio: no audio files, no network. A tiny
// helper plays short oscillator notes, and each game moment has its own call:
// the gobble when the run starts, a rising blip for a jump, a bright ping for a
// pickup, a low thud for a hit, a falling sting for being caught, and a rising
// fanfare for escaping. M starts muted and stays that way.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  /** One note: an oscillator that slides from `from` Hz to `to` Hz over `seconds`. */
  function note(from, to, seconds, type, gain, when = 0) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    const start = audio.currentTime + when;
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    volume.gain.setValueAtTime(gain, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    gobble() {
      note(320, 180, 0.09, 'square', 0.12);
      note(260, 140, 0.11, 'square', 0.12, 0.1);
    },
    jump() {
      note(280, 620, 0.14, 'sine', 0.14);
    },
    pickup() {
      note(880, 1320, 0.09, 'sine', 0.12);
    },
    pie() {
      note(660, 990, 0.1, 'triangle', 0.14);
      note(990, 1320, 0.12, 'triangle', 0.12, 0.09);
    },
    hit() {
      note(160, 60, 0.22, 'sawtooth', 0.2);
    },
    spotted() {
      note(520, 340, 0.16, 'square', 0.1);
      note(340, 220, 0.2, 'square', 0.1, 0.14);
    },
    caught() {
      note(392, 370, 0.22, 'triangle', 0.16);
      note(370, 311, 0.22, 'triangle', 0.16, 0.2);
      note(311, 233, 0.4, 'triangle', 0.16, 0.4);
    },
    escaped() {
      note(523, 523, 0.14, 'triangle', 0.14);
      note(659, 659, 0.14, 'triangle', 0.14, 0.13);
      note(784, 784, 0.14, 'triangle', 0.14, 0.26);
      note(1047, 1047, 0.3, 'triangle', 0.16, 0.39);
    },
  };
}
