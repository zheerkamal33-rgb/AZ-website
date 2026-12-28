/**
 * RozhEx sound: a calm generative ambient soundtrack plus interface effects,
 * all synthesized live with the Web Audio API (no audio files, no licensing).
 *
 * The effects are part of the same piece of music:
 * - same key (D major pentatonic) and the chord that is playing right now,
 * - same reverb space and a tempo-synced echo,
 * - the soundtrack dips gently under each effect, then swells back.
 *
 * Browsers only allow audio after the visitor's first click, tap or key press,
 * so the soundtrack starts (with a slow fade-in) on that first interaction.
 * One toggle in the nav mutes both; the choice is stored in localStorage.
 */

export type SoundName = "tap" | "open" | "close" | "swipe" | "success" | "error";

export const SOUND_STORAGE_KEY = "az-sound";

/* ---------- Music definition ---------- */

const BPM = 64;
const BEAT = 60 / BPM;
const CHORD_BEATS = 8;
const CHORD_DUR = BEAT * CHORD_BEATS;
const STEP = BEAT / 2; // eighth-note grid for the melody
const LOOKAHEAD = 0.6;

/** D major pentatonic pitch classes: D E F# A B. Everything is drawn from these. */
const PENTATONIC = new Set([2, 4, 6, 9, 11]);

/** Dmaj9 → Bm11 → Gmaj9(♯11) → Asus2, voiced low and open. */
const CHORDS = [
  { bass: 38, pad: [57, 61, 64, 66] },
  { bass: 35, pad: [54, 57, 61, 62] },
  { bass: 43, pad: [59, 62, 66, 69] },
  { bass: 45, pad: [57, 59, 61, 64] },
].map((chord) => {
  const classes = new Set([chord.bass, ...chord.pad].map((n) => n % 12));
  const melody: number[] = [];
  for (let n = 69; n <= 88; n += 1) {
    if (classes.has(n % 12) && PENTATONIC.has(n % 12)) melody.push(n);
  }
  return { ...chord, melody };
});

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/* ---------- Levels ---------- */

const MASTER_LEVEL = 0.55;
const MUSIC_LEVEL = 0.32;
const FX_LEVEL = 2.6;
const FADE_IN = 4.5;
const FADE_OUT = 1.4;

/* ---------- Engine state ---------- */

type Engine = {
  ac: AudioContext;
  master: GainNode;
  music: GainNode; // fade in/out of the soundtrack
  duck: GainNode; // dips under effects
  fx: GainNode;
  reverb: GainNode; // send into the shared space
  echo: GainNode; // send into the tempo-synced delay
  noise: AudioBuffer;
};

let engine: Engine | null = null;
let playing = false;
let origin = 0; // audio time of the first chord
let nextChord = 0;
let chordIndex = 0;
let nextStep = 0;
let melodyAt = 4;
let timer: ReturnType<typeof setInterval> | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;
let lastFx = 0;
const listeners = new Set<() => void>();

/* ---------- Preference ---------- */

export function soundEnabled() {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(on: boolean) {
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, on ? "on" : "off");
  } catch {
    /* ignore */
  }
  if (on) startMusic();
  else stopMusic();
  listeners.forEach((listener) => listener());
}

export function subscribeSound(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === SOUND_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/* ---------- Audio graph ---------- */

function impulse(ac: AudioContext, seconds: number, decay: number) {
  const length = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(2, length, ac.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** decay;
    }
  }
  return buffer;
}

