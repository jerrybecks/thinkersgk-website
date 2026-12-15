/* Centres an incomplete last row in card grids (e.g. 4 cards in a 3-column grid). */
(function () {
  'use strict';
  var CARDISH = /card|item|pillar|step|feature|lane|chip|tile|stat|post|path/i;
  function run() {
    var grids = document.querySelectorAll('main *');
    for (var i = 0; i < grids.length; i++) {
      var g = grids[i];
      var cs = getComputedStyle(g);
      if (cs.display !== 'grid') continue;
      if (g.closest('form, .tgk-hero-backdrop, .home-cinematic-hero, footer, nav')) continue;
      var kids = [];
      for (var k = 0; k < g.children.length; k++) {
        var c = g.children[k];
        c.style.left = ''; c.style.position = c.dataset.tgkOrphan ? '' : c.style.position;
        delete c.dataset.tgkOrphan;
        if (getComputedStyle(c).display !== 'none') kids.push(c);
      }
      if (kids.length < 2) continue;
      var cardish = kids.every(function (c) { return CARDISH.test(c.className) || c.tagName === 'A' || c.tagName === 'ARTICLE'; });
      if (!cardish) continue;
      var cols = cs.gridTemplateColumns.split(' ').filter(Boolean).length;
      if (cols < 2) continue;
      var rem = kids.length % cols;
      if (!rem) continue;
      var gap = parseFloat(cs.columnGap) || 0;
      var cell = kids[0].getBoundingClientRect().width;
      var track = parseFloat(cs.gridTemplateColumns.split(' ')[0]) || 0;
      if (Math.abs(cell - track) > 2) continue;
      var shift = (cols - rem) * (cell + gap) / 2;
      for (var j = kids.length - rem; j < kids.length; j++) {
        kids[j].dataset.tgkOrphan = '1';
        kids[j].style.position = 'relative';
        kids[j].style.left = shift + 'px';
      }
    }
  }
  var t;
  function schedule() { clearTimeout(t); t = setTimeout(run, 120); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule); else schedule();
  window.addEventListener('load', schedule);
  window.addEventListener('resize', schedule);
})();
