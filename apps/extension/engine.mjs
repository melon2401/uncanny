// Runs the detector in the browser. Shared by the extension and the website.
import * as ort from './runtime/ort.webgpu.min.mjs';

const HERE = new URL('.', import.meta.url).href;
export const MODEL_URL = HERE + 'model/waverep-g4-int8.onnx';
export const MODEL_MB = 94;
const SIDE = 504;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

ort.env.wasm.wasmPaths = HERE + 'runtime/';
ort.env.wasm.numThreads = globalThis.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
ort.env.logLevel = 'error';

let loading;

async function download(onProgress) {
  // The website keeps the model so it only downloads once. The extension already has it on disk.
  const cache = location.protocol.startsWith('http') && globalThis.caches ? await caches.open('uncanny-model-1').catch(() => null) : null;
  const saved = await cache?.match(MODEL_URL);
  if (saved) return new Uint8Array(await saved.arrayBuffer());
  const response = await fetch(MODEL_URL);
  if (!response.ok) throw new Error('The model file could not be loaded. Check your connection and try again.');
  const total = Number(response.headers.get('content-length')) || MODEL_MB * 1e6;
  const chunks = [];
  let got = 0;
  for (const reader = response.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    onProgress?.(Math.min(1, got / total));
  }
  const bytes = new Uint8Array(got);
  let at = 0;
  for (const chunk of chunks) { bytes.set(chunk, at); at += chunk.length; }
  await cache?.put(MODEL_URL, new Response(bytes)).catch(() => {});
  return bytes;
}

async function start(onProgress) {
  const bytes = await download(onProgress);
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  if (adapter?.features.has('shader-f16')) {
    try {
      const session = await ort.InferenceSession.create(bytes, { executionProviders: ['webgpu'], logSeverityLevel: 3 });
      return { session, device: 'gpu' };
    } catch (error) { console.warn('GPU unavailable, using the processor instead.', error); }
  }
  return { session: await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'], logSeverityLevel: 3 }), device: 'cpu' };
}

export function load(onProgress) {
  loading ??= start(onProgress).catch((error) => { loading = undefined; throw error; });
  return loading;
}

// Five squares per frame: the middle, then the corners. A side of 560 px or less has only one position.
export function squares(width, height) {
  const along = (side) => (side > 560 ? [0, 1] : [0]);
  if (width <= 560 && height <= 560) return [[0.5, 0.5]];
  return [[0.5, 0.5], ...along(width).flatMap((x) => along(height).map((y) => [x, y]))];
}

function toTensor(image, [x, y]) {
  const canvas = new OffscreenCanvas(SIDE, SIDE);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  // Cut out at full size: resizing would blur the traces the model looks for.
  context.fillStyle = '#000';
  context.fillRect(0, 0, SIDE, SIDE);
  const left = image.width > SIDE ? -Math.round((image.width - SIDE) * x) : Math.trunc((SIDE - image.width) / 2);
  const top = image.height > SIDE ? -Math.round((image.height - SIDE) * y) : Math.trunc((SIDE - image.height) / 2);
  context.drawImage(image, left, top);
  const { data } = context.getImageData(0, 0, SIDE, SIDE);
  const pixels = new Float32Array(3 * SIDE * SIDE);
  let sum = 0;
  for (let i = 0; i < SIDE * SIDE; i++) {
    for (let c = 0; c < 3; c++) {
      const value = data[i * 4 + c];
      sum += value;
      pixels[c * SIDE * SIDE + i] = (value / 255 - MEAN[c]) / STD[c];
    }
  }
  return { tensor: new ort.Tensor('float32', pixels, [1, 3, SIDE, SIDE]), brightness: sum / (3 * SIDE * SIDE) };
}

// Frames are JPEG data URLs or blob URLs. Calls onFrame(index, middleSignal) as each frame finishes.
export async function analyze(frames, { onProgress, onFrame, cancelled } = {}) {
  const { session, device } = await load(onProgress);
  const signals = [], corners = [];
  let dark = 0, shortSide = Infinity;
  const run = async (tensor) => (await session.run({ pixels: tensor })).logit.data[0];
  for (const [index, src] of frames.entries()) {
    const image = await createImageBitmap(await (await fetch(src)).blob());
    const [middle, ...rest] = squares(image.width, image.height);
    const { tensor, brightness } = toTensor(image, middle);
    dark += brightness < 6;
    shortSide = Math.min(shortSide, image.width, image.height);
    if (cancelled?.()) throw new Error('Cancelled.');
    signals.push(await run(tensor));
    // Corners on every other frame. Neighbouring frames look alike, so more would add little.
    if (index % 2 === 0 && rest.length) {
      const row = [];
      for (const square of rest) {
        if (cancelled?.()) throw new Error('Cancelled.');
        row.push(await run(toTensor(image, square).tensor));
      }
      corners.push(row);
    }
    image.close();
    onFrame?.(index, signals[index]);
  }
  if (dark >= 3) return { verdict: 'unsure', score: 0, signals, corners, device, reason: 'The frames came out black. Some players block capture.' };
  return { ...decide(signals, corners, shortSide), signals, corners, device };
}

// How these were chosen, and what they cost: docs/PUBLIC-TEST-2026-12-25.md.
export const AI_ABOVE = 2;
export const FEW_BELOW = -1.5;
export const CLEAR_BELOW = -4;
// Below this many pixels, compression hides so much that a low signal says nothing. See docs/BENCHMARK-CURRENT-GENERATORS.md.
export const SMALL = 600;

// signals: the middle square of each frame. corners: one row per sampled frame, one column per corner.
export function combine(signals, corners = []) {
  const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
  const columns = corners.length ? corners[0].map((_, i) => mean(corners.map((row) => row[i]))) : [];
  return mean([mean(signals), ...columns]);
}

export function decide(signals, corners, shortSide = Infinity) {
  const score = combine(signals, corners), policy = 'whole-frame-v4';
  if (score > AI_ABOVE) return { verdict: 'ai', score, policy, reason: 'The frames carry traces AI generators leave behind. In testing, 27 of 29 clips flagged like this were AI.' };
  if (shortSide < SMALL && score < FEW_BELOW) return { verdict: 'unsure', score, policy, reason: 'This video is too small to rule out AI. If you can, raise the quality to 720p or more and check again.' };
  if (score < CLEAR_BELOW) return { verdict: 'real', score, policy, reason: "That isn't proof it's real. In testing, 15 of 94 AI clips got this answer too." };
  if (score < FEW_BELOW) return { verdict: 'few', score, policy, reason: 'Real Shorts and Reels often land here, but so did 26 of 94 AI clips in testing. Treat it as a maybe.' };
  return { verdict: 'unsure', score, policy, reason: 'The signal is too weak or mixed to call. Heavy compression often causes this.' };
}
