window.LX_FIELD = (() => {
  const VERT = `#version 300 es
in vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

  const FRAG = `#version 300 es
precision highp float;
uniform vec2 r;
uniform float t;
uniform float side;
uniform vec3 a0, a1, a2, b0, b1, b2;
out vec4 o;

float hash(vec2 p){
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float lane(vec2 p){
  return p.y + 0.34 * sin(p.x * 0.85 + 0.6) + 0.6 * noise(p * vec2(0.65, 0.5) + 3.0);
}
float height(vec2 p){
  float v = lane(p);
  float h = noise(vec2(p.x * 0.34, v * 2.1)) * 0.62;
  h += noise(vec2(p.x * 0.55 + 9.0, v * 6.5)) * 0.24;
  float wet = 0.35 + noise(p * 1.1 + 20.0);
  h += (noise(vec2(p.x * 0.8, v * 34.0)) * 0.085 + noise(vec2(p.x * 1.5 + 4.0, v * 84.0)) * 0.036) * wet;
  return h;
}
vec3 tint(vec3 deep, vec3 mid, vec3 lite, float s){
  return s < 0.6 ? mix(deep, mid, s / 0.6) : mix(mid, lite, (s - 0.6) * 1.1);
}
void main(){
  vec2 p = gl_FragCoord.xy / r.y * 2.1;
  float e = 3.2 / r.y;
  float h = height(p);
  vec2 g = vec2(height(p + vec2(e, 0)) - h, height(p + vec2(0, e)) - h) / e;
  vec3 n = normalize(vec3(-g * 0.19, 1.0));
  vec3 l = normalize(vec3(-0.45, 0.75, 0.62));
  float d = dot(n, l);
  float s = clamp(0.54 + (d - 0.58) * 0.95 + (h - 0.48) * 0.5, 0.0, 1.0);
  float gloss = pow(max(dot(n, normalize(l + vec3(0, 0, 1))), 0.0), 40.0);
  float x = gl_FragCoord.x / r.x;
  x = side > 0.0 ? 1.0 - x : x;
  float v = lane(p);
  float edge = x + noise(vec2(v * 3.0, 1.0)) * 0.22 + noise(vec2(v * 30.0, 7.0)) * 0.09;
  float front = t * 1.42 - 0.06;
  float m = smoothstep(edge - 0.012, edge + 0.012, front);
  vec3 c = mix(tint(a0, a1, a2, s), tint(b0, b1, b2, s), m);
  float ridge = exp(-pow((front - edge - 0.018) / 0.02, 2.0)) * step(0.001, t) * step(t, 0.999);
  c += (mix(a2, b2, m) - c) * (gloss * 0.07 + ridge * 0.45);
  c += (hash(gl_FragCoord.xy) - 0.5) * 0.022;
  o = vec4(c, 1.0);
}`;

  const canvas = document.getElementById('field');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  const colours = new Map();
  let from = null, to = null, next = null, t = 1, raf = 0, last = 0, low = false, budget = 900000, slow = 0, side = 1, u = {}, live = false;

  function read(name) {
    if (colours.has(name)) return colours.get(name);
    const el = document.createElement('i');
    el.dataset.pigment = name;
    document.body.append(el);
    const css = getComputedStyle(el);
    const rgb = key => {
      const hex = css.getPropertyValue(key).trim();
      return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    };
    const value = [rgb('--p-deep'), rgb('--p'), rgb('--p-lite')];
    el.remove();
    colours.set(name, value);
    return value;
  }

  function build() {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    for (const key of ['r', 't', 'side', 'a0', 'a1', 'a2', 'b0', 'b1', 'b2']) u[key] = gl.getUniformLocation(program, key);
    return true;
  }

  function resize() {
    if (!live) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = innerWidth * dpr, h = innerHeight * dpr;
    const k = Math.min(1, Math.sqrt(budget / (w * h)));
    canvas.width = Math.max(1, Math.round(w * k));
    canvas.height = Math.max(1, Math.round(h * k));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  }

  function draw() {
    if (!live || !to) return;
    const a = read(from), b = read(to);
    gl.uniform2f(u.r, canvas.width, canvas.height);
    gl.uniform1f(u.t, t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    gl.uniform1f(u.side, side);
    for (let i = 0; i < 3; i++) {
      gl.uniform3fv(u['a' + i], a[i]);
      gl.uniform3fv(u['b' + i], b[i]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function step(now) {
    const dt = Math.min(50, now - last);
    last = now;
    slow = dt > 24 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 6 && budget > 160000) {
      budget *= 0.5;
      slow = 0;
      resize();
    }
    t = Math.min(1, t + dt / (next ? 240 : 680));
    draw();
    if (t < 1) { raf = requestAnimationFrame(step); return; }
    raf = 0;
    from = to;
    if (next) { const n = next; next = null; begin(n); }
  }

  function begin(name) {
    if (name === to) return;
    if (!to || low || reduced.matches || document.hidden) {
      from = to = name;
      t = 1;
      draw();
      return;
    }
    from = to;
    to = name;
    t = 0;
    side = document.documentElement.dir === 'rtl' ? 1 : -1;
    last = performance.now();
    raf = requestAnimationFrame(step);
  }

  live = !!gl && build();
  if (!live) canvas.hidden = true;
  canvas.addEventListener('webglcontextlost', () => { live = false; canvas.hidden = true; });

  let timer = 0;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 80); });

  return {
    start(name) { from = to = name; t = 1; resize(); },
    to(name) {
      if (!live) return;
      if (raf) { next = name === to ? null : name; return; }
      begin(name);
    },
    setLow(value) { low = value; }
  };
})();
