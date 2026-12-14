(function () {
  var S = window.SITE, body = document.body;
  var root = body.dataset.root || '.';
  var page = body.dataset.page;
  var label = function (p) { var m = /^Chapter (\d+): (.*)$/.exec(p.title); return m ? '<span class="n">' + m[1] + '</span><span>' + m[2] + '</span>' : p.title; };
  var link = function (p, plain) { return '<a href="' + root + '/' + p.href + '"' + (p.id === page ? ' aria-current="page"' : '') + (plain ? '' : ' aria-label="' + p.title + '"') + '>' + (plain ? p.title : label(p)) + '</a>'; };
  var groups = ['Chapters', 'Reference', 'Extras'];

  // header + menu
  var menu = groups.map(function (g) {
    var ps = S.pages.filter(function (p) { return p.group === g; });
    return ps.length ? '<p class="menu-label">' + g + '</p><ul>' + ps.map(function (p) { return '<li>' + link(p) + '</li>'; }).join('') + '</ul>' : '';
  }).join('');
  body.insertAdjacentHTML('afterbegin',
    '<header class="site-header"><button class="menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="site-menu"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>' +
    '<a class="site-title" href="' + root + '/index.html">' + S.title + '</a></header>' +
    '<nav class="menu" id="site-menu" aria-label="Site">' + menu + '</nav><div class="menu-scrim" aria-hidden="true"></div>');
  var btn = body.querySelector('.menu-btn'), nav = document.getElementById('site-menu');
  var setMenu = function (open) { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); };
  btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  body.querySelector('.menu-scrim').addEventListener('click', function () { setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // per-page contents from headings (h3 nested under the preceding h2)
  var toc = document.querySelector('.toc');
  if (toc) {
    var ol = toc.querySelector('ol'), html = '', open = false;
    document.querySelectorAll('main h2, main h3').forEach(function (h) {
      var sec = h.closest('section[id]'), id = h.id || (sec && sec.id);
      if (!id) return;
      var li = '<a href="#' + id + '">' + h.textContent + '</a>';
      if (h.tagName === 'H3') {
        html += open ? '' : '<ol>'; open = true; html += '<li>' + li + '</li>';
      } else {
        html += (open ? '</ol></li>' : html ? '</li>' : '') + '<li>' + li; open = false;
      }
    });
    ol.innerHTML = html + (open ? '</ol></li>' : html ? '</li>' : '');
    // open only as the wide-screen rail; elsewhere it starts folded so notes come first
    toc.open = window.innerWidth >= 1240;
    // mark the section being read
    var links = {}; toc.querySelectorAll('a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    // the last heading near the top of the screen is the one being read
    var heads = [].slice.call(document.querySelectorAll('main h2, main h3')), cur = null, ticking = false;
    function spy() {
      ticking = false;
      var line = Math.min(window.innerHeight / 4, 150), h = heads[0];
      for (var i = 0; i < heads.length && heads[i].getBoundingClientRect().top <= line; i++) h = heads[i];
      var sec = h && h.closest('section[id]'), a = h && (links[h.id] || (sec && links[sec.id]));
      if (!a || a === cur) return;
      if (cur) cur.removeAttribute('aria-current');
      a.setAttribute('aria-current', 'location'); cur = a;
      if (toc.open && getComputedStyle(toc).position === 'fixed') {
        var r = a.getBoundingClientRect(), t = toc.getBoundingClientRect();
        if (r.top < t.top || r.bottom > t.bottom) toc.scrollTop += r.top - t.top - t.height / 3;
      }
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
    spy();
  }

  // home page lists
  var fill = function (id, group, empty) {
    var el = document.getElementById(id);
    if (!el) return;
    var ps = S.pages.filter(function (p) { return p.group === group; });
    el.innerHTML = ps.length ? ps.map(function (p) { return '<li>' + link(p, true) + '</li>'; }).join('') : '<li>' + empty + '</li>';
  };
  fill('contents', 'Chapters', '');
  fill('extras-list', 'Extras', 'No extra pages yet.');

  // prev/next among chapters
  var main = document.querySelector('main');
  var chs = S.pages.filter(function (p) { return p.group === 'Chapters'; });
  var i = chs.findIndex(function (p) { return p.id === page; });
  if (main && i >= 0) {
    var a = function (p, cls, pre) { return '<a class="' + cls + '" href="' + root + '/' + p.href + '">' + pre + '</a>'; };
    main.insertAdjacentHTML('beforeend', '<nav class="pager" aria-label="Chapters">' +
      (i > 0 ? a(chs[i - 1], 'prev', '<span class="dir">Previous</span>' + chs[i - 1].title) : '') +
      (i < chs.length - 1 ? a(chs[i + 1], 'next', '<span class="dir">Next</span>' + chs[i + 1].title) : '') + '</nav>');
  }

  // license footer
  if (main) main.insertAdjacentHTML('beforeend', '<footer class="site-footer">Notes adapted from "<a href="https://ecampusontario.pressbooks.pub/businessfundamentals/">Business Fundamentals, 1st Edition</a>" by Kerri Shields, ' +
    '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>. These notes are shared under the same licence; figures are credited where they appear.</footer>');
})();
