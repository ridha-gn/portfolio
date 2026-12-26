// What every 3D scene of the site shares: the renderer, the light, the materials and the model file.
import {
  WebGLRenderer, Scene, Mesh, BufferGeometry, BufferAttribute, Color, Vector3,
  BoxGeometry, SphereGeometry, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  DirectionalLight, PMREMGenerator, NeutralToneMapping, SRGBColorSpace, PCFShadowMap, BackSide, DoubleSide, ShaderChunk,
} from './three.js';

// sRGB value -> linear light
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export function makeRenderer(canvas, { shadows = true } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = PCFShadowMap;
  return renderer;
}

// A small photo studio (big soft lamps, coloured walls) baked into one light map.
export function studio(renderer) {
  const s = new Scene();
  const wall = new Mesh(new SphereGeometry(20, 32, 16), new MeshBasicMaterial({ side: BackSide,color: new Color('#2a2748').multiplyScalar(0.62) }));
  s.add(wall);
  const lamp = (color, power, w, h, x, y, z) => {
    const m = new Mesh(new BoxGeometry(w, h, 0.2), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  lamp('#fff6ee', 6.2, 8, 7, -8, 7, 10);      // big soft lamp in front
  lamp('#e9e4ff', 2.6, 10, 4, 2, 14, 3);      // ceiling
  lamp('#8b5cf6', 3.6, 3, 11, 12, 3, -5);     // violet strip behind, on the right
  lamp('#22d3ee', 2.6, 3, 11, -12, 2, -6);    // cyan strip behind, on the left
  lamp('#b9a8ff', 1.6, 6, 8, 12, 2, 7);       // a weak lamp opens the shadow side
  lamp('#7dd3fc', 1.4, 12, 3, 0, -8, 7);      // light of the screen, from below
  const pm = new PMREMGenerator(renderer);
  const map = pm.fromScene(s, 0.035).texture;
  pm.dispose();
  return map;
}

// Skin: light bleeds a little into the shadow side and turns warmer there, as it does in real skin.
// On the face the coloured light from behind only reaches the outline: the nose and the forehead are in its shadow.
export function skinMaterial({ face = false } = {}) {
  const m = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, sheen: 0.35, sheenRoughness: 0.45, sheenColor: new Color('#ffc6ae'), specularIntensity: 0.60 });
  const seen = face ? '( directLight.direction.z < 0.0 ? vEdge : 1.0 ) * ' : '';
  const chunk = ShaderChunk.lights_physical_pars_fragment
    .replace('reflectedLight.directSpecular += irradiance *', `reflectedLight.directSpecular += ${seen}irradiance *`)
    .replace('reflectedLight.directDiffuse += irradiance *', `
    vec3 bleed = vec3( 0.46, 0.24, 0.18 );
    vec3 soft = saturate( ( vec3( dot( geometryNormal, directLight.direction ) ) + bleed ) / ( 1.0 + bleed ) );
    reflectedLight.directDiffuse += ${seen}pow( soft, vec3( 1.25 ) ) * directLight.color *`);
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_pars_fragment>', (face ? 'varying float vEdge;\n' : '') + chunk);
    if (face) {
      shader.vertexShader = `varying float vEdge;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vEdge = smoothstep( 0.30, 0.56, abs( position.x ) + 0.26 * smoothstep( -0.95, -1.2, position.y ) ) * ( 1.0 - 0.85 * smoothstep( 0.32, 0.58, position.y ) );`);
    }
  };
  m.customProgramCacheKey = () => (face ? 'skin-face' : 'skin');
  return m;
}

export function cloth(color = '#ffffff', extra = {}) {
  return new MeshPhysicalMaterial({ vertexColors: true, color, side: DoubleSide, roughness: 0.86, sheen: 1, sheenRoughness: 0.42, sheenColor: new Color('#4a4a66'), ...extra });
}
export const plastic = (color, extra = {}) => new MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.25, ...extra });
export const matte = (color, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.75, ...extra });

