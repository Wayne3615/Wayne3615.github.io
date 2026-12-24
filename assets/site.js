{
const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  if (parent) parent.append(e);
  return e;
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = window.STUDY, D = S.districts, MONTHS = 72;
const NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const monthName = m => NAMES[m % 12] + ' ' + (2019 + Math.floor(m / 12));
const regional = Array.from({length: MONTHS}, (_, m) => D.reduce((s, d) => s + d.prs[m], 0) / D.length / 1000);

/* One colour ramp for every pollution score: indigo is clean, gold is polluted. */
const STOPS = ['#1a2468','#2f479e','#6f8fc9','#d6d8d2','#ffd23c'].map(h => [1,3,5].map(i => parseInt(h.slice(i, i + 2), 16)));
const ramp = t => {
  t = Math.max(0, Math.min(1, t)) * 4;
  const i = Math.min(3, Math.floor(t)), u = t - i;
  return 'rgb(' + STOPS[i].map((v, k) => Math.round(v + (STOPS[i + 1][k] - v) * u)).join() + ')';
};
const colour = v => ramp((v / 1000 - .07) / .5);

function drawMap(svg, fill) {
  svg.setAttribute('viewBox', `0 0 ${S.w} ${S.h}`);
  const g = el('g', {class: 'dist'}, svg);
  const paths = D.map((d, i) => el('path', {d: d.d, fill: fill(d), 'data-i': i}, g));
  S.regions.forEach(d => el('path', {d, class: 'edge'}, svg));
  return paths;
}

/* ---------- the cloth: 52 districts by 72 months, linked to the map ---------- */
{
  const area = $('#cloth'), canvas = $('#cells'), col = $('#col'), row = $('#row'), range = $('#month'), play = $('#play');
  const map = $('#map');
  let month = +range.value, picked = null, timer = null, woven = calm ? MONTHS : 0;
  const paths = drawMap(map, d => colour(d.prs[month]));
  const outline = [el('path', {class: 'pick under'}, map), el('path', {class: 'pick'}, map)];
  const cell = $('#cell');

  const paint = (from = 0) => {
    const r = area.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(r.width * k), H = Math.round(r.height * k);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; from = 0; }
    const c = canvas.getContext('2d');
    if (!from) c.clearRect(0, 0, W, H);
    const seam = Math.max(1, Math.round(k * .8));
    for (let m = from; m < woven; m++) {
      const x = Math.round(m * W / MONTHS) + (m % 12 ? 0 : 2 * seam), x2 = Math.round((m + 1) * W / MONTHS) - (r.width > 600 ? seam : 0);
      D.forEach((d, i) => {
        const y = Math.round(i * H / D.length);
        c.fillStyle = colour(d.prs[m]);
        c.fillRect(x, y, x2 - x, Math.round((i + 1) * H / D.length) - y - seam);
      });
    }
  };
  const show = () => {
    range.value = month;
    range.setAttribute('aria-valuetext', `${monthName(month)}, average score ${regional[month].toFixed(2)}`);
    col.style.left = month * 100 / MONTHS + '%';
    col.style.width = 100 / MONTHS + '%';
    paths.forEach((p, i) => p.setAttribute('fill', colour(D[i].prs[month])));
    const d = D[picked];
    outline.forEach(p => p.setAttribute('d', d ? d.d : ''));
    cell.style.display = 'none';
    row.style.display = d ? 'block' : 'none';
    if (d) { row.style.top = picked * 100 / D.length + '%'; row.style.height = 100 / D.length + '%'; }
    const [a, b] = $('#now').children;
    a.textContent = monthName(month);
    b.textContent = d ? `${d.name} ${(d.prs[month] / 1000).toFixed(2)}, average ${regional[month].toFixed(2)}` : `Average score ${regional[month].toFixed(2)}`;
  };
  const stop = () => { clearInterval(timer); timer = null; play.setAttribute('aria-pressed', 'false'); play.textContent = 'Play six years'; };
  const at = e => {
    const r = area.getBoundingClientRect();
    month = Math.max(0, Math.min(MONTHS - 1, Math.floor((e.clientX - r.left) / r.width * MONTHS)));
    picked = Math.max(0, Math.min(D.length - 1, Math.floor((e.clientY - r.top) / r.height * D.length)));
    show();
    cell.style.display = 'block';
    cell.textContent = `${D[picked].name}, ${monthName(month)}: ${(D[picked].prs[month] / 1000).toFixed(2)}`;
    const half = cell.offsetWidth / 2 + 6;
    cell.style.left = Math.max(half, Math.min(r.width - half, e.clientX - r.left)) + 'px';
    cell.style.top = e.clientY - r.top - 16 + 'px';
  };
  area.addEventListener('pointerdown', e => { stop(); at(e); });
  area.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) { stop(); at(e); } });
  area.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { picked = null; show(); } });
  range.addEventListener('input', () => { stop(); month = +range.value; show(); });
  map.addEventListener('pointermove', e => { const i = e.target.dataset.i; if (i !== undefined && +i !== picked) { picked = +i; show(); } });
  map.addEventListener('pointerdown', e => { const i = e.target.dataset.i; picked = i === undefined ? null : +i; show(); });
  map.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { picked = null; show(); } });
  play.addEventListener('click', () => {
    if (timer) return stop();
    play.setAttribute('aria-pressed', 'true'); play.textContent = 'Pause';
    if (month === MONTHS - 1) month = -1;
    timer = setInterval(() => { month++; show(); if (month >= MONTHS - 1) stop(); }, 170);
  });

  new ResizeObserver(() => paint()).observe(area);
  show();
  if (!calm) {
    /* On load the cloth is woven once, left to right, and the map follows. */
    const rest = month; let start;
    const weave = t => {
      start ??= t;
      const was = woven;
      woven = Math.min(MONTHS, Math.ceil((t - start) / 1700 * MONTHS));
      if (woven > was) { paint(was); if (!timer) { month = Math.min(rest, woven - 1); show(); } }
      if (woven < MONTHS) requestAnimationFrame(weave);
    };
    requestAnimationFrame(weave);
  }
}

