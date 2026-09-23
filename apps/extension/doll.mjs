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
  const id = `doll${++count}`, [left, top, width, height] = view === 'face' ? [56, 8, 358, 358] : [-40, -40, 548, 1586];
  // Three stacked layers: human, machine, eyes. The machine sits in a window that slides, so moving the line
  // only shifts layers. Clipping the drawing instead made Safari repaint all of her on every mouse move.
  const root = document.createElement('div'), slide = document.createElement('div'), inner = document.createElement('div');
  root.className = 'doll';
  root.ariaHidden = 'true';
  Object.assign(root.style, { position: 'relative', aspectRatio: `${width} / ${height}` });
  Object.assign(slide.style, { position: 'absolute', inset: 0, overflow: 'hidden', willChange: 'transform' });
  Object.assign(inner.style, { position: 'absolute', inset: 0, willChange: 'transform' });
  const layer = (parent) => {
    const svg = draw(parent, 'svg', { viewBox: `${left} ${top} ${width} ${height}` });
    Object.assign(svg.style, { position: 'absolute', inset: 0, width: '100%', height: '100%' });
    return svg;
  };
  const human = layer(root);
  slide.append(inner);
  root.append(slide);
  const machine = layer(inner), eyes = layer(root), defs = draw(eyes, 'defs', {});
  if (view === 'body') draw(human, 'image', { href: `${HERE}assets/paper.webp`, x: -40, y: -40, width: 548, height: 1586 });
  draw(human, 'image', { href: `${HERE}assets/human.webp`, width: 468, height: 1506 });
  draw(machine, 'image', { href: `${HERE}assets/robot.webp`, width: 468, height: 1506 });
  EYES.forEach((e, i) => {
    draw(draw(defs, 'clipPath', { id: `${id}-eye${i}` }), 'ellipse', { cx: e.x, cy: e.y, rx: e.rx, ry: e.ry, transform: `rotate(${e.turn} ${e.x} ${e.y})` });
    draw(draw(eyes, 'g', { 'clip-path': `url(#${id}-eye${i})` }), 'image', { class: 'pupil', href: `${HERE}assets/pupil.webp`, x: e.x - 20.5, y: e.y - 20.5, width: 41, height: 41 });
  });
  host.replaceChildren(root);
  const pupils = [...eyes.querySelectorAll('.pupil')];
  let line = 0, frame;

  function setLine(value) {
    line = value;
    // The line is measured across the whole drawing, so the face view needs its own share of it.
    const hidden = 100 * (1 - Math.min(1, Math.max(0, (value * 548 - 40 - left) / width)));
    slide.style.transform = `translateX(${-hidden}%)`;
    inner.style.transform = `translateX(${hidden}%)`;
  }

  setLine(0);
  return {
    root,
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
      const box = root.getBoundingClientRect();
      if (!box.width) return;
      const dx = clientX - (box.left + box.width * 0.5), dy = clientY - (box.top + box.height * (view === 'face' ? 0.56 : 0.155));
      const reach = Math.min(1, Math.hypot(dx, dy) / (box.width * 0.4)), angle = Math.atan2(dy, dx);
      const x = Math.cos(angle) * reach * 12, y = Math.sin(angle) * reach * 6;
      for (const pupil of pupils) pupil.style.transform = `translate(${x}px, ${y}px)`;
    },
  };
}
