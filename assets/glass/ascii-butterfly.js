// ASCII butterfly background (Lavender Mist theme). Original; replaces the template's ASCII ocean.
// One butterfly built from ASCII glyphs: four wings articulated in 3D around the body axis, perspective-projected,
// flying a smooth wandering path in the page margins. The same glyphs loop through a life cycle:
// caterpillar -> chrysalis -> emergence -> butterfly -> dissolve -> caterpillar. Sparse ambient particles.
// Decorative only: canvas is aria-hidden and pointer-events:none. Respects prefers-reduced-motion (one still frame).
(() => {
  const canvas = document.getElementById('butterfly-air');
  const pen = canvas && canvas.getContext('2d');
  if (!pen) return;
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(any-hover:hover) and (any-pointer:fine)');
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const rand = (a, b) => a + Math.random() * (b - a);

  const PALETTE = {
    light: { edge: '#8874B2', vein: '#9D8BC9', fill: '#C7BCE5', spot: '#B5A5DB', body: '#7A68A8', mote: '#A99BD3' },
    dark:  { edge: '#C5B3F4', vein: '#A795D8', fill: '#8F7FC4', spot: '#E2D9FF', body: '#D8CCFA', mote: '#CFC3F7' }
  };

  // ---------- geometry (wing-local units: forewing apex ~ x = 1; y runs head(-) -> tail(+)) ----------
  function catmull(pts, n) {
    const out = [], m = pts.length;
    for (let i = 0; i < m; i++) {
      const p0 = pts[(i - 1 + m) % m], p1 = pts[i], p2 = pts[(i + 1) % m], p3 = pts[(i + 2) % m];
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([
          .5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          .5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
        ]);
      }
    }
    return out;
  }
  const FORE = [[.05, -.06], [.16, -.3], [.34, -.5], [.58, -.64], [.84, -.71], [1.0, -.65], [1.05, -.49], [.97, -.31], [.8, -.15], [.58, -.05], [.32, .01], [.12, .02]];
  const HIND = [[.07, .05], [.3, .04], [.54, .1], [.7, .24], [.77, .4], [.71, .56], [.57, .68], [.41, .75], [.26, .69], [.15, .52], [.08, .3]];
  function inside(poly, x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function segDist(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
    const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / L);
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }
  function lineDist(px, py, line) {
    let d = 1e9;
    for (let i = 1; i < line.length; i++) d = Math.min(d, segDist(px, py, line[i - 1], line[i]));
    return d;
  }
  function walk(line, step, closed, emit) {
    // place samples every `step` of arc length; emit(x, y, tx, ty)
    const pts = closed ? line.concat([line[0]]) : line;
    let carry = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      let s = carry;
      while (s < L) { const t = s / L; emit(a[0] + dx * t, a[1] + dy * t, dx / L, dy / L); s += step; }
      carry = s - L;
    }
  }
  function curve(a, c, b, n) { // quadratic bezier polyline
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
    }
    return out;
  }

  // Build points once. Each point: {x, y, side(+1/-1/0), wing('f'|'h'|null), role, ch (fixed glyph) or tx,ty (tangent -> glyph at runtime), a (alpha), r (dissolve dir)}
  function build(step) {
    const P = [];
    const add = (o) => {
      const ang = Math.random() * TAU, rad = rand(.25, .75);
      o.dx = Math.cos(ang) * rad; o.dy = Math.sin(ang) * rad; o.sw = rand(-1, 1); o.jit = Math.random();
      P.push(o);
    };
    for (const [ctrl, wing] of [[FORE, 'f'], [HIND, 'h']]) {
      const outline = catmull(ctrl, 14);
      const root = wing === 'f' ? [.05, -.03] : [.06, .06];
      // veins: from the root to points on the margin, slightly bowed
      const veinEnds = wing === 'f' ? [3, 5, 6, 7, 8] : [3, 4, 5, 6];
      const veins = veinEnds.map(k => {
        const e = ctrl[k], mx = (root[0] + e[0]) / 2, my = (root[1] + e[1]) / 2;
        const nx = -(e[1] - root[1]), ny = e[0] - root[0], s = (wing === 'f' ? -.07 : .06);
        return curve(root, [mx + nx * s, my + ny * s], [e[0] * .9 + root[0] * .1, e[1] * .9 + root[1] * .1], 18);
      });
      for (const side of [1, -1]) {
        walk(outline, step, true, (x, y, tx, ty) => add({ x, y, side, wing, role: 'edge', tx, ty, a: 1.1 }));
        veins.forEach((v, vi) => walk(v, step * 1.7, false, (x, y, tx, ty) => {
          if (Math.hypot(x - root[0], y - root[1]) < .1) return;
          add({ x, y, side, wing, role: 'vein', tx, ty, a: .42 + .08 * (vi % 2) });
        }));
        // submarginal spots (forewing) / scalloped band (hindwing)
        walk(outline, step * 2.3, true, (x, y) => {
          const fx = root[0] + (x - root[0]) * .84, fy = root[1] + (y - root[1]) * .84;
          if (Math.hypot(fx - root[0], fy - root[1]) < .45) return;
          add({ x: fx, y: fy, side, wing, role: 'spot', ch: wing === 'f' ? '°' : '·', a: .8 });
        });
        if (wing === 'f') add({ x: .5, y: -.4, side, wing, role: 'spot', ch: 'o', a: .9 });
        if (wing === 'h') {
          const cx = .46, cy = .42;
          add({ x: cx, y: cy, side, wing, role: 'spot', ch: 'o', a: 1 });
          for (let k = 0; k < 8; k++) {
            const t = k / 8 * TAU;
            add({ x: cx + Math.cos(t) * .085, y: cy + Math.sin(t) * .07, side, wing, role: 'spot', ch: k % 2 ? '·' : ':', a: .6 });
          }
        }
        // translucent interior scales: jittered grid, avoiding veins and the margin
        const g = step * 1.05;
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (const [x, y] of outline) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
        for (let y = minY; y < maxY; y += g) for (let x = minX; x < maxX; x += g * .9) {
          const jx = x + rand(-.3, .3) * g, jy = y + rand(-.3, .3) * g;
          if (!inside(outline, jx, jy)) continue;
          const dEdge = lineDist(jx, jy, outline);
          if (dEdge < step * .7) continue;
          let dVein = 1e9; for (const v of veins) dVein = Math.min(dVein, lineDist(jx, jy, v));
          if (dVein < step * .55) continue;
          if (Math.random() > .62) continue;
          const band = dEdge < .12;
          add({ x: jx, y: jy, side, wing, role: 'fill', ch: band ? (Math.random() < .5 ? ':' : ';') : (Math.random() < .55 ? '·' : '.'), a: band ? .55 : .32 + Math.random() * .2 });
        }
      }
    }
    // body: head, thorax, slender abdomen (does not flap)
    add({ x: 0, y: -.17, side: 0, wing: null, role: 'body', ch: 'o', a: 1 });
    for (let y = -.11; y <= .06; y += step * .75) add({ x: 0, y, side: 0, wing: null, role: 'body', ch: '|', a: 1 });
    for (let y = .1; y <= .52; y += step * .8) add({ x: 0, y, side: 0, wing: null, role: 'body', ch: y > .5 ? '.' : ':', a: .95 });
    // antennae: curved, with clubbed tips
    for (const side of [1, -1]) {
      const ant = curve([.015, -.19], [.05, -.46], [.24, -.6], 20);
      walk(ant, step * .85, false, (x, y) => add({ x, y, side, wing: null, role: 'ant', ch: '.', a: .85 }));
      add({ x: .245, y: -.61, side, wing: null, role: 'ant', ch: '°', a: 1 });
    }
    return P;
  }

  // ---------- life cycle shapes (same units as the wings; the twig runs along y = 0) ----------
  const SEG = 8, SEG_R = .165, SEG_GAP = .185, HANG_X = -.1, HANG_Y = .78;
  function caterpillar(step) { // side view, head toward -x; each slot belongs to a segment so the body can ripple
    const out = [];
    for (let i = 0; i < SEG; i++) {
      const head = i === 0, r = head ? SEG_R * 1.12 : SEG_R * (1 - Math.max(0, i - 5) * .1);
      const cx = (i - (SEG - 1) / 2) * SEG_GAP, n = Math.round(Math.PI * (head ? 2 : .66) * r / step);
      for (let k = 0; k <= n; k++) { // back of each segment; the head is a full circle
        const a = head ? k / (n + 1) * TAU : Math.PI * (1.2 + (i === SEG - 1 ? .8 : .6) * k / n);
        out.push({ x: cx + Math.cos(a) * r, y: -r + Math.sin(a) * r, seg: i, tx: -Math.sin(a), ty: Math.cos(a), role: 'edge', a: 1.1 });
      }
      if (head) {
        out.push({ x: cx - r * .35, y: -r * 1.15, seg: 0, ch: 'o', role: 'body', a: 1.1 });
        for (const d of [-.02, .1]) {
          out.push({ x: cx + d - .03, y: -r * 2 - .07, seg: 0, ch: d < 0 ? '\\' : '/', role: 'body', a: 1 });
          out.push({ x: cx + d + (d < 0 ? -.09 : .04), y: -r * 2 - .17, seg: 0, ch: '°', role: 'body', a: 1 });
        }
      } else {
        out.push({ x: cx, y: -r * .95, seg: i, ch: i % 2 ? 'o' : ':', role: 'spot', a: .95 });
        out.push({ x: cx - .05, y: -r * .4, seg: i, ch: '·', role: 'fill', a: .9 }, { x: cx + .05, y: -r * 1.4, seg: i, ch: '·', role: 'fill', a: .9 });
        for (const d of [-.045, .045]) out.push({ x: cx + d, y: -.015, seg: i, ch: "'", foot: 1, role: 'body', a: 1 });
      }
    }
    return out;
  }
  function chrysalis(step) { // hangs from the twig; y = 0 is its middle
    const out = [], L = .5, half = v => .25 * Math.pow(Math.sin(Math.PI * Math.pow(v, .72)), .8); // v: 0 top -> 1 tip
    for (const side of [1, -1]) {
      const line = []; for (let i = 0; i <= 40; i++) { const v = i / 40; line.push([side * half(v), (v * 2 - 1) * L]); }
      walk(line, step, false, (x, y, tx, ty) => out.push({ x, y, tx, ty, role: 'edge', a: 1.1 }));
    }
    for (const v of [.3, .45, .58, .7, .81]) { // body rings, sagging a little
      const w2 = half(v) * .8, n = Math.max(2, Math.round(2 * w2 / (step * 1.25)));
      for (let k = 0; k <= n; k++) { const u = k / n * 2 - 1; out.push({ x: u * w2, y: (v * 2 - 1) * L + (1 - u * u) * .035, ch: v === .3 ? '°' : k % 2 ? '~' : '-', role: v === .3 ? 'spot' : 'vein', a: v === .3 ? 1 : .8 }); }
    }
    for (let i = 0; i < 26; i++) { const v = rand(.12, .9), u = rand(-.7, .7); out.push({ x: u * half(v), y: (v * 2 - 1) * L, ch: Math.random() < .5 ? '·' : ':', role: 'fill', a: .75 }); }
    for (let y = -L - .05; y > -HANG_Y; y -= step) out.push({ x: 0, y, ch: '|', role: 'body', a: .9 });
    return out;
  }
  function twig(step) { // a bare twig with two leaves
    const out = [], add = (x, y, tx, ty, role, a) => out.push({ x, y, tx, ty, role, a, k: clamp((x + 1.15) / 2.3) });
    walk(curve([-1.15, .06], [0, -.05], [1.15, .02], 30), step, false, (x, y, tx, ty) => add(x, y + .05, tx, ty, 'body', .85));
    for (const [x0, y0, x1, y1, b] of [[.62, .06, 1.0, .42, .16], [-.72, .05, -1.08, .34, -.14]]) {
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
      for (const k of [1, -1]) walk(curve([x0, y0], [mx + nx * b * 1.5 * k, my + ny * b * 1.5 * k], [x1, y1], 16), step, false, (x, y, tx, ty) => add(x, y + .03, tx, ty, 'edge', .75));
      walk(curve([x0, y0], [mx, my], [x1, y1], 8), step * 1.5, false, (x, y, tx, ty) => add(x, y + .03, tx, ty, 'vein', .55));
    }
    return out;
  }
  function assign(points, cat, pup) { // give each wing glyph a place in the smaller shapes; the rest wait, hidden, inside
    const order = points.map((_, i) => i).sort(() => Math.random() - .5);
    order.forEach((pi, n) => {
      const q = points[pi];
      q.cat = cat[n % cat.length]; q.catA = n < cat.length ? q.cat.a : 0;
      q.pup = pup[n % pup.length]; q.pupA = n < pup.length ? q.pup.a : 0;
    });
  }

  // ---------- state ----------
  // Life cycle: seconds spent in each stage. The cycle repeats for as long as the page is open.
  const LIFE = { caterpillar: 4, spin: 1.5, chrysalis: 2, emerge: 3, rest: 1, butterfly: 30, fade: 2.5 };
  const SPEED = .65; // overall pace of the whole animation: 1 = original, lower = slower
  const CROSS_AT = 5; // seconds into each flight when the butterfly sets off for the other margin
  const EMERGE_K = 4.5 / LIFE.emerge; // the emergence is choreographed on a 4.5 s clock
  const NEXT = { caterpillar: 'spin', spin: 'chrysalis', chrysalis: 'emerge', emerge: 'rest', rest: 'butterfly', butterfly: 'fade', fade: 'caterpillar' };
  const life = { stage: 'caterpillar', t: 0, x: 0, y: 0, crossed: false };
  const solo = canvas.dataset.stage === 'solo'; // stand-alone preview: no reading column to avoid
  const cycling = () => (solo || !mobile) && !still.matches; // phones and reduced motion keep the plain butterfly
  let branch = [];
  let w = 0, h = 0, dpr = 1, unit = 90, font = 9, pts = [], motes = [], mobile = false;
  const fly = {
    x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, heading: 0, bank: 0, depth: 1,
    phase: 0, freq: 2, amp: .7, mid: .5, mode: 'flap', modeT: 4, hoverT: 0,
    dissolve: -1, nextDissolve: rand(45, 90), t: 0, open: 1, cross: 0, seed: Math.random() * 100
  };
  const mouse = { x: -1e4, y: -1e4, on: false };

  function colors() { return PALETTE[root.dataset.theme === 'dark' ? 'dark' : 'light']; }
  function content() { // horizontal extent of the reading column
    if (solo) return [0, 0];
    const el = document.getElementById('academic-content') || document.querySelector('main');
    if (!el) return [w / 2 - 400, w / 2 + 400];
    const r = el.getBoundingClientRect();
    return [r.left, r.right];
  }
  let col = [0, 0];

  function pickTarget(first) {
    const mL = col[0], mR = w - col[1];
    const half = unit * 1.15, pad = 18;
    const roomL = mL > 2 * half + 2 * pad, roomR = mR > 2 * half + 2 * pad;
    let x, y = rand(h * .14, h * .86);
    if (roomL || roomR) { // stay in a margin; only occasionally cross to the other side
      const curRight = fly.x > w / 2;
      const right = roomR && (!roomL || (first ? true : (Math.random() < .86 ? curRight : !curRight)));
      x = right ? rand(col[1] + half + pad, w - half - pad) : rand(half + pad, mL - half - pad);
      if (first) { x = roomR ? lerp(col[1], w, .5) : lerp(0, mL, .5); y = h * .3; }
    } else if (!mobile) { // no usable margin on this desktop width: rest high or low, never mid-text
      x = rand(w * .1, w * .9); y = Math.random() < .5 ? rand(h * .1, h * .22) : rand(h * .8, h * .9);
    } else {
      x = rand(w * .15, w * .85);
      if (mobile) y = Math.random() < .5 ? rand(h * .08, h * .3) : rand(h * .7, h * .92);
    }
    fly.tx = x; fly.ty = y;
  }

  function settle() { // choose where the next twig grows, using the butterfly's own rules for free space
    pickTarget(!life.x);
    life.x = solo ? w / 2 : clamp(fly.tx, unit * 1.1, w - unit * 1.1); life.y = solo ? h * .36 : rand(h * .24, h * .5);
  }
  function crossOver() { // fly behind the page to the opposite margin, if both margins have room
    const half = unit * 1.15, pad = 18, need = 2 * half + 2 * pad;
    const both = solo || (col[0] > need && w - col[1] > need);
    if (!both) return;
    const toLeft = fly.x > w / 2, lo = half + pad;
    fly.tx = solo ? (toLeft ? lo : w - lo) : toLeft ? rand(lo, col[0] - lo) : rand(col[1] + lo, w - lo);
    fly.ty = clamp(fly.y + (fly.y > h / 2 ? -1 : 1) * rand(.15, .35) * h, h * .15, h * .8);
    fly.cross = Math.max(105, Math.abs(fly.tx - fly.x) / 9); fly.hoverT = 0; fly.mode = 'flap'; fly.modeT = 20;
  }
  function go(stage) {
    life.stage = stage; life.t = 0; life.crossed = false; fly.cross = 0;
    if (stage === 'caterpillar') settle();
    if (stage === 'emerge' || stage === 'rest') { fly.x = life.x + HANG_X * unit; fly.y = life.y + HANG_Y * unit; fly.vx = fly.vy = fly.heading = fly.bank = 0; fly.dissolve = -1; }
    if (stage === 'butterfly') { fly.open = 1; fly.hoverT = 0; fly.mode = 'flap'; fly.modeT = 5; pickTarget(); }
  }
  canvas.addEventListener('lifecycle', e => { if (cycling() && LIFE[e.detail]) { if (e.detail !== 'caterpillar' && !life.x) settle(); go(e.detail); } });

  function resize() {
    w = innerWidth; h = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.textAlign = 'center'; pen.textBaseline = 'middle';
    mobile = w < 760;
    const span = solo ? clamp(Math.min(w * .42, h * .5), 130, 250) : mobile ? clamp(w * .26, 88, 110) : (w < 1100 ? 150 : clamp(w * .12, 160, 210));
    unit = span / 2.05;
    font = clamp(unit * .108, 7, solo ? 13 : 11);
    const gs = font * .78 / unit;
    pts = build(gs); assign(pts, caterpillar(gs), chrysalis(gs)); branch = twig(gs);
    col = content();
    const n = Math.round(clamp(w * h / (mobile ? 42000 : 24000), 14, 90));
    motes = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h, z: rand(.3, 1), vy: rand(1.5, 5), ph: Math.random() * TAU,
      ch: Math.random() < .7 ? '·' : (Math.random() < .6 ? '.' : '+'), ox: 0, oy: 0
    }));
    if (!fly.x) { pickTarget(true); fly.x = fly.tx; fly.y = fly.ty + 30; }
    if (!life.x || life.stage !== 'butterfly') settle();
    if (life.stage === 'emerge' || life.stage === 'rest') { fly.x = life.x + HANG_X * unit; fly.y = life.y + HANG_Y * unit; }
    fly.x = clamp(fly.x, 20, w - 20); fly.y = clamp(fly.y, 20, h - 20);
    draw(0);
  }

  // ---------- motion ----------
  function noise(t, s) { return Math.sin(t * .71 + s) * .6 + Math.sin(t * 1.37 + s * 1.9) * .3 + Math.sin(t * 2.9 + s * .7) * .1; }

  function step(dt) {
    const f = fly; f.t += dt;
    if (cycling()) {
      life.t += dt;
      if (life.stage === 'butterfly' && !life.crossed && life.t >= CROSS_AT) { life.crossed = true; crossOver(); }
      if (life.t >= LIFE[life.stage] && !fly.cross) go(NEXT[life.stage]); // never dissolve half way across
      if (life.stage !== 'butterfly' && life.stage !== 'fade') {
        // wings start folded together and small, then open; slow beats while they dry
        const e = life.stage === 'emerge' ? smooth((life.t * EMERGE_K - 1.4) / 2.8) : life.stage === 'rest' ? 1 : 0;
        f.open = e; f.mid = lerp(1.32, .5, e); f.amp = lerp(.04, .34, e); f.phase += TAU * .7 * dt; f.freq = .7;
        stepMotes(dt); return;
      }
    }
    // flap / glide / hover state machine
    f.modeT -= dt;
    if (f.modeT <= 0 && f.dissolve < 0) {
      if (f.mode === 'flap') { f.mode = Math.random() < .55 ? 'glide' : 'flap'; f.modeT = f.mode === 'glide' ? rand(1.2, 2.6) : rand(3, 6); }
      else { f.mode = 'flap'; f.modeT = rand(3.5, 7); }
    }
    const dx = f.tx - f.x, dy = f.ty - f.y, dist = Math.hypot(dx, dy);
    if (f.hoverT > 0) { f.hoverT -= dt; if (f.hoverT <= 0) pickTarget(); }
    else if (dist < (f.cross ? 60 : 34)) { f.cross = 0; if (Math.random() < .45) { f.hoverT = rand(2, 4.5); f.mode = 'flap'; } else pickTarget(); }
    const hovering = f.hoverT > 0 || f.dissolve >= 0;
    // desired velocity: toward target, with a slow wander, slower while gliding/hovering
    let speed = (f.mode === 'glide' ? 52 : 44) * (mobile ? .75 : 1) * (1 + .25 * noise(f.t * .3, f.seed));
    if (f.cross) speed = f.cross;
    const wander = (f.cross ? .5 : 1) * noise(f.t * .55, f.seed + 3) * .6;
    let ux = dist ? dx / dist : 0, uy = dist ? dy / dist : 0;
    const c = Math.cos(wander), s = Math.sin(wander);
    let desx = (ux * c - uy * s) * speed, desy = (ux * s + uy * c) * speed;
    if (hovering) { desx = 9 * Math.sin(f.t * 1.3 + f.seed); desy = 7 * Math.sin(f.t * 1.9); }
    desy += 6 * Math.sin(f.t * 2.1 + f.seed); // gentle bobbing
    if (mouse.on) { // drift away from a nearby cursor, never follow it
      const mx = f.x - mouse.x, my = f.y - mouse.y, md = Math.hypot(mx, my);
      if (md < 170 && md > 1) { const k = 55 * (1 - md / 170); desx += mx / md * k; desy += my / md * k; }
    }
    // keep the wings out of the reading column when a margin exists (unless crossing it on purpose)
    if (!mobile && !f.cross) {
      const half = unit * 1.15 + 14, inL = col[0] - f.x, inR = f.x - col[1];
      if (col[0] > 2 * half && inL < half && inL > -60) desx -= (half - inL) * 2.2;
      if (w - col[1] > 2 * half && inR < half && inR > -60) desx += (half - inR) * 2.2;
    }
    const k = 1 - Math.exp(-dt * 1.3);
    f.vx += (desx - f.vx) * k; f.vy += (desy - f.vy) * k;
    f.x = clamp(f.x + f.vx * dt, 10, w - 10); f.y = clamp(f.y + f.vy * dt, 10, h - 10);
    // heading follows velocity (kept within ±65° of upright), bank from turn rate
    const sp = Math.hypot(f.vx, f.vy);
    const want = sp > 6 ? clamp(Math.atan2(f.vx, -f.vy), -1.15, 1.15) * clamp(sp / 30) : 0;
    let dh = want - f.heading;
    const kh = 1 - Math.exp(-dt * 2.2);
    f.heading += dh * kh;
    f.bank = lerp(f.bank, clamp(dh * 1.2, -.3, .3), 1 - Math.exp(-dt * 3));
    f.depth = 1 + .08 * noise(f.t * .18, f.seed + 9);
    // wings
    const flapping = f.mode === 'flap' || hovering;
    const tgtFreq = hovering ? 2.6 : 1.9 + .35 * noise(f.t * .4, f.seed + 5);
    f.freq = lerp(f.freq, flapping ? tgtFreq : 0, 1 - Math.exp(-dt * 2.5));
    f.amp = lerp(f.amp, flapping ? .55 : .1, 1 - Math.exp(-dt * 2));
    f.mid = lerp(f.mid, flapping ? .46 : .28, 1 - Math.exp(-dt * 2));
    f.phase += TAU * f.freq * dt;
    // dissolve schedule (only where the life cycle does not run)
    if (cycling()) f.dissolve = -1;
    else if (f.dissolve >= 0) {
      const before = f.dissolve; f.dissolve += dt;
      if (before < 3 && f.dissolve >= 3 && Math.random() < .5) { // fully faded: maybe reappear in the other margin
        f.x = w - f.x; col = content(); pickTarget(); f.x = f.tx; f.y = f.ty; f.vx = f.vy = 0; f.hoverT = rand(2, 3);
      }
      if (f.dissolve > DIS_T) { f.dissolve = -1; f.nextDissolve = rand(45, 90); }
    }
    else { f.nextDissolve -= dt; if (f.nextDissolve <= 0) f.dissolve = 0; }
    stepMotes(dt);
  }

  function stepMotes(dt) {
    const f = fly;
    for (const m of motes) {
      m.y -= m.vy * m.z * dt; m.x += Math.sin(f.t * .2 + m.ph) * 2 * dt;
      if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
      if (mouse.on) {
        const ax = m.x - mouse.x, ay = m.y - mouse.y, ad = Math.hypot(ax, ay);
        const push = ad < 90 ? (1 - ad / 90) * 14 : 0;
        m.ox = lerp(m.ox, ad ? ax / ad * push : 0, 1 - Math.exp(-dt * 3));
        m.oy = lerp(m.oy, ad ? ay / ad * push : 0, 1 - Math.exp(-dt * 3));
      }
    }
  }

  const DIS_T = 7.5; // seconds: 0-2 dissolve, 2-4 drift, 4-7.5 reform
  function dissolveAmount(t) {
    if (t < 0) return 0;
    if (t < 2) return smooth(t / 2);
    if (t < 4) return 1;
    return 1 - smooth((t - 4) / 3.5);
  }

  // ---------- rendering ----------
  function glyphFor(sx, sy) { // screen-space tangent -> stroke glyph
    let a = Math.atan2(sy, sx); if (a < 0) a += Math.PI; // 0..pi
    if (a < .39 || a > 2.75) return Math.random() < .015 ? '~' : '-';
    if (a < 1.18) return '\\';
    if (a < 1.96) return '|';
    return '/';
  }

  function zoneAlpha(x, y) {
    if (solo) return 1;
    if (mobile) return .26;
    const inner = (x > col[0] && x < col[1]);
    const edge = Math.min(Math.abs(x - col[0]), Math.abs(x - col[1]));
    return inner ? lerp(.45, fly.cross ? .38 : .2, clamp(edge / 60)) : lerp(.45, 1, clamp((edge - unit * .6) / 80));
  }

  function draw(dt) {
    pen.clearRect(0, 0, w, h);
    const C = colors(), dark = root.dataset.theme === 'dark';
    // ambient particles (parallax with scroll)
    pen.font = '11px ui-monospace, Menlo, monospace';
    pen.fillStyle = C.mote;
    const sy0 = scrollY;
    for (const m of motes) {
      const tw = dark ? .55 + .45 * Math.sin(fly.t * (.6 + m.z) + m.ph) : 1;
      pen.globalAlpha = (dark ? .5 : .38) * m.z * tw;
      const y = ((m.y - sy0 * .04 * m.z) % (h + 20) + h + 20) % (h + 20) - 10;
      pen.fillText(m.ch, m.x + m.ox, y + m.oy);
    }
    // butterfly
    const f = fly, s = unit * f.depth;
    const ch = Math.cos(f.heading), sh = Math.sin(f.heading);
    const cb = Math.cos(f.bank), sb = Math.sin(f.bank);
    const PITCH = .26, cp = Math.cos(PITCH), sp = Math.sin(PITCH), FOC = 3.6;
    const thF = f.mid + f.amp * Math.sin(f.phase);
    const thH = f.mid * .92 + f.amp * .86 * Math.sin(f.phase - .5);
    const cF = Math.cos(thF), sF = Math.sin(thF), cH = Math.cos(thH), sH = Math.sin(thH);
    const bF = .34 * Math.max(0, thF - .2), bH = .16 * Math.max(0, thH - .2);
    const cbF = Math.cos(bF), sbF = Math.sin(bF), cbH = Math.cos(bH), sbH = Math.sin(bH);
    const D = dissolveAmount(f.dissolve);
    const base = zoneAlpha(f.x, f.y) * (dark ? .92 : 1);
    const project = (x, y, side, wing, out) => {
      // flap: rotate the wing about the body axis (y). Raised wings move toward the viewer (+Z).
      // as a wing lifts it also sweeps back a little about its root (real hinge axes are oblique)
      let X, Z;
      if (wing === 'f') { const xx = x * cbF - y * sbF; y = x * sbF + y * cbF; X = side * xx * cF; Z = xx * sF; }
      else if (wing === 'h') { const xx = x * cbH - y * sbH; y = x * sbH + y * cbH; X = side * xx * cH; Z = xx * sH; }
      else { X = side * x; Z = 0; }
      // view pitch (looking down at the back), then bank about the body axis
      const Y1 = y * cp - Z * sp, Z1 = y * sp + Z * cp;
      const X2 = X * cb - Z1 * sb, Z2 = X * sb + Z1 * cb;
      const p = FOC / (FOC - Z2 * .9);
      const px = X2 * p * s, py = Y1 * p * s;
      out[0] = f.x + px * ch - py * sh; out[1] = f.y + px * sh + py * ch; out[2] = Z2;
    };
    const A = [0, 0, 0], B = [0, 0, 0];
    // life cycle blend: M 0 caterpillar -> 1 chrysalis -> 2 butterfly; G gathers scattered glyphs (1 = scattered)
    const L = life, on = cycling(), st = on ? L.stage : 'butterfly', u = unit;
    const small = on && (st === 'caterpillar' || st === 'spin' || st === 'chrysalis' || st === 'emerge');
    const G = !on ? 0 : st === 'caterpillar' ? 1 - smooth(L.t / 1.3) : st === 'fade' ? smooth(L.t / LIFE.fade) : 0;
    const et = L.t * EMERGE_K;
    const lifeBase = zoneAlpha(L.x, L.y) * (dark ? .92 : 1);
    const crawl = st === 'caterpillar' ? lerp(.62, .12, smooth((L.t - .6) / (LIFE.caterpillar - 1))) : .12;
    const moving = st === 'caterpillar' ? smooth((L.t - .7) / .5) * smooth((LIFE.caterpillar - L.t) / .6) : 0;
    const shake = st === 'emerge' ? Math.sin(f.t * 34) * .018 * smooth(et / .5) * (1 - smooth((et - 1.2) / .4)) : 0;
    const sway = (st === 'chrysalis' ? .08 * Math.sin(L.t * 3.1) * smooth(L.t / .4) * smooth((LIFE.chrysalis - L.t) / .4) : 0) + shake;
    const catAt = (c, out) => {
      const wave = Math.sin(f.t * 4.2 + c.seg * .95), lift = c.foot ? 0 : Math.max(0, wave) * .075 * moving;
      out[0] = L.x + (c.x + crawl + Math.cos(f.t * 4.2 + c.seg * .95) * .022 * moving) * u; out[1] = L.y + (c.y - lift) * u;
    };
    const pupAt = (c, out) => { // pendulum about the point where the thread meets the twig
      const cs = Math.cos(sway), sn = Math.sin(sway), y = c.y + HANG_Y;
      out[0] = L.x + (HANG_X + c.x * cs - y * sn) * u; out[1] = L.y + (c.x * sn + y * cs) * u;
    };
    if (on && st !== 'butterfly' || on && L.t < 2.5) { // twig: grows in with the caterpillar, fades once the butterfly has left
      const grow = st === 'caterpillar' ? smooth(L.t / 1.2) : st === 'fade' ? 0 : 1, gone = st === 'butterfly' ? 1 - smooth(L.t / 2.5) : 1;
      pen.font = '600 ' + font + 'px ui-monospace, Menlo, monospace';
      if (grow) for (const b of branch) {
        const k = clamp(grow * 1.6 - (1 - b.k) * .6); if (!k) continue;
        pen.fillStyle = C[b.role]; pen.globalAlpha = clamp(lifeBase * b.a * k * gone);
        pen.fillText(b.g || (b.g = glyphFor(b.tx, b.ty)), L.x + b.x * u, L.y + b.y * u);
      }
      if (st === 'emerge' || st === 'rest' || st === 'butterfly') { // the empty shell stays behind, pale, and splits
        const crack = st === 'emerge' ? smooth((et - 1.1) / 1.2) : 1, shown = st === 'emerge' ? smooth((et - 1) / .6) : 1;
        for (const q of pts) if (q.pupA && q.pup.role !== 'fill') {
          pupAt(q.pup, A); pen.fillStyle = C.fill; pen.globalAlpha = clamp(lifeBase * .5 * shown * gone * (st === 'emerge' ? 1 : 1 - .45 * smooth(L.t / 2)));
          pen.fillText(q.pup.ch || glyphFor(q.pup.tx, q.pup.ty), A[0] + Math.sign(q.pup.x) * crack * .1 * u * clamp(q.pup.y + .6), A[1]);
        }
      }
    }
    pen.font = '600 ' + font + 'px ui-monospace, Menlo, monospace';
    const order = ['fill', 'vein', 'spot', 'edge', 'body', 'ant'];
    for (const role of order) {
      pen.fillStyle = role === 'fill' ? C.fill : role === 'vein' ? C.vein : role === 'spot' ? C.spot : role === 'edge' ? C.edge : C.body;
      for (const q of pts) {
        if (q.role !== role) continue;
        const z = q.wing ? lerp(.34, 1, f.open) : 1; // wings unfold from small
        project(q.x * z, q.y * z, q.side, q.wing, A);
        let glyph = q.ch;
        if (!glyph) { project((q.x + q.tx * .02) * z, (q.y + q.ty * .02) * z, q.side, q.wing, B); glyph = glyphFor(B[0] - A[0], B[1] - A[1]); }
        let x = A[0], y = A[1], a = q.a, tone = base;
        // wings tilted toward the viewer read slightly brighter; far side dimmer
        if (q.wing) a *= .82 + .18 * clamp(.5 + A[2]);
        if (small) {
          tone = lifeBase; let slot;
          if (st === 'emerge') { // glyphs leave the shell a few at a time
            const m = smooth((et - 1 - q.jit * .7) / 1.3); pupAt(q.pup, B);
            x = lerp(B[0], x, m); y = lerp(B[1], y, m); a = lerp(q.pupA, a, m); if (m < .5) slot = q.pup;
          } else {
            catAt(q.cat, A); pupAt(q.pup, B);
            const m = st === 'caterpillar' ? 0 : st === 'chrysalis' ? 1 : smooth((L.t / LIFE.spin - q.jit * .4) / .6), arc = Math.sin(m * Math.PI) * .22 * u * q.sw;
            x = lerp(A[0], B[0], m) + arc; y = lerp(A[1], B[1], m); a = lerp(q.catA, q.pupA, m); slot = m < .5 ? q.cat : q.pup;
          }
          if (slot) { glyph = slot.ch || glyphFor(slot.tx, slot.ty); pen.fillStyle = C[slot.role]; } else pen.fillStyle = C[role === 'ant' ? 'body' : role];
        }
        if (G > 0) {
          const d = u * (.4 + .9 * q.jit) * G, sw = q.sw * G * 1.4;
          x += (q.dx * Math.cos(sw) - q.dy * Math.sin(sw)) * d; y += (q.dx * Math.sin(sw) + q.dy * Math.cos(sw)) * d - (st === 'fade' ? G * 16 * q.jit : 0);
          if (G > .4) glyph = q.jit < .6 ? '·' : '.';
          a *= 1 - G;
        }
        if (a < .01) continue;
        if (D > 0) {
          const spread = s * (.55 + .9 * q.jit) * D;
          const swirl = q.sw * D * 1.4 + f.t * .25 * q.sw;
          x += (q.dx * Math.cos(swirl) - q.dy * Math.sin(swirl)) * spread;
          y += (q.dx * Math.sin(swirl) + q.dy * Math.cos(swirl)) * spread - D * 10 * q.jit;
          if (D > .35 && q.role !== 'body') glyph = q.jit < .6 ? '·' : (q.jit < .85 ? '.' : '°');
          a *= (1 - .35 * D) * (1 - Math.max(0, 1 - Math.abs(f.dissolve - 3) / .7));
        }
        pen.globalAlpha = clamp(tone * a);
        pen.fillText(glyph, x, y);
      }
    }
    pen.globalAlpha = 1;
  }

  // ---------- loop ----------
  let raf = 0, last = 0;
  function frame(now) {
    const dt = (last ? Math.min(.05, (now - last) / 1000) : 0) * SPEED;
    last = now;
    step(dt); draw(dt);
    raf = requestAnimationFrame(frame);
  }
  function play() {
    cancelAnimationFrame(raf); last = 0;
    if (still.matches) { // a still butterfly, half open, resting in a margin
      fly.open = 1; fly.phase = Math.PI * 1.15; fly.amp = .6; fly.mid = .5; fly.heading = -.25; fly.bank = 0; fly.dissolve = -1;
      draw(0); return;
    }
    if (document.hidden || document.querySelector('dialog[open]')) return;
    raf = requestAnimationFrame(frame);
  }
  addEventListener('pointermove', e => {
    if (!finePointer.matches || e.pointerType !== 'mouse') { mouse.on = false; return; }
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.on = false; });
  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 120); });
  addEventListener('scroll', () => { col = content(); if (still.matches) draw(0); }, { passive: true });
  document.addEventListener('visibilitychange', play);
  still.addEventListener('change', play);
  const watch = new MutationObserver(() => { if (still.matches) draw(0); });
  watch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.querySelectorAll('dialog').forEach(el => new MutationObserver(play).observe(el, { attributes: true, attributeFilter: ['open'] }));
  resize();
  play();
})();
