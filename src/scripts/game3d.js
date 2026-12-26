// The world of the game: the avatar at the desk, a conveyor belt in front with one container per commit, and the production server at its end.
import {
  Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Matrix4, Vector3, Quaternion, Color, MathUtils,
  BoxGeometry, SphereGeometry, PlaneGeometry, TorusGeometry, CylinderGeometry, CanvasTexture, SRGBColorSpace,
  MeshStandardMaterial, MeshBasicMaterial,
} from './three.js';
import { makeRenderer, studio, getModels, addLights, plastic, matte } from './kit3d.js';
import { makePerson } from './person.js';
import { makeDesk, slab } from './desk.js';
import { makeStage } from './stage3d.js';

const BELT = { y: -3.62, z: 4.4, depth: 1.3 };
export const COLOURS = { secret: '#fbbf24', cloud: '#60a5fa', package: '#c084fc', code: '#fb7185', live: '#2dd4bf', ship: '#e2dcff' };
const damp = MathUtils.damp;
const TYPE = '"Red Hat Text", system-ui, sans-serif';
const GOOD = '#2dd4bf', BAD = '#fb7185', NIGHT = '#0a0718';

function drawing(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  const again = (...args) => { g.clearRect(0, 0, w, h); paint(g, w, h, ...args); t.needsUpdate = true; };
  again();
  return { texture: t, paint: again };
}

// The label of a container: a commit (a dot on a line) first, then what it really was.
function label(g, w, h, state = 'closed') {
  const tone = state === 'bad' ? BAD : state === 'good' ? GOOD : '#ddd6fe';
  g.fillStyle = '#120d29';
  g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 22); g.fill();
  g.strokeStyle = g.fillStyle = tone;
  g.lineWidth = 7;
  g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 18); g.stroke();
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 15;
  g.beginPath();
  if (state === 'closed') {
    g.moveTo(40, h / 2); g.lineTo(w / 2 - 36, h / 2); g.moveTo(w / 2 + 36, h / 2); g.lineTo(w - 40, h / 2); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, 33, 0, 7);
  } else if (state === 'bad') { g.moveTo(w / 2 - 34, h / 2 - 34); g.lineTo(w / 2 + 34, h / 2 + 34); g.moveTo(w / 2 + 34, h / 2 - 34); g.lineTo(w / 2 - 34, h / 2 + 34); } else { g.moveTo(w / 2 - 46, h / 2 + 4); g.lineTo(w / 2 - 12, h / 2 + 38); g.lineTo(w / 2 + 50, h / 2 - 34); }
  g.stroke();
}

// The status screen of the production server: a steady pulse, a tick for a good delivery, a warning for a bad one.
function statusScreen(g, w, h, state = 'calm') {
  const ill = state === 'sick' || state === 'shock';
  g.fillStyle = ill ? '#2b0d1c' : '#0a1526';
  g.beginPath(); g.roundRect(0, 0, w, h, 20); g.fill();
  g.strokeStyle = 'rgb(148 163 255 / 0.13)'; g.lineWidth = 2;
  for (let x = 32; x < w; x += 32) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x, h - 8); g.stroke(); }
  for (let y = 31; y < h; y += 32) { g.beginPath(); g.moveTo(8, y); g.lineTo(w - 8, y); g.stroke(); }
  g.strokeStyle = g.fillStyle = ill ? BAD : state === 'calm' ? '#67e8f9' : GOOD;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  if (state === 'shock') {
    g.lineWidth = 12;
    g.moveTo(w / 2, 32); g.lineTo(w / 2 + 68, 152); g.lineTo(w / 2 - 68, 152); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(w / 2, 76); g.lineTo(w / 2, 108); g.stroke();
    g.beginPath(); g.arc(w / 2, 130, 7, 0, 7); g.fill();
  } else if (state === 'sick') {
    g.lineWidth = 9;
    [[18, 95], [52, 95], [66, 40], [88, 150], [106, 70], [126, 128], [146, 52], [166, 140], [184, 84], [202, 95], [238, 95]].forEach(([x, y]) => g.lineTo(x, y));
    g.stroke();
  } else if (state === 'calm') {
    g.lineWidth = 9;
    [[18, 104], [86, 104], [104, 88], [120, 104], [130, 116], [144, 40], [158, 148], [170, 104], [238, 104]].forEach(([x, y]) => g.lineTo(x, y));
    g.stroke();
  } else { g.lineWidth = 17; g.moveTo(w / 2 - 54, 98); g.lineTo(w / 2 - 14, 138); g.lineTo(w / 2 + 60, 54); g.stroke(); }
}

