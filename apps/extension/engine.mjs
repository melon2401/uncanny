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

async function toTensor(src) {
  const image = await createImageBitmap(await (await fetch(src)).blob());
  const canvas = new OffscreenCanvas(SIDE, SIDE);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  // A centre crop with no resizing: resizing would blur the traces the model looks for.
  context.fillStyle = '#000';
  context.fillRect(0, 0, SIDE, SIDE);
  context.drawImage(image, Math.trunc((SIDE - image.width) / 2), Math.trunc((SIDE - image.height) / 2));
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
  image.close();
  return { tensor: new ort.Tensor('float32', pixels, [1, 3, SIDE, SIDE]), brightness: sum / (3 * SIDE * SIDE) };
}

// Frames are JPEG data URLs or blob URLs. Calls onFrame(index, signal) as each one finishes.
export async function analyze(frames, { onProgress, onFrame, cancelled } = {}) {
  const { session, device } = await load(onProgress);
  const signals = [];
  let dark = 0;
  for (const [index, src] of frames.entries()) {
    if (cancelled?.()) throw new Error('Cancelled.');
    const { tensor, brightness } = await toTensor(src);
    dark += brightness < 6;
    const output = await session.run({ pixels: tensor });
    signals.push(output.logit.data[0]);
    onFrame?.(index, signals[index]);
  }
  if (dark >= 3) return { verdict: 'unsure', score: 0, signals, device, reason: 'The frames came out black. Some players block capture.' };
  return { ...decide(signals), signals, device };
}

// Fixed on development clips before the test clips were opened. See docs/PUBLIC-TEST-2026-12-24.md.
export const AI_ABOVE = 2;
export const CLEAR_BELOW = -4;

export function decide(signals) {
  const score = signals.reduce((sum, value) => sum + value, 0) / signals.length;
  const policy = 'signal-mean-v2';
  if (score > AI_ABOVE) return { verdict: 'ai', score, policy, reason: 'The frames carry traces AI generators leave behind. In testing, all 30 clips flagged like this were AI.' };
  if (score < CLEAR_BELOW) return { verdict: 'real', score, policy, reason: "That isn't proof it's real. In testing, 8 of 65 AI clips got this answer too." };
  return { verdict: 'unsure', score, policy, reason: 'The signal is too weak or mixed to call. Heavy compression often causes this.' };
}
