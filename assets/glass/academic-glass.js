/*
 * Interaction layer adapted from the w-r-s.github.io template
 * (https://github.com/w-r-s/w-r-s.github.io, assets/academic-glass.js).
 * Kept: glass navigation indicator, theme toggle, reading progress, pointer
 * shine, paper-key animation, figure zoom, row light, Möbius monogram and
 * cursor ring. Removed: the template author's intro story, project/star
 * fetching, experience previews and analytics.
 */
(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.theme-toggle');
  const links = [...document.querySelectorAll('.glass-nav a')];
  const indicator = document.querySelector('.glass-nav-indicator');
  const progress = document.querySelector('.reading-progress');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const surface of document.querySelectorAll('.glass-nav,.theme-toggle,#tagFilter,.mountain-actions .mountain-cta,#backToTop')) {
    surface.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      const rect = surface.getBoundingClientRect();
      surface.style.setProperty('--shine-x', (event.clientX - rect.left) + 'px');
      surface.style.setProperty('--shine-y', (event.clientY - rect.top) + 'px');
    });
  }
  const key = document.querySelector('.paper-key');
  if (key && !reduced.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      key.classList.add('show-symbols');
      setTimeout(() => key.classList.remove('show-symbols'), 950);
    }, { threshold: .75 });
    observer.observe(key);
  }
  function themeLabel() {
    const dark = root.dataset.theme === 'dark';
    toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    toggle.setAttribute('aria-pressed', String(dark));
  }
  themeLabel();
  toggle.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('lw-theme', root.dataset.theme); } catch (_) {}
    themeLabel();
  });

  // Links to sections of the current page follow the scroll position; on
  // other pages the link marked aria-current (e.g. Publications) is shown.
  const here = path => path.replace(/index\.html$/, '').replace(/\/?$/, '/');
  const sectionOf = link => decodeURIComponent(link.hash.slice(1));
  const local = links.filter(link => link.hash && here(link.pathname) === here(location.pathname));
  const fixed = links.find(link => link.hasAttribute('aria-current')) || local[0] || null;
  function select(link) {
    if (!link) { indicator.style.opacity = '0'; return; } // no item for this page (e.g. 404)
    links.forEach(item => item === link ? item.setAttribute('aria-current', 'location') : item.removeAttribute('aria-current'));
    indicator.style.width = link.offsetWidth + 'px';
    indicator.style.transform = `translateX(${link.offsetLeft}px)`;
  }
  let queued = false;
  function update() {
    queued = false;
    let active = fixed;
    if (fixed && local.includes(fixed)) {
      active = local[0];
      local.forEach(link => {
        const target = document.getElementById(sectionOf(link));
        if (target && target.getBoundingClientRect().top <= 180) active = link;
      });
    }
    select(active);
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  links.forEach(link => link.addEventListener('click', () => select(link)));
  document.fonts.ready.then(update);
  update();
})();

