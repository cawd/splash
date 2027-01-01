(function () {
  const R = window.RELEASE, D = R.download, Q = R.requirements;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const params = new URLSearchParams(location.search);
  const day = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  /* ---------- Release info ---------- */
  $('#meta').innerHTML = [D.url && `Version ${R.version}`, D.size, ...Q.summary].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(' ');
  $('#log').innerHTML = R.changelog.map((e) => `<li class="entry"><header><h3>v${esc(e.version)}</h3><time datetime="${esc(e.date)}">${day(e.date)}</time></header><ul>${e.notes.map(([lead, detail]) => `<li><b>${esc(lead)}</b> ${esc(detail)}</li>`).join('')}</ul></li>`).join('');
  $('#req').innerHTML = Q.list.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');

  const dl = $('#download'), dlg = $('#soon');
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
  if (D.notify) { $('#notify').href = D.notify; $('#notify').hidden = false; }
  $('#close').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => {
    const b = dlg.getBoundingClientRect();
    if (e.target === dlg && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) dlg.close();
  });

  /* ---------- Demo ---------- */
  const svg = (d, s = 16) => `<svg viewBox="0 0 16 16" width="${s}" height="${s}" aria-hidden="true">${d}</svg>`;
  const I = {
    history: svg('<circle cx="8" cy="8" r="6.3"/><path d="M8 4.5V8H5.3"/>'),
    shortcuts: svg('<path d="M6 6h4v4H6zM6 6V4.3A1.7 1.7 0 1 0 4.3 6H6zm4 0h1.7A1.7 1.7 0 1 0 10 4.3V6zm0 4v1.7a1.7 1.7 0 1 0 1.7-1.7H10zM6 10H4.3A1.7 1.7 0 1 0 6 11.7V10z"/>'),
    settings: svg('<path d="M6.23 3.00L6.71 0.92L9.29 0.92L9.77 3.00L11.44 3.97L13.49 3.34L14.78 5.57L13.21 7.03L13.21 8.97L14.78 10.43L13.49 12.66L11.44 12.03L9.77 13.00L9.29 15.08L6.71 15.08L6.23 13.00L4.56 12.03L2.51 12.66L1.22 10.43L2.79 8.97L2.79 7.03L1.22 5.57L2.51 3.34L4.56 3.97Z"/><circle cx="8" cy="8" r="2.35"/>'),
    copy: svg('<rect x="5.5" y="5.5" width="8" height="8" rx="1.8"/><path d="M10.5 5.5V4.3a1.8 1.8 0 0 0-1.8-1.8H4.3a1.8 1.8 0 0 0-1.8 1.8v4.4a1.8 1.8 0 0 0 1.8 1.8h1.2"/>', 14),
    trash: svg('<path d="M2.8 4.3h10.4M6.3 4.3V2.8h3.4v1.5M4.2 4.3l.6 9h6.4l.6-9M6.8 7v3.8M9.2 7v3.8"/>', 14),
    check: svg('<path d="m3.5 8.5 3 3 6-7"/>', 13),
    x: svg('<path d="m4 4 8 8m0-8-8 8"/>', 11),
    right: svg('<path d="M3 8h10M9 4l4 4-4 4"/>', 11),
    left: '<svg class="arrow" viewBox="0 0 19 12" width="19" height="12" aria-hidden="true"><path d="M18 6H5m4-4L5 6l4 4"/></svg>',
    quote: svg('<path d="M3 3.5v9M6.5 5h7M6.5 8h7M6.5 11h4.5"/>', 26),
  };
  const KEYS = `<span class="key" aria-label="Control Option Space">${svg('<path d="m3.5 10 4.5-5 4.5 5"/>', 12)}${svg('<path d="M2 4.5h3.8l4.4 7H14M10.5 4.5H14"/>', 12)}Space</span>`;
  const WAVE = '<span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';

  const RULES = [
    ['minimize lines', 'prioritize organizational minimalism, without comments, and make the diff short with every line being important.'],
    ['ship it', 'Looks good to me. Merge when the checks pass.'],
    ['review this', 'Review this diff for bugs and missing tests. List the most serious issues first.'],
    ['confirm', 'Sounds good!'],
  ];
  const SAY = [
    'add a dark mode toggle to settings',
    'review this',
    'write tests for the login flow',
    'make the header stick on scroll',
    'minimize lines',
    'can you review my pull request',
    'split this into smaller commits',
    'find out why this test is flaky',
  ];
  // Scripted misreads, used only with Self improvement on: phrase, follow-up, wrong word.
  const MISREADS = [
    ['fix the memory leek in the worker', 'find the source of that leek', 'leek'],
    ['add a test for the sing up form', 'clean up the sing up form', 'sing'],
    ['add a unit test for the passer', 'clean up the passer', 'passer'],
    ['fix the cash when the list is empty', 'write a test for that cash', 'cash'],
  ];
  const clock = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const ago = (m) => new Date(Date.now() - m * 60000);
  let history = [
    { text: 'why is the build failing on main', at: ago(2) },
    { text: 'remove the old payment code', at: ago(6) },
    { text: 'Looks good to me. Merge when the checks pass.', at: ago(11) },
    { text: 'add a loading state to the save button', at: ago(17) },
    { text: 'explain what this function does', at: ago(25) },
    { text: 'add pagination to the orders page', at: ago(31) },
    { text: 'run the tests again', at: ago(38) },
  ];

  const stage = $('#stage'), win = $('#win'), side = $('#side'), toggle = $('#toggle'), conn = $('#conn');
  const plate = $('#plate'), pane = $('#pane'), thumb = $('#thumb'), live = $('#live'), box = $('#review');
  let section = 'history', phase = 'idle', connected = true, shortcut = true, improve = false, confirming = false;
  let review = null, reviewT, learned = [], managing = false, forgetting = false;
  let n = 0, words = [], shown = 0, tick, cap, fin, landT, auto = false, autoT, played = 0, tried = false;
  let m = 0, turn = 0, script = null, followUp = null, followT, free = false, visible = true;

  side.innerHTML = ['history', 'shortcuts', 'settings'].map((k) => `<button data-go="${k}">${I[k]}${k[0].toUpperCase() + k.slice(1)}</button>`).join('');

  function setSidebar(open) {
    win.dataset.sidebar = open ? 'open' : 'closed';
    side.inert = !open;
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Hide Sidebar' : 'Show Sidebar');
  }
  const narrow = matchMedia('(max-width: 560px)');
  setSidebar(!narrow.matches);
  narrow.addEventListener('change', () => setSidebar(!narrow.matches));
  toggle.onclick = () => setSidebar(win.dataset.sidebar !== 'open');
  function go(k) {
    takeOver();
    clearTimeout(followT);
    if (k !== 'history' && !box.hidden) closeReview();
    section = k; confirming = forgetting = managing = false; drawPlate(); render(); pane.scrollTop = 0;
    if (narrow.matches) setSidebar(false);
  }
  side.onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); };

  function setPhase(p) {
    phase = p; stage.dataset.phase = p;
    const label = !connected ? 'Connect your iPhone' : p === 'reading' ? (auto ? 'Reading' : 'Stop reading') : p === 'finishing' ? 'Transcribing' : touch ? 'Tap to try a phrase' : 'Click to try a phrase';
    plate.setAttribute('aria-label', label);
  }

  function drawPlate(returning) {
    plate.classList.remove('back');
    plate.hidden = !box.hidden || (section === 'settings' && connected);
    if (!connected) plate.innerHTML = `<b>Connect your iPhone</b>${I.left}`;
    else if (phase === 'idle') {
      plate.innerHTML = touch ? `<span class="try">Tap to try a phrase</span>${WAVE}`
        : (shortcut ? `<span>Hold</span>${KEYS}` : '<span>Hold the iPhone screen to read.</span>') + `<span class="try">${tried ? '' : 'Click to try'}${WAVE}</span>`;
      if (returning) { void plate.offsetWidth; plate.classList.add('back'); }
    } else {
      const text = words.slice(0, shown).join(' ');
      plate.innerHTML = `<span class="draft">${esc(text)}</span>` + (phase === 'reading' ? WAVE : '<span class="spin"></span>');
    }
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

  function render(arrived) {
    side.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', b.dataset.go === section));
    conn.hidden = !connected;
    clearTimeout(landT); pane.classList.remove('landing');
    if (section === 'history') {
      pane.innerHTML = history.length ? history.map((h, i) => review && review.entry === h ? '' : `<div class="row${arrived ? (i ? ' shift' : ' in') : ''}"><span>${esc(h.text)}</span><span class="end"><time>${clock(h.at)}</time><span class="acts"><button class="act" data-copy="${i}" aria-label="Copy phrase" title="Copy phrase">${I.copy}</button><button class="act del" data-del="${i}" aria-label="Remove phrase" title="Remove phrase">${I.trash}</button></span></span></div>`).join('')
        : `<div class="empty">${I.quote}<b>No phrases yet</b>Your last 50 phrases stay on this Mac.</div>`;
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
    } else {
      const tryIt = improve && connected ? '<button class="link" id="try">Try it</button>' : '';
      const list = learned.length
        ? `<div class="pref"><span class="hint">${learned.length} correction${learned.length > 1 ? 's' : ''}${tryIt}</span><button class="clear" id="forget">${forgetting ? 'Confirm clear' : 'Clear All'}</button></div>` + learned.map(lesson).join('')
        : `<p class="hint">No corrections yet${tryIt}</p>`;
      pane.innerHTML = `<div class="prefs">
        <div class="pref"><b>Keyboard shortcut</b>${shortcut ? KEYS : ''}<button class="switch" id="kbd" role="switch" aria-checked="${shortcut}" aria-label="Keyboard shortcut"></button></div>
        <p class="hint">${shortcut ? 'Hold to read in any app. Release to finish.' : 'Hold the iPhone screen to read.'}</p><hr>
        <div class="pref"><b class="tight">Type at cursor</b><span class="ok">${I.check}Allowed</span></div><hr>
        <div class="pref"><b>Self improvement</b><button class="switch" id="improve" role="switch" aria-checked="${improve}" aria-label="Self improvement"></button></div>
        <p class="hint">When LipSync is unsure, check the phrase. Your corrections help with similar words next time and stay on this Mac.</p>${improve || (managing && learned.length) ? `<div class="learned">${list}</div>` : learned.length ? '<button class="manage">Manage Saved Corrections</button>' : ''}<hr>
        <div class="pref"><b>History</b><button class="clear" ${history.length ? '' : 'disabled'}>${confirming ? 'Confirm clear' : 'Clear History'}</button></div>
        <small>${esc(R.name)} ${esc(R.version)}${R.build ? ` (${esc(R.build)})` : ''}</small></div>`;
    }
    drawThumb();
  }

  pane.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) {
      const row = e.target.closest('.row');
      pane.querySelectorAll('.row.open').forEach((r) => r !== row && r.classList.remove('open'));
      if (row) row.classList.toggle('open');
      return;
    }
    if (b.dataset.copy) {
      const h = history[b.dataset.copy], row = b.closest('.row');
      try { await navigator.clipboard.writeText(h.text); } catch { return; }
      b.innerHTML = I.check; row.classList.add('copied');
      setTimeout(() => { b.innerHTML = I.copy; row.classList.remove('copied'); }, 1000);
    } else if (b.dataset.del) { const [gone] = history.splice(b.dataset.del, 1); if (review && review.entry === gone) closeReview(); render(); }
    else if (b.dataset.forget) { learned.splice(b.dataset.forget, 1); forgetting = false; render(); }
    else if (b.id === 'forget') { if (forgetting) learned = []; forgetting = !forgetting; render(); }
    else if (b.classList.contains('manage')) { managing = true; render(); }
    else if (b.id === 'try') { go('history'); tried = true; plate.focus({ preventScroll: true }); if (phase === 'idle') { followUp = null; turn = 0; start(true); } }
    else if (b.classList.contains('switch')) {
      if (b.id === 'improve') { improve = !improve; turn = 0; followUp = null; clearTimeout(followT); managing = forgetting = false; if (!improve) closeReview(); } else { shortcut = !shortcut; drawPlate(); }
      render(); $('#' + b.id).focus({ preventScroll: true });
    }
    else if (b.classList.contains('clear')) { if (confirming) { history = []; closeReview(); } confirming = !confirming; render(); }
  };

  conn.onclick = (e) => {
    takeOver();
    if (touch && e.detail && !conn.classList.contains('armed')) { conn.classList.add('armed'); setTimeout(() => conn.classList.remove('armed'), 3000); return; }
    conn.classList.remove('armed');
    stop(); clearTimeout(followT); closeReview(); connected = false; setPhase('idle'); drawPlate(); render();
  };

  const stop = () => { clearTimeout(tick); clearTimeout(cap); clearTimeout(fin); };

  /* Optional Self improvement prompt in place of the reading bar. */
  const clean = (s) => s.trim().split(/\s+/).join(' ');
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const expand = (s) => (RULES.find((r) => r[0] === s) || [s, s])[1];
  function lesson([from, to], i) {
    const body = from && to ? `<s>${esc(from)}</s>${I.right}<b>${esc(to)}</b>` : to ? `<em>Add</em><b>${esc(to)}</b>` : `<em>Leave out</em><s>${esc(from)}</s>`;
    return `<div class="lesson">${body}<button class="act del" data-forget="${i}" aria-label="Remove correction" title="Remove correction">${I.trash}</button></div>`;
  }
  function recall(s) {
    return learned.reduce((t, [from, to]) => {
      if (!from || !to) return t;
      const w = t.split(' '), f = from.split(' '), out = [];
      for (let i = 0; i < w.length; i++) {
        if (f.every((x, j) => i + j < w.length && same(x, w[i + j]))) { out.push(to); i += f.length - 1; } else out.push(w[i]);
      }
      return out.join(' ');
    }, s);
  }
  function closeReview() {
    const keyed = box.contains(document.activeElement);
    const open = review;
    clearTimeout(reviewT); review = null; box.hidden = true; box.innerHTML = '';
    drawPlate();
    if (open && section === 'history') render();
    if (keyed) plate.focus({ preventScroll: true });
  }
  function expire(ms) {
    clearTimeout(reviewT);
    reviewT = setTimeout(() => (box.matches(':hover') || box.contains(document.activeElement) ? expire(4000) : closeReview()), ms || Math.min(15, 7 + review.said.split(' ').length * 0.35) * 1000);
  }
  function ask(said, entry, from) {
    review = { said, entry, from }; box.hidden = false;
    drawReview(false); drawPlate(); expire(); grow(52);
  }
  function grow(h) {
    if (reduced || box.hidden) return;
    const to = box.offsetHeight;
    if (to !== h) box.animate([{ height: h + 'px' }, { height: to + 'px' }], { duration: 200, easing: 'cubic-bezier(.32, .03, .22, 1)' });
  }
  function drawReview(editing, pick) {
    const said = review.said, h = box.offsetHeight;
    box.innerHTML = `<header><i></i>${editing ? 'What did you say?' : 'Is this right?'}${editing ? '' : `<button class="act" data-r="close" aria-label="Dismiss" title="Keep the phrase and close">${I.x}</button>`}</header>
      ${editing ? `<textarea rows="1" maxlength="200" autocapitalize="off" aria-label="Corrected phrase">${esc(said)}</textarea>`
        : `<div class="said" title="Click a word to fix it">${said.split(' ').map((w, i) => `<span data-w="${i}">${esc(w)}</span>`).join(' ')}</div>`}
      <div class="rbar">${editing ? '<span>Fix any misread words</span><button class="q" data-r="cancel">Cancel</button><button class="p" data-r="save">Looks right</button>'
        : `<button class="q" data-r="discard">Discard</button><span></span><button data-r="edit">Edit</button><button class="p" data-r="yes">${I.check}Yes</button>`}</div>`;
    if (!editing) {
      box.querySelector('.said').onclick = (e) => drawReview(true, e.target.dataset.w === undefined ? undefined : +e.target.dataset.w);
      if (h) grow(h);
      return;
    }
    const input = box.querySelector('textarea');
    const fit = () => { input.style.height = 'auto'; input.style.height = input.scrollHeight + 'px'; };
    fit(); grow(h);
    clearTimeout(reviewT); input.focus({ preventScroll: true });
    const parts = said.split(' ');
    if (pick === undefined) { const wrong = parts.indexOf(review.from[2]); if (wrong >= 0) pick = wrong; }
    if (pick === undefined) input.setSelectionRange(said.length, said.length);
    else {
      const at = parts.slice(0, pick).reduce((sum, w) => sum + w.length + 1, 0);
      input.setSelectionRange(at, at + parts[pick].length);
    }
    input.oninput = () => {
      fit();
      const v = clean(input.value), changed = !same(v, said);
      box.querySelector('.rbar span').textContent = !v ? 'Type what you said' : changed ? 'LipSync will learn from this' : 'Fix any misread words';
      const save = box.querySelector('.p'); save.disabled = !v; save.textContent = changed ? 'Save' : 'Looks right';
    };
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (clean(input.value)) answer('save'); }
      if (e.key === 'Escape') { e.preventDefault(); answer('cancel'); }
    };
  }
  // Split an edit into the separate short spans that changed, as the app does.
  function diff(from, to) {
    const x = from.split(' '), y = to.split(' ');
    const L = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0));
    for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = same(x[i], y[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let a = [], b = [], i = 0, j = 0;
    const flush = () => { if (a.length || b.length) out.push([a.join(' '), b.join(' ')]); a = []; b = []; };
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && same(x[i], y[j])) { flush(); i++; j++; }
      else if (j < y.length && (i === x.length || L[i][j + 1] >= L[i + 1][j])) b.push(y[j++]);
      else a.push(x[i++]);
    }
    flush();
    return out;
  }
  function answer(k) {
    if (!review) return;
    const keyed = box.contains(document.activeElement);
    if (k === 'close') return closeReview();
    if (k === 'edit') return drawReview(true);
    if (k === 'cancel') { drawReview(false); if (keyed) box.querySelector('[data-r="edit"]').focus({ preventScroll: true }); return expire(); }
    const { said, entry, from } = review;
    let msg = 'Got it';
    if (k === 'discard') { history = history.filter((h) => h !== entry); msg = 'Discarded'; }
    if (k === 'save') {
      const v = clean(box.querySelector('textarea').value);
      if (!same(v, said)) {
        const d = diff(said, v);
        learned = [...d, ...learned.filter((l) => !d.some((c) => same(c[0], l[0]) && (c[0] || same(c[1], l[1]))))];
        followUp = null;
        entry.text = expand(v); msg = 'Correction saved';
        followUp = from && recall(from[1]) !== from[1] ? from[1] : null;
      }
    }
    const h = box.offsetHeight;
    clearTimeout(reviewT); review = null; render(); live.textContent = msg;
    box.innerHTML = `<div class="res${k === 'discard' ? ' gone' : ''}">${k === 'discard' ? I.trash : I.check}${msg}</div>`;
    grow(h);
    if (keyed) box.focus({ preventScroll: true });
    reviewT = setTimeout(closeReview, 900);
    // Show right away that the correction stuck.
    if (msg === 'Correction saved' && followUp) followT = setTimeout(() => { if (improve && followUp && section === 'history') start(true); }, 1900);
  }
  box.onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) answer(b.dataset.r); };
  box.onkeydown = (e) => { if (e.key === 'Escape' && !e.defaultPrevented) answer('close'); };

  // Words arrive in small, uneven bursts, like the real draft.
  const BURSTS = [[1, 260], [2, 420], [1, 220], [3, 520], [2, 340]];
  let burst = 0;
  function step() {
    if (shown < words.length) {
      const [count, gap] = BURSTS[burst++ % BURSTS.length];
      const next = words.slice(shown, shown + count).join(' ');
      const w = document.createElement('span'); w.textContent = (shown ? ' ' : '') + next;
      shown = Math.min(words.length, shown + count);
      const d = plate.querySelector('.draft'); if (d) d.append(w);
      tick = setTimeout(step, gap);
    } else if (free) { cap = setTimeout(finish, 400); }
  }
  function nextPhrase() {
    script = null;
    if (improve) {
      if (followUp) { const f = followUp; followUp = null; turn = 0; return f; }
      if (turn++ % 2 === 0) {
        for (let i = 0; i < MISREADS.length; i++) {
          const c = MISREADS[m++ % MISREADS.length];
          if (recall(c[0]) === c[0]) { script = c; return c[0]; }
        }
      }
    }
    return SAY[n++ % SAY.length];
  }
  function start(isFree) {
    if (phase !== 'idle' || !connected) return false;
    stop(); clearTimeout(followT); if (!box.hidden) closeReview();
    words = nextPhrase().split(' '); shown = 0; burst = 0; free = isFree;
    setPhase('reading'); drawPlate();
    tick = setTimeout(step, 220); cap = setTimeout(finish, 7500);
    return true;
  }
  // Let a short phrase play out instead of revealing the rest at once.
  function release() {
    if (phase !== 'reading' || free) return;
    free = true;
    if (shown === words.length) { clearTimeout(cap); cap = setTimeout(finish, 300); }
  }
  function finish() {
    if (phase !== 'reading') return;
    stop(); shown = words.length; setPhase('finishing'); drawPlate();
    fin = setTimeout(() => {
      const said = improve ? recall(words.join(' ')) : words.join(' '), text = expand(said);
      const unsure = improve && script && section === 'history';
      history = [{ text, at: new Date() }, ...history].slice(0, 50);
      setPhase('idle'); drawPlate(!unsure);
      if (unsure) ask(said, history[0], script);
      if (section !== 'shortcuts') render(section === 'history' && !unsure);
      if (!auto) live.textContent = text;
      if (auto) { played++; rest(); }
    }, reduced ? 150 : 650);
  }
  function cancel() { if (phase !== 'reading') return; stop(); setPhase('idle'); drawPlate(); }

  // Two phrases on arrival, then one at a time after a long quiet spell.
  function rest() {
    clearTimeout(autoT);
    if (auto && played < SAY.length) autoT = setTimeout(autoplay, played < 2 ? 3000 : 20000);
  }
  function autoplay() { if (!auto) return; if (visible && !document.hidden && !dlg.open) start(true); else autoT = setTimeout(autoplay, 1500); }
  function takeOver() {
    if (!auto) return;
    auto = false; clearTimeout(autoT);
    if (phase === 'reading') setPhase('reading');
  }
  function begin(isFree) { takeOver(); tried = true; return start(isFree); }
  function reconnect() { connected = true; setPhase('idle'); drawPlate(); render(); }
  // Returns true when the press should go no further.
  function busy() {
    if (auto && phase !== 'idle') return true;
    if (!connected) { reconnect(); return true; }
    if (phase === 'reading') { finish(); return true; }
    return phase !== 'idle';
  }

  // Click to play a whole phrase, or press and hold.
  let pressing = false;
  plate.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || busy()) return;
    if (begin(false)) { pressing = true; plate.setPointerCapture(e.pointerId); }
  });
  const up = () => { if (pressing) { pressing = false; release(); } };
  plate.addEventListener('pointerup', up); plate.addEventListener('pointercancel', up);
  plate.addEventListener('contextmenu', (e) => e.preventDefault());
  plate.addEventListener('click', (e) => { if (e.detail === 0 && !busy()) begin(true); });
  win.addEventListener('pointerdown', (e) => {
    if (auto && played >= 2 && phase === 'idle') rest();
    if (narrow.matches && win.dataset.sidebar === 'open' && e.target.closest('.detail')) { e.stopPropagation(); setSidebar(false); }
  }, true);

  let held = false;
  addEventListener('keydown', (e) => {
    if (dlg.open) return;
    if (shortcut && e.code === 'Space' && e.ctrlKey && e.altKey) { e.preventDefault(); if (!e.repeat && phase === 'idle') held = begin(false); }
    else if (e.key === 'Escape' && phase === 'reading') { takeOver(); held = false; cancel(); }
  });
  addEventListener('keyup', (e) => { if (held && /^(Space|Control|Alt)/.test(e.code)) { held = false; release(); } });
  addEventListener('blur', () => { if (held) { held = false; release(); } });

  /* ---------- Light ---------- */
  const canvas = $('#light'), hero = $('.hero');
  setPhase('idle'); drawPlate(); render();
  if (!params.has('still') && !reduced) { auto = true; autoT = setTimeout(autoplay, 1000); }
  const gl = window.createLight(canvas);
  if (!gl) { canvas.classList.add('no-gl'); return; }

  const s = { uTime: 8, uLive: 0, uIntro: reduced || params.has('still') ? 1 : 0, win: [0, 0, 1, 1], copy: [0, 0, 1, 1] };
  let last = performance.now(), raf = 0, slow = 0;
  function size() {
    const w = hero.clientWidth, h = canvas.clientHeight;
    gl.resize(w, h);
    const h1 = $('h1'), lede = $('.lede'), cta = $('.cta'), meta = $('#meta');
    s.win = [w / 2, stage.offsetTop, stage.offsetWidth / 2, stage.offsetHeight];
    s.copy = [Math.max(h1.offsetWidth, lede.offsetWidth) / 2, h1.offsetTop, meta.offsetTop + meta.offsetHeight, cta.offsetTop + cta.offsetHeight / 2];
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
    if (visible && (!reduced || Math.abs(s.uLive - target) > 0.01)) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(hero);
  new MutationObserver(wake).observe(stage, { attributes: true });
  size(); wake();
})();
