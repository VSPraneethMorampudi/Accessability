const main = document.getElementById('main');
const make = (tag, props) => Object.assign(document.createElement(tag), props);
const picture = (alt) => make('img', { src: 'photo.svg', alt, width: 480, height: 300 });

function show() {
  const reports = location.hash === '#/reports';
  main.replaceChildren(
    make('h1', { textContent: reports ? 'Reports' : 'Home' }),
    make('p', { textContent: 'You have two pending tasks and one new message.' }),
    ...(reports ? [] : [picture('Team photo at the annual meet')]),
  );
  // Arrives later, like data from a server.
  if (reports) setTimeout(() => main.append(picture('Chart of monthly visits')), 300);
}
addEventListener('hashchange', show);
document
  .getElementById('lang')
  .addEventListener('click', () => (document.documentElement.lang = 'hi'));
show();
