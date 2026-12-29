/* The workspace (STRUCTURE.md, csds/core/workspace/workspace.css): opens and
   closes the app beside, resizes it, and keeps the reader's place in the main
   app meanwhile. It knows nothing of what either app is.

     <div data-app="main"> … </div>
     <aside data-app="beside" data-remember="assistant"> … </aside>
     <div class="app-separator" role="separator" tabindex="0"></div>
     <script src="/js/workspace.js"></script>     (here, not deferred: it
                                                   works from the first paint)

   What it offers, as window.Workspace:

     isOpen()                 is the app beside open
     setOpen(open, from)      open or close it; `from` is the control that
                              asked, which gets the focus back on closing
     onChange(fn)             fn({ open, from, restored }) after each change;
                              restored: the browser brought the page back,
                              nobody asked
     ms()                     how long opening and closing takes
     scrolls(), top(), scrollTo(y)
                              the main app's scroll: its own, or the window's
                              on phones
     line()                   the top of its reading area, under its header
     letGo()                  stop keeping the reader's place: something is
                              about to move them on purpose

   data-remember names what is kept in localStorage: NAME is "open" or
   "closed", NAME-width the chosen width. The app sets both on <html> before
   the first paint (beside="open", --beside-width), as it decides when the
   second app starts open. */
