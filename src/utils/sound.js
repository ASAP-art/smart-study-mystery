// Web Audio API lightweight synthesizer for zero-asset SFX & 3 Distinct Room BGM Tracks
let audioCtx = null;
let sfxMuted = false;

// BGM state
let bgmEnabled = true;
let bgmPlaying = false;
let currentTrackRoom = 'room_study';
let bgmMasterGain = null;
let bgmFilter = null;
let bgmTimer = null;
let bgmStep = 0;
let bgmNodes = [];

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone({ freq, endFreq, duration = 0.12, type = 'sine', gain = 0.12, delay = 0 }) {
  if (sfxMuted) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }
  vol.gain.setValueAtTime(gain, now);
  vol.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(vol);
  vol.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

// --- TRACK 1: 2F Smart Study (D-minor solitary neo-noir piano + snowstorm wind) ---
const STUDY_MELODY = [
  293.66, 349.23, 440.0, 466.16, 440.0, 0, 392.0, 349.23,
  329.63, 293.66, 261.63, 293.66, 0, 349.23, 329.63, 0,
];
const STUDY_BASS = [73.42, 73.42, 58.27, 58.27, 65.41, 65.41, 55.0, 55.0];

// --- TRACK 2: 1F Main Lounge (A-minor tense jazz chamber / psychological interrogation) ---
const LOUNGE_MELODY = [
  440.0, 0, 523.25, 493.88, 392.0, 0, 329.63, 0,
  349.23, 440.0, 392.0, 329.63, 311.13, 329.63, 0, 0,
];
const LOUNGE_WALKING_BASS = [
  110.0, 130.81, 146.83, 155.56, // A2 C3 D3 Eb3 (noir blues walk)
  164.81, 146.83, 130.81, 123.47, // E3 D3 C3 B2
  87.31, 110.0, 130.81, 110.0,   // F2 A2 C3 A2
  82.41, 98.0, 103.83, 110.0,    // E2 G2 G#2 A2
];

// --- TRACK 3: Underground Server Room (C-minor cyber thriller synth pulse + server hum) ---
const SERVER_ARP = [
  130.81, 155.56, 196.0, 246.94, 196.0, 155.56, 130.81, 123.47,
  130.81, 155.56, 207.65, 261.63, 207.65, 196.0, 155.56, 146.83,
];

function playSoftNote(ctx, dest, freq, duration = 1.6, peakGain = 0.055, wave = 'triangle') {
  if (!freq) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const vol = ctx.createGain();

  osc.type = wave;
  osc2.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  osc2.frequency.setValueAtTime(freq * 2, now);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.16, now);

  vol.gain.setValueAtTime(0.0001, now);
  vol.gain.linearRampToValueAtTime(peakGain, now + 0.025);
  vol.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  osc.connect(vol);
  osc2.connect(overtoneGain);
  overtoneGain.connect(vol);
  vol.connect(dest);

  osc.start(now);
  osc2.start(now);
  osc.stop(now + duration + 0.05);
  osc2.stop(now + duration + 0.05);
}

function playSynthPulse(ctx, dest, freq, duration = 0.28, peakGain = 0.045) {
  if (!freq) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freq, now);

  vol.gain.setValueAtTime(0.0001, now);
  vol.gain.linearRampToValueAtTime(peakGain, now + 0.01);
  vol.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  osc.connect(vol);
  vol.connect(dest);
  osc.start(now);
  osc.stop(now + duration + 0.04);
}

function playSubTick(ctx, dest, isAccent) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(isAccent ? 1200 : 800, now);
  vol.gain.setValueAtTime(isAccent ? 0.018 : 0.009, now);
  vol.gain.exponentialRampToValueAtTime(0.0005, now + 0.035);
  osc.connect(vol);
  vol.connect(dest);
  osc.start(now);
  osc.stop(now + 0.04);
}

function createNoiseNode(ctx, cutoffHz, gainVal) {
  const bufferSize = ctx.sampleRate * 2;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    data[i] = (lastOut + 0.02 * white) / 1.02;
    lastOut = data[i];
    data[i] *= 1.8;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoffHz, ctx.currentTime);

  const g = ctx.createGain();
  g.gain.setValueAtTime(gainVal, ctx.currentTime);

  src.connect(filter);
  filter.connect(g);
  return { src, output: g };
}

