// Opens the game when a "Play" button is pressed. The game itself is only downloaded then.
const box = document.querySelector('[data-game]');
let game, making;

const open = async () => {
  if (box.open) return;
  box.showModal();
  document.documentElement.classList.add('is-playing');
  dispatchEvent(new Event('game:open'));
  const loading = box.querySelector('[data-loading]');
  try {
    // Keep the promise, so pressing Play twice on a slow line does not build two games. A failed try is forgotten.
    making ??= import('./game.js').then((m) => m.createGame(box)).catch((error) => { making = undefined; throw error; });
    game = await making;
    if (box.open) game.welcome();
  } catch (error) {
    console.warn('Game not started:', error);
    loading.textContent = loading.dataset.failed;
  }
};

if (box) {
  document.querySelectorAll('[data-play]').forEach((button) => button.addEventListener('click', open));
  box.querySelector('[data-quit]').addEventListener('click', () => box.close());
  box.querySelector('[data-leave]').addEventListener('click', () => box.close());
  box.addEventListener('close', () => {
    game?.stop();
    document.documentElement.classList.remove('is-playing');
    dispatchEvent(new Event('game:close'));
  });
}
