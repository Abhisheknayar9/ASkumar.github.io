(function () {
// Re-entrant honeycomb: inclined struts rotate as the cell is stretched sideways.
const cv = document.getElementById('aux-c'), g = cv.getContext('2d');
const slider = document.getElementById('stretch');
function draw() {
  const angle = (35 - slider.value * .25) * Math.PI / 180; // inward angle from vertical
  const L = 40, H = 66;
  const dx = L * Math.cos(angle), dy = L * Math.sin(angle); // inclined strut
  // stretching horizontally opens the inclined struts, so the height grows too
  const w = 2 * dx, rise = H - dy;
  g.clearRect(0, 0, 760, 420);
  g.strokeStyle = '#006958'; g.lineWidth = 4; g.lineCap = 'round';
  const cols = 6, rows = 5, x0 = 380 - (cols + .5) * w / 2, y0 = 210 - ((rows - 1) * rise + H) / 2;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = x0 + c * w + (r % 2) * w / 2, y = y0 + r * rise;
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.lineTo(x + w, y);
    g.lineTo(x + w, y + H); g.lineTo(x + dx, y + H - dy); g.lineTo(x, y + H); g.closePath(); g.stroke();
  }
  g.fillStyle = '#405953'; g.font = '16px Arial';
  g.fillText('Pull sideways ←  →', 20, 405);
}
slider.addEventListener('input', draw); draw();
})();
