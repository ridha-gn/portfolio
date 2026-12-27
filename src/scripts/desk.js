// The desk at night and what stands on it: a dark laptop with a lit mark, a notebook, a mug.
import {
  Group, Mesh, Shape, ExtrudeGeometry, BoxGeometry, LatheGeometry, TorusGeometry, PlaneGeometry, CylinderGeometry, Vector2, CanvasTexture, SRGBColorSpace,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, SpotLight, MathUtils,
} from './three.js';
import { plastic } from './kit3d.js';

export const DESK_Y = -2.94;

export function slab(w, h, d, r, bevel = 0.02) {
  // A plate with round corners: w wide, h deep, d thick, lying in the xy plane.
  const s = new Shape(), a = w / 2 - bevel, b = h / 2 - bevel, q = Math.max(0.001, r - bevel);
  s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.absarc(a - q, -b + q, q, -Math.PI / 2, 0);
  s.lineTo(a, b - q); s.absarc(a - q, b - q, q, 0, Math.PI / 2);
  s.lineTo(-a + q, b); s.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI);
  s.lineTo(-a, -b + q); s.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5);
  const g = new ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -d / 2 + bevel);
  return g;
}

// The mark of the site, the gate with a tick, drawn as light. `soft` draws only its glow.
function mark(soft) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const light = g.createLinearGradient(130, 100, 390, 420);
  light.addColorStop(0, '#67e8f9'); light.addColorStop(1, '#a78bfa');
  g.translate(256, 256);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = light;
  if (soft) g.filter = 'blur(26px)';
  g.lineWidth = soft ? 34 : 17;
  g.beginPath(); g.moveTo(0, -128); g.lineTo(128, 0); g.lineTo(0, 128); g.lineTo(-128, 0); g.closePath(); g.stroke();
  g.lineWidth = soft ? 34 : 22;
  g.beginPath(); g.moveTo(-50, 4); g.lineTo(-14, 42); g.lineTo(54, -36); g.stroke();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function makeDesk({ top = '#1b1730', width = 60 } = {}) {
  const root = new Group();
  const add = (g, m, x = 0, y = 0, z = 0, parent = root) => {
    const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
  };
  // table top
  const table = add(new BoxGeometry(width, 0.24, 2.95), new MeshPhysicalMaterial({ color: top, roughness: 0.55, specularIntensity: 0.32, envMapIntensity: 0.6 }), 0, DESK_Y - 0.12, 2.0);
  table.castShadow = false;

  // laptop: keyboard toward the avatar, lid back toward the visitor
  const alu = new MeshPhysicalMaterial({ color: '#4b4d60', roughness: 0.50, metalness: 0.45, clearcoat: 0.12 });
  const laptop = new Group();
  laptop.position.set(0, DESK_Y, 0);
  const base = add(slab(2.16, 1.42, 0.06, 0.10), alu, 0, 0.040, 1.80, laptop);
  base.rotation.x = -Math.PI / 2;
  add(slab(1.86, 0.70, 0.012, 0.05, 0.004), new MeshStandardMaterial({ color: '#0d0c16', roughness: 0.7 }), 0, 0.074, 1.66, laptop).rotation.x = -Math.PI / 2;
  const lid = new Group();
  lid.position.set(0, 0.075, 2.50);
  lid.rotation.x = MathUtils.degToRad(17);
  add(slab(2.16, 1.36, 0.045, 0.11, 0.016), alu, 0, 0.68, 0, lid);
  const lit = (soft, z, size, power) => {
    const m = add(new PlaneGeometry(size, size), new MeshBasicMaterial({ map: mark(soft), transparent: true, depthWrite: false, toneMapped: false, opacity: power }), 0, 0.69, z, lid);
    m.castShadow = m.receiveShadow = false;
  };
  lit(true, 0.0245, 0.86, 0.75);
  lit(false, 0.0265, 0.86, 1);
  const screen = add(new PlaneGeometry(2.02, 1.24), new MeshBasicMaterial({ color: '#a9c4ff' }), 0, 0.68, -0.026, lid);
  screen.rotation.y = Math.PI; screen.castShadow = false;
  laptop.add(lid);
  root.add(laptop);
  // the screen lights the hands, the sweatshirt and a little of the face
  const glow = new SpotLight('#8fb0ff', 5, 7, 1.0, 0.9, 1.6);
  glow.position.set(0, DESK_Y + 0.72, 2.15);
  glow.target.position.set(0, -1.75, -0.2);
  root.add(glow, glow.target);

  // a closed notebook with a ribbon and a pen
  const book = new Group();
  add(slab(0.84, 1.16, 0.085, 0.045, 0.012), new MeshStandardMaterial({ color: '#cfcbe6', roughness: 0.9 }), 0, 0.055, 0, book).rotation.x = -Math.PI / 2;
  const cover = new MeshPhysicalMaterial({ color: '#352a63', roughness: 0.6, clearcoat: 0.15 });
  for (const y of [0.010, 0.106]) add(slab(0.90, 1.22, 0.020, 0.06, 0.006), cover, 0, y, 0, book).rotation.x = -Math.PI / 2;
  add(new BoxGeometry(0.035, 0.122, 1.228), new MeshStandardMaterial({ color: '#0b2a33', emissive: '#22d3ee', emissiveIntensity: 0.55 }), 0.30, 0.0585, 0, book).castShadow = false;
  const pen = add(new CylinderGeometry(0.026, 0.026, 0.86, 20), new MeshPhysicalMaterial({ color: '#8f8ab0', roughness: 0.35, metalness: 0.6 }), -0.10, 0.144, 0.02, book);
  pen.rotation.set(Math.PI / 2, 0, 0.42);
  book.position.set(-1.98, DESK_Y, 2.05); book.rotation.y = 0.30;
  root.add(book);

  // mug
  const mug = new Group();
  const prof = [[0, 0.02], [0.20, 0.02], [0.225, 0.045], [0.232, 0.10], [0.232, 0.44], [0.222, 0.462], [0.205, 0.45], [0.200, 0.12], [0.18, 0.08], [0, 0.08]].map(([x, y]) => new Vector2(x, y));
  const mugMat = plastic('#262338', { roughness: 0.38, clearcoat: 0.6 });
  add(new LatheGeometry(prof, 48), mugMat, 0, 0, 0, mug);
  const ear = add(new TorusGeometry(0.115, 0.030, 14, 32, Math.PI * 1.25), mugMat, 0.235, 0.25, 0, mug);
  ear.rotation.z = -Math.PI * 0.625;
  const coffee = add(new CylinderGeometry(0.203, 0.203, 0.01, 36), new MeshPhysicalMaterial({ color: '#2c1710', roughness: 0.15, clearcoat: 1 }), 0, 0.385, 0, mug);
  coffee.castShadow = false;
  const band = add(new CylinderGeometry(0.2365, 0.2365, 0.035, 48, 1, true), new MeshStandardMaterial({ color: '#0b2a33', emissive: '#22d3ee', emissiveIntensity: 0.9 }), 0, 0.17, 0, mug);
  band.castShadow = false;
  mug.position.set(1.62, DESK_Y, 2.50); mug.rotation.y = 0.55;
  root.add(mug);

  return { root, laptop, lid, book, mug, table, glow };
}
