// The avatar: meshes on a small skeleton, with a face that can look, blink, wink, smile and be surprised.
import { Group, Bone, Skeleton, SkinnedMesh, Mesh, BufferGeometry, BufferAttribute, Float32BufferAttribute, MeshPhysicalMaterial, Vector3, Quaternion, Color, MathUtils } from './three.js';
import { skinMaterial, cloth } from './kit3d.js';
import { makeEyes, makeMouth } from './face.js';

const { clamp, lerp, smoothstep } = MathUtils;
const damp = MathUtils.damp;

const NECK = new Vector3(0, -0.90, -0.16);
const CHEST = new Vector3(0, -2.54, -0.24);
const SHOULDER = new Vector3(0.93, -1.66, -0.24);
const ELBOW = new Vector3(1.32, -2.56, 0.06);
const mirror = (v, s) => new Vector3(v.x * s, v.y, v.z);
const HEAD = 1.06;         // size of the head next to the body

// The skin of the face moves a little with the mouth: the cheeks rise in a smile, the chin drops when it opens.
function faceMoves(g) {
  const p = g.attributes.position.array, n = p.length;
  const smile = new Float32Array(n), open = new Float32Array(n);
  const bump = (d, r) => Math.exp(-(d * d) / (r * r));
  for (let i = 0; i < n; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    if (z < 0 || y > 0.1 || y < -1.2) continue;
    const s = Math.sign(x) || 1, ax = Math.abs(x);
    const cheek = bump(Math.hypot((ax - 0.420) * 0.9, y + 0.330), 0.150) * smoothstep(z, 0.10, 0.40);
    smile[i] = s * 0.012 * cheek; smile[i + 1] = 0.030 * cheek; smile[i + 2] = 0.030 * cheek;
    open[i + 1] = -0.075 * smoothstep(-y, 0.78, 0.98) * smoothstep(z, -0.05, 0.30) * Math.max(0, 1 - (ax / 0.62) ** 2);
  }
  g.morphAttributes.position = [smile, open].map((a) => new Float32BufferAttribute(a, 3));
  g.morphTargetsRelative = true;
}

function headWeights(g) {
  const p = g.attributes.position, n = p.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i += 1) {
    const w = smoothstep(p.getY(i) + 0.30 * Math.max(0, p.getZ(i)), -1.55, -1.12);
    si[i * 4] = 1; si[i * 4 + 1] = 0; sw[i * 4] = w; sw[i * 4 + 1] = 1 - w;
  }
  g.setAttribute('skinIndex', new BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new BufferAttribute(sw, 4));
}

function flipped(g) {
  const out = new BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) {
    const c = a.clone();
    if (k === 'position' || k === 'normal') for (let i = 0; i < c.array.length; i += 3) c.array[i] *= -1;
    out.setAttribute(k, c);
  }
  const idx = g.index.clone();
  for (let i = 0; i < idx.array.length; i += 3) { const t = idx.array[i]; idx.array[i] = idx.array[i + 1]; idx.array[i + 1] = t; }
  out.setIndex(idx);
  return out;
}

