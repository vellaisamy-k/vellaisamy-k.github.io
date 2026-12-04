// Decorative effects. Loaded after main.js, which sets html.motion.
(() => {
  const root = document.documentElement;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const moving = () => root.classList.contains('motion');

  const whenSeen = (element, callback) => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      callback();
    }, { threshold: 0.4 });
    observer.observe(element);
  };

  // Orbiting skills
  const rings = [
    // Short labels on the inner and outer rings, long ones between, so they clear each other.
    { inset: '31%', time: '26s', dir: 'normal', color: '--pass', items: ['C#', 'API', 'LINQ', 'MVC'] },
    { inset: '18%', time: '40s', dir: 'reverse', color: '--accent', items: ['☁ Azure', 'Bicep', 'PostgreSQL', 'Cosmos DB', 'Service Bus', 'SQL Server'] },
    { inset: '4%', time: '60s', dir: 'normal', color: '--muted', items: ['CI/CD', 'Git', 'REST', 'Dapper', 'MySQL', 'jQuery', 'XUnit', '✦ AI'] },
  ];
  const orbit = $('#orbit');
  rings.forEach(({ inset, time, dir, color, items }) => {
    const ring = document.createElement('div');
    ring.className = 'ring';
    ring.style.cssText = `--inset:${inset};--time:${time};--dir:${dir};--chip:var(${color})`;
    items.forEach((text, i) => {
      const angle = (i / items.length) * Math.PI * 2;
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.textContent = text;
      chip.style.left = `${50 + 50 * Math.cos(angle)}%`;
      chip.style.top = `${50 + 50 * Math.sin(angle)}%`;
      ring.append(chip);
    });
    orbit.append(ring);
  });

  // Architecture packets stop when motion is off (CSS hides them too)
  const arch = $('#arch');
  const syncArch = () => (moving() ? arch.unpauseAnimations() : arch.pauseAnimations());

  // Network background
  const canvas = $('#net');
  const context = canvas.getContext('2d');
  const pointer = { x: -999, y: -999 };
  let points = [];
  let frame = 0;
  let visible = true;
  let color = '';

  const readColor = () => { color = getComputedStyle(root).getPropertyValue('--accent').trim(); };
  const size = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(90, Math.round((width * height) / 14000));
    points = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      dx: (Math.random() - 0.5) * 0.4,
      dy: (Math.random() - 0.5) * 0.4,
    }));
  };
  const line = (a, b, reach) => {
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    if (distance > reach) return;
    context.globalAlpha = (1 - distance / reach) * 0.5;
    context.beginPath();
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
    context.stroke();
  };
  const draw = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    context.clearRect(0, 0, width, height);
    context.strokeStyle = color;
    context.fillStyle = color;
    points.forEach((point, i) => {
      if (moving()) {
        point.x += point.dx;
        point.y += point.dy;
        if (point.x < 0 || point.x > width) point.dx *= -1;
        if (point.y < 0 || point.y > height) point.dy *= -1;
      }
      context.globalAlpha = 0.6;
      context.fillRect(point.x - 1.5, point.y - 1.5, 3, 3);
      for (let j = i + 1; j < points.length; j += 1) line(point, points[j], 110);
      line(point, pointer, 180);
    });
  };
  const loop = () => {
    draw();
    frame = visible && moving() && !document.hidden ? requestAnimationFrame(loop) : 0;
  };
  const restart = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    loop();
    syncArch();
  };

  readColor();
  size();
  restart();
  window.addEventListener('resize', () => { size(); restart(); });
  document.addEventListener('visibilitychange', restart);
  $('.hero').addEventListener('pointermove', (event) => {
    const box = canvas.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
  });
  $('.hero').addEventListener('pointerleave', () => { pointer.x = -999; pointer.y = -999; });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; restart(); }).observe(canvas);
  }
  // Theme changes the colour; quick view changes whether things move.
  let wasQuick = false;
  new MutationObserver(() => {
    readColor();
    const quick = root.classList.contains('quick');
    if (wasQuick && !quick) size();
    wasQuick = quick;
    restart();
  }).observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });

  // Packet that follows the reader down the pipeline
  const pipeline = $('.pipeline');
  const flow = $('.flow');
  const follow = () => {
    const box = pipeline.getBoundingClientRect();
    const end = pipeline.lastElementChild.offsetTop + 28; // the last checkpoint
    const y = Math.max(24, Math.min(end, window.innerHeight * 0.55 - box.top));
    flow.style.top = `${y}px`;
  };
  window.addEventListener('scroll', follow, { passive: true });
  window.addEventListener('resize', follow);
  follow();

  // Replay the console run once it is on screen
  whenSeen($('.jobs'), () => $('#rerun').click());

  if (reducedMotion) return;

  // Terminal typing, repeating
  const terminal = $('#terminal');
  const rows = [...terminal.querySelectorAll('span')];
  const texts = rows.map((row) => row.textContent);
  let row = 0;
  let column = 0;
  const type = () => {
    if (row === 0 && column === 0) rows.forEach((item) => { item.textContent = ''; });
    const command = texts[row].startsWith('$');
    column = command ? column + 1 : texts[row].length;
    rows.forEach((item) => item.classList.remove('cursor'));
    rows[row].textContent = texts[row].slice(0, column);
    rows[row].classList.add('cursor');
    let delay = command ? 40 : 500;
    if (column >= texts[row].length) {
      row += 1;
      column = 0;
      delay = 450;
      if (row === rows.length) { row = 0; delay = 4000; }
    }
    setTimeout(type, delay);
  };
  type();

  // Headings decode into place; screen readers get the real text throughout
  const glyphs = '01<>{}[]/#$_';
  $$('main h2').forEach((heading) => {
    whenSeen(heading, () => {
      if (!moving()) return;
      const text = heading.textContent;
      heading.setAttribute('aria-label', text);
      let step = 0;
      const timer = setInterval(() => {
        step += 1;
        heading.textContent = [...text].map((char, i) => (
          char === ' ' || i < step / 2 ? char : glyphs[Math.floor(Math.random() * glyphs.length)]
        )).join('');
        if (step / 2 >= text.length) {
          clearInterval(timer);
          heading.textContent = text;
        }
      }, 25);
    });
  });

  // Numbers count up
  $$('[data-count]').forEach((element) => {
    const target = Number(element.dataset.count);
    const decimals = element.dataset.count.includes('.') ? 1 : 0;
    whenSeen(element, () => {
      if (!moving()) return;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min(1, Math.max(0, (now - start) / 1200));
        element.textContent = (target * progress).toFixed(decimals);
        if (progress < 1) requestAnimationFrame(tick);
        else element.textContent = element.dataset.count;
      };
      requestAnimationFrame(tick);
    });
  });

  // Cards tilt toward the mouse
  if (window.matchMedia('(pointer: fine)').matches) {
    $$('.deps > div, .facts div, .two article').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        if (!moving()) return;
        const box = card.getBoundingClientRect();
        card.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * 10}deg`);
        card.style.setProperty('--rx', `${(0.5 - (event.clientY - box.top) / box.height) * 10}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      });
    });
  }
})();
