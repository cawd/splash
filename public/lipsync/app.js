(function () {
  const R = window.RELEASE, D = R.download, Q = R.requirements;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const params = new URLSearchParams(location.search);
  const day = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  /* ---------- Release info ---------- */
  $('#req').innerHTML = Q.list.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  const older = $('#older');
  const showRelease = () => {
    $('#log').innerHTML = R.changelog.map((e) => `<li class="entry"><header><h3>v${esc(e.version)}</h3><time datetime="${esc(e.date)}">${day(e.date)}</time></header><ul>${e.notes.map(([lead, detail]) => `<li>${lead ? `<b>${esc(lead)}</b> ` : ''}${esc(detail)}</li>`).join('')}</ul></li>`).join('');
    older.hidden = R.changelog.length <= 2;
  };
  showRelease();
  older.onclick = () => {
    const all = $('#log').classList.toggle('all');
    older.setAttribute('aria-expanded', all);
    older.textContent = all ? 'Show fewer releases' : 'Show earlier releases';
  };

  // Pick up releases published since release.js was written.
  const order = (v) => String(v).split('.').map(Number);
  const newer = (a, b) => { const x = order(a), y = order(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
  const isVersion = (v) => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v);
  const isEntry = (e) => e && isVersion(e.version) && /^\d{4}-\d\d-\d\d$/.test(e.date) && Array.isArray(e.notes)
    && e.notes.every((n) => Array.isArray(n) && n.length === 2 && n.every((t) => typeof t === 'string'));
  if (R.feed && D.url && window.fetch) {
    fetch(R.feed, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((live) => {
        if (!live || !isVersion(live.version) || !newer(live.version, R.version)) return;
        const fresh = (Array.isArray(live.changelog) ? live.changelog : []).filter((e) => isEntry(e) && newer(e.version, R.version));
        R.changelog = [...fresh.sort((a, b) => (newer(a.version, b.version) ? -1 : 1)), ...R.changelog];
        R.version = live.version;
        R.build = /^\d+$/.test(String(live.build)) ? String(live.build) : '';
        D.size = typeof live.download?.size === 'string' ? live.download.size : '';
        showRelease();
      })
      .catch(() => {});
  }

  const dlg = $('#soon');
  for (const dl of $$('[data-download]')) {
    const asButton = (fn) => {
      dl.setAttribute('role', 'button');
      dl.addEventListener('click', (e) => { e.preventDefault(); fn(); });
      dl.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); fn(); } });
    };
    if (D.url && touch && matchMedia('(max-width: 760px)').matches && navigator.clipboard) {
      // A Mac download is no use on a phone, so offer the link instead.
      const label = dl.querySelector('span');
      dl.querySelector('svg').innerHTML = '<path d="M6.8 9.2a3 3 0 0 0 4.3.2l2-2a3 3 0 0 0-4.3-4.2l-1 1M9.2 6.8a3 3 0 0 0-4.3-.2l-2 2a3 3 0 0 0 4.3 4.2l1-1"/>';
      label.textContent = 'Copy link for Mac';
      asButton(async () => {
        try { await navigator.clipboard.writeText(location.origin + location.pathname); } catch { location.href = D.url; return; }
        label.textContent = 'Link copied';
        setTimeout(() => { label.textContent = 'Copy link for Mac'; }, 1800);
      });
    } else if (D.url) { dl.href = D.url; dl.setAttribute('download', ''); } else {
      dl.setAttribute('aria-haspopup', 'dialog');
      asButton(() => dlg.showModal());
    }
  }
  if (D.notify) { $('#notify').href = D.notify; $('#notify').hidden = false; }
  $('#close').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => {
    const b = dlg.getBoundingClientRect();
    if (e.target === dlg && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) dlg.close();
  });

  /* ---------- Demo ---------- */
  const stage = $('#stage'), pause = $('#pause'), pick = $('#pick');
  const lights = $$('.light').map((canvas) => {
    const gl = window.createLight(canvas);
    if (!gl) canvas.classList.add('no-gl');
    return { gl, box: canvas.parentElement };
  }).filter((l) => l.gl);
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const light = { uTime: 8, uLive: 0, uDark: scheme.matches ? 1 : 0 };
  Story.dark(scheme.matches);
  // ?t=5 holds one moment of the demo.
  const held = params.has('t') ? Number(params.get('t')) || 0 : null;
  let t = held ?? 0, still = false, paused = false, visible = true, raf = 0, last = 0, lit = 0, chosen = 0;

  const drawLight = () => { light.uLive = still ? 0 : Story.speaking(t); for (const l of lights) l.gl.draw(light); };
  const draw = () => { Story.render(t); drawLight(); };
  const layout = () => {
    Story.layout();
    const w = stage.clientWidth, h = stage.clientHeight;
    if (w && h) for (const { gl, box } of lights) gl.resize(w, h, { x: box.offsetLeft, y: box.offsetTop, w: box.offsetWidth, h: box.offsetHeight });
    draw();
  };

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    t = (t + dt) % Story.T.end;
    Story.render(t);
    // Almost still at rest, a little livelier while speaking.
    light.uTime += dt * (0.15 + 0.6 * Story.speaking(t));
    if (now - lit > 50) { lit = now; drawLight(); }
  }
  function sync() {
    const run = !still && !paused && held === null && visible && !document.hidden;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  function choose(i) {
    chosen = i; t = Story.frames[i];
    [...pick.children].forEach((b, j) => b.setAttribute('aria-pressed', i === j));
    draw();
  }
  function mode() {
    still = motion.matches || params.has('still');
    Story.still(still);
    pick.hidden = !still; pause.hidden = still || held !== null;
    if (still) choose(chosen); else if (held === null) t = 0;
    layout(); sync();
  }
  pick.onclick = (e) => { const b = e.target.closest('button'); if (b) choose(+b.dataset.at); };
  pause.onclick = () => {
    paused = !paused;
    pause.classList.toggle('off', paused);
    pause.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    sync();
  };
  if (held !== null) window.seekStory = (at, clock) => { t = at; if (clock !== undefined) light.uTime = clock; draw(); };
  motion.addEventListener('change', mode);
  scheme.addEventListener('change', () => { light.uDark = scheme.matches ? 1 : 0; Story.dark(scheme.matches); draw(); });
  new ResizeObserver(layout).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(stage);
  document.addEventListener('visibilitychange', sync);
  document.fonts?.ready.then(layout);
  mode();
})();
