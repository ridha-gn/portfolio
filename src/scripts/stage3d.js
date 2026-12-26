// Keeps a 3D canvas sharp but light: sizes it, lowers the quality on slow machines, rests when nobody looks.
const coarse = matchMedia('(pointer: coarse)');

export function makeStage({ canvas, renderer, scene, camera, frame, layout }) {
  // Quality steps, best first: share of the screen's own pixels, and shadows on or off.
  const steps = [[1, true], [0.75, true], [0.6, false], [0.42, false]];
  let step = 0, slow = 0, seen = 0, running = false, before = 0, id = 0, width = 0, height = 0;

  const resize = () => {
    const box = layout(camera);
    if (!box.width || !box.height) return;
    width = box.width; height = box.height;
    const [share, shadows] = steps[step];
    const most = coarse.matches ? 1.75 : 2;
    const limit = Math.sqrt(2.6e6 / (width * height));
    renderer.setPixelRatio(Math.max(0.5, Math.min(devicePixelRatio || 1, most, limit) * share));
    renderer.shadowMap.enabled = shadows;
    renderer.setSize(width, height, false);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    camera.updateProjectionMatrix();
  };
  const draw = () => renderer.render(scene, camera);

  const loop = (now) => {
    id = requestAnimationFrame(loop);
    const gap = now - before;
    before = now;
    frame(Math.min(gap / 1000, 0.05));
    draw();
    // Ignore the first frames (shaders warm up) and long gaps (the tab was asleep).
    seen += 1;
    if (seen < 30 || gap > 1500) return;
    slow = gap > 40 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 14 && step < steps.length - 1) {
      step += 1; slow = 0; seen = 0;
      resize();
    }
  };
  return {
    resize, draw,
    get size() { return { width, height }; },
    get running() { return running; },
    play() {
      if (running) return;
      running = true; seen = 0; slow = 0; before = performance.now();
      id = requestAnimationFrame(loop);
    },
    rest() { running = false; cancelAnimationFrame(id); },
  };
}
