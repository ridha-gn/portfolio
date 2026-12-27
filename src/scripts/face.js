// The face of the avatar: big eyes with real eyelids, and a mouth that is drawn again for every expression.
import {
  Group, Mesh, BufferGeometry, BufferAttribute, SphereGeometry, CircleGeometry,
  MeshPhysicalMaterial, MeshBasicMaterial, CanvasTexture, Vector3, Color, SRGBColorSpace, MathUtils,
} from './three.js';

const { lerp, clamp, degToRad: rad, smoothstep } = MathUtils;

// The same numbers as in avatar/sculpt.py
export const EYE = new Vector3(0.345, 0, 0.372);
const EYE_R = 0.275, EYE_W = 0.196, EYE_TOP = 0.142, EYE_LOW = 0.132;
const MOUTH_Y = -0.545;

const canvasTexture = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

// ---- eyes -----------------------------------------------------------------------------------------
// The picture of the eyeball runs from the front (top edge) to the back; 180 degrees over its height.
const eyeTexture = () => canvasTexture(512, 1024, (g, w, h) => {
  const deg = (a) => (a / 180) * h;
  g.fillStyle = '#fffdfb'; g.fillRect(0, 0, w, h);
  const iris = g.createLinearGradient(0, deg(9), 0, deg(28));
  iris.addColorStop(0, '#2b1409'); iris.addColorStop(0.45, '#54290f'); iris.addColorStop(0.85, '#7a4119'); iris.addColorStop(1, '#5a2c10');
  g.fillStyle = iris; g.fillRect(0, 0, w, deg(28));
  // light that crossed the lens falls on the lower half
  g.globalCompositeOperation = 'lighter';
  const low = g.createLinearGradient(0, 0, w, 0);
  low.addColorStop(0.52, 'rgba(190,104,40,0)'); low.addColorStop(0.75, 'rgba(190,104,40,0.60)'); low.addColorStop(0.98, 'rgba(190,104,40,0)');
  g.fillStyle = low; g.fillRect(0, deg(12), w, deg(15));
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#0a0504'; g.fillRect(0, 0, w, deg(14.5));
  const soft = g.createLinearGradient(0, deg(14), 0, deg(16.5));
  soft.addColorStop(0, 'rgba(10,5,4,1)'); soft.addColorStop(1, 'rgba(10,5,4,0)');
  g.fillStyle = soft; g.fillRect(0, deg(14), w, deg(2.5));
  const ring = g.createLinearGradient(0, deg(24.5), 0, deg(29.5));
  ring.addColorStop(0, 'rgba(30,13,6,0)'); ring.addColorStop(0.55, 'rgba(30,13,6,0.95)'); ring.addColorStop(0.72, 'rgba(30,13,6,0.75)'); ring.addColorStop(1, 'rgba(30,13,6,0)');
  g.fillStyle = ring; g.fillRect(0, deg(24.5), w, deg(5));
});

// A soft shadow on the ball under the upper lid.
const shadeTexture = () => canvasTexture(4, 256, (g, w, h) => {
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0.24, 'rgba(70,34,40,0.62)'); f.addColorStop(0.36, 'rgba(70,34,40,0.26)'); f.addColorStop(0.47, 'rgba(70,34,40,0)');
  g.fillStyle = f; g.fillRect(0, 0, w, h);
});

// A tube with its own thickness and colour at every point: lashes and lips.
class Line {
  constructor(count, sides, material) {
    this.count = count; this.sides = sides;
    const g = new BufferGeometry(), n = count * sides, idx = [];
    for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i < count - 1; i += 1) for (let k = 0; k < sides; k += 1) {
      const a = i * sides + k, b = i * sides + ((k + 1) % sides), c = a + sides, d = b + sides;
      idx.push(a, c, b, b, c, d);
    }
    g.setIndex(idx);
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.p = Array.from({ length: count }, () => new Vector3());
    this.up = Array.from({ length: count }, () => new Vector3(0, 0, 1));
  }

  /** p: points on the line, up: outward direction at each point; high and wide: size of the section; colour: (i) => Color */
  draw(high, wide, colour) {
    const { position, normal, color } = this.mesh.geometry.attributes, t = new Vector3(), s = new Vector3(), v = new Vector3(), n = new Vector3();
    for (let i = 0; i < this.count; i += 1) {
      t.copy(this.p[Math.min(this.count - 1, i + 1)]).sub(this.p[Math.max(0, i - 1)]).normalize();
      s.crossVectors(t, this.up[i]).normalize();
      const h = high(i), w = wide(i), c = colour(i);
      for (let k = 0; k < this.sides; k += 1) {
        const a = (k / this.sides) * Math.PI * 2, j = i * this.sides + k;
        v.copy(this.p[i]).addScaledVector(s, Math.cos(a) * w).addScaledVector(this.up[i], Math.sin(a) * h);
        n.copy(s).multiplyScalar(Math.cos(a) / Math.max(w, 1e-4)).addScaledVector(this.up[i], Math.sin(a) / Math.max(h, 1e-4)).normalize();
        position.setXYZ(j, v.x, v.y, v.z); normal.setXYZ(j, n.x, n.y, n.z); color.setXYZ(j, c.r, c.g, c.b);
      }
    }
    position.needsUpdate = normal.needsUpdate = color.needsUpdate = true;
  }
}

