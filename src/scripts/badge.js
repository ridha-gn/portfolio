// The access badge: it swings on its lanyard like a pendulum, leans toward the cursor and flips.
// Without this script the badge still hangs, reads and flips (the switch under it is plain HTML and CSS).
const rig = document.querySelector('[data-badge]');

if (rig) {
  const card = rig.querySelector('.card');
  const flip = rig.querySelector('[data-flip]');
  const hint = rig.querySelector('[data-hint]');
  const stillPlease = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  const STIFFNESS = 30;   // pull back to vertical
  const DAMPING = 1.9;    // air resistance
  const MAX_SWING = 26;   // degrees
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  let angle = 0, speed = 0;                 // swing, in degrees and degrees per second
  let tiltX = 0, tiltY = 0, wantX = 0, wantY = 0;
  let glareX = 50, glareY = 28, wantGX = 50, wantGY = 28;
  let held = null;                          // the drag in progress, if any
  let frame = 0, before = 0, visible = true;

  const paint = () => {
    rig.style.setProperty('--swing', angle.toFixed(2));
    rig.style.setProperty('--rx', tiltX.toFixed(2));
    rig.style.setProperty('--ry', tiltY.toFixed(2));
    rig.style.setProperty('--gx', glareX.toFixed(1));
    rig.style.setProperty('--gy', glareY.toFixed(1));
  };

  const step = (now) => {
    const dt = Math.min((now - before) / 1000, 0.034);
    before = now;
    if (!held) {
      speed += (-STIFFNESS * angle - DAMPING * speed) * dt;
      angle += speed * dt;
    }
    const ease = Math.min(1, dt * 9);
    tiltX += (wantX - tiltX) * ease;
    tiltY += (wantY - tiltY) * ease;
    glareX += (wantGX - glareX) * ease;
    glareY += (wantGY - glareY) * ease;
    paint();
    const resting = !held && Math.abs(angle) < 0.03 && Math.abs(speed) < 0.03
      && Math.abs(wantX - tiltX) < 0.03 && Math.abs(wantY - tiltY) < 0.03;
    frame = resting || !visible ? 0 : requestAnimationFrame(step);
  };
  const wake = () => {
    if (frame || stillPlease.matches || !visible) return;
    before = performance.now();
    frame = requestAnimationFrame(step);
  };

  // Where the lanyard is attached: the top centre of the rig.
  const pivot = () => {
    const box = rig.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top };
  };
  const bearing = (event, p) => Math.atan2(event.clientX - p.x, event.clientY - p.y) * 180 / Math.PI;

  const setFlipped = (on) => {
    flip.checked = on;
    rig.classList.toggle('is-flipped', on);
  };
  flip.addEventListener('change', () => setFlipped(flip.checked));
  setFlipped(flip.checked);

  card.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const p = pivot();
    held = { id: event.pointerId, p, from: angle, grab: bearing(event, p), x: event.clientX, y: event.clientY, travel: 0, at: performance.now(), lastAngle: angle, lastAt: performance.now() };
    if (!stillPlease.matches) {
      card.setPointerCapture(event.pointerId);
      card.classList.add('is-held');
      wake();
    }
  });

  card.addEventListener('pointermove', (event) => {
    if (!held || held.id !== event.pointerId) return;
    held.travel += Math.hypot(event.clientX - held.x, event.clientY - held.y);
    held.x = event.clientX;
    held.y = event.clientY;
    if (stillPlease.matches) return;
    // A positive CSS rotation sends the card to the left, so the pointer's bearing is subtracted.
    const next = clamp(held.from + held.grab - bearing(event, held.p), -MAX_SWING, MAX_SWING);
    const now = performance.now();
    const dt = Math.max((now - held.lastAt) / 1000, 0.001);
    speed = clamp((next - held.lastAngle) / dt, -400, 400) * 0.6 + speed * 0.4;
    held.lastAngle = next;
    held.lastAt = now;
    angle = next;
  });

  const release = (event) => {
    if (!held || held.id !== event.pointerId) return;
    const quick = performance.now() - held.at < 500;
    const tap = held.travel < 7 && quick && event.type === 'pointerup';
    if (performance.now() - held.lastAt > 80) speed = 0;
    held = null;
    card.classList.remove('is-held');
    if (tap) setFlipped(!flip.checked);
    wake();
  };
  card.addEventListener('pointerup', release);
  card.addEventListener('pointercancel', release);
  // If the browser takes the pointer away without a pointerup, let go as well, so the badge never stays stuck to the cursor.
  card.addEventListener('lostpointercapture', release);

  if (!stillPlease.matches) {
    hint.textContent = hint.dataset.hintDrag;

    // Lean toward the cursor, wherever it is, while the badge is on screen.
    window.addEventListener('pointermove', (event) => {
      if (!visible || !finePointer.matches || event.pointerType !== 'mouse') return;
      const box = card.getBoundingClientRect();
      const nx = clamp((event.clientX - (box.left + box.width / 2)) / (innerWidth * 0.45), -1, 1);
      const ny = clamp((event.clientY - (box.top + box.height / 2)) / (innerHeight * 0.55), -1, 1);
      wantY = nx * 13;
      wantX = -ny * 9;
      wantGX = 50 + nx * 42;
      wantGY = 32 + ny * 34;
      wake();
    });
    document.documentElement.addEventListener('pointerleave', () => {
      wantX = 0; wantY = 0; wantGX = 50; wantGY = 28;
      wake();
    });

    // A cursor that sweeps across the badge gives it a small push.
    card.addEventListener('pointerenter', (event) => {
      if (held || event.pointerType !== 'mouse') return;
      speed += clamp(-(event.movementX || 0) * 2.2, -70, 70);
      wake();
    });

    // Rest while off screen; arrive with a swing the first time it is seen.
    let greeted = false;
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !greeted) {
        greeted = true;
        angle = 6;
        speed = -14;
      }
      if (visible) wake();
    }, { threshold: 0.05 }).observe(rig);
  }
}
