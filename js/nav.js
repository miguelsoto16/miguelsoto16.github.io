// Top bar: shrink while scrolling down, grow back as soon as you scroll up.
(function () {
  var bar = document.querySelector('.site-nav');
  if (!bar) return;
  var last = window.scrollY, ticking = false;
  function update() {
    var y = window.scrollY;
    if (y < 60) bar.classList.remove('is-compact');          // near the top: full size
    else if (y > last + 4) bar.classList.add('is-compact');   // scrolling down
    else if (y < last - 4) bar.classList.remove('is-compact'); // scrolling up
    last = y; ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
})();

// Top bar: underline "Contact" while the contact bar is on screen (or right
// after it is clicked), and hand the underline back to the current page
// when you scroll back up.
(function () {
  var contact = document.getElementById('contact');
  var link = document.querySelector('.menu a[href="#contact"]');
  var current = document.querySelector('.menu a[aria-current="page"]');
  if (!contact || !link) return;

  function setContact(on) {
    link.classList.toggle('is-active', on);
    if (current) current.classList.toggle('is-muted', on);
  }

  link.addEventListener('click', function () { setContact(true); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      setContact(entries[0].isIntersecting);
    }, { threshold: 0.5 }).observe(contact);
  }
})();
