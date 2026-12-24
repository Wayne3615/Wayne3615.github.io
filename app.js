(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'], monthName = m => MONTHS[m % 12] + ' ' + (2019 + Math.floor(m / 12));
const NS = 'http://www.w3.org/2000/svg', el = (t, a = {}, p, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; if (p) p.append(e); return e; };
const seen = (e, f, o = {}) => new IntersectionObserver(l => l.forEach(x => f(x.isIntersecting, x)), o).observe(e);

/* ---------- opening flight ---------- */
const fly = $('#fly'), sky = $('#sky'), caps = $$('.cap', fly), pins = $$('.pin', fly), bar = $('.bar');
const RANGE = caps.map(c => c.dataset.at.split(',').map(Number));
let F = null, raw = 0, cur = 0, px = 0, py = 0, mx = 0, my = 0, flyOn = true;
const measure = () => { const r = fly.getBoundingClientRect(); raw = clamp(-r.top / Math.max(1, r.height - innerHeight)); };
const words = p => caps.forEach((c, i) => {
  const [a, b, d, e] = RANGE[i], o = Math.min(a < 0 ? 1 : ss(a, b, p), e > 1 ? 1 : 1 - ss(d, e, p));
  c.style.opacity = o; c.style.visibility = o < .01 ? 'hidden' : 'visible'; c.style.transform = `translateY(${((p < b && a >= 0 ? 1 - ss(a, b, p) : -ss(d, e, p)) * 34).toFixed(1)}px)`;
});
if (!calm) { try { F = window.SCENES.flight(sky, innerWidth < 760); } catch { F = null; } }
if (!F) root.classList.add('still');
else {
  let first = 3, lost = false; F.ready((n, bad) => { if (bad && first) { lost = true; flyOn = false; F = null; root.classList.remove('flying'); root.classList.add('still'); return; } if (!lost && first && !--first) { root.classList.add('flying'); F.more(); } });
  const t0 = performance.now(); let last = 0;
  const loop = t => {
    if (lost) return;
    if (flyOn && document.visibilityState === 'visible') {
      const dt = clamp((t - last) / 1000, 0, .05); cur += (raw - cur) * (1 - Math.exp(-dt * 7)); if (Math.abs(raw - cur) < .0002) cur = raw; px += (mx - px) * .04; py += (my - py) * .04;
      F.draw(cur, (t - t0) / 1000, px, py); words(cur);
      pins.forEach(p => { const [lo, la, a, b, c, d] = p.dataset.pin.split(',').map(Number), s = F.spot(lo, la), o = Math.min(ss(a, b, cur), 1 - ss(c, d, cur)) * (s.on ? 1 : 0); p.style.opacity = o; p.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; });
    }
    last = t; requestAnimationFrame(loop);
  };
  measure(); cur = raw; requestAnimationFrame(loop); addEventListener('scroll', measure, {passive: true}); addEventListener('resize', () => { F && F.size(); measure(); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = 1 - e.clientY / innerHeight * 2; } }, {passive: true});
  seen(fly, v => { flyOn = v && !lost; });
}
const onBar = () => { bar.classList.toggle('named', scrollY > innerHeight * .45); bar.classList.toggle('solid', $('#story').getBoundingClientRect().top < 60); };
addEventListener('scroll', onBar, {passive: true}); onBar();

