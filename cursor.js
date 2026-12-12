// Cursor: a small gold nanoparticle. Desktop mouse only; off for reduced motion.
(function () {
  if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('gold-cursor');
  const dot = document.createElement('div');
  dot.className = 'gold-dot'; dot.setAttribute('aria-hidden', 'true');
  document.body.appendChild(dot);
  let x = -50, y = -50, tx = -50, ty = -50, scale = 1, goal = 1, running = false, shown = false;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY;
    goal = e.target.closest && e.target.closest('a,button,summary,input,label,.zoom') ? 1.9 : 1;
    if (!shown) { x = tx; y = ty; shown = true; dot.style.opacity = 1; }
    if (!running) { running = true; requestAnimationFrame(tick); }
  });
  addEventListener('pointerdown', () => goal *= .7);
  addEventListener('pointerup', () => goal = 1);
  document.addEventListener('pointerleave', () => { dot.style.opacity = 0; shown = false; });
  function tick() {
    x += (tx - x) * .35; y += (ty - y) * .35; scale += (goal - scale) * .2;
    dot.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${scale})`;
    if (Math.abs(tx - x) + Math.abs(ty - y) > .1 || Math.abs(goal - scale) > .01) requestAnimationFrame(tick); else running = false;
  }
})();
