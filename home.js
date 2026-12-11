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

// 1. MDIW: two inks -> layer multipliers -> one multilayer line
const slider = document.getElementById('mdiw-n');
const redrawInk = animate(document.getElementById('mdiw-c'), (g, t) => {
  const n = +slider.value, layers = 2 ** (n + 1);
  document.getElementById('mdiw-out').textContent = layers + ' layers per line';
  g.clearRect(0, 0, 760, 360);
  const flow = (pts, color, w) => {
    g.lineCap = 'butt'; g.lineJoin = 'round';
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p));
    g.strokeStyle = color; g.lineWidth = w; g.setLineDash([]); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.setLineDash([4, 18]); g.lineDashOffset = -t; g.stroke(); g.setLineDash([]);
  };
  flow([[30, 70], [130, 70], [200, 150], [240, 150]], INK_A, 40);
  flow([[30, 270], [130, 270], [200, 190], [240, 190]], INK_B, 40);
  // channel: the number of stripes doubles after every multiplier
  const x0 = 240, x1 = 560, seg = (x1 - x0) / (n + 1);
  for (let k = 0; k <= n; k++) {
    const count = 2 ** (k + 1), h = 80 / count;
    for (let i = 0; i < count; i++) { g.fillStyle = i % 2 ? INK_B : INK_A; g.fillRect(x0 + k * seg, 130 + i * h, seg + 1, h + .3); }
    if (k) { g.fillStyle = '#102923'; g.fillRect(x0 + k * seg - 1.5, 122, 3, 96); }
  }
  g.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 12; i++) g.fillRect(x0 + (i * 28 + t * 1.5) % (x1 - x0), 140 + (i * 23) % 60, 7, 2);
  // nozzle tip and printed line
  g.strokeStyle = '#102923'; g.lineWidth = 3; g.beginPath();
  g.moveTo(240, 128); g.lineTo(560, 128); g.lineTo(640, 158); g.moveTo(240, 212); g.lineTo(560, 212); g.lineTo(640, 182); g.stroke();
  const h = 24 / layers;
  for (let i = 0; i < layers; i++) { g.fillStyle = i % 2 ? INK_B : INK_A; g.fillRect(560 + 80, 158 + i * h, 100, h + .3); }
  text(g, 'Ink A', 30, 38); text(g, 'Ink B', 30, 316); text(g, 'Layer multipliers', 330, 110); text(g, 'Printed line', 645, 145);
});
slider.addEventListener('input', redrawInk);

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

// 3. Meta-composite: light in, heat out (concept only)
const sun = document.getElementById('sun');
let warmth = 0;
const redrawSun = animate(document.getElementById('meta-c'), (g, t) => {
  const lit = sun.getAttribute('aria-pressed') === 'true';
  warmth = still ? +lit : Math.max(0, Math.min(1, warmth + (lit ? .008 : -.008)));
  g.clearRect(0, 0, 760, 360);
  if (lit) {
    g.strokeStyle = '#e7a91f'; g.lineWidth = 3; g.setLineDash([16, 10]); g.lineDashOffset = -t;
    for (let x = 150; x <= 610; x += 66) { g.beginPath(); g.moveTo(x - 50, 20); g.lineTo(x, 180); g.stroke(); }
    g.setLineDash([]);
  }
  for (let layer = 0; layer < 4; layer++) {
    for (let i = 0; i < 12; i++) {
      const x = 120 + i * 44 + (layer % 2) * 12, y = 190 + layer * 30;
      g.fillStyle = `rgb(${40 + warmth * (190 - layer * 20)},${89 - warmth * 10},${83 - warmth * 50})`;
      g.beginPath(); g.roundRect(x, y, 40, 28, 14); g.fill();
      g.fillStyle = '#ffd27a'; g.globalAlpha = .45 + .55 * warmth;
      g.beginPath(); g.arc(x + 14 + (i * 7 + layer * 5) % 14, y + 14, 4, 0, 7); g.fill(); g.globalAlpha = 1;
    }
  }
  g.strokeStyle = `rgba(210,80,40,${warmth})`; g.lineWidth = 2;
  for (let x = 80; x <= 690; x += 610) for (let j = 0; j < 3; j++) {
    g.beginPath();
    for (let y = 300; y > 190; y -= 6) g.lineTo(x + (j - 1) * 14 + Math.sin(y / 12 + t / 12) * 4, y);
    g.stroke();
  }
  text(g, lit ? 'Light absorbed, composite warms' : 'Light off, composite cools', 40, 345);
});
sun.addEventListener('click', () => {
  const lit = sun.getAttribute('aria-pressed') !== 'true';
  sun.setAttribute('aria-pressed', lit); sun.textContent = lit ? 'Light on' : 'Light off'; redrawSun();
});