function lid(edge) {
  // half a ball that turns over the eye; its edge is dark where the lashes sit
  const g = new SphereGeometry(EYE_R * 1.035, 40, 26, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), skin = new Color('#eebfa5'), warm = new Color('#e2a58c'), c = new Color();
  for (let i = 0; i < p.count; i += 1) {
    const y = p.getY(i) / (EYE_R * 1.035);
    c.copy(skin).lerp(warm, smoothstep(0.55 - y, 0, 0.5));
    if (edge && y < 0.045) c.set('#1c1210');
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new BufferAttribute(col, 3));
  return g;
}

export function makeEyes(onHead, skin) {
  const look = eyeTexture();
  const ballMat = new MeshPhysicalMaterial({ map: look, emissiveMap: look, emissive: '#ffffff', emissiveIntensity: 0.16, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04 });
  const shadeMat = new MeshBasicMaterial({ map: shadeTexture(), transparent: true, depthWrite: false });
  const lashMat = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55 });
  const ballGeo = new SphereGeometry(EYE_R, 56, 48); ballGeo.rotateX(Math.PI / 2);
  const topGeo = lid(true), lowGeo = lid(false), lash = new Color('#1c1210');
  return [1, -1].map((s) => {
    const g = new Group();
    g.position.set(EYE.x * s, EYE.y, EYE.z);
    const ball = new Mesh(ballGeo, ballMat), shade = new Mesh(new SphereGeometry(EYE_R * 1.006, 40, 32), shadeMat);
    const top = new Mesh(topGeo, skin), low = new Mesh(lowGeo, skin);
    low.scale.y = -1;
    // lashes: one thick dark line on the edge of the upper lid, thicker toward the ear
    const line = new Line(25, 8, lashMat), R = EYE_R * 1.055;
    const fat = (i) => { const q = i / 24; return 0.004 + 0.019 * Math.sin(Math.PI * Math.min(1, q * 0.80 + 0.06)) ** 0.8 * (q > 0.88 ? 1 - 0.75 * ((q - 0.88) / 0.12) : 1); };
    let drawn = 99;
    const lashes = (angle) => {
      if (Math.abs(angle - drawn) < 0.002) return;
      drawn = angle;
      for (let i = 0; i < 25; i += 1) {
        const u = lerp(-1.0, 1.05, i / 24), t = Math.max(0, 1 - u * u), x = u * EYE_W * 1.02, away = Math.sqrt(R * R - x * x);
        // the line sits on the edge of the opening, or on the lid once the lid is lower than that
        const high = EYE_TOP * t ** 0.56 + 0.016 * u + (u > 0.92 ? 0.012 * (u - 0.92) / 0.13 : 0), low = -EYE_LOW * t ** 0.60 + 0.016 * u;
        const y = Math.max(low, Math.min(high, -away * Math.sin(angle)));
        line.p[i].set(x * s, y, Math.sqrt(Math.max(0.001, away * away - y * y)));
        line.up[i].copy(line.p[i]).normalize();
      }
      line.draw((i) => fat(i) * 0.75, fat, () => lash);
    };
    const glint = (deg1, deg2, r, o) => {
      const m = new Mesh(new CircleGeometry(r, 28), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: o, toneMapped: false }));
      const d = new Vector3(0, 0, 1).applyAxisAngle(new Vector3(1, 0, 0), rad(-deg2)).applyAxisAngle(new Vector3(0, 1, 0), rad(deg1));
      m.position.copy(d).multiplyScalar(EYE_R * 1.018);
      m.lookAt(d.clone().multiplyScalar(3));
      g.add(m);
      return m;
    };
    g.add(ball, shade, top, low, line.mesh);
    const glints = [glint(-11, 13, 0.036, 1), glint(9, -11, 0.016, 0.75)];
    ball.receiveShadow = true;
    onHead.add(g);
    return {
      s, g, shut: 0,
      /** gx, gy: where the eye looks; shut 0..1; squint lifts the lower lid; wide opens the upper one */
      set(gx, gy, shut, squint) {
        ball.rotation.set(-gy, gx, 0, 'YXZ');
        glints.forEach((m, i) => { m.visible = shut < 0.45; m.position.setFromSphericalCoords(EYE_R * 1.018, Math.PI / 2 - rad(i ? -11 : 13) - gy * 0.55, rad(i ? 9 : -11) + gx * 0.62); m.lookAt(g.localToWorld(m.position.clone().multiplyScalar(3))); });
        // at rest the upper lid just touches the iris; it opens fully only in surprise (squint -1)
        const down = lerp(0.21 + 0.21 * Math.min(0, squint) + 0.12 * Math.max(0, squint), 1, shut), edge = lerp(-40, 15, down);
        top.rotation.x = rad(edge);
        lashes(rad(edge));
        low.rotation.x = rad(lerp(lerp(38, 17, Math.max(0, squint)), 14, shut));
        shade.rotation.x = rad(Math.max(0, edge + 34));
        this.shut = shut;
      },
    };
  });
}

