// Meta-composite: bare vs molecularly engineered copper nanoparticle. Illustrative model.
(function () {
  const sun = document.getElementById('sun');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = 56, H = 52, CX = 28, CY = 26;
  const STOPS = [[12, 10, 38], [66, 16, 104], [147, 38, 103], [221, 81, 58], [252, 165, 10], [252, 255, 164]];
  function colour(v) {
    v = Math.max(0, Math.min(.999, v)) * (STOPS.length - 1);
    const i = Math.floor(v), f = v - i;
    return STOPS[i].map((c, k) => c + (STOPS[i + 1][k] - c) * f);
  }
  function panel(id, engineered) {
    const cv = document.getElementById(id), g = cv.getContext('2d');
    const small = document.createElement('canvas'); small.width = W; small.height = H;
    const sg = small.getContext('2d'), img = sg.createImageData(W, H);
    let T = new Float32Array(W * H), U = new Float32Array(W * H);
    const power = engineered ? 1.7 : 1;
    return {
      history: [],
      step(lit) {
        for (let n = 0; n < 2; n++) {
          for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
            const i = y * W + x;
            const source = lit && Math.hypot(x - CX, y - CY) < 14 ? .0105 * power : 0;
            U[i] = T[i] + .22 * (T[i - 1] + T[i + 1] + T[i - W] + T[i + W] - 4 * T[i]) - .004 * T[i] + source;
          }
          [T, U] = [U, T];
        }
        this.history.push(T[CY * W + CX]);
        if (this.history.length > 600) this.history.shift();
      },
      draw(lit, t) {
        for (let i = 0; i < W * H; i++) {
          const [r, gr, b] = colour(T[i] / 3.067);
          img.data.set([r, gr, b, 255], i * 4);
        }
        sg.putImageData(img, 0, 0);
        g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, 560, 520);
        const x = 280, y = 260;
        const ball = (r, light, dark) => {
          const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
          s.addColorStop(0, light); s.addColorStop(1, dark);
          g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        };
        if (lit) { // incoming light
          g.strokeStyle = '#ffe27a'; g.lineWidth = 3;
          for (let k = -1; k <= 1; k++) {
            g.beginPath();
            for (let s = 0; s <= 120; s += 3) {
              const w = Math.sin((s - t * 2) / 7) * 6;
              g.lineTo(x + k * 55 - 40 + s * .3 + w, 20 + s);
            }
            g.stroke();
          }
        }
        if (engineered) {
          // ligands anchored on the oxide shell
          g.lineWidth = 3;
          for (let k = 0; k < 14; k++) {
            const a = k / 14 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
            g.strokeStyle = '#bfe9ff'; g.beginPath(); g.moveTo(x + c * 98, y + s * 98);
            g.quadraticCurveTo(x + c * 118 - s * 14, y + s * 118 + c * 14, x + c * 138, y + s * 138); g.stroke();
            g.fillStyle = '#6fd0ff'; g.beginPath(); g.arc(x + c * 138, y + s * 138, 7, 0, 7); g.fill();
            if (lit) { // electron moving from ligand to metal (LMCT)
              const f = (t / 70 + k * .23) % 1, r = 138 - f * 48;
              g.fillStyle = '#fff'; g.beginPath(); g.arc(x + c * r, y + s * r, 4, 0, 7); g.fill();
            }
          }
          ball(100, '#8d6b5c', '#2b1a17'); // oxide layer
        }
        ball(72, '#ffd0a8', '#9a4a22'); // copper core
        if (lit) { // plasmon: electron cloud sloshing across the core
          const dx = Math.sin(t / 6) * 16;
          g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.setLineDash([6, 6]);
          g.beginPath(); g.ellipse(x + dx, y, 70, 66, 0, 0, 7); g.stroke(); g.setLineDash([]);
        }
        g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillStyle = '#2a1207'; g.fillText('Cu', x, y + 8);
        g.textAlign = 'left'; g.font = '19px Arial'; g.fillStyle = '#fff';
        g.fillText(engineered ? 'Cu core · oxide layer · ligands' : 'Bare Cu nanoparticle', 18, 500);
        const key = g.createLinearGradient(400, 0, 540, 0);
        STOPS.forEach((c, i) => key.addColorStop(i / 5, `rgb(${c})`));
        g.fillStyle = key; g.fillRect(400, 484, 140, 14); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(400, 484, 140, 14);
        g.fillStyle = '#fff'; g.font = '15px Arial'; g.fillText('cool', 400, 476); g.fillText('hot', 516, 476);
      }
    };
  }
  const bare = panel('bare-c', false), eng = panel('eng-c', true);
  const cc = document.getElementById('curve-c'), c = cc.getContext('2d');
  function curve() {
    c.clearRect(0, 0, 1140, 300);
    c.strokeStyle = '#102923'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(60, 30); c.lineTo(60, 260); c.lineTo(1110, 260); c.stroke();
    c.font = '20px Arial'; c.fillStyle = '#405953';
    c.fillText('Temperature (relative)', 72, 38); c.fillText('Time →', 1030, 288);
    [[bare, '#7b8f89', 'Without', 660], [eng, '#d9480f', 'With molecular engineering', 820]].forEach(([p, color, name, lx]) => {
      c.strokeStyle = color; c.lineWidth = 4; c.beginPath();
      p.history.forEach((v, i) => c.lineTo(60 + i * 1.74, 260 - v / 3.067 * 185));
      c.stroke(); c.fillStyle = color; c.fillRect(lx, 26, 22, 6); c.fillStyle = '#102923'; c.fillText(name, lx + 30, 36);
    });
  }
  let t = 0, visible = false, running = false;
  const lit = () => sun.getAttribute('aria-pressed') === 'true';
  function paint() { bare.draw(lit(), t); eng.draw(lit(), t); curve(); }
  function advance() { t++; bare.step(lit()); eng.step(lit()); }
  function loop() {
    if (!visible) { running = false; return; }
    advance(); paint(); requestAnimationFrame(loop);
  }
  function settle() { for (let i = 0; i < 600; i++) advance(); paint(); }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !still && !running) { running = true; loop(); }
  }, { threshold: .1 }).observe(document.getElementById('metacomposite').querySelector('.pair'));
  sun.addEventListener('click', () => {
    sun.setAttribute('aria-pressed', !lit()); sun.textContent = lit() ? 'Light on' : 'Light off';
    if (still) settle();
  });
  if (still) settle(); else paint();
})();
