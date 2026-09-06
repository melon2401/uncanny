// Is the page behind the button dark or light?
export function luminance(color) {
  const [r, g, b, a = 1] = (color.match(/[\d.]+/g) ?? []).map(Number);
  return b === undefined || a < 0.5 ? undefined : (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function pageTheme() {
  const html = document.documentElement;
  // YouTube paints its background on an inner element but marks the page itself.
  if (/(^|\.)youtube\.com$/.test(location.hostname)) return html.hasAttribute('dark') ? 'dark' : 'light';
  for (const element of [document.body, html]) {
    const light = element && luminance(getComputedStyle(element).backgroundColor);
    if (light !== undefined) return light < 0.5 ? 'dark' : 'light';
  }
  const scheme = getComputedStyle(html).colorScheme;
  if (scheme === 'dark' || scheme === 'light') return scheme;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