// ---- mouth ----------------------------------------------------------------------------------------
const mouthTexture = () => canvasTexture(512, 256, (g, w, h) => {
  const deep = g.createLinearGradient(0, 0, 0, h);
  deep.addColorStop(0, '#3d0f14'); deep.addColorStop(1, '#6a1e24');
  g.fillStyle = deep; g.fillRect(0, 0, w, h);
  // tongue: one soft round shape
  const t = g.createRadialGradient(w * 0.5, h * 0.92, 10, w * 0.5, h * 1.05, h * 0.62);
  t.addColorStop(0, '#f08f8c'); t.addColorStop(0.75, '#dd6c70'); t.addColorStop(1, '#c4555d');
  g.fillStyle = t; g.beginPath(); g.ellipse(w * 0.5, h * 1.12, w * 0.30, h * 0.46, 0, 0, 7); g.fill();
  // one clean row of teeth with round ends, and a soft shadow of the lip above
  g.fillStyle = '#fffaf5';
  g.beginPath(); g.moveTo(0, -4); g.lineTo(w, -4); g.bezierCurveTo(w * 0.985, h * 0.52, w * 0.90, h * 0.47, w * 0.74, h * 0.43); g.quadraticCurveTo(w * 0.5, h * 0.40, w * 0.26, h * 0.43); g.bezierCurveTo(w * 0.10, h * 0.47, w * 0.015, h * 0.52, 0, -4); g.fill();
  const sh = g.createLinearGradient(0, 0, 0, h * 0.15);
  sh.addColorStop(0, 'rgba(120,52,46,0.50)'); sh.addColorStop(1, 'rgba(120,52,46,0)');
  g.fillStyle = sh; g.fillRect(0, 0, w, h * 0.15);
});

