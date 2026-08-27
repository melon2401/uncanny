import { makeDoll } from '../apps/extension/doll.mjs';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The doll. Your cursor is the scan line. */
const doll = makeDoll($('doll'));
const sheet = $('sheet'), slider = $('scan'), tag = $('tag');
// What sits at each height of the drawing, and what the machine side has there.
const PARTS = [[150, 'hair', 'hair'], [300, 'face', 'cheek panel'], [430, 'collarbone', 'circuit lines'], [545, 'polka dots', 'polka dots'], [640, 'elbows', 'joints'], [900, 'denim', 'denim'], [1060, 'shorts', 'shorts'], [1290, 'knees', 'servo knees'], [1510, 'good boots', 'good boots']];

function place(x, clientY) {
  // x is the distance across the sheet, 0 to 1.
  const area = sheet.getBoundingClientRect(), box = doll.svg.getBoundingClientRect();
  const px = x * area.width;
  doll.scanTo((px + area.left - box.left) / box.width);
  $('beam').style.transform = `translateX(${px}px)`;
  slider.value = Math.round(x * 100);
  if (clientY === undefined) { tag.style.top = '46px'; tag.textContent = `${Math.round(x * 100)}% scanned`; } else {
    const row = ((clientY - box.top) / box.height) * 1586 - 40;
    const part = PARTS.find(([end]) => row < end) ?? PARTS.at(-1);
    const outside = px + area.left < box.left || px + area.left > box.right;
    tag.style.top = `${Math.min(area.height - 40, Math.max(14, clientY - area.top - 12))}px`;
    tag.textContent = outside ? 'paper' : `${part[2]} | ${part[1]}`;
  }
  tag.classList.toggle('flip', x > 0.66);
}
function follow(event) {
  const area = sheet.getBoundingClientRect();
  touched = true;
  place(Math.min(1, Math.max(0, (event.clientX - area.left) / area.width)), event.clientY);
}
let touched = false;
sheet.addEventListener('pointermove', follow);
sheet.addEventListener('pointerdown', follow);
slider.addEventListener('input', () => { touched = true; place(slider.value / 100); });
addEventListener('pointermove', (event) => doll.lookAt(event.clientX, event.clientY), { passive: true });
addEventListener('resize', () => place(slider.value / 100));

// One pass on arrival shows what the line does. It stops as soon as you take over.
place(calm ? 0.5 : 0);
if (!calm) {
  const began = performance.now() + 350;
  requestAnimationFrame(function sweep(now) {
    if (touched) return;
    const t = Math.min(1, Math.max(0, (now - began) / 2100));
    place(t < 0.7 ? 0.86 * Math.sin((t / 0.7) * (Math.PI / 2)) : 0.5 + 0.36 * Math.cos(((t - 0.7) / 0.3) * (Math.PI / 2)));
    const beam = $('beam').getBoundingClientRect();
    doll.lookAt(beam.left, beam.top + beam.height * 0.2);
    if (t < 1) requestAnimationFrame(sweep);
  });
}

/* The wall. The same scan line names the generator behind each frame. */
const MADE_WITH = ['Veo 3', 'Marey', 'Seedance 1 Pro', 'Kling 2.1', 'Runway Gen-3 Alpha', 'Luma Ray 2', 'Marey', 'Seedance 1 Pro', 'Veo 2', 'Marey', 'Veo 3.1', 'Seedance 1 Pro', 'Pika 2.2', 'Seedance 1 Pro', 'Veo 3', 'Marey', 'Wan 2.1', 'Seedance 1 Pro', 'Marey', 'Kling 2.1', 'Luma Ray 2', 'Marey', 'Seedance 1 Pro', 'Marey'];
const wall = $('wall'), wallScan = $('wall-scan');
MADE_WITH.forEach((name, i) => {
  $('tiles').append(Object.assign(new Image(368, 230), { src: `site/img/wall/${String(i + 1).padStart(2, '0')}.webp`, alt: `AI-made frame, ${name}`, loading: 'lazy' }));
  $('names').append(Object.assign(document.createElement('span'), { textContent: name }));
});
const sweepWall = (x) => { wall.style.setProperty('--x', `${x * 100}%`); wallScan.value = Math.round(x * 100); };
for (const type of ['pointermove', 'pointerdown']) wall.addEventListener(type, (event) => {
  const box = wall.getBoundingClientRect();
  sweepWall(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)));
});
wallScan.addEventListener('input', () => sweepWall(wallScan.value / 100));

/* Test numbers come from the published report, so the page can't drift from it. */
const report = await (await fetch('docs/reports/public-test-2026-12-25.json')).json();
const clips = report.clips;
const count = (label, verdict) => clips.filter((c) => c.label === label && (!verdict || c.verdict === verdict)).length;
const [ai, real] = [count('ai'), count('real')];
const flagged = count('ai', 'ai') + count('real', 'ai');
const fill = (name, build) => { const node = document.querySelector(`[data-r="${name}"]`); if (typeof build === 'string') node.textContent = build; else node.append(...build); };
const make = (tagName, props = {}, ...children) => { const node = Object.assign(document.createElement(tagName), props); node.append(...children); return node; };

