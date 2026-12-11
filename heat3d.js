// Meta-composite: the cursor is a light source. Illustrative, not a physical simulation.
(function () {
  const canvas = document.getElementById('meta-c');
  const both = document.getElementById('sun');
  const hint = document.querySelector('.meta-hint');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
  catch (e) { hint.textContent = 'The 3D view could not load in this browser.'; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio * 1.25, 2.5)); // supersample for sharp edges
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x05070d);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 2, .1, 100);

  const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
  // studio reflections so the metal looks like metal
  const studio = new THREE.Scene(); studio.background = new THREE.Color(0x0b1018);
  [[0xffffff, 5, 4, 3, 4, 3], [0x7aa8ff, -6, 1, 2, 2, 5], [0xffb27a, 4, -3, -4, 3, 2], [0xffffff, -2, 6, -2, 5, 2]].forEach(([c, x, y, z, w, h]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  });
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, .03).texture;
  scene.add(new THREE.HemisphereLight(0x9ab4d8, 0x100806, .25));
  const key = new THREE.DirectionalLight(0xfff2e6, 1.1); key.position.set(-4, 5, 6); scene.add(key);
  const lamp = new THREE.PointLight(0xfff0c4, 0, 9, 1.5); scene.add(lamp);

  function glow(inner, outer) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), s = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    s.addColorStop(0, inner); s.addColorStop(.3, outer); s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }
  const sprite = (tex, size) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.setScalar(size); return s;
  };
  const sunTex = glow('rgba(255,255,255,1)', 'rgba(255,214,120,.45)');
  const heatTex = glow('rgba(255,190,90,.9)', 'rgba(255,60,20,.35)');
  const dotTex = glow('rgba(255,255,255,1)', 'rgba(130,210,255,.6)');
  const photonTex = glow('rgba(255,255,255,1)', 'rgba(255,210,90,.7)');

  // fine surface roughness
  function rough(geometry, amount, freq) {
    const p = geometry.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = Math.sin(v.x * freq + Math.sin(v.y * freq * 1.7)) * Math.sin(v.y * freq * 1.3 + Math.sin(v.z * freq)) * Math.sin(v.z * freq * 1.1 + v.x * 3)
        + .5 * Math.sin(v.x * freq * 2.9 + v.z * 7) * Math.sin(v.y * freq * 3.1);
      v.multiplyScalar(1 + amount * n); p.setXYZ(i, v.x, v.y, v.z);
    }
    geometry.computeVertexNormals(); return geometry;
  }

  function particle(engineered) {
    const group = new THREE.Group(); scene.add(group);
    const spin = new THREE.Group(); group.add(spin);
    const copper = new THREE.MeshStandardMaterial({ color: lin(0xc4703f), metalness: .85, roughness: .4, envMapIntensity: .8 });
    spin.add(new THREE.Mesh(rough(new THREE.SphereGeometry(.9, 160, 120), .007, 5), copper));
    const hot = [copper], paths = [];
    if (engineered) {
      // oxide layer, cut open to show the copper core
      const oxide = new THREE.MeshStandardMaterial({ color: lin(0x3b2722), metalness: .35, roughness: .62, envMapIntensity: .6, side: THREE.DoubleSide });
      const gap = 1.9, start = Math.PI / 2 + gap / 2;
      spin.add(new THREE.Mesh(rough(new THREE.SphereGeometry(1.13, 180, 130, start, Math.PI * 2 - gap), .022, 14), oxide));
      hot.push(oxide);
      // ligands: short ball-and-stick chains
      const carbon = new THREE.MeshStandardMaterial({ color: lin(0x6f7b8a), envMapIntensity: .5, metalness: .2, roughness: .4 });
      const donor = new THREE.MeshStandardMaterial({ color: lin(0x2f7cf0), envMapIntensity: .5, metalness: .1, roughness: .3 });
      const oxy = new THREE.MeshStandardMaterial({ color: lin(0xd0342c), envMapIntensity: .5, metalness: .1, roughness: .3 });
      const atom = new THREE.SphereGeometry(.052, 20, 16), N = 70;
      for (let i = 0; i < N; i++) {
        const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996;
        const dir = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
        if (dir.z > .55) continue; // keep the cutaway window clear
        const side = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
        const pts = [0, 1, 2, 3].map(k => dir.clone().multiplyScalar(1.14 + k * .12).addScaledVector(side, k ? (k % 2 ? .055 : -.055) : 0));
        pts.forEach((p, k) => {
          const m = new THREE.Mesh(atom, k === 0 ? oxy : k === 3 ? donor : carbon); m.position.copy(p); spin.add(m);
          if (!k) return;
          const d = p.clone().sub(pts[k - 1]);
          const bond = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, d.length(), 8), carbon);
          bond.position.copy(pts[k - 1]).addScaledVector(d, .5);
          bond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); spin.add(bond);
        });
        if (i % 2) {
          const dot = sprite(dotTex, .16); spin.add(dot);
          paths.push({ dot, from: pts[3], to: dir.clone().multiplyScalar(1.12), phase: (i * .137) % 1 });
        }
      }
    }
    // plasmon: electron cloud sloshing around the core
    const cloudGeo = new THREE.BufferGeometry(), base = [];
    for (let i = 0; i < 420; i++) {
      const y = 1 - 2 * (i + .5) / 420, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      base.push(Math.cos(a) * r * .99, y * .99, Math.sin(a) * r * .99);
    }
    cloudGeo.setAttribute('position', new THREE.Float32BufferAttribute(base, 3));
    const cloud = new THREE.Points(cloudGeo, new THREE.PointsMaterial({ map: dotTex, size: .075, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    group.add(cloud);
    const halo = sprite(heatTex, 5); halo.position.z = -.9; group.add(halo);
    const core = new THREE.PointLight(0xff5a1e, 0, 5, 2); core.position.set(0, 0, 1.7); group.add(core);
    const rising = [];
    for (let i = 0; i < 40; i++) { const s = sprite(heatTex, .12); group.add(s); rising.push(s); }
    return { group, spin, hot, cloud, halo, core, rising, paths, power: engineered ? 1 : .58, T: 0, I: 0, history: [] };
  }
  const parts = [particle(false), particle(true)];
  const light = sprite(sunTex, 1.1); scene.add(light);
  const photons = [];
  for (let i = 0; i < 90; i++) { const s = sprite(photonTex, .13); scene.add(s); photons.push({ s, target: i % 2, phase: (i * .618) % 1, off: new THREE.Vector3(Math.sin(i * 7) * .6, Math.cos(i * 11) * .6, .6) }); }

  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const tall = w < 700;
    parts[0].group.position.set(tall ? 0 : -2.5, tall ? 2.35 : .15, 0);
    parts[1].group.position.set(tall ? 0 : 2.5, tall ? -1.9 : .15, 0);
    const half = Math.tan(camera.fov * Math.PI / 360);
    camera.position.set(0, 0, tall ? Math.max(4.6 / half, 2.1 / (half * camera.aspect)) : Math.max(2.75 / half, 4.5 / (half * camera.aspect)));
    camera.updateProjectionMatrix();
  }

  const pointer = new THREE.Vector3(0, 2, 1.8), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.8);
  let over = false;
  function point(e) {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), camera);
    ray.ray.intersectPlane(plane, pointer); over = true;
  }
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', point);
  canvas.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') over = false; });
  both.addEventListener('click', () => both.setAttribute('aria-pressed', both.getAttribute('aria-pressed') !== 'true'));

  const cc = document.getElementById('curve-c'), c = cc.getContext('2d');
  function curve() {
    c.clearRect(0, 0, 1140, 260); c.strokeStyle = '#102923'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(60, 20); c.lineTo(60, 220); c.lineTo(1110, 220); c.stroke();
    c.font = '20px Arial'; c.fillStyle = '#405953'; c.fillText('Temperature (relative)', 72, 28); c.fillText('Time →', 1030, 250);
    parts.forEach((p, i) => {
      c.strokeStyle = i ? '#d9480f' : '#7b8f89'; c.lineWidth = 4; c.beginPath();
      p.history.forEach((v, k) => c.lineTo(60 + k * 1.74, 220 - v * 180)); c.stroke();
      c.fillStyle = c.strokeStyle; c.fillRect(i ? 820 : 660, 18, 22, 6);
      c.fillStyle = '#102923'; c.fillText(i ? 'With molecular engineering' : 'Without', i ? 850 : 690, 28);
    });
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = 0, last = null, visible = false, running = false;
  const target = new THREE.Vector3(), a = new THREE.Vector3();
  function frame(ms) {
    if (!visible) { running = false; last = null; return; }
    const dt = last === null ? .016 : Math.min(.1, (ms - last) / 1000); last = ms; t += dt;
    const equal = both.getAttribute('aria-pressed') === 'true';
    light.visible = over && !equal;
    light.position.copy(pointer); lamp.position.copy(pointer);
    lamp.intensity = equal ? .5 : over ? 1.1 : 0;
    if (equal) lamp.position.set(0, 3, 4);
    parts.forEach((p, i) => {
      const dx = pointer.x - p.group.position.x, dy = pointer.y - p.group.position.y;
      p.I = equal ? 1 : over ? Math.max(0, Math.min(1, (3 - Math.hypot(dx, dy)) / 1.9)) : 0;
      const goal = p.I * p.power;
      p.T += (goal - p.T) * Math.min(1, dt * (goal > p.T ? .8 : .45));
      const T = p.T;
      p.hot.forEach((m, k) => { m.emissive.setRGB(1, .04 + .16 * T, .004); m.emissiveIntensity = T * T * (k ? .36 : .26); });
      p.halo.material.opacity = Math.min(.85, T); p.halo.scale.setScalar(3.4 + 2.2 * T + Math.sin(t * 5 + i) * .08 * T);
      p.core.intensity = T * .9;
      p.rising.forEach((s, k) => {
        const f = (t * (.25 + (k % 5) * .05) + k * .137) % 1, ang = k * 2.4;
        s.position.set(Math.cos(ang) * 1.1 + Math.sin(t * 2 + k) * .08, -.2 + f * 2, Math.sin(ang) * .8);
        s.material.opacity = T * T * (1 - f);
      });
      p.spin.rotation.y = Math.sin(t * .22 + i) * .45;
      p.spin.rotation.x = Math.sin(t * .17) * .12;
      p.cloud.material.opacity = p.I * .6;
      p.cloud.position.x = Math.sin(t * 9) * .12 * p.I;
      p.paths.forEach(q => {
        const f = (t * .9 + q.phase) % 1;
        q.dot.position.copy(q.from).lerp(q.to, f); q.dot.material.opacity = p.I * (1 - f * .4);
      });
      p.history.push(T); if (p.history.length > 600) p.history.shift();
      document.getElementById('g' + i).style.width = Math.round(T * 100) + '%';
    });
    photons.forEach(q => {
      const p = parts[q.target], f = (t * .8 + q.phase) % 1;
      target.copy(p.group.position).add(q.off);
      if (equal) a.set(p.group.position.x + q.off.x, p.group.position.y + 3, 1.5); else a.copy(pointer);
      q.s.position.copy(a).lerp(target, f);
      q.s.material.opacity = p.I * Math.sin(Math.PI * f);
    });
    renderer.render(scene, camera); curve();
    requestAnimationFrame(frame);
  }
  function start() { if (visible && !running) { running = true; requestAnimationFrame(frame); } }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(canvas);
  addEventListener('resize', layout);
  if (still) hint.textContent = 'Click "Light both equally", or hold your cursor over a particle.';
  layout(); curve();
})();
