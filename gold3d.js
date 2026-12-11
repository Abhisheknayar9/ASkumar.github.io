// Hero: green laser aligns gold nanocubes, camera zooms in, cubes twist into chiral particles.
(function () {
  const canvas = document.getElementById('gold-c');
  const text = document.getElementById('gold-text');
  const buttons = document.querySelectorAll('[data-step]');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { text.textContent = 'The 3D view could not load in this browser.'; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1.2, .1, 100);
  scene.add(new THREE.HemisphereLight(0xfff6dd, 0x123a30, .75));
  const key = new THREE.DirectionalLight(0xffffff, .8); key.position.set(3, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9a0, .5); rim.position.set(-5, 2, -3); scene.add(rim);
  const green = new THREE.PointLight(0x2bff88, 0, 6); green.position.set(0, .7, 0); scene.add(green);

  // resin layers
  [0, -.75, -1.5].forEach((y, i) => {
    const g = new THREE.BoxGeometry(5.4, .22, 4.2);
    const m = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: 0x78cdbb, transparent: true, opacity: .3 - i * .06, shininess: 90, depthWrite: false }));
    m.position.y = y - .11; scene.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x9fe8d6, transparent: true, opacity: .55 }));
    e.position.copy(m.position); scene.add(e);
  });

  // one shape shared by all particles: cube -> pinwheel-twisted chiral cube
  const geo = new THREE.BoxGeometry(1, 1, 1, 28, 28, 28);
  const base = Float32Array.from(geo.attributes.position.array);
  const normals = Float32Array.from(geo.attributes.normal.array);
  let shaped = null;
  function shape(m, hand) {
    const tag = m.toFixed(3) + hand;
    if (tag === shaped) return; shaped = tag;
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = base[3 * i], y = base[3 * i + 1], z = base[3 * i + 2];
      const n = [normals[3 * i], normals[3 * i + 1], normals[3 * i + 2]];
      const axis = n[0] ? 0 : n[1] ? 1 : 2;
      const q = [x, y, z];
      const u = q[(axis + 1) % 3] * 2 * n[axis], v = q[(axis + 2) % 3] * 2;
      const r = Math.max(Math.abs(u), Math.abs(v)), a = Math.atan2(v, u);
      const h = m * .13 * Math.cos(4 * a - hand * 3.5 * r) * Math.sin(Math.PI * r);
      x += n[0] * h; y += n[1] * h; z += n[2] * h;
      const t = hand * m * .7 * y, c = Math.cos(t), s = Math.sin(t);
      p.setXYZ(i, c * x - s * z, y, s * x + c * z);
    }
    p.needsUpdate = true; geo.computeVertexNormals();
  }
  const gold = new THREE.MeshPhongMaterial({ color: 0xc98a18, specular: 0xd9bd72, shininess: 45, emissive: 0x241400 });
  const cubes = [], scatter = [[-.3, .2, .5], [.25, -.3, 2.1], [.15, .25, 1.2], [-.2, -.1, 2.7], [.3, .3, .8], [-.35, .2, 1.8], [.2, .15, 2.4], [-.1, -.3, .3], [-.25, -.2, 1.5]];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const mesh = new THREE.Mesh(geo, gold);
    const to = [(c - 1) * 1.15, (r - 1) * 1.25];
    const d = scatter[cubes.length];
    mesh.userData = { to, from: [to[0] + d[0] * 1.6, to[1] + d[1] * 1.8], turn: d[2], middle: r === 1 && c === 1 };
    mesh.scale.setScalar(.52); scene.add(mesh); cubes.push(mesh);
  }

  // laser beam: bright core with two soft glows, entering from the left
  const beam = new THREE.Group();
  [[.025, 0xd8ffe9, 1], [.09, 0x2bff88, .45], [.22, 0x18e070, .16]].forEach(([r, color, opacity]) => {
    const g = new THREE.CylinderGeometry(r, r, 1, 24, 1, true);
    g.rotateZ(Math.PI / 2); g.translate(.5, 0, 0);
    beam.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })));
  });
  beam.position.set(-4.2, .3, 0); scene.add(beam);

  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LOOP = 14;
  let mode = still ? '2' : 'play', time = 0, last = null, visible = false, hand = 1, running = false;
  const now = { laser: 0, align: 0, zoom: 0, morph: 0 };

  function target() {
    if (mode === '0') return { laser: 0, align: 0, zoom: 0, morph: 0 };
    if (mode === '1') return { laser: 1, align: 1, zoom: 0, morph: 0 };
    if (mode === '2') return { laser: 1, align: 1, zoom: 1, morph: 1 };
    const t = time % LOOP, back = 1 - ease((t - 12) / 1.5);
    return { laser: ease((t - 1.2) / 1) * back, align: ease((t - 1.8) / 2) * back, zoom: ease((t - 4.5) / 2) * back, morph: ease((t - 6.5) / 2.5) * back };
  }
  function draw(spin) {
    const { laser, align, zoom, morph } = now;
    shape(morph, hand);
    cubes.forEach(m => {
      const u = m.userData;
      m.position.set(u.from[0] + (u.to[0] - u.from[0]) * align, .3, u.from[1] + (u.to[1] - u.from[1]) * align);
      m.rotation.y = u.turn * (1 - align) + (u.middle ? spin * zoom : 0);
      m.scale.setScalar(u.middle ? .52 + .5 * zoom : .52 - .22 * zoom);
      if (!u.middle) { m.position.x *= 1 + .5 * zoom; m.position.z *= 1 + .3 * zoom; }
    });
    beam.scale.x = Math.max(.001, laser * 8.4); beam.visible = laser > .01;
        beam.children.forEach((c, i) => { c.material.opacity = [1, .45, .16][i] * (1 - .75 * zoom); });
    green.intensity = laser * (1.1 + Math.sin(spin * 9) * .15) * (1 - .6 * zoom);
    camera.position.set(0, 5.2 - 2.4 * zoom, 7.8 - 3.4 * zoom);
    camera.lookAt(0, -.45 + .7 * zoom, 0);
    text.textContent = morph > .6 ? 'Future direction: ' + (hand > 0 ? 'right' : 'left') + '-twisted chiral gold'
      : morph > .02 ? 'Future direction: CPL twisting' : align > .9 ? 'Aligned by the laser' : laser > .1 ? 'Laser on, particles aligning' : 'Gold nanocubes in resin';
    renderer.render(scene, camera);
  }
  function size() {
    const w = canvas.clientWidth; if (!w) return;
    renderer.setSize(w, canvas.clientHeight, false);
    camera.aspect = w / canvas.clientHeight; camera.updateProjectionMatrix();
  }
  function frame(ms) {
    if (!visible) { running = false; last = null; return; }
    const dt = last === null ? 0 : Math.min(.1, (ms - last) / 1000); last = ms;
    time += dt;
    const goal = target(), k = mode === 'play' ? 1 : Math.min(1, dt * 2.5);
    for (const key in now) now[key] += (goal[key] - now[key]) * k;
    draw(time * .5);
    requestAnimationFrame(frame);
  }
  function refresh() {
    size();
    if (still) { Object.assign(now, target()); draw(.6); return; }
    if (visible && !running) { running = true; requestAnimationFrame(frame); }
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; refresh(); }).observe(canvas);
  buttons.forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.step === mode);
    b.addEventListener('click', () => {
      mode = b.dataset.step; if (mode === 'play') time = 0;
      buttons.forEach(o => o.setAttribute('aria-pressed', o === b)); refresh();
    });
  });
  canvas.addEventListener('pointermove', e => {
    const box = canvas.getBoundingClientRect();
    hand = e.clientX - box.left < box.width / 2 ? -1 : 1;
    if (still) draw(.6);
  });
  addEventListener('resize', refresh);
  size(); shape(0, 1); draw(0);
})();
