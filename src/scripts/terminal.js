// Types the command in the terminal and prints the answer line by line, once, when the terminal comes into view.
// Without this script, or with reduced motion, the whole text is simply there.
const term = document.querySelector('[data-term]');

if (term && !matchMedia('(prefers-reduced-motion: reduce)').matches && term.getBoundingClientRect().top > innerHeight) {
  const typed = term.querySelector('[data-typed]'), command = typed.textContent;
  const lines = [...term.querySelectorAll('.t-line')].slice(1);
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  typed.textContent = '';
  for (const line of lines) line.classList.add('is-waiting');

  const print = async () => {
    await wait(350);
    for (let i = 1; i <= command.length; i += 1) { typed.textContent = command.slice(0, i); await wait(75); }
    await wait(260);
    for (const line of lines) { line.classList.remove('is-waiting'); await wait(65); }
  };
  new IntersectionObserver((seen, watcher) => {
    if (!seen.some((x) => x.isIntersecting)) return;
    watcher.disconnect();
    print();
  }, { threshold: 0.35 }).observe(term);
  // Printing the page shows everything.
  addEventListener('beforeprint', () => { typed.textContent = command; for (const line of lines) line.classList.remove('is-waiting'); });
}