// Publications: research-area filter (template tag-filter) and, on the
// homepage, selected papers first with the rest expanding in place.
// Without JavaScript every row stays visible (the collapse is CSS keyed on
// html.js, set in the layout's <head>).
(() => {
  const table = document.getElementById('publications');
  const filter = document.getElementById('tagFilter');
  if (!table || !filter) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rows = [...table.querySelectorAll('tr[data-tags]')];
  const headings = [...table.querySelectorAll('tr[data-group]')];
  const grouped = headings.length > 0;
  const collapsible = table.dataset.collapsible === 'true';
  const toggleRow = document.getElementById('publicationToggleRow');
  const toggle = document.getElementById('publicationToggle');
  const total = Number(table.dataset.total) || rows.length;
  let activeTag = 'all';
  let expanded = false;

  filter.querySelectorAll('.tag-btn').forEach(btn => {
    const tag = btn.dataset.tag;
    const inTag = grouped ? row => row.dataset.group === tag
      : row => row.dataset.tags.split(',').includes(tag);
    const count = btn.dataset.count || (tag === 'all' ? rows.length : rows.filter(inTag).length);
    btn.insertAdjacentHTML('beforeend', '<span class="tag-count">' + count + '</span>');
  });

  const shown = row => getComputedStyle(row).display !== 'none';
  function animateIn(list) {
    if (reduced.matches) return;
    list.forEach(row => row.animate([
      { opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }
    ], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }));
  }

  function update() {
    const matches = row => {
      if (activeTag === 'all') return true;
      // On the grouped page a paper is listed once per area: show only the
      // copy that sits in the selected area's group.
      if (grouped) return row.dataset.group === activeTag;
      return row.dataset.tags.split(',').includes(activeTag);
    };
    rows.forEach(row => { row.style.display = matches(row) ? '' : 'none'; });
    headings.forEach(head => {
      head.style.display = activeTag === 'all' || head.dataset.group === activeTag ? '' : 'none';
    });
    if (collapsible) {
      // A specific area always lists all its papers; "All" uses the toggle.
      table.classList.toggle('is-expanded', expanded || activeTag !== 'all');
      if (toggleRow) {
        toggleRow.hidden = activeTag !== 'all';
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.innerHTML = expanded ? 'Show fewer <span aria-hidden="true">↑</span>'
          : 'Show all publications (' + total + ') <span aria-hidden="true">↓</span>';
      }
    }
    filter.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tag === activeTag)));
    document.dispatchEvent(new Event('papers-changed'));
  }

  filter.addEventListener('click', event => {
    const btn = event.target.closest('.tag-btn');
    if (!btn) return;
    filter.querySelectorAll('.tag-btn').forEach(item => item.classList.remove('active'));
    btn.classList.add('active');
    activeTag = btn.dataset.tag;
    expanded = false;
    update();
    requestAnimationFrame(() => animateIn(rows.filter(shown)));
  });

  toggle?.addEventListener('click', () => {
    const before = toggle.getBoundingClientRect().top;
    const hiddenBefore = rows.filter(row => !shown(row));
    expanded = !expanded;
    update();
    if (expanded) {
      animateIn(hiddenBefore.filter(shown));
    } else {
      // Keep the button where it was on screen instead of jumping past the list.
      scrollBy({ top: toggle.getBoundingClientRect().top - before, behavior: 'instant' });
      toggle.focus({ preventScroll: true });
    }
  });

  // A link to #pub-<id> (or a hidden paper) must never land on a hidden row.
  function reveal() {
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target && table.contains(target) && !shown(target)) {
      expanded = true; activeTag = 'all';
      filter.querySelectorAll('.tag-btn').forEach(b => b.classList.toggle('active', b.dataset.tag === 'all'));
      update();
      target.scrollIntoView();
    }
  }
  update();
  reveal();
  addEventListener('hashchange', reveal);
})();

// Long author lists collapse to two lines with a ▶ toggle, as in the template.
(() => {
  document.querySelectorAll('.publication-authors-shell').forEach(shell => {
    const toggle = shell.querySelector('.publication-authors-toggle');
    toggle.addEventListener('click', () => {
      const expanded = shell.classList.toggle('expanded');
      toggle.textContent = expanded ? '▼' : '▶';
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.setAttribute('aria-label', expanded ? 'Collapse author list' : 'Expand author list');
      toggle.title = expanded ? 'Collapse author list' : 'Expand author list';
    });
  });
  function updateAuthorToggles() {
    document.querySelectorAll('.publication-authors-shell').forEach(shell => {
      const authors = shell.querySelector('.publication-authors');
      const toggle = shell.querySelector('.publication-authors-toggle');
      const wasExpanded = shell.classList.contains('expanded');
      if (wasExpanded) shell.classList.remove('expanded');
      const hasOverflow = authors.scrollHeight > authors.clientHeight + 1;
      if (wasExpanded) shell.classList.add('expanded');
      toggle.hidden = !hasOverflow;
    });
  }
  updateAuthorToggles();
  document.addEventListener('papers-changed', updateAuthorToggles);
  document.fonts.ready.then(updateAuthorToggles);
  let resizeFrame;
  addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(updateAuthorToggles);
  }, { passive: true });
})();

// News: newest first, five shown inline (via CSS) and all in a dialog.
(() => {
  const list = document.querySelector('#news > .updates');
  const archive = document.getElementById('news-archive');
  const open = document.getElementById('all-news');
  if (!list || !archive || !open) return;
  const fullList = archive.querySelector('.updates');
  const entries = [...list.children];
  open.addEventListener('click', () => {
    fullList.replaceChildren(...entries.map(item => item.cloneNode(true)));
    archive.showModal();
    fullList.scrollTop = 0;
  });
  archive.querySelector('button').addEventListener('click', () => archive.close());
  archive.addEventListener('click', event => { if (event.target === archive) archive.close(); });
})();

// Figure zoom and the light that follows the pointer across rows.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reveal = node => {
    if (!motion.matches) node.animate([{ opacity: .25, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 230, easing: 'ease-out' });
  };
  const dialog = document.querySelector('#figure-view');
  if (dialog) {
    const image = dialog.querySelector('img');
    document.querySelectorAll('.zoom-figure').forEach(button => {
      button.onclick = () => {
        image.src = button.querySelector('img').src;
        image.alt = button.closest('tr').querySelector('papertitle').textContent;
        dialog.showModal();
        reveal(dialog);
      };
    });
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  }
  document.querySelector('#academic-content')?.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType !== 'mouse') return;
    const row = event.target.closest('.news-entry,.service-row,tr[data-tags]');
    if (!row) return;
    const rect = row.getBoundingClientRect();
    const paper = row.hasAttribute('data-tags');
    row.style.setProperty('--light', (event.clientX - rect.left + (paper ? 14 : 0)) + 'px');
    if (paper) row.style.setProperty('--light-y', (event.clientY - rect.top - 3) + 'px');
  });
})();

