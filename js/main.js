// Enhancements only: the page is complete without this file.
(() => {
  const root = document.documentElement;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canAnimate = !reducedMotion && 'IntersectionObserver' in window;

  root.classList.add('js');

  // Storage can be blocked; the page must keep working without it.
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* ignore */ } },
  };

  // Theme
  const themeButton = $('#theme-toggle');
  const setTheme = (theme) => {
    root.dataset.theme = theme;
    themeButton.textContent = theme === 'dark' ? 'Light theme' : 'Dark theme';
  };
  setTheme(store.get('theme') === 'light' ? 'light' : 'dark');
  themeButton.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    store.set('theme', next);
  });

  // Hero pipeline run
  const jobs = $$('.jobs li');
  const finalStates = jobs.map((job) => job.dataset.job);
  let timers = [];
  const finishRun = () => {
    timers.forEach(clearTimeout);
    timers = [];
    jobs.forEach((job, i) => { job.dataset.job = finalStates[i]; });
  };
  const runPipeline = () => {
    finishRun();
    if (!canAnimate || root.classList.contains('quick')) return;
    jobs.forEach((job) => { job.dataset.job = 'pending'; });
    jobs.forEach((job, i) => {
      timers.push(setTimeout(() => { job.dataset.job = 'running'; }, i * 300));
      timers.push(setTimeout(() => { job.dataset.job = finalStates[i]; }, i * 300 + 300));
    });
  };
  $('#rerun').addEventListener('click', runPipeline);
  if (reducedMotion) $('#rerun').hidden = true;

  // Stages turn green as they are reached
  const stages = $$('.stage');
  if (canAnimate) {
    root.classList.add('motion');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // Anything already scrolled past counts as reached, e.g. after a jump link.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
        entry.target.classList.add('reached');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -20% 0px' });
    stages.forEach((stage) => observer.observe(stage));
  }

  // Opening a project from the hero list expands it
  const openFromHash = () => {
    const target = location.hash.startsWith('#p-') && document.getElementById(location.hash.slice(1));
    if (target) {
      target.querySelector('details').open = true;
      target.classList.add('reached');
    }
  };
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  // Quick view
  const quickButton = $('#quick-toggle');
  let openBefore = [];
  quickButton.addEventListener('click', () => {
    const on = root.classList.toggle('quick');
    quickButton.setAttribute('aria-pressed', String(on));
    const panels = $$('.stage details');
    if (on) {
      openBefore = panels.map((panel) => panel.open);
      finishRun();
      root.classList.remove('motion');
    } else if (canAnimate) {
      root.classList.add('motion');
    }
    panels.forEach((panel, i) => { panel.open = on || openBefore[i]; });
    if (on) $('#projects').scrollIntoView();
  });

  // Scroll progress and current section
  const fill = $('#progress-fill');
  const links = $$('.bar nav a');
  const sections = links.map((link) => $(link.getAttribute('href')));
  const onScroll = () => {
    const max = root.scrollHeight - window.innerHeight;
    fill.style.width = `${max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0}%`;
    const atEnd = max > 0 && window.scrollY >= max - 2;
    let current = -1;
    sections.forEach((section, i) => {
      if (section.hidden) return; // e.g. Activity, before its data exists
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.4) current = i;
    });
    if (atEnd) current = sections.length - 1;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  // Phone number is assembled on request to deter simple scrapers
  $('#phone').addEventListener('click', (event) => {
    const number = ['88387', '03499'].join('');
    const link = document.createElement('a');
    link.className = 'button';
    link.href = `tel:+91${number}`;
    link.textContent = `+91 ${number}`;
    event.currentTarget.replaceWith(link);
    link.focus();
  });
})();
