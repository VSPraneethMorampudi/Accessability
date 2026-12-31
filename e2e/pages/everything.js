// Moves things from a script, without asking whether the visitor wants less motion.
const el = (id) => document.getElementById(id);
const loop = [{ transform: 'none' }, { transform: 'translateX(200px)' }];
el('script-loop').animate(loop, { duration: 1000, iterations: Infinity, direction: 'alternate' });
el('script-fade').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 30000, fill: 'both' });
window.moveLater = () => el('end').animate(loop, { duration: 1000, iterations: Infinity });

// The usual way to make a sound: an <audio> that is never put on the page.
el('beep').addEventListener('click', () => {
  window.beep = new Audio('/media/siren-3.wav');
  window.beep.play().catch(() => {});
});
el('menu').addEventListener('click', () => el('menu').setAttribute('aria-expanded', 'true'));
el('btn').addEventListener('click', () => (el('out').textContent = 'Applied'));

// A field that listens like React does: it looks at what the value was set to through the property.
let known = '';
const own = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
Object.defineProperty(el('name'), 'value', {
  configurable: true,
  get: () => own.get.call(el('name')),
  set: (v) => {
    known = v;
    own.set.call(el('name'), v);
  },
});
el('name').addEventListener('input', () => {
  const now = own.get.call(el('name'));
  if (now !== known) el('out').textContent = `Name is now "${(known = now)}"`;
});
