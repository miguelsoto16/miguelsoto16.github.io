// Work page: three dropdown filters (Typology, Sector, Practice), search,
// and the three-across project grid. Filters are strict: a project shows only if it
// matches EVERY picked option, across all dropdowns. Search narrows further.
(function () {
  var feed = document.getElementById('work-list');
  var items = Array.prototype.slice.call(feed.querySelectorAll('.project'));
  var toggles = Array.prototype.slice.call(document.querySelectorAll('.filter-toggle'));
  var options = Array.prototype.slice.call(document.querySelectorAll('.filter-menu button'));
  var clear = document.getElementById('filter-clear');
  var search = document.getElementById('work-search');
  var empty = document.getElementById('no-results');
  var chips = document.getElementById('filter-chips');
  var picked = [];   // [{group, value}]


  function has(el, g, v) { return (el.dataset[g] || '').split(' ').indexOf(v) !== -1; }
  function isPicked(g, v) { return picked.some(function (p) { return p.group === g && p.value === v; }); }
  function matchesFilters(el) {
    return picked.every(function (p) { return has(el, p.group, p.value); });
  }
  function matchesSearch(el, terms) {
    var text = el.dataset.search || '';
    return terms.every(function (t) { return text.indexOf(t) !== -1; });
  }

  function render() {
    var terms = (search.value || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    var shown = 0;
    items.forEach(function (el) {
      var ok = matchesFilters(el) && matchesSearch(el, terms);
      el.hidden = !ok;
      if (ok) shown++;
    });
    options.forEach(function (b) {
      var g = b.dataset.group, v = b.dataset.value;
      b.setAttribute('aria-pressed', isPicked(g, v) ? 'true' : 'false');
      // grey out options that would leave nothing on screen if added
      b.classList.toggle('is-empty', !items.some(function (el) { return has(el, g, v) && matchesFilters(el) && matchesSearch(el, terms); }));
    });
    toggles.forEach(function (t) {
      var g = t.getAttribute('aria-controls').replace('menu-', '');
      var n = picked.filter(function (p) { return p.group === g; }).length;
      t.querySelector('.filter-name').textContent = t.dataset.label + (n ? ' (' + n + ')' : '');
      t.classList.toggle('has-picks', n > 0);
    });
    // one small bubble per picked filter, in the order they were picked; click to remove
    chips.innerHTML = '';
    picked.forEach(function (p) {
      var src = document.querySelector('.filter-menu button[data-group="' + p.group + '"][data-value="' + p.value + '"]');
      var chip = document.createElement('button');
      chip.type = 'button'; chip.className = 'chip';
      chip.setAttribute('aria-label', 'Remove filter ' + src.textContent);
      chip.innerHTML = '<span></span><span class="x" aria-hidden="true">&times;</span>';
      chip.firstChild.textContent = src.textContent;
      chip.addEventListener('click', function (e) {
        e.stopPropagation();
        picked = picked.filter(function (q) { return !(q.group === p.group && q.value === p.value); });
        render();
      });
      chips.appendChild(chip);
    });
    clear.hidden = picked.length === 0;
    empty.hidden = shown !== 0;
  }

  function closeAll(except) {
    toggles.forEach(function (t) {
      if (t === except) return;
      t.setAttribute('aria-expanded', 'false');
      document.getElementById(t.getAttribute('aria-controls')).hidden = true;
    });
  }

  toggles.forEach(function (t) {
    t.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = t.getAttribute('aria-expanded') !== 'true';
      closeAll(t);
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.getElementById(t.getAttribute('aria-controls')).hidden = !open;
    });
  });
  options.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var g = b.dataset.group, v = b.dataset.value;
      if (isPicked(g, v)) picked = picked.filter(function (p) { return !(p.group === g && p.value === v); });
      else picked.push({ group: g, value: v });
      render();
    });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.filter-menu')) closeAll(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
  clear.addEventListener('click', function () { picked = []; render(); });
  search.addEventListener('input', render);
  render();
})();