function getEngine() {
  if (engine) return engine;
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  const ac = new Ctor();
  const master = ac.createGain();
  master.gain.value = MASTER_LEVEL;
  const warmth = ac.createBiquadFilter();
  warmth.type = "lowpass";
  warmth.frequency.value = 6500;
  const glue = ac.createDynamicsCompressor();
  glue.threshold.value = -12;
  glue.knee.value = 18;
  glue.ratio.value = 3;
  glue.attack.value = 0.02;
  glue.release.value = 0.4;
  master.connect(warmth).connect(glue).connect(ac.destination);

  // Shared room: long, soft tail.
  const convolver = ac.createConvolver();
  convolver.buffer = impulse(ac, 4.8, 2.6);
  const reverb = ac.createGain();
  reverb.gain.value = 1;
  const reverbOut = ac.createGain();
  reverbOut.gain.value = 0.55;
  reverb.connect(convolver).connect(reverbOut).connect(master);

  // Dotted-eighth echo locked to the soundtrack tempo.
  const delay = ac.createDelay(2);
  delay.delayTime.value = BEAT * 0.75;
  const feedback = ac.createGain();
  feedback.gain.value = 0.32;
  const darken = ac.createBiquadFilter();
  darken.type = "lowpass";
  darken.frequency.value = 2600;
  const echo = ac.createGain();
  const echoOut = ac.createGain();
  echoOut.gain.value = 0.5;
  echo.connect(delay);
  delay.connect(darken).connect(feedback).connect(delay);
  darken.connect(echoOut);
  echoOut.connect(master);
  echoOut.connect(reverb);

  const duck = ac.createGain();
  const music = ac.createGain();
  music.gain.value = 0;
  music.connect(duck).connect(master);
  const musicSend = ac.createGain();
  musicSend.gain.value = 0.7;
  duck.connect(musicSend).connect(reverb);

  const fx = ac.createGain();
  fx.gain.value = FX_LEVEL;
  fx.connect(master);
  const fxSend = ac.createGain();
  fxSend.gain.value = 0.5;
  fx.connect(fxSend).connect(reverb);

  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;

  engine = { ac, master, music, duck, fx, reverb, echo, noise };
  return engine;
}

function wake(e: Engine) {
  if (e.ac.state === "suspended") void e.ac.resume();
}

/* ---------- Instruments ---------- */

function pad(e: Engine, at: number, chord: (typeof CHORDS)[number]) {
  const { ac } = e;
  const hold = CHORD_DUR;
  const attack = 2.8;
  const release = 3.4;
  const end = at + hold + release;

  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 0.6;
  filter.frequency.setValueAtTime(520, at);
  filter.frequency.linearRampToValueAtTime(1150, at + hold * 0.55);
  filter.frequency.linearRampToValueAtTime(700, end);
  const level = ac.createGain();
  level.gain.setValueAtTime(0.0001, at);
  level.gain.linearRampToValueAtTime(1, at + attack);
  level.gain.setValueAtTime(1, at + hold);
  level.gain.linearRampToValueAtTime(0.0001, end);
  filter.connect(level).connect(e.music);

  chord.pad.forEach((note, i) => {
    [-1, 1].forEach((side) => {
      const osc = ac.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = hz(note);
      osc.detune.value = side * (5 + i);
      const g = ac.createGain();
      g.gain.value = 0.03;
      const pan = ac.createStereoPanner();
      pan.pan.value = side * 0.45;
      osc.connect(g).connect(pan).connect(filter);
      osc.start(at);
      osc.stop(end + 0.05);
    });
  });

  const bass = ac.createOscillator();
  bass.type = "sine";
  bass.frequency.value = hz(chord.bass);
  const bassGain = ac.createGain();
  bassGain.gain.setValueAtTime(0.0001, at);
  bassGain.gain.linearRampToValueAtTime(0.16, at + 2);
  bassGain.gain.setValueAtTime(0.16, at + hold);
  bassGain.gain.linearRampToValueAtTime(0.0001, end);
  bass.connect(bassGain).connect(e.music);
  bass.start(at);
  bass.stop(end + 0.05);
}

/** Glassy bell: sine with soft upper partials. Used by both music and effects. */
function bell(
  e: Engine,
  at: number,
  midi: number,
  { gain, decay, dest, pan = 0, echo = 0 }: {
    gain: number;
    decay: number;
    dest: AudioNode;
    pan?: number;
    echo?: number;
  },
) {
  const { ac } = e;
  const out = ac.createGain();
  out.gain.setValueAtTime(0.0001, at);
  out.gain.exponentialRampToValueAtTime(gain, at + 0.008);
  out.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  const panner = ac.createStereoPanner();
  panner.pan.value = pan;
  out.connect(panner).connect(dest);
  if (echo) {
    const send = ac.createGain();
    send.gain.value = echo;
    panner.connect(send).connect(e.echo);
  }
  [
    [1, 1, 1],
    [2, 0.22, 0.45],
    [3, 0.06, 0.2],
  ].forEach(([ratio, level, life]) => {
    const osc = ac.createOscillator();
    osc.type = "sine";
    osc.frequency.value = hz(midi) * ratio;
    const g = ac.createGain();
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay * life);
    osc.connect(g).connect(out);
    osc.start(at);
    osc.stop(at + decay + 0.05);
  });
}

