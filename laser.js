// Laser-pointer cursor: a bright green dot with a glowing, fading beam trail. Desktop mouse only.
(function () {
  if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('laser');
  const c = document.createElement('canvas');
  c.className = 'laser-canvas'; c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const g = c.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size(); addEventListener('resize', size);
  const trail = []; let x = -100, y = -100, tx = -100, ty = -100, on = false, big = 0, press = 0, running = false;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY; on = true;
    big = e.target.closest && e.target.closest('a,button,summary,input,label,.zoom') ? 1 : 0;
    if (!running) { running = true; requestAnimationFrame(frame); }
  });
  addEventListener('pointerdown', () => press = 1); addEventListener('pointerup', () => press = 0);
  document.addEventListener('pointerleave', () => { on = false; });
  function frame() {
    x += (tx - x) * .55; y += (ty - y) * .55;
    trail.push({ x, y, t: performance.now() });
    while (trail.length && performance.now() - trail[0].t > 380) trail.shift();
    g.clearRect(0, 0, w, h);
    if (on) {
      g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i], f = 1 - (performance.now() - b.t) / 380;
        [[12, .12], [5, .35], [1.8, .95]].forEach(([lw, al], k) => {
          g.strokeStyle = k === 2 ? `rgba(225,255,238,${al * f})` : `rgba(30,255,120,${al * f})`;
          g.lineWidth = lw * f + .4; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
        });
      }
      const r = 9 + big * 7 + press * 4, s = g.createRadialGradient(x, y, 0, x, y, r * 3.2);
      s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(.12, 'rgba(210,255,230,.95)');
      s.addColorStop(.35, 'rgba(40,255,125,.45)'); s.addColorStop(1, 'rgba(20,230,100,0)');
      g.fillStyle = s; g.beginPath(); g.arc(x, y, r * 3.2, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    if (on || trail.length) requestAnimationFrame(frame); else running = false;
  }
})();
