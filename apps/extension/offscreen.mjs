import { analyze, load } from './engine.mjs';

const IDLE_MINUTES = 5;
let timer, working = 0;

function rest() {
  // Give the memory back when nobody has checked a video for a while.
  clearTimeout(timer);
  timer = setTimeout(() => { if (!working) chrome.runtime.sendMessage({ type: 'uncanny-idle' }); }, IDLE_MINUTES * 60000);
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'uncanny-engine') return;
  let gone = false;
  const send = (message) => { if (!gone) port.postMessage(message); };
  port.onDisconnect.addListener(() => { gone = true; });
  port.onMessage.addListener(async ({ frames }) => {
    working += 1;
    try {
      if (!frames) await load();
      else send({ result: await analyze(frames, { cancelled: () => gone, onFrame: (index, signal) => send({ index, signal }) }) });
    } catch (error) { send({ error: error.message }); }
    working -= 1;
    rest();
  });
});
rest();
