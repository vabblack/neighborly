const FIELDS = {
  ember: { colors: ['#2a1519', '#7a3036', '#c23a2a', '#ff6a2c', '#070505'], angle: 0.12 },
  moss: { colors: ['#18211b', '#334d3d', '#567a56', '#9ae6b4', '#080e0a'], angle: -0.35 },
  copper: { colors: ['#222a3a', '#6e3f27', '#b86232', '#ffb070', '#120804'], angle: 0.48 },
  redline: { colors: ['#1c181a', '#572227', '#a6262f', '#ff7a5c', '#090a12'], angle: -0.08 },
  glacier: { colors: ['#101b24', '#264459', '#3d6d88', '#8ce3f5', '#060c12'], angle: 0.22 },
  dusk: { colors: ['#1b1629', '#442b54', '#8f4668', '#ff9a6a', '#09060e'], angle: 0.18 },
  noir: { colors: ['#13171b', '#232c35', '#425363', '#e8996b', '#050608'], angle: 0.0 },
  sand: { colors: ['#241d15', '#5c4632', '#9b6b42', '#ffd99e', '#0d0804'], angle: -0.2 },
};

const VERT = `#version 300 es
void main(){
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uSeed;
uniform float uMode;
uniform float uAngle;
uniform vec2 uPtr;
uniform vec3 uC[5];
out vec4 outColor;

float h21(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vn(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
    mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for(int i = 0; i < 5; i++){
    s += a * vn(p);
    p = m * p;
    a *= 0.5;
  }
  return s;
}

vec3 body(float d, float n){
  d = clamp(d + (n - 0.5) * 0.35, 0.0, 1.0);
  return d < 0.5 ? mix(uC[1], uC[2], d * 2.0) : mix(uC[2], uC[4], (d - 0.5) * 2.0);
}

vec3 land(vec2 p){
  float s = uSeed;
  float t = uTime * 0.05;
  vec2 w = vec2(fbm(p * vec2(0.6, 1.4) + s + t), fbm(p * vec2(0.6, 1.4) + s * 1.7 + 3.1 - t));
  vec2 q = p + (w - 0.5) * vec2(0.9, 0.35) + uPtr * vec2(0.05, 0.03);
  q.x += uTime * 0.025;
  vec3 col = mix(uC[0], uC[1], smoothstep(0.75, -0.5, q.y));
  for(int i = 0; i < 5; i++){
    float fi = float(i);
    float base = 0.42 - fi * 0.23;
    float y = base + 0.15 * sin(q.x * (1.1 + fi * 0.35) + s * (1.3 + fi) + fi * 1.7)
              + 0.22 * (fbm(vec2(q.x * 0.8 + fi * 7.0 + s, fi)) - 0.5);
    float soft = 0.04 + 0.09 * vn(vec2(q.x * 0.7 + fi * 3.0, s + fi));
    float below = q.y - y;
    float m = smoothstep(soft, -soft, below);
    float crest = exp(-pow(below / (soft * 1.4 + 0.015), 2.0));
    float depth = (fi + 0.6) / 5.0;
    vec3 b = body(depth, vn(q * vec2(0.5, 3.0) + fi * 4.0));
    b = mix(b, uC[4], smoothstep(0.0, 0.45, -below) * 0.65);
    col = mix(col, b, m);
    float hot = smoothstep(0.3, 0.9, vn(vec2(q.x * 0.9 + s * 2.0 + fi * 5.0, fi * 2.3)));
    col += uC[3] * crest * hot * (0.7 - 0.1 * fi) * smoothstep(-soft * 2.0, 0.0, soft - below);
  }
  float st = fbm(vec2(q.x * 0.25, q.y * 14.0) + s * 3.0);
  col *= 0.86 + 0.28 * st;
  return col;
}

vec3 prism(vec2 p){
  float t = uTime * 0.1;
  vec2 c = vec2(0.1, -0.02) + uPtr * vec2(0.06, 0.04);
  vec2 ld = normalize(vec2(0.55, 0.8) + uPtr * 0.9);
  vec3 bg = mix(vec3(0.028, 0.03, 0.036), vec3(0.11, 0.12, 0.135), smoothstep(-0.7, 0.7, p.y * 0.8 - p.x * 0.35));
  vec3 acc = vec3(0.0);
  for(int i = 0; i < 7; i++){
    float fi = float(i);
    float a = fi * 0.897 + t * (0.6 + 0.13 * fi) + 0.25 * sin(t * 1.3 + fi * 2.0) + uSeed;
    vec2 d = vec2(cos(a), sin(a));
    vec2 n = vec2(-d.y, d.x);
    vec2 rel = p - c - d * (0.16 + 0.06 * sin(fi * 2.3 + t * 1.7));
    float u = dot(rel, d);
    float L = 0.3 + 0.14 * fract(sin(fi * 12.9) * 43758.5);
    float W = 0.05 + 0.045 * fract(sin(fi * 7.3) * 1531.7);
    float v = dot(rel, n) + 0.9 * sin(fi * 1.7 + 0.6) * u * u;
    float lit = 0.2 + 0.8 * pow(dot(d, ld) * 0.5 + 0.5, 3.0);
    vec3 e = vec3(0.0);
    for(int k = 0; k < 3; k++){
      float vk = v + (float(k) - 1.0) * 0.007 * (1.0 + abs(u) * 5.0);
      float ek = length(vec2(u / L, vk / W));
      float rim = exp(-pow((ek - 1.0) * 4.0, 2.0));
      float core = smoothstep(1.05, 0.15, ek);
      float caus = pow(0.5 + 0.5 * sin(u * 22.0 - vk * 40.0 + fi * 1.9 + t * 4.0), 6.0);
      float glow = exp(-max(ek - 1.0, 0.0) * 2.0) * 0.06;
      e[k] = rim * 0.8 + core * (0.16 + caus * 0.8) + glow;
    }
    acc += e * lit;
  }
  float ang = atan(p.y - c.y, p.x - c.x);
  vec3 tint = mix(vec3(1.0, 0.52, 0.28), vec3(0.52, 0.88, 0.88), smoothstep(-0.6, 1.0, sin(ang * 2.0 + t * 2.0)));
  vec3 col = 1.0 - exp(-acc * mix(vec3(1.0), tint, 0.55) * 1.55);
  return bg + col * (1.0 - bg);
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 col;
  if(uMode < 0.5){
    float ca = cos(uAngle), sa = sin(uAngle);
    col = land(mat2(ca, -sa, sa, ca) * p);
    vec2 g = vec2(-0.25 + 0.5 * fract(uSeed * 0.37), 0.05) + uPtr * 0.06;
    col += uC[3] * 0.3 * exp(-dot(p - g, p - g) * 5.0);
    col *= mix(0.62, 1.0, smoothstep(1.25, 0.25, length((uv - 0.5) * vec2(1.25, 1.0))));
    col = clamp(col / (1.0 + 0.15 * col), 0.0, 1.0);
    col = mix(col, col * col * (3.0 - 2.0 * col), 0.45);
  } else {
    col = prism(p);
    col *= mix(0.7, 1.0, smoothstep(1.2, 0.3, length((uv - 0.5) * vec2(1.1, 1.0))));
  }
  col += (h21(gl_FragCoord.xy + fract(uTime * 7.0) * 91.0) - 0.5) * 0.035;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const MAX_W = 1600;
const MAX_H = 1000;
let glState = null;

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hexToRgb(hex) {
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return [0.5, 0.5, 0.5];
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function getGL() {
  if (glState === false) return null;
  if (glState && !glState.gl.isContextLost()) return glState;
  const canvas = document.createElement('canvas');
  canvas.width = MAX_W;
  canvas.height = MAX_H;
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) {
    glState = false;
    return null;
  }
  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) {
    glState = false;
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    glState = false;
    return null;
  }
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());
  const loc = {};
  ['uRes', 'uTime', 'uSeed', 'uMode', 'uAngle', 'uPtr', 'uC'].forEach((n) => {
    loc[n] = gl.getUniformLocation(prog, n);
  });
  glState = { canvas, gl, loc };
  return glState;
}

function paintField(target, a) {
  const s = getGL();
  if (!s) return false;
  const r = target.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return true;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const k = Math.min(1, MAX_W / (r.width * dpr), MAX_H / (r.height * dpr));
  const w = Math.max(1, Math.round(r.width * dpr * k));
  const h = Math.max(1, Math.round(r.height * dpr * k));
  if (target.width !== w || target.height !== h) {
    target.width = w;
    target.height = h;
  }
  const ctx = target.getContext('2d');
  if (!ctx) return false;
  const { gl, loc, canvas } = s;
  gl.viewport(0, 0, w, h);
  gl.uniform2f(loc.uRes, w, h);
  gl.uniform1f(loc.uTime, a.time);
  gl.uniform1f(loc.uSeed, a.seed);
  gl.uniform1f(loc.uMode, a.mode);
  gl.uniform1f(loc.uAngle, a.angle);
  gl.uniform2f(loc.uPtr, a.ptr[0], a.ptr[1]);
  gl.uniform3fv(loc.uC, a.colors);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.drawImage(canvas, 0, MAX_H - h, w, h, 0, 0, w, h);
  return true;
}

(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fields = document.querySelectorAll('.lx-field');
  if (!fields.length) return;

  fields.forEach((host) => {
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    host.prepend(cv);

    const presetName = host.dataset.field || 'noir';
    const preset = FIELDS[presetName] || FIELDS.noir;
    const salt = host.dataset.salt || presetName;
    const seed = ((hashStr(salt) % 1000) / 1000) * 9 + 0.5;
    const mode = host.dataset.mode === 'prism' ? 1 : 0;
    const alwaysLive = host.dataset.live === 'true';
    const track = host.dataset.track === 'true';

    let colors = preset.colors.flatMap(hexToRgb);
    let angle = preset.angle;
    host.style.background = mode === 1
      ? '#0b0d10'
      : `radial-gradient(80% 90% at 40% 45%, ${preset.colors[3]}55, transparent 60%), linear-gradient(170deg, ${preset.colors[0]}, ${preset.colors[2]} 55%, ${preset.colors[4]})`;

    const st = {
      ptr: [0, 0],
      tgt: [0, 0],
      time: (seed * 3.7) % 10,
      boost: 0,
      hoverLive: false,
    };

    let raf = 0;
    let visible = false;
    let dirty = true;
    let last = performance.now();

    const loop = () => {
      raf = 0;
      if (!visible) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const animate = (alwaysLive || st.hoverLive) && !reduced.matches;
      st.boost *= Math.exp(-dt * 1.8);
      if (st.boost < 0.01) st.boost = 0;
      if (animate || st.boost) st.time += dt * (1 + st.boost * 7);

      const ex = st.tgt[0] - st.ptr[0];
      const ey = st.tgt[1] - st.ptr[1];
      const moving = Math.abs(ex) + Math.abs(ey) > 0.002;
      if (moving) {
        const k = reduced.matches ? 1 : Math.min(1, dt * 3.5);
        st.ptr = [st.ptr[0] + ex * k, st.ptr[1] + ey * k];
      }

      if (animate || moving || st.boost || dirty) {
        dirty = false;
        if (!paintField(cv, { mode, colors, seed, angle, time: st.time, ptr: st.ptr })) {
          cv.remove();
          return;
        }
      }
      if (animate || moving || st.boost) raf = requestAnimationFrame(loop);
    };

    const kick = () => {
      if (!raf && visible) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    }, { rootMargin: '140px' });
    io.observe(cv);

    new ResizeObserver(() => {
      dirty = true;
      kick();
    }).observe(cv);

    if (track) {
      host.addEventListener('pointermove', (e) => {
        const r = host.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
        const y = Math.max(-1, Math.min(1, -((e.clientY - r.top) / r.height - 0.5) * 2));
        st.tgt = [x, y];
        kick();
      });
      host.addEventListener('pointerleave', () => {
        st.tgt = [0, 0];
        kick();
      });
      host.addEventListener('pointerdown', () => {
        if (reduced.matches) return;
        st.boost = Math.min(2.5, st.boost + 1.4);
        kick();
      });
    }

    const hoverParent = host.closest('.lx-case');
    if (hoverParent) {
      hoverParent.addEventListener('pointerenter', () => { st.hoverLive = true; kick(); });
      hoverParent.addEventListener('pointerleave', () => { st.hoverLive = false; });
      hoverParent.addEventListener('focusin', () => { st.hoverLive = true; kick(); });
      hoverParent.addEventListener('focusout', () => { st.hoverLive = false; });
    }

    // Allow external preset swap (e.g. Services tabs)
    host.addEventListener('lx:setfield', (e) => {
      const next = FIELDS[e.detail?.field];
      if (!next) return;
      colors = next.colors.flatMap(hexToRgb);
      angle = next.angle;
      host.style.background = `radial-gradient(80% 90% at 40% 45%, ${next.colors[3]}55, transparent 60%), linear-gradient(170deg, ${next.colors[0]}, ${next.colors[2]} 55%, ${next.colors[4]})`;
      dirty = true;
      kick();
    });
  });
})();
