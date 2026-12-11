// 3D model of the MDIW printhead (schematic). Needs three.js.
(function () {
  const canvas = document.getElementById('mdiw-c');
  const slider = document.getElementById('mdiw-n');
  const cut = document.getElementById('mdiw-cut');
  const A = '#0b8a74', B = '#e0a43a';

  function labels() {
    const layers = 2 ** (+slider.value + 1), w = 100 / layers;
    document.getElementById('mdiw-out').textContent = layers + ' layers per line';
    document.getElementById('mdiw-bar').style.background =
      `repeating-linear-gradient(90deg,${A} 0 ${w}%,${B} ${w}% ${2 * w}%)`;
  }
  labels();

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) {
    slider.addEventListener('input', labels);
    canvas.replaceWith(Object.assign(document.createElement('p'), { textContent: 'The 3D view could not load in this browser.', style: 'padding:5rem 1rem;text-align:center' }));
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7d9c93, .85));
  const sun = new THREE.DirectionalLight(0xffffff, .7);
  sun.position.set(4, 9, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 8, bottom: -3 });
  scene.add(sun);

  const model = new THREE.Group(); scene.add(model);
  const mat = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .45, metalness: .15 }, extra));
  const inkA = mat(A), inkB = mat(B), steel = mat('#35564f', { metalness: .45, roughness: .35 });
  const shell = mat('#7fa59b', { metalness: .35, roughness: .25 });

  function add(parent, geometry, material, x, y, z, shadow = true) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // a block whose top and bottom have different widths and depths
  function taper(wt, dt, wb, db, h) {
    const g = box(1, h, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const top = p.getY(i) > 0;
      p.setX(i, p.getX(i) * (top ? wt : wb)); p.setZ(i, p.getZ(i) * (top ? dt : db));
    }
    g.computeVertexNormals(); return g;
  }

  // print bed
  add(model, box(7, .2, 6), mat('#eef5f2', { roughness: .8 }), 0, -.1, 1.2, false);

  const head = new THREE.Group(); model.add(head);
  let beads = [], bottom = 0, top = 0;

  function build() {
    head.children.slice().forEach(c => { head.remove(c); c.traverse(o => o.geometry && o.geometry.dispose()); });
    beads = [];
    const n = +slider.value, open = cut.getAttribute('aria-pressed') === 'true';
    const skin = open ? mat('#9cc4ba', { transparent: true, opacity: .2, depthWrite: false }) : shell;
    const W = 1.1, H = .72, layers = 2 ** (n + 1);

    // stripes of the two inks, side by side
    function stripes(count, wt, wb, h, y, depth) {
      for (let i = 0; i < count; i++) {
        const g = box(1, h, depth), p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const w = p.getY(k) > 0 ? wt : wb;
          p.setX(k, w * ((i + .5 + p.getX(k) * .999) / count - .5));
        }
        g.computeVertexNormals();
        add(head, g, i % 2 ? inkB : inkA, 0, y, 0, false);
      }
    }
    function casing(geometry, y) {
      add(head, geometry, skin, 0, y, 0, !open);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: '#1d4a40' }));
      e.position.y = y; head.add(e);
    }

    // nozzle tip
    let y = .12;
    stripes(layers, .8, .62, .75, y + .375, .22);
    casing(taper(1.0, .75, .72, .36, .75), y + .375);
    y += .75;
    // multiplier elements, from the bottom (most layers) upward
    for (let k = n - 1; k >= 0; k--) {
      add(head, box(1.75, .09, 1.25), steel, 0, y + .045); y += .09;
      stripes(2 ** (k + 2), .86, .86, H, y + H / 2, .45);
      casing(box(W, H, .8), y + H / 2); y += H;
    }
    add(head, box(1.75, .09, 1.25), steel, 0, y + .045); y += .09;
    // funnel that brings the two inks together
    stripes(2, 1.25, .86, .8, y + .4, .45);
    casing(taper(1.6, 1.0, W, .8, .8), y + .4); y += .8;
    add(head, box(1.9, .5, 1.15), steel, 0, y + .25); y += .5;
    // two ink cartridges
    [[-.42, inkA], [.42, inkB]].forEach(([x, ink]) => {
      add(head, new THREE.CylinderGeometry(.3, .3, .55, 32), steel, x, y + .275);
      add(head, new THREE.CylinderGeometry(.27, .27, .75, 32), ink, x, y + .92);
      add(head, new THREE.CylinderGeometry(.32, .32, .08, 32), steel, x, y + 1.33);
    });
    top = y + 1.37; bottom = .12;

    // printed line: bends from vertical onto the bed and runs toward the viewer
    const R = .5, T = .12, L = 3.6, wl = .62, side = new THREE.Shape();
    side.moveTo(0, .75);
    side.lineTo(0, R);
    side.absarc(R, R, R, Math.PI, Math.PI * 1.5, false);
    side.lineTo(L, 0);
    side.lineTo(L, T);
    side.lineTo(R, T);
    side.absarc(R, R, R - T, Math.PI * 1.5, Math.PI, true);
    side.lineTo(T, .75);
    const g = new THREE.ExtrudeGeometry(side, { depth: wl / layers, bevelEnabled: false, curveSegments: 16 });
    for (let i = 0; i < layers; i++) {
      const m = add(head, i ? g.clone() : g, i % 2 ? inkB : inkA, -wl / 2 + i * wl / layers, 0, -T / 2);
      m.rotation.y = -Math.PI / 2;
      m.position.x += wl / layers;
    }

    // bright beads show the direction of flow
    const bead = new THREE.SphereGeometry(.035, 8, 8), white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    for (let i = 0; i < 14; i++) {
      const m = add(head, bead.clone(), white, ((i % 4) - 1.5) * .16, 0, .24, false);
      m.userData.phase = i / 14; beads.push(m);
    }
    labels();
    frameCamera(); render();
  }

  function frameCamera() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(camera.fov * Math.PI / 360);
    const dist = Math.max((top + 1.3) / 2 / half, 2.7 / (half * camera.aspect)) + 1.5;
    camera.position.set(0, top / 2 + dist * .26, dist);
    camera.lookAt(0, top / 2 - .15, .4);
    camera.updateProjectionMatrix();
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let angle = -.55, drag = null, visible = false, t = 0, touched = false;
  function render() {
    model.rotation.y = angle;
    beads.forEach(b => {
      const f = (b.userData.phase + t * .004) % 1;
      b.position.y = top - 1.9 - f * (top - 1.9 - bottom);
      b.visible = cut.getAttribute('aria-pressed') === 'true' && b.position.y > .9;
    });
    renderer.render(scene, camera);
  }
  function loop() {
    if (!visible || still) return;
    t++;
    if (!touched) angle = -.55 + Math.sin(t / 160) * .3;
    render(); requestAnimationFrame(loop);
  }
  new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting;
    if (visible && !was) { render(); loop(); }
  }).observe(canvas);
  canvas.addEventListener('pointerdown', e => { drag = e.clientX; touched = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (drag === null) return; angle += (e.clientX - drag) * .01; drag = e.clientX; render(); });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { drag = null; }));
  slider.addEventListener('input', build);
  cut.addEventListener('click', () => { cut.setAttribute('aria-pressed', cut.getAttribute('aria-pressed') !== 'true'); build(); });
  addEventListener('resize', () => { frameCamera(); render(); });
  build();
})();
