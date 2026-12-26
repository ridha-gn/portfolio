// The first screen. The page shows a still picture of the avatar first; this small script
// swaps it for the live 3D one once the page is up. Without WebGL the picture simply stays.
const room = document.querySelector('[data-room]');

const canDraw = () => {
  if (!('DecompressionStream' in window)) return false;
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return Boolean(gl);
};

if (room) {
  const start = () => {
    if (!canDraw()) return;
    import('./room3d.js').then((scene) => scene.start(room)).catch((error) => console.warn('3D avatar not started:', error));
  };
  const soon = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 200));
  if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { once: true });
}
