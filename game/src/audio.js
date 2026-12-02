// Moonwell Garden — every sound is synthesized here with WebAudio.
// No audio files, no network: soft pentatonic music, water noise and harvest chimes.

export function createGardenAudio() {
  let context = null;
  let master = null;
  let musicBus = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.42;
      master.connect(context.destination);
      musicBus = context.createGain();
      musicBus.gain.value = 0.24;
      musicBus.connect(master);
      return context;
    } catch {
      return null;
    }
  }

  function scheduleTone(frequency, duration, options = {}) {
    const audio = ensureContext();
    if (!audio) return;
    const {
      type = 'sine',
      volume = 0.12,
      attack = 0.01,
      release = duration * 0.8,
      when = 0,
      slideTo = null,
      bus = master,
    } = options;
    try {
      const start = audio.currentTime + when;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration + release);
      oscillator.connect(gain);
      gain.connect(bus);
      oscillator.start(start);
      oscillator.stop(start + duration + release + 0.05);
    } catch {
      // Audio is a garnish; a blocked context never interrupts the garden.
    }
  }

  function scheduleNoise(duration, options = {}) {
    const audio = ensureContext();
    if (!audio) return;
    const { volume = 0.08, filter = 1400, when = 0, type = 'lowpass' } = options;
    try {
      const frames = Math.max(1, Math.floor(audio.sampleRate * duration));
      const buffer = audio.createBuffer(1, frames, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frames; i += 1) {
        const fade = 1 - i / frames;
        data[i] = (Math.random() * 2 - 1) * fade;
      }
      const source = audio.createBufferSource();
      source.buffer = buffer;
      const filterNode = audio.createBiquadFilter();
      filterNode.type = type;
      filterNode.frequency.value = filter;
      const gain = audio.createGain();
      gain.gain.value = volume;
      source.connect(filterNode);
      filterNode.connect(gain);
      gain.connect(master);
      source.start(audio.currentTime + when);
    } catch {
      // Ignore a context that cannot build a buffer.
    }
  }

  function unlock() {
    const audio = ensureContext();
    if (!audio) return false;
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    return true;
  }

  function startMusic() {
    if (!unlock() || musicTimer) return;
    const melody = [392, 440, 523.25, 587.33, 659.25, 523.25, 440, 392, 329.63, 392, 440, 523.25];
    musicTimer = window.setInterval(() => {
      if (!context || muted) return;
      const note = melody[musicStep % melody.length];
      scheduleTone(note, 0.55, {
        type: 'triangle',
        volume: 0.045,
        attack: 0.02,
        release: 0.7,
        bus: musicBus,
      });
      if (musicStep % 6 === 0) {
        scheduleTone(note / 2, 1.8, {
          type: 'sine',
          volume: 0.04,
          attack: 0.5,
          release: 1.6,
          bus: musicBus,
        });
      }
      if (musicStep % 12 === 0) {
        scheduleTone(note * 2, 0.9, {
          type: 'sine',
          volume: 0.02,
          attack: 0.3,
          release: 1.2,
          bus: musicBus,
        });
      }
      musicStep += 1;
    }, 460);
  }

  function stopMusic() {
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function setMuted(next) {
    muted = next;
    if (master && context) {
      master.gain.setTargetAtTime(muted ? 0 : 0.42, context.currentTime, 0.05);
    }
  }

  const api = {
    unlock,
    startMusic,
    stopMusic,
    setMuted,
    isMuted: () => muted,
    click() {
      scheduleTone(560, 0.06, { type: 'square', volume: 0.025 });
    },
    plant() {
      scheduleTone(330, 0.12, { type: 'triangle', volume: 0.09 });
      scheduleTone(494, 0.18, { type: 'sine', volume: 0.07, when: 0.08 });
    },
    water() {
      scheduleNoise(0.34, { volume: 0.1, filter: 1800 });
      scheduleTone(700, 0.22, { type: 'sine', volume: 0.045, slideTo: 380 });
    },
    moonwater() {
      scheduleNoise(0.45, { volume: 0.07, filter: 2600, type: 'highpass' });
      [523.25, 783.99, 1046.5].forEach((note, index) => {
        scheduleTone(note, 0.45, { type: 'sine', volume: 0.05, when: index * 0.09 });
      });
    },
    harvest() {
      [523.25, 659.25, 783.99].forEach((note, index) => {
        scheduleTone(note, 0.28, { type: 'triangle', volume: 0.075, when: index * 0.07 });
      });
    },
    day() {
      [392, 329.63, 261.63].forEach((note, index) => {
        scheduleTone(note, 0.5, { type: 'sine', volume: 0.07, when: index * 0.14 });
      });
      scheduleNoise(0.8, { volume: 0.03, filter: 700 });
    },
    moonwell() {
      [659.25, 987.77, 1318.5].forEach((note, index) => {
        scheduleTone(note, 0.5, { type: 'sine', volume: 0.04, when: index * 0.08 });
      });
    },
    seasonEnd() {
      [261.63, 329.63, 392, 523.25].forEach((note, index) => {
        scheduleTone(note, 1.3, { type: 'sine', volume: 0.07, when: index * 0.18 });
      });
    },
    error() {
      scheduleTone(180, 0.12, { type: 'sawtooth', volume: 0.03 });
    },
  };
  return api;
}
