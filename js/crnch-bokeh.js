/* CRNCH scroll background: soft brand-blue washes that blend into a new mix for each section as you scroll. */
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const stage = document.createElement('div');
  stage.className = 'crnch-stage';
  stage.setAttribute('aria-hidden', 'true');
  document.body.prepend(stage);

  const NAVY = '#1D3080', ROYAL = '#2B4FD8', LIGHT = '#7C93F0', PALE = '#A9B9FF';
  const orbs = [
    { c: NAVY,  s: 130, d: .1,  g: 0 },
    { c: NAVY,  s: 115, d: .15, g: 0 },
    { c: ROYAL, s: 95,  d: .2,  g: 0 },
    { c: ROYAL, s: 85,  d: .25, g: 0 },
    { c: ROYAL, s: 70,  d: .3,  g: 0 },
    { c: LIGHT, s: 60,  d: .35, g: 1 },
    { c: PALE,  s: 45,  d: .4,  g: 1 },
  ];
  orbs.forEach((o, i) => { const el = document.createElement('div'); el.className = 'crnch-orb'; el.style.setProperty('--c', o.c); stage.appendChild(el); o.el = el; o.ph = i * 1.7; });

  // one mood per section on the live site: [wash strength, light-blue tint, size]
  const MOODS = {
    top:      [1.0, .45, 1.0],   // hero: full royal blue
    work:     [.75, .25, 1.1],   // reels: deeper navy so the work stands out
    services: [1.0, .5,  1.0],
    book:     [.6,  .15, 1.15],  // calendar: calm and dark so it reads easily
    systems:  [.9,  .55, 1.05],
    ai:       [.7,  .8,  .8],    // human-led: pale blues gather in the middle
    faq:      [.55, .2,  1.1],   // questions: quiet
    contact:  [1.2, .45, 1.25],  // close: the fullest, brightest
  };
  const secs = Object.keys(MOODS).map(id => document.getElementById(id)).filter(Boolean);

  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scenes = secs.map(sec => {
    const m = MOODS[sec.id];
    return orbs.map(o => {
      let x, y;
      if (o.g === 0) { x = 10 + rnd() * 80; y = 10 + rnd() * 80; }
      else if (sec.id === 'ai') { x = 40 + rnd() * 20; y = 40 + rnd() * 16; }
      else { x = 25 + rnd() * 50; y = 25 + rnd() * 50; }
      return [x, y, m[2] * (.85 + rnd() * .3), clamp((o.g === 0 ? m[0] * .85 : m[1] * .4))];
    });
  });

  function scene() {
    const mid = scrollY + innerHeight / 2;
    const pos = secs.map(s => { const r = s.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
    for (let i = 0; i < secs.length; i++) {
      if (mid < pos[i] || i === secs.length - 1) {
        if (i === 0 || mid >= pos[i]) return scenes[i];
        const t = ease(clamp((mid - pos[i - 1]) / (pos[i] - pos[i - 1])));
        return scenes[i].map((v, j) => v.map((n, k) => lerp(scenes[i - 1][j][k], n, t)));
      }
    }
    return scenes[0];
  }

  // only in the dark theme; the light theme keeps its own look
  function isDark() {
    const host = document.querySelector('#app > div') || root;
    const bg = getComputedStyle(host).getPropertyValue('--bg').trim().toLowerCase();
    return !bg || bg === '#0a0a0a';
  }

  const cur = scenes[0].map(v => v.slice());
  let mx = 0, my = 0, tmx = 0, tmy = 0, lastY = scrollY, vel = 0, start = performance.now(), darkCheck = 0;
  if (fine && !reduce) addEventListener('pointermove', e => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; }, { passive: true });

  function frame(now) {
    now = now || performance.now();
    if (now - darkCheck > 500) { darkCheck = now; root.classList.toggle('crnch-bokeh', isDark()); }
    const W = innerWidth, H = innerHeight, vmax = Math.max(W, H) / 100;
    const tgt = scene(), k = reduce ? 1 : .06;
    const dy = scrollY - lastY; lastY = scrollY;
    vel = lerp(vel, clamp(dy / 50, -1, 1), dy ? .2 : .05);
    mx = lerp(mx, tmx, .04); my = lerp(my, tmy, .04);
    const fade = reduce ? 1 : ease(clamp((now - start) / 1800));
    orbs.forEach((o, i) => {
      const c = cur[i], t = tgt[i];
      for (let n = 0; n < 4; n++) c[n] = lerp(c[n], t[n], k);
      const drift = reduce ? 0 : 1;
      const x = c[0] / 100 * W + Math.sin(now / 9000 + o.ph) * 4 * vmax * drift - mx * o.d * 60;
      const y = c[1] / 100 * H + Math.cos(now / 10500 + o.ph) * 3.5 * vmax * drift - my * o.d * 60 - vel * o.d * 70;
      const size = o.s * vmax * c[2] / 100;
      const st = fine ? 0 : Math.abs(vel) * o.d * .35;
      o.el.style.transform = `translate3d(${x}px,${y}px,0) scale(${size * (1 - st * .3)},${size * (1 + st)})`;
      o.el.style.opacity = (c[3] * fade).toFixed(3);
    });
    if (!reduce) requestAnimationFrame(frame);
  }
  frame();
  if (reduce) { addEventListener('scroll', () => frame(), { passive: true }); addEventListener('resize', () => frame(), { passive: true }); }
})();
