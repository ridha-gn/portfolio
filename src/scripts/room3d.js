// The live scene of the first screen: the avatar at the desk follows the cursor, blinks, waves and answers clicks.
import { Scene, PerspectiveCamera } from './three.js';
import { makeRenderer, studio, getModels, addLights } from './kit3d.js';
import { makePerson } from './person.js';
import { makeDesk } from './desk.js';
import { makeStage } from './stage3d.js';

const SHAPE = 1.9;       // width : height of the picture; the still picture has the same shape
const FACE = [0.5, 0.36]; // where the face is inside the picture

export function frameCamera(camera) {
  camera.fov = 26.4;
  camera.aspect = SHAPE;
  camera.position.set(0, 0.78, 13.1);
  camera.lookAt(0, -0.89, 0.4);
}

export async function start(room) {
  const canvas = room.querySelector('canvas');
  const picture = room.querySelector('[data-picture]');
  const bubble = room.querySelector('[data-bubble]');
  const words = JSON.parse(room.dataset.words);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');

  const models = await getModels();
  const renderer = makeRenderer(canvas);
  const scene = new Scene();
  scene.environment = studio(renderer);
  addLights(scene, { size: mouse.matches ? 1024 : 512 });
  const person = makePerson(models, { detail: mouse.matches ? 1 : 0.5 }), desk = makeDesk();
  scene.add(person.root, desk.root);
  const camera = new PerspectiveCamera();
  frameCamera(camera);

  // ---- where to look ------------------------------------------------------------------------------
  let clock = 0, movedAt = -99, glanceAt = 2;
  const lookAtPoint = (x, y) => {
    const box = picture.getBoundingClientRect();
    const dx = x - (box.left + box.width * FACE[0]), dy = y - (box.top + box.height * FACE[1]);
    person.look(dx / Math.max(320, innerWidth * 0.40), -dy / Math.max(260, innerHeight * 0.50));
  };
  const idle = () => {
    // Nobody moves: look at the screen and work, and now and then glance at the visitor.
    if (clock < glanceAt || clock - movedAt < 5) return;
    const work = Math.random() < 0.45;
    if (work) person.look((Math.random() - 0.5) * 0.3, -0.75); else person.look((Math.random() - 0.5) * 0.7, (Math.random() - 0.3) * 0.4);
    glanceAt = clock + (work ? 2.2 : 1.6) + Math.random() * 2.4;
  };

  const stage = makeStage({
    canvas, renderer, scene, camera,
    frame(dt) { clock += dt; if (!still.matches) idle(); person.update(dt, { still: still.matches }); },
    layout(cam) {
      // The picture can be wider than the screen (phones): draw only the part that shows.
      const box = picture.getBoundingClientRect(), view = document.documentElement.clientWidth;
      const from = Math.max(0, Math.floor(-box.left)), to = Math.min(box.width, Math.ceil(view - box.left));
      const w = Math.max(1, Math.round(to - from)), h = Math.round(box.height);
      canvas.style.left = `${from}px`;
      cam.setViewOffset(box.width, box.height, from, 0, w, h);
      return { width: w, height: h };
    },
  });

  // ---- talking ------------------------------------------------------------------------------------
  let hush = 0;
  const say = (text, seconds = 3.4) => {
    clearTimeout(hush);
    bubble.textContent = text;
    bubble.classList.add('is-on');
    hush = setTimeout(() => bubble.classList.remove('is-on'), seconds * 1000);
  };
  const acts = [
    () => { person.wave(); person.mood('happy', 2.4); },
    () => { person.wink(); person.mood('proud', 1.8); },
    () => { person.nod(); person.mood('happy', 1.8); },
    () => { person.hop(); person.mood('shocked', 1.3); },
    () => { person.shake(); person.mood('worried', 1.6); },
    () => { person.wink(); person.nod(); person.mood('happy', 2); },
  ];
  let turn = 0;
  room.querySelector('[data-poke]').addEventListener('click', () => {
    const i = turn % words.lines.length;
    turn += 1;
    acts[words.lines[i][0]]();
    say(words.lines[i][1]);
  });

  addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    movedAt = clock;
    lookAtPoint(event.clientX, event.clientY);
  }, { passive: true });
  addEventListener('pointerdown', (event) => { movedAt = clock; lookAtPoint(event.clientX, event.clientY); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { movedAt = -99; glanceAt = clock + 1; person.look(0, 0); });

  // ---- running ------------------------------------------------------------------------------------
  let near = true, lost = false;
  let asked = !document.documentElement.classList.contains('is-playing'); // the game may already be open
  const decide = () => { if (near && asked && !lost && !document.hidden) stage.play(); else stage.rest(); };
  new IntersectionObserver(([entry]) => { near = entry.isIntersecting; decide(); }, { rootMargin: '80px' }).observe(room);
  document.addEventListener('visibilitychange', decide);
  addEventListener('game:open', () => { asked = false; decide(); });
  addEventListener('game:close', () => { asked = true; decide(); });
  let later = 0;
  const refit = () => { stage.resize(); stage.draw(); };
  new ResizeObserver(() => { cancelAnimationFrame(later); later = requestAnimationFrame(refit); }).observe(room);
  // The graphics card can drop a page. Show the still picture until it is back, then light the room again.
  canvas.addEventListener('webglcontextlost', () => { lost = true; room.classList.remove('is-live'); decide(); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; scene.environment = studio(renderer); stage.draw(); room.classList.add('is-live'); decide(); });

  stage.resize();
  person.update(0, { still: true });
  await renderer.compileAsync(scene, camera);
  stage.draw();
  room.classList.add('is-live');
  decide();
  if (!still.matches) setTimeout(() => { if (clock - movedAt > 0.4 || movedAt < 0) person.look(0, 0); person.wave(); person.mood('happy', 2.2); say(mouse.matches ? words.hello : words.helloTouch, 5); }, 450);
  else say(mouse.matches ? words.hello : words.helloTouch, 6);
}
