const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../apps/extension/engine.mjs'), 'utf8');
const results = require('../docs/reports/public-test-2026-12-25.json');

const load = () => import('data:text/javascript,' + encodeURIComponent(source.slice(source.indexOf('// How these were chosen'))));
const loadSquares = () => import('data:text/javascript,' + encodeURIComponent(/export function squares[\s\S]*?\n}\n/.exec(source)[0]));

test('the shipped rule reproduces the published test', async () => {
  const { decide } = await load();
  const tally = {};
  for (const clip of results.clips) {
    const { verdict } = decide(clip.signals, clip.corners);
    assert.equal(verdict, clip.verdict, clip.id);
    tally[`${clip.label}/${verdict}`] = (tally[`${clip.label}/${verdict}`] || 0) + 1;
  }
  assert.deepEqual(tally, results.tally);
});
test('the numbers shown to people match the published test', async () => {
  const { decide } = await load();
  const { tally } = results, ai = results.clips.filter((c) => c.label === 'ai').length;
  assert.match(decide([9]).reason, new RegExp(`${tally['ai/ai']} of ${tally['ai/ai'] + tally['real/ai']} `));
  assert.match(decide([-9]).reason, new RegExp(`${tally['ai/real']} of ${ai} `));
  assert.match(decide([-2]).reason, new RegExp(`${tally['ai/few']} of ${ai} `));
});
test('each square of the frame counts the same', async () => {
  const { combine } = await load();
  assert.equal(combine([6, 6, 6]), 6);
  assert.equal(combine([6, 6, 6], [[0, 0, 0, 0], [0, 0, 0, 0]]), 6 / 5);
});
test('scores on a cutoff get the weaker answer', async () => {
  const { decide } = await load();
  assert.equal(decide([2]).verdict, 'unsure');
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