/* ---------- thesis story ---------- */
const story = $('#story'), stage = $('#relief'), steps = $$('.step', story), D = window.STUDY.districts, T = window.TREND, now = $('#now'), range = $('#month'), play = $('#play'), tip = $('#tip'), score = $('#score');
const tags = $$('.tag3', story).map(t => [t, D.findIndex(d => d.name === t.dataset.of)]);
let R = null, flat = null, storyOn = false, step = 0, run = !calm, hot = null, drag = null, turn = 0, pick = 35, shown = -1;
const st = {up: 0, month: 35, mean: 0, rise: calm ? 1 : .02, wind: 0, spin: -.32, dim: 0, hot: null};
try { R = window.SCENES.relief(stage); } catch {
  // no 3D here, so draw the same map flat
  stage.textContent = ''; stage.classList.add('none'); const s = el('svg', {viewBox: `0 0 ${window.STUDY.w} ${window.STUDY.h}`}, stage), ps = D.map(d => el('path', {d: d.d}, s)), C = [[43, 59, 51], [93, 84, 68], [176, 96, 44], [247, 145, 58], [255, 227, 160]];
  flat = m => ps.forEach((p, i) => { const t = clamp((D[i].prs[m] / 1000 - .07) / .5) * 4, k = Math.min(3, Math.floor(t)); p.setAttribute('fill', `rgb(${C[k].map((c, j) => Math.round(mix(c, C[k + 1][j], t - k)))})`); });
}
const chart = $('#spark'); let cursor, fillClip, cx;
const spark = () => {
  const W = chart.clientWidth, H = chart.clientHeight; if (!W) return; chart.textContent = '';
  const s = el('svg', {viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Average pollution score of the 52 districts by month, 2019 to 2024. It peaks every dry season, highest in January 2022 at 0.63.'}, chart);
  const x = m => 6 + m * (W - 12) / 71, y = v => 8 + (.68 - v) / .68 * (H - 32), line = T.map((v, m) => (m ? 'L' : 'M') + x(m).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
  const area = line + `L${x(71)} ${y(0)}L${x(0)} ${y(0)}Z`; const cp = el('clipPath', {id: 'cp'}, s); fillClip = el('rect', {x: 0, y: 0, width: 0, height: H}, cp);
  el('path', {d: area, class: 'a0'}, s); el('path', {d: area, class: 'a1', 'clip-path': 'url(#cp)'}, s); el('path', {d: line, class: 'l0'}, s); el('path', {d: line, class: 'l1', 'clip-path': 'url(#cp)'}, s);
  for (let i = 0; i < 6; i++) el('text', {x: x(i * 12) + 1, y: H - 3}, s, 2019 + i);
  cursor = el('circle', {r: 5.5}, s); cx = {x, y}; shown = -1;
};
new ResizeObserver(() => { spark(); R && R.size(); }).observe(chart); spark();
const paint = m => { const k = Math.round(m) % 72; if (cx) { const a = Math.floor(m) % 72, u = m - Math.floor(m), v = mix(T[a], T[(a + 1) % 72], u); cursor.setAttribute('cx', cx.x(Math.min(71, m))); cursor.setAttribute('cy', cx.y(v)); fillClip.setAttribute('width', cx.x(Math.min(71, m))); } if (k !== shown) { shown = k; flat && flat(k); now.textContent = monthName(k); range.value = k; range.setAttribute('aria-valuetext', monthName(k)); } };
const label = () => { tip.hidden = hot == null || step === 4; if (hot != null) tip.textContent = step === 2 || step === 3 ? `${D[hot].name}, average ${D[hot].mean.toFixed(2)}` : `${D[hot].name}, ${(D[hot].prs[Math.round(st.month) % 72] / 1000).toFixed(2)}`; };
const where = () => { const mid = innerHeight * .55; let k = 0; steps.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) k = i; }); if (k !== step) { step = k; story.dataset.step = k; hot = null; label(); if (k === 5) { pick = st.month; } } };
story.dataset.step = 0;
let lt = 0;
const tick = t => {
  const dt = clamp((t - lt) / 1000, .001, .05); lt = t;
  if (storyOn && document.visibilityState === 'visible') {
    const b = steps[1].getBoundingClientRect(), q = clamp((innerHeight * .75 - b.top) / (b.height * .92)), e = 1 - Math.exp(-dt * (calm ? 60 : 3.4)), to = (k, v, s = 1) => { st[k] += (v - st[k]) * Math.min(1, e * s); };
    let m = 35; if (step === 1) m = q * 71; else if (step === 5) { if (run) pick = (pick + dt * 2.6) % 72; m = pick; }
    if (step === 5 && (run || Math.abs(m - st.month) > 60)) st.month = m; else to('month', m, 1.6);
    to('rise', [1, 1, 1, .7, .05, 1][step]); to('mean', step === 2 || step === 3 ? 1 : 0); to('wind', step === 3 ? 1 : 0); to('spin', [-.32, -.2, -.62, -.36, -.3, -.32][step] + turn); to('dim', step === 4 ? 1 : 0); to('up', step === 1 || step === 5 ? 1 : 0); st.hot = hot;
    paint(st.month); stage.style.opacity = 1 - .84 * st.dim;
    if (R) { R.draw(st, calm ? 0 : dt); tags.forEach(([g, i]) => { const s = R.spot(i); g.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; }); }
  }
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick); addEventListener('scroll', where, {passive: true}); where();
seen(story, v => { storyOn = v; }, {rootMargin: '10%'});
const btn = () => { play.textContent = run ? 'Pause' : 'Play'; }; btn();
play.addEventListener('click', () => { run = !run; btn(); });
range.addEventListener('input', () => { run = false; btn(); pick = +range.value; });
if (R) {
  const c = R.el, aimAt = e => { const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; hot = R.pick(x, y); tip.style.transform = `translate(${Math.min(x, r.width - 230)}px,${y}px)`; label(); };
  c.addEventListener('pointerdown', e => { drag = [e.clientX, turn]; c.setPointerCapture(e.pointerId); aimAt(e); });
  c.addEventListener('pointermove', e => { if (drag) turn = drag[1] + (e.clientX - drag[0]) * .006; aimAt(e); });
  ['pointerup', 'pointercancel'].forEach(n => c.addEventListener(n, () => { drag = null; })); c.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') { hot = null; label(); } });
}