// The model file is gzip: 4 bytes of header length, a JSON header, then arrays stored as differences
// between neighbours, split into byte planes (written by avatar/sculpt.py).
export async function loadModels(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`model file: ${res.status}`);
  const bytes = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const size = new DataView(bytes.buffer).getUint32(0, true);
  const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)));
  const base = 4 + size;
  // undo planes(): n rows of w values, one or two bytes each
  const rows = (at, n, w, wide) => {
    const out = new Int32Array(n * w), low = base + at, high = low + n * w;
    for (let c = 0; c < w; c += 1) {
      let sum = 0;
      for (let i = 0; i < n; i += 1) {
        const z = bytes[low + c * n + i] | (wide ? bytes[high + c * n + i] << 8 : 0);
        sum += z & 1 ? -((z + 1) >> 1) : z >> 1;
        out[i * w + c] = sum;
      }
    }
    return out;
  };
  const out = {};
  for (const [name, m] of Object.entries(meta)) {
    if (m.grid) { out[name] = m; continue; }        // plain numbers
    const { n } = m;
    const p = rows(m.pos, n, 3, true), o = rows(m.nor, n, 2, false), q = rows(m.col, n, 4, false);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const tint = TINT[name] || TINT.other;
    for (let i = 0; i < n; i += 1) {
      let x = o[i * 2] / 63.5 - 1, y = o[i * 2 + 1] / 63.5 - 1;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (t < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); }
      const len = Math.hypot(x, y, z);
      nor.set([x / len, y / len, z / len], i * 3);
      const shade = 1 - q[i * 4 + 3] / 63;
      for (let k = 0; k < 3; k += 1) {
        pos[i * 3 + k] = m.lo[k] + (p[i * 3 + k] / 4095) * m.span;
        // creases get darker, and in skin also redder
        col[i * 3 + k] = linear(q[i * 4 + k] / 63) * (1 - shade * tint[k]);
      }
    }
    const idx = n > 65535 ? new Uint32Array(m.i) : new Uint16Array(m.i);
    for (let i = 0, top = 0; i < m.i; i += 1) {
      const v = top - (bytes[base + m.idx + i] | (bytes[base + m.idx + m.i + i] << 8));
      idx[i] = v;
      if (v === top) top += 1;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.setIndex(new BufferAttribute(idx, 1));
    if (m.si !== undefined) {
      const sw = Float32Array.from(rows(m.sw, n, 4, false));
      for (let i = 0; i < n * 4; i += 4) {
        const t = sw[i] + sw[i + 1] + sw[i + 2] + sw[i + 3];
        for (let k = 0; k < 4; k += 1) sw[i + k] /= t;
      }
      g.setAttribute('skinIndex', new BufferAttribute(Uint16Array.from(rows(m.si, n, 4, false)), 4));
      g.setAttribute('skinWeight', new BufferAttribute(sw, 4));
    }
    g.userData = { at: m.at && new Vector3(...m.at), joints: m.joints, wrist: m.wrist, forward: m.forward };
    out[name] = g;
  }
  return out;
}
// How much each colour channel (red, green, blue) darkens in a crease.
const TINT = { head: [0.62, 0.82, 0.88], hand: [0.62, 0.82, 0.88], body: [0.8, 0.8, 0.75], other: [0.7, 0.75, 0.75] };

// The model file is read once and shared by the first screen and the game.
let loading;
export const getModels = () => (loading ??= loadModels(new URL('./avatar.bin', import.meta.url)).catch((error) => { loading = undefined; throw error; }));

// One warm lamp in front that casts the shadows; violet and cyan light from behind draws the edges.
export function addLights(scene, { size = 1024, area = {} } = {}) {
  const key = new DirectionalLight('#fff4ea', 2.5);
  key.position.set(-4.5, 5.5, 8.5);
  key.target.position.set(0, -1.6, 0.6);
  key.castShadow = true;
  key.shadow.mapSize.set(size, size);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -4.2, right: 4.2, top: 3.6, bottom: -3.8, near: 2, far: 24, ...area });
  const back = (color, power, x, y, z) => {
    const l = new DirectionalLight(color, power);
    l.position.set(x, y, z);
    l.target.position.set(0, -0.6, 0);
    scene.add(l, l.target);
    return l;
  };
  scene.add(key, key.target);
  scene.environmentIntensity = 0.62;
  return { key, violet: back('#9a6bff', 3.8, 6.5, 3.0, -8), cyan: back('#2fd8f5', 2.3, -6.5, 2.4, -8) };
}
