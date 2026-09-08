const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const load = (file) => import(path.join(__dirname, '../apps/extension', file));

test('turns what people type into a site', async () => {
  const { hostFrom } = await load('sites.mjs');
  for (const text of ['reddit.com', ' WWW.Reddit.com ', 'https://www.reddit.com/r/videos?x=1']) assert.equal(hostFrom(text), 'reddit.com', text);
  assert.equal(hostFrom('m.facebook.com'), 'm.facebook.com');
  for (const text of ['', 'reddit', 'my site.com', '*', '*.com', 'chrome://settings', 'file:///etc', 'https://*/*']) assert.equal(hostFrom(text), undefined, text);
});
test('built-in sites cannot be added twice', async () => {
  const { covered } = await load('sites.mjs');
  assert.ok(covered('youtube.com') && covered('tiktok.com'));
  assert.ok(!covered('notyoutube.com') && !covered('reddit.com'));
});
test('tells dark pages from light ones', async () => {
  const { luminance } = await load('theme.mjs');
  assert.ok(luminance('rgb(15, 15, 15)') < 0.5);
  assert.ok(luminance('rgba(255, 255, 255, 1)') > 0.5);
  assert.equal(luminance('rgba(0, 0, 0, 0)'), undefined);
  assert.equal(luminance(''), undefined);
});
