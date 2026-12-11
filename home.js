// Soil-inspired membrane: particles are caught by size, then flushed out. Schematic.
(function () {
  const cv = document.getElementById('mem-c'), g = cv.getContext('2d');
  const state = document.getElementById('mem-state'), flux = document.getElementById('mem-flux');
  const W = 900, H = 580, TOP = 150, LH = 100;
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // pores: coarse at the top, fine at the bottom
  const spec = [{ r: 24, gap: 66, rows: 1 }, { r: 14, gap: 44, rows: 2 }, { r: 8, gap: 28, rows: 3 }];
  const layers = spec.map((s, k) => {
    const pores = [];
    for (let row = 0; row < s.rows; row++)
      for (let x = s.gap / 2 + (row % 2) * s.gap / 2; x < W - s.r; x += s.gap)
        pores.push({ x: x + (rnd() - .5) * s.gap * .25, y: TOP + k * LH + (row + .5) * LH / s.rows + (rnd() - .5) * 8, r: s.r * (.85 + rnd() * .3), full: false });
    return pores;
  });

  // pre-draw the membrane body once
  const body = document.createElement('canvas'); body.width = W; body.height = H;
  (function () {
    const b = body.getContext('2d');
    ['#d9d4c7', '#c6c0b0', '#b0a998'].forEach((c, k) => {
      b.fillStyle = c; b.fillRect(0, TOP + k * LH, W, LH);
      for (let i = 0; i < 2600; i++) {
        b.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(70,60,40,.16)';
        b.beginPath(); b.arc(rnd() * W, TOP + k * LH + rnd() * LH, .6 + rnd() * (3 - k * .7), 0, 7); b.fill();
      }
    });
    // channels linking pores to the layer below
    b.strokeStyle = '#e9f4fb'; b.lineCap = 'round';
    layers.forEach((pores, k) => pores.forEach(p => {
      const next = (layers[k + 1] || []).reduce((best, q) => !best || Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? q : best, null);
      const to = next || { x: p.x, y: TOP + 3 * LH };
      b.lineWidth = [9, 6, 3.5][k]; b.beginPath(); b.moveTo(p.x, p.y);
      b.quadraticCurveTo(p.x + (rnd() - .5) * 30, (p.y + to.y) / 2, to.x, to.y); b.stroke();
      b.beginPath(); b.moveTo(p.x, p.y); b.lineTo(p.x, p.y - p.r - 10); b.stroke();
    }));
    layers.flat().forEach(p => {
      const s = b.createRadialGradient(p.x - p.r * .3, p.y - p.r * .3, 1, p.x, p.y, p.r);
      s.addColorStop(0, '#ffffff'); s.addColorStop(1, '#cfe6f4');
      b.fillStyle = s; b.beginPath(); b.ellipse(p.x, p.y, p.r * 1.08, p.r * .94, rnd(), 0, 7); b.fill();
      b.strokeStyle = 'rgba(80,66,40,.35)'; b.lineWidth = 1.2; b.stroke();
    });
  })();

  const near = (pores, x) => {
    const options = pores.slice().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, 3);
    return options[Math.floor(Math.random() * options.length)];
  };
  let dirt = [], water = [], mode = 'filter', clock = 0, spawn = 0;
  const capacity = 46;

  // a particle of class k travels through coarser layers and lodges in layer k
  function addDirt() {
    const k = [0, 0, 1, 1, 2, 2, 2][Math.floor(Math.random() * 7)];
    const free = layers[k].filter(p => !p.full);
    if (!free.length) return;
    const home = free[Math.floor(Math.random() * free.length)];
    home.full = true;
    const path = [{ x: home.x + (Math.random() - .5) * 90, y: -20 }];
    for (let j = 0; j < k; j++) { const p = near(layers[j], home.x); path.push({ x: p.x, y: p.y }); }
    path.push({ x: home.x, y: home.y });
    dirt.push({ path, i: 1, x: path[0].x, y: path[0].y, r: [18, 10.5, 6][k] * (.92 + Math.random() * .12), home, stuck: false, wait: 0, hue: 30 + Math.random() * 12, gone: false });
  }
  function addWater(up) {
    const x = 20 + Math.random() * (W - 40);
    const path = [{ x, y: -10 }];
    layers.forEach(pores => { const p = near(pores, x); path.push({ x: p.x, y: p.y }); });
    path.push({ x: path[3].x + (Math.random() - .5) * 30, y: H + 10 });
    if (up) path.reverse();
    water.push({ path, i: 1, x: path[0].x, y: path[0].y, up });
  }
  function move(o, speed) {
    const t = o.path[o.i]; if (!t) return true;
    const dx = t.x - o.x, dy = t.y - o.y, d = Math.hypot(dx, dy);
    if (d <= speed) { o.x = t.x; o.y = t.y; o.i++; return o.i >= o.path.length; }
    o.x += dx / d * speed; o.y += dy / d * speed; return false;
  }
  const fill = () => Math.min(1, dirt.filter(d => d.stuck).length / capacity);

  function startCleaning() {
    if (mode !== 'filter') return;
    mode = 'clean'; clock = 0; water = [];
    dirt.forEach(d => {
      // back along the way it came, then out with the sideways rinse
      const back = d.path.slice(0, d.i).reverse().slice(0, -1);
      d.path = [{ x: d.x, y: d.y }, ...back, { x: d.x, y: 40 + Math.random() * 80 }, { x: W + 60, y: 20 + Math.random() * 90 }];
      d.i = 1; d.stuck = false; d.wait = d.stuckBefore ? 10 + (TOP + 3 * LH - d.y) * .35 + Math.random() * 50 : 0;
      d.home.full = false;
    });
  }

  function step() {
    clock++;
    const f = fill();
    if (mode === 'filter') {
      if (--spawn <= 0 && dirt.length < capacity + 6) { addDirt(); spawn = 9; }
      if (Math.random() < .75 - .55 * f) addWater(false);
      dirt.forEach(d => { if (!d.stuck && move(d, 2.4 - 1.1 * f)) { d.stuck = d.stuckBefore = true; } });
      water = water.filter(w => !move(w, 4.2 - 2.6 * f));
      if (f >= .92 || clock > 900) startCleaning();
    } else {
      if (clock < 230 && Math.random() < .95) addWater(true);
      dirt.forEach(d => { if (d.wait > 0) d.wait--; else if (move(d, d.y < TOP ? 6 : 3.6)) d.gone = true; });
      dirt = dirt.filter(d => !d.gone);
      water = water.filter(w => !move(w, 7));
      if (!dirt.length && !water.length) { mode = 'filter'; clock = 0; spawn = 30; }
    }
  }

  function label(text, x, y) {
    g.font = '600 17px "Schibsted Grotesk", Arial';
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x - 6, y - 17, g.measureText(text).width + 12, 24);
    g.fillStyle = '#14171a'; g.fillText(text, x, y);
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    const feed = g.createLinearGradient(0, 0, 0, TOP);
    feed.addColorStop(0, '#dcecf6'); feed.addColorStop(1, mode === 'clean' ? '#eef8fd' : '#e4e6dc');
    g.fillStyle = feed; g.fillRect(0, 0, W, TOP);
    g.fillStyle = '#eef7fd'; g.fillRect(0, TOP + 3 * LH, W, H);
    g.drawImage(body, 0, 0);
    water.forEach(w => {
      g.fillStyle = w.up ? '#35a7e8' : '#2f7fc4';
      g.beginPath(); g.ellipse(w.x, w.y, 2.8, w.up ? 6 : 4, 0, 0, 7); g.fill();
    });
    dirt.forEach(d => {
      const s = g.createRadialGradient(d.x - d.r * .35, d.y - d.r * .4, 1, d.x, d.y, d.r);
      s.addColorStop(0, `hsl(${d.hue + 12},90%,72%)`); s.addColorStop(.6, `hsl(${d.hue},72%,44%)`); s.addColorStop(1, `hsl(${d.hue - 8},65%,24%)`);
      g.fillStyle = s; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill();
    });
    label(mode === 'clean' ? 'Rinse carries particles away →' : 'Feed with particles and oil', 18, 28);
    label('Coarse pores', 18, TOP + 22); label('Medium pores', 18, TOP + LH + 22); label('Fine pores', 18, TOP + 2 * LH + 22);
    label(mode === 'clean' ? 'Cleaning flow pushed upward ↑' : 'Clean water', 18, H - 16);
    state.textContent !== (mode === 'clean' ? 'Cleaning' : 'Filtering') && (state.textContent = mode === 'clean' ? 'Cleaning' : 'Filtering');
    const held = mode === 'clean' ? Math.min(1, dirt.filter(d => d.y >= TOP).length / capacity) : fill();
    flux.style.width = Math.round((1 - .75 * held) * 100) + '%';
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false, running = false;
  function loop() {
    if (!visible || still) { running = false; return; }
    step(); draw(); requestAnimationFrame(loop);
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !running) { running = true; loop(); } }).observe(cv);
  document.getElementById('mem-clean').addEventListener('click', () => {
    startCleaning();
    if (still) { dirt = []; water = []; mode = 'filter'; clock = 0; draw(); }
  });
  for (let i = 0; i < 260; i++) step(); // start part-way through a cycle
  draw();
})();