/* ---------- before and after ---------- */
$$('.compare').forEach(c => { const r = $('input', c), set = () => c.style.setProperty('--x', r.value + '%'); r.addEventListener('input', set); set();
  if (!calm) { let done = false; seen(c, v => { if (!v || done) return; done = true; const t0 = performance.now(), go = t => { if (done === 2) return; const k = clamp((t - t0) / 2600); r.value = 92 - 42 * (1 - (1 - k) ** 3); set(); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }, {threshold: .45}); r.addEventListener('pointerdown', () => { done = 2; }); } });

/* ---------- small working demos ---------- */
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const demo = (id, make, still = 3) => {
  const box = $('#' + id); if (!box) return; const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); box.prepend(cv); const g = cv.getContext('2d'); let W = 0, H = 0, on = false, t = 0, last = 0, d = null;
  const fit = () => { const r = Math.min(2, devicePixelRatio), w = box.clientWidth, h = box.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; cv.width = w * r; cv.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); d = make(g, W, H, box); if (calm) { for (let i = 0; i < 60 * still; i++) d(i / 60, 1 / 60, i < 60 * still - 1); } else if (!on) d(0, 0); };
  new ResizeObserver(fit).observe(box); fit();
  if (!calm) { seen(box, v => { if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(loop); } else if (!v) on = false; }, {threshold: .12}); }
  const loop = n => { if (!on) return; const dt = clamp((n - last) / 1000, 0, .05); last = n; t += dt; if (d) d(t, dt); requestAnimationFrame(loop); };
};
const FONT = '"Instrument Sans",system-ui,sans-serif';

