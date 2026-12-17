/* Galleria: lightbox con frecce, tastiera e swipe */
(function () {
  const data = window.GALLERIA || {};
  const lb = document.getElementById('lightbox');
  const img = document.getElementById('lbImg');
  const cap = document.getElementById('lbCaption');
  let album = null, index = 0, lastFocus = null;

  function show() {
    const a = data[album];
    img.src = a.photos[index];
    img.alt = a.title + ' — foto ' + (index + 1);
    cap.textContent = a.title + ' · ' + (index + 1) + ' / ' + a.photos.length;
    // precarica la successiva
    const next = new Image();
    next.src = a.photos[(index + 1) % a.photos.length];
  }
  function open(albumId, i) {
    album = albumId; index = i; lastFocus = document.activeElement;
    show();
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('lbClose').focus();
  }
  function close() {
    lb.hidden = true;
    img.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  function step(d) {
    const n = data[album].photos.length;
    index = (index + d + n) % n;
    show();
  }

  document.querySelectorAll('.photo-thumb').forEach(function (b) {
    b.addEventListener('click', function () { open(b.dataset.album, Number(b.dataset.index)); });
  });
  document.getElementById('lbClose').addEventListener('click', close);
  document.getElementById('lbPrev').addEventListener('click', function () { step(-1); });
  document.getElementById('lbNext').addEventListener('click', function () { step(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
  });
  let x0 = null;
  lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
    x0 = null;
  });
})();
