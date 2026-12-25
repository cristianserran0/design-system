/* A long dropdown scrolls (dropdown.css): its list, or the whole panel where
   there are several. When it opens and the chosen row is out of view, it
   scrolls to put it in the middle. If it has a search, the cursor goes there,
   except on touch, where the keyboard would cover the list. Listens on the
   document, so a dropdown made later is covered. */
document.addEventListener('toggle', function (e) {
  var panel = e.target;
  if (e.newState !== 'open' || !panel.matches || !panel.matches('.dropdown')) return;
  var lists = panel.querySelectorAll('.menu');
  var row = panel.querySelector('.menu-item:is([aria-current], [aria-pressed="true"], [aria-checked="true"])');
  if (row) {
    var scroller = lists.length > 1 ? panel : row.closest('.menu') || panel;
    var box = scroller.getBoundingClientRect(), at = row.getBoundingClientRect();
    if (at.top < box.top || at.bottom > box.bottom) scroller.scrollTop += (at.top + at.bottom - box.top - box.bottom) / 2;
  }
  var search = panel.querySelector(':scope > .menu-search .field');
  if (search && matchMedia('(pointer: fine)').matches) search.focus({ preventScroll: true });
}, true);   // capture: toggle does not bubble
