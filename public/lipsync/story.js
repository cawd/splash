// The demo: a first phrase in LipSync, then a prompt in an agent app.
// Every frame is a pure function of time, so the loop can pause or jump.
// Sizes and motion follow Mac/FirstUse*.swift, StatusBox*.swift and IndicatorPresence.swift.

(function () {
  const { sin, cos, exp, abs, min, max, hypot, PI } = Math;
  const $ = (id) => document.getElementById(id);
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const seg = (t, a, d) => clamp((t - a) / d);
  const mix = (a, b, x) => a + (b - a) * x;
  const out = (x) => 1 - (1 - x) ** 3;
  const inout = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const glide = (x) => x * x * x * (x * (6 * x - 15) + 10);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const span = (t, a, b, i, o = i) => inout(seg(t, a, i)) * (1 - inout(seg(t, b, o)));
  // Step response of a SwiftUI-style spring.
  const spring = (s, response, damping) => {
    if (s <= 0) return 0;
    const w = (2 * PI) / response;
    if (damping >= 1) return 1 - (1 + w * s) * exp(-w * s);
    const d = w * Math.sqrt(1 - damping * damping);
    return 1 - exp(-damping * w * s) * (cos(d * s) + ((damping * w) / d) * sin(d * s));
  };

  const FIRST = 'add a dark mode toggle';
  const PROMPT = 'add tests for the checkout flow';
  // Words arrive in small, uneven bursts that fill the given span.
  const cues = (text, start, length) => {
    let at = 0;
    const list = text.split(' ').map((w, i) => { const c = { w, at }; at += 0.6 + 0.5 * abs(sin(i * 2.4 + 1)) + w.length * 0.05; return c; });
    const k = length / list.at(-1).at;
    return list.map((c) => ({ w: c.w, at: start + c.at * k }));
  };
  const FOLD = 0.8;
  const T = { hold: 0.9, release: 2.6, won: 2.95, fold: 4.1, pill: 4.95, stop: 7.5, hide: 7.75, back: 9.2, end: 10 };
  const first = cues(FIRST, T.hold + 0.4, 1.05);
  const prompt = cues(PROMPT, T.pill + 0.35, 1.95);

  const el = {};
  for (const n of document.querySelectorAll('#scene [id]')) el[n.id.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = n;
  const stage = $('stage');

  // Skip redundant style writes.
  const seen = new WeakMap();
  const set = (n, k, v) => {
    let m = seen.get(n); if (!m) seen.set(n, (m = {}));
    if (m[k] === v) return; m[k] = v;
    if (k[0] === '-') n.style.setProperty(k, v); else n.style[k] = v;
  };
  const r3 = (x) => Math.round(x * 1000) / 1000;
  const op = (n, v) => { v = r3(clamp(v)); set(n, 'opacity', v); set(n, 'visibility', v ? 'inherit' : 'hidden'); };
  const tf = (n, v) => set(n, 'transform', v);
  const px = (n, k, v) => set(n, k, `${Math.round(v * 100) / 100}px`);

  /* ---------- Static art ---------- */
  const DOTS = '172,512,26.1,75b3ff 240,425,24.4,4ccbff 240,490,27.8,7fe4ff 240,554,24.4,52eaff 308,402,14.9,22dfff 308,473,25.5,6ceaff 308,545,29.1,abeeff 308,616,25.5,ace6ff 308,687,14.9,95c0ff 376,455,15.4,64e2ff 376,529,26.3,afe5ff 376,602,30,bfd2ff 376,676,26.3,9c9bff 376,749,15.4,7a64ff 444,445,15.7,97c8ff 444,519,26.8,9fa7ff 444,592,30.6,b3a8ff 444,665,26.8,9679ff 444,738,15.7,9460fb 512,367,15.8,7c72ff 512,440,27,967fff 512,512,30.7,b398ff 512,584,27,cd9df8 512,657,15.8,ffb4e6 580,286,15.7,7a51ff 580,359,26.8,b68bfb 580,432,30.6,f0c9f7 580,505,26.8,ffb7c9 580,579,15.7,ff8466 648,275,15.4,da99f2 648,348,26.3,ffbedb 648,422,30,ffc0ba 648,495,26.3,fd9471 648,569,15.4,da739c 716,337,14.9,ff8871 716,408,25.5,fb9376 716,479,29.1,edafbf 716,551,25.5,d28fd8 716,622,14.9,aa70ff 784,470,24.4,c18eff 784,534,27.8,c5aeff 784,599,24.4,9d93ff 852,512,26.1,8cb6ff';
  const deep = (hex) => [0, 2, 4].map((i) => Math.round(255 * 0.92 * (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.6));
  document.querySelector('.dots').innerHTML = DOTS.split(' ').map((d) => { const [x, y, r, c] = d.split(','); return `<circle cx="${x}" cy="${y}" r="${r}" fill="rgb(${deep(c)})"/>`; }).join('');
  el.spin.innerHTML = [...Array(8)].map((_, i) => `<path d="M0-6.5v3" stroke-opacity="${0.25 + (0.75 * i) / 7}" transform="rotate(${i * 45})"/>`).join('');
  const bars = [...el.bars.children];

  const fillWords = (n, list) => {
    n.innerHTML = list.map((c, i) => `<span>${i ? ' ' : ''}${c.w}</span>`).join('');
    return [...n.children];
  };
  const draft = fillWords(el.draft, first), typed = fillWords(el.typed, prompt);
  const pill = Swarm.add(el.pill.querySelector('canvas'));

  const ICON = {
    ctrl: '<svg viewBox="0 0 16 16"><path d="m3.5 10 4.5-5 4.5 5"/></svg>',
    opt: '<svg viewBox="0 0 16 16"><path d="M2 4.5h3.8l4.4 7H14M10.5 4.5H14"/></svg>',
    cmd: '<svg viewBox="0 0 16 16"><path d="M6 6h4v4H6zM6 6V4.3A1.7 1.7 0 1 0 4.3 6zm4 0h1.7A1.7 1.7 0 1 0 10 4.3zm0 4v1.7a1.7 1.7 0 1 0 1.7-1.7zM6 10H4.3A1.7 1.7 0 1 0 6 11.7z"/></svg>',
  };
  const chars = (s) => [...s].map((c) => [c, 1]);
  const ROWS = [
    chars('`1234567890'), [['', 1.5], ...chars('QWERTYUIO')], [['', 1.75], ...chars('ASDFGHJKL')],
    [['', 2.25], ...chars('ZXCVBNM,')], [['fn', 1], ['control', 1], ['option', 1], [ICON.cmd, 1.25], ['space', 5]],
  ];
  let keys = [];
  // KeyboardMap.framing and KeyboardArt for ⌃⌥Space.
  function keyboard(w, h) {
    const margin = min(28, max(14, h * 0.1)), side = min(26, max(12, w * 0.08));
    const fx = 1, fw = 4.95, mid = fx + fw / 2;
    const u = max(8, min(min(60, max(30, min(w / 6.6, h / 4.6))), (w - side) / fw));
    const left = max(-side / u, mid - w / u / 2 - side / 2 / u);
    const ox = -left * u, oy = h - margin - 5 * u, gap = max(3, u * 0.11);
    const box = (x, y, k) => `left:${ox + x * u + gap / 2}px;top:${oy + y * u + gap / 2}px;width:${k * u - gap}px;height:${u - gap}px`;
    let board = '', raised = '';
    ROWS.forEach((row, y) => {
      let x = 0;
      for (const [label, k] of row) {
        if (y === 4 && ['control', 'option', 'space'].includes(label)) {
          const face = label === 'space' ? '<em>space</em>' : `${label === 'control' ? ICON.ctrl : ICON.opt}<small>${label}</small>`;
          const lx = ((min(x + k, left + w / u) - x) / 2) * u - gap / 2;
          raised += `<div class="key ${label}" style="${box(x, y, k)};--lx:${lx}px"><span>${face}</span><span>${face}</span></div>`;
        } else board += `<i${label === ICON.cmd ? ' class="mid"' : ''} style="${box(x, y, k)}">${label}</i>`;
        x += k;
      }
    });
    const mask = `radial-gradient(${max(w * 0.62, fw * u * 0.75)}px ${max(h * 0.75, u * 0.8)}px at ${ox + mid * u}px ${oy + 4.5 * u}px,#000 40%,transparent)`;
    el.keys.innerHTML = `<div class="board" style="-webkit-mask-image:${mask};mask-image:${mask}">${board}</div>${raised}`;
    el.keys.style.setProperty('--u', `${u}px`);
    el.keys.classList.toggle('bare', u < 40);
    keys = [...el.keys.querySelectorAll('.key')].map((n) => ({ n, lit: n.lastChild, w: n.offsetWidth, h: n.offsetHeight, u }));
  }

  /* ---------- The iPhone's light and wave ---------- */
  const g = el.touchArt.getContext('2d');
  let scr = null;
  const rgba = (c, a) => `rgba(${c.map((v) => Math.round(v * 255))},${r3(a)})`;
  const FIELD = [[0, [0.8, 0.74, 1], 1], [0.22, [0.86, 0.83, 1], 1], [0.45, [0.92, 0.92, 1], 1], [0.68, [0.96, 0.96, 1], 1], [1, [1, 1, 1], 1]];
  const GLINT = [[0, [0.62, 0.82, 1], 1], [0.23, [0.7, 0.87, 1], 0.89], [0.57, [0.78, 0.91, 1], 0.35], [1, [0.78, 0.91, 1], 0]];
  const mixc = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  function glow(stops, r, a) {
    const grad = g.createRadialGradient(scr.tx, scr.ty, 0, scr.tx, scr.ty, r);
    for (const [o, c, al] of stops) grad.addColorStop(o, rgba(c, al));
    g.globalAlpha = a; g.fillStyle = grad; g.fillRect(0, 0, scr.w, scr.h);
  }
  function drawTouch(time, level) {
    const { w, h, full, wave } = scr;
    g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const strength = 0.45 + 0.55 * level, reach = 0.16 * (1.1 + 0.8 * level), radius = hypot(w, full) * 1.24 * reach;
    glow(FIELD, radius, strength);
    glow(GLINT, radius * 0.62, strength * (1 - 0.44 * reach));
    const peak = 0.6 * (0.35 + 0.65 * level);
    glow([...Array(13)].map((_, i) => {
      const u = (i / 12) * 2.4, v = (exp(-u * u * 1.3) * 0.9 + exp(-u * u * 0.3) * 0.3) * peak;
      return [i / 12, [0.36, 0.6, 1], i === 12 ? 0 : min(1, v) * min(1, (2.4 - u) / 0.8)];
    }), w * (0.1 + 0.05 * level) * 2.4, 1);

    const phase = 1.68 * time + 0.3 * sin(0.9 * time), a = 0.1 + 0.18 * level, k = wave / 3, d = max(0.8, k * 0.035);
    g.lineWidth = d; g.lineCap = 'round'; g.setLineDash([0.01, d * 1.7]);
    for (let row = -9; row <= 9; row++) {
      const v = row / 9, grad = g.createLinearGradient(w / 2 - wave / 2, 0, w / 2 + wave / 2, 0);
      g.beginPath();
      for (let s = 0; s <= 36; s++) {
        const u = s / 36, x = -1.5 + 3 * u;
        const env = exp(-((0.91 * x) ** 2)) * (1 - 0.71 * smooth(1.04, 1.66, abs(x)));
        const crest = 4.1 * x - phase + 2.7 * v, curl = 6.6 * x + 0.79 * phase - 3.8 * v;
        const y = env * ((0.2 + 0.18 * a) * v + (0.068 + 0.345 * a) * sin(crest) + (0.026 + 0.087 * a) * cos(curl));
        g[s ? 'lineTo' : 'moveTo'](w / 2 + x * k, scr.wy + y * k * 1.1);
        if (s % 3) continue;
        const weight = (1 - smooth(0.6, 1.45, abs(x))) * (1 - 0.85 * smooth(0.4, 1.1, abs(v)));
        const focus = (0.52 + 0.48 * cos(3.2 * x - 1.87 * v - 0.95 * phase)) * 0.51 + (0.5 + 0.5 * cos(crest)) * 0.49;
        let c = mixc([0.5, 0.4, 1], [0.3, 0.55, 1], 0.5 + 0.5 * sin(1.7 * x - 2.7 * v - 0.83 * phase));
        c = mixc(c, [0.95, 0.45, 0.7], smooth(0.87, 1, 0.5 + 0.5 * sin(2.5 * x + 2.8 * v + 0.52 * phase)));
        c = mixc(c, [0.42, 0.4, 0.95], 0.85 * smooth(0.54, 1, focus));
        grad.addColorStop(u, rgba(c, min(1, (0.3 + 0.6 * focus) * weight * 1.15)));
      }
      g.strokeStyle = grad; g.lineDashOffset = time * 6 * cos(2.45 * v) + row; g.stroke();
    }
    g.setLineDash([]);
  }

  /* ---------- Layout ---------- */
  let L = null;
  function layout() {
    const vw = stage.clientWidth, vh = stage.clientHeight;
    if (!vw || !vh) return;
    const narrow = vw < 600;
    const W = narrow ? 300 : 540, H = narrow ? 290 : 296, cap = 78, cards = narrow ? 1 : 2;
    const cw = (W - 12 * (cards - 1)) / cards, sh = H - cap;
    const winW = W + 28, winH = 38 + 96 + H + 14;
    L = { vw, vh, narrow, W, H, winW, winH, onPhone: narrow };

    el.macCard.hidden = narrow;
    px(el.win, 'width', winW); px(el.win, 'height', winH - 38); px(el.shell, 'width', winW);
    px(el.cards, 'height', H);
    set(el.win, '--lead', narrow ? '72px' : '104px');
    set(el.win, '--pad', narrow ? '12px' : '16px');
    px(el.badge, 'left', W / 2); px(el.badge, 'top', 96 + sh / 2);
    if (!narrow) keyboard(cw, sh);

    const top = max(12, sh * 0.12), pw = min(190, max(60, min(cw * 0.62, (sh - top) / 1.5)));
    el.phone.style.setProperty('--w', `${pw}px`); px(el.phone, 'top', top);
    const gw = pw * 0.916, vis = sh - top - pw * 0.042, k = 3;
    scr = { w: gw, h: vis, full: gw / 0.46, tx: gw / 2, ty: vis * 0.7, wave: gw * 0.7, wy: max(pw * 0.42, vis * 0.36) };
    el.touchArt.width = Math.round(gw * k); el.touchArt.height = Math.round(vis * k);
    el.touchArt.style.height = `${vis}px`;
    g.setTransform(k, 0, 0, k, 0, 0);

    // The agent app shares the window's width and folds to a shorter height.
    const ah = narrow ? 340 : 320;
    L.ah = ah;
    px(el.agent, 'width', winW); px(el.agent, 'height', ah - 38);
    typed.forEach((s) => (s.style.display = ''));
    const field = el.typed.parentNode; field.style.minHeight = '';
    field.style.minHeight = `${field.offsetHeight}px`;
    shown = -1;
    L.top = (winH - ah) / 2;
    el.pill.firstChild.style.transform = `translate(-50%,-50%) rotate(${narrow ? 0 : -90}deg)`;

    // One fixed view. The pill keeps to the stage's right edge, or its bottom edge on narrow screens.
    const pad = narrow ? 18 : clamp(vw * 0.05, 24, 64), edge = 10, room = narrow ? 36 : 48;
    // On narrow screens the step picker needs its full height clear of the pill.
    const foot = still ? (narrow ? 56 : 36) : narrow && matchMedia('(hover: none)').matches ? 36 : 0;
    const side = edge + 32 + room;
    const below = narrow ? max(0, L.top + ah + side - winH) : 0;
    const s = narrow ? min(1.6, (vw - 2 * pad) / winW, (vh - pad - foot) / (winH + below))
      : min(2.3, vw / (winW + 2 * side), (vh - 2 * pad - foot) / winH);
    const x = vw / 2 - (winW / 2) * s, y = (vh - foot) / 2 - ((winH + below) / 2) * s;
    L.p = narrow ? { x: winW / 2, y: (vh - foot - y) / s - edge - 16, flat: true } : { x: (vw - x) / s - edge - 16, y: winH / 2, flat: false };
    tf(el.cam, `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${s.toFixed(4)})`);
    drawn = -1;
    el.cam.classList.add('ready');
  }
  let shown = -1, drawn = -1;
  function render(t) {
    if (!L) return;
    const back = t >= T.back;
    const m = still ? (t >= T.fold ? 1 : 0) : back ? 1 - glide(seg(t, T.back, FOLD)) : glide(seg(t, T.fold, FOLD));
    // The window folds to its new height while the agent app slides up and covers LipSync.
    const h = mix(L.winH, L.ah, m), edge = (h - 38) * (1 - m);
    px(el.shell, 'height', h);
    tf(el.shell, `translateY(${r3(L.top * m)}px)`);
    op(el.win, m < 1 ? 1 : 0);
    op(el.agent, m > 0 ? 1 : 0);
    tf(el.win, `translateY(${r3((L.winH - 38 - edge) * 0.35)}px)`);
    set(el.agent, '--seam', m > 0 && m < 1 ? 0.1 : 0);
    set(el.shell, '--seam', r3(0.08 * m));
    op(el.conn, 1 - smooth(0, 0.5, m)); op(el.title, smooth(0.5, 1, m));
    tf(el.agent, `translateY(${r3(edge)}px)`);
    if (m < 1) firstUse(back ? 0 : t, t);
    if (m > 0) agent(t); else op(el.pill, 0);
  }
  const speaking = (t) => max(span(t, T.hold, T.release, 0.6, 1), span(t, T.pill, T.stop, 0.6, 1));

  function firstUse(t, clock) {
    const on = out(seg(t, T.hold, 0.3)), won = out(seg(t, T.won, 0.3));
    const reading = on * (1 - won);

    // Status box
    op(el.fill, 1 - inout(seg(t, T.hold, 0.25)));
    op(el.fillOn, inout(seg(t, T.hold, 0.25)));
    op(el.invite, 1 - seg(t, T.hold, 0.12));
    op(el.live, out(seg(t, T.hold + 0.08, 0.22)));
    op(el.hinting, 1 - seg(t, first[0].at, 0.1));
    first.forEach((c, i) => op(draft[i], out(seg(t, c.at, 0.14))));
    const dec = inout(seg(t, T.release, 0.2));
    op(el.bars, 1 - dec);
    op(el.spin, dec * (1 - inout(seg(t, T.won, 0.2))));
    if (t > T.hold && t < T.release + 0.2) {
      const lv = still ? 0.6 : 0.5 + 0.5 * sin(t * 9) * sin(t * 3.1), o = still ? 0.5 : 0.5 + 0.5 * sin(t * 11 + 1) * sin(t * 2.3);
      [4 + 3 * lv, 8 + 5 * lv, 12 + 5 * o, 7 + 3 * o + 4 * lv, 4 + 2 * lv].forEach((b, i) => px(bars[i], 'height', b));
    }
    if (t > T.release && t < T.won + 0.2) tf(el.spin, `rotate(${Math.floor(t * 12) * 45}deg)`);

    // Cards
    op(el.cards, mix(1, L.narrow || still ? 0.2 : 0.45, won));
    set(el.cards, 'filter', won > 0 && !still ? `blur(${r3(5 * won)}px)` : 'none');
    const [held, other] = L.onPhone ? [el.phoneCard, null] : [el.macCard, el.phoneCard];
    // Reset what the other layout left on the iPhone card.
    op(el.phoneCard, other ? mix(1, 0.4, reading) : 1);
    if (other) set(other, '--lit', 0);
    set(held, '--lit', r3(reading));
    const choice = 1 - out(seg(t, T.hold, 0.15));
    // Badges stay opaque and shrink away, so the cards never show through them.
    op(el.or, !L.narrow && choice > 0.02 ? 1 : 0);
    tf(el.or, `scale(${r3(choice)})`);

    op(el.won, t > T.won ? 1 : 0);
    tf(el.won.firstChild, `scale(${r3(still ? 1 : max(0, spring(t - T.won, 0.4, 0.68)))})`);
    set(el.tick, 'strokeDashoffset', still ? 0 : r3(1 - out(seg(t, T.won + 0.12, 0.35))));
    const lab = still ? 1 : out(seg(t, T.won + 0.15, 0.3));
    op(el.wonLabel, lab); tf(el.wonLabel, `translateY(${r3((1 - lab) * 6)}px)`);

    keys.forEach((k, i) => {
      if (L.narrow) return;
      const d = clamp(spring(t - T.hold, 0.16, 0.9) - spring(t - T.release, 0.3, 0.8), -0.05, 1);
      const inset = still ? 0 : max(1.5, k.u * 0.05) * d;
      tf(k.n, `translateY(${r3(still ? 0 : max(1, k.u * 0.03) * d)}px) scale(${r3(1 - inset / k.w)},${r3(1 - inset / k.h)})`);
      set(k.lit, 'opacity', r3(clamp(d)));
    });
    const level = L.onPhone ? span(t, T.hold, T.release, 0.4, 0.5) : 0;
    const tick = still ? 0 : Math.floor(clock * 30);
    if (tick !== drawn || still) { drawn = tick; drawTouch(still ? 2 : 2 + clock * 0.7, level); }
  }

  function agent(t) {
    op(el.ring, still ? 1 : out(seg(t, T.fold + FOLD - 0.1, 0.2)));
    let n = 0; while (n < prompt.length && t >= prompt[n].at) n++;
    if (n !== shown) { shown = n; typed.forEach((s, i) => (s.style.display = i < n ? '' : 'none')); }
    op(el.ghost, n ? 0 : 1);
    op(el.send, mix(0.2, 1, out(seg(t, prompt[0].at, 0.2))));
    const since = t - (n ? prompt[n - 1].at : T.fold + FOLD);
    op(el.caret, t >= T.fold + FOLD - 0.1 && (still || since % 1.06 < 0.56) ? 1 : 0);

    // The pill slides out of its edge and unfolds along it.
    const o = still ? 1 : max(0, spring(t - T.pill, 0.42, 0.78) - spring(t - T.hide, 0.3, 1));
    const a = still ? 1 : seg(t, T.pill, 0.15) * (1 - seg(t, T.hide + 0.1, 0.2));
    op(el.pill, a);
    if (a > 0) {
      const thick = mix(14, 32, o), long = mix(30, 98, o), slide = (1 - o) * 14;
      const [w, h] = L.p.flat ? [long, thick] : [thick, long];
      px(el.pill, 'width', w); px(el.pill, 'height', h);
      tf(el.pill, `translate(${r3(L.p.x - w / 2 + (L.p.flat ? 0 : slide))}px,${r3(L.p.y - h / 2 + (L.p.flat ? slide : 0))}px)`);
      op(el.pill.firstChild, clamp(o * 1.4 - 0.3));
      pill.draw(still ? 1.3 : t - T.pill, still ? 1 : 1 - inout(seg(t, T.stop, 0.3)));
    }
  }

  let still = false;
  window.Story = {
    T, render, speaking, layout,
    still(on) { still = on; },
    frames: [T.release - 0.05, T.stop - 0.05],
  };
})();