// 1. a vibration trace that ignores a slammed door and answers a real shake
demo('quake', (g, W, H, box) => {
  const N = Math.ceil(W / 2.5), v = new Float32Array(N).fill(0), r = rnd(11), say = $('.say', box); let knock = 0, shake = 0, energy = 0, acc = 0, ph = 0, mine = false, autoAt = 1.2, turnOf = 0, was = '', held = 0;
  const slam = () => { knock = 1; }, quake = () => { shake = 3.4; };
  if (!box.dataset.wired) { box.dataset.wired = 1; $('#slam').addEventListener('click', () => box.fire(0)); $('#shake').addEventListener('click', () => box.fire(1)); }
  box.fire = k => { mine = true; k ? quake() : slam(); }; const mid = H * .5, amp = H * .36;
  return (t, dt, skip) => {
    if (!mine && t > autoAt) { turnOf++ % 2 ? quake() : slam(); autoAt = t + (turnOf % 2 ? 3.6 : 7.5); }
    acc += dt * 110; while (acc > 1) {
      acc--; ph += .33; let x = (r() - .5) * .07; if (knock > .02) { x += Math.sin(ph * 7) * knock * .95; knock *= .72; }
      if (shake > 0) { shake -= 1 / 110; const e = Math.min(1, (3.4 - shake) * 1.6) * Math.min(1, shake * .8); x += (Math.sin(ph * 1.25) * .55 + Math.sin(ph * 2.1 + 1) * .35 + (r() - .5) * .5) * e; }
      v.copyWithin(0, 1); v[N - 1] = x; energy += (Math.min(.6, Math.abs(x)) - energy) * .022;
    }
    const alarm = energy > .15; if (alarm) held = t; const s = alarm || t - held < 1.2 && held ? 'Shaking that lasts. Alarm on.' : knock > .02 || v.subarray(N - 90).some(x => Math.abs(x) > .5) ? 'One sharp knock. Ignored.' : 'Listening'; if (s !== was) { was = s; say.textContent = s; box.classList.toggle('alarm', s.endsWith('on.')); }
    if (skip) return; g.clearRect(0, 0, W, H); const loud = box.classList.contains('alarm');
    g.strokeStyle = 'rgba(190,215,235,.10)'; g.lineWidth = 1; g.beginPath(); for (let x = W - (t * 110 * 2.5 % 60); x > 0; x -= 60) { g.moveTo(x, 0); g.lineTo(x, H); } g.stroke();
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(240,207,122,0)'); gr.addColorStop(.35, loud ? '#ff8a4a' : '#f0cf7a'); gr.addColorStop(1, loud ? '#ffb38a' : '#fff0c4');
    g.beginPath(); for (let i = 0; i < N; i++) g.lineTo(W - (N - 1 - i) * 2.5 - 14, mid + v[i] * amp); g.strokeStyle = gr; g.globalAlpha = .16; g.lineWidth = 9; g.stroke(); g.globalAlpha = 1; g.lineWidth = 1.8; g.stroke();
    g.beginPath(); g.arc(W - 14, mid + v[N - 1] * amp, 4.5, 0, 7); g.fillStyle = '#fff'; g.fill();
  };
}, 6);

// 2. 275 seats, 4,159 links
demo('house', (g, W, H, box) => {
  const r = rnd(5), rows = 9, S = [], R = Math.min(W * .46, H * .80), cxx = W / 2, cy = H * .93, rad = [...Array(rows)].map((_, i) => .38 + .62 * i / (rows - 1)), tot = rad.reduce((a, b) => a + b), n = rad.map(x => Math.round(275 * x / tot)); n[rows - 1] += 275 - n.reduce((a, b) => a + b);
  rad.forEach((q, i) => { for (let k = 0; k < n[i]; k++) { const a = Math.PI * (1 - k / (n[i] - 1)); S.push([cxx + Math.cos(a) * R * q, cy - Math.sin(a) * R * q]); } });
  const L = S.map(() => new Set()), pull = S.map(() => .3 + r() ** 2 * 2.2), cum = []; pull.reduce((a, b, i) => (cum[i] = a + b), 0); const one = () => { const x = r() * cum[274]; let a = 0, b = 274; while (a < b) { const m = (a + b) >> 1; cum[m] < x ? a = m + 1 : b = m; } return a; };
  for (let c = 0; c < 4159;) { const a = one(), b = one(); if (a !== b && !L[a].has(b)) { L[a].add(b); L[b].add(a); c++; } }
  const back = document.createElement('canvas'), q = Math.min(2, devicePixelRatio); back.width = W * q; back.height = H * q; const h = back.getContext('2d'); h.scale(q, q); h.strokeStyle = 'rgba(214,232,196,.05)'; h.lineWidth = .7; h.beginPath(); L.forEach((s, a) => s.forEach(b => { if (b > a) { h.moveTo(...S[a]); h.quadraticCurveTo(cxx, cy, ...S[b]); } })); h.stroke();
  const dot = Math.max(2.1, R / 105); let who = 137, next = 0, grow = 0, hold = null;
  box.onpointermove = e => { const b = box.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = 1e9, k = 0; S.forEach((s, i) => { const d = (s[0] - x) ** 2 + (s[1] - y) ** 2; if (d < best) { best = d; k = i; } }); if (best < 900) { if (k !== who) { who = k; grow = 0; } hold = true; } }; box.onpointerleave = () => { hold = null; };
  return (t, dt, skip) => {
    if (!hold && t > next) { who = Math.floor(r() * 275); grow = 0; next = t + 2.4; } grow = Math.min(1, grow + dt * 1.8); if (skip) return;
    g.clearRect(0, 0, W, H); g.drawImage(back, 0, 0, W, H); const e = 1 - (1 - grow) ** 3, [x, y] = S[who];
    g.lineWidth = 1.1; g.strokeStyle = 'rgba(244,211,124,.75)'; g.beginPath(); L[who].forEach(b => { const [u, w] = S[b]; for (let k = 0; k <= 14; k++) { const s = k / 14 * e, a = (1 - s) ** 2, c = 2 * s * (1 - s), d = s * s; g[k ? 'lineTo' : 'moveTo'](a * x + c * cxx + d * u, a * y + c * cy + d * w); } }); g.stroke();
    S.forEach(([a, b], i) => { const lit = L[who].has(i) && e > .85; g.fillStyle = i === who ? '#fff' : lit ? '#f4d37c' : '#7f9c78'; g.beginPath(); g.arc(a, b, i === who ? dot * 2.1 : lit ? dot * 1.35 : dot, 0, 7); g.fill(); });
  };
}, 2);