/* ---------- charts ---------- */
const at = (svg, e) => e.clientX - svg.getBoundingClientRect().left;
function chart(id, height, draw) {
  const box = $(id), run = () => {
    const W = Math.round(box.clientWidth); if (!W) return;
    box.textContent = '';
    const H = typeof height === 'function' ? height(W) : height;
    const svg = el('svg', {viewBox: `0 0 ${W} ${H}`, height: H, role: 'img'}, box);
    const tip = document.createElement('div'); tip.className = 'tip'; box.append(tip);
    draw(svg, W, H, (x, y, text) => {
      if (text == null) return void (tip.style.display = 'none');
      tip.style.display = 'block'; tip.textContent = text;
      const half = tip.offsetWidth / 2;
      tip.style.left = Math.max(half, Math.min(W - half, x)) + 'px'; tip.style.top = y - 12 + 'px';
    });
  };
  let last; const ro = new ResizeObserver(() => { if (box.clientWidth !== last) { last = box.clientWidth; run(); } });
  ro.observe(box);
}

/* Greenness before and after the satellite data was corrected */
chart('#green', 250, (svg, W, H, tip) => {
  const years = [2019, 2020, 2021, 2022, 2023, 2024];
  const first = [.555, .532, .530, .409, .358, .398], fixed = [.557, .546, .531, .595, .625, .593];
  svg.setAttribute('aria-label', 'Two lines, 2019 to 2024. In the first export greenness falls from 0.56 to 0.40. In the corrected data it goes from 0.56 to 0.59.');
  const l = 6, r = 6, x = i => l + 14 + i * (W - l - r - 28) / 5, y = v => 28 + (.65 - v) / .33 * (H - 66);
  const line = v => v.map((n, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(n)).join('');
  years.forEach((n, i) => el('text', {x: x(i), y: H - 6, 'text-anchor': i ? (i === 5 ? 'end' : 'middle') : 'start', dx: i ? (i === 5 ? 14 : 0) : -14}, svg, n));
  el('path', {d: line(first), fill: 'none', stroke: '#1a2468', 'stroke-width': 2, 'stroke-dasharray': '3 6'}, svg);
  el('path', {d: line(fixed), fill: 'none', stroke: '#1a2468', 'stroke-width': 4}, svg);
  first.forEach((v, i) => el('circle', {cx: x(i), cy: y(v), r: 5, fill: '#ffd23c', stroke: '#1a2468', 'stroke-width': 2}, svg));
  fixed.forEach((v, i) => el('circle', {cx: x(i), cy: y(v), r: 6, fill: '#1a2468'}, svg));
  el('text', {x: x(5) + 14, y: y(.593) + 27, 'text-anchor': 'end', class: 'b'}, svg, 'Corrected, 0.59');
  el('text', {x: x(5) + 14, y: y(.398) - 15, 'text-anchor': 'end'}, svg, 'First export, 0.40');
  const hit = el('rect', {width: W, height: H, fill: 'transparent'}, svg);
  const move = e => { const i = Math.max(0, Math.min(5, Math.round((at(svg, e) - x(0)) / (x(1) - x(0))))); tip(x(i), y(fixed[i]), `${years[i]}: ${fixed[i].toFixed(3)} corrected, ${first[i].toFixed(3)} first export`); };
  hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move); hit.addEventListener('pointerleave', () => tip());
});

