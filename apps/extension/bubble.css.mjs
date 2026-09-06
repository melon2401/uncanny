export default `
:host { all: initial; position: fixed; z-index: 2147483000; left: 0; top: 0; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.root { --night: #101114; --lift: #191d28; --line: #30343e; --text: #f4f1eb; --soft: #a9adb9; --paper: #f8f7f2; --orange: #e27640; --denim: #2454d6; --sky: #7c9bff;
  --rim: #ffffff4d; --disc: #46557c; --go: #35c46f; --wait: #ffc531; --stop: #d93a33;
  position: absolute; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; color: var(--text); font: 400 14px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
.root.light { --night: #ffffff; --lift: #f1efe9; --line: #dcdad3; --text: #1b1c20; --soft: #5b5f6b; --rim: #0000001f; --disc: #f8f7f2; --go: #16914a; --wait: #e0a100; --stop: #d93a33; }
.root.left { align-items: flex-end; transform: translateX(calc(-100% + 48px)); }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; }
:focus-visible { outline: 2px solid var(--orange); outline-offset: 2px; }

.pill { display: flex; align-items: center; position: relative; height: 48px; padding: 4px; background: var(--ring, var(--night)); border-radius: 24px; box-shadow: 0 1px 3px #0006, 0 0 0 1px var(--rim); touch-action: none; user-select: none; }
.left .pill { flex-direction: row-reverse; }
.face { position: relative; flex: none; width: 40px; height: 40px; overflow: hidden; border-radius: 50%; background: var(--disc); }
.green { --ring: var(--go); } .yellow { --ring: var(--wait); } .red { --ring: var(--stop); }
.busy { --ring: conic-gradient(var(--sky) var(--done, 0%), var(--night) 0); }
.face .doll { display: block; width: 100%; height: 100%; }
.pupil { transition: transform .1s ease-out; }
.beam { position: absolute; inset: 0 auto 0 0; width: 2px; background: var(--denim); }
.words { display: flex; align-items: center; gap: 8px; padding: 0 14px 0 10px; height: 40px; white-space: nowrap; font-weight: 650; color: #fff; }

.left .words { padding: 0 10px 0 14px; }
.words svg { width: 10px; height: 10px; transition: transform .15s; } .open .words svg { transform: rotate(180deg); }
.hint { position: absolute; left: 56px; top: 9px; padding: 5px 10px; font-size: 13px; white-space: nowrap; background: var(--night); box-shadow: 0 0 0 1px var(--rim); border-radius: 6px; opacity: 0; pointer-events: none; transition: opacity .12s; }
.left .hint { left: auto; right: 56px; }
.root:not(.red, .open, .busy) .pill:is(:hover, :focus-visible) + .hint { opacity: 1; }

.card { width: 306px; max-height: calc(100vh - 24px); overflow: auto; background: var(--night); border-radius: 10px; box-shadow: 0 8px 28px #0008, 0 0 0 1px var(--rim); }
.sheet { position: relative; height: 176px; background: var(--paper); display: grid; place-items: center; }
.sheet .doll { height: 164px; }
.corner { position: absolute; width: 11px; height: 11px; border: solid #c6531a; }
.tl { top: 10px; left: 10px; border-width: 1.5px 0 0 1.5px; } .tr { top: 10px; right: 10px; border-width: 1.5px 1.5px 0 0; }
.bl { bottom: 10px; left: 10px; border-width: 0 0 1.5px 1.5px; } .br { bottom: 10px; right: 10px; border-width: 0 1.5px 1.5px 0; }
.body { padding: 14px 16px 12px; }
h2 { margin: 0 0 4px; font-size: 19px; line-height: 1.2; letter-spacing: -.02em; }
p { margin: 0; color: var(--soft); }
ol { list-style: none; margin: 14px 0 0; padding: 0; display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; }
ol canvas { display: block; width: 100%; aspect-ratio: 3 / 4; border-radius: 3px; background: #000; }
.bar { position: relative; height: 6px; margin-top: 5px; background: var(--line); }
.bar::after { content: ""; position: absolute; left: 50%; top: -1px; width: 1px; height: 8px; background: #8b90a0; }
.bar i { position: absolute; top: 0; bottom: 0; } .bar .ai { left: 50%; background: var(--sky); } .bar .real { right: 50%; background: var(--orange); }
.key { display: flex; justify-content: space-between; margin: 6px 0 14px; font-size: 11px; color: var(--soft); }
.again { width: 100%; min-height: 40px; font-weight: 650; color: #fff; background: var(--denim); border: 1px solid #527bff; border-radius: 8px; } .again:hover { background: #3063ed; }
details { margin-top: 12px; border-top: 1px solid var(--line); } summary { padding: 10px 0; font-size: 13px; cursor: pointer; }
details p { font-size: 12px; } .label { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
.label button { min-height: 36px; font-size: 13px; border: 1px solid var(--soft); border-radius: 6px; } .label button:hover { background: var(--lift); }
.foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); font-size: 12px; color: var(--soft); }
.foot button { flex: none; padding: 4px 0; text-decoration: underline; text-underline-offset: 2px; } .foot button:hover { color: var(--text); }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;
