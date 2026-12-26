// The GitHub calendar: starts at the latest weeks on a small screen, and says how many contributions a day has.
const box = document.querySelector('[data-calendar]');

if (box) {
  const words = JSON.parse(box.dataset.words), tip = box.querySelector('[data-tip]'), scroller = box.querySelector('.calendar-scroll');
  const date = new Intl.DateTimeFormat(words.lang === 'en' ? 'en-GB' : words.lang, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
  const days = [...box.querySelectorAll('[data-days] rect')], first = Date.parse(`${words.first}T00:00:00Z`);
  let current = null;

  const hide = () => {
    current?.classList.remove('is-on');
    current = null;
    tip.hidden = true;
  };
  const show = (day) => {
    if (day === current) return;
    current?.classList.remove('is-on');
    current = day;
    day.classList.add('is-on');
    const n = Number(day.dataset.n || 0);
    const when = date.format(new Date(first + days.indexOf(day) * 864e5)).replace(/^1 /, words.lang === 'fr' ? '1er ' : '1 ');
    tip.textContent = (n === 0 ? words.none : n === 1 ? words.one : words.many).replace('{n}', n.toLocaleString(words.lang)).replace('{d}', when);
    tip.hidden = false;
    const frame = box.getBoundingClientRect(), cell = day.getBoundingClientRect(), half = tip.offsetWidth / 2;
    const middle = Math.min(Math.max(cell.left + cell.width / 2 - frame.left, half + 8), frame.width - half - 8);
    tip.style.left = `${middle}px`;
    tip.style.top = `${cell.top - frame.top}px`;
  };

  // The gaps between two squares belong to the nearest one, so the pointer never falls between them.
  const find = (event) => {
    const hit = event.target.closest('[data-days] rect');
    if (hit) show(hit); else if (!event.target.closest('.calendar-scroll svg')) hide();
  };
  scroller.addEventListener('pointermove', find);
  scroller.addEventListener('pointerdown', find);
  scroller.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') hide(); });
  scroller.addEventListener('scroll', hide, { passive: true });
  document.addEventListener('pointerdown', (event) => { if (!box.contains(event.target)) hide(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') hide(); });

  const latest = () => { scroller.scrollLeft = scroller.scrollWidth; };
  latest();
  addEventListener('resize', latest, { passive: true });
}
