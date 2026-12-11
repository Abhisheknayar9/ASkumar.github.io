// Click a picture to see it large. Escape or a click closes it.
(function () {
  const box = document.createElement('dialog');
  box.className = 'lightbox';
  box.innerHTML = '<img alt=""><button type="button">Close</button>';
  document.body.appendChild(box);
  const img = box.querySelector('img');
  document.querySelectorAll('a.zoom').forEach(a => a.addEventListener('click', e => {
    if (!box.showModal) return;
    e.preventDefault();
    img.src = a.href; img.alt = a.querySelector('img').alt; box.showModal();
  }));
  box.addEventListener('click', () => box.close());
})();