/* Wind direction estimates, thesis table 4.13, preferred specification */
chart('#wind', 226, (svg, W, H, tip) => {
  svg.setAttribute('aria-label', 'Upwind mining: plus 0.027, interval 0.011 to 0.044. Downwind: plus 0.002, interval minus 0.007 to 0.010. Sideways: plus 0.005, interval minus 0.015 to 0.026.');
  const rows = [['Mining upwind', .027, .011, .044], ['Mining downwind', .002, -.007, .010], ['Mining off to the side', .005, -.015, .026]];
  const x = v => 10 + (v + .02) / .07 * (W - 20);
  el('line', {x1: x(0), x2: x(0), y1: 4, y2: H - 28, stroke: '#1a2468', 'stroke-width': 1.5}, svg);
  el('text', {x: x(0), y: H - 8, 'text-anchor': 'middle', class: 's'}, svg, 'No link');
  el('text', {x: x(.04), y: H - 8, 'text-anchor': 'middle', class: 's'}, svg, '+0.04');
  rows.forEach(([name, v, lo, hi], i) => {
    const y = 42 + i * 62, on = !i, c = on ? '#1a2468' : '#5f7cbd';
    el('line', {x1: x(lo), x2: x(hi), y1: y, y2: y, stroke: c, 'stroke-width': on ? 5 : 3}, svg);
    el('rect', {x: x(v) - 9, y: y - 9, width: 18, height: 18, fill: c, stroke: '#fff', 'stroke-width': 2}, svg);
    el('text', {x: W, y: y - 18, 'text-anchor': 'end', class: on ? 'b' : ''}, svg, `${name}, +${v.toFixed(3)}`);
    const hit = el('rect', {x: 0, y: y - 30, width: W, height: 60, fill: 'transparent'}, svg);
    const over = () => tip(x(v), y - 2, `+${v.toFixed(3)}, from ${lo < 0 ? '−' : '+'}${Math.abs(lo).toFixed(3)} to +${hi.toFixed(3)}`);
    hit.addEventListener('pointerenter', over); hit.addEventListener('pointerdown', over); hit.addEventListener('pointerleave', () => tip());
  });
});