export async function createWorld({ canvas, text, still, free, onFrame }) {
  const [models] = await Promise.all([getModels(), document.fonts.load('700 40px "Red Hat Text"').catch(() => {})]);
  const small = matchMedia('(pointer: coarse)').matches;
  const renderer = makeRenderer(canvas);
  const scene = new Scene();
  scene.environment = studio(renderer);
  canvas.addEventListener('webglcontextrestored', () => { scene.environment = studio(renderer); });
  addLights(scene, { size: small ? 512 : 1024, area: { left: -6.2, right: 6.2, top: 4.2, bottom: -5.4 } });
  const person = makePerson(models, { detail: small ? 0.5 : 1 }), desk = makeDesk();
  scene.add(person.root, desk.root);
  const camera = new PerspectiveCamera(20, 1, 0.5, 80);

  const put = (g, m, x, y, z, parent = scene, shadow = true) => {
    const o = new Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = shadow;
    parent.add(o);
    return o;
  };

  // ---- the belt -----------------------------------------------------------------------------------
  const W = 40;
  put(new BoxGeometry(W, 0.16, BELT.depth), matte('#1c1737', { roughness: 0.85 }), 0, BELT.y - 0.08, BELT.z);
  const cleats = new InstancedMesh(new BoxGeometry(0.07, 0.03, BELT.depth - 0.06), matte('#453b78'), 70);
  cleats.position.set(0, BELT.y + 0.012, BELT.z);
  cleats.receiveShadow = true;
  cleats.frustumCulled = false;
  scene.add(cleats);
  put(new BoxGeometry(W, 0.28, 0.10), matte('#2b2354', { roughness: 0.6 }), 0, BELT.y - 0.13, BELT.z + BELT.depth / 2 + 0.05);
  put(new BoxGeometry(W, 0.035, 0.02), new MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }), 0, BELT.y - 0.13, BELT.z + BELT.depth / 2 + 0.105, scene, false);
  put(new BoxGeometry(W, 6, 0.10), matte('#120e27', { roughness: 0.8 }), 0, BELT.y - 3.27, BELT.z + BELT.depth / 2 + 0.01);
  put(new BoxGeometry(W, 0.12, 0.08), matte('#332a62'), 0, BELT.y + 0.02, BELT.z - BELT.depth / 2 - 0.04);
  const m4 = new Matrix4();
  let rolled = 0;
  const roll = (d) => {
    rolled = (rolled + d) % 0.55;
    for (let i = 0; i < 70; i += 1) cleats.setMatrixAt(i, m4.makeTranslation((i - 35) * 0.55 + rolled, 0, 0));
    cleats.instanceMatrix.needsUpdate = true;
  };
  roll(0);

  // ---- the production server ----------------------------------------------------------------------
  const tower = new Group();
  const shell = plastic('#2a2350', { roughness: 0.42, clearcoat: 0.25 }), steel = matte('#17122f', { roughness: 0.7 });
  put(slab(1.72, 3.05, 1.95, 0.10, 0.04), shell, 0, 1.36, 0, tower);
  put(slab(1.52, 2.82, 0.03, 0.06, 0.01), steel, 0, 1.36, 0.985, tower, false);
  const screen = drawing(256, 190, statusScreen);
  put(new PlaneGeometry(1.32, 0.98), new MeshBasicMaterial({ map: screen.texture, transparent: true, toneMapped: false }), 0, 2.14, 1.022, tower, false);
  const sign = drawing(512, 96, (g, w, h) => {
    g.fillStyle = '#f5f2ff'; g.font = `700 64px ${TYPE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text.production, w / 2, h / 2 + 3);
  });
  put(new PlaneGeometry(1.36, 0.255), new MeshBasicMaterial({ map: sign.texture, transparent: true, toneMapped: false }), 0, 1.44, 1.022, tower, false);
  // drive bays, each with a light
  const bay = matte('#352c66', { roughness: 0.55 });
  const lamps = [0, 1, 2, 3, 4].map((i) => {
    put(slab(1.32, 0.15, 0.03, 0.03, 0.008), bay, 0, 1.16 - i * 0.205, 1.012, tower, false);
    return put(new SphereGeometry(0.030, 12, 8), new MeshBasicMaterial({ color: GOOD, toneMapped: false }), 0.55, 1.16 - i * 0.205, 1.045, tower, false);
  });
  // the opening on the side where the belt comes in
  const mouth = put(new BoxGeometry(0.05, 1.06, 1.22), new MeshBasicMaterial({ color: NIGHT }), -0.865, 0.42, 0, tower, false);
  tower.position.set(4, BELT.y, BELT.z);
  scene.add(tower);
  let serverMood = 'calm', moodLeft = 0, jolt = 0, gulp = 0, sickness = 0;
  const server = (mood, seconds = Infinity) => { serverMood = mood; moodLeft = seconds; screen.paint(mood); };

  // ---- containers ------------------------------------------------------------------------------------
  const boxGeo = new BoxGeometry(0.98, 0.72, 0.80), ribGeo = new BoxGeometry(0.075, 0.70, 0.84), railGeo = new BoxGeometry(1.06, 0.075, 0.88), labelGeo = new PlaneGeometry(0.72, 0.52), stampGeo = new PlaneGeometry(1.15, 0.38);
  const paint = matte('#443a78', { roughness: 0.65 }), frameMat = matte('#7c6cc6', { roughness: 0.55 });
  const labels = Object.fromEntries(['closed', 'bad', 'good'].map((k) => {
    const d = drawing(256, 184, label);
    d.paint(k);
    return [k, new MeshBasicMaterial({ map: d.texture, transparent: true, toneMapped: false })];
  }));
  const stampArt = drawing(512, 170, (g, w, h) => {
    g.fillStyle = '#e11d48'; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 30); g.fill();
    g.fillStyle = '#fff'; g.font = `700 88px ${TYPE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text.blocked, w / 2, h / 2 + 5);
  });
  const stampMat = new MeshBasicMaterial({ map: stampArt.texture, transparent: true, toneMapped: false, depthTest: false });
  let bodies = [];
  const add = () => {
    const root = new Group();
    put(boxGeo, paint, 0, 0, 0, root);
    for (const x of [-0.44, -0.29, 0.29, 0.44]) put(ribGeo, paint, x, 0, 0, root);
    for (const y of [-0.375, 0.375]) put(railGeo, frameMat, 0, y, 0, root);
    const lab = put(labelGeo, labels.closed, 0, 0, 0.446, root, false);
    const stamp = put(stampGeo, stampMat, 0, 0.05, 0.60, root, false);
    stamp.rotation.z = 0.2; stamp.visible = false; stamp.renderOrder = 5;
    scene.add(root);
    const body = { root, lab, stamp, x: world.start, y: 0, z: 0, state: 'belt', age: 0, v: new Vector3(), spin: new Vector3(), pop: 0, tremble: 0, gone: false, turn: (Math.random() - 0.5) * 0.16 };
    bodies.push(body);
    return body;
  };
  const drop = (b) => { scene.remove(b.root); b.gone = true; };

  // ---- small effects ------------------------------------------------------------------------------
  const ring = put(new TorusGeometry(0.78, 0.045, 12, 40), new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), 0, 0, 0, scene, false);
  ring.rotation.y = 1.12;
  ring.visible = false;
  let ringAt = 9, ringBody = null;
  const pointer = put(new CylinderGeometry(0.17, 0.001, 0.30, 4), new MeshBasicMaterial({ color: '#67e8f9', toneMapped: false }), 0, 0, 0, scene, false);
  pointer.visible = false;
  const PUFFS = 46;
  const puffs = new InstancedMesh(new SphereGeometry(1, 14, 10), new MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), PUFFS);
  puffs.frustumCulled = false;
  const puff = Array.from({ length: PUFFS }, () => ({ life: 0, max: 1, p: new Vector3(), v: new Vector3(), size: 0 }));
  const tint = new Color();
  for (let i = 0; i < PUFFS; i += 1) { puffs.setMatrixAt(i, m4.makeScale(0, 0, 0)); puffs.setColorAt(i, tint.set('#fff')); }
  scene.add(puffs);
  let nextPuff = 0;
  const blow = (x, y, z, n, colours, power, size) => {
    for (let k = 0; k < n; k += 1) {
      const i = nextPuff; nextPuff = (nextPuff + 1) % PUFFS;
      const a = Math.random() * 6.28, up = 0.4 + Math.random();
      Object.assign(puff[i], { life: 0, max: 0.6 + Math.random() * 0.6, size: size * (0.6 + Math.random() * 0.8) });
      puff[i].p.set(x, y, z);
      puff[i].v.set(Math.cos(a) * power, up * power, Math.sin(a) * power * 0.6);
      puffs.setColorAt(i, tint.set(colours[k % colours.length]));
    }
    puffs.instanceColor.needsUpdate = true;
  };

  // ---- each frame ---------------------------------------------------------------------------------
  let clock = 0, target = null, smokeIn = 0;
  const q = new Quaternion(), one = new Vector3();
  const moveBody = (b, dt) => {
    b.age += dt;
    b.pop = damp(b.pop, 0, 9, dt);
    b.tremble = Math.max(0, b.tremble - dt);
    if (b.state === 'ship' || b.state === 'smuggle') {
      b.x += (b.state === 'ship' ? 6.5 : 5.2) * dt;
      if (b.x > tower.position.x - 0.1) {
        if (b.state === 'ship') {
          server('yum', 0.45); gulp = 1;
          blow(tower.position.x - 0.8, BELT.y + 1.2, BELT.z + 0.7, 9, ['#2dd4bf', '#67e8f9', '#ddd6fe'], 1.5, 0.07);
        } else {
          server('shock', 1.5); jolt = 1; sickness = Math.min(1, sickness + 0.34);
          blow(tower.position.x, BELT.y + 2.9, BELT.z + 0.3, 18, ['#4b4470', '#7d72ad', '#2e2750'], 1.5, 0.24);
        }
        drop(b);
        return;
      }
    }
    if (b.state === 'fly') {
      b.v.y -= 15 * dt;
      b.x += b.v.x * dt; b.y += b.v.y * dt; b.z += b.v.z * dt;
      b.root.rotation.x += b.spin.x * dt; b.root.rotation.z += b.spin.z * dt;
      if (b.y < -5) { drop(b); return; }
    } else {
      b.root.rotation.set(0, b.turn, b.tremble ? Math.sin(b.age * 60) * 0.10 * (b.tremble / 0.45) : 0);
    }
    b.root.position.set(b.x, BELT.y + 0.42 + b.y, BELT.z + b.z);
    b.root.scale.setScalar(1 + 0.22 * b.pop);
  };
  const flying = [];
  const frame = (dt) => {
    clock += dt;
    onFrame(dt);
    for (const f of flying) f.wait -= dt;
    while (flying.length && flying[0].wait <= 0) {
      const { b } = flying.shift();
      if (b.gone) continue;
      b.state = 'fly';
      b.v.set(-1.6 - Math.random() * 1.6, 6.4, 3.4);
      b.spin.set(3.5, 0, 4.5);
    }
    for (const b of bodies) if (!b.gone) moveBody(b, dt);
    bodies = bodies.filter((b) => !b.gone);

    ringAt += dt;
    ring.visible = ringAt < 0.34 && ringBody && !ringBody.gone;
    if (ring.visible) ring.position.set(ringBody.x - 0.75 + (ringAt / 0.34) * 1.5, BELT.y + 0.45, BELT.z);
    pointer.visible = Boolean(target && !target.gone && target.state === 'belt');
    if (pointer.visible) { pointer.position.set(target.x, BELT.y + 1.20 + (still() ? 0 : Math.abs(Math.sin(clock * 4)) * 0.14), BELT.z + 0.1); pointer.rotation.y = still() ? 0.78 : clock * 2; }

    for (let i = 0; i < PUFFS; i += 1) {
      const p = puff[i];
      if (!p.size) continue;
      p.life += dt;
      const t = p.life / p.max;
      if (t >= 1) { p.size = 0; puffs.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; }
      p.v.multiplyScalar(1 - 1.6 * dt);
      p.p.addScaledVector(p.v, dt);
      puffs.setMatrixAt(i, m4.compose(p.p, q, one.setScalar(p.size * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.6)));
    }
    puffs.instanceMatrix.needsUpdate = true;

    if (moodLeft !== Infinity) { moodLeft -= dt; if (moodLeft <= 0) server(sickness > 0.6 ? 'sick' : 'calm'); }
    jolt = damp(jolt, 0, 3, dt); gulp = damp(gulp, 0, 8, dt); sickness = Math.max(0, sickness - dt * 0.02);
    smokeIn -= dt;
    if (sickness > 0.25 && smokeIn <= 0) { smokeIn = 0.5 - 0.25 * sickness; blow(tower.position.x + 0.3, BELT.y + 2.95, BELT.z, 1, ['#7d72ad'], 0.7, 0.16 + 0.12 * sickness); }
    const wob = still() ? 0 : jolt;
    tower.position.x = towerX + Math.sin(clock * 55) * 0.05 * wob;
    tower.rotation.z = Math.sin(clock * 38) * 0.03 * wob;
    tower.scale.set(1 + 0.05 * gulp, 1 - 0.04 * gulp, 1);
    lamps.forEach((l, i) => l.material.color.set(sickness > 0.25 ? BAD : Math.sin(clock * 3 + i * 1.7) > -0.4 ? GOOD : '#134e48'));
    person.update(dt, { still: still() });
  };

  // ---- fitting the world into the free part of the screen -------------------------------------------
  let towerX = 4;
  const stage = makeStage({
    canvas, renderer, scene, camera, frame,
    layout(cam) {
      const f = free();
      const width = Math.round(f.width), height = Math.round(f.height);
      if (!width || !height) return { width: 0, height: 0 };
      const roomy = f.wide;
      const across = roomy ? 10.4 : 7.0, tall = roomy ? 6.5 : 6.4, middle = roomy ? -1.40 : -1.50, aside = roomy ? 0 : 0.38;
      const scale = Math.min(width / across, Math.max(120, f.bottom - f.top) / tall);     // pixels per unit
      const half = width / scale / 2;
      towerX = roomy ? Math.min(4.6, half - 1.25) : Math.min(3.1, half / 1.12 + aside - 0.88);   // 1.12: the belt is nearer than the desk, so it looks bigger
      // A container hurries to `entry`, waits there for an answer at belt speed, and is lost at `exit`.
      // `pace` keeps the time to answer the same on a narrow screen.
      const oldEntry = world.entry, oldPace = world.pace;
      world.start = -half - 1.2; world.exit = towerX - 1.35;
      world.entry = Math.max(-half + 0.62, roomy ? -2.9 : -2.0);
      world.pace = (world.exit - world.entry) / 6.1;
      // A phone that is turned in the middle of a game: every container keeps the time it had left.
      for (const b of bodies) if (b.state === 'belt') b.x = world.entry + (b.x - oldEntry) * (world.pace / oldPace);
      const far = 17;
      cam.position.set(aside, 0.75, 3.4 + far);
      cam.lookAt(aside, middle, 3.4);
      cam.aspect = width / height;
      cam.fov = MathUtils.radToDeg(2 * Math.atan(height / scale / 2 / far));
      cam.setViewOffset(width, height, 0, -Math.round((f.top + f.bottom) / 2 - height / 2), width, height);
      return { width, height };
    },
  });

  const world = {
    start: -6, entry: -4, exit: 3, pace: 1,
    person, server, add,
    scan(b, tool) { ring.material.color.set(COLOURS[tool]); ringAt = 0; ringBody = b; },
    shake(b) { b.tremble = 0.45; },
    block(b) {
      b.state = 'stamped'; b.pop = 1;
      b.lab.material = labels.bad; b.stamp.visible = true;
      flying.push({ b, wait: 0.42 });
    },
    ship(b) { b.state = 'ship'; b.pop = 1; b.lab.material = labels.good; },
    smuggle(b) { b.state = 'smuggle'; b.lab.material = labels.bad; },
    point(b) { target = b; },
    run(pace, dt) { roll(pace * dt); },
    clear() { bodies.forEach(drop); bodies = []; flying.length = 0; sickness = 0; target = null; },
    fit() { stage.resize(); stage.draw(); },
    play: () => stage.play(),
    rest: () => stage.rest(),
  };
  stage.resize();
  person.update(0, { still: true });
  // Compile everything now, hidden things too, so the first scan does not stutter.
  const probe = add();
  probe.stamp.visible = ring.visible = pointer.visible = true;
  await renderer.compileAsync(scene, camera);
  world.clear();
  mouth.visible = true;
  return world;
}