function whoosh(e: Engine, at: number, from: number, to: number, duration: number, volume: number) {
  const { ac } = e;
  const src = ac.createBufferSource();
  src.buffer = e.noise;
  const band = ac.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 1.1;
  band.frequency.setValueAtTime(from, at);
  band.frequency.exponentialRampToValueAtTime(to, at + duration);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(volume, at + duration * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  src.connect(band).connect(g).connect(e.fx);
  src.start(at, Math.random() * 0.5);
  src.stop(at + duration + 0.05);
}

/* ---------- Soundtrack scheduler ---------- */

function currentChord() {
  if (!engine || !playing) return CHORDS[0];
  const elapsed = Math.max(0, engine.ac.currentTime - origin);
  return CHORDS[Math.floor(elapsed / CHORD_DUR) % CHORDS.length];
}

/** Gentle random walk through the current chord's melody notes. */
function walk(chord: (typeof CHORDS)[number], range = 2) {
  const notes = chord.melody;
  melodyAt = Math.min(notes.length - 1, Math.max(0, melodyAt + Math.round((Math.random() * 2 - 1) * range)));
  return notes[melodyAt];
}

function schedule() {
  const e = engine;
  if (!e || !playing) return;
  const horizon = e.ac.currentTime + LOOKAHEAD;
  // After a stall (e.g. a backgrounded tab), skip ahead rather than pile up.
  if (nextChord < e.ac.currentTime - 1) {
    const skipped = Math.ceil((e.ac.currentTime - nextChord) / CHORD_DUR);
    nextChord += skipped * CHORD_DUR;
    chordIndex = (chordIndex + skipped) % CHORDS.length;
    nextStep = nextChord;
  }
  while (nextChord < horizon) {
    pad(e, nextChord, CHORDS[chordIndex]);
    chordIndex = (chordIndex + 1) % CHORDS.length;
    nextChord += CHORD_DUR;
  }
  while (nextStep < horizon) {
    const stepInChord = Math.round(((nextStep - origin) % CHORD_DUR) / STEP);
    const chance = stepInChord === 0 ? 0.75 : stepInChord % 2 === 0 ? 0.3 : 0.12;
    if (Math.random() < chance) {
      const chord = CHORDS[Math.floor((nextStep - origin + 0.01) / CHORD_DUR) % CHORDS.length];
      bell(e, nextStep, walk(chord), {
        gain: 0.05 + Math.random() * 0.03,
        decay: 2.6,
        dest: e.music,
        pan: Math.random() * 1 - 0.5,
        echo: 0.6,
      });
    }
    nextStep += STEP;
  }
}

export function startMusic() {
  if (!soundEnabled()) return;
  const e = getEngine();
  if (!e) return;
  wake(e);
  // Already playing: every later gesture only needs wake() (unlocks audio
  // if an earlier gesture did not count as user activation, e.g. a scroll).
  if (playing && !stopTimer) return;
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = null;
  }
  const now = e.ac.currentTime;
  e.music.gain.cancelScheduledValues(now);
  e.music.gain.setValueAtTime(e.music.gain.value, now);
  e.music.gain.linearRampToValueAtTime(MUSIC_LEVEL, now + FADE_IN);
  if (playing) return;
  playing = true;
  origin = now + 0.1;
  nextChord = origin;
  nextStep = origin;
  chordIndex = 0;
  schedule();
  timer = setInterval(schedule, 150);
}

export function stopMusic() {
  const e = engine;
  if (!e || !playing) return;
  const now = e.ac.currentTime;
  e.music.gain.cancelScheduledValues(now);
  e.music.gain.setValueAtTime(e.music.gain.value, now);
  e.music.gain.linearRampToValueAtTime(0, now + FADE_OUT);
  if (stopTimer) clearTimeout(stopTimer);
  stopTimer = setTimeout(() => {
    playing = false;
    if (timer) clearInterval(timer);
    timer = null;
    stopTimer = null;
  }, FADE_OUT * 1000 + 100);
}