fill('headline', `right ${count('ai', 'ai')} of ${flagged} times it said "AI"`);
fill('intro', `${clips.length} clips it hadn't seen: ${ai} from eight AI video projects and ${real} filmed with cameras. All were compressed the way a social app would.`);
const NAMES = [['ai', 'Looks AI-made'], ['unsure', "Can't tell"], ['few', 'Few AI signs'], ['real', 'No strong AI signs']];
fill('table', NAMES.map(([verdict, name]) => make('tr', {}, make('th', { scope: 'row', textContent: name }), ...['ai', 'real'].map((label) => make('td', { className: ['ai', 'real'].includes(verdict) && verdict !== label ? 'bad' : '' }, String(count(label, verdict)), make('small', { textContent: ` of ${count(label)}` }))))));
const GENERATORS = { 'ovi': 'Ovi', 'contentv': 'ContentV', 'omni-avatar': 'OmniAvatar', 'klingavatar': 'KlingAvatar', 'HunyuanVideo-Avatar': 'Hunyuan Avatar', 'hunyuancustom': 'HunyuanCustom', 'hunyuan-gamecraft': 'GameCraft', 'ali-vilab': 'VACE' };
const rows = Object.entries(GENERATORS).map(([source, name]) => ({ name, set: clips.filter((c) => c.source === source), right: 'ai' })).sort((a, b) => b.set.filter((c) => c.verdict === 'ai').length / b.set.length - a.set.filter((c) => c.verdict === 'ai').length / a.set.length);
rows.push({ name: 'Real footage', set: clips.filter((c) => c.label === 'real'), right: 'real' });
fill('bars', rows.map(({ name, set, right }) => {
  const share = (...verdicts) => set.filter((c) => verdicts.includes(c.verdict)).length, middle = share('unsure', 'few');
  const part = (className, n) => { const node = make('span', { className }); node.style.width = `${(n / set.length) * 100}%`; return node; };
  return make('li', { className: right === 'real' ? 'r' : '', title: `${share(right)} right, ${middle} unclear, ${set.length - share(right) - middle} wrong` }, make('span', { textContent: name }), make('span', { className: 'track' }, part('hit', share(right)), part('shrug', middle)), make('span', { className: 'n', textContent: `${share(right)}/${set.length}` }));
}));
fill('limits', [
  `${count('ai', 'real')} of ${ai} AI clips came back as "no strong AI signs", so that answer never means a video is real.`,
  `It misses most AI. It caught ${count('ai', 'ai')} of ${ai}.`,
  'It can be wrong about real videos. An earlier version wrongly flagged 4 of 30 real Shorts and Reels. This one flagged 1 of the same 30.',
  'These clips came from research projects, compressed to imitate social media. They are not a sample of what is in your feed.',
].map((text) => make('li', { textContent: text })));

/* The quiz. */
const ROUNDS = [
  ['tr227', 'real', 'Three red cups being shuffled on a table', "Demo footage from Meta's SAM 2"],
  ['ta087', 'ai', 'A tabby cat waking up on a bed', 'Made with Pyramid Flow'],
  ['ta136', 'ai', 'A man typing at a desk by a window', 'Made with InfinityStar'],
  ['tr226', 'real', 'A woman calling a dog along a path', "Demo footage from Meta's SAM 2"],
  ['ta092', 'ai', 'A highway at dusk, seen from a car', 'Made with Pyramid Flow'],
  ['tr229', 'real', 'Coffee being poured into a blue mug', "Demo footage from Meta's SAM 2"],
  ['ta105', 'ai', 'Syrup being poured onto a pancake', 'Made with Self Forcing'],
  ['ta131', 'ai', 'A close-up of an eye in front of ruins', 'Made with CogVideoX'],
];
const SAID = { ai: 'Uncanny said it looks AI-made', real: 'Uncanny found no strong AI signs', few: 'Uncanny found few AI signs', unsure: "Uncanny couldn't tell" };
const score = { you: 0, it: 0, shrug: 0 };
let round = 0;

function deal() {
  const [id, , alt] = ROUNDS[round];
  $('clip').src = `site/img/${id}.webp`;
  $('clip').alt = alt;
  $('guess').hidden = false;
  $('reveal').hidden = true;
  $('tally').textContent = round ? tally() : `clip 1 of ${ROUNDS.length}`;
  if (ROUNDS[round + 1]) new Image().src = `site/img/${ROUNDS[round + 1][0]}.webp`;
}
const tally = () => `clip ${Math.min(round + 1, ROUNDS.length)} of ${ROUNDS.length}\nyou      ${score.you} right\nuncanny  ${score.it} right, ${score.shrug} unclear`;

