// The single list of pages. Adding an extra page = append one object (group: "Extras", href relative to the site root).
window.SITE = {
  title: "Business Fundamentals Study Guide",
  pages: [
    { id: "ch01", title: "Chapter 1: Habits for Business Success", href: "chapters/ch01.html", group: "Chapters" },
    { id: "ch02", title: "Chapter 2: Business Concepts and Teamwork", href: "chapters/ch02.html", group: "Chapters" },
    { id: "ch03", title: "Chapter 3: Management and Leadership", href: "chapters/ch03.html", group: "Chapters" },
    { id: "ch04", title: "Chapter 4: Entrepreneurship and Business Structure", href: "chapters/ch04.html", group: "Chapters" },
    { id: "ch05", title: "Chapter 5: Economics and Banking", href: "chapters/ch05.html", group: "Chapters" },
    { id: "ch06", title: "Chapter 6: Ethics, Law, and Social Responsibility", href: "chapters/ch06.html", group: "Chapters" },
    { id: "ch07", title: "Chapter 7: Global Business", href: "chapters/ch07.html", group: "Chapters" },
    { id: "ch08", title: "Chapter 8: Marketing Management", href: "chapters/ch08.html", group: "Chapters" },
    { id: "ch09", title: "Chapter 9: Operations Management", href: "chapters/ch09.html", group: "Chapters" },
    { id: "ch10", title: "Chapter 10: Financial Management and Accounting", href: "chapters/ch10.html", group: "Chapters" },
    { id: "ch11", title: "Chapter 11: Human Resources Management", href: "chapters/ch11.html", group: "Chapters" },
    { id: "ch12", title: "Chapter 12: Information and Risk Management", href: "chapters/ch12.html", group: "Chapters" },
    { id: "ch13", title: "Chapter 13: Managing Personal Finances", href: "chapters/ch13.html", group: "Chapters" },
    { id: "glossary", title: "Glossary of Terms", href: "glossary.html", group: "Reference" },
    { id: "quiz", title: "Practice Quiz", href: "quiz.html", group: "Extras" }
  ]
};

// ---- shared feel helpers (every page loads this file) ----

// Drag a slide-in drawer back toward its edge to close it: tracks the finger 1:1, projects the
// flick's momentum to decide close vs stay, and rubber-bands if pulled the wrong way.
window.swipeToClose = function (el, isOpen, close, onProgress) {
  var start = null, x = 0, samples = [], dragEnd = 0;
  var rubber = function (d, w) { return (d * w * 0.55) / (w + 0.55 * d); };
  el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', function (e) {
    if (!isOpen() || e.button > 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, dragging: false }; samples = [];
  });
  el.addEventListener('pointermove', function (e) {
    if (!start || e.pointerId !== start.id) return;
    var dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!start.dragging) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx)) { start = null; return; } // vertical: let the list scroll
      start.dragging = true; start.x = e.clientX; dx = 0;
      try { el.setPointerCapture(e.pointerId); } catch (err) {} el.style.transition = 'none';
    }
    var w = el.offsetWidth;
    x = dx < 0 ? Math.max(dx, -w) : rubber(dx, w);
    el.style.transform = 'translateX(' + x + 'px)';
    samples.push([e.timeStamp, x]); if (samples.length > 5) samples.shift();
    if (onProgress) onProgress(1 + Math.min(0, x) / w);
  });
  var end = function (e) {
    if (!start || e.pointerId !== start.id) return;
    var was = start.dragging; start = null;
    if (!was) return;
    dragEnd = performance.now();
    var a = samples[0], b = samples[samples.length - 1], dt = a && b ? b[0] - a[0] : 0;
    var v = dt > 0 ? (b[1] - a[1]) / dt * 1000 : 0;                // px/s, negative = toward the edge
    var w = el.offsetWidth, shut = x + (v / 1000) * 0.998 / 0.002 < -w / 2; // Apple's momentum projection
    var dist = shut ? w + x : Math.abs(x);
    var ms = Math.round(Math.min(380, Math.max(160, Math.abs(v) > 50 ? dist / Math.abs(v) * 1600 : 320)));
    var ease = ms + 'ms cubic-bezier(.32,.72,0,1)';
    el.style.transition = 'transform ' + ease + ',visibility ' + ms + 'ms,box-shadow ' + ease;
    el.style.transform = '';
    if (onProgress) onProgress(shut ? 0 : 1, ms);
    if (shut) close();
    setTimeout(function () { el.style.transition = ''; }, ms + 40);
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  // a drag that started on a link shouldn't also open it
  el.addEventListener('click', function (e) { if (performance.now() - dragEnd < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
};

// Glass catches the light: interactive glass shows a soft highlight under the pointer (mouse only).
if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  var lit = null, raf = 0, last = null;
  document.addEventListener('pointermove', function (e) {
    last = e; if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var t = last.target.closest && last.target.closest('.opt, .pager a, .az a, .quiz-retry');
      if (!t) return;
      var r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (last.clientX - r.left) + 'px'); t.style.setProperty('--my', (last.clientY - r.top) + 'px');
    });
  }, { passive: true });
}
