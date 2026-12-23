/*
 * Interactive demo in Research Interests (markup: _includes/glass-agent-demo.html).
 * An illustrative model of an agent that keeps learning, not experimental results.
 * Each dot is something the agent may know: 0 = not known, 1 = known, 2 = wrong.
 * The highlighted research card is handled in site.css from aria-pressed.
 */
(() => {
  const $ = id => document.getElementById('agent-demo' + id);
  const demo = $('');
  if (!demo) return;
  const dots = $('-dots'), chart = $('-chart'), value = $('-value'), message = $('-message'), pause = $('-pause');

  /* ---- Simulation ---- */
  const N = 460, H = 260, on = { learn: true, collaborate: true, oversee: true };
  const P = Array.from({ length: N }, (_, i) => {
    const r = Math.sqrt((i + .5) / N), a = i * 2.39996;
    return { x: r * Math.cos(a), y: r * Math.sin(a), s: 0 };
  });
  P.forEach(p => { p.nb = P.filter(q => q !== p && Math.hypot(p.x - q.x, p.y - q.y) < .1); });
  let t, hist, score;
  const focus = () => ({ x: .56 * Math.cos(t * .02), y: .56 * Math.sin(t * .02) });
  const near = (p, c, r) => Math.hypot(p.x - c.x, p.y - c.y) < r;

  function step() {
    t++;
    const c = focus(), aim = on.collaborate ? c : { x: .56, y: 0 }, next = [];
    for (const p of P) {
      let s = p.s;
      const u = Math.random();
      if (s === 0) {
        if (near(p, aim, .44)) s = u < .16 ? 1 : u < .166 ? 2 : 0;
      } else if (s === 1) {
        const w = on.oversee ? 0 : p.nb.filter(q => q.s === 2).length;
        if (u < (on.learn ? .008 : .1)) s = 0;
        else if (u > 1 - .0012 - .02 * w) s = 2;
      } else if (on.oversee) {
        if (u < .12) s = 1;
      } else if (u < .012) s = 0;
      next.push(s);
    }
    P.forEach((p, i) => { p.s = next[i]; });
    const f = P.filter(p => near(p, c, .36));
    score = f.filter(p => p.s === 1).length / f.length;
    hist.push(score);
    if (hist.length > H) hist.shift();
  }
  function reset() {
    t = 0; hist = []; score = 0;
    P.forEach(p => { p.s = 0; });
    for (let i = 0; i < 70; i++) step();
  }
  function poison() {
    const c = focus();
    P.forEach(p => { if (near(p, c, .24)) p.s = 2; });
    draw();
  }

  /* ---- Drawing ---- */
  const LABEL = 'what the user needs now';
  let color;
  function readColors() {
    const css = getComputedStyle(demo), get = name => css.getPropertyValue(name).trim();
    color = {
      ink: get('--ink'), line: get('--agent-grid'), label: get('--surface'), font: css.fontFamily,
      dots: [get('--agent-unknown'), get('--accent'), get('--agent-wrong')]
    };
  }
  function fit(canvas, h) {
    const w = canvas.clientWidth, d = devicePixelRatio || 1;
    h = h || w;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    const g = canvas.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    return [g, w, h];
  }
  function drawDots() {
    const [g, w] = fit(dots), R = w / 2 - 8, m = w / 2;
    if (R <= 0) return;
    for (const p of P) {
      g.fillStyle = color.dots[p.s];
      g.beginPath();
      g.arc(m + p.x * R, m + p.y * R, p.s ? R * .03 : R * .017, 0, 7);
      g.fill();
    }
    const c = focus(), cx = m + c.x * R, cy = m + c.y * R;
    g.strokeStyle = color.ink;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(cx, cy, .36 * R, 0, 7);
    g.stroke();

    // Name tag sitting on the top edge of the circle, kept inside the canvas.
    g.font = '500 12px ' + color.font;
    const half = g.measureText(LABEL).width / 2 + 8, tall = 9;
    const x = Math.min(Math.max(cx, half + 1), w - half - 1);
    const y = Math.min(Math.max(cy - .36 * R, tall + 1), w - tall - 1);
    g.beginPath();
    g.roundRect(x - half, y - tall, half * 2, tall * 2, tall);
    g.fillStyle = color.label;
    g.fill();
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = color.ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(LABEL, x, y + .5);
  }
  function drawChart() {
    const [g, w, h] = fit(chart, 96), yOf = v => 6 + (1 - v) * (h - 12);
    g.strokeStyle = color.line;
    g.lineWidth = 1;
    for (const v of [0, .5, 1]) { g.beginPath(); g.moveTo(0, yOf(v)); g.lineTo(w, yOf(v)); g.stroke(); }
    g.strokeStyle = color.dots[1];
    g.lineWidth = 2;
    g.lineJoin = 'round';
    g.beginPath();
    hist.forEach((v, i) => g.lineTo(i / (H - 1) * w, yOf(v)));
    g.stroke();
  }
  function draw() {
    drawDots();
    drawChart();
    value.textContent = Math.round(score * 100) + '%';
  }

  /* ---- Controls ---- */
  function describe() {
    const off = Object.keys(on).filter(k => !on[k]);
    if (!off.length) return 'All three on: the agent keeps up with the user and stays reliable.';
    if (off.length > 1) return 'With ' + off.join(' and ') + ' off, the failures add up.';
    return {
      learn: 'Learn off: new lessons overwrite old ones, so knowledge fades as fast as it forms.',
      collaborate: 'Collaborate off: the user\'s needs change, but the agent keeps learning the old ones.',
      oversee: 'Oversee off: one mistake is taken as truth and spreads to what is learned next.'
    }[off[0]];
  }
  demo.querySelectorAll('[data-k]').forEach(button => button.addEventListener('click', () => {
    const k = button.dataset.k;
    on[k] = !on[k];
    button.setAttribute('aria-pressed', String(on[k]));
    message.textContent = describe();
  }));
  $('-poison').addEventListener('click', () => {
    poison();
    message.textContent = on.oversee
      ? 'Bad feedback received. Oversight finds the errors and repairs them.'
      : 'Bad feedback received. With no oversight, the errors spread.';
  });
  $('-restart').addEventListener('click', () => { reset(); draw(); });

  /* ---- Running: only while playing, on screen and in the active tab ---- */
  let run = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = !('IntersectionObserver' in window), timer = 0;
  function sync() {
    const active = run && visible && !document.hidden;
    if (active && !timer) timer = setInterval(() => { step(); draw(); }, 90);
    else if (!active && timer) { clearInterval(timer); timer = 0; }
    pause.textContent = run ? 'Pause' : 'Play';
  }
  pause.addEventListener('click', () => { run = !run; sync(); });
  document.addEventListener('visibilitychange', sync);
  if (!visible) {
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    }).observe(demo);
  }

  const repaint = () => { readColors(); draw(); };
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('resize', draw);
  if (document.fonts) document.fonts.ready.then(draw);

  reset();
  if (!run) while (hist.length < H) step(); // still frame: fill the whole chart
  repaint();
  sync();
})();
