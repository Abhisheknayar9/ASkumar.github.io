// About-page photos: one slides out while the next slides in. Pauses on hover; manual dots.
(function () {
  const box = document.getElementById('slides'); if (!box) return;
  const imgs = [...box.querySelectorAll('img')], dots = [...document.querySelectorAll('.dots button')];
  const cap = document.getElementById('slide-caption');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0, timer = null;
  function go(n) {
    if (n === i) return;
    const prev = imgs[i]; i = n;
    prev.classList.remove('on'); prev.classList.add('out');
    setTimeout(() => prev.classList.remove('out'), 1500);
    imgs[i].classList.add('on');
    dots.forEach((d, k) => d.setAttribute('aria-pressed', k === i));
    cap.textContent = imgs[i].dataset.caption;
  }
  const next = () => go((i + 1) % imgs.length);
  const start = () => { if (!still && !timer) timer = setInterval(next, 4800); };
  const stop = () => { clearInterval(timer); timer = null; };
  dots.forEach((d, k) => d.addEventListener('click', () => { stop(); go(k); }));
  box.addEventListener('pointerenter', stop); box.addEventListener('pointerleave', start);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  start();
})();
