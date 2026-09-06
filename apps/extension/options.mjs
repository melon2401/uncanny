import { makeDoll } from './doll.mjs';
import { BUILT_IN, covered, hostFrom } from './sites.mjs';

const list = document.getElementById('sites'), form = document.getElementById('add'), field = document.getElementById('site'), note = document.getElementById('note');
const make = (tag, props, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
const saved = async () => ({ off: [], added: [], ...await chrome.storage.sync.get(['off', 'added']) });
const access = (host) => ({ origins: [`https://*.${host}/*`] });

async function draw() {
  const { off, added } = await saved();
  list.replaceChildren(
    ...Object.entries(BUILT_IN).map(([host, name]) => {
      const box = make('input', { type: 'checkbox', id: host, checked: !off.includes(host) });
      box.addEventListener('change', async () => {
        const now = (await saved()).off.filter((site) => site !== host);
        await chrome.storage.sync.set({ off: box.checked ? now : [...now, host] });
      });
      return make('li', {}, make('label', { htmlFor: host, textContent: name }), box);
    }),
    ...added.map((host) => make('li', {}, make('span', { textContent: host }), make('button', { type: 'button', textContent: 'Remove', ariaLabel: `Remove ${host}`, onclick: () => remove(host) }))),
  );
}
async function remove(host) {
  const { added } = await saved();
  await chrome.storage.sync.set({ added: added.filter((site) => site !== host) });
  await chrome.permissions.remove(access(host)).catch(() => {});
  note.textContent = `Removed ${host}. Refresh any open tabs.`;
  draw();
}
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const host = hostFrom(field.value);
  if (!host) { note.textContent = 'Type a site like reddit.com.'; return; }
  if (covered(host)) { note.textContent = 'That one is already in the list. Use its switch.'; return; }
  // Chrome only shows its question if this comes first after the click.
  if (!await chrome.permissions.request(access(host))) { note.textContent = `Chrome didn't get permission for ${host}, so it wasn't added.`; return; }
  const { added } = await saved();
  if (!added.includes(host)) await chrome.storage.sync.set({ added: [...added, host] });
  field.value = '';
  note.textContent = `Added ${host}. Refresh any open tabs.`;
  draw();
});

makeDoll(document.getElementById('face'), 'face');
draw();