export function makePerson(models, { detail = 1 } = {}) {
  const root = new Group();
  const skin = skinMaterial(), faceSkin = skinMaterial({ face: true });
  const bone = (at, parent, parentAt) => {
    const b = new Bone();
    b.position.copy(at).sub(parentAt || new Vector3());
    parent.add(b);
    return b;
  };
  const chest = bone(CHEST, root);
  const head = bone(NECK, chest, CHEST);
  const upR = bone(SHOULDER, chest, CHEST), upL = bone(mirror(SHOULDER, -1), chest, CHEST);
  const foreR = bone(ELBOW, upR, SHOULDER), foreL = bone(mirror(ELBOW, -1), upL, mirror(SHOULDER, -1));
  const bones = [chest, head, upR, upL, foreR, foreL];
  root.updateMatrixWorld(true);
  const skeleton = new Skeleton(bones);
  const skinned = (g, m, sk = skeleton) => {
    const mesh = new SkinnedMesh(g, m);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    mesh.updateMatrixWorld(true);
    mesh.bind(sk);
    return mesh;
  };

  // head and neck
  headWeights(models.head);
  faceMoves(models.head);
  const face = skinned(models.head, faceSkin);
  face.morphTargetInfluences = [0, 0];
  // sweater
  skinned(models.body, cloth());

  // things fixed to the head
  const onHead = new Group();
  onHead.position.copy(NECK).negate();
  head.add(onHead);
  head.scale.setScalar(HEAD);
  head.position.y -= 0.16;
  // hair and eyebrows: smooth modelled locks
  const locks = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new Color('#5c4c58'), specularIntensity: 0.45 });
  const part = (g, material) => { const m = new Mesh(g, material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; onHead.add(m); return m; };
  part(models.hair, locks);
  const brows = [['browR', 1], ['browL', -1]].map(([k, s]) => {
    const m = part(models[k], locks);
    m.castShadow = false;
    m.position.copy(models[k].userData.at);
    m.userData = { home: m.position.clone(), s };
    return m;
  });
  const eyes = makeEyes(onHead, skin), mouth = makeMouth(onHead, models.mouth, skin);

  // hands
  const hands = [1, -1].map((s) => {
    const g = s > 0 ? models.hand : flipped(models.hand);
    const u = models.hand.userData;
    const at = (a) => new Vector3(a[0] * s, a[1], a[2]);
    const fore = s > 0 ? foreR : foreL;
    const wristAt = at(u.wrist), forward = at(u.forward);
    const palm = bone(wristAt, fore, mirror(ELBOW, s));
    const list = [palm], fingers = [];
    for (let f = 0; f < 5; f += 1) {
      let parent = palm, from = wristAt;
      const joints = [];
      for (let k = 0; k < 3; k += 1) {
        const j = at(u.joints[f * 4 + k]);
        const b = bone(j, parent, from);
        list.push(b); joints.push(b);
        parent = b; from = j;
      }
      fingers.push(joints);
    }
    root.updateMatrixWorld(true);
    const mesh = skinned(g, skin, new Skeleton(list));
    mesh.receiveShadow = false;      // the fingers would draw dark stripes on the palm
    const bend = new Vector3(0, 1, 0).cross(forward).normalize();
    return { s, palm, fingers, bend, mesh, forward };
  });
  const setHand = (h, curl, spread = 0, thumb = curl) => {
    const q = new Quaternion();
    h.fingers.forEach((joints, f) => {
      const c = Array.isArray(curl) ? curl[f] : (f ? curl : thumb);
      joints.forEach((b, k) => {
        b.quaternion.setFromAxisAngle(h.bend, (f ? [0.75, 1.0, 0.7][k] : [0.25, 0.35, 0.5][k]) * c);
        if (k === 0 && f) b.quaternion.premultiply(q.setFromAxisAngle(new Vector3(0, 1, 0), (f - 2.4) * 0.12 * spread * h.s));
      });
    });
  };

  // ---- acting ------------------------------------------------------------------------------------
  const want = { x: 0, y: 0 }, now = { x: 0, y: 0, ex: 0, ey: 0 };
  const face0 = { smile: 0.62, open: 0, small: 0, brow: 0, tilt: 0, worry: 0, squint: 0 };
  const MOODS = {
    calm: {},
    happy: { smile: 1.05, open: 0.80, brow: 0.45, squint: 0.42 },
    proud: { smile: 1.0, brow: 0.25, squint: 0.40 },
    shocked: { smile: 0, open: 0.66, small: 1, brow: 1.15, squint: -1 },
    worried: { smile: -0.55, small: 0.15, brow: 0.35, worry: 1, squint: 0 },
    focus: { smile: 0.25, brow: -0.4, squint: 0.35 },
  };
  let mood = 'calm', moodUntil = Infinity, clock = 0;
  const cur = { ...face0 };
  let nextBlink = 1.6, blinkAt = -9, winkAt = -9, waveAt = -9, nodAt = -9, shakeAt = -9, hopAt = -9;
  const baseQ = { upR: new Quaternion(), foreR: new Quaternion() };
  const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
  const q1 = new Quaternion(), q2 = new Quaternion();

  const api = {
    root, head, chest, face, onHead,
    /** Look toward a point given as -1..1 from the avatar's face (right and up are positive). */
    look(x, y) { want.x = clamp(x, -1.25, 1.25); want.y = clamp(y, -1.1, 1.1); },
    mood(name, seconds = Infinity) { mood = name; moodUntil = clock + seconds; },
    wink() { winkAt = clock; }, blink() { blinkAt = clock; },
    wave() { if (clock - waveAt > 2.6) waveAt = clock; },
    nod() { nodAt = clock; }, shake() { shakeAt = clock; }, hop() { hopAt = clock; },
    get waving() { return clock - waveAt < 2.6; },
    update(dt, { still = false } = {}) {
      clock += dt;
      if (clock > moodUntil) { mood = 'calm'; moodUntil = Infinity; }
      const goal = { ...face0, ...MOODS[mood] };
      for (const k of Object.keys(cur)) cur[k] = damp(cur[k], goal[k], 11, dt);

      // eyes lead, the head follows
      now.x = damp(now.x, want.x, 5.5, dt); now.y = damp(now.y, want.y, 5.5, dt);
      now.ex = damp(now.ex, want.x, 16, dt); now.ey = damp(now.ey, want.y, 16, dt);
      const breathe = still ? 0 : Math.sin(clock * 1.7);
      const nod = pulse(clock - nodAt, 0.75) * Math.sin((clock - nodAt) * 17) * 0.13;
      const shake = pulse(clock - shakeAt, 0.8) * Math.sin((clock - shakeAt) * 19) * 0.22;
      const hop = pulse(clock - hopAt, 0.55);
      head.rotation.set(
        -now.y * 0.36 + nod + 0.010 * breathe - 0.05 * hop,
        now.x * 0.62 + shake,
        -now.x * 0.075 + cur.tilt * 0.12 + (still ? 0 : Math.sin(clock * 0.61) * 0.008),
        'YXZ',
      );
      chest.rotation.set(-0.012 * breathe - now.y * 0.018, now.x * 0.085, -now.x * 0.014);
      chest.position.y = CHEST.y + 0.010 * breathe + 0.10 * hop;

      const gx = clamp(now.ex * 0.62 - now.x * 0.20, -0.52, 0.52), gy = clamp(now.ey * 0.46 - now.y * 0.10, -0.36, 0.34);
      if (!still && clock > nextBlink) { blinkAt = clock; nextBlink = clock + 1.8 + Math.random() * 3.6; }
      const lid = (t, len) => (t < 0 || t > len ? 0 : Math.sin(Math.min(1, t / (len * 0.42)) * Math.PI / 2) * (t < len * 0.42 ? 1 : 1 - smoothstep(t, len * 0.5, len)));
      const b = lid(clock - blinkAt, 0.22), w = lid(clock - winkAt, 0.62);
      eyes.forEach((e) => e.set(gx, gy, Math.max(b, e.s < 0 ? w : 0), cur.squint));
      brows.forEach((m) => {
        const { home, s } = m.userData;
        const wk = s < 0 ? w : 0;
        m.position.set(home.x - s * 0.018 * cur.worry, home.y + 0.042 * cur.brow - 0.035 * wk + 0.012 * now.ey, home.z + 0.012 * Math.max(0, cur.brow));
        m.rotation.z = s * (-0.05 * cur.brow - 0.26 * cur.worry) + (cur.brow < 0 ? s * 0.16 * -cur.brow : 0);
      });
      const smile = cur.smile + 0.45 * w;
      face.morphTargetInfluences[0] = clamp(smile, 0, 1.2); face.morphTargetInfluences[1] = cur.open;
      mouth.set(smile, cur.open, cur.small);

      // arms: typing, or a wave with the hand on the viewer's right
      const t = clock - waveAt;
      const up = t < 2.6 ? smoothstep(t, 0, 0.42) * (1 - smoothstep(t, 2.05, 2.6)) : 0;
      const out = t < 2.6 ? smoothstep(t, 0, 0.20) * (1 - smoothstep(t, 2.30, 2.6)) : 0;   // the elbow leaves first and comes back last, clear of the face
      const sway = up * Math.sin(t * 10.5) * 0.17;
      q1.setFromAxisAngle(Z, 0.56 * out); q2.setFromAxisAngle(X, -0.30 * up);
      upR.quaternion.copy(q1).multiply(q2);
      q1.setFromAxisAngle(X, -1.72 * up); q2.setFromAxisAngle(Z, -0.50 * out - 0.47 * up + sway);
      foreR.quaternion.copy(q2).multiply(q1);
      hands.forEach((h) => {
        const isUp = h.s > 0 ? up : 0;
        const beat = (f) => (still ? 0 : Math.max(0, Math.sin(clock * 9 + f * 2.1 + h.s)) * Math.max(0, Math.sin(clock * 0.9 + h.s)) * 0.35);
        const curl = [0, 1, 2, 3, 4].map((f) => lerp(0.52 + beat(f), f ? 0.10 : 0, isUp));
        setHand(h, curl, isUp);
        h.palm.rotation.set(0, 0, 0);
        if (isUp) h.palm.quaternion.setFromAxisAngle(Y, -0.25 * isUp);
        else h.palm.quaternion.setFromAxisAngle(h.bend, -0.16);
      });
    },
  };
  api.update(0);
  return api;
}
const pulse = (t, len) => (t < 0 || t > len ? 0 : Math.sin((t / len) * Math.PI));
