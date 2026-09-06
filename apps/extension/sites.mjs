// "https://www.reddit.com/r/videos" and "reddit.com" both mean reddit.com and everything under it.
export function hostFrom(input) {
  const words = input.trim().toLowerCase();
  if (!words || /\s/.test(words)) return undefined;
  try {
    const { protocol, hostname } = new URL(/^[a-z]+:\/\//.test(words) ? words : `https://${words}`);
    const host = hostname.replace(/^www\./, '');
    return /^https?:$/.test(protocol) && /^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/.test(host) ? host : undefined;
  } catch { return undefined; }
}
export const BUILT_IN = { 'www.youtube.com': 'YouTube', 'www.instagram.com': 'Instagram', 'www.tiktok.com': 'TikTok' };
export const covered = (host) => Object.keys(BUILT_IN).some((site) => site.slice(4) === host);
