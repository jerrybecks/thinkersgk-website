/* Make each service card clickable: a click anywhere on the card follows the card's own link.
   Real links inside the card keep working normally; Ctrl/Cmd/middle-click opens a new tab. */
(function () {
  'use strict';
  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button > 1) return;
    var target = event.target;
    if (target.closest('a, button, input, select, textarea, label')) return;
    var card = target.closest('.dp-pillar, .dp-item');
    if (!card) return;
    var link = card.querySelector('a.btn[href]');
    if (!link) return;
    if (window.getSelection && String(window.getSelection())) return; // let people select text
    if (event.ctrlKey || event.metaKey || event.button === 1) window.open(link.href, '_blank', 'noopener');
    else window.location.href = link.href;
  });
})();
