// The particle wave on the iPhone's reading screen, ported from Phone/SignalSwarm.swift
// and Shared/LipMotion.swift. The demo's iPhone is always connected and tracking a face,
// so only the full-color state is drawn.

(function () {
  const { sin, cos, exp, sqrt, abs, min, max, floor, round, PI } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const follow = (dt, tau) => 1 - exp(-dt / tau);
  const bell = (x) => exp(-x * x);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  // Half the visible field. The app shows 2.59 x 1.295, but particles stay inside this.
  const EX = 2.1, EY = 1.2;
  const HZ = 60, PAST = 20;

  /* ---------- Motion ---------- */

  // Mouth shapes: lip gap in units of 40 mm, rounding, spreading, sideways lean.
  const SHAPES = {
    rest: [0, 0, 0, 0],
    part: [0.13, 0.05, 0.05, 0],
    aa: [0.6, 0.05, 0.25, 0.06],
    ae: [0.55, 0, 0.5, 0.1],
    eh: [0.4, 0, 0.45, -0.04],
    uh: [0.3, 0.08, 0.15, 0],
    oh: [0.4, 0.65, 0, -0.08],
    oo: [0.2, 0.85, 0, 0.05],
    t: [0.14, 0.05, 0.2, 0.12],
    s: [0.12, 0, 0.5, -0.1],
    f: [0.04, 0.15, 0.1, 0.04],
    ch: [0.14, 0.6, 0.05, 0.14],
    k: [0.18, 0.1, 0.2, -0.12],
    r: [0.2, 0.5, 0, 0.08],
  };

  // Runs a script of mouth shapes through the app's motion model and the renderer's
  // smoothing, once, so any moment of the loop can be drawn on its own.
  // keys: [[time, shape, lean?], ...] in order. live: [from, to].
  function track(keys, live, length) {
    const poses = keys.map(([at, name, lean = 0]) => { const [g, r, s, l] = SHAPES[name]; return { at, p: [g, r, s, l + lean] }; });
    const pose = (t) => {
      let i = 1;
      while (i < poses.length && poses[i].at < t) i++;
      if (i === poses.length) return poses[i - 1].p;
      const a = poses[i - 1], b = poses[i], u = 0.5 - 0.5 * cos(PI * clamp((t - a.at) / (b.at - a.at)));
      return a.p.map((v, j) => v + (b.p[j] - v) * u);
    };

    const n = round(length * HZ), dt = 1 / HZ, CAM = 4; // The camera reports about 15 times a second.
    const out = new Float32Array((n + 1) * 5); // clock, activity, live, opening, lateral
    let target = [0, 0, 0], cur = [0, 0, 0, 0], level = 0, clock = 0, prev = pose(0);
    for (let i = 0; i <= n; i++) {
      const t = i * dt;
      if (i && i % CAM === 0) {
        const p = pose(t), gap = CAM * dt;
        // Rounding and spreading move the blend shapes less than the jaw moves the gap.
        const speed = max(0.6 * abs(p[0] - prev[0]), 0.3 * abs(p[1] - prev[1]), 0.3 * abs(p[2] - prev[2])) / gap;
        const lip = clamp((speed - 0.25) / 2);
        const accent = clamp((0.6 * abs(p[3] - prev[3]) / gap - 0.32) / 1.35);
        const goal = lip + (1 - lip) * accent;
        level += (goal - level) * follow(gap, goal > level ? 0.035 : 0.12);
        if (level < 0.005) level = 0;
        target = [level, clamp((0.85 * p[0] - 0.05) / 0.65), clamp(p[3], -1, 1)];
        prev = p;
      }
      if (i) {
        const on = t >= live[0] && t < live[1] ? 1 : 0;
        cur = [cur[0] + (target[0] - cur[0]) * follow(dt, 0.05), cur[1] + (on - cur[1]) * follow(dt, 0.14),
          cur[2] + (target[1] - cur[2]) * follow(dt, 0.075), cur[3] + (target[2] - cur[3]) * follow(dt, 0.075)];
        clock += dt * (0.53 + 0.92 * cur[0]);
      }
      out.set([clock, ...cur], i * 5);
    }
    const past = new Float32Array(PAST);
    const at = (t, c) => {
      const f = clamp(t, 0, length) * HZ, i = min(n - 1, floor(f)), u = f - i;
      return out[i * 5 + c] + (out[i * 5 + 5 + c] - out[i * 5 + c]) * u;
    };
    return {
      span: clock,
      activity: (t) => at(t, 1),
      opening: (t) => at(t, 3),
      // The returned state is reused by the next call.
      state: (t, base) => {
        for (let k = 0; k < PAST; k++) past[k] = t - k / 30 < 0 ? 0 : at(t - k / 30, 1);
        return { clock: base + at(t, 0), a: at(t, 1), live: at(t, 2), open: at(t, 3), side: at(t, 4), past };
      },
    };
  }
  const STILL = new Float32Array(PAST);
  // With reduced motion the app freezes every point and lets speech only brighten it.
  const frozen = (glow) => ({ clock: 0, a: -glow, live: 0, open: 0, side: 0, past: STILL });

  /* ---------- WebGL ---------- */

  const VERT = `#version 300 es
precision highp float;
uniform vec4 state; // clock, activity, live
uniform vec2 pose;  // opening, lateral
uniform float past[20];
uniform float ink, px;
out vec2 offset; out vec3 color; out float radius; out float keep;
const vec2 extent = vec2(${EX.toFixed(3)}, ${EY.toFixed(3)});
float bell(float x) { return exp(-x*x); }
float lag(float s) { float f = clamp(s*30., 0., 18.); int i = int(f); return mix(past[i], past[i+1], fract(f)); }
vec2 hash(vec2 p) { vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
void main() {
  int row = gl_InstanceID/81 - 19;
  float fr = float(row), t = state.x, live = state.z;
  float phase = 1.68*t + 0.3*sin(0.9*t);
  float v = fr/19.;
  float spacing = 0.043 + 0.004*sin(v*3.1);
  float drift = 0.19*t*cos(2.45*v) + 0.074*sin(1.16*t+3.3*v) + 0.16*v;
  float id = float(gl_InstanceID%81) - 40. - floor(drift/spacing + .5);
  float x = (id - 0.5*float(row&1))*spacing + drift;
  float weight = (1. - smoothstep(0.68,1.53,abs(x))) * (1. - 0.94*smoothstep(0.56,1.11,abs(v)));
  if (weight <= 0.) { gl_Position = vec4(2.,2.,0.,1.); return; }
  float envelope = bell(0.91*x) * (1. - 0.71*smoothstep(1.04,1.66,abs(x)));
  float u = 0.5 + 0.5*v;
  float delay = 0.16*abs(x - 0.16 - 0.45*pose.y) + 0.19*u;
  float a = 0.28*max(0.,state.y) + 0.53*lag(delay) + 0.19*lag(delay+0.11);
  float crest = 4.1*x - phase + 2.7*v + 0.32*sin(2.1*x+4.*v-0.57*phase);
  float curl = 6.6*x + 0.79*phase - 3.8*v;
  float y = envelope*((0.185+0.18*a+0.025*live)*v + (0.068+0.345*a)*sin(crest) + (0.026+0.087*a)*cos(curl));
  float center = bell(1.25*x);
  y += center * pose.x * (0.49-0.18*a) * sin(1.57*v);
  y += 0.034 * sin(5.4*x - 0.73*phase) * bell(0.74*x);
  vec2 h = hash(vec2(id, fr) + 64.);
  y += (0.005+0.055*v*v)*sin(t + 6.28*h.x)*envelope;
  float gleam = 0.52 + 0.48*cos(3.2*x-1.87*v-0.95*phase);
  float depth = 0.5 + 0.5*cos(crest + 0.36*sin(curl));
  float focus = gleam*0.51 + depth*0.49;
  float tint = 0.5+0.5*sin(2.5*x+2.8*v+0.52*phase);
  bool paper = ink > .5;
  vec3 violet = paper ? vec3(0.50,0.36,1.) : vec3(0.58,0.43,1.);
  vec3 ice = paper ? vec3(0.12,0.56,1.) : vec3(0.18,0.69,1.);
  vec3 peach = paper ? vec3(1.,0.40,0.40) : vec3(1.,0.38,0.31);
  vec3 light = mix(violet,ice,0.5+0.5*sin(1.7*x-2.7*v-0.83*phase));
  light = mix(light,peach,smoothstep(0.87,1.,tint));
  float hot = smoothstep(0.54,1.,focus);
  light = paper ? 1. - mix(light,vec3(0.36,0.40,0.95),0.6*hot) : mix(light,vec3(0.89,0.985,1.),0.92*hot);
  float w = sqrt(weight);
  float r = (paper ? 0.0035+0.007*focus : 0.004+0.009*focus)*w + 0.0015*h.y*w;
  float intensity = (0.35+0.78*focus)*(0.65+0.43*h.y)*w*(1. + 0.32*pose.x*center);
  // Points smaller than a pixel are drawn wider and dimmer, so they don't shimmer.
  radius = max(r, 0.6*px);
  color = light*intensity;
  keep = r*r/(radius*radius);
  offset = vec2(gl_VertexID&1, gl_VertexID>>1)*vec2(1.,2.) - vec2(.5,1.);
  offset *= vec2(spacing, paper ? 0.035 : 0.065);
  float shift = pose.y * (0.13 + 0.25*center) * (1. - 0.38*v);
  vec2 p = (vec2(x+shift,y) + offset)/extent;
  // Mirrored, as in Mobile/src/components/Artwork.tsx.
  gl_Position = vec4(-p.x, p.y, 0., 1.);
}`;

  const FRAG = `#version 300 es
precision highp float;
uniform float ink, px, store;
in vec2 offset; in vec3 color; in float radius; in float keep;
out vec4 o;
float bell(float x) { return exp(-x*x); }
void main() {
  float d = length(offset), e = max(0.0034, 0.5*px);
  float core = (1. - smoothstep(radius-e, radius+e, d))*keep;
  float scatter = ink > .5 ? 0.04*bell(d*65.) : 0.17*bell(d*65.) + 0.043*bell(offset.y*31.);
  o = vec4(color*(core+scatter)*store, 0.);
}`;

  const QUAD = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;

  const COMPOSE = `#version 300 es
precision highp float;
uniform sampler2D field; uniform vec4 state; uniform float ink, store, boost;
out vec4 o;
void main() {
  vec3 density = texelFetch(field, ivec2(gl_FragCoord.xy), 0).rgb/store*boost;
  float glow = max(0., -state.y);
  if (ink > .5) {
    vec3 d = density*(1.+0.2*state.z+0.5*glow);
    float peak = max(d.r, max(d.g, d.b));
    vec3 c = clamp(d/max(peak,1e-4)*(0.66*(1.-exp(-peak*2.6))), 0., 1.);
    float a = max(c.r, max(c.g, c.b));
    o = vec4(a - c, a);
  } else {
    vec3 c = 1.-exp(-density*(1.6+0.35*state.z+0.87*glow));
    o = vec4(c, max(c.r, max(c.g, c.b)));
  }
}`;

  function gpu(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false, premultipliedAlpha: true });
    if (!gl) return null;
    const program = (vs, fs) => {
      const pr = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
        gl.attachShader(pr, s);
      }
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
      const U = {};
      for (const n of ['state', 'pose', 'past', 'ink', 'px', 'store', 'boost']) U[n] = gl.getUniformLocation(pr, n);
      return { pr, U };
    };
    let parts, comp, tex, fb, store, last = null, lost = false;
    const init = () => {
      parts = program(VERT, FRAG); comp = program(QUAD, COMPOSE);
      if (!parts || !comp) return false;
      tex = gl.createTexture(); fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      gl.clearColor(0, 0, 0, 0);
      gl.blendFunc(gl.ONE, gl.ONE);
      size();
      return true;
    };
    const size = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      const make = (inner, type) => {
        gl.texImage2D(gl.TEXTURE_2D, 0, inner, canvas.width, canvas.height, 0, gl.RGBA, type, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      };
      store = 1;
      const float = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
      // Without float targets, store a quarter of the light to keep headroom.
      if (!float || !make(gl.RGBA16F, gl.HALF_FLOAT)) { store = 0.25; make(gl.RGBA8, gl.UNSIGNED_BYTE); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const draw = (s, dark) => {
      if (lost) return;
      for (const { pr, U } of [parts, comp]) {
        gl.useProgram(pr);
        gl.uniform4f(U.state, s.clock, s.a, s.live, 1);
        gl.uniform1f(U.ink, dark ? 0 : 1);
        gl.uniform1f(U.store, store);
      }
      gl.useProgram(parts.pr);
      gl.uniform2f(parts.U.pose, s.open, s.side);
      gl.uniform1fv(parts.U.past, s.past);
      gl.uniform1f(parts.U.px, (2 * EX) / canvas.width);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 39 * 81);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(comp.pr);
      // The app draws about 177 pixels per unit. Coarser pixels average the points
      // before the curve below, so make up some of the contrast that loses.
      gl.uniform1f(comp.U.boost, clamp(sqrt(177 / (canvas.width / (2 * EX))), 1, 1.6));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    if (!init()) return null;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const slow = !!dbg && /swiftshader|llvmpipe|software/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { lost = !init(); if (last) draw(...last); });
    return { slow, size, draw(s, dark) { last = [{ ...s, past: s.past.slice() }, dark]; draw(s, dark); } };
  }

  /* ---------- Fallback without WebGL 2 ---------- */

  function cpu(canvas) {
    const g = canvas.getContext('2d');
    if (!g) return { slow: true, size() {}, draw() {} };
    const lag = (p, s) => { const f = clamp(s * 30, 0, 18), i = floor(f); return p[i] + (p[i + 1] - p[i]) * (f - i); };
    const bins = [...Array(8)].map(() => []);
    return {
      slow: true,
      size() {},
      draw(s, dark) {
        const W = canvas.width, H = canvas.height, k = W / (2 * EX), t = s.clock;
        const phase = 1.68 * t + 0.3 * sin(0.9 * t);
        for (const b of bins) b.length = 0;
        for (let r = -19; r <= 19; r++) {
          const v = r / 19, sp = 0.043 + 0.004 * sin(v * 3.1);
          const drift = 0.19 * t * cos(2.45 * v) + 0.074 * sin(1.16 * t + 3.3 * v) + 0.16 * v;
          for (let i = -40; i <= 40; i++) {
            const x = (i - round(drift / sp) - 0.5 * (r & 1)) * sp + drift;
            const w = (1 - smooth(0.68, 1.53, abs(x))) * (1 - 0.94 * smooth(0.56, 1.11, abs(v)));
            if (w < 0.05) continue;
            const env = bell(0.91 * x) * (1 - 0.71 * smooth(1.04, 1.66, abs(x)));
            const d = 0.16 * abs(x - 0.16 - 0.45 * s.side) + 0.19 * (0.5 + 0.5 * v);
            const a = 0.28 * max(0, s.a) + 0.53 * lag(s.past, d) + 0.19 * lag(s.past, d + 0.11);
            const crest = 4.1 * x - phase + 2.7 * v + 0.32 * sin(2.1 * x + 4 * v - 0.57 * phase);
            const curl = 6.6 * x + 0.79 * phase - 3.8 * v, c = bell(1.25 * x);
            const y = env * ((0.185 + 0.18 * a + 0.025 * s.live) * v + (0.068 + 0.345 * a) * sin(crest) + (0.026 + 0.087 * a) * cos(curl))
              + c * s.open * (0.49 - 0.18 * a) * sin(1.57 * v) + 0.034 * sin(5.4 * x - 0.73 * phase) * bell(0.74 * x);
            const focus = (0.52 + 0.48 * cos(3.2 * x - 1.87 * v - 0.95 * phase)) * 0.51 + (0.5 + 0.5 * cos(crest + 0.36 * sin(curl))) * 0.49;
            const warm = sin(2.5 * x + 2.8 * v + 0.52 * phase) > 0.85;
            const hue = warm ? 3 : round(1 + sin(1.7 * x - 2.7 * v - 0.83 * phase));
            bins[hue * 2 + (focus > 0.7 ? 1 : 0)].push(W / 2 - (x + s.side * (0.13 + 0.25 * c) * (1 - 0.38 * v)) * k, H / 2 - y * k,
              max(0.6, (0.006 + 0.01 * focus) * sqrt(w) * k));
          }
        }
        g.clearRect(0, 0, W, H);
        g.globalCompositeOperation = dark ? 'lighter' : 'source-over';
        g.globalAlpha = clamp((dark ? 0.8 : 0.55) * (1 + 0.2 * s.live + 0.5 * max(0, -s.a)));
        const cols = dark ? ['#9470ff', '#c4c0ff', '#6190ff', '#b0d4ff', '#2eb0ff', '#b8ecff', '#ff6150', '#ffb0a8']
          : ['#8060ff', '#6c62f4', '#4a78ff', '#5470f4', '#1f8fff', '#3f80f8', '#ff6666', '#c066a0'];
        bins.forEach((b, i) => {
          g.fillStyle = cols[i]; g.beginPath();
          for (let j = 0; j < b.length; j += 3) { g.moveTo(b[j] + b[j + 2], b[j + 1]); g.arc(b[j], b[j + 1], b[j + 2], 0, 2 * PI); }
          g.fill();
        });
      },
    };
  }

  // w and h are the canvas size in points.
  function screen(canvas, w, h) {
    canvas.width = w * 2; canvas.height = h * 2;
    const r = gpu(canvas) || cpu(canvas);
    return {
      // Seconds between frames.
      step: r.slow ? 1 / 30 - 0.004 : 0.012,
      // scale is CSS pixels per point.
      resize(scale) {
        const k = clamp(scale * (devicePixelRatio || 1), 1, r.slow ? 1.5 : 3);
        const W = round(w * k);
        if (W === canvas.width) return;
        canvas.width = W; canvas.height = round(h * k);
        r.size();
      },
      draw: r.draw,
    };
  }

  window.Swarm = { screen, track, frozen };
})();