function startTrackInternal(roomId) {
  const ctx = ensureCtx();
  if (!ctx) return;

  bgmPlaying = true;
  currentTrackRoom = roomId;
  bgmStep = 0;

  bgmMasterGain = ctx.createGain();
  bgmMasterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  bgmMasterGain.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 1.2);

  bgmFilter = ctx.createBiquadFilter();
  bgmFilter.type = 'lowpass';
  bgmFilter.frequency.setValueAtTime(
    roomId === 'room_server' ? 750 : roomId === 'room_lounge' ? 1500 : 1200,
    ctx.currentTime,
  );

  bgmFilter.connect(bgmMasterGain);
  bgmMasterGain.connect(ctx.destination);

  if (roomId === 'room_lounge') {
    // 1F Main Lounge: Warm fireplace rumble + A-minor jazz walking bass & smoky chords
    const fireNoise = createNoiseNode(ctx, 320, 0.022);
    fireNoise.output.connect(bgmMasterGain);
    fireNoise.src.start();

    const warmPad = ctx.createOscillator();
    warmPad.type = 'sine';
    warmPad.frequency.setValueAtTime(220.0, ctx.currentTime); // A3
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.018, ctx.currentTime);
    warmPad.connect(padGain);
    padGain.connect(bgmFilter);
    warmPad.start();

    bgmNodes = [fireNoise.src, warmPad];

    const tick = () => {
      if (!bgmPlaying || !bgmFilter) return;
      const mel = LOUNGE_MELODY[bgmStep % LOUNGE_MELODY.length];
      const bass = LOUNGE_WALKING_BASS[bgmStep % LOUNGE_WALKING_BASS.length];
      playSoftNote(ctx, bgmFilter, bass, 0.55, 0.06, 'triangle'); // crisp pizzicato walking bass
      if (mel) {
        playSoftNote(ctx, bgmFilter, mel, 1.3, 0.045, 'sine');
      }
      bgmStep += 1;
    };
    tick();
    bgmTimer = window.setInterval(tick, 620);
  } else if (roomId === 'room_server') {
    // Underground Server Room: Cold cooling-fan hum + C-minor thriller synth arp + clock tick
    const fanNoise = createNoiseNode(ctx, 180, 0.045);
    fanNoise.output.connect(bgmMasterGain);
    fanNoise.src.start();

    const subHum = ctx.createOscillator();
    subHum.type = 'sine';
    subHum.frequency.setValueAtTime(65.41, ctx.currentTime); // C2 deep server hum
    const humGain = ctx.createGain();
    humGain.gain.setValueAtTime(0.04, ctx.currentTime);
    subHum.connect(humGain);
    humGain.connect(bgmMasterGain);
    subHum.start();

    bgmNodes = [fanNoise.src, subHum];

    const tick = () => {
      if (!bgmPlaying || !bgmFilter) return;
      const arp = SERVER_ARP[bgmStep % SERVER_ARP.length];
      playSynthPulse(ctx, bgmFilter, arp, 0.28, 0.036);
      playSubTick(ctx, bgmMasterGain, bgmStep % 4 === 0);
      bgmStep += 1;
    };
    tick();
    bgmTimer = window.setInterval(tick, 340);
  } else {
    // 2F Smart Study: Snowstorm wind + D-minor solitary noir piano
    const windNoise = createNoiseNode(ctx, 240, 0.03);
    windNoise.output.connect(bgmMasterGain);
    windNoise.src.start();

    const padOsc = ctx.createOscillator();
    padOsc.type = 'sine';
    padOsc.frequency.setValueAtTime(146.83, ctx.currentTime); // D3
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.025, ctx.currentTime);
    padOsc.connect(padGain);
    padGain.connect(bgmFilter);
    padOsc.start();

    bgmNodes = [windNoise.src, padOsc];

    const tick = () => {
      if (!bgmPlaying || !bgmFilter) return;
      const melodyFreq = STUDY_MELODY[bgmStep % STUDY_MELODY.length];
      playSoftNote(ctx, bgmFilter, melodyFreq, 1.9, 0.052, 'triangle');
      if (bgmStep % 2 === 0) {
        const bassFreq = STUDY_BASS[Math.floor(bgmStep / 2) % STUDY_BASS.length];
        playSoftNote(ctx, bgmFilter, bassFreq, 2.6, 0.062, 'triangle');
      }
      bgmStep += 1;
    };
    tick();
    bgmTimer = window.setInterval(tick, 820);
  }
}

