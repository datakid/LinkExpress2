window.LX_FIELD = (() => {
  const VERT = `#version 300 es
in vec2 p;
void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

  const FRAG = `#version 300 es
precision highp float;
uniform vec2 r;
uniform vec2 c;
uniform float dir;
uniform float t;
uniform vec3 a0, a1, a2, b0, b1, b2;
out vec4 o;

float hash(vec2 p){
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float depth(float i){
  return 0.34 + 0.5 * hash(vec2(i, 7.0));
}
vec3 tint(vec3 deep, vec3 mid, vec3 lite, float shade, float glow){
  return mix(mix(mid, deep, shade), lite, glow);
}
void main(){
  vec2 q = vec2((gl_FragCoord.x - c.x) * dir, gl_FragCoord.y - c.y) / r.y;
  float x = max(q.x, 0.0);
  float w = atan(q.y, x + 0.3) * 6.2 + x * 1.15 + 40.0;
  float i = floor(w), f = w - i;
  float e = min(0.5, fwidth(w) * 1.5);
  float turn = smoothstep(1.0 - e, 1.0, f);
  float shade = mix(depth(i) * (1.0 - f), depth(i + 1.0), turn);
  float glow = 0.13 * pow(f, 5.0) * (1.0 - turn);
  float open = smoothstep(0.015, 0.4, x);
  shade *= open;
  glow *= open;
  float reach = length(r) / r.y * 1.04;
  float front = t * reach;
  float d = length(q);
  float m = 1.0 - smoothstep(front - 3.0 / r.y, front, d);
  vec3 col = mix(tint(a0, a1, a2, shade, glow), tint(b0, b1, b2, shade, glow), m);
  float rim = exp(-pow((front - d) / 0.035, 2.0)) * m * step(t, 0.999) * (1.0 - t);
  col = mix(col, b2, rim * 0.7);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.014;
  o = vec4(col, 1.0);
}`;

  const canvas = document.getElementById('field');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  const colours = new Map();
  const u = {};
  let from = null, to = null, next = null, t = 1, raf = 0, last = 0, low = false, budget = 4200000, slow = 0, live = false;
  let x = null, y = 0, goal = 0, dir = 1;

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
    for (const key of ['r', 'c', 'dir', 't', 'a0', 'a1', 'a2', 'b0', 'b1', 'b2']) u[key] = gl.getUniformLocation(program, key);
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
    const a = read(from), b = read(to), k = canvas.height / innerHeight;
    gl.uniform2f(u.r, canvas.width, canvas.height);
    gl.uniform2f(u.c, (x || 0) * k, (innerHeight - y) * k);
    gl.uniform1f(u.dir, dir);
    gl.uniform1f(u.t, 1 - Math.pow(1 - t, 2.4));
    for (let i = 0; i < 3; i++) {
      gl.uniform3fv(u['a' + i], a[i]);
      gl.uniform3fv(u['b' + i], b[i]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function still() { return low || reduced.matches || document.hidden; }

  function step(now) {
    const dt = Math.max(0, Math.min(50, now - last));
    last = now;
    slow = dt > 24 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 6 && budget > 500000) {
      budget *= 0.5;
      slow = 0;
      resize();
    }
    y += (goal - y) * (1 - Math.exp(-dt / 75));
    if (Math.abs(goal - y) < 0.4) y = goal;
    if (t < 1) {
      t = Math.min(1, t + dt / (next ? 220 : 640));
      if (t === 1) {
        from = to;
        if (next) { const n = next; next = null; begin(n); }
      }
    }
    draw();
    raf = t < 1 || y !== goal ? requestAnimationFrame(step) : 0;
  }

  function kick() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(step);
  }

  function begin(name) {
    if (name === to) return;
    if (!to || still()) {
      from = to = name;
      t = 1;
      draw();
      return;
    }
    from = to;
    to = name;
    t = 0;
    kick();
  }

  live = !!gl && build();
  if (!live) canvas.hidden = true;
  canvas.addEventListener('webglcontextlost', () => { live = false; canvas.hidden = true; });

  let timer = 0;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 80); });

  return {
    start(name) { from = to = name; next = null; t = 1; resize(); },
    to(name) {
      if (!live) return;
      if (t < 1) { next = name === to ? null : name; return; }
      begin(name);
    },
    aim(nx, ny, nd) {
      if (!live) return;
      if (nx === x && ny === goal && nd === dir) return;
      const jump = nx !== x || nd !== dir || still();
      x = nx;
      dir = nd;
      goal = ny;
      if (jump) { y = ny; draw(); }
      else kick();
    },
    setLow(value) { low = value; }
  };
})();