// 3. a caption written word by word, looking at a different part of the picture each time
demo('caption', (g, W, H, box) => {
  const im = $('img', box), out = $('.typed', box), WORDS = [['A', .34, .34], ['busy', .30, .30], ['city', .26, .34], ['beside', .46, .52], ['the', .56, .56], ['sea,', .62, .72], ['with', .72, .66], ['ships', .84, .66], ['waiting', .82, .74], ['offshore', .76, .80]];
  if (!box.dataset.wired) { box.dataset.wired = 1; WORDS.forEach(w => { const s = document.createElement('span'); s.textContent = w[0] + ' '; out.append(s); }); } const sp = $$('span', out); let x = .5, y = .5, was = -1; const n = 9, m = Math.max(4, Math.round(n * H / W)), cw = W / n, ch = H / m;
  return (t, dt, skip) => {
    const c = t % 9.5, k = Math.min(WORDS.length - 1, Math.floor(c / .72)), over = c > 7.9; if (k !== was) { was = k; sp.forEach((s, i) => { s.className = i < k ? 'on' : i === k ? 'on now' : ''; }); }
    const f = 1 - Math.exp(-dt * 7); x += (WORDS[k][1] - x) * f; y += (WORDS[k][2] - y) * f; if (skip) return; g.clearRect(0, 0, W, H);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = Math.exp(-(((i + .5) / n - x) ** 2 * 26 + ((j + .5) / m - y) ** 2 * 18)); g.fillStyle = `rgba(6,14,22,${(over ? .12 : .74 * (1 - a)).toFixed(3)})`; g.fillRect(i * cw, j * ch, cw + .6, ch + .6); if (a > .55 && !over) { g.strokeStyle = `rgba(255,214,120,${(a - .5) * 1.6})`; g.lineWidth = 1.4; g.strokeRect(i * cw + 1, j * ch + 1, cw - 2, ch - 2); } }
  };
}, 4);