// Soft shadows painted on the skin around the mouth: a dimple at each corner and the hollow under the lower lip.
const hollowTexture = () => canvasTexture(512, 256, (g, w, h) => {
  const spot = (x, y, rx, ry, a) => {
    g.save(); g.translate(x * w, y * h); g.scale(rx * w, ry * h);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    f.addColorStop(0, `rgba(176,84,66,${a})`); f.addColorStop(0.45, `rgba(176,84,66,${a * 0.42})`); f.addColorStop(1, 'rgba(176,84,66,0)');
    g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  spot(0.150, 0.38, 0.075, 0.24, 0.50); spot(0.850, 0.38, 0.075, 0.24, 0.50);
  spot(0.5, 0.80, 0.20, 0.17, 0.42);
});

// A sheet of points that lies on the face.
function sheet(cols, rows, material) {
  const g = new BufferGeometry(), idx = [], uv = new Float32Array(cols * rows * 2);
  g.setAttribute('position', new BufferAttribute(new Float32Array(cols * rows * 3), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(cols * rows * 3), 3));
  for (let i = 0; i < cols; i += 1) for (let j = 0; j < rows; j += 1) { uv[(i * rows + j) * 2] = i / (cols - 1); uv[(i * rows + j) * 2 + 1] = 1 - j / (rows - 1); }
  for (let i = 0; i < cols - 1; i += 1) for (let j = 0; j < rows - 1; j += 1) { const a = i * rows + j, b = a + rows; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(idx);
  const mesh = new Mesh(g, material);
  mesh.frustumCulled = false; mesh.receiveShadow = true;
  return mesh;
}

export function makeMouth(onHead, map, skin) {
  const [nx, ny] = map.grid, [x0, x1] = map.x, [y0, y1] = map.y;
  // height of the face at a point, from the small grid in the model file
  const face = (x, y) => {
    const a = clamp((x - x0) / (x1 - x0), 0, 1) * (nx - 1), b = clamp((y - y0) / (y1 - y0), 0, 1) * (ny - 1);
    const i = Math.min(nx - 2, Math.floor(a)), j = Math.min(ny - 2, Math.floor(b)), u = a - i, v = b - j, q = (p, r) => map.z[r * nx + p];
    return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v);
  };
  const out = (x, y, to) => to.set(-(face(x + 0.02, y) - face(x - 0.02, y)) / 0.04, -(face(x, y + 0.02) - face(x, y - 0.02)) / 0.04, 1).normalize();
  const COLS = 41, ROWS = 9, WIDE = 1.42;
  const look = mouthTexture();
  const inside = sheet(COLS, ROWS, new MeshPhysicalMaterial({ map: look, emissiveMap: look, emissive: '#ffffff', emissiveIntensity: 0.14, roughness: 0.6, specularIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -2 }));
  const hollow = sheet(COLS, ROWS, new MeshPhysicalMaterial({ map: hollowTexture(), transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 }));
  const upper = new Line(COLS, 10, skin), lower = new Line(COLS, 10, skin), crease = new Line(COLS, 8, new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.8 }));
  onHead.add(hollow, inside, upper.mesh, lower.mesh, crease.mesh);
  upper.mesh.receiveShadow = lower.mesh.receiveShadow = true;
  // the lips are skin, only a little warmer
  const lip = new Color('#e8a08e'), edge = new Color('#f5c3aa'), dark = new Color('#7a3a31'), mix = new Color(), n = new Vector3();
  const put = (mesh, k, x, y, above) => { out(x, y, n); mesh.geometry.attributes.position.setXYZ(k, x, y, face(x, y) + above); mesh.geometry.attributes.normal.setXYZ(k, n.x, n.y, n.z); };
  let last = '';
  return {
    /** smile -1..1.2, open 0..1, small 0..1 (a round "oh") */
    set(smile, open, small) {
      look.repeat.y = 1 - 0.89 * small; look.offset.y = 0.365 * small;      // a round "oh" shows no teeth and no tongue
      const key = `${smile.toFixed(3)} ${open.toFixed(3)} ${small.toFixed(3)}`;
      if (key === last) return;
      last = key;
      const glad = clamp(smile, -0.4, 1.2);
      const W = (0.200 + 0.045 * glad) * (1 - 0.56 * small);
      const bend = 0.082 * smile, lift = 0.012 * smile, lean = 0.012 * Math.max(0, glad) * (1 - small);      // the smile is a little higher on one side
      const mouthAt = (u) => {
        const t = Math.max(0, 1 - u * u);
        const mid = MOUTH_Y + lift + lean * u + bend * (Math.abs(u) ** 2 - 0.42);
        return [mid + open * (0.020 * (1 - Math.max(0, glad) * 0.6) + 0.085 * small) * t ** 0.5, mid - open * (0.205 - 0.055 * small) * t ** 0.52, t];
      };
      for (let i = 0; i < COLS; i += 1) {
        const u = (i / (COLS - 1)) * 2 - 1, x = u * W, [top, bot, t] = mouthAt(u);
        for (let j = 0; j < ROWS; j += 1) put(inside, i * ROWS + j, x, lerp(top, bot, j / (ROWS - 1)), 0.004);
        const [topW, botW] = mouthAt(clamp(u * WIDE, -1, 1));
        for (let j = 0; j < ROWS; j += 1) put(hollow, i * ROWS + j, u * W * WIDE, lerp(topW + 0.075, botW - 0.115, j / (ROWS - 1)), 0.002);
        const line = (L, y, sink) => { out(x, y, L.up[i]); L.p[i].set(x, y, face(x, y)).addScaledVector(L.up[i], sink); };
        line(upper, top + 0.004 * t, -0.005); line(lower, bot - 0.024 * t ** 0.6 * (1 - 0.35 * open), -0.009); line(crease, top - 0.001, 0.002);
      }
      for (const m of [inside, hollow]) m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true;
      const f = (i) => Math.max(0, 1 - ((i / (COLS - 1)) * 2 - 1) ** 2);
      upper.draw((i) => 0.001 + 0.012 * f(i) ** 0.5, (i) => 0.001 + 0.015 * f(i) ** 0.5, (i) => mix.copy(edge).lerp(lip, 0.30 * f(i) ** 0.5));
      const e = 1.4 - 0.95 * small;      // the lower lip is short in a smile and goes all around in an "oh"
      lower.draw((i) => 0.001 + 0.023 * f(i) ** e, (i) => 0.001 + (0.028 - 0.010 * small) * f(i) ** e, (i) => mix.copy(edge).lerp(lip, 0.62 * f(i)));
      const thin = 1 - smoothstep(open, 0.02, 0.12);
      crease.draw((i) => 0.001 + 0.007 * f(i) ** 0.3, (i) => 0.0128 * f(i) ** 0.26 * thin + 0.0004, () => dark);
      inside.visible = open > 0.015;
      crease.mesh.visible = thin > 0.02;
    },
  };
}
