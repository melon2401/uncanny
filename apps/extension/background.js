importScripts('capture.js');

// The detector lives in one hidden page, so it loads once and every tab shares it.
let opening;
async function openEngine() {
  if (await chrome.offscreen.hasDocument()) return;
  opening ??= chrome.offscreen.createDocument({
    url: 'offscreen.html', reasons: ['BLOBS'], justification: 'Runs the detector on video frames.',
  }).finally(() => { opening = undefined; });
  await opening;
}

// Some players don't let their pixels be read. Then the video is cut out of a screenshot,
// which Chrome only allows after a click on the toolbar icon.
async function cropScreenshot(frame, windowId) {
  const image = await createImageBitmap(await (await fetch(await chrome.tabs.captureVisibleTab(windowId, { format: 'png' }))).blob());
  const { x, y, width, height } = cropBounds(frame, image.width, image.height);
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext('2d').drawImage(image, x, y, width, height, 0, 0, width, height);
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return 'data:image/jpeg;base64,' + btoa(binary);
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const work = {
    'uncanny-prepare': () => openEngine(),
    'uncanny-screenshot': () => cropScreenshot(message.frame, sender.tab.windowId),
    'uncanny-idle': () => chrome.offscreen.closeDocument(),
    'uncanny-sites': () => chrome.runtime.openOptionsPage(),
  }[message?.type];
  if (!work) return false;
  work().then((value) => reply({ value }), (error) => reply({ error: error.message }));
  return true;
});

// Sites people add themselves. Chrome asks them for access first, on the settings page.
async function syncSites() {
  const { added = [] } = await chrome.storage.sync.get('added');
  const allowed = [];
  for (const host of added) if (await chrome.permissions.contains({ origins: [`https://*.${host}/*`] })) allowed.push(`https://*.${host}/*`);
  await chrome.scripting.unregisterContentScripts({ ids: ['added'] }).catch(() => {});
  if (allowed.length) await chrome.scripting.registerContentScripts([{ id: 'added', matches: allowed, js: ['capture.js', 'content.js'], runAt: 'document_idle' }]);
}
chrome.runtime.onInstalled.addListener(syncSites);
chrome.storage.onChanged.addListener((changes) => { if (changes.added) syncSites(); });

// The toolbar icon checks the video on any page, not just the three sites above.
chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['capture.js', 'content.js'] });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => globalThis.__uncannyShow().then((bubble) => bubble.fromToolbar()) });
  } catch (error) { console.warn('Uncanny can\'t run on this page.', error.message); }
});
