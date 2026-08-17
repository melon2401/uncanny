const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const load = () => import(path.join(__dirname, '../apps/extension/label.mjs'));

test("reads the labels sites put on AI video", async () => {
  const { kindOf } = await load();
  for (const text of ['AI info', 'AI-generated', 'Altered or synthetic content', ' Creator labeled as AI-generated ']) assert.equal(kindOf(text, 'www.instagram.com'), 'ai', text);
  for (const text of ['AI', 'ⓘ AI']) assert.equal(kindOf(text, 'www.youtube.com'), 'ai');
  assert.equal(kindOf('Captured with a camera', 'www.youtube.com'), 'camera');
});
test('ignores captions and comments that only mention AI', async () => {
  const { kindOf } = await load();
  for (const text of ['Is this AI?', '#ai', 'not AI-generated', 'made with AI lol', 'AI info below']) assert.equal(kindOf(text, 'www.youtube.com'), undefined, text);
  assert.equal(kindOf('AI', 'www.instagram.com'), undefined);
});
