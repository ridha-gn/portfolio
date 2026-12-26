// Navigation: close the small-screen menu when it is no longer needed,
// and mark the section being read in the navigation and in a case study's table of contents.
const menu = document.querySelector('.nav-menu');

if (menu) {
  const close = () => { menu.open = false; };
  menu.addEventListener('click', (event) => { if (event.target.closest('a')) close(); });
  document.addEventListener('click', (event) => { if (menu.open && !menu.contains(event.target)) close(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      close();
      menu.querySelector('summary').focus();
    }
  });
}

// Mark the link of the section being read: the last one whose top has passed a line under the menu bar.
// Close to the end of the page the line slides down, so short last sections get their turn too.
const parts = [];
let asked = null; // a section that was just chosen in a menu stays marked until the reader scrolls

function follow(links, idOf) {
  const byId = new Map();
  for (const link of links) {
    const id = idOf(link), section = id && document.getElementById(id);
    if (!section) continue;
    if (!byId.has(id)) byId.set(id, { id, section, links: [] });
    byId.get(id).links.push(link);
  }
  if (byId.size) parts.push([...byId.values()]);
}

function mark() {
  const view = innerHeight, left = document.documentElement.scrollHeight - scrollY - view;
  const line = 150 + (view - 150) * Math.max(0, 1 - left / (view * 0.5));
  for (const list of parts) {
    let current = list.find((x) => x.id === asked);
    if (!current) for (const x of list) if (x.section.getBoundingClientRect().top <= line) current = x;
    for (const x of list) {
      for (const link of x.links) if (x === current) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
    }
  }
}

follow(document.querySelectorAll('[data-nav]'), (link) => link.dataset.nav);
follow(document.querySelectorAll('.toc a'), (link) => link.getAttribute('href').slice(1));

if (parts.length) {
  let waiting = false;
  const soon = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; mark(); });
  };
  const chosen = () => { asked = location.hash.slice(1) || null; soon(); };
  for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(type, () => { asked = null; }, { passive: true });
  addEventListener('scroll', soon, { passive: true });
  addEventListener('resize', soon, { passive: true });
  addEventListener('hashchange', chosen);
  // The same link pressed twice changes no address, so listen to the click as well.
  document.addEventListener('click', (event) => {
    const hash = event.target.closest?.('a[href^="#"]')?.hash;
    if (hash) { asked = hash.slice(1); soon(); }
  });
  chosen();
}

// The language switch opens the other version at the section being read.
document.querySelector('.lang a')?.addEventListener('click', (event) => {
  const here = document.querySelector('.toc a[aria-current], .nav-links a[aria-current]');
  if (here && scrollY > innerHeight * 0.5) event.currentTarget.hash = here.hash; else event.currentTarget.hash = '';
});
