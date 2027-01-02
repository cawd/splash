(function () {
  const R = window.RELEASE, D = R.download, Q = R.requirements;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const params = new URLSearchParams(location.search);
  const day = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  /* ---------- Release info ---------- */
  $('#req').innerHTML = Q.list.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  const older = $('#older');
  const showRelease = () => {
    $('#meta').innerHTML = [D.url && `v${R.version}`, ...Q.summary].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(' ');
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

  const svg = (d, s = 16) => `<svg viewBox="0 0 16 16" width="${s}" height="${s}" aria-hidden="true">${d}</svg>`;
  const CAP = '<path d="M1 6.2 8 3l7 3.2L8 9.4z"/><path d="M4 7.8v3.4c1 1.3 2.4 1.9 4 1.9s3-.6 4-1.9V7.8M14.2 6.8v3.6"/>';
  const I = {
    history: svg('<circle cx="8" cy="8" r="6.3"/><path d="M8 4.5V8H5.3"/>'),
    shortcuts: svg('<path d="M6 6h4v4H6zM6 6V4.3A1.7 1.7 0 1 0 4.3 6H6zm4 0h1.7A1.7 1.7 0 1 0 10 4.3V6zm0 4v1.7a1.7 1.7 0 1 0 1.7-1.7H10zM6 10H4.3A1.7 1.7 0 1 0 6 11.7V10z"/>'),
    learning: svg(CAP),
    settings: svg('<path d="M6.23 3.00L6.71 0.92L9.29 0.92L9.77 3.00L11.44 3.97L13.49 3.34L14.78 5.57L13.21 7.03L13.21 8.97L14.78 10.43L13.49 12.66L11.44 12.03L9.77 13.00L9.29 15.08L6.71 15.08L6.23 13.00L4.56 12.03L2.51 12.66L1.22 10.43L2.79 8.97L2.79 7.03L1.22 5.57L2.51 3.34L4.56 3.97Z"/><circle cx="8" cy="8" r="2.35"/>'),
    trash: svg('<path d="M2.8 4.3h10.4M6.3 4.3V2.8h3.4v1.5M4.2 4.3l.6 9h6.4l.6-9M6.8 7v3.8M9.2 7v3.8"/>', 14),
    check: svg('<path d="m3.5 8.5 3 3 6-7"/>', 13),
    right: svg('<path d="M3 8h10M9 4l4 4-4 4"/>', 11),
    lock: '<svg viewBox="0 0 16 20" width="16" height="20" aria-hidden="true"><path d="M4 9V6a4 4 0 0 1 8 0v3" stroke-width="2.2"/><rect class="f" x="1" y="8" width="14" height="11" rx="2.5"/></svg>',
  };
  const KEYS = `<span class="key" aria-label="Control Option Space">${svg('<path d="m3.5 10 4.5-5 4.5 5"/>', 12)}${svg('<path d="M2 4.5h3.8l4.4 7H14M10.5 4.5H14"/>', 12)}Space</span>`;
  const WAVE = '<span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
  $$('[data-icon]').forEach((e) => { e.innerHTML = I[e.dataset.icon]; });

  const RULES = [
    ['review this', 'Review this diff for bugs and missing tests. List the most serious issues first.'],
    ['ship it', 'Looks good to me. Merge when the checks pass.'],
    ['minimize lines', 'prioritize organizational minimalism, without comments, and make the diff short with every line being important.'],
    ['confirm', 'Sounds good!'],
  ];
  const clean = (s) => s.trim().split(/\s+/).join(' ');
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const stage = $('#stage'), phone = $('#phone'), video = $('#loop'), pill = $('#pill'), live = $('#live');
  const side = $('#side'), plate = $('#plate'), pane = $('#pane'), thumb = $('#thumb');
  const composer = $('#composer'), field = $('#field'), send = $('#send');
  const L = window.LOOP;
  const cues = L.readings.map((c) => ({ ...c, list: c.text.split(' ') }));
  let phase = 'idle', section = 'history', now = { done: 0, cue: null, shown: 0 }, typed = '', kept = [];

  Swarm.still(reduced);
  const pillSwarm = Swarm.add(pill.querySelector('canvas'), 'pill');
  pillSwarm.on = false;
  $$('[data-swarm]').forEach((c) => Swarm.add(c, 'phone', { t: 5.1, a: 0.38, open: 0.2, live: 1 }));

  /* ---------- The window that receives the text ---------- */
  function drawField(text, animate) {
    typed = text;
    field.innerHTML = text ? `${esc(text)}<i></i>` : '<i></i><span>Ask anything</span>';
    send.classList.toggle('on', !!text);
    composer.classList.remove('landed');
    if (animate && text) { void composer.offsetWidth; composer.classList.add('landed'); }
  }

  /* ---------- Mac window ---------- */
  const PAST = [
    ['why is the build failing on main', '9:38 AM'],
    ['remove the old payment code', '9:34 AM'],
    ['Looks good to me. Merge when the checks pass.', '9:29 AM'],
    ['write tests for the login flow', '9:22 AM'],
    ['explain what this function does', '9:15 AM'],
    ['add pagination to the orders page', '9:08 AM'],
    ['run the tests again', '9:02 AM'],
    ['split this into smaller commits', '8:57 AM'],
  ];
  side.innerHTML = ['history', 'shortcuts', 'learning', 'settings'].map((k) => `<button data-go="${k}">${I[k]}${k[0].toUpperCase() + k.slice(1)}</button>`).join('');
  side.onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) { section = b.dataset.go; drawPlate(); render(); pane.scrollTop = 0; } };
  const draft = () => (now.cue ? now.cue.list.slice(0, now.shown).join(' ') : '');
  function drawPlate(returning) {
    plate.classList.remove('back');
    plate.hidden = section === 'settings';
    if (phase === 'idle') {
      plate.innerHTML = `<span>Hold</span>${KEYS}`;
      if (returning) { void plate.offsetWidth; plate.classList.add('back'); }
    } else plate.innerHTML = `<span class="draft">${esc(draft())}</span>` + (phase === 'reading' ? WAVE : '<span class="spin"></span>');
  }
  function drawThumb() {
    const h = pane.clientHeight, all = pane.scrollHeight;
    thumb.hidden = all - h < 2;
    pane.classList.toggle('end', all - h - pane.scrollTop < 2);
    if (thumb.hidden) return;
    const size = Math.max(28, (h * h) / all);
    thumb.style.height = size + 'px';
    thumb.style.transform = `translateY(${(pane.scrollTop / (all - h)) * (h - size)}px)`;
  }
  let thumbT;
  pane.addEventListener('scroll', () => {
    drawThumb(); thumb.classList.add('on');
    clearTimeout(thumbT); thumbT = setTimeout(() => thumb.classList.remove('on'), 900);
  }, { passive: true });
  new ResizeObserver(drawThumb).observe(pane);

  let landT;
  const sw = (on) => `<i class="switch" aria-checked="${on}"></i>`;
  function render(arrived) {
    side.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', b.dataset.go === section));
    clearTimeout(landT); pane.classList.remove('landing');
    if (section === 'history') {
      const rows = [...kept.map((t) => [t, '9:41 AM']), ...PAST];
      pane.innerHTML = rows.map(([t, at], i) => `<div class="row${arrived ? (i ? ' shift' : ' in') : ''}"><span>${esc(t)}</span><span class="end"><time>${at}</time></span></div>`).join('');
      if (arrived) {
        pane.style.setProperty('--d', pane.firstChild.offsetHeight + 2 + 'px');
        pane.classList.add('landing'); pane.scrollTop = 0;
        landT = setTimeout(() => {
          pane.classList.remove('landing');
          pane.querySelectorAll('.in, .shift').forEach((r) => r.classList.remove('in', 'shift'));
        }, 650);
      }
    } else if (section === 'shortcuts') {
      pane.innerHTML = `<div class="rules"><header>Insert a quick replacement.</header>${RULES.map(([a, b]) => `<div class="rule"><b>${esc(a)}</b>${I.right}<span>${esc(b)}</span></div>`).join('')}</div>`;
    } else if (section === 'learning') {
      pane.innerHTML = `<div class="learnset"><div class="pref"><b>Self improvement</b>${sw(true)}</div><p class="hint">LipSync remembers how you mouth these words and favors them only when it sees similar movement again.</p><hr><div class="pref"><span>2 examples</span></div></div>`
        + [['leak', 'leek', 'fix the memory ', ' in the worker'], ['parser', 'passer', 'add a unit test for the ', '']].map(([to, from, a, b]) => `<div class="lesson"><div><b>${to}</b><small>Misread as “${from}”</small><p>${a}<b>${to}</b>${b}</p></div></div>`).join('');
    } else {
      pane.innerHTML = `<div class="prefs">
        <div class="pref"><b>Keyboard shortcut</b>${KEYS}${sw(true)}</div>
        <p class="hint">Hold to read in any app. Release to finish.</p><hr>
        <div class="pref"><b class="tight">Type at cursor</b><span class="ok">${I.check}Allowed</span></div><hr>
        <div class="pref"><b>Updates</b></div>
        <p class="hint">${esc(R.name)} ${esc(R.version)}${R.build ? ` (${esc(R.build)})` : ''}</p><p class="hint ok">Checks for updates automatically.</p>
        <div class="pref later"><span>Check automatically</span>${sw(true)}</div></div>`;
    }
    drawThumb();
  }

  /* ---------- Follow the video ---------- */
  function stateAt(t) {
    let done = 0;
    for (const c of cues) {
      if (t >= c.done) { done++; continue; }
      if (t < c.start) break;
      return { done, cue: c, shown: c.words.filter((w) => w <= t).length, phase: t < c.stop ? 'reading' : 'finishing' };
    }
    return { done, cue: null, shown: 0, phase: 'idle' };
  }
  function follow(t, animate = true) {
    const s = stateAt(t), was = now, before = phase;
    // Clear the last phrase just before the next hold.
    const next = cues.find((c) => c.start > t);
    field.classList.toggle('out', !!typed && !!next && next.start - t < 0.3);
    if (s.cue === was.cue && s.done === was.done && s.phase === before) {
      if (s.shown === was.shown) return;
      now = s;
      const d = plate.querySelector('.draft');
      if (!d) return;
      if (s.shown < was.shown) { d.textContent = draft(); return; }
      const w = document.createElement('span');
      w.textContent = (was.shown ? ' ' : '') + s.cue.list.slice(was.shown, s.shown).join(' ');
      d.append(w);
      return;
    }
    now = s; phase = s.phase;
    stage.dataset.phase = phase;
    pill.dataset.mode = phase === 'idle' ? 'hidden' : 'reading';
    pillSwarm.on = phase !== 'idle';
    if (pillSwarm.on) pillSwarm.draw();
    Swarm.speak(phase === 'reading');
    const landed = s.done > was.done;
    drawPlate(landed && animate);
    // The typed text and its History entry outlive the loop point.
    if (s.cue) { if (typed) drawField(''); }
    else if (landed) {
      const text = cues[s.done - 1].text;
      drawField(text, animate);
      if (kept[0] !== text) {
        kept = [text, ...kept.filter((k) => k !== text)];
        if (section === 'history') render(animate);
      }
    }
  }

  // The background light behind the still picture in the hands-free tile.
  (function () {
    const g = $('#glow2').getContext('2d'), W = 360, H = 760, r = Math.hypot(W, H) * 1.24;
    g.setTransform(0.5, 0, 0, 0.5, 0, 0);
    const blob = (x, y, rad, stops, a) => {
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      for (const [t, c] of stops) grad.addColorStop(t, `rgba(${c})`);
      g.globalAlpha = a; g.fillStyle = grad; g.fillRect(0, 0, W, H);
    };
    blob(W * 0.7, H * 0.79, r, [[0, '54,38,117,1'], [0.22, '33,23,77,1'], [0.45, '10,15,43,1'], [0.68, '5,8,23,1'], [1, '0,0,0,1']], 1);
    blob(0, H * 0.99, r * 0.53, [[0, '66,112,201,1'], [0.23, '26,92,163,.89'], [0.57, '13,77,156,.35'], [1, '13,77,156,0']], 0.56);
  })();

  // The correction prompt. Calls done() once answered.
  function prompt(el, said, wrong, done) {
    function draw(editing, pick, focus) {
      el.innerHTML = `<header><i></i>${editing ? 'What did you say?' : 'Is this right?'}</header>
        ${editing ? `<textarea rows="1" maxlength="200" autocapitalize="off" aria-label="Corrected phrase">${esc(said)}</textarea>`
          : `<div class="said" title="Click a word to fix it">${said.split(' ').map((w, i) => `<span data-w="${i}"${w === wrong ? ' class="wrong"' : ''}>${esc(w)}</span>`).join(' ')}</div>`}
        <div class="rbar">${editing ? '<span>Fix any misread words</span><button class="q" data-r="cancel">Cancel</button><button class="p" data-r="save">Looks right</button>'
          : `<button class="q" data-r="discard">Discard</button><span></span><button data-r="edit">Edit</button><button class="p" data-r="yes">${I.check}Yes</button>`}</div>`;
      if (!editing) {
        el.querySelector('.said').onclick = (e) => draw(true, e.target.dataset.w === undefined ? undefined : +e.target.dataset.w);
        if (focus) el.querySelector('[data-r="edit"]').focus({ preventScroll: true });
        return;
      }
      const input = el.querySelector('textarea');
      const fit = () => { input.style.height = 'auto'; input.style.height = input.scrollHeight + 'px'; };
      fit(); input.focus({ preventScroll: true });
      const parts = said.split(' ');
      if (pick === undefined) pick = parts.indexOf(wrong);
      const at = parts.slice(0, pick).reduce((sum, w) => sum + w.length + 1, 0);
      input.setSelectionRange(at, at + parts[pick].length);
      input.oninput = () => {
        fit();
        const v = clean(input.value), changed = !same(v, said);
        el.querySelector('.rbar span').textContent = !v ? 'Type what you said' : changed ? 'LipSync will learn from this' : 'Fix any misread words';
        const save = el.querySelector('.p'); save.disabled = !v; save.textContent = changed ? 'Save' : 'Looks right';
      };
      input.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (clean(input.value)) answer('save'); }
        if (e.key === 'Escape') { e.preventDefault(); answer('cancel'); }
      };
    }
    function answer(k) {
      const keyed = el.contains(document.activeElement);
      if (k === 'edit') return draw(true);
      if (k === 'cancel') return draw(false, undefined, keyed);
      if (k === 'save' && same(clean(el.querySelector('textarea').value), said)) k = 'yes';
      const msg = k === 'discard' ? 'Discarded' : k === 'save' ? 'Correction saved' : 'Got it';
      el.onclick = null;
      el.innerHTML = `<div class="res${k === 'discard' ? ' gone' : ''}">${k === 'discard' ? I.trash : I.check}${msg}</div>`;
      if (keyed) el.focus({ preventScroll: true });
      live.textContent = msg;
      done();
    }
    el.onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) answer(b.dataset.r); };
    draw(false);
  }

  /* ---------- Feature tiles ---------- */
  const chips = $('#chips'), out = $('#out');
  const pick = (i) => {
    [...chips.children].forEach((c, j) => c.setAttribute('aria-pressed', i === j));
    out.innerHTML = `<span>${esc(RULES[i][1])}</span>`;
  };
  chips.innerHTML = RULES.slice(0, 3).map(([a]) => `<button>${esc(a)}</button>`).join('');
  chips.onclick = (e) => { const i = [...chips.children].indexOf(e.target); if (i >= 0) pick(i); };
  pick(0);

  const MISREADS = [['fix the memory leek in the worker', 'leek'], ['add a test for the sing up form', 'sing'], ['add a unit test for the passer', 'passer']];
  let sampleN = 0;
  const sample = () => {
    const [said, wrong] = MISREADS[sampleN++ % MISREADS.length];
    prompt($('#sample'), said, wrong, () => setTimeout(sample, 1600));
  };
  sample();

  /* ---------- Playback ---------- */
  drawPlate(); drawField(''); render();
  const still = reduced || params.has('still');
  let visible = true, loopRaf = 0;
  function watch() { follow(video.currentTime); loopRaf = video.paused ? 0 : requestAnimationFrame(watch); }
  video.addEventListener('playing', () => { phone.classList.add('playing'); stage.classList.remove('held'); Swarm.speak(phase === 'reading'); if (!loopRaf) watch(); });
  video.addEventListener('timeupdate', () => follow(video.currentTime));
  video.addEventListener('seeked', () => follow(video.currentTime, false));
  // Without playback, show the still picture and the Mac at that moment.
  const hold = () => {
    if (phone.classList.contains('playing')) return;
    follow(L.still, false); Swarm.speak(false); stage.classList.add('held');
  };
  video.addEventListener('error', hold);
  if (video.error) hold();
  video.addEventListener('loadedmetadata', () => phone.style.setProperty('--ar', video.videoWidth / video.videoHeight));
  if (video.readyState >= 1) phone.style.setProperty('--ar', video.videoWidth / video.videoHeight);
  function play() {
    if (still) return;
    if (visible && !document.hidden) { video.muted = true; video.play().catch((e) => { if (e.name !== 'AbortError') hold(); }); } else video.pause();
  }
  if (still) hold();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); }).observe(stage);
  document.addEventListener('visibilitychange', play);

  /* ---------- Light ---------- */
  const hero = $('.hero'), mac = $('#mac'), canvas = $('#light');
  const gl = window.createLight(canvas);
  if (!gl) { canvas.classList.add('no-gl'); return; }

  const s = { uTime: 8, uLive: 0, uIntro: reduced || params.has('still') ? 1 : 0, win: [0, 0, 1, 1], copy: [0, 0, 1, 1] };
  let last = performance.now(), raf = 0, slow = 0, lit = true;
  function size() {
    const c = canvas.getBoundingClientRect(), w = c.width, h = c.height;
    gl.resize(w, h);
    const a = mac.getBoundingClientRect(), b = phone.getBoundingClientRect();
    const l = Math.min(a.left, b.left) - c.left, r = Math.max(a.right, b.right) - c.left, t = Math.min(a.top, b.top) - c.top, bt = Math.max(a.bottom, b.bottom) - c.top;
    s.win = [(l + r) / 2, t, (r - l) / 2, bt - t];
    const wide = innerWidth >= 1100, top = $('.brand').getBoundingClientRect(), end = (wide ? $('.facts') : $('#meta')).getBoundingClientRect();
    s.copy = [Math.max(end.right, $('#intro').getBoundingClientRect().right) - c.left, top.top - c.top, end.bottom - c.top, wide ? 1 : 0];
    gl.draw(s);
  }
  function frame(now) {
    raf = 0;
    const gap = Math.max(0, (now - last) / 1000);
    const target = phase === 'reading' ? 1 : phase === 'finishing' ? 0.5 : 0;
    const moving = Math.abs(target - s.uLive) > 0.01 || s.uIntro < 1;
    // The slow drift needs few frames.
    if (!moving && gap < (s.uLive > 0.5 ? 0.03 : 0.08)) { raf = requestAnimationFrame(frame); return; }
    last = now;
    const dt = Math.min(0.2, gap);
    // Trade resolution for frame rate on slow GPUs.
    if (moving) {
      slow = gap > 0.06 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 8 && gl.degrade()) { slow = 0; size(); }
    }
    // Ease in over about 0.8s and out over about 1.5s.
    s.uLive += (target - s.uLive) * (1 - Math.exp(-dt * (target > s.uLive ? 3.5 : 2)));
    if (!reduced) {
      // One unit of uTime moves a fold edge at most 10px.
      s.uTime += dt * (0.15 + s.uLive * 0.65);
      s.uIntro = Math.min(1, s.uIntro + dt * 1.4);
    }
    gl.draw(s);
    if (lit && (!reduced || Math.abs(s.uLive - target) > 0.01)) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new ResizeObserver(size).observe(hero);
  new ResizeObserver(size).observe(phone);
  new IntersectionObserver(([e]) => { lit = e.isIntersecting; if (lit) wake(); }).observe(hero);
  new MutationObserver(wake).observe(stage, { attributes: true });
  size(); wake();
})();
