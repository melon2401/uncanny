// Runs on the sites you switched on, or on any page where you click the toolbar icon.
globalThis.__uncannyShow ??= () => (globalThis.__uncannyLoaded ??= import(chrome.runtime.getURL('bubble.mjs')));

if (!globalThis.__uncannyWatching) {
  globalThis.__uncannyWatching = true;
  const allowed = ({ off = [] }) => !off.includes(location.hostname);
  chrome.storage.sync.get(['off']).then((saved) => { if (allowed(saved)) globalThis.__uncannyShow(); });
  chrome.storage.onChanged.addListener(async (changes) => {
    if (!changes.off) return;
    const on = allowed({ off: changes.off.newValue });
    if (on || globalThis.__uncannyLoaded) (await globalThis.__uncannyShow()).turn(on);
  });
}
