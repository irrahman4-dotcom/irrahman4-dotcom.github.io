// Live heat equation demo. Same scheme as the MATLAB solver: Peaceman-Rachford ADI,
// which sweeps the rows implicitly, then the columns, and stays stable at large time steps.
{
  const c = document.getElementById('heat'), g = c.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const tall = innerWidth <= 820, NX = tall ? 120 : 200, NY = tall ? 96 : 80;
  c.width = NX * 4; c.height = NY * 4;
  const small = Object.assign(document.createElement('canvas'), {width: NX, height: NY}), s = small.getContext('2d'), im = s.createImageData(NX, NY);
  const r = 1.4, loss = .0035, T = new Float64Array(NX * NY), H = new Float64Array(NX * NY), q = new Float64Array(NX * NY);

  const cols = tall ? 3 : 5, rows = tall ? 5 : 3, R = tall ? 6 : 7;
  const spots = []; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) spots.push([(i + .5) * NX / cols, (j + .5) * NY / rows]);
  for (const [a, b] of spots) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (Math.hypot(x - a, y - b) < R) q[y * NX + x] = .0165;

  // Thomas algorithm for (1 + 2r) on the diagonal, -r beside it, insulated ends.
  const solver = n => {
    const cp = new Float64Array(n), m = new Float64Array(n);
    for (let i = 0; i < n; i++) { const d = 1 + loss + (i && i < n - 1 ? 2 * r : r) + (i ? r * cp[i - 1] : 0); m[i] = 1 / d; cp[i] = i < n - 1 ? -r / d : 0; }
    const w = new Float64Array(n);
    return (f, o, st) => {
      for (let i = 0; i < n; i++) w[i] = (f(i) + (i ? r * w[i - 1] : 0)) * m[i];
      for (let i = n - 1, v = 0; i >= 0; i--) { v = w[i] - (i < n - 1 ? cp[i] * v : 0); o[st(i)] = v; }
    };
  };
  const rowS = solver(NX), colS = solver(NY), at = (x, y) => y * NX + x;
  const step = () => {
    for (let y = 0; y < NY; y++) rowS(x => { const k = at(x, y), u = T[k]; return u + r * ((y ? T[k - NX] - u : 0) + (y < NY - 1 ? T[k + NX] - u : 0)) + q[k] / 2; }, H, x => at(x, y));
    for (let x = 0; x < NX; x++) colS(y => { const k = at(x, y), u = H[k]; return u + r * ((x ? H[k - 1] - u : 0) + (x < NX - 1 ? H[k + 1] - u : 0)) + q[k] / 2; }, T, y => at(x, y));
  };

  const stops = [[48,18,59],[70,107,227],[40,188,235],[50,242,152],[164,252,60],[238,207,58],[251,126,33],[209,47,5],[122,4,3]], lut = new Uint8Array(768);
  for (let i = 0; i < 256; i++) { const p = i / 255 * 8, a = Math.min(7, p | 0), f = p - a; for (let k = 0; k < 3; k++) lut[i * 3 + k] = stops[a][k] + f * (stops[a + 1][k] - stops[a][k]); }
  const draw = () => {
    for (let k = 0; k < T.length; k++) { const i = Math.max(0, Math.min(255, T[k] * 255 | 0)) * 3; im.data.set([lut[i], lut[i + 1], lut[i + 2], 255], k * 4); }
    s.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, c.width, c.height);
  };
  const add = (x, y) => { for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const a = x + i | 0, b = y + j | 0; if (a >= 0 && b >= 0 && a < NX && b < NY) T[at(a, b)] = Math.min(1.1, T[at(a, b)] + .5 * Math.exp(-(i * i + j * j) / 14)); } };
  const start = () => { T.fill(0); for (let i = 0; i < 70; i++) step(); draw(); };

  let last = null, seen = false;
  const pos = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * NX, (e.clientY - b.top) / b.height * NY]; };
  const paint = e => { const p = pos(e); if (last) { const n = Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) / 3) || 1; for (let i = 1; i <= n; i++) add(last[0] + (p[0] - last[0]) * i / n, last[1] + (p[1] - last[1]) * i / n); } else add(...p); last = p; if (still) { step(); draw(); } };
  c.addEventListener('pointerdown', e => { last = null; paint(e); });
  c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) paint(e); });
  c.addEventListener('pointerleave', () => last = null);
  document.getElementById('cool').onclick = start;
  const watch = new IntersectionObserver(e => seen = e[0].isIntersecting); watch.observe(c);
  start();
  if (!still) { const loop = () => { if (seen) { step(); draw(); } requestAnimationFrame(loop); }; loop(); }
}
// Page map on the right edge: one coloured block per section, sized by its length.
{
  const map = document.querySelector('.map'), parts = [...document.querySelectorAll('[data-t]')];
  map.replaceChildren(...parts.map(p => { const a = document.createElement('a'), t = document.createElement('span'); a.href = '#' + p.id; a.style.background = p.style.getPropertyValue('--f'); t.textContent = p.dataset.t; a.append(t); return a; }));
  const place = () => {
    const top = parts.map(p => p.getBoundingClientRect().top + scrollY), end = document.documentElement.scrollHeight;
    parts.forEach((p, i) => map.children[i].style.flexGrow = (top[i + 1] ?? end) - top[i]);
    let on = 0; top.forEach((t, i) => { if (t <= scrollY + innerHeight * .45) on = i; });
    [...map.children].forEach((a, i) => i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', place, {passive: true}); const grow = new ResizeObserver(place); grow.observe(document.body);
}
