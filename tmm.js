(function () {
// Transfer-matrix method, normal incidence, lossless layers.
const cv = document.getElementById('tmm-c'), g = cv.getContext('2d');
const pairs = document.getElementById('pairs'), nh = document.getElementById('nh');
const N0 = 1, NS = 1.52, NL = 1.46, DESIGN = 600;
function reflectance(wl, N, H) {
  // M = [[a, i*b], [i*c, d]] with a, b, c, d real for lossless layers
  let a = 1, b = 0, c = 0, d = 1;
  for (let k = 0; k < 2 * N; k++) {
    const n = k % 2 ? NL : H, delta = Math.PI / 2 * DESIGN / wl;
    const C = Math.cos(delta), S = Math.sin(delta);
    [a, b, c, d] = [a * C - b * n * S, a * S / n + b * C, c * C + d * n * S, d * C - c * S / n];
  }
  const re1 = N0 * a - d * NS, im1 = N0 * NS * b - c, re2 = N0 * a + d * NS, im2 = N0 * NS * b + c;
  return (re1 * re1 + im1 * im1) / (re2 * re2 + im2 * im2);
}
function draw() {
  const N = +pairs.value, H = +nh.value;
  document.getElementById('pairs-o').textContent = N;
  document.getElementById('nh-o').textContent = H.toFixed(2);
  g.clearRect(0, 0, 760, 380); g.font = '15px Arial'; g.fillStyle = '#405953'; g.lineWidth = 1; g.strokeStyle = '#cbdad4';
  const X = wl => 70 + (wl - 400) / 600 * 660, Y = R => 320 - R * 280;
  for (let R = 0; R <= 1; R += .25) { g.beginPath(); g.moveTo(70, Y(R)); g.lineTo(730, Y(R)); g.stroke(); g.fillText(Math.round(R * 100) + '%', 20, Y(R) + 5); }
  for (let w = 400; w <= 1000; w += 100) g.fillText(w, X(w) - 12, 342);
  g.fillText('Wavelength (nm)', 340, 368); g.fillText('Reflectance', 20, 24);
  g.strokeStyle = '#006958'; g.lineWidth = 3; g.beginPath();
  for (let w = 400; w <= 1000; w += 2) g.lineTo(X(w), Y(reflectance(w, N, H)));
  g.stroke();
}
pairs.addEventListener('input', draw); nh.addEventListener('input', draw); draw();
})();