/* Regional average by month, with the 2021 crackdown */
chart('#trend', W => W < 560 ? 280 : 340, (svg, W, H, tip) => {
  svg.setAttribute('aria-label', 'Monthly average pollution score. It averages 0.207 before July 2021 and 0.351 afterwards, with a peak every dry season and the highest in January 2022.');
  const l = 34, b = 30, t = 34, cut = 30, step = (W - l) / MONTHS;
  const x = m => l + (m + .5) * step, y = v => t + (.7 - v) / .7 * (H - t - b);
  for (let s = -2; s < MONTHS; s += 12) { const a = Math.max(0, s), z = Math.min(MONTHS, s + 5); el('rect', {x: l + a * step, y: t, width: (z - a) * step, height: H - t - b, fill: '#e3eafa'}, svg); }
  [0, .2, .4, .6].forEach(v => { el('line', {x1: l, x2: W, y1: y(v), y2: y(v), stroke: v ? '#c5cfea' : '#1a2468', 'stroke-width': 1}, svg); el('text', {x: l - 8, y: y(v) + 5, 'text-anchor': 'end', class: 's'}, svg, v ? v.toFixed(1) : '0'); });
  for (let i = 0; i < 6; i++) el('text', {x: l + (i * 12 + 6) * step, y: H - 8, 'text-anchor': 'middle', class: 's'}, svg, 2019 + i);
  const xc = l + cut * step;
  el('path', {d: regional.map((v, m) => (m ? 'L' : 'M') + x(m).toFixed(1) + ' ' + y(v).toFixed(1)).join(''), fill: 'none', stroke: '#1a2468', 'stroke-width': 2.5, 'stroke-linejoin': 'round'}, svg);
  el('line', {x1: xc, x2: xc, y1: t - 10, y2: H - b, stroke: '#1a2468', 'stroke-width': 1.5, 'stroke-dasharray': '2 5'}, svg);
  el('text', {x: xc, y: 16, 'text-anchor': 'middle', class: 'b'}, svg, 'July 2021 crackdown');
  [[0, cut, .207], [cut, MONTHS, .351]].forEach(([a, z, v]) => el('line', {x1: l + a * step + 2, x2: l + z * step - 2, y1: y(v), y2: y(v), stroke: '#5f7cbd', 'stroke-width': 4}, svg));
  const label = (m, v, s, anchor) => el('text', {x: x(m), y: y(v), 'text-anchor': anchor, class: 'b', stroke: '#fff', 'stroke-width': 5, 'paint-order': 'stroke', 'stroke-linejoin': 'round'}, svg, s);
  label(18, .235, 'Average 0.207', 'middle'); label(54, .379, 'Average 0.351', 'middle');
  const dot = el('circle', {r: 6, fill: '#1a2468', stroke: '#fff', 'stroke-width': 2, visibility: 'hidden'}, svg);
  const hit = el('rect', {x: l, y: 0, width: W - l, height: H, fill: 'transparent'}, svg);
  const move = e => { const m = Math.max(0, Math.min(MONTHS - 1, Math.floor((at(svg, e) - l) / step))); dot.setAttribute('cx', x(m)); dot.setAttribute('cy', y(regional[m])); dot.setAttribute('visibility', 'visible'); tip(x(m), y(regional[m]), `${monthName(m)}: ${regional[m].toFixed(3)}`); };
  hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move);
  hit.addEventListener('pointerleave', () => { dot.setAttribute('visibility', 'hidden'); tip(); });
});

/* ---------- mining footprints over average pollution ---------- */
{
  const svg = $('#foot');
  drawMap(svg, d => ramp((d.mean - .26) / .13)).forEach((p, i) => el('title', {}, p, `${D[i].name}: average ${D[i].mean.toFixed(3)}`));
  D.filter(d => d.km2).forEach(d => {
    const c = el('circle', {cx: d.c[0], cy: d.c[1], r: Math.sqrt(d.km2) * 4.6, class: 'ring'}, svg);
    el('title', {}, c, `${d.name}: ${d.km2} km² of likely mining`);
  });
  const k = D.find(d => d.name === 'Kumasi Metropolitan'), a = D.find(d => d.name === 'Amansie West');
  const size = () => { const f = S.w / (svg.getBoundingClientRect().width || S.w) * 16; svg.querySelectorAll('.town').forEach(t => t.setAttribute('font-size', f)); };
  const amansie = el('text', {y: a.c[1] - 4, 'text-anchor': 'end', class: 'town'}, svg);
  el('text', {x: k.c[0] + 26, y: k.c[1] - 26, class: 'town'}, svg, 'Kumasi');
  el('tspan', {x: a.c[0] - 46}, amansie, 'Amansie West,');
  el('tspan', {x: a.c[0] - 46, dy: '1.2em'}, amansie, '68 km²');
  const ro = new ResizeObserver(size); ro.observe(svg);
}

/* ---------- district table ---------- */
[...D].sort((a, b) => b.mean - a.mean).forEach((d, i) => {
  const tr = $('#ranks tbody').insertRow();
  const year = y => d.prs.slice(y * 12, y * 12 + 12).reduce((s, v) => s + v, 0) / 12000;
  [i + 1, d.name, year(0).toFixed(3), year(5).toFixed(3), d.mean.toFixed(3)].forEach(v => { tr.insertCell().textContent = v; });
});

/* ---------- copy email ---------- */
$('#copy').addEventListener('click', async e => {
  const button = e.currentTarget;
  try { await navigator.clipboard.writeText($('#mail').textContent); button.textContent = 'Copied'; }
  catch { getSelection().selectAllChildren($('#mail')); button.textContent = 'Selected, press copy'; }
  setTimeout(() => { button.textContent = 'Copy address'; }, 2400);
});
}
