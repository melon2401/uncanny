// The paper doll. Left of the scan line she's a machine, right of it she's human.
const HERE = new URL('.', import.meta.url).href;
const EYES = [{ x: 173.8, y: 211.4, rx: 30.5, ry: 18.8, turn: 13 }, { x: 295.6, y: 201.2, rx: 30, ry: 18.1, turn: -28 }];
let count = 0;

const SVG = 'http://www.w3.org/2000/svg';
function draw(parent, name, attributes) {
  // Built node by node because YouTube blocks innerHTML.
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent.append(node);
  return node;
}

// view: 'body' shows all of her, 'face' crops to her head for the small button.
export function makeDoll(host, view = 'body') {
  const id = `doll${++count}`;
  host.replaceChildren();
  const svg = draw(host, 'svg', { class: 'doll', viewBox: view === 'face' ? '56 8 358 358' : '-40 -40 548 1586', 'aria-hidden': 'true' });
  const defs = draw(svg, 'defs', {});
  draw(draw(defs, 'clipPath', { id: `${id}-scan` }), 'rect', { x: -40, y: -40, width: 0, height: 1586 });
  EYES.forEach((e, i) => draw(draw(defs, 'clipPath', { id: `${id}-eye${i}` }), 'ellipse', { cx: e.x, cy: e.y, rx: e.rx, ry: e.ry, transform: `rotate(${e.turn} ${e.x} ${e.y})` }));
  if (view === 'body') draw(svg, 'image', { href: `${HERE}assets/paper.webp`, x: -40, y: -40, width: 548, height: 1586 });
  draw(svg, 'image', { href: `${HERE}assets/human.webp`, width: 468, height: 1506 });
  draw(svg, 'image', { href: `${HERE}assets/robot.webp`, width: 468, height: 1506, 'clip-path': `url(#${id}-scan)` });
  EYES.forEach((e, i) => draw(draw(svg, 'g', { 'clip-path': `url(#${id}-eye${i})` }), 'image', { class: 'pupil', href: `${HERE}assets/pupil.webp`, x: e.x - 20.5, y: e.y - 20.5, width: 41, height: 41 }));
  const scan = svg.querySelector('rect');
  const pupils = [...svg.querySelectorAll('.pupil')];
  let line = 0, frame;

  function setLine(value) {
    line = value;
    scan.setAttribute('width', Math.max(0, value * 548));
  }

  return {
    svg,
    get line() { return line; },
    // value: 0 is her left edge, 1 is her right edge. Values outside that are fine.
    scanTo(value, ms = 0, onStep) {
      cancelAnimationFrame(frame);
      if (!ms || matchMedia('(prefers-reduced-motion: reduce)').matches) { setLine(value); onStep?.(value); return; }
      const from = line, began = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - began) / ms);
        const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
        setLine(from + (value - from) * eased);
        onStep?.(line);
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    },
    // Look at a point on the page.
    lookAt(clientX, clientY) {
      const box = svg.getBoundingClientRect();
      if (!box.width) return;
      const dx = clientX - (box.left + box.width * 0.5), dy = clientY - (box.top + box.height * (view === 'face' ? 0.56 : 0.155));
      const reach = Math.min(1, Math.hypot(dx, dy) / (box.width * 0.8)), angle = Math.atan2(dy, dx);
      const x = Math.cos(angle) * reach * 12, y = Math.sin(angle) * reach * 6;
      for (const pupil of pupils) pupil.style.transform = `translate(${x}px, ${y}px)`;
    },
  };
}
