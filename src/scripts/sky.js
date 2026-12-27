// The moving background: a fixed grid of small dots. A slow noise decides how big and bright each dot is,
// so clouds of dots drift behind the whole page. Dots near the mouse light up.
// Every dot is one point for the graphics card, so a frame costs very little. Without WebGL the page is simply dark.
const GAP = 15;          // CSS pixels between two dots
const SLOW = 1000 / 30;  // time between two frames while nothing is being pointed at

const vertex = `#version 300 es
precision highp float;
uniform vec2 view;       // size of the window in CSS pixels
uniform vec4 light;      // mouse x and y, strength, widest text column
uniform vec3 way;        // time, scroll, pixels per CSS pixel
uniform float gap;
uniform int columns;
out vec4 paint;

vec3 mod289(vec3 x) { return x - floor(x / 289.0) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x / 289.0) * 289.0; }
vec4 permute(vec4 x) { return mod289((x * 34.0 + 10.0) * x); }
// Value noise in three dimensions, smooth, between 0 and 1.
float noise(vec3 p) {
  vec3 i = floor(p), f = p - i;
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  i = mod289(i);
  vec4 c = vec4(0.0, 1.0, 0.0, 1.0), d = vec4(0.0, 0.0, 1.0, 1.0);
  vec4 q = permute(permute(i.x + c) + i.y + d);
  vec4 a = fract(permute(q + i.z) / 41.0), b = fract(permute(q + i.z + 1.0) / 41.0);
  vec4 m = mix(a, b, f.z);
  vec2 n = mix(m.xz, m.yw, f.x);
  return mix(n.x, n.y, f.y);
}

void main() {
  vec2 at = (vec2(gl_VertexID % columns, gl_VertexID / columns) + 0.5) * gap;
  float t = way.x;
  vec3 p = vec3(at.x / 260.0 + t * 0.026, (at.y + way.y * 0.22) / 220.0 - t * 0.016, t * 0.095);
  float cloud = noise(p) * 0.68 + noise(p * 2.3 + 17.0) * 0.32;
  float full = smoothstep(0.47, 0.74, cloud);

  // Behind the text the clouds are weaker, at the sides of the window they are at full strength.
  float side = smoothstep(light.w * 0.43, light.w * 0.55, abs(at.x - view.x * 0.5));
  float calm = mix(0.46, 1.0, side);

  float near = light.z * exp(-dot(at - light.xy, at - light.xy) / 15000.0);
  float power = clamp(full * calm + near * (0.22 + 0.55 * cloud), 0.0, 1.0);

  vec3 violet = vec3(0.545, 0.361, 0.965), cyan = vec3(0.404, 0.910, 0.976), pale = vec3(0.72, 0.62, 1.0);
  vec3 ink = mix(violet, pale, full * 0.35);
  ink = mix(ink, cyan, smoothstep(0.45, 0.75, noise(vec3(at / 520.0 + 40.0, t * 0.03))) * 0.75);
  ink = mix(ink, cyan, near * 0.6);

  paint = vec4(ink, power * 0.86);
  gl_PointSize = power < 0.02 ? 0.0 : (1.2 + 3.1 * power) * way.z + 1.0;
  gl_Position = vec4(at / view * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision mediump float;
in vec4 paint;
out vec4 colour;
void main() {
  float edge = length(gl_PointCoord - 0.5);
  float a = paint.a * smoothstep(0.5, 0.32, edge);
  colour = vec4(paint.rgb * a, a);
}`;

function start() {
  const canvas = document.createElement('canvas');
  canvas.className = 'sky';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.warn('Background not started:', gl.getProgramInfoLog(program));
    return;
  }
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const place = Object.fromEntries(['view', 'light', 'way', 'gap', 'columns'].map((name) => [name, gl.getUniformLocation(program, name)]));

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = { x: 0, y: 0, toX: 0, toY: 0, on: 0, to: 0 };
  let width = 0, height = 0, scale = 1, dots = 0, last = 0, clock = 40, asked = 0, lost = false;

  const fit = () => {
    width = innerWidth;
    height = innerHeight;
    scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const columns = Math.ceil(width / GAP);
    dots = columns * Math.ceil(height / GAP);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(place.view, width, height);
    gl.uniform1f(place.gap, GAP);
    gl.uniform1i(place.columns, columns);
  };
  const draw = () => {
    // On a phone the text fills the width, so the whole picture is calm; `wide` is the text column on larger screens.
    const wide = width < 900 ? width * 1.5 : Math.min(width, 1300);
    gl.uniform4f(place.light, mouse.x, mouse.y, mouse.on, wide);
    gl.uniform3f(place.way, clock, scrollY, scale);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, dots);
  };
  const resting = () => lost || still.matches || document.hidden || document.documentElement.classList.contains('is-playing');
  const frame = (now) => {
    asked = 0;
    if (resting()) return;
    asked = requestAnimationFrame(frame);
    const lively = Math.abs(mouse.on - mouse.to) > 0.01 || Math.abs(mouse.x - mouse.toX) + Math.abs(mouse.y - mouse.toY) > 0.5;
    const passed = now - last;
    if (!lively && passed < SLOW - 4) return;
    last = now;
    const step = Math.min(passed, 100) / 1000;
    clock += step;
    const ease = 1 - Math.exp(-step * 9);
    mouse.x += (mouse.toX - mouse.x) * ease;
    mouse.y += (mouse.toY - mouse.y) * ease;
    mouse.on += (mouse.to - mouse.on) * (1 - Math.exp(-step * 5));
    draw();
  };
  const wake = () => {
    if (lost) return;
    if (resting()) { draw(); return; }
    if (!asked) { last = performance.now(); asked = requestAnimationFrame(frame); }
  };

  addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    if (mouse.on < 0.02) { mouse.x = event.clientX; mouse.y = event.clientY; }
    mouse.toX = event.clientX;
    mouse.toY = event.clientY;
    mouse.to = 1;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.to = 0; });
  addEventListener('resize', () => { if (!lost) { fit(); draw(); } }, { passive: true });
  document.addEventListener('visibilitychange', wake);
  addEventListener('game:close', () => setTimeout(wake, 0));
  still.addEventListener('change', wake);
  canvas.addEventListener('webglcontextlost', () => { lost = true; canvas.remove(); });

  fit();
  draw();
  document.body.prepend(canvas);
  wake();
}

const soon = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 800 }) : setTimeout(start, 100));
if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { once: true });