// 4. eight measurements, four models, one answer
demo('sugar', (g, W, H) => {
  const M = ['Logistic regression', 'XGBoost', 'Deep network', 'Deep network'], small = W < 430, x0 = 26, x1 = W * (small ? .40 : .44), x2 = W - 44, yi = i => H * (.12 + .76 * i / 7), ym = i => H * (.20 + .60 * i / 3), r = rnd(9), P = []; let next = 0, vals = [...Array(8)].map(() => .3 + r() * .7), aim = vals.slice(), again = 0, ans = 0;
  const curve = (a, b, c, d, s) => { const u = s * s * (3 - 2 * s); return [mix(a, c, s), mix(b, d, u)]; }; const line = (a, b, c, d) => { g.moveTo(a, b); for (let k = 1; k <= 16; k++) g.lineTo(...curve(a, b, c, d, k / 16)); };
  return (t, dt, skip) => {
    if (t > again) { aim = vals.map(() => .25 + r() * .75); again = t + 3.2; } vals = vals.map((v, i) => v + (aim[i] - v) * Math.min(1, dt * 5));
    if (t > next) { next = t + .045; const i = Math.floor(r() * 8), m = Math.floor(r() * 4); P.push({i, m, s: 0, v: .55 + r() * .4}); } for (const p of P) p.s += dt * p.v; while (P.length && P[0].s > 2) P.shift(); ans += dt; if (skip) return;
    g.clearRect(0, 0, W, H); g.strokeStyle = 'rgba(58,40,6,.13)'; g.lineWidth = 1; g.beginPath(); const bw = small ? 34 : 54; for (let i = 0; i < 8; i++) for (let m = 0; m < 4; m++) line(x0 + bw + 8, yi(i), x1, ym(m)); for (let m = 0; m < 4; m++) line(x1, ym(m), x2, H * .5); g.stroke();
    P.forEach(p => { const s = Math.min(1, p.s), q = p.s - 1, [a, b] = p.s < 1 ? curve(x0 + bw + 8, yi(p.i), x1, ym(p.m), s) : curve(x1, ym(p.m), x2, H * .5, Math.min(1, q)); g.fillStyle = '#8c2f10'; g.beginPath(); g.arc(a, b, 2.4, 0, 7); g.fill(); });
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(58,40,6,.16)'; g.fillRect(x0, yi(i) - 5, bw, 10); g.fillStyle = '#3a2806'; g.fillRect(x0, yi(i) - 5, bw * vals[i], 10); }
    g.font = `600 ${small ? 12.5 : 15}px ${FONT}`; g.textBaseline = 'middle'; M.forEach((n, m) => { const w = g.measureText(n).width + 22; g.fillStyle = '#3a2806'; g.beginPath(); g.roundRect(x1 - 4, ym(m) - 15, w, 30, 3); g.fill(); g.fillStyle = '#fbe9b4'; g.fillText(n, x1 + 7, ym(m) + 1); });
    g.fillStyle = '#8c2f10'; g.beginPath(); g.arc(x2, H * .5, 17 + Math.sin(t * 5) * 1.4, 0, 7); g.fill(); g.fillStyle = '#fff4d2'; g.font = `600 19px ${FONT}`; g.textAlign = 'center'; g.fillText('?', x2, H * .5 + 1); g.textAlign = 'left';
  };
}, 3);

