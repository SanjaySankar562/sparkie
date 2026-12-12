// Spin sounds and the win celebration. The sounds are made in the browser with the Web Audio
// API (no audio files): a whoosh when the spin starts, a ratchet "tick" each time a row passes
// the centre, like the clicker on a casino prize wheel, and a short rising jingle with sparkles
// when the result lands.

let ctx: AudioContext | null = null;

/** The shared audio engine, or null where the browser has none (old browsers, tests). */
function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume(); // browsers start audio paused until a tap
  return ctx;
}

/** One note: a tone that starts at `at` seconds from now and fades out over `length` seconds. */
function tone(ac: AudioContext, { freq, at = 0, length, volume, type = 'sine' as OscillatorType, slideTo }: { freq: number; at?: number; length: number; volume: number; type?: OscillatorType; slideTo?: number }) {
  const t = ac.currentTime + at;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.005); // fast attack
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length); // smooth fade, no click at the end
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

/** A rising "whoosh" of filtered noise as the drum gets going. */
export function playSpinStart() {
  const ac = audio();
  if (!ac) return;
  const length = 0.5;
  const noise = ac.createBuffer(1, Math.floor(ac.sampleRate * length), ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = noise;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(300, ac.currentTime);
  filter.frequency.exponentialRampToValueAtTime(2400, ac.currentTime + length); // sweeps up: "here we go"
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + length);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

let lastTick = 0;

/** The ratchet click as a row passes the centre. The ticks slow down with the drum, which builds suspense. */
export function playTick() {
  const ac = audio();
  if (!ac || ac.currentTime - lastTick < 0.03) return; // at top speed, cap it to a fast rattle
  lastTick = ac.currentTime;
  const detune = 0.94 + Math.random() * 0.12; // small random pitch changes sound like real wood and metal
  tone(ac, { freq: 1700 * detune, length: 0.035, volume: 0.18, type: 'square', slideTo: 900 });
  tone(ac, { freq: 220 * detune, length: 0.05, volume: 0.12, type: 'triangle' }); // the low "thock" under the click
}

/** The prize jingle: a quick rising arpeggio, a held chord, then sparkles on top. */
export function playWin() {
  const ac = audio();
  if (!ac) return;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((freq, i) => tone(ac, { freq, at: i * 0.08, length: 0.22, volume: 0.16, type: 'triangle' }));
  for (const freq of [523.25, 659.25, 783.99]) tone(ac, { freq, at: 0.34, length: 0.9, volume: 0.07, type: 'sine' });
  [2093, 2637, 3136, 2637, 3520].forEach((freq, i) => tone(ac, { freq, at: 0.4 + i * 0.07, length: 0.18, volume: 0.04 }));
}

// The logo's colours, so the confetti matches the brand.
const CONFETTI_COLORS = ['#FFD60A', '#FF8A3D', '#FF2D87', '#8B3BF0', '#3B82F6', '#00E0FF'];

let cannon: Promise<import('canvas-confetti').CreateTypes> | null = null;

/** Confetti from both sides of the screen. Skipped for people who turned on "reduce motion". */
export async function throwConfetti() {
  // Loaded only when someone wins. It runs on the page itself, because the default background
  // worker is blocked by the app's security policy.
  cannon ??= import('canvas-confetti').then(({ default: confetti }) => confetti.create(undefined, { resize: true, useWorker: false, disableForReducedMotion: true })).catch((e: unknown) => {
    cannon = null; // try again next win, e.g. once back online
    throw e;
  });
  const fire = await cannon;
  const shot = { particleCount: 70, spread: 70, startVelocity: 55, colors: CONFETTI_COLORS, zIndex: 100 };
  void fire({ ...shot, angle: 60, origin: { x: 0, y: 0.75 } });
  void fire({ ...shot, angle: 120, origin: { x: 1, y: 0.75 } });
  setTimeout(() => void fire({ ...shot, particleCount: 50, spread: 100, startVelocity: 35, origin: { x: 0.5, y: 0.45 } }), 250);
}