/** Pause when the tab is hidden; fade back in when it returns. */
export function handleVisibility() {
  const e = engine;
  if (!e) return;
  if (document.hidden) {
    const now = e.ac.currentTime;
    e.master.gain.cancelScheduledValues(now);
    e.master.gain.setValueAtTime(e.master.gain.value, now);
    e.master.gain.linearRampToValueAtTime(0, now + 0.6);
    setTimeout(() => {
      if (document.hidden) void e.ac.suspend();
    }, 700);
  } else {
    void e.ac.resume().then(() => {
      const now = e.ac.currentTime;
      e.master.gain.cancelScheduledValues(now);
      e.master.gain.setValueAtTime(0, now);
      e.master.gain.linearRampToValueAtTime(MASTER_LEVEL, now + 2);
    });
  }
}

/* ---------- Effects ---------- */

function duckMusic(e: Engine, depth: number, hold: number) {
  const now = e.ac.currentTime;
  e.duck.gain.cancelScheduledValues(now);
  e.duck.gain.setValueAtTime(e.duck.gain.value, now);
  e.duck.gain.linearRampToValueAtTime(depth, now + 0.06);
  e.duck.gain.setTargetAtTime(1, now + hold, 0.35);
}

export function playSound(name: SoundName) {
  if (!soundEnabled() || document.hidden) return;
  const stamp = performance.now();
  if (stamp - lastFx < 40) return; // one sound per gesture
  lastFx = stamp;
  const e = getEngine();
  if (!e) return;
  wake(e);
  if (!playing) startMusic();

  const t = e.ac.currentTime + 0.01;
  const chord = currentChord();
  const notes = chord.melody;
  const top = notes.length - 1;

  switch (name) {
    case "tap": {
      // A soft pitched droplet from the chord that is playing.
      const note = notes[Math.max(0, top - 1 - Math.floor(Math.random() * 3))];
      bell(e, t, note, { gain: 0.07, decay: 0.55, dest: e.fx, echo: 0.15 });
      duckMusic(e, 0.85, 0.15);
      break;
    }
    case "open": {
      whoosh(e, t, 420, 2400, 0.5, 0.11);
      [0, 2, 4].forEach((step, i) => {
        const note = notes[Math.min(top, Math.max(0, 1 + step))];
        bell(e, t + 0.05 + i * 0.075, note, { gain: 0.085 - i * 0.012, decay: 1.8, dest: e.fx, pan: -0.3 + i * 0.3, echo: 0.35 });
      });
      duckMusic(e, 0.55, 0.6);
      break;
    }
    case "close": {
      whoosh(e, t, 2200, 420, 0.42, 0.09);
      [3, 1].forEach((index, i) => {
        bell(e, t + 0.04 + i * 0.09, notes[Math.min(top, index)], { gain: 0.07, decay: 1.2, dest: e.fx, pan: 0.25 - i * 0.5, echo: 0.25 });
      });
      duckMusic(e, 0.65, 0.4);
      break;
    }
    case "swipe": {
      whoosh(e, t, 1500, 3400, 0.22, 0.06);
      bell(e, t + 0.02, walk(chord, 1), { gain: 0.07, decay: 1, dest: e.fx, pan: Math.random() * 0.6 - 0.3, echo: 0.3 });
      duckMusic(e, 0.75, 0.25);
      break;
    }
    case "success": {
      [0, 1, 2, 3, 4].forEach((step, i) => {
        const note = notes[Math.min(top, step + 1)];
        bell(e, t + i * 0.11, note, { gain: 0.09 - i * 0.01, decay: 2.6, dest: e.fx, pan: -0.4 + i * 0.2, echo: 0.4 });
      });
      duckMusic(e, 0.45, 1.2);
      break;
    }
    case "error": {
      // Low and soft, still in key: the chord root an octave above the bass.
      const root = chord.bass + 24;
      bell(e, t, root, { gain: 0.08, decay: 0.7, dest: e.fx });
      bell(e, t + 0.12, root - 5 + (PENTATONIC.has((root - 5) % 12) ? 0 : -2), { gain: 0.06, decay: 0.9, dest: e.fx });
      duckMusic(e, 0.7, 0.3);
      break;
    }
  }
}
