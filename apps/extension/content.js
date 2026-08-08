// Runs on YouTube, Instagram and TikTok, or on any page where you click the toolbar icon.
if (!globalThis.__uncannyLoaded) {
  globalThis.__uncannyLoaded = import(chrome.runtime.getURL('bubble.mjs'));
}
