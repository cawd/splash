// Procedural light: a pale wash, or a deep one in dark mode, with a few soft silk folds behind the demo.
// All geometry is in CSS pixels, measured from the top left of the whole field.
// Each canvas shows one part of that field, so the light runs on across panels.

(function () {
  const FRAG = `precision highp float;
uniform vec2 uRes;     // canvas size
uniform float uK;      // device pixels per CSS pixel
uniform vec4 uWin;     // window: center x, top, half width, height
uniform vec4 uCopy;    // copy: half width, top, bottom, button center y
uniform float uTime, uLive, uIntro, uGrain;

const vec3 DEEP  = vec3(0.05,0.05,0.20);
const vec3 IRIS  = vec3(0.45,0.34,1.0);
const vec3 BLUE  = vec3(0.25,0.52,1.0);
const vec3 ICE   = vec3(0.70,0.83,1.0);
const vec3 PEARL = vec3(0.99,0.97,0.99);
const vec3 CORAL = vec3(1.0,0.36,0.20);
const vec3 EMBER = vec3(1.0,0.62,0.40);
const vec3 GROUND= vec3(0.027,0.027,0.075);

float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float sq(float x){ return x*x; }
float glow(vec2 p, vec2 c, vec2 r){ vec2 d=(p-c)/r; return exp(-dot(d,d)); }
float box(vec2 p, vec2 c, vec2 h){ vec2 d=abs(p-c)-h; return length(max(d,0.))+min(max(d.x,d.y),0.); }

const vec2 DIR = vec2(0.5270,-0.8499); // up and to the right

// One fold. Its lit edge passes through o. The body trails off to the left
// and the fold tapers to nothing over len.x below and len.y above o.
// tilt turns the fold off the shared diagonal; heat warms one stretch of its edge.
void silk(inout vec3 col, vec2 p, vec2 o, float tilt, float w, vec2 len, float seed, vec3 a, vec3 b, vec3 hi, float alpha, float soft, vec2 heat){
  vec2 dir = normalize(DIR+vec2(tilt,0.));
  vec2 r = p-o;
  float s = dot(r,dir);
  float n = dot(r,vec2(-dir.y,dir.x));
  float u = s>0. ? s/len.y : -s/len.x;
  if (u>1.) return;
  float env = 1.-smoothstep(0.25,1.,u);
  float t = uTime;
  // Peak speed of the edge is 16*0.5 + 4*0.5 = 10 px per unit of uTime.
  float c = 80.*(sin(s*0.0042+seed)-sin(seed)) + 16.*sin(s*0.006+t*0.5+seed*1.3) + 4.*sin(s*0.011-t*0.5+seed*2.3);
  float tw = 0.5+0.5*sin(s*0.005+t*0.35+seed*1.7);
  float hw = w*(0.55+0.45*tw)*mix(0.35,1.,env);
  float d = (n-c)/hw;              // 0 at the lit edge, -1 at the tail
  if (d>0.6 || d<-1.3) return;
  float aa = max(soft, 1.5/(hw*uK));
  float v = clamp(d+1.,0.,1.);
  float cov = smoothstep(aa*0.5,-aa*0.5,d)*smoothstep(0.,0.75,v);
  float hot = heat.y*exp(-sq((s-heat.x)/110.));
  float warm = hot*smoothstep(0.55,0.9,v);
  b = mix(b,vec3(0.95,0.3,0.55),min(1.,warm*1.6));
  b = mix(b,CORAL,smoothstep(0.35,0.8,warm));
  hi = mix(hi,EMBER,hot);
  vec3 cc = mix(a,b,smoothstep(0.15,0.75,v));
  cc = mix(cc,hi,smoothstep(0.72,1.,v)*(0.5+0.5*tw));
  cc += 0.018*sin(v*13.+s*0.008+seed*3.+sin(s*0.01+v*4.));
  float k = env*alpha;
  col = mix(col,cc,cov*k);
  float rw = max(2.2+soft*60., 1.2/uK);
  float e = (n-c)/rw;
  vec3 rim = exp(-abs(vec3(e-0.5,e,e+0.5)));
  col += rim*mix(hi,vec3(0.9,0.8,1.),0.4*(1.-hot))*k*(0.25+0.6*tw+0.3*hot)*(1.-smoothstep(0.05,0.4,soft))*0.7;
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 p = uPart.xy+vec2(frag.x/uK, uPart.z-frag.y/uK);
  vec2 uv = p/uRes;
  float S = max(uRes.x, uRes.y);
  float t = uTime;
  vec2 cool = vec2(0.);

  vec3 col;
  float k = S/1000.;
  vec2 q = p/k;
  vec2 R = uRes/k;
  if (uDark > .5) {
  // The same light at night.
  col = mix(vec3(.13,.12,.28), vec3(.10,.13,.28), smoothstep(0.,1.,uv.y));
  col = mix(col, vec3(.30,.22,.70), glow(uv, vec2(.92+.02*sin(t*.3), .02), vec2(.55,.45))*.8);
  col = mix(col, vec3(.13,.28,.68), glow(uv, vec2(.02, .95+.02*cos(t*.27)), vec2(.5,.45))*.8);
  col = mix(col, vec3(.66,.28,.32), glow(uv, vec2(.98, 1.02), vec2(.38,.3))*.7);
  vec3 A = col;
  silk(A,q,vec2(R.x*.30,R.y*.95), .25, 420., vec2(500.,900.), 5.6, DEEP, BLUE*.75, mix(BLUE,ICE,.5)*.8, .6,.35,cool);
  silk(A,q,vec2(R.x*.95,R.y*.55), .2, 380., vec2(700.,800.), 2.2, DEEP, IRIS*.75, mix(IRIS,PEARL,.4)*.8, .6,.35,cool);
  col = mix(col, A, .75+.1*uLive);
  } else {
  // A pale wash of the same colors.
  col = mix(vec3(.90,.89,1.), vec3(.84,.89,1.), smoothstep(0.,1.,uv.y));
  col = mix(col, vec3(.70,.64,1.), glow(uv, vec2(.92+.02*sin(t*.3), .02), vec2(.55,.45))*.85);
  col = mix(col, vec3(.56,.70,1.), glow(uv, vec2(.02, .95+.02*cos(t*.27)), vec2(.5,.45))*.8);
  col = mix(col, vec3(1.,.74,.70), glow(uv, vec2(.98, 1.02), vec2(.38,.3))*.8);
  col = mix(col, PEARL, glow(uv, vec2(.45,.5), vec2(.45,.4))*.6);

  vec3 A = col;
  silk(A,q,vec2(R.x*.30,R.y*.95), .25, 420., vec2(500.,900.), 5.6, vec3(.75,.8,1.), mix(BLUE,ICE,.45), PEARL, .55,.35,cool);
  silk(A,q,vec2(R.x*.95,R.y*.55), .2, 380., vec2(700.,800.), 2.2, vec3(.8,.78,1.), mix(IRIS,vec3(.8,.78,1.),.45), PEARL, .6,.35,cool);
  col = mix(col, A, .75+.1*uLive);
  }

  col += (hash(frag)-0.5)*uGrain;
  gl_FragColor = vec4(col,1.);
}
`;

  window.createLight = function (canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return null;
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG.replace('void main(){', 'uniform float uDark;\nuniform vec3 uPart; // left, top and height of this canvas\nvoid main(){')));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    const F = ['uTime', 'uLive', 'uDark'];
    for (const n of ['uRes', 'uPart', 'uK', 'uGrain', ...F]) U[n] = gl.getUniformLocation(pr, n);
    let budget = 1100000, grain = 0.02;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg && /swiftshader|llvmpipe|software/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))) { budget = 260000; grain = 0.012; }
    return {
      degrade() { if (budget <= 90000) return false; budget = Math.max(90000, budget * 0.6); return true; },
      // w and h size the whole field; part is the box this canvas covers.
      resize(w, h, part) {
        const k = Math.min(1.5, Math.max(1, devicePixelRatio), Math.sqrt(budget / (w * h)));
        canvas.width = Math.max(1, Math.round(part.w * k)); canvas.height = Math.max(1, Math.round(part.h * k));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1f(U.uGrain, grain);
        gl.uniform1f(U.uK, canvas.height / part.h);
        gl.uniform2f(U.uRes, w, h);
        gl.uniform3f(U.uPart, part.x, part.y, part.h);
      },
      draw(s) {
        for (const n of F) gl.uniform1f(U[n], s[n]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  };
})();
