// The microphone, opened only to show how loud the person is speaking.
// Nothing is recorded or sent anywhere yet: capturing the audio comes with the voice slice,
// which can reuse this same stream with a MediaRecorder.

let stream: MediaStream | null = null;
let context: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let buffer: Uint8Array<ArrayBuffer> | null = null;

// Speech sits roughly between 100 Hz and 4 kHz. With a 256-point FFT each bin is about
// 190 Hz wide (at 48 kHz), so bins 1 to 24 cover it.
const FIRST_BIN = 1;
const LAST_BIN = 24;

// Ask for the microphone and start listening. Throws if the person or the browser says no.
export async function openMicrophone(): Promise<void> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new DOMException("No microphone access on this page", "NotSupportedError");
  }
  stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  context = new AudioContext();
  // Some browsers start audio paused until the page asks again; without this the bars stay flat.
  await context.resume();
  const source = context.createMediaStreamSource(stream);
  analyser = context.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.7; // smooths the bars so they don't flicker
  source.connect(analyser);
  buffer = new Uint8Array(analyser.frequencyBinCount);
}

// Stop listening and switch the microphone off (the browser's recording light goes out).
export function closeMicrophone(): void {
  if (stream) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }
  if (context) {
    context.close();
  }
  stream = null;
  context = null;
  analyser = null;
  buffer = null;
}

// How loud each of `bands` frequency bands is right now, from 0 (silent) to 1 (loud).
// Empty while the microphone is closed.
export function readLevels(bands: number): number[] {
  if (!analyser || !buffer) {
    return [];
  }
  analyser.getByteFrequencyData(buffer);
  const speech = buffer.slice(FIRST_BIN, LAST_BIN + 1);
  return bandLevels(speech, bands);
}

// Split frequency readings (0 to 255 each) into `bands` groups and average each group to 0..1.
// The square root lifts quiet speech, so normal talking visibly moves the bars.
export function bandLevels(data: ArrayLike<number>, bands: number): number[] {
  const levels: number[] = [];
  const perBand = Math.max(1, Math.floor(data.length / bands));
  for (let band = 0; band < bands; band++) {
    let total = 0;
    let count = 0;
    for (let i = band * perBand; i < (band + 1) * perBand && i < data.length; i++) {
      total += data[i];
      count += 1;
    }
    let level = 0;
    if (count > 0) {
      level = Math.sqrt(total / count / 255);
    }
    levels.push(level);
  }
  return levels;
}

// A plain-words reason the microphone didn't start, with what to do instead.
export function microphoneProblem(error: unknown): string {
  let name = "";
  if (error instanceof DOMException) {
    name = error.name;
  }
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Your browser blocked the microphone. Allow it next to the address bar, or type your idea below.";
  }
  if (name === "NotFoundError") {
    return "We couldn’t find a microphone. Type your idea below instead.";
  }
  return "The microphone didn’t start. Type your idea below instead.";
}
