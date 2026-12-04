// Activity section: loads the daily contribution feed that the GitHub profile repo publishes,
// writes the caption, and shares the data with world.js, which draws it as a 3D city.
// Without JavaScript, or with motion off, the section shows the profile's animated skyline image.
(() => {
  const FEED = 'https://raw.githubusercontent.com/vellaisamy-k/vellaisamy-k/main/cards/contributions.json';
  const section = document.querySelector('#activity');
  const figure = section && section.querySelector('.skyline');
  if (!figure) return;
  const image = figure.querySelector('img');
  const note = section.querySelector('#skyline-note');

  window.contributionFeed = fetch(FEED)
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => (data && Array.isArray(data.days) && data.days.length ? data : null))
    .catch(() => null);

  window.contributionFeed.then((data) => {
    if (!data || !note) return;
    const days = data.days;
    const busiest = days.reduce((best, day) => (day[1] > best[1] ? day : best), days[0]);
    const total = Number.isFinite(data.total) ? data.total : days.reduce((sum, day) => sum + day[1], 0);
    const when = new Date(`${busiest[0]}T00:00:00Z`)
      .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    note.textContent = busiest[1] > 0
      ? `${total.toLocaleString('en-IN')} contributions in the past year, busiest on ${when} (${busiest[1]}).`
      : 'No contributions in the past year yet.';
  });

  // The image and feed come from the profile repo's daily workflow. Until it has run, there is
  // nothing to show, so the section and its menu link step aside instead of showing a broken image.
  image.addEventListener('error', () => {
    section.hidden = true;
    const link = document.querySelector('.bar nav a[href="#activity"]');
    if (link) link.hidden = true;
  });
})();
