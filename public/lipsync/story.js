// The demo: the iPhone reads a phrase and it lands in History on the Mac.
// The Mac window and the iPhone each have a panel, and one field of light runs behind both.
// Every frame is a pure function of time, except that the wave keeps drifting from loop to loop.
// The iPhone screen follows Mobile/src and the landing follows Mac/PhraseLift.swift.

(function () {
  const { exp, min, max, hypot } = Math;
  const $ = (id) => document.getElementById(id);
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const seg = (t, a, d) => clamp((t - a) / d);
  const mix = (a, b, x) => a + (b - a) * x;
  const out = (x) => 1 - (1 - x) ** 3;
  const inout = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const glide = (x) => x * x * x * (x * (6 * x - 15) + 10);
  const span = (t, a, b, i, o = i) => inout(seg(t, a, i)) * (1 - inout(seg(t, b, o)));
  // PhraseLift.motion: timingCurve(0.32, 0.03, 0.22, 1).
  const lift = (x) => {
    const bz = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
    let lo = 0, hi = 1;
    for (let i = 0; i < 18; i++) { const u = (lo + hi) / 2; if (bz(0.32, 0.22, u) < x) lo = u; else hi = u; }
    return bz(0.03, 1, (lo + hi) / 2);
  };

  const PROMPT = 'Add tests for the checkout flow';
  const HISTORY = [
    ['Why is the build failing on main?', '9:32 AM'],
    ['Rename this helper everywhere', '9:14 AM'],
    ['Add a dark mode toggle to settings', '8:57 AM'],
    ['Cache the search results', '8:40 AM'],
    ['Looks good to me, ship it.', '8:21 AM'],
  ];
  // How each word of the prompt is mouthed: [seconds to reach the shape, shape, sideways lean].
  // A number between words is a pause.
  const SPOKEN = [
    [[0.14, 'ae', 0.12], [0.08, 'ae', 0.14], [0.12, 't', 0.1]],
    [[0.08, 't', -0.04], [0.12, 'eh', -0.16], [0.05, 'eh', -0.16], [0.12, 's', -0.12], [0.12, 't', -0.1]],
    [[0.08, 'f'], [0.12, 'oh', 0.1], [0.1, 'r', 0.12]],
    [[0.08, 't', 0.06], [0.1, 'uh', 0.04]],
    0.6,
    [[0.1, 'ch', -0.1], [0.11, 'eh', -0.2], [0.1, 'k', -0.18], [0.13, 'aa', 0.05], [0.06, 'aa', 0.1], [0.13, 'oo', 0.2], [0.08, 't', 0.18]],
    [[0.1, 'f', 0.1], [0.14, 'oh', -0.12], [0.18, 'oo', -0.16]],
  ];
  // Builds the mouth's path. Each word shows as its last sound ends.
  function speak(text, start) {
    const words = text.split(' '), keys = [[0, 'rest']], cues = [];
    let at = start;
    for (const part of SPOKEN) {
      if (typeof part === 'number') { keys.push([at + 0.14, 'part'], [(at += part), 'part']); continue; }
      for (const [d, shape, lean] of part) keys.push([(at += d), shape, lean]);
      cues.push({ w: words[cues.length], at });
    }
    keys.push([at + 0.4, 'rest']);
    return { keys, cues };
  }
  // Each word shows on the iPhone first and reaches the Mac a moment later.
  const LAG = 0.25, LIFT = 0.6;
  const T = { hold: 0.7, release: 4.6, land: 5.3, back: 8.8, end: 10 };
  const speech = speak(PROMPT, T.hold + 0.2);
  speech.keys.splice(1, 0, [T.hold, 'rest'], [T.hold + 0.2, 'part']);
  const draft = speech.cues;

  const el = {};
  for (const n of document.querySelectorAll('#scene [id]')) el[n.id.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = n;
  const stage = $('stage');

  // Skip redundant style writes.
  const seen = new WeakMap();
  const set = (n, k, v) => {
    let m = seen.get(n); if (!m) seen.set(n, (m = {}));
    if (m[k] === v) return; m[k] = v;
    n.style[k] = v;
  };
  const r3 = (x) => Math.round(x * 1000) / 1000;
  const op = (n, v) => { v = r3(clamp(v)); set(n, 'opacity', v); set(n, 'visibility', v ? 'inherit' : 'hidden'); };
  const tf = (n, v) => set(n, 'transform', v);
  const px = (n, k, v) => set(n, k, `${Math.round(v * 100) / 100}px`);
  const fillWords = (n, list) => {
    n.innerHTML = list.map((c, i) => `<span>${i ? ' ' : ''}${c.w}</span>`).join('');
    return [...n.children];
  };
  const count = (list, t) => { let n = 0; while (n < list.length && t >= list[n].at) n++; return n; };

  const caption = fillWords(el.caption, draft);
  el.draft.innerHTML = draft.map((c) => `<span>${c.w}</span>`).join(' ');
  const live = [...el.draft.children];
  el.freshText.textContent = PROMPT;
  el.rows.innerHTML = HISTORY.map(([p, at]) => `<div class="row"><span>${p}</span><time>${at}</time></div>`).join('');

  el.spin.innerHTML = [...Array(8)].map((_, i) => `<path d="M0-6.5v3" stroke-opacity="${0.25 + (0.75 * i) / 7}" transform="rotate(${i * 45})"/>`).join('');
  const bars = [...el.bars.children];

  /* ---------- The iPhone ---------- */
  // iphone-frame.svg is drawn in points around a 402 x 874 screen.
  const PW = 433.88, PH = 905.87;
  el.device.style.width = `${PW}px`; el.device.style.height = `${PH}px`;
  const wave = Swarm.screen(el.wave, 308, 176);
  const lips = Swarm.track(speech.keys, [T.hold, T.release], T.end);
  // The wave keeps drifting across loops, so its clock carries on from one to the next.
  let drift = 0, seenAt = 0;

  const g = el.touchArt.getContext('2d');
  el.touchArt.width = 201; el.touchArt.height = 437;
  g.setTransform(0.5, 0, 0, 0.5, 0, 0);
  const rgba = (c, a) => `rgba(${c.map((v) => Math.round(v * 255))},${r3(a)})`;
  const FIELD = [[0, [0.8, 0.74, 1], 1], [0.22, [0.86, 0.83, 1], 1], [0.45, [0.92, 0.92, 1], 1], [0.68, [0.96, 0.96, 1], 1], [1, [1, 1, 1], 1]];
  const GLINT = [[0, [0.62, 0.82, 1], 1], [0.23, [0.7, 0.87, 1], 0.89], [0.57, [0.78, 0.91, 1], 0.35], [1, [0.78, 0.91, 1], 0]];
  const DARK_FIELD = [[0, [0.21, 0.15, 0.46], 1], [0.22, [0.13, 0.09, 0.3], 1], [0.45, [0.04, 0.06, 0.17], 1], [0.68, [0.02, 0.03, 0.09], 1], [1, [0, 0, 0], 1]];
  const DARK_GLINT = [[0, [0.26, 0.44, 0.79], 1], [0.23, [0.1, 0.36, 0.64], 0.89], [0.57, [0.05, 0.3, 0.61], 0.35], [1, [0.05, 0.3, 0.61], 0]];
  let dark = false;
  function glow(stops, r, a) {
    const grad = g.createRadialGradient(201, 615, 0, 201, 615, r);
    for (const [o, c, al] of stops) grad.addColorStop(o, rgba(c, al));
    g.globalAlpha = a; g.fillStyle = grad; g.fillRect(0, 0, 402, 874);
  }
  function drawTouch(level) {
    g.globalAlpha = 1; g.fillStyle = dark ? '#000' : '#fff'; g.fillRect(0, 0, 402, 874);
    if (level <= 0) return;
    const reach = 0.16 * (1.1 + 0.8 * level), radius = hypot(402, 874) * 1.24 * reach;
    glow(dark ? DARK_FIELD : FIELD, radius, level);
    glow(dark ? DARK_GLINT : GLINT, radius * 0.62, level * (1 - 0.44 * reach));
    glow([...Array(13)].map((_, i) => {
      const u = (i / 12) * 2.4, v = dark ? exp(-u * u * 1.3) * 0.9 * 0.55 : (exp(-u * u * 1.3) * 0.9 + exp(-u * u * 0.3) * 0.3) * 0.7;
      return [i / 12, dark ? [0.42, 0.62, 1] : [0.36, 0.6, 1], i === 12 ? 0 : min(1, v) * min(1, (2.4 - u) / 0.8)];
    }), 46 * 2.4, level);
  }

  /* ---------- Layout ---------- */
  let L = null, still = false, drawn = -1, lit = -1;

  function layout() {
    const vw = stage.clientWidth, vh = stage.clientHeight;
    if (!vw || !vh) return;
    const narrow = !matchMedia('(min-width: 1000px)').matches;
    const hw = el.hand.clientWidth, hh = el.hand.clientHeight, mw = el.mac.clientWidth, mh = el.mac.clientHeight;
    // Keep the iPhone clear of the step picker, and of the pause button that touch screens always show.
    const foot = still ? 44 : matchMedia('(hover: none)').matches ? 34 : 0;
    const ph = narrow ? min(hh - 56 - foot, ((hw - 48) * PH) / PW) : min(hh * 0.74, ((hw * 0.84) * PH) / PW);
    const P = ph / PH;
    tf(el.device, `translate(${((hw - PW * P) / 2).toFixed(1)}px, ${(narrow ? 28 : (hh - ph) / 2).toFixed(1)}px) scale(${P.toFixed(4)})`);
    let k, x, y, w, h, bleed = 0;
    if (narrow) {
      x = 20; y = 24; w = min(mw - 40, 560); x = (mw - w) / 2; h = mh - 48;
      k = clamp(min(w / 330, h / 290), 0.8, 1.3);
    } else {
      // The window lines up with the iPhone and runs off the edge of its panel.
      x = clamp(mw * 0.1, 36, 96); y = (mh - ph) / 2; h = ph;
      k = clamp(min((mw - x) / 440, h / 440), 1, 1.7);
      bleed = 60; w = mw - x + bleed * k;
    }
    el.win.style.setProperty('--bleed', `${bleed}px`);
    px(el.win, 'width', w / k); px(el.win, 'height', h / k);
    tf(el.win, `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${k.toFixed(4)})`);
    // Show only the rows that fit, leaving one free for the new phrase.
    const fit = Math.floor((h / k - 42 - 96 - 8) / 44) - 1;
    [...el.rows.children].forEach((n, i) => { n.hidden = i >= fit; });
    wave.resize(P);
    L = { rh: 44, drop: 96 };
    drawn = -1; lit = -1;
    $('scene').classList.add('ready');
  }

  function render(t) {
    if (!L) return;

    // iPhone
    const held = inout(seg(t, T.hold, 0.2)) * (1 - inout(seg(t, T.release, 0.2)));
    const done = inout(seg(t, T.release, 0.2)) * (1 - inout(seg(t, T.land, 0.2)));
    op(el.gHold, held); op(el.gDone, done); op(el.gIdle, 1 - held - done);
    const n = t < T.land + 0.3 ? count(draft, t) : 0;
    caption.forEach((s, i) => set(s, 'display', i < n ? '' : 'none'));
    op(el.caption, out(seg(t, draft[0].at, 0.16)) * (1 - out(seg(t, T.land, 0.16))));
    const level = r3(still ? (t < T.release ? 1 : 0) : out(seg(t, T.hold, 0.45)) * (1 - inout(seg(t, T.release, 0.4))));
    if (level !== lit) { lit = level; drawTouch(level); }
    if (t < seenAt - T.end / 2) drift += lips.span;
    seenAt = t;
    const tick = still ? (t < T.release ? -2 : -3) : t;
    if (tick !== drawn && (drawn < 0 || tick < drawn || tick - drawn > wave.step)) {
      drawn = tick;
      wave.draw(still ? Swarm.frozen(t < T.release ? 0.5 : 0) : lips.state(t, drift), dark);
    }

    // Mac: the draft fills the status box, then drops into History.
    const landed = t >= T.land;
    const p = !landed ? 0 : still ? 1 : lift(seg(t, T.land, LIFT));
    const on = still ? (landed ? 0 : 1) : seg(t, T.hold + 0.05, 0.15);
    const active = landed ? 0 : on;
    op(el.live, active);
    op(el.fillOn, landed ? (still ? 0 : 1 - inout(seg(t, T.land + 0.15, 0.4))) : on);
    op(el.idle, landed ? (still ? 1 : out(seg(t, T.land + 0.3, 0.35))) : 1 - on);
    op(el.fill, landed ? 1 : 1 - on);
    const m = count(draft, t - LAG);
    op(el.hint, m ? 0 : 1);
    draft.forEach((c, i) => op(live[i], still ? 1 : out(seg(t, c.at + LAG, 0.18))));
    const dec = still ? 0 : seg(t, T.release + 0.1, 0.15);
    op(el.bars, 1 - dec); op(el.spin, dec);
    const lv = still ? 0.6 : lips.activity(t - 0.1), o = still ? 0.5 : min(1, 1.4 * lips.opening(t - 0.1));
    [4 + 3 * lv, 8 + 5 * lv, 12 + 5 * o, 7 + 3 * o + 4 * lv, 4 + 2 * lv].forEach((v, i) => px(bars[i], 'height', v));
    if (dec > 0 && !landed) tf(el.spin, `rotate(${Math.floor(t * 12) * 45}deg)`);

    const gone = still ? 0 : inout(seg(t, T.back, 0.5));
    const back = still ? 0 : glide(seg(t, T.back + 0.2, 0.8));
    op(el.fresh, landed ? 1 - gone : 0);
    tf(el.fresh, `translateY(${r3(-L.drop * (1 - p))}px)`);
    op(el.carry, still ? 0 : 1 - inout(seg(t, T.land + 0.6, 1.1)));
    px(el.carry, 'height', mix(84, 42, min(1, p * 1.6)));
    op(el.freshTime, seg(p, 0.8, 0.2));
    tf(el.rows, `translateY(${r3(L.rh * p * (1 - back))}px)`);
  }
  const speaking = (t) => span(t, T.hold, T.release, 0.6, 1);

  window.Story = {
    T, render, speaking, layout,
    still(on) { still = on; },
    dark(on) { dark = on; drawn = -1; lit = -1; },
    frames: [T.release - 0.05, T.land + 1.5],
  };
})();