export const bgm = {
  start(roomId = 'room_study') {
    if (!bgmEnabled) return;
    if (bgmPlaying && currentTrackRoom === roomId) return;
    if (bgmPlaying) this.stop();
    startTrackInternal(roomId);
  },

  stop() {
    bgmPlaying = false;
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    for (const node of bgmNodes) {
      try {
        node.stop();
      } catch {
        // ignore
      }
    }
    bgmNodes = [];
    if (bgmMasterGain && audioCtx) {
      try {
        bgmMasterGain.disconnect();
      } catch {
        // ignore
      }
    }
    bgmMasterGain = null;
    bgmFilter = null;
  },

  setRoomMood(roomId) {
    if (!bgmEnabled) return;
    if (bgmPlaying && currentTrackRoom === roomId) return;
    this.stop();
    startTrackInternal(roomId);
  },

  setEnabled(enabled, roomId = 'room_study') {
    bgmEnabled = enabled;
    if (enabled) {
      this.start(roomId);
    } else {
      this.stop();
    }
  },

  isEnabled() {
    return bgmEnabled;
  },
};

export const sfx = {
  setMuted(value) {
    sfxMuted = value;
  },
  isMuted() {
    return sfxMuted;
  },
  click() {
    playTone({ freq: 520, endFreq: 380, duration: 0.06, type: 'triangle', gain: 0.07 });
  },
  pageFlip() {
    if (sfxMuted) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    // Crisp paper rustle burst + subtle stamp thud
    const len = Math.floor(ctx.sampleRate * 0.13);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, ctx.currentTime);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.13);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    // Subtle stamp thud 180ms later
    playTone({ freq: 115, endFreq: 55, duration: 0.08, type: 'triangle', gain: 0.08, delay: 0.18 });
  },
  clue() {
    playTone({ freq: 660, duration: 0.11, type: 'sine', gain: 0.11, delay: 0 });
    playTone({ freq: 880, duration: 0.18, type: 'sine', gain: 0.12, delay: 0.08 });
  },
  unlock() {
    playTone({ freq: 440, duration: 0.08, type: 'square', gain: 0.06, delay: 0 });
    playTone({ freq: 587, duration: 0.09, type: 'triangle', gain: 0.1, delay: 0.07 });
    playTone({ freq: 880, duration: 0.2, type: 'sine', gain: 0.12, delay: 0.14 });
  },
  error() {
    playTone({ freq: 180, endFreq: 110, duration: 0.24, type: 'sawtooth', gain: 0.1 });
  },
  heartBreak() {
    playTone({ freq: 140, endFreq: 65, duration: 0.35, type: 'sawtooth', gain: 0.15, delay: 0 });
    playTone({ freq: 95, endFreq: 55, duration: 0.3, type: 'triangle', gain: 0.16, delay: 0.12 });
  },
  breakThrough() {
    playTone({ freq: 523, duration: 0.12, type: 'triangle', gain: 0.12, delay: 0 });
    playTone({ freq: 659, duration: 0.12, type: 'triangle', gain: 0.12, delay: 0.08 });
    playTone({ freq: 784, duration: 0.26, type: 'sine', gain: 0.15, delay: 0.16 });
  },
  culpritDramatic() {
    playTone({ freq: 196, duration: 0.35, type: 'sawtooth', gain: 0.12, delay: 0 });
    playTone({ freq: 392, duration: 0.35, type: 'triangle', gain: 0.14, delay: 0.06 });
    playTone({ freq: 587, duration: 0.45, type: 'sine', gain: 0.15, delay: 0.14 });
    playTone({ freq: 784, duration: 0.55, type: 'sine', gain: 0.16, delay: 0.22 });
  },
};
