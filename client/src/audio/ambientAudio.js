// Gentle procedural nocturnal ambient piano/pad synthesizer via Web Audio API.
// Produces a calm Dmaj9 -> F#m7 -> Gmaj7 -> Asus4 progression with zero external audio assets.

const CHORDS = [
  // Dmaj9: D3, A3, E4, F#4, C#5
  [146.83, 220.0, 329.63, 369.99, 554.37],
  // F#m7: F#3, C#4, E4, A4
  [185.0, 277.18, 329.63, 440.0, 554.37],
  // Gmaj7: G2, D3, B3, F#4, A4
  [98.0, 146.83, 246.94, 369.99, 440.0],
  // Asus4 -> Aadd9: A2, E3, B3, D4, C#5
  [110.0, 164.81, 246.94, 293.66, 440.0],
];

class AmbientSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.playing = false;
    this.schedulerId = null;
    this.stepIndex = 0;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, this.ctx.currentTime);
      filter.Q.setValueAtTime(0.6, this.ctx.currentTime);

      const delay = this.ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.42, this.ctx.currentTime);
      const feedback = this.ctx.createGain();
      feedback.gain.setValueAtTime(0.32, this.ctx.currentTime);

      const wetGain = this.ctx.createGain();
      wetGain.gain.setValueAtTime(0.28, this.ctx.currentTime);

      filter.connect(this.masterGain);
      filter.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wetGain);
      wetGain.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);
      this.inputNode = filter;
    }

    return this.ctx;
  }

  playSoftNote(freq, duration = 3.8, volume = 0.045, offset = 0) {
    if (!this.ctx || !this.inputNode || !this.playing) return;
    const startTime = this.ctx.currentTime + offset;

    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq * 0.5, startTime);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.22, startTime);

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(volume, startTime + 0.14);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(noteGain);
    subOsc.connect(subGain);
    subGain.connect(noteGain);
    noteGain.connect(this.inputNode);

    osc.start(startTime);
    subOsc.start(startTime);
    osc.stop(startTime + duration + 0.1);
    subOsc.stop(startTime + duration + 0.1);
  }

  scheduleNextPhrase() {
    if (!this.playing) return;
    const chord = CHORDS[this.stepIndex % CHORDS.length];

    // Gentle warm bass root + arpeggiated felt-piano upper voices
    this.playSoftNote(chord[0], 5.4, 0.04, 0);
    this.playSoftNote(chord[1], 4.6, 0.032, 0.35);
    this.playSoftNote(chord[2], 4.2, 0.028, 0.95);
    this.playSoftNote(chord[3], 4.0, 0.026, 1.65);
    this.playSoftNote(chord[4], 4.4, 0.022, 2.55);

    this.stepIndex += 1;
  }

  async start() {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    if (this.playing) return true;
    this.playing = true;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(this.masterGain.gain.value, 0.0001),
      now
    );
    this.masterGain.gain.linearRampToValueAtTime(0.55, now + 1.0);

    this.scheduleNextPhrase();
    this.schedulerId = window.setInterval(() => {
      this.scheduleNextPhrase();
    }, 4200);

    return true;
  }

  stop() {
    this.playing = false;
    if (this.schedulerId) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(this.masterGain.gain.value, 0.0001),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.7);
    }
  }

  async toggle() {
    if (this.playing) {
      this.stop();
      return false;
    }
    return this.start();
  }
}

export const ambientAudio = new AmbientSoundEngine();
