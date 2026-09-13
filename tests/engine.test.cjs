const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../apps/extension/engine.mjs'), 'utf8');
const results = require('../docs/reports/public-test-2026-12-25.json');
const shorts = require('../docs/reports/shorts-test.json');

const load = () => import('../apps/extension/rule.mjs');
const loadSquares = () => import('data:text/javascript,' + encodeURIComponent(/export function squares[\s\S]*?\n}\n/.exec(source)[0]));

test('the shipped rule reproduces the published Shorts test', async () => {
  const { decide } = await load();
  const tally = {};
  for (const clip of shorts.clips.filter((c) => c.part === 'final')) {
    const { verdict } = decide([clip.score], [], Math.min(...clip.size));
    tally[`${clip.label}/${verdict}`] = (tally[`${clip.label}/${verdict}`] || 0) + 1;
  }
  assert.deepEqual(tally, { 'ai/ai': 34, 'ai/unsure': 21, 'ai/few': 18, 'ai/real': 17, 'real/unsure': 7, 'real/few': 19, 'real/real': 94 });
  assert.match(decide([9]).reason, /34 of 90 AI clips .* 0 of 120 real Shorts/);
  assert.match(decide([-9]).reason, /17 of 90 /);
  assert.match(decide([-2]).reason, /18 of 90 /);
});
test('the older test, scored again, matches what the docs say', async () => {
  const { decide } = await load();
  const red = (label) => results.clips.filter((c) => c.label === label && decide(c.signals, c.corners).verdict === 'ai').length;
  assert.equal(red('ai'), 33);
  assert.equal(red('real'), 3);
});
test('each square of the frame counts the same', async () => {
  const { combine } = await load();
  assert.equal(combine([6, 6, 6]), 6);
  assert.equal(combine([6, 6, 6], [[0, 0, 0, 0], [0, 0, 0, 0]]), 6 / 5);
});
test('scores on a cutoff get the weaker answer', async () => {
  const { decide } = await load();
  assert.equal(decide([1]).verdict, 'unsure');
  assert.equal(decide([-1.5]).verdict, 'unsure');
  assert.equal(decide([-4]).verdict, 'few');
});
test('small videos are never cleared', async () => {
  const { decide } = await load();
  assert.equal(decide([-9], [], 478).verdict, 'unsure');
  assert.equal(decide([-2], [], 478).verdict, 'unsure');
  assert.equal(decide([9], [], 478).verdict, 'ai');
  assert.equal(decide([-9], [], 608).verdict, 'real');
});
test('small frames are not checked twice', async () => {
  const { squares } = await loadSquares();
  assert.equal(squares(1080, 1920).length, 5);
  assert.equal(squares(480, 854).length, 3);
  assert.equal(squares(512, 288).length, 1);
});