// Copy the email address from the portrait dock, with the template's toast.
(() => {
  const link = document.getElementById('email-copy');
  const toast = document.getElementById('toast');
  if (!link || !toast) return;
  function show(event) {
    const margin = 12;
    const x = Math.min(Math.max(event.clientX, margin), innerWidth - margin);
    const y = Math.min(Math.max(event.clientY, 48), innerHeight - margin);
    if (event.clientX || event.clientY) {
      toast.style.setProperty('--toast-x', x + 'px');
      toast.style.setProperty('--toast-y', y + 'px');
    }
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
  }
  link.addEventListener('click', event => {
    const address = link.dataset.email;
    if (!navigator.clipboard) return; // fall back to the mailto: link
    event.preventDefault();
    navigator.clipboard.writeText(address).then(() => show(event), () => { location.href = link.href; });
  });
})();

// Back to top.
(() => {
  const btn = document.getElementById('backToTop');
  if (!btn) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  addEventListener('scroll', () => btn.classList.toggle('visible', scrollY > 300), { passive: true });
  btn.addEventListener('click', () => scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' }));
})();

// The half turn reverses both ribbon edges after one circuit.
(() => {
  const home = document.querySelector('.glass-monogram');
  const canvas = home?.querySelector('canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = 2 * Math.PI;
  let phase = 0, speed = 1, target = 1, frame = 0, last = 0;
  function draw() {
    const scale = canvas.width / 48;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 48, 48);
    ctx.fillStyle = getComputedStyle(home).color;
    const tilt = .15 * Math.sin(phase);
    for (let i = 0; i < 56; i++) {
      const t = tau * i / 56 + phase;
      const x = Math.cos(t), z = Math.sin(t);
      const twist = t / 2 - phase + .4;
      const light = (1 + z) / 2;
      for (let j = -2; j <= 2; j++) {
        const width = j * 1.84;
        const radius = 17.6 + width * Math.cos(twist);
        const px = radius * x;
        const py = radius * z * (x * .91 + tilt) + width * Math.sin(twist);
        ctx.globalAlpha = .32 + light * .68;
        ctx.beginPath();
        ctx.arc(24 + px, 24 + py - px * .13, .59 + .18 * light, 0, tau);
        ctx.fill();
      }
    }
  }
  function tick(now) {
    frame = 0;
    if (!last || now - last >= 32) {
      speed += (target - speed) * .14;
      phase += Math.min(65, last ? now - last : 0) * .00053 * speed;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    if (document.hidden || !canvas.offsetWidth) return;
    canvas.width = canvas.height = 48 * Math.max(2, Math.ceil(devicePixelRatio));
    draw();
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }
  home.addEventListener('pointerenter', () => target = 2.6);
  home.addEventListener('pointerleave', () => target = 1);
  reduced.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  new ResizeObserver(refresh).observe(home);
  new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  refresh();
})();

// Keep the native cursor hotspot accurate. Only the decorative ring trails it.
(() => {
  const enabled = matchMedia('(any-hover:hover) and (any-pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  const ring = document.createElement('div');
  ring.className = 'pointer-orbit';
  ring.setAttribute('aria-hidden', 'true');
  ring.hidden = true;
  document.body.append(ring);
  const hide = () => { ring.hidden = true; };
  const position = e => e.clientX + 'px ' + e.clientY + 'px';
  document.addEventListener('pointermove', e => {
    if (!enabled.matches || e.pointerType !== 'mouse' || e.buttons) return hide();
    const interactive = e.target.closest('a[href],button:enabled,summary,[role="button"]');
    if (!interactive && e.target.closest('p,blockquote,input,textarea,[contenteditable="true"],.publication-authors')) return hide();
    ring.style.translate = position(e);
    ring.classList.toggle('over-link', !!interactive);
    ring.hidden = false;
  }, { passive: true });
  document.addEventListener('pointerdown', e => {
    if (!enabled.matches || e.pointerType !== 'mouse' || e.button !== 0) return;
    const wave = document.createElement('div');
    wave.className = 'pointer-wave';
    wave.setAttribute('aria-hidden', 'true');
    wave.style.translate = position(e);
    document.body.append(wave);
    setTimeout(() => wave.remove(), 500);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', hide);
  document.addEventListener('pointercancel', hide);
  addEventListener('blur', hide);
  addEventListener('scroll', hide, { passive: true });
  enabled.addEventListener('change', () => {
    hide();
    document.querySelectorAll('.pointer-wave').forEach(wave => wave.remove());
  });
})();
