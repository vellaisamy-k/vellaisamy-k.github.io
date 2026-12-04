// 3D tech world: a small wireframe renderer on a fixed canvas behind the page.
// Models take the screen position of the flat graphics they replace, which stay
// as the fallback for reduced motion, quick view and missing canvas support.
(() => {
  const root = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;
  canvas.id = 'world';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const TAU = Math.PI * 2;
  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  // ---- Shapes: lists of edges [from, to, colour key] in a -1..1 space ----
  const edge = (a, b, c = 'accent') => [a, b, c];
  const path = (points, c, closed = true) => points
    .slice(0, closed ? points.length : -1)
    .map((p, i) => edge(p, points[(i + 1) % points.length], c));
  const extrude = (outline, depth, c) => [
    ...path(outline.map(([x, y]) => [x, y, -depth]), c),
    ...path(outline.map(([x, y]) => [x, y, depth]), c),
    ...outline.map(([x, y]) => edge([x, y, -depth], [x, y, depth], c)),
  ];
  const box = (x, y, z, w, h, d, c) => extrude(
    [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]], d, c,
  ).map(([a, b, k]) => [[a[0], a[1], a[2] + z], [b[0], b[1], b[2] + z], k]);
  const circle = (x, y, z, r, plane = 'xy', c = 'accent', n = 18) => path(
    Array.from({ length: n }, (_, i) => {
      const u = Math.cos((i / n) * TAU) * r;
      const v = Math.sin((i / n) * TAU) * r;
      if (plane === 'xz') return [x + u, y, z + v];
      if (plane === 'yz') return [x, y + v, z + u];
      return [x + u, y + v, z];
    }), c,
  );
  const globe = (x, y, z, r, c) => ['xy', 'xz', 'yz'].flatMap((plane) => circle(x, y, z, r, plane, c, 12));
  const line = (points, c) => path(points, c, false);

  // y grows downwards, as on screen.
  const models = {
    omnex: () => [
      ...extrude([[-1, 0.3], [-0.9, -0.05], [-0.5, -0.15], [-0.25, -0.55], [0.4, -0.55], [0.65, -0.15], [1, 0], [1, 0.3]], 0.45),
      ...[-0.6, 0.6].flatMap((x) => [-0.47, 0.47].flatMap((z) => circle(x, 0.35, z, 0.22))),
      ...line([[-0.2, -0.85, 0], [0, -0.7, 0], [0.4, -1.05, 0]], 'pass'),
    ],
    kare: (t) => {
      const s = 1 + Math.sin(t * 2.4) * 0.05;
      return [
        ...extrude([[0, -1], [0.85, -0.65], [0.7, 0.35], [0, 1], [-0.7, 0.35], [-0.85, -0.65]].map(([x, y]) => [x * s, y * s]), 0.16),
        ...box(0, 0.2, 0, 0.32, 0.26, 0.24, 'pass'),
        ...line([[-0.2, -0.06, 0], [-0.2, -0.34, 0], [0, -0.48, 0], [0.2, -0.34, 0], [0.2, -0.06, 0]], 'pass'),
      ];
    },
    edenred: (t) => [
      ...[0.8, 0.5, 0.2, -0.1].flatMap((y) => circle(-0.3, y, 0, 0.55, 'xz')),
      ...[0.8, 0.5].flatMap((y) => circle(0.65, y, 0.2, 0.35, 'xz')),
      ...circle(0.45, -0.6 + Math.sin(t * 2) * 0.12, 0, 0.35, 'xy', 'pass'),
      ...circle(0.45, -0.6 + Math.sin(t * 2) * 0.12, 0, 0.18, 'xy', 'pass'),
    ],
    honeywell: (t) => {
      const x = -0.3 + ((t * 0.6) % 1) * 0.55;
      return [
        ...box(-0.75, 0.1, 0, 0.3, 0.6, 0.3, 'queue'),
        ...[-0.2, 0.1, 0.4].flatMap((y) => line([[-0.95, y, 0.31], [-0.55, y, 0.31]], 'queue')),
        ...box(0.75, 0, 0, 0.3, 0.75, 0.35),
        ...box(x, 0.05, 0, 0.1, 0.1, 0.1, 'pass'),
      ];
    },
    'planet-mod': (t) => [
      ...extrude([[-0.6, -1], [0.6, -1], [0.6, 0.9], [0.4, 0.7], [0.2, 0.9], [0, 0.7], [-0.2, 0.9], [-0.4, 0.7], [-0.6, 0.9]], 0.06),
      ...[-0.65, -0.35, -0.05].flatMap((y) => line([[-0.35, y, 0.07], [0.35, y, 0.07]], 'accent')),
      ...line(Array.from({ length: 12 }, (_, i) => {
        const a = t * 2 + (i / 14) * TAU;
        return [Math.cos(a) * 0.95, 0.35 + Math.sin(a) * 0.1, Math.sin(a) * 0.95];
      }), 'pass'),
    ],
    falcon: (t) => [
      ...box(0, 0, 0, 0.6, 0.6, 0.16),
      ...[-0.35, 0, 0.35].flatMap((v) => [
        ...line([[v, -0.6, 0], [v, -1, 0]]), ...line([[v, 0.6, 0], [v, 1, 0]]),
        ...line([[-0.6, v, 0], [-1, v, 0]]), ...line([[0.6, v, 0], [1, v, 0]]),
      ]),
      ...path(Array.from({ length: 8 }, (_, i) => {
        const a = t + (i / 8) * TAU;
        const r = i % 2 ? 0.13 : 0.45;
        return [Math.cos(a) * r, Math.sin(a) * r, 0.3];
      }), 'pass'),
    ],
    'smart-gate': (t) => {
      const open = clamp(Math.sin(t * 1.4) * 1.5 + 0.3, 0, 1) * 0.36;
      return [
        ...box(-0.95, 0.05, 0, 0.1, 0.9, 0.2), ...box(0.95, 0.05, 0, 0.1, 0.9, 0.2),
        ...box(0, -0.95, 0, 1.05, 0.1, 0.2),
        ...box(-0.42 - open, 0.1, 0, 0.4, 0.82, 0.04, 'pass'),
        ...box(0.42 + open, 0.1, 0, 0.4, 0.82, 0.04, 'pass'),
        ...globe(0, -1.2, 0, 0.1, Math.sin(t * 6) > 0 ? 'pass' : 'run'),
      ];
    },
    odoo: () => {
      const nodes = [[0, -0.75, 0], [-0.8, 0.55, 0.4], [0.8, 0.55, 0.4], [0, 0.3, -0.8]];
      return [
        ...nodes.flatMap((a, i) => nodes.slice(i + 1).flatMap((b) => line([a, b], 'queue'))),
        ...nodes.flatMap(([x, y, z], i) => globe(x, y, z, 0.22, i ? 'accent' : 'pass')),
      ];
    },
    urhealth: (t) => {
      const lift = Math.sin(t * 1.8) * 0.08;
      return [
        ...globe(-0.45, -0.4 + lift, 0, 0.36), ...globe(0.05, -0.62 + lift, 0, 0.46), ...globe(0.52, -0.37 + lift, 0, 0.33),
        ...box(0, 0.75, 0, 0.75, 0.24, 0.35, 'run'),
        ...[0, 1, 2].flatMap((i) => {
          const y = 0.45 - ((t * 0.5 + i / 3) % 1) * 0.6;
          return box(0, y, 0, 0.07, 0.07, 0.07, 'pass');
        }),
      ];
    },
  };

  // ---- State ----
  const arch = document.querySelector('#arch');
  const orbit = document.querySelector('#orbit');
  const skyline = document.querySelector('.skyline');
  const city = { towers: [], weeks: 0, months: [], peak: null, half: [0, 0], seen: 0, turn: 0 };
  const cityDrag = { active: false, last: 0 };
  const stages = [...document.querySelectorAll('.stage')].map((stage) => ({
    art: stage.querySelector('.art'),
    shape: models[stage.dataset.stage],
    element: stage,
    hue: '',
  }));
  const pointer = { x: 0, y: 0 };
  const drag = { active: false, last: 0, turn: 0 };
  let width = 0;
  let height = 0;
  let ratio = 1;
  let colors = {};
  let rainbow = [];
  let light = false;
  let stars = [];
  let frame = 0;
  let previous = 0;
  let travel = 0;
  let lastScroll = window.scrollY;
  let quality = 1;
  let slow = 0;

  // Activity: one building per day of the past year, from the profile repo's daily feed.
  const buildCity = (days) => {
    const sorted = [...days].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-371);
    const first = new Date(`${sorted[0][0]}T00:00:00Z`);
    const sunday = new Date(first.getTime() - first.getUTCDay() * 864e5);
    const index = (iso) => Math.round((new Date(`${iso}T00:00:00Z`) - sunday) / 864e5);
    city.weeks = Math.floor(index(sorted[sorted.length - 1][0]) / 7) + 1;
    const peak = Math.max(1, ...sorted.map((day) => day[1]));
    const sx = 3.2 / city.weeks;
    const sz = 0.1;
    const column = (week) => (week - (city.weeks - 1) / 2) * sx;
    city.half = [(city.weeks / 2) * sx, 3.5 * sz];
    city.towers = sorted.filter((day) => day[1] > 0).map(([iso, count]) => {
      const n = index(iso);
      return {
        x: column(Math.floor(n / 7)), z: (n % 7 - 3) * sz, w: sx * 0.36, d: sz * 0.36,
        h: 0.06 + 0.86 * Math.sqrt(count / peak), week: Math.floor(n / 7), count,
        month: new Date(`${iso}T00:00:00Z`).getUTCMonth(),
      };
    });
    city.peak = city.towers.reduce((best, tower) => (!best || tower.count > best.count ? tower : best), null);
    city.months = [];
    for (let week = 1, before = sunday.getUTCMonth(); week < city.weeks; week += 1) {
      const date = new Date(sunday.getTime() + week * 7 * 864e5);
      if (date.getUTCMonth() !== before) {
        city.months.push({ x: column(week), name: date.toLocaleString('en', { month: 'short', timeZone: 'UTC' }) });
        before = date.getUTCMonth();
      }
    }
    root.classList.add('city');
  };
  if (skyline && window.contributionFeed) {
    window.contributionFeed.then((data) => { if (data) buildCity(data.days); });
  }

  const readColors = () => {
    const style = getComputedStyle(root);
    const read = (name) => style.getPropertyValue(name).trim();
    colors = {
      accent: read('--accent'), pass: read('--pass'), run: read('--run'),
      queue: read('--queue'), text: read('--text'), panel: read('--panel'),
    };
    light = root.dataset.theme === 'light';
    rainbow = ['cyan', 'violet', 'pink', 'amber', 'green', 'blue', 'coral'].map((name) => read(`--c-${name}`) || colors.accent);
    stages.forEach((stage) => {
      stage.hue = getComputedStyle(stage.element).getPropertyValue('--hue').trim() || colors.accent;
    });
  };
  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    ratio = Math.min(window.devicePixelRatio || 1, width < 700 ? 1.25 : 1.5) * quality;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const count = Math.round(clamp((width * height) / 7000, 60, 220) * quality);
    stars = Array.from({ length: count }, () => ({
      x: random(-9, 9), y: random(-5, 5), z: random(0.5, 24),
    }));
  };

  // ---- Drawing ----
  const stroke = (a, b, color, alpha, size = 1.4) => {
    // A wide faint pass under a thin bright one reads as glow and is far cheaper than shadowBlur.
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    if (!light) {
      ctx.globalAlpha = alpha * 0.18;
      ctx.lineWidth = size * 5;
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    ctx.lineWidth = size;
    ctx.stroke();
  };
  const dot = (p, r, color, alpha) => {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha * 0.25;
    ctx.beginPath();
    ctx.arc(p[0], p[1], r * 2.6, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(p[0], p[1], r, 0, TAU);
    ctx.fill();
  };
  const hue = (i) => rainbow[((i % rainbow.length) + rainbow.length) % rainbow.length];
  // A soft disc of colour behind a model.
  const halo = (x, y, r, color, alpha) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha * (light ? 0.14 : 0.24);
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const label = (text, x, y, size, color, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.font = `600 ${size}px "JetBrains Mono", Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  };
  const rotate = ([x, y, z], yaw, pitch) => {
    const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
    const z1 = z * Math.cos(yaw) - x * Math.sin(yaw);
    return [x1, y * Math.cos(pitch) - z1 * Math.sin(pitch), z1 * Math.cos(pitch) + y * Math.sin(pitch)];
  };
  // Places a model-space point around a screen position, with perspective.
  const place = (point, view) => {
    const [x, y, z] = rotate(point, view.yaw, view.pitch);
    const k = 4 / (4 + z);
    return [view.x + x * view.size * k, view.y + y * view.size * k, z];
  };
  const drawEdges = (edges, view, alpha, tint = {}) => {
    edges.forEach(([a, b, key]) => {
      const p = place(a, view);
      const q = place(b, view);
      const depth = clamp(0.75 - (p[2] + q[2]) * 0.18, 0.3, 1);
      stroke(p, q, tint[key] || colors[key], alpha * depth);
    });
  };
  const onScreen = (rect) => rect.width && rect.bottom > -height * 0.5 && rect.top < height * 1.5;

  // The corridor: floor, ceiling and server racks that move as the page scrolls.
  const drawWorld = (dt, speed) => {
    const focal = Math.max(width, height) * 0.55;
    const cx = width / 2 - pointer.x * 30;
    const cy = height * 0.46 - pointer.y * 20;
    const project = (x, y, z) => [cx + (x * focal) / z, cy + (y * focal) / z];
    const fade = (z) => clamp(1 - z / 24, 0, 1);
    const strength = light ? 0.8 : 0.55;

    [3, -3].forEach((y) => {
      const grid = hue(y > 0 ? 1 : 0); // violet floor, cyan ceiling
      for (let x = -12; x <= 12; x += 2) stroke(project(x, y, 3), project(x, y, 24), grid, strength * 0.3, 1);
      for (let i = 0; i < 11; i += 1) {
        const z = 24 - ((travel + i * 2) % 22);
        if (z >= 3) stroke(project(-12, y, z), project(12, y, z), y > 0 && i % 2 ? hue(2) : grid, strength * 0.55 * fade(z), 1);
      }
    });

    for (let i = 0; i < 8; i += 1) {
      const z = 26 - ((travel + i * 3) % 24);
      if (z < 2.5) continue;
      [-7, 7].forEach((x) => {
        const alpha = strength * fade(z);
        box(x, 1.2, z, 0.7, 1.8, 0.6, 'queue').forEach(([a, b]) => {
          stroke(project(a[0], a[1], a[2]), project(b[0], b[1], b[2]), hue(i + (x > 0 ? 3 : 0)), alpha * 0.8, 1);
        });
        for (let u = 0; u < 5; u += 1) {
          const on = Math.sin(previous / 300 + i * 2 + u * 1.7 + x) > 0;
          dot(project(x - Math.sign(x) * 0.5, -0.1 + u * 0.6, z - 0.6), clamp(10 / z, 0.6, 3), on ? hue(u + i) : hue(u + i + 2), alpha);
        }
      });
    }

    stars.forEach((star, i) => {
      star.z -= dt * 1.2 + speed;
      if (star.z < 0.5) star.z += 23.5;
      if (star.z > 24) star.z -= 23.5;
      const head = project(star.x, star.y, star.z);
      const tail = project(star.x, star.y, star.z + 0.15 + Math.min(2, Math.abs(speed) * 6));
      stroke(head, tail, hue(i), fade(star.z) * (light ? 0.4 : 0.75), clamp(5 / star.z, 0.5, 2.2));
    });
  };

  // Hero: the cloud architecture as cubes you can drag around.
  const services = [
    { name: 'Client', at: [0, -1.05, 0.3], color: 'accent' },
    { name: '.NET API', at: [0, -0.25, 0], color: 'pass' },
    { name: 'Service Bus', at: [-1.05, 0.25, 0.5], color: 'accent' },
    { name: 'Functions', at: [1.05, 0.25, 0.5], color: 'accent' },
    { name: 'Data', at: [0, 0.8, -0.4], color: 'accent' },
  ];
  const links = [[0, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4]];
  const drawArchitecture = (t) => {
    const rect = arch.getBoundingClientRect();
    if (!onScreen(rect)) return;
    const view = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2 + rect.height * 0.04,
      size: Math.min(rect.width * 0.36, rect.height * 0.4),
      yaw: Math.sin(t * 0.35) * 0.7 + drag.turn + pointer.x * 0.3,
      pitch: -0.2 + pointer.y * 0.15,
    };
    drawEdges([...circle(0, 1.15, 0, 1.5, 'xz', 'queue', 40), ...circle(0, 1.15, 0, 1.05, 'xz', 'queue', 40)], view, 0.5);
    links.forEach(([from, to], i) => {
      const a = services[from].at;
      const b = services[to].at;
      stroke(place(a, view), place(b, view), hue(i), 0.7, 1.2);
      const u = (t * 0.6 + i * 0.27) % 1;
      dot(place(a.map((v, axis) => v + (b[axis] - v) * u), view), 4, hue(i + 2), 1);
    });
    halo(view.x, view.y, view.size * 1.4, hue(1), 1);
    services.map((service, i) => ({ ...service, tone: hue(i), depth: place(service.at, view)[2] }))
      .sort((a, b) => b.depth - a.depth)
      .forEach(({ name, at: [x, y, z], color, tone }) => {
        const s = color === 'pass' ? 0.2 : 0.15;
        const centre = place([x, y, z], view);
        halo(centre[0], centre[1], view.size * s * 2.6, tone, 1.6);
        drawEdges(box(x, y, z, s, s, s, color), view, 1, { [color]: tone });
        const p = place([x, y + s + 0.19, z], view);
        label(name, p[0], p[1], clamp(view.size * 0.085, 10, 14), colors.text, 0.95);
      });
  };

  // Skills: a spinning sphere of technology names.
  const skills = ['C#', '.NET 8', 'Azure', 'Bicep', 'PostgreSQL', 'Cosmos DB', 'SQL Server', 'Service Bus', 'Functions',
    'Microservices', 'REST', 'LINQ', 'Dapper', 'CI/CD', 'Git', 'SonarQube', 'XUnit', 'JavaScript', 'TypeScript', 'AI tools'];
  const sphere = skills.map((name, i) => {
    const y = 1 - ((i + 0.5) / skills.length) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    return { name, at: [Math.cos(a) * r, y, Math.sin(a) * r] };
  });
  const drawSkills = (t) => {
    const rect = orbit.getBoundingClientRect();
    if (!onScreen(rect)) return;
    halo(rect.left + rect.width / 2, rect.top + rect.height / 2, rect.width * 0.55, hue(1), 1);
    const view = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      size: rect.width * 0.38,
      yaw: t * 0.3 + pointer.x * 0.8,
      pitch: -0.25 + pointer.y * 0.4,
    };
    drawEdges([...circle(0, 0, 0, 1.08, 'xz', 'queue', 48), ...circle(0, 0, 0, 0.35, 'xz', 'pass'), ...circle(0, 0, 0, 0.35, 'xy', 'pass')], view, 0.6, { queue: hue(0), pass: hue(2) });
    sphere.map(({ name, at }, i) => ({ name, tone: hue(i), p: place(at, view) }))
      .sort((a, b) => b.p[2] - a.p[2])
      .forEach(({ name, tone, p }) => {
        const near = clamp((1 - p[2]) / 2, 0, 1);
        stroke([view.x, view.y], p, tone, 0.08 + near * 0.22, 1);
        // Keep the centre clear for ".NET".
        if (Math.abs(p[0] - view.x) < rect.width * 0.13 && Math.abs(p[1] - view.y) < rect.width * 0.07) return;
        label(name, p[0], p[1], Math.round(clamp(rect.width * 0.022, 9, 14) * (0.75 + near * 0.55)),
          tone, 0.35 + near * 0.65);
      });
    label('.NET', view.x, view.y, clamp(rect.width * 0.05, 16, 30), colors.text, 1);
  };

  // Projects: each model flies in from depth and sweeps past the camera.
  const drawStages = (t) => {
    stages.forEach(({ art, shape, hue: main }, index) => {
      const rect = art.getBoundingClientRect();
      if (!shape || !onScreen(rect)) return;
      const offset = (rect.top + rect.height / 2 - height * 0.55) / height;
      const zoom = clamp(1.15 - offset * (offset > 0 ? 1.1 : 0.45), 0.35, 1.45);
      const alpha = clamp(1.35 - Math.abs(offset) * 1.5, 0, 1);
      const wide = width > 832;
      const view = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        size: rect.width * (wide ? 0.72 : 0.44) * zoom,
        yaw: Math.sin(t * 0.7 + index) * 0.75 + offset * 2.4 + pointer.x * 0.4,
        pitch: -0.28 + pointer.y * 0.2,
      };
      const detail = main === hue(3) ? hue(0) : hue(3);
      const tint = { accent: main, pass: detail, queue: main };
      halo(view.x, view.y, view.size * 1.7, main, alpha);
      if (wide) drawEdges([...circle(0, 1.25, 0, 1.15, 'xz', 'queue', 32), ...circle(0, 1.25, 0, 0.8, 'xz', 'accent', 32)], view, alpha * 0.55, tint);
      drawEdges(shape(t), view, alpha, tint);
    });
  };

  // A small plane outline, nose along +x, in the ground plane.
  const PLANE = [[0.17, 0], [0.05, 0.022], [0.01, 0.13], [-0.025, 0.13], [-0.005, 0.022], [-0.1, 0.022],
    [-0.13, 0.065], [-0.155, 0.065], [-0.14, 0], [-0.155, -0.065], [-0.13, -0.065], [-0.1, -0.022],
    [-0.005, -0.022], [-0.025, -0.13], [0.01, -0.13], [0.05, -0.022]];
  const drawCity = (t) => {
    if (!city.towers.length) return;
    const rect = skyline.getBoundingClientRect();
    if (!onScreen(rect)) return;
    if (!city.seen && rect.top < height * 0.75 && rect.bottom > height * 0.2) city.seen = t;
    const since = city.seen ? t - city.seen : 0;
    const view = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height * 0.62,
      size: Math.min(rect.width * 0.25, rect.height * 0.45),
      yaw: -0.32 + Math.sin(t * 0.13) * 0.12 + city.turn + pointer.x * 0.3,
      pitch: 0.62 - pointer.y * 0.12,
    };
    const [hw, hd] = city.half;
    halo(view.x, view.y - view.size * 0.35, view.size * 1.9, hue(1), 0.8);
    drawEdges(path([[-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd]], 'queue'), view, 0.55, { queue: hue(0) });

    // Group edges and rooftops by colour so a year of buildings costs a handful of draw calls.
    const groups = new Map();
    city.towers.forEach((tower) => {
      const local = clamp((since - tower.week * 0.02) / 0.7, 0, 1);
      if (local <= 0) return;
      const h = tower.h * (1 - (1 - local) ** 3);
      const { x, z, w, d } = tower;
      const corners = [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]];
      const base = corners.map(([u, v]) => place([u, 0, v], view));
      const top = corners.map(([u, v]) => place([u, -h, v], view));
      const color = hue(tower.month);
      if (!groups.has(color)) groups.set(color, { lines: [], roofs: [] });
      const group = groups.get(color);
      group.roofs.push(top);
      for (let i = 0; i < 4; i += 1) group.lines.push(base[i], top[i], top[i], top[(i + 1) % 4]);
    });
    groups.forEach(({ lines, roofs }, color) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = light ? 0.32 : 0.45;
      ctx.beginPath();
      roofs.forEach((roof) => {
        ctx.moveTo(roof[0][0], roof[0][1]);
        for (let i = 1; i < 4; i += 1) ctx.lineTo(roof[i][0], roof[i][1]);
        ctx.closePath();
      });
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.beginPath();
      for (let i = 0; i < lines.length; i += 2) {
        ctx.moveTo(lines[i][0], lines[i][1]);
        ctx.lineTo(lines[i + 1][0], lines[i + 1][1]);
      }
      // One thin pass only: a wide glow pass here doubled the frame time on slower machines.
      // The additive rooftops give the glow instead.
      ctx.globalAlpha = light ? 0.85 : 0.8;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Month names along the front edge, and a warning light on the busiest day.
    city.months.forEach(({ x, name }) => {
      const p = place([x, 0.02, -hd - 0.22], view);   // negative depth is the front, nearest the viewer
      label(name, p[0], p[1], clamp(view.size * 0.045, 9, 12), colors.text, 0.85);
    });
    const peak = city.peak;
    if (peak && since > peak.week * 0.02 + 0.7) {
      const p = place([peak.x, -peak.h - 0.05, peak.z], view);
      dot(p, 3, hue(2), Math.sin(t * 4) > -0.2 ? 1 : 0.25);
    }

    // A plane on a slow loop around the city.
    if (since > 1.4) {
      const a = (t - city.seen) * 0.3;
      const at = [Math.cos(a) * 1.9, -1.02 + Math.sin(a * 2) * 0.04, Math.sin(a) * 0.8];
      const heading = Math.atan2(Math.cos(a) * 0.8, -Math.sin(a) * 1.9);
      const outline = PLANE.map(([u, v]) => {
        const [su, sv] = [u * 2.1, v * 2.1];
        return [at[0] + su * Math.cos(heading) - sv * Math.sin(heading), at[1],
          at[2] + su * Math.sin(heading) + sv * Math.cos(heading)];
      });
      drawEdges(path(outline, 'text'), view, 0.95);
      dot(place(outline[8], view), 2, Math.sin(t * 6) > 0 ? hue(2) : colors.text, 1);
    }
  };

  const draw = (now) => {
    const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 0.016;
    // Drop detail once if the device cannot keep up.
    slow = previous && now - previous > 45 ? slow + 1 : Math.max(0, slow - 1);
    previous = now;
    if (slow > 40 && quality === 1) {
      quality = 0.6;
      resize();
    }
    const scrolled = window.scrollY - lastScroll;
    lastScroll = window.scrollY;
    const speed = clamp(scrolled * 0.004, -0.6, 0.6);
    travel = (travel + dt * 0.8 + speed + 1320) % 1320; // 1320 is a multiple of both spacings
    const t = now / 1000;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
    drawWorld(dt, speed);
    drawArchitecture(t);
    drawSkills(t);
    drawStages(t);
    drawCity(t);
    ctx.globalAlpha = 1;
  };
  const loop = (now) => {
    draw(now);
    frame = requestAnimationFrame(loop);
  };

  // Quick view switches the world off.
  const sync = () => {
    const on = !root.classList.contains('quick');
    readColors();
    if (root.classList.contains('world') !== on) root.classList.toggle('world', on);
    cancelAnimationFrame(frame);
    previous = 0;
    if (on && !document.hidden) frame = requestAnimationFrame(loop);
  };

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointer.x = event.clientX / width - 0.5;
    pointer.y = event.clientY / height - 0.5;
    if (drag.active) {
      drag.turn += (event.clientX - drag.last) * 0.01;
      drag.last = event.clientX;
    }
    if (cityDrag.active) {
      city.turn += (event.clientX - cityDrag.last) * 0.01;
      cityDrag.last = event.clientX;
    }
  }, { passive: true });
  window.addEventListener('pointerdown', (event) => {
    const rect = arch.getBoundingClientRect();
    const inside = event.pointerType === 'mouse' && event.clientX > rect.left && event.clientX < rect.right
      && event.clientY > rect.top && event.clientY < rect.bottom;
    if (!inside) return;
    event.preventDefault(); // stop text selection while dragging
    drag.active = true;
    drag.last = event.clientX;
  });
  window.addEventListener('pointerdown', (event) => {
    if (!city.towers.length || event.pointerType !== 'mouse' || !root.classList.contains('world')) return;
    const rect = skyline.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) return;
    event.preventDefault();
    cityDrag.active = true;
    cityDrag.last = event.clientX;
  });
  window.addEventListener('pointerup', () => { drag.active = false; cityDrag.active = false; });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });

  readColors();
  resize();
  sync();
})();