// 5. survey points filling in across Ghana
demo('nation', (g, W, H, box) => {
  const im = $('img', box), r = rnd(21), P = []; let ok = false; const lay = () => { const b = im.getBoundingClientRect(), o = box.getBoundingClientRect(), c = document.createElement('canvas'); c.width = 82; c.height = 117; const h = c.getContext('2d'); h.drawImage(im, 0, 0, 82, 117); let a; try { a = h.getImageData(0, 0, 82, 117).data; } catch { return; } P.length = 0; let k = 0; while (P.length < 240 && k++ < 9000) { const x = r(), y = r(), i = (Math.floor(y * 117) * 82 + Math.floor(x * 82)) * 4; if (a[i + 3] > 200) P.push([b.left - o.left + x * b.width, b.top - o.top + y * b.height, y]); } P.sort((p, q) => p[2] - q[2]); ok = true; };
  im.complete && im.naturalWidth ? lay() : im.addEventListener('load', lay, {once: true});
  return (t, dt, skip) => { if (skip || !ok) return; g.clearRect(0, 0, W, H); const c = calm ? 1 : Math.min(1.15, (t % 9) / 4.2), end = calm ? 1 : 1 - ss(8.2, 9, t % 9); P.forEach((p, i) => { const s = clamp((c * 1.02 - i / P.length) * 9); if (!s) return; g.globalAlpha = end; g.strokeStyle = `rgba(255,255,255,${.75 * (1 - s)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], 3 + 13 * s, 0, 7); g.stroke(); g.fillStyle = '#fff3cd'; g.beginPath(); g.arc(p[0], p[1], 2.3 * Math.min(1, s * 3), 0, 7); g.fill(); }); g.globalAlpha = 1; };
}, 5);

// 6. a feed that keeps re-ranking itself
demo('feed', (g, W, H) => {
  const r = rnd(33), n = Math.max(4, Math.min(6, Math.floor(H / 62))), h = (H - 24) / n, C = ['#f0cf7a', '#e9efe2', '#7fb2a0', '#ffb38a', '#c9d7f0', '#d9b6e0'], I = [...Array(n)].map((_, i) => ({v: .95 - i * .13, y: i, c: C[i], a: .5 + r() * .35, b: .3 + r() * .4})); I.forEach(p => { p.to = p.v; }); let next = .8; const pad = Math.min(30, W * .06);
  return (t, dt, skip) => {
    if (t > next) { next = t + 1.5; const p = I[Math.floor(r() * n)]; p.to = clamp(p.to + (p.to > .55 ? -.45 : .5) * (.6 + r() * .5), .12, 1); p.flash = 1; } const o = [...I].sort((a, b) => b.to - a.to); I.forEach(p => { p.v += (p.to - p.v) * Math.min(1, dt * 4); p.y += (o.indexOf(p) - p.y) * Math.min(1, dt * 5); p.flash = Math.max(0, (p.flash || 0) - dt * .8); }); if (skip) return;
    g.clearRect(0, 0, W, H); [...I].sort((a, b) => (a.flash || 0) - (b.flash || 0)).forEach(p => { const y = 12 + p.y * h, w = W - pad * 2; g.fillStyle = `rgba(255,244,230,${.10 + .16 * (p.flash || 0)})`; g.beginPath(); g.roundRect(pad, y, w, h - 9, 4); g.fill(); const m = y + (h - 9) / 2, q = Math.min(17, h * .28); g.fillStyle = p.c; g.beginPath(); g.arc(pad + 16 + q, m, q, 0, 7); g.fill(); g.fillStyle = 'rgba(255,248,238,.88)'; g.fillRect(pad + 32 + q * 2, m - 9, (w * .42) * p.a, 6); g.fillStyle = 'rgba(255,248,238,.45)'; g.fillRect(pad + 32 + q * 2, m + 4, (w * .42) * p.b, 5); const bx = pad + w * .60, bw = w * .40 - 18; g.fillStyle = 'rgba(40,12,2,.28)'; g.fillRect(bx, m - 4, bw, 8); g.fillStyle = p.c; g.fillRect(bx, m - 4, bw * p.v, 8); });
  };
}, 3);

// 7. one mark for every home, school and faith group visited
demo('visits', (g, W, H) => {
  const total = 520, k = Math.sqrt(W * H / total), cols = Math.max(10, Math.floor(W / k)), rows = Math.ceil(total / cols), cw = W / cols, ch = Math.min(H / rows, cw * 1.25), s = Math.min(cw, ch) * .62, top = (H - rows * ch) / 2, r = rnd(17), J = [...Array(total)].map(() => r());
  return (t, dt, skip) => { if (skip) return; g.clearRect(0, 0, W, H); const f = calm ? 1 : clamp(t / 5); for (let i = 0; i < total; i++) { const a = clamp((f * 1.08 - i / total) * 14), x = (i % cols + .5) * cw, y = top + (Math.floor(i / cols) + .5) * ch, home = i < 360, z = s * (.6 + .4 * a); g.fillStyle = a < .02 ? 'rgba(22,32,26,.10)' : home ? (J[i] > .5 ? '#2f5a3c' : '#3f7350') : (J[i] > .5 ? '#c4632a' : '#d9763a'); g.beginPath(); if (home) { g.moveTo(x - z / 2, y - z * .05); g.lineTo(x, y - z * .52); g.lineTo(x + z / 2, y - z * .05); g.lineTo(x + z / 2, y + z / 2); g.lineTo(x - z / 2, y + z / 2); } else { g.rect(x - z / 2, y - z * .18, z, z * .68); g.rect(x - z * .14, y - z * .56, z * .28, z * .4); } g.fill(); } };
}, 1);

// 8. keyboard practice, and the improvement in each group
demo('keys', (g, W, H) => {
  const K = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], text = 'practice makes the keys feel familiar ', u = Math.min(W / 11.4, H * .15), ox = (W - u * 10) / 2, lit = {}; let at = 0;
  return (t, dt, skip) => { at += dt * 7; const c = text[Math.floor(at) % text.length]; lit[c] = 1; for (const k in lit) lit[k] = Math.max(0, lit[k] - dt * 2.6); if (skip) return; g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 ${u * .36}px ${FONT}`;
    K.forEach((row, j) => [...row].forEach((k, i) => { const x = ox + (i + j * .45) * u, y = H * .10 + j * u, a = lit[k] || 0; g.fillStyle = a > .02 ? `rgba(240,207,122,${.25 + .75 * a})` : 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(x + 2, y + 2 + a * 2, u - 4, u - 4, 5); g.fill(); g.fillStyle = a > .35 ? '#1d2c1c' : 'rgba(255,255,255,.72)'; g.fillText(k, x + u / 2, y + u / 2 + 1 + a * 2); }));
    const e = calm ? 1 : 1 - (1 - clamp((t - .3) / 1.6)) ** 3, y = H * .10 + u * 3.55, bw = (W - 48) / 1.2, fs = Math.min(15, W * .036); g.textAlign = 'left'; g.font = `500 ${fs}px ${FONT}`; [['Practised with a game', 1.2, '#f0cf7a'], ['Practised as usual', 1, 'rgba(255,255,255,.55)']].forEach(([n, v, col], i) => { const q = y + i * Math.min(52, (H - y) / 2.1); g.fillStyle = '#fff'; g.fillText(n, 24, q); g.fillStyle = col; g.fillRect(24, q + fs * .85, bw * v * e, 11); }); };
}, 2);

// 9. a voice turning into lines of text
demo('voice', (g, W, H) => {
  const r = rnd(8), n = Math.floor(W / 7), A = [...Array(n * 3)].map((_, i) => (.25 + .75 * Math.abs(Math.sin(i * .21) * Math.sin(i * .067 + 1))) * (.45 + .55 * r())), L = [.9, .74, .84, .5];
  return (t, dt, skip) => { if (skip) return; g.clearRect(0, 0, W, H); const p = calm ? .8 : (t % 8) / 7, mid = H * .34; for (let i = 0; i < n; i++) { const a = A[(i + Math.floor(t / 8) * n) % A.length] * H * .25, on = i / n < p; g.fillStyle = on ? '#f4e3b2' : 'rgba(255,255,255,.22)'; g.fillRect(i * 7 + 2, mid - a, 3.4, a * 2); } const total = L.reduce((a, b) => a + b); let q = clamp(p) * total; L.forEach((l, i) => { const y = H * .70 + i * Math.min(22, H * .072); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(22, y, (W - 44) * l, 7); g.fillStyle = '#fff'; g.fillRect(22, y, (W - 44) * clamp(q, 0, l), 7); q -= l; }); };
}, 1);

/* ---------- contact ---------- */
const copy = $('#copy');
copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#mail').textContent); copy.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('#mail')); copy.textContent = 'Selected, press copy'; } setTimeout(() => { copy.textContent = 'Copy address'; }, 2400); });
/* pictures that drift a little slower than the page */
const drift = calm ? [] : $$('[data-drift]'), dr = () => drift.forEach(e => { const r = e.parentElement.getBoundingClientRect(); if (r.bottom > -80 && r.top < innerHeight + 80) e.style.transform = `translateY(${((r.top + r.height / 2 - innerHeight / 2) * -.09).toFixed(1)}px) scale(1.16)`; });
addEventListener('scroll', dr, {passive: true}); dr();
})();
