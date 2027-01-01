// Procedural light: a few silk folds on one diagonal behind the demo.
// All geometry is in CSS pixels, measured from the top left of the canvas.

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
  vec2 p = vec2(frag.x/uK, uRes.y-frag.y/uK);
  float cx=uWin.x, top=uWin.y, hw=uWin.z, H=uWin.w, bot=top+H;
  float L=cx-hw, R=cx+hw;
  float room = L;                                   // space beside the window
  float wide = smoothstep(60.,120.,room);
  float m = clamp(room,170.,420.);
  vec2 cool = vec2(0.);

  vec3 col = GROUND;
  col = mix(col, DEEP*1.6, glow(p,vec2(cx,top+H*0.35),vec2(hw+m*1.2,H*1.1)));
  col = mix(col, IRIS*0.75, glow(p,vec2(cx+hw*0.4,top+mix(140.,40.,wide)),vec2(hw*1.15,230.))*0.75);
  col = mix(col, BLUE*0.6, glow(p,vec2(L-40.,top+H*0.5),vec2(280.,280.))*0.55);
  float by = uCopy.w;

  vec3 A = col, B = col;
  if (wide>0.) {
    // Desktop composition, anchored to the window edges.
    float up = 680., dn = 460.;
    silk(A,p,vec2(R+m*0.85,top-40.), 0.16, m*1.0, vec2(dn*1.3,up), 1.2, DEEP,IRIS*0.7,BLUE, 0.9,0.45,cool);
    silk(A,p,vec2(L-m*0.62,top+H*0.4), -0.14, m*0.8, vec2(dn,up*0.85), 4.4, DEEP,IRIS*0.75,BLUE*0.95, 0.9,0.35,cool);
    silk(A,p,vec2(L-min(90.,room*0.3),top+H*0.45), -0.1, m*0.75, vec2(dn,300.), 5.6, IRIS*0.4,BLUE,ICE, 0.95,0.04,cool);
    silk(A,p,vec2(R+min(m*0.36,room*0.45),top+H*0.4), 0.06, m*0.8, vec2(dn*1.1,up), 2.2, IRIS*0.4,mix(IRIS,BLUE,0.55),ICE, 0.95,0.04,vec2(-90.,1.));
    silk(A,p,vec2(R+m*0.72,top+H*0.7), -0.15, 140., vec2(280.,440.), 4.0, IRIS*0.4,mix(IRIS,BLUE,0.3),mix(ICE,IRIS,0.35), 0.8,0.08,cool);
  }
  if (wide<1.) {
    // Narrow composition: one fold beside the button, one below the window.
    silk(B,p,vec2(R+60.,top+H*0.5), 0.1, 220., vec2(380.,460.), 1.0, DEEP,IRIS*0.7,BLUE, 0.85,0.5,cool);
    silk(B,p,vec2(L+120.,top+H*0.6), -0.1, 200., vec2(380.,380.), 4.2, DEEP,IRIS*0.6,BLUE*0.9, 0.8,0.5,cool);
    silk(B,p,vec2(cx+max(204.,hw*0.8),by+5.), -0.3, 100., vec2(320.,190.), 1.57, IRIS*0.4,mix(IRIS,BLUE,0.55),ICE, 0.95,0.05,cool);
    silk(B,p,vec2(cx-hw*0.3,top+60.), 0.1, 150., vec2(220.,110.), 0.5, IRIS*0.4,BLUE,ICE, 0.85,0.07,cool);
    silk(B,p,vec2(cx+hw*0.55,bot+14.), 0.5, 170., vec2(200.,260.), 1.57, IRIS*0.4,BLUE,ICE, 0.9,0.08,vec2(0.,1.));
  }
  col = mix(B,A,wide);

  // A gentle lift near the window while reading.
  float dw = box(p,vec2(cx,top+H*0.5),vec2(hw,H*0.5));
  col *= 1.+0.07*uLive*exp(-max(dw,0.)/260.);

  // Keep the copy on calm ground with soft elliptical falloffs.
  float dc = box(p,vec2(cx,(uCopy.y+uCopy.z)*0.5-20.),vec2(uCopy.x*0.8,(uCopy.z-uCopy.y)*0.5));
  float calm = smoothstep(0.,260.,dc);
  vec2 mc = vec2(cx,uCopy.z-10.);
  float meta = smoothstep(0.15,0.75,glow(p,mc,vec2(240.,mix(60.,70.,wide))));
  float above = smoothstep(by-170.,by+20.,p.y);
  float keep = mix(mix(0.1,1.,above)*mix(1.,0.5,meta), mix(0.15,1.,calm)*mix(1.,0.2,meta), wide);

  // Long fade out below the window.
  float down = 1.-smoothstep(bot-mix(10.,150.,wide), min(uRes.y-8.,bot+mix(70.,400.,wide)), p.y);
  down = mix(down, down*down, 0.6);
  float navFade = smoothstep(20.,190.,p.y);
  float sides = 1.-smoothstep(hw+m*0.9,hw+m*1.9,abs(p.x-cx));
  col = mix(GROUND,col,keep*down*mix(0.2,1.,navFade)*sides*uIntro);
  col = col/(1.+max(col-0.92,0.)*0.8);
  col += (hash(frag)-0.5)*uGrain*smoothstep(0.,0.1,down);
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
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    const F = ['uTime', 'uLive', 'uIntro'];
    for (const n of ['uRes', 'uK', 'uWin', 'uCopy', 'uGrain', ...F]) U[n] = gl.getUniformLocation(pr, n);
    let budget = 1100000, grain = 0.02;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg && /swiftshader|llvmpipe|software/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))) { budget = 260000; grain = 0.012; }
    return {
      degrade() { if (budget <= 90000) return false; budget = Math.max(90000, budget * 0.6); return true; },
      resize(w, h) {
        const k = Math.min(1.5, Math.max(1, devicePixelRatio), Math.sqrt(budget / (w * h)));
        canvas.width = Math.max(1, Math.round(w * k)); canvas.height = Math.max(1, Math.round(h * k));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1f(U.uGrain, grain);
        gl.uniform1f(U.uK, canvas.height / h);
        gl.uniform2f(U.uRes, w, h);
      },
      draw(s) {
        for (const n of F) gl.uniform1f(U[n], s[n]);
        gl.uniform4fv(U.uWin, s.win);
        gl.uniform4fv(U.uCopy, s.copy);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  };
})();
