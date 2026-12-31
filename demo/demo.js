// The demo page's own behaviour: language, districts, news line, sirens, film captions, the SMS form
// and the line to copy. Nothing in here is needed for the accessibility button.
(() => {
  'use strict';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const html = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // --- example data -----------------------------------------------------------------------------
  const DISTRICTS = {
    nadipur: { mm: 148, level: 3 },
    telghat: { mm: 90, level: 2 },
    harapur: { mm: 78, level: 2 },
    palasgarh: { mm: 66, level: 1 },
    chandrakot: { mm: 36, level: 1 },
    mohangarh: { mm: 23, level: 0 },
    aranyapur: { mm: 20, level: 0 },
    devkund: { mm: 13, level: 0 },
    salvan: { mm: 13, level: 0 },
    jhiriya: { mm: 12, level: 0 },
    kesarpur: { mm: 12, level: 0 },
    amraband: { mm: 10, level: 0 },
    himgiri: { mm: 7, level: 0 },
  };

  // --- texts ------------------------------------------------------------------------------------
  const EN = {
    title: document.title,
    'result.rain': '{mm} mm of rain since yesterday.',
    'news.go': 'Let it run again',
    'siren.play': 'Play the {siren}',
    'siren.stop': 'Stop the {siren}',
    'cue.1': 'On a quiet day every district is green and there are no drops.',
    'cue.2': '[Rain starts] One drop, yellow: be updated.',
    'cue.3': '[Rain gets louder] Two drops, orange: be prepared.',
    'cue.4': '[Siren climbs three times] Three drops, red: take action.',
    'cue.5': 'Go to higher ground. Keep away from rivers, drains and bridges.',
    'sms.empty': 'Enter your mobile number.',
    'sms.bad': 'A mobile number has 10 digits and starts with 6, 7, 8 or 9.',
    'sms.done':
      'Done. On a real website this number would now get warnings for {district}. This is a demo: nothing was sent or saved.',
    'add.copied': 'Copied',
    'add.blocked': 'Copying is blocked here. Select the line and copy it.',
    'opt.light': 'This colour is too light for white letters. Pick a darker one.',
  };
  $$('[data-t]').forEach((e) => (EN[e.dataset.t] = e.textContent.replace(/\s+/g, ' ').trim()));
  $$('[data-tl]').forEach((e) => (EN[e.dataset.tl] = e.getAttribute('aria-label')));
  $$('[data-talt]').forEach((e) => (EN[e.dataset.talt] = e.alt));
  const TEXTS = { en: EN, hi: window.DEMO_HI };
  let lang = 'en';
  const t = (key, values = {}) =>
    (TEXTS[lang][key] ?? EN[key]).replace(/\{(\w+)\}/g, (_, name) => values[name]);

  function setLang(next) {
    lang = next;
    html.lang = next; // the accessibility button follows this
    document.title = t('title');
    $$('[data-t]').forEach((e) => (e.textContent = t(e.dataset.t)));
    $$('[data-tl]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.tl)));
    $$('[data-talt]').forEach((e) => (e.alt = t(e.dataset.talt)));
    const other = next === 'en' ? 'hi' : 'en';
    const btn = $('#lang');
    btn.textContent = other === 'hi' ? 'हिन्दी' : 'English';
    btn.lang = other;
    fillDistricts();
    showDistrict();
    news();
    sirens.forEach((s) => s.label());
    captions();
    hideError();
    $('#sms-done').textContent = '';
    line();
  }
  $('#lang').addEventListener('click', () => {
    setLang(lang === 'en' ? 'hi' : 'en');
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    try {
      history.replaceState(null, '', url);
    } catch {
      /* not possible for a page opened straight from a disk */
    }
  });

  // --- drops: the warning level without colour ----------------------------------------------------
  function drops(level) {
    const NS = 'http://www.w3.org/2000/svg';
    return [1, 2, 3].map((n) => {
      const svg = document.createElementNS(NS, 'svg');
      const use = document.createElementNS(NS, 'use');
      use.setAttribute('href', '#drop');
      svg.setAttribute('aria-hidden', 'true');
      if (n <= level) svg.classList.add('on');
      svg.append(use);
      return svg;
    });
  }
  $$('[data-drops]').forEach((e) => e.append(...drops(+e.dataset.drops)));

  // --- your district -------------------------------------------------------------------------------
  const picker = $('#district');
  const smsDistrict = $('#sms-district');

  function fillDistricts() {
    for (const select of [picker, smsDistrict]) {
      const kept = select.value || 'nadipur';
      select.replaceChildren(...Object.keys(DISTRICTS).map((id) => new Option(t(`d.${id}`), id)));
      select.value = kept;
    }
    $('#rows').replaceChildren(
      ...Object.entries(DISTRICTS).map(([id, { mm, level }]) => {
        const row = document.createElement('tr');
        const name = document.createElement('th');
        name.scope = 'row';
        name.textContent = t(`d.${id}`);
        row.setAttribute('role', 'row');
        name.setAttribute('role', 'rowheader');
        const warning = document.createElement('td');
        const mark = document.createElement('span');
        mark.className = `drops l${level}`;
        mark.append(...drops(level));
        warning.append(mark, ` ${t(`lv.${level}`)}`);
        const rain = document.createElement('td');
        const amount = document.createElement('div');
        const bar = document.createElement('span');
        amount.className = 'amount';
        bar.className = 'bar';
        bar.style.setProperty('--mm', mm);
        amount.append(bar, String(mm));
        rain.append(amount);
        for (const cell of [warning, rain]) cell.setAttribute('role', 'cell');
        row.append(name, warning, rain);
        return row;
      }),
    );
  }

  function showDistrict() {
    const id = picker.value;
    const { mm, level } = DISTRICTS[id];
    const box = $('#result');
    box.className = `result l${level}`;
    const mark = document.createElement('span');
    mark.className = 'drops';
    mark.append(...drops(level));
    $('.result-level').replaceChildren(
      mark,
      `${t(`lv.${level}`)}: ${t(`lv.${level}.name`).toLowerCase()}`,
    );
    $('.result-rain').textContent = t('result.rain', { mm });
    $('.result-do').textContent = t(`lv.${level}.do`);
    $$('.districts path').forEach((p) => p.classList.toggle('on', p.dataset.district === id));
    const on = $('.districts .on');
    on.parentNode.append(on); // its outline is drawn over the neighbours
  }
  picker.addEventListener('change', showDistrict);
  // The map can be clicked too. It adds nothing that the list doesn't have, so it stays out of the tab order.
  $('.districts').addEventListener('click', (e) => {
    if (!e.target.dataset.district) return;
    picker.value = e.target.dataset.district;
    showDistrict();
  });

  // --- news: moves by itself, so it can be stopped, and then everything is in view ------------------
  let stopped = false;
  const run = $('.ticker-run');
  const copy = $('ul', run).cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  run.append(copy);

  function news() {
    // data-a11y-* is what the accessibility button sets on <html>, for a site's own code to follow.
    const wished = html.hasAttribute('data-a11y-pause-animation') || reduced.matches;
    $('.news').classList.toggle('still', stopped || wished);
    const btn = $('#news-stop');
    btn.hidden = wished;
    btn.textContent = t(stopped ? 'news.go' : 'news.stop');
  }
  $('#news-stop').addEventListener('click', () => {
    stopped = !stopped;
    news();
  });
  new MutationObserver(news).observe(html, { attributeFilter: ['data-a11y-pause-animation'] });
  reduced.addEventListener('change', news);

  // --- sirens ------------------------------------------------------------------------------------
  const sirens = $$('[data-siren]').map((btn) => {
    const item = btn.closest('li');
    const audio = $('audio', item);
    const head = $('.playhead', item);
    const NS = 'http://www.w3.org/2000/svg';
    const symbol = document.createElementNS(NS, 'svg');
    const use = document.createElementNS(NS, 'use');
    const text = document.createElement('span');
    symbol.setAttribute('aria-hidden', 'true');
    symbol.append(use);
    btn.append(symbol, text);

    const label = () => {
      const name = t(`lv.${btn.dataset.siren}.siren`);
      use.setAttribute('href', audio.paused ? '#play' : '#stop');
      text.textContent = t(audio.paused ? 'siren.play' : 'siren.stop', {
        siren: lang === 'en' ? name.toLowerCase() : name,
      });
      item.classList.toggle('playing', !audio.paused);
    };
    const step = () => {
      const at = audio.duration ? audio.currentTime / audio.duration : 0;
      head.setAttribute('transform', `translate(${(at * 232).toFixed(1)})`);
      if (!audio.paused) requestAnimationFrame(step);
    };
    const stop = () => {
      audio.pause();
      audio.currentTime = 0;
    };
    btn.addEventListener('click', () => {
      if (!audio.paused) return stop();
      sirens.forEach((s) => s.stop());
      audio.play().catch(label);
    });
    audio.addEventListener('play', () => (label(), step()));
    audio.addEventListener('pause', label);
    audio.addEventListener('ended', () => (stop(), label(), step()));
    return { label, stop };
  });

  // --- film captions -------------------------------------------------------------------------------
  // Added here and not with <track>, because browsers don't load caption files for a page opened from a disk.
  const film = $('#film');
  const CUES = [
    [0.4, 4.8],
    [5, 10.8],
    [11, 16.8],
    [17, 20.4],
    [20.6, 24],
  ];
  const tracks = {};
  function captions() {
    for (const id of ['en', 'hi']) {
      if (tracks[id]) continue;
      tracks[id] = film.addTextTrack('captions', id === 'en' ? 'English' : 'हिन्दी', id);
      CUES.forEach(([from, to], i) =>
        tracks[id].addCue(new VTTCue(from, to, TEXTS[id][`cue.${i + 1}`])),
      );
    }
    tracks.en.mode = lang === 'en' ? 'showing' : 'disabled';
    tracks.hi.mode = lang === 'hi' ? 'showing' : 'disabled';
  }

  // --- SMS form --------------------------------------------------------------------------------------
  const phone = $('#phone');
  const error = $('#phone-error');
  function hideError() {
    error.hidden = true;
    error.textContent = '';
    phone.removeAttribute('aria-invalid');
  }
  const check = () => {
    const digits = phone.value.replace(/\D/g, '');
    return !digits ? 'sms.empty' : /^[6-9]\d{9}$/.test(digits) ? null : 'sms.bad';
  };
  phone.addEventListener('input', () => error.hidden || check() || hideError());
  $('#form').addEventListener('submit', (e) => {
    e.preventDefault();
    const wrong = check();
    $('#sms-done').textContent = '';
    if (wrong) {
      error.textContent = t(wrong);
      error.hidden = false;
      phone.setAttribute('aria-invalid', 'true');
      phone.focus();
      return;
    }
    hideError();
    phone.value = '';
    $('#sms-done').textContent = t('sms.done', { district: t(`d.${smsDistrict.value}`) });
  });

  // --- the line to copy, and a preview of it on this page ----------------------------------------------
  const options = $('#options');
  const tag = $('script[src$="accessibility.js"]');
  /** Contrast of white letters on the colour (WCAG 2). The button needs 4.5. */
  const onWhite = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
  };
  const quote = (s) =>
    s.trim().replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  function chosen() {
    const d = new FormData(options);
    const colour = d.get('accent');
    const light = onWhite(colour) < 4.5;
    // The button's own colour needs no option.
    const accent = light || colour === $('#o-colour').defaultValue ? null : colour;
    return {
      light,
      accent,
      side: d.get('side'),
      gov: d.has('gov'),
      folder: d.get('folder'),
      statement: d.get('statement'),
    };
  }

  function line() {
    const c = chosen();
    $('#o-colour-error').textContent = c.light ? t('opt.light') : '';
    const folder = `${quote(c.folder).replace(/\/+$/, '')}/`;
    const attrs = [
      c.gov && 'data-preset="gov"',
      c.accent && `data-accent="${c.accent}"`,
      c.side === 'left' && 'data-side="left"',
      c.statement.trim() && `data-statement-url="${quote(c.statement)}"`,
    ].filter(Boolean);
    $('#line code').textContent =
      `<script src="${folder}accessibility.js"${attrs.map((a) => ` ${a}`).join('')}></script>`;
    $('#copied').textContent = '';
  }

  function preview() {
    const api = window.A11yWidget;
    if (!api) return;
    const c = chosen();
    api.getInstance()?.destroy();
    api.init(
      {
        preset: c.gov ? 'gov' : 'commercial',
        position: { side: c.side },
        theme: c.accent ? { accent: c.accent } : undefined,
        aboutUrl: new URL('how-it-works.html', tag.src).href,
      },
      { scriptSrc: tag.src },
    );
  }
  options.addEventListener('submit', (e) => e.preventDefault());
  options.addEventListener('input', line);
  options.addEventListener(
    'change',
    (e) => ['accent', 'side', 'gov'].includes(e.target.name) && preview(),
  );

  $('#copy').addEventListener('click', async () => {
    let done = true;
    try {
      await navigator.clipboard.writeText($('#line code').textContent);
    } catch {
      done = false;
      getSelection().selectAllChildren($('#line code'));
    }
    $('#copied').textContent = t(done ? 'add.copied' : 'add.blocked');
  });

  setLang(new URLSearchParams(location.search).get('lang') === 'hi' ? 'hi' : 'en');
})();