$('guess').addEventListener('click', (event) => {
  const guess = event.target.dataset.guess;
  if (!guess) return;
  const [id, truth, , source] = ROUNDS[round];
  const { verdict, score: signal } = report.quiz.find((c) => c.id === id);
  score.you += guess === truth;
  score.it += verdict === truth;
  const unclear = verdict === 'unsure' || verdict === 'few';
  score.shrug += unclear;
  $('wipe').classList.remove('go');
  void $('wipe').offsetWidth;
  $('wipe').classList.add('go');
  $('truth').className = `truth ${truth === 'ai' ? 'ai' : 'is-real'}`;
  $('truth').textContent = `${guess === truth ? 'Yes' : 'No'}, it's ${truth === 'ai' ? 'AI' : 'real'}.`;
  $('said').textContent = `${SAID[verdict]} (${signal > 0 ? '+' : ''}${signal.toFixed(1)})${unclear ? '.' : verdict === truth ? ', which is right.' : ', which is wrong.'}`;
  $('source').textContent = `${source}.`;
  $('tally').textContent = tally();
  $('next').textContent = round + 1 < ROUNDS.length ? 'Next clip' : 'Play again';
  $('guess').hidden = true;
  $('reveal').hidden = false;
  $('next').focus({ preventScroll: true });
});
$('next').addEventListener('click', () => {
  round += 1;
  if (round === ROUNDS.length) { round = 0; Object.assign(score, { you: 0, it: 0, shrug: 0 }); }
  deal();
  $('guess').firstElementChild.focus({ preventScroll: true });
});
deal();

/* Check a file, with the extension's own engine. It only loads when someone uses it. */
const mini = makeDoll($('mini'));
const VERDICT = { ai: ['Looks AI-made.', 1], real: ['No strong AI signs.', 0], few: ['Few AI signs.', 0.2], unsure: ["Can't tell from this one.", 0.5] };
let busy = false;

async function checkFile(file) {
  if (busy) return;
  busy = true;
  $('drop').hidden = true;
  $('out').hidden = false;
  $('key').hidden = true;
  $('again').hidden = true;
  $('strip').replaceChildren();
  $('verdict').textContent = 'Opening the video…';
  $('reason').textContent = file.name;
  mini.scanTo(0);
  try {
    const [{ analyze }, { framesFromFile }] = await Promise.all([import('../apps/extension/engine.mjs'), import('../apps/extension/video-file.mjs')]);
    const frames = await framesFromFile(file);
    $('strip').append(...frames.map((frame, i) => make('li', {}, make('img', { src: frame.data, alt: `Frame ${i + 1}, ${frame.time.toFixed(1)} seconds in` }), make('div', { className: 'bar' }))));
    $('verdict').textContent = 'Getting the detector…';
    const result = await analyze(frames.map((f) => f.data), {
      onProgress: (part) => { $('reason').textContent = `Downloaded ${Math.round(part * 94)} of 94 MB. This only happens once.`; if (part === 1) { $('verdict').textContent = 'Checking…'; $('reason').textContent = 'Starting up. Without a supported graphics chip this can take a minute.'; } },
      onFrame: (i, signal) => {
        const bar = make('i', { className: signal > 0 ? 'ai' : 'real' });
        bar.style.width = `${Math.min(50, Math.abs(signal) * 5)}%`;
        $('strip').children[i].querySelector('.bar').append(bar);
        $('key').hidden = false;
        $('verdict').textContent = 'Checking…';
        $('reason').textContent = `Frame ${i + 1} of ${frames.length}`;
        mini.scanTo((i + 1) / frames.length, 350);
      },
    });
    const [headline, line] = VERDICT[result.verdict];
    $('verdict').textContent = headline;
    $('reason').textContent = result.reason;
    mini.scanTo(line, 500);
  } catch (error) {
    $('verdict').textContent = "That didn't work.";
    $('reason').textContent = error.message;
  }
  $('again').hidden = false;
  $('verdict').focus({ preventScroll: true });
  busy = false;
}
$('file').addEventListener('change', (event) => { const [file] = event.target.files; event.target.value = ''; if (file) checkFile(file); });
$('again').addEventListener('click', () => { $('out').hidden = true; $('drop').hidden = false; $('file').focus({ preventScroll: true }); });
for (const type of ['dragenter', 'dragover']) $('drop').addEventListener(type, (event) => { event.preventDefault(); $('drop').classList.add('over'); });
for (const type of ['dragleave', 'drop']) $('drop').addEventListener(type, (event) => { event.preventDefault(); $('drop').classList.remove('over'); });
$('drop').addEventListener('drop', (event) => { const [file] = event.dataTransfer.files; if (file) checkFile(file); });
