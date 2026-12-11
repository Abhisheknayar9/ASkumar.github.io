// Animations for the home page. Each runs only while visible.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function animate(canvas, draw) {
  const g = canvas.getContext('2d');
  let on = false, t = 0;
  const frame = () => { draw(g, t); if (on && !still) { t++; requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(frame); }).observe(canvas);
  draw(g, 0);
  return () => draw(g, t);
}
const INK_A = '#0b8a74', INK_B = '#e0a43a';
function text(g, s, x, y) {
  g.font = '16px Arial'; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x - 4, y - 16, g.measureText(s).width + 8, 22);
  g.fillStyle = '#405953'; g.fillText(s, x, y);
}

// 2. Membrane: pores get finer with depth; water passes, oil is held at the top
animate(document.getElementById('mem-c'), (g, t) => {
  g.clearRect(0, 0, 760, 360);
  [[110, 22, 62], [172, 14, 42], [234, 7, 24]].forEach(([y, r, gap], k) => {
    g.fillStyle = ['#d6e8e2', '#bfdad2', '#a6ccc2'][k]; g.fillRect(40, y, 680, 62);
    g.fillStyle = '#fff';
    for (let x = 40 + gap / 2, i = 0; x < 720 - r; x += gap, i++) {
      g.beginPath(); g.arc(x, y + 31 + (i % 2 ? 8 : -8) * (k < 2 ? 1 : 2), r, 0, 7); g.fill();
    }
  });
  g.fillStyle = '#2f86c9';
  for (let i = 0; i < 90; i++) {
    const y = (i * 47 + t * (1 + i % 3 * .25)) % 340 + 10;
    g.beginPath(); g.arc(50 + (i * 83) % 660 + Math.sin(y / 18 + i) * 6, y, 3.5, 0, 7); g.fill();
  }
  g.fillStyle = INK_B;
  for (let i = 0; i < 16; i++) {
    const r = 9 + i % 3 * 3;
    const y = Math.min((i * 31 + t * .6) % 220, 108 - r);
    g.beginPath(); g.arc(62 + i * 42 + Math.sin(t / 40 + i) * 7, y, r, 0, 7); g.fill();
  }
  text(g, 'Oil–water feed', 40, 24); text(g, 'Filtered water', 40, 330);
});

