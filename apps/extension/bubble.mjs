// The button beside the video. Click it to check, click the answer to see why.
import { makeDoll } from './doll.mjs';
import css from './bubble.css.mjs';
import { siteLabel } from './label.mjs';
import { pageTheme } from './theme.mjs';

const VERDICT = {
  // Same colours as the drawing: blue is her machine side, orange is her human side.
  ai: { label: 'Looks AI-made', line: 1, ring: 'blue' },
  real: { label: 'Looks real', line: 0, ring: 'orange' },
  unsure: { label: "Can't tell", line: 0.5, ring: 'split' },
};
const SHORT = 48, GAP = 12;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function make(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const host = document.createElement('uncanny-button');
const shadow = host.attachShadow({ mode: 'closed' });
const sheet = new CSSStyleSheet();
sheet.replaceSync(css);
shadow.adoptedStyleSheets = [sheet];

const faceBox = make('span', { className: 'face' }), beam = make('span', { className: 'beam', hidden: true });
const words = make('span', { className: 'words', hidden: true }), text = make('span');
words.append(text);
const pill = make('button', { className: 'pill', type: 'button', ariaLabel: 'Check this video with Uncanny' }, faceBox, words);
const hint = make('span', { className: 'hint', textContent: 'Is this AI?' });
const live = make('span', { role: 'status' });
live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
const card = make('section', { className: 'card', hidden: true, ariaLabel: 'Uncanny result' });
const root = make('div', { className: 'root idle' }, pill, hint, card, live);
shadow.append(root);
const face = makeDoll(faceBox, 'face');
faceBox.append(beam);
const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
arrow.setAttribute('viewBox', '0 0 10 10');
const stroke = document.createElementNS('http://www.w3.org/2000/svg', 'path');
for (const [key, value] of Object.entries({ d: 'M1 3l4 4 4-4', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8 })) stroke.setAttribute(key, value);
arrow.append(stroke);
words.append(arrow);

let video, key, job, last, off = false, hidden = false, manual = false, shift = { x: 0, y: 0 };

/* Where it sits */
function wanted() {
  if (off || hidden || document.fullscreenElement) return undefined;
  // On YouTube's home and search pages every thumbnail is a video. Skip those.
  if (/(^|\.)youtube\.com$/.test(location.hostname) && !/^\/(shorts\/|watch)/.test(location.pathname)) return undefined;
  let best, most = 60000;
  for (const candidate of document.querySelectorAll('video')) {
    const box = candidate.getBoundingClientRect();
    const area = Math.max(0, Math.min(innerWidth, box.right) - Math.max(0, box.left)) * Math.max(0, Math.min(innerHeight, box.bottom) - Math.max(0, box.top));
    if (area > most && candidate.videoWidth && getComputedStyle(candidate).visibility !== 'hidden') { best = candidate; most = area; }
  }
  return best;
}
function settle() {
  video = wanted();
  host.style.display = video ? '' : 'none';
  if (!video) { if (job) stop(); return; }
  const now = `${location.href}|${video.currentSrc}`;
  if (now !== key) { key = now; reset(); }
  const box = video.getBoundingClientRect();
  const outside = innerWidth - box.right > SHORT + GAP * 2;
  const x = Math.min(innerWidth - SHORT - 8, Math.max(8, (outside ? box.right + GAP : box.right - SHORT - GAP) + shift.x));
  const y = Math.min(innerHeight - SHORT - 8, Math.max(8, Math.max(box.top, 0) + Math.min(90, box.height * 0.14) + shift.y));
  root.classList.toggle('left', innerWidth - x < 330);
  root.classList.toggle('light', pageTheme() === 'light');
  root.style.left = `${x}px`;
  root.style.top = `${card.hidden ? y : Math.max(8, Math.min(y, innerHeight - root.offsetHeight - 8))}px`;
}

/* What it says */
// AI and real get words. "Can't tell" is only the split ring, with the words on hover.
function show(state, message, ring = '') {
  const keep = ['left', 'light'].filter((name) => root.classList.contains(name));
  root.className = ['root', state, ring, ...keep, card.hidden ? '' : 'open'].filter(Boolean).join(' ');
  words.hidden = !['blue', 'orange'].includes(ring);
  text.textContent = message ?? '';
  hint.textContent = message ?? 'Is this AI?';
  pill.ariaLabel = state === 'done' ? `${message}. ${card.hidden ? 'Show' : 'Hide'} details` : state === 'busy' ? 'Stop checking' : 'Check this video with Uncanny';
  if (state === 'done') pill.ariaExpanded = String(!card.hidden); else pill.removeAttribute('aria-expanded');
}
const sweep = (line, ms) => face.scanTo(line, ms, (at) => { beam.style.transform = `translateX(${at * 40}px)`; });
function open(yes) {
  card.hidden = !yes;
  if (last) show('done', last.label, last.ring);
  settle();
}
function reset() {
  stop();
  last = undefined;
  card.hidden = true;
  card.replaceChildren();
  sweep(0);
  progress(0);
  show('idle');
}
const progress = (share) => root.style.setProperty('--done', `${Math.round(share * 100)}%`);
function stop() {
  if (!job) return;
  job.cancelled = true;
  job.port?.disconnect();
  job = undefined;
  beam.hidden = true;
}

/* Checking */
async function ask(message) {
  const answer = await chrome.runtime.sendMessage(message);
  if (answer?.error) throw new Error(answer.error);
  return answer?.value;
}
async function connect() {
  await ask({ type: 'uncanny-prepare' });
  return chrome.runtime.connect({ name: 'uncanny-engine' });
}
// Load the detector as soon as someone reaches for the button.
let warmed = false;
async function warm() {
  if (warmed) return;
  warmed = true;
  try { const port = await connect(); port.postMessage({}); port.onMessage.addListener(() => {}); } catch { warmed = false; }
}

async function grab(current, canScreenshot) {
  const frame = globalThis.sampleVideo(current.id, current.page);
  if (frame.data) return frame;
  if (!canScreenshot) throw new Error("This player needs one extra step. Click the Uncanny icon in Chrome's toolbar.");
  host.style.visibility = 'hidden';
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  try { return { ...frame, data: await ask({ type: 'uncanny-screenshot', frame }) }; } finally { host.style.visibility = ''; }
}
function judge(current, frames) {
  return new Promise((resolve, reject) => {
    current.port.onMessage.addListener((message) => {
      if (message.error) reject(new Error(message.error));
      else if (message.result) resolve(message.result);
      else if (!current.cancelled) { show('busy', 'Checking'); progress(0.4 + 0.6 * (message.index + 1) / frames.length); sweep((message.index + 1) / frames.length, 300); }
    });
    current.port.onDisconnect.addListener(() => reject(new Error('The detector stopped. Try again.')));
    current.port.postMessage({ frames: frames.map((frame) => frame.data) });
  });
}
// The site's own label is shown as a note. It never makes the answer "AI", but "Looks real"
// would be misleading beside it, so that becomes "Can't tell".
function withLabel(result, tag) {
  const verdict = VERDICT[result.verdict], site = { 'www.youtube.com': 'YouTube', 'www.instagram.com': 'Instagram', 'www.tiktok.com': 'TikTok' }[location.hostname] ?? 'This site';
  if (tag?.kind === 'ai') {
    const note = `${site} shows "${tag.text}" on this video, which can mean made or edited with AI.`;
    return result.verdict === 'ai' ? { tag, ...verdict, reason: `${result.reason} ${note}` }
      : { tag, ...VERDICT.unsure, reason: `${note} Uncanny's own check didn't find strong signs.` };
  }
  if (tag?.kind === 'camera') return { tag, ...verdict, reason: `${site} says this was captured with a camera. ${result.reason}` };
  return { ...verdict, reason: result.reason };
}
async function check(canScreenshot = false) {
  stop();
  const current = { id: crypto.randomUUID(), page: location.href, cancelled: false };
  job = current;
  last = undefined;
  card.hidden = true;
  beam.hidden = false;
  sweep(0);
  progress(0);
  warm();
  try {
    const frames = [];
    for (let i = 0; i < 6; i++) {
      if (i) await wait(1100);
      if (current.cancelled) return;
      show('busy', 'Looking');
      progress(0.4 * (i + 1) / 6);
      frames.push(await grab(current, canScreenshot));
      sweep((i + 1) / 6, 800);
    }
    show('busy', 'Checking');
    sweep(0);
    current.port = await connect();
    if (current.cancelled) return;
    const result = await judge(current, frames);
    if (current.cancelled) return;
    last = { frames, result, ...withLabel(result, video && siteLabel(video)) };
    fillCard();
    sweep(last.line, 450);
    show('done', last.label, last.ring);
    live.textContent = `${last.label}. ${last.reason}`;
  } catch (error) {
    if (current.cancelled) return;
    last = { label: "Couldn't check this", error: error.message, line: 0 };
    fillCard();
    sweep(0, 200);
    card.hidden = false;
    show('done', last.label);
    live.textContent = error.message;
  } finally {
    if (job === current) { job = undefined; beam.hidden = true; }
    settle();
  }
}

/* Details */
function fillCard() {
  const { frames, result, label, error, line, reason } = last;
  const again = make('button', { className: 'again', type: 'button', textContent: error ? 'Try again' : 'Check again', onclick: () => check() });
  const hide = make('button', { type: 'button', textContent: 'Hide for now', title: 'Hidden until you reload the page', onclick: () => { hidden = true; settle(); } });
  const foot = make('div', { className: 'foot' }, make('button', { type: 'button', textContent: 'Choose sites', onclick: () => ask({ type: 'uncanny-sites' }) }), hide);
  const body = make('div', { className: 'body' }, make('h2', { textContent: label }), make('p', { textContent: error ?? reason }));
  if (error) { again.style.marginTop = '14px'; body.append(again, foot); card.replaceChildren(body); return; }
  const paper = make('div', { className: 'sheet' });
  const dollBox = make('div');
  dollBox.style.display = 'contents';
  paper.append(dollBox, ...['tl', 'tr', 'bl', 'br'].map((side) => make('span', { className: `corner ${side}` })));
  makeDoll(dollBox).scanTo(line);
  const strip = make('ol', {}, ...result.signals.map((signal, i) => {
    const fill = make('i', { className: signal > 0 ? 'ai' : 'real' });
    fill.style.width = `${Math.min(50, Math.abs(signal) * 5)}%`;
    return make('li', { title: `${frames[i].time.toFixed(1)} s in, raw signal ${signal.toFixed(1)}` }, thumbnail(frames[i]), make('div', { className: 'bar' }, fill));
  }));
  const save = (truth, name) => make('button', { type: 'button', textContent: name, onclick: () => saveSample(truth) });
  const help = make('details', {}, make('summary', { textContent: 'Know the answer? Help test Uncanny' }),
    make('div', { className: 'label' }, save('ai', "It's AI"), save('real', "It's real")),
    make('p', { textContent: "Saves these frames and the video's link to a file on your computer. Nothing is uploaded." }));
  body.append(strip, make('div', { className: 'key' }, make('span', { textContent: '← looks filmed' }), make('span', { textContent: 'looks generated →' })), again, help, foot);
  card.replaceChildren(paper, body);
}
function thumbnail(frame) {
  const canvas = make('canvas', { width: 90, height: 120 });
  const bytes = Uint8Array.from(atob(frame.data.split(',')[1]), (c) => c.charCodeAt(0));
  createImageBitmap(new Blob([bytes], { type: 'image/jpeg' })).then((image) => {
    const scale = Math.max(90 / image.width, 120 / image.height), w = image.width * scale, h = image.height * scale;
    canvas.getContext('2d').drawImage(image, (90 - w) / 2, (120 - h) / 2, w, h);
  });
  return canvas;
}
function saveSample(truth) {
  const page = new URL(last.frames[0].page);
  if (page.pathname !== '/watch') page.search = '';
  page.hash = '';
  const { verdict, score, signals, corners, policy } = last.result;
  const sample = { schema: 1, mode: 'stills', source: page.href, label: truth, capturedAt: new Date().toISOString(), result: { verdict, score, frames: signals, corners, policy, siteLabel: last.tag }, frames: last.frames };
  const url = URL.createObjectURL(new Blob([JSON.stringify(sample)], { type: 'application/json' }));
  make('a', { href: url, download: `uncanny-sample-${Date.now()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* Input */
let drag;
pill.addEventListener('pointerenter', warm);
pill.addEventListener('pointerdown', (event) => { drag = { x: event.clientX - shift.x, y: event.clientY - shift.y, fromX: event.clientX, fromY: event.clientY, moved: false }; pill.setPointerCapture(event.pointerId); });
pill.addEventListener('pointermove', (event) => {
  if (!drag) return;
  if (Math.hypot(event.clientX - drag.fromX, event.clientY - drag.fromY) > 5) drag.moved = true;
  if (drag.moved) { shift = { x: event.clientX - drag.x, y: event.clientY - drag.y }; settle(); }
});
pill.addEventListener('pointercancel', () => { drag = undefined; });
pill.addEventListener('click', () => {
  const moved = drag?.moved;
  drag = undefined;
  if (moved) return;
  if (job) { reset(); return; }
  if (last) open(card.hidden); else check(manual);
});
// Keep clicks and keys away from the page: space would pause the video, arrows would change it.
for (const type of ['click', 'dblclick', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'keydown', 'keyup', 'keypress', 'wheel', 'touchstart', 'touchend']) {
  host.addEventListener(type, (event) => event.stopPropagation(), { passive: true });
}
shadow.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !card.hidden) { open(false); pill.focus(); } });
document.addEventListener('pointermove', (event) => { if (!job && video) face.lookAt(event.clientX, event.clientY); }, { passive: true });

// Called when the site is switched on or off in the settings.
export function turn(on) {
  off = !on;
  settle();
}

export function fromToolbar() {
  hidden = off = false;
  manual = true;
  settle();
  if (!video) { alert('Uncanny: there is no video playing on this page. Open one, press play, then try again.'); return; }
  check(true);
}

document.documentElement.append(host);
show('idle');
settle();
setInterval(settle, 300);
addEventListener('scroll', settle, { passive: true, capture: true });
addEventListener('resize', settle);
