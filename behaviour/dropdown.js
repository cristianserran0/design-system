/* A long list in a dropdown scrolls (dropdown.css). When the dropdown opens
   and the chosen row is out of view, the list scrolls to put it in the
   middle. If it has a search, the cursor goes there, except on touch, where
   the keyboard would cover the list. Listens on the document, so a dropdown
   made later is covered. */
document.addEventListener('toggle', function (e) {
  if (e.newState !== 'open' || !e.target.matches || !e.target.matches('.dropdown')) return;
  Array.prototype.forEach.call(e.target.querySelectorAll('.menu'), function (list) {
    var row = list.querySelector('.menu-item:is([aria-current], [aria-pressed="true"], [aria-checked="true"])');
    if (!row) return;
    var top = row.offsetTop, height = row.offsetHeight, room = list.clientHeight;
    if (top < list.scrollTop || top + height > list.scrollTop + room) list.scrollTop = top - (room - height) / 2;
  });
  var search = e.target.querySelector(':scope > .menu-search .field');
  if (search && matchMedia('(pointer: fine)').matches) search.focus({ preventScroll: true });
}, true);   // capture: toggle does not bubble
