import { analyze, load } from './engine.mjs';
import { makeDoll } from './doll.mjs';
import { framesFromFile } from './video-file.mjs';

const $ = (id) => document.getElementById(id);
const doll = makeDoll($('doll'));
const VERDICT = {
  ai: { headline: 'Looks AI-made.', line: 1 },
  real: { headline: 'No strong AI signs.', line: 0 },
  unsure: { headline: "Can't tell from this one.", line: 0.5 },
};
let tab, job, last;

function beam(line) {
  const sheet = $('sheet').getBoundingClientRect(), box = doll.svg.getBoundingClientRect();
  const x = box.left - sheet.left + line * box.width;
  $('beam').style.transform = `translateX(${x}px)`;
  doll.lookAt(sheet.left + x, box.top + box.height * 0.4);
}
const sweep = (line, ms) => doll.scanTo(line, ms, beam);

function say(headline, status) {
  $('headline').textContent = headline;
  $('status').textContent = status;
}

function addFrame(frame, index) {
  const item = document.createElement('li');
  const image = Object.assign(document.createElement('img'), { src: frame.data, alt: `Frame ${index + 1}, ${frame.time.toFixed(1)} seconds in` });
  const bar = document.createElement('div');
  bar.className = 'bar';
  item.append(image, bar);
  $('frames').append(item);
}
function fillBar(index, signal) {
  const fill = document.createElement('i');
  fill.className = signal > 0 ? 'ai' : 'real';
  fill.style.width = `${Math.min(50, Math.abs(signal) * 5)}%`;
  const bar = $('frames').children[index].querySelector('.bar');
  bar.replaceChildren(fill);
  bar.title = `Raw signal ${signal.toFixed(1)}`;
}

function begin() {
  job = { id: crypto.randomUUID(), cancelled: false, mode: 'stills' };
  last = undefined;
  document.body.classList.remove('has-result');
  $('result').hidden = true;
  $('frames').replaceChildren();
  $('beam').hidden = false;
  $('check').textContent = 'Stop';
  $('check').className = 'stop';
  $('check').disabled = false;
  $('file').disabled = true;
  sweep(0);
  return job;
}
function finish() {
  job = undefined;
  $('beam').hidden = true;
  $('readout').textContent = '';
  $('check').textContent = last ? 'Check again' : 'Check this video';
  $('check').className = '';
  $('file').disabled = false;
  connect(true);
}
const check = (current) => { if (current.cancelled) throw new Error('Stopped.'); };

async function judge(current, frames) {
  $('frames').replaceChildren();
  frames.forEach(addFrame);
  sweep(0);
  say('Checking…', 'Reading each frame on this computer.');
  const result = await analyze(frames.map((f) => f.data), {
    cancelled: () => current.cancelled,
    onFrame(index, signal) {
      fillBar(index, signal);
      $('result').hidden = false;
      $('readout').textContent = `frame ${index + 1}/${frames.length}`;
      sweep((index + 1) / frames.length, 350);
    },
  });
  last = { frames, result };
  const { headline, line } = VERDICT[result.verdict];
  document.body.classList.add('has-result');
  say(headline, result.reason);
  sweep(line, 500);
  $('headline').focus();
}

async function checkPage() {
  const current = begin();
  const model = load();
  model.catch(() => {});
  try {
    const frames = [];
    for (let i = 0; i < 6; i++) {
      if (i) await new Promise((resolve) => setTimeout(resolve, 1100));
      check(current);
      say('Looking…', 'Keep the video playing and on screen.');
      frames.push(await readFrame(current));
      $('readout').textContent = `capture ${i + 1}/6`;
      sweep((i + 1) / 6, 900);
    }
    check(current);
    await judge(current, frames);
  } catch (error) { fail(current, error); }
  finish();
}

async function checkFile(file) {
  const current = begin();
  try {
    say('Opening the video…', file.name);
    const frames = await framesFromFile(file);
    check(current);
    await judge(current, frames);
  } catch (error) { fail(current, error); }
  finish();
}

function fail(current, error) {
  $('frames').replaceChildren();
  $('result').hidden = true;
  sweep(0, 200);
  say(current.cancelled ? 'Stopped.' : "That didn't work.", current.cancelled ? 'Nothing was saved.' : error.message);
}

async function sameTab() {
  const [active] = await chrome.tabs.query({ active: true, windowId: tab.windowId });
  if (active?.id !== tab.id || active.url !== tab.url) throw new Error('The page changed. Go back to the video and click the Uncanny icon again.');
}

async function readFrame(current) {
  await sameTab();
  const [reply] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: sampleVideo, args: [current.id, tab.url, false] });
  check(current);
  if (!reply?.result) throw new Error('No playing video found. Press play, then try again.');
  const frame = reply.result;
  if (frame.data) return frame;
  // Some players block reading their pixels, so crop the video out of a screenshot instead.
  const screenshot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  await sameTab();
  const image = await createImageBitmap(await (await fetch(screenshot)).blob());
  const rect = cropBounds(frame, image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = rect.width;
  canvas.height = rect.height;
  canvas.getContext('2d').drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, canvas.width, canvas.height);
  return { ...frame, data: canvas.toDataURL('image/jpeg', 0.9) };
}

async function connect(quiet) {
  try { [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); } catch { tab = undefined; }
  const ready = /^https?:/.test(tab?.url || '');
  $('platform').textContent = ready ? detectPlatform(tab.url) || new URL(tab.url).hostname.replace(/^www\./, '') : 'No video page open';
  if (!job) $('check').disabled = !ready;
  if (!quiet) say('A second look.', ready ? 'Play the video, then check it.' : 'Open a video, then click the Uncanny icon in the toolbar.');
}

$('check').addEventListener('click', () => {
  if (!job) { checkPage(); return; }
  job.cancelled = true;
  $('check').disabled = true;
  $('check').textContent = 'Stopping…';
});
$('file').addEventListener('change', (event) => {
  const [file] = event.target.files;
  event.target.value = '';
  if (file && !job) checkFile(file);
});
$('save').addEventListener('click', () => {
  if (!last) return;
  const page = last.frames[0].page ? new URL(last.frames[0].page) : undefined;
  if (page) { if (page.pathname !== '/watch') page.search = ''; page.hash = ''; }
  const sample = {
    schema: 1, mode: 'stills', source: page?.href ?? `file:${last.frames[0].data.length}-${last.frames[5].data.length}`, label: $('truth').value,
    capturedAt: new Date().toISOString(),
    result: { verdict: last.result.verdict, score: last.result.score, frames: last.result.signals, policy: last.result.policy },
    frames: last.frames,
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(sample)], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: `uncanny-sample-${Date.now()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
addEventListener('pointermove', (event) => { if (!job) doll.lookAt(event.clientX, event.clientY); });
globalThis.chrome?.runtime?.onMessage?.addListener((message) => {
  if (message?.type !== 'uncanny-tab-selected') return;
  if (job) { job.cancelled = true; return; }
  document.body.classList.remove('has-result');
  $('result').hidden = true;
  last = undefined;
  sweep(0, 200);
  connect();
});
connect();
