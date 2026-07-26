const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../apps/extension/engine.mjs'), 'utf8');
const results = require('../docs/reports/public-test-2026-12-24.json');

const load = () => import('data:text/javascript,' + encodeURIComponent(source.slice(source.indexOf('// Fixed on development'))));

test('the shipped rule reproduces the published test', async () => {
  const { decide } = await load();
  const tally = {};
  for (const clip of results.clips) {
    const { verdict } = decide(clip.signals);
    assert.equal(verdict, clip.verdict, clip.id);
    tally[`${clip.label}/${verdict}`] = (tally[`${clip.label}/${verdict}`] || 0) + 1;
  }
  assert.deepEqual(tally, { 'ai/ai': 30, 'ai/unsure': 27, 'ai/real': 8, 'real/unsure': 5, 'real/real': 40 });
});
test('borderline scores are never turned into an answer', async () => {
  const { decide } = await load();
  for (const score of [2, 0, -1, -4]) assert.equal(decide(Array(6).fill(score)).verdict, 'unsure');
});
