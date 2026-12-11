// Project pages: click-through viewers (map carousel and presentation slideshow).
// Each .viewer holds .viewer-slide figures; arrows, keyboard and swipe move between them.
(function () {
  document.querySelectorAll('.viewer').forEach(function (v) {
    var slides = Array.prototype.slice.call(v.querySelectorAll('.viewer-slide'));
    var prev = v.querySelector('.viewer-prev');
    var next = v.querySelector('.viewer-next');
    var count = v.querySelector('.viewer-count');
    var cap = v.querySelector('.viewer-caption');
    var i = 0;

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function load(s) {
      var img = s.querySelector('img');
      if (img && img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
    }
    function update() {
      if (count) count.textContent = (i + 1) + ' / ' + slides.length;
      if (cap) cap.textContent = slides[i].dataset.caption || '';
      [i - 1, i + 1].forEach(function (k) { load(slides[(k + slides.length) % slides.length]); });
    }
    function show(n, dir) {
      var to = (n + slides.length) % slides.length;
      var from = slides[i], next = slides[to];
      load(next);
      if (!dir || reduce || !from.animate || to === i) {
        slides.forEach(function (s, k) { s.hidden = k !== to; });
        i = to; update(); return;
      }
      // a short turn: the current drawing swings away, the next swings in from the other side
      next.hidden = false;
      var opts = { duration: 520, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };
      from.animate([
        { transform: 'none', opacity: 1 },
        { transform: 'translateX(' + (-dir * 8) + '%) rotateY(' + (dir * 18) + 'deg)', opacity: 0 }
      ], opts).onfinish = function () { if (slides[i] !== from) from.hidden = true; };
      next.animate([
        { transform: 'translateX(' + (dir * 8) + '%) rotateY(' + (-dir * 18) + 'deg)', opacity: 0 },
        { transform: 'none', opacity: 1 }
      ], opts);
      i = to; update();
    }

    prev.addEventListener('click', function () { show(i - 1, -1); });
    next.addEventListener('click', function () { show(i + 1, 1); });
    v.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1, -1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1, 1); }
    });
    var x0 = null;
    v.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    v.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(dx < 0 ? i + 1 : i - 1, dx < 0 ? 1 : -1);
    });
    show(0);
  });
})();

// Presentation reader: one slide at a time with a page-turn animation, a progress
// slider and full screen.
(function () {
  document.querySelectorAll('.reader').forEach(function (r) {
    var pages = JSON.parse(r.dataset.pages);
    var n = pages.length;
    var book = r.querySelector('.book');
    var zoomBox = r.querySelector('.reader-zoom');
    var pageImg = r.querySelector('.slot img');
    var progress = r.querySelector('.reader-progress');
    var count = r.querySelector('.reader-count');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var FLIP_MS = 750;
    var i = 0, busy = false;
    progress.max = n - 1;

    function preload(k) {
      [k - 1, k + 1, k + 2].forEach(function (j) { if (j >= 0 && j < n) { var im = new Image(); im.src = pages[j]; } });
    }
    function show(k) {
      i = k; pageImg.src = pages[k]; pageImg.alt = 'Slide ' + (k + 1);
      progress.value = k; count.textContent = (k + 1) + ' / ' + n; preload(k);
    }
    function turnLayer(src) {
      var d = document.createElement('div'); d.className = 'turn';
      d.innerHTML = '<img alt=""><span class="turn-shade"></span>';
      d.querySelector('img').src = src; book.appendChild(d); return d;
    }
    function flip(dir) {
      var t = i + dir;
      if (busy || t < 0 || t >= n) return;
      if (reduce || !book.animate) { show(t); return; }
      busy = true;
      progress.value = t; count.textContent = (t + 1) + ' / ' + n;
      var ease = 'cubic-bezier(0.45, 0.05, 0.25, 1)', ms = 700;
      var open = { transform: 'rotateY(0deg)', opacity: 1 };
      var gone = { transform: 'rotateY(-105deg)', opacity: 0 };
      var turn, shade;
      if (dir > 0) {
        // current slide lifts from its right edge and turns away to the left, next one is underneath
        turn = turnLayer(pages[i]);
        pageImg.src = pages[t]; pageImg.alt = 'Slide ' + (t + 1);
        turn.animate([open, { transform: 'rotateY(-60deg)', opacity: 1, offset: 0.6 }, gone], { duration: ms, easing: ease, fill: 'forwards' });
        turn.querySelector('.turn-shade').animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: ease, fill: 'forwards' });
        shade = pageImg.parentNode.animate([{ filter: 'brightness(0.92)' }, { filter: 'brightness(1)' }], { duration: ms, easing: ease });
      } else {
        // previous slide turns back in from the left and settles on top
        turn = turnLayer(pages[t]);
        turn.animate([gone, { transform: 'rotateY(-60deg)', opacity: 1, offset: 0.4 }, open], { duration: ms, easing: ease, fill: 'forwards' });
        turn.querySelector('.turn-shade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: ease, fill: 'forwards' });
      }
      setTimeout(function () {
        if (dir < 0) { pageImg.src = pages[t]; pageImg.alt = 'Slide ' + (t + 1); }
        turn.remove(); i = t; busy = false; preload(t);
      }, ms);
    }

    r.querySelector('.reader-prev').addEventListener('click', function () { flip(-1); });
    r.querySelector('.reader-next').addEventListener('click', function () { flip(1); });
    book.addEventListener('click', function (e) {
      var b = book.getBoundingClientRect();
      flip(e.clientX > b.left + b.width / 2 ? 1 : -1);
    });
    r.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') { e.preventDefault(); flip(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); flip(-1); }
    });
    progress.addEventListener('input', function () { if (!busy) show(+progress.value); });

    var x0 = null;
    zoomBox.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    zoomBox.addEventListener('pointerup', function (e) {
      if (x0 === null) return; var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) flip(dx < 0 ? 1 : -1);
    });



    r.querySelector('.reader-full').addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (r.requestFullscreen) r.requestFullscreen();
    });

    show(0);
  });
})();
