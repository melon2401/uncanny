const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '../apps/extension');
const source = fs.readFileSync(path.join(root, 'capture.js'), 'utf8');
const url = 'https://www.youtube.com/shorts/example';

function fixture(blockPixels = false) {
  const video = { readyState: 4, videoWidth: 360, videoHeight: 640, currentTime: 1,
    currentSrc: 'blob:video-one', paused: false, ended: false,
    getBoundingClientRect: () => ({ left: 100, top: 20, right: 460, bottom: 660, width: 360, height: 640 }) };
  const style = { visibility: 'visible', display: 'block', opacity: '1', objectPosition: '50% 50%', transform: 'none', objectFit: 'contain' };
  const context = vm.createContext({ URL, location: { href: url }, innerWidth: 1000, innerHeight: 800,
    getComputedStyle: () => style,
    document: { querySelectorAll: () => [video], createElement: () => ({ getContext: () => ({ drawImage() {} }), toDataURL() {
      if (blockPixels) { const e = new Error('CORS'); e.name = 'SecurityError'; throw e; }
      return 'data:image/jpeg;base64,frame';
    } }) } });
  vm.runInContext(source, context);
  return { context, video, style, sample: () => context.sampleVideo('job', url) };
}
test('accepts real platform hosts, rejects lookalike hosts and ordinary YouTube pages', () => {
  const { context: c } = fixture();
  for (const u of ['https://www.youtube.com/shorts/x', 'https://www.instagram.com/reels/', 'https://www.tiktok.com/@a/video/1']) assert.ok(c.detectPlatform(u));
  for (const u of ['https://youtube.com.evil.test/shorts/x', 'https://example.com/?tiktok.com', 'https://www.youtube.com/watch?v=x']) assert.equal(c.detectPlatform(u), null);
});
test('samples clean pixels and refuses paused or stalled playback', () => {
  const f = fixture(); assert.equal(f.sample().method, 'Video pixels');
  assert.throws(f.sample, /stalled/);
  f.video.currentTime = 2; f.video.paused = true; assert.throws(f.sample, /paused/);
});
test('does not mix a changed video or navigation into the same session', () => {
  const f = fixture(); f.sample(); f.video.currentSrc = 'blob:other';
  assert.throws(f.sample, /video changed/);
  f.context.location.href = 'https://example.com'; assert.throws(f.sample, /page changed/);
});
test('CORS fallback calculates a centered letterbox crop and retina coordinates', () => {
  const f = fixture(true); f.video.videoWidth = 640; f.video.videoHeight = 360;
  const frame = f.sample(); assert.equal(frame.method, 'Visible video crop');
  assert.equal(frame.rect.width, 360); assert.equal(frame.rect.height, 202.5);
  const r = f.context.cropBounds(frame, 2000, 1600);
  assert.equal(r.x, 200); assert.equal(r.y, 478); assert.equal(r.width, 720); assert.equal(r.height, 405);
});
test('refuses hidden, partial, and unsupported transformed players', () => {
  const f = fixture(true); f.style.display = 'none'; assert.throws(f.sample, /No visible/);
  f.style.display = 'block'; f.style.transform = 'matrix(1,0,0,1,0,0)'; assert.throws(f.sample, /layout/);
  f.video.currentTime++; f.style.transform = 'none'; f.context.innerHeight = 300; assert.throws(f.sample, /entire video/);
});

