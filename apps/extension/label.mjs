// Reads the label the site itself puts on a video, such as YouTube's "AI" tag or Instagram's "AI info".
const AI = /^(ai[ -]generated( content)?|ai info|made with ai|altered or synthetic content|(creator|creators) labell?ed as ai[ -]generated)$/i;
const CAMERA = /^captured with a camera$/i;

export function kindOf(text, host) {
  // YouTube writes its tag as "ⓘ AI". Hashtags stay as they are, so "#ai" doesn't count.
  const words = text.replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}#@]+/u, '').trim();
  if (AI.test(words) || (/(^|\.)youtube\.com$/.test(host) && words === 'AI')) return 'ai';
  return CAMERA.test(words) ? 'camera' : undefined;
}

// On the video, or just below it. Anything further away may belong to another post.
export function belongs(label, video) {
  const x = label.left + label.width / 2, y = label.top + label.height / 2;
  return label.width > 0 && label.height > 0 && x >= video.left && x <= video.right && y >= video.top && y <= video.bottom + 160;
}

export function siteLabel(video) {
  const box = video.getBoundingClientRect(), found = {};
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const { data, parentElement } = walker.currentNode;
    if (data.length > 60 || !parentElement) continue;
    const kind = kindOf(data, location.hostname);
    if (!kind || found[kind] || !belongs(parentElement.getBoundingClientRect(), box)) continue;
    if (getComputedStyle(parentElement).visibility !== 'hidden') found[kind] = data.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  }
  return found.ai ? { kind: 'ai', text: found.ai } : found.camera ? { kind: 'camera', text: found.camera } : undefined;
}