(function () {
  var d = document.documentElement;
  var page = document.querySelector('[data-app="main"]');
  var beside = document.querySelector('[data-app="beside"]');
  var header = document.querySelector('.app-header');
  var name = beside && beside.getAttribute('data-remember');
  var listeners = [];
  function store(area, k, v) { try { v === null ? area.removeItem(k) : area.setItem(k, v); } catch (e) {} }
  function read(area, k) { try { return area.getItem(k); } catch (e) { return null; } }

  // ---- the main app's scroll, and the reader's place in it ----
  function scrolls() { return !!page && getComputedStyle(page).overflowY === 'auto'; }
  function top() { return scrolls() ? page.scrollTop : window.pageYOffset; }
  function scrollTo(y) { if (scrolls()) page.scrollTop = y; else window.scrollTo(0, y); }
  function line() { return (scrolls() ? page.getBoundingClientRect().top : 0) + (header ? header.offsetHeight : 0); }

  // The main app narrowing can rewrap the text, so the reader's place is
  // kept by ELEMENT, not by scroll number: note the element at the top of
  // the reading area, and keep it exactly where it was.
  var READABLE = ['h1', 'h2', 'h3', 'h4', 'p', 'li', 'dt', 'dd', 'figure', 'blockquote', '.work-tile']
    .map(function (q) { return '[data-app="main"] [data-content] ' + q; }).join(', ');
  function readingAnchor() {
    var at = line(), nodes = document.querySelectorAll(READABLE);
    for (var i = 0; i < nodes.length; i++) {
      var r = nodes[i].getBoundingClientRect();
      if (r.height && r.bottom > at) return { el: nodes[i], top: r.top };
    }
    return null;
  }
  function keepPlace(anchor) {
    if (anchor) scrollTo(top() + anchor.el.getBoundingClientRect().top - anchor.top);
  }
  // On every frame of the movement, so the paragraph being read stays where
  // it is the whole way, not only at the end.
  var holding = 0;
  function holdPlace(anchor) {
    cancelAnimationFrame(holding);
    if (!anchor) return;
    var until = performance.now() + ms() + 50;
    (function frame(now) {
      keepPlace(anchor);
      if (now < until) holding = requestAnimationFrame(frame);
    })(performance.now());
  }
  // The built stylesheet may write 300ms as .3s, so the unit is read, not
  // assumed.
  function ms() {
    var v = getComputedStyle(d).getPropertyValue('--duration-app').trim();
    return (parseFloat(v) || 0) * (/ms$/.test(v) ? 1 : /s$/.test(v) ? 1000 : 1);
  }

  // The browser restores the window's scroll on reload and Back, but not an
  // app's. Do it ourselves -- only then; a fresh visit starts at the top.
  if (page) {
    var KEY = 'scroll:' + location.pathname;
    window.addEventListener('pagehide', function () { store(window.sessionStorage, KEY, String(top())); });
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && (nav.type === 'reload' || nav.type === 'back_forward') && scrolls()) {
      var saved = +read(window.sessionStorage, KEY);
      if (saved) scrollTo(saved);
    }
  }

  // ---- open and close ----
  // Just the attribute: the stylesheet moves the apps.
  function isOpen() { return d.getAttribute('beside') === 'open'; }
  function setOpen(open, from, restored) {
    if (!beside || open === isOpen()) return;
    var anchor = readingAnchor(), inside = beside.contains(document.activeElement);
    open ? d.setAttribute('beside', 'open') : d.removeAttribute('beside');
    holdPlace(anchor);
    if (!restored && name) store(window.localStorage, name, open ? 'open' : 'closed');
    fitViewport();
    var change = { open: open, from: from || null, restored: !!restored, inside: inside };
    listeners.forEach(function (fn) { fn(change); });
  }

  // Back or Forward can bring a page out of the browser's memory exactly as
  // it was left, so the app beside would keep the state it had then, not the
  // one the visitor chose since on another page. The stored choice is read
  // again: open unless closed, and never on a phone, where it covers the
  // page. Nothing is stored: this only follows what was stored.
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted || !name) return;
    setOpen(window.matchMedia('(min-width: 664px)').matches && read(window.localStorage, name) !== 'closed', null, true);
  });

  /* Phones: the sheet fills the screen, but with the keyboard up iOS shows
     only part of it (the visual viewport) and slides the page under it.
     While open there, the sheet is sized and placed to exactly that visible
     part, so its footer sits right above the keyboard and nothing shows
     below it. Inline sizes are CSSOM, which a strict CSP allows. */
  var phone = window.matchMedia('(max-width: 663px)'), vv = window.visualViewport;
  function fitViewport() {
    if (!beside) return;
    if (!vv || !phone.matches || !isOpen()) {
      beside.style.top = beside.style.height = beside.style.bottom = '';
      return;
    }
    beside.style.top = vv.offsetTop + 'px';
    beside.style.bottom = 'auto';
    beside.style.height = vv.height + 'px';
  }
  if (vv) {
    vv.addEventListener('resize', fitViewport);
    vv.addEventListener('scroll', fitViewport);
  }
  if (phone.addEventListener) phone.addEventListener('change', fitViewport);
  fitViewport();   // left open by the page that set it before first paint

  // ---- the separator ----
  // Drag it, or focus it and use the arrow keys (Shift for bigger steps,
  // Home and End for the limits); double-click or Enter resets. The width is
  // a custom property on <html>, set through the CSSOM, and kept between the
  // app's minimum and what leaves the main one its minimum.
  var separator = document.querySelector('.app-separator');
  if (separator && beside) {
    var rootPx = function (token) {
      var v = getComputedStyle(d).getPropertyValue(token).trim();
      return v.endsWith('rem') ? parseFloat(v) * parseFloat(getComputedStyle(d).fontSize) : parseFloat(v);
    };
    var limits = function () {
      var min = rootPx('--beside-min');
      var max = window.innerWidth - rootPx('--main-min') - 3 * rootPx('--frame-gap');
      return { min: min, max: Math.max(min, max) };
    };
    var width = function () { return beside.getBoundingClientRect().width; };
    var describe = function (w) {
      var l = limits();
      separator.setAttribute('aria-valuemin', String(Math.round(l.min)));
      separator.setAttribute('aria-valuemax', String(Math.round(l.max)));
      separator.setAttribute('aria-valuenow', String(Math.round(w)));
    };
    var setWidth = function (w, save) {
      var l = limits();
      w = Math.round(Math.min(l.max, Math.max(l.min, w)));
      d.style.setProperty('--beside-width', w + 'px');
      describe(w);
      if (!save) return;
      kept = w;
      if (name) store(window.localStorage, name + '-width', String(w));
    };
    // The width the visitor chose, 0 for none. Only a chosen one is ours to
    // keep within the limits. Otherwise the width is the stylesheet's
    // default, which may follow the window: it must be left alone, not
    // measured and pinned (measuring it at load also raced the stylesheet
    // and pinned whatever width it had at that instant). It is fitted from
    // the choice, not from what is on screen, so a window made small and
    // then large again gives the chosen width back.
    var kept = parseFloat(d.style.getPropertyValue('--beside-width')) || 0;
    var fit = function () {
      if (kept) { setWidth(kept, false); return; }
      d.style.removeProperty('--beside-width');
      describe(width());
    };
    var reset = function () {
      var a = readingAnchor();
      kept = 0;
      if (name) store(window.localStorage, name + '-width', null);
      fit();
      keepPlace(a);
    };

    var drag = null;
    separator.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      separator.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, w: width(), anchor: readingAnchor(), frame: 0 };
      d.setAttribute('resizing', '');
    });
    separator.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var x = e.clientX;
      if (x !== drag.x) drag.moved = true;
      cancelAnimationFrame(drag.frame);
      drag.frame = requestAnimationFrame(function () {
        setWidth(drag.w + (drag.x - x), false);   // the app beside is on the right: left = wider
        keepPlace(drag.anchor);                    // the paragraph you were on stays put
      });
    });
    var stop = function () {
      if (!drag) return;
      cancelAnimationFrame(drag.frame);
      var moved = drag.moved;
      drag = null;
      d.removeAttribute('resizing');
      // only a real drag is a choice: a click on the border (or the two of
      // a double-click) must not pin the default width as the visitor's own
      if (moved) setWidth(width(), true);
    };
    separator.addEventListener('pointerup', stop);
    separator.addEventListener('pointercancel', stop);
    separator.addEventListener('dblclick', reset);

    separator.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 64 : 16, w = width(), l = limits(), a = readingAnchor();
      if (e.key === 'ArrowLeft') setWidth(w + step, true);
      else if (e.key === 'ArrowRight') setWidth(w - step, true);
      else if (e.key === 'Home') setWidth(l.min, true);
      else if (e.key === 'End') setWidth(l.max, true);
      else if (e.key === 'Enter') reset();
      else return;
      e.preventDefault();
      keepPlace(a);
    });

    // A smaller window may no longer fit a saved width: re-fit it (unsaved).
    window.addEventListener('resize', function () { if (isOpen()) fit(); });
    if (isOpen()) fit();
    // A page back from the browser's memory (above) has the width it had
    // then: the one chosen since, on another page, is read again.
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted || !name) return;
      kept = +read(window.localStorage, name + '-width') || 0;
      fit();
    });
  }

  window.Workspace = {
    isOpen: isOpen, setOpen: setOpen, ms: ms, scrolls: scrolls, top: top, scrollTo: scrollTo, line: line,
    letGo: function () { cancelAnimationFrame(holding); },
    onChange: function (fn) { listeners.push(fn); },
  };
})();
