// Split-flap board: shows the pipeline job list as a flip display.
// Enhancement only. Without this file the list stays plain links with passed/running labels,
// and main.js keeps driving the run by changing each row's data-job.
(() => {
  const root = document.documentElement;
  const panel = document.querySelector('#projects .console');
  const list = panel && panel.querySelector('.jobs');
  if (!list) return;

  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const NAME_TILES = 17;
  const STATE_TILES = 7;
  const WORDS = { passed: 'PASSED', running: 'RUNNING', pending: 'PENDING' };
  const moving = () => root.classList.contains('motion');
  const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  const fit = (text, size) => text.toUpperCase().slice(0, size).padEnd(size);
  const canAnimate = typeof Element.prototype.animate === 'function';

  const tiles = (count, kind) => {
    const box = document.createElement('span');
    box.className = `flaps ${kind}`;
    box.setAttribute('aria-hidden', 'true');
    const items = Array.from({ length: count }, () => box.appendChild(document.createElement('span')));
    items.forEach((tile) => { tile.className = 'flap'; tile.timers = []; });
    return { box, items };
  };

  // One flap turning over: the tile folds away from the viewer, its character changes, it folds back.
  const turn = (tile, char) => {
    if (canAnimate) {
      tile.animate([
        { transform: 'perspective(240px) rotateX(0deg)' },
        { transform: 'perspective(240px) rotateX(-88deg)', offset: 0.5 },
        { transform: 'perspective(240px) rotateX(0deg)' },
      ], { duration: 140, easing: 'ease-in-out' });
    }
    tile.timers.push(setTimeout(() => { tile.textContent = char; }, 70));
  };

  // Shows a word on a row of tiles. Each tile cycles through a few random letters, left to right.
  const show = (items, text, { delay = 0, step = 22, cycles = 2, force = false } = {}) => {
    const chars = fit(text, items.length);
    items.forEach((tile, i) => {
      tile.timers.forEach(clearTimeout);
      tile.timers = [];
      const target = chars[i];
      const current = tile.textContent || ' ';
      if (!moving()) {
        tile.textContent = target.trim();
        return;
      }
      if (current === target && !(force && target !== ' ')) return;
      const frames = target === ' ' ? [] : Array.from({ length: cycles }, glyph);
      [...frames, target].forEach((char, k) => {
        tile.timers.push(setTimeout(() => turn(tile, char.trim()), delay + i * step + k * 85));
      });
    });
  };

  const rows = [...list.querySelectorAll('li')].map((li) => {
    const link = li.querySelector('a');
    const name = link.textContent.trim();
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = name;
    const nameTiles = tiles(NAME_TILES, 'name');
    link.replaceChildren(label, nameTiles.box);

    const stateTiles = tiles(STATE_TILES, 'state');
    const status = document.createElement('span');
    status.className = 'sr-only';
    li.append(stateTiles.box, status);
    return { li, name, names: nameTiles.items, states: stateTiles.items, status };
  });
  panel.classList.add('board');

  // Before the first run the board is blank if it is about to animate, otherwise it shows the result.
  const blank = moving();
  rows.forEach((row) => {
    const word = WORDS[row.li.dataset.job] || WORDS.pending;
    fit(row.name, NAME_TILES).split('').forEach((char, i) => { row.names[i].textContent = blank ? '' : char.trim(); });
    fit(word, STATE_TILES).split('').forEach((char, i) => { row.states[i].textContent = blank ? '' : char.trim(); });
    row.status.textContent = row.li.dataset.job;
  });

  // main.js moves every row through pending -> running -> its result; each change turns the flaps.
  rows.forEach((row) => {
    new MutationObserver(() => {
      const job = row.li.dataset.job;
      row.status.textContent = job;
      show(row.states, WORDS[job] || WORDS.pending, { step: 16, cycles: 1 });
    }).observe(row.li, { attributes: true, attributeFilter: ['data-job'] });
  });

  // A run (on first view, or "Run again") also flips the project names in, top to bottom.
  const flipNames = () => rows.forEach((row, i) => show(row.names, row.name, { delay: i * 110, cycles: 3, force: true }));
  const rerun = document.querySelector('#rerun');
  if (rerun) rerun.addEventListener('click', flipNames);

  // Quick view, or motion turned off: settle every tile at once.
  new MutationObserver(() => {
    if (moving()) return;
    rows.forEach((row) => {
      show(row.names, row.name);
      show(row.states, WORDS[row.li.dataset.job] || WORDS.pending);
    });
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
