// Plays Bhashini's translation plugin, as far as the widget has to do with it: the same names and roles,
// where it keeps the choice, and how its list opens and closes. It never changes <html lang>. The real
// plugin gets the translations from a server; here they are in the page.
const make = (tag, attrs, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...kids);
  return el;
};
const chosen = localStorage.getItem('preferredLanguage');
const reloads = !location.search.includes('still');

const btn = make(
  'button',
  {
    role: 'combobox',
    'aria-label': 'Language Translator',
    'aria-expanded': 'false',
    'aria-haspopup': 'listbox',
    'aria-controls': 'bhashiniLanguageDropdown',
    class: 'bhashini-dropdown-btn',
  },
  'अA',
);
const list = make(
  'ul',
  { id: 'bhashiniLanguageDropdown', role: 'listbox', 'aria-label': 'Select language' },
  ...Object.entries({ en: 'English', hi: 'Hindi (हिन्दी)', ta: 'Tamil (தமிழ்)' }).map(
    ([code, name]) =>
      make(
        'li',
        { role: 'option', tabindex: '0', 'data-value': code, 'aria-selected': code === chosen },
        name,
      ),
  ),
);
const wrapper = make('div', { id: 'bhashini-translation', class: 'bhashini-dropdown' }, btn, list);

const show = (open) => {
  list.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
};
const translate = (code) => {
  for (const el of document.querySelectorAll('[data-hi]')) {
    el.dataset.en ??= el.textContent;
    el.textContent = el.dataset[code];
  }
};

// A press anywhere on it opens or closes the list, any other press on the page closes it.
wrapper.addEventListener('click', (e) => {
  e.stopPropagation();
  e.preventDefault();
  show(list.hidden);
});
window.onclick = (e) => {
  if (!e.target.matches('.bhashini-dropdown-btn')) show(false);
};
list.addEventListener('click', (e) => {
  const code = e.target.dataset.value;
  for (const li of list.children) li.setAttribute('aria-selected', String(li === e.target));
  localStorage.setItem('preferredLanguage', code);
  if (reloads) location.reload();
  else translate(code);
});

show(false);
// The real one arrives from another server, after the page.
setTimeout(() => {
  document.querySelector('.bhashini-plugin-container').append(wrapper);
  if (chosen && chosen !== 'en') translate(chosen);
}, 200);
