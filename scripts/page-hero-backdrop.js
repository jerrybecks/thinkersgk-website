/* Adds the homepage hero backdrop (globe still, overlay, grid, animated circuit traces)
   to the first hero section of the page. Styles: styles/page-hero-backdrop.css */
(function () {
  'use strict';
  var hero = document.querySelector('main .dp-hero, main .service-page-hero, main .page-header, .dp-hero, .service-page-hero, .page-header');
  if (!hero || hero.classList.contains('tgk-hero-backdrop')) return;

  function seeded(seed) {
    var s = seed;
    return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  }
  function circuit(width, height, count, seed) {
    var rand = seeded(seed), paths = '', pads = '';
    for (var i = 0; i < count; i += 1) {
      var x = rand() * width, y = rand() * height;
      var d = 'M' + x.toFixed(1) + ' ' + y.toFixed(1);
      pads += '<circle class="tgk-circuit-pad" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3"></circle>';
      var angle = Math.floor(rand() * 4) * Math.PI / 2;
      var segments = 4 + Math.floor(rand() * 3);
      for (var step = 0; step < segments; step += 1) {
        var length = 34 + rand() * 92;
        x = Math.max(12, Math.min(width - 12, x + Math.cos(angle) * length));
        y = Math.max(12, Math.min(height - 12, y + Math.sin(angle) * length));
        d += ' L' + x.toFixed(1) + ' ' + y.toFixed(1);
        angle += (rand() < 0.5 ? 1 : -1) * Math.PI / 4 * (rand() < 0.72 ? 1 : 2);
      }
      paths += '<path class="tgk-circuit-trace" d="' + d + '"></path>';
      if (rand() < 0.55) {
        paths += '<path class="tgk-circuit-trace tgk-circuit-trace--live' + (rand() < 0.28 ? ' tgk-circuit-trace--gold' : '') +
          '" d="' + d + '" style="animation-delay:' + (rand() * 5).toFixed(2) + 's"></path>';
      }
      pads += '<circle class="tgk-circuit-pad" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3"></circle>';
    }
    return paths + pads;
  }

  var layers = document.createDocumentFragment();
  ['still', 'overlay', 'grid'].forEach(function (name) {
    var el = document.createElement('div');
    el.className = 'tgk-hero-backdrop__layer tgk-hero-backdrop__' + name;
    el.setAttribute('aria-hidden', 'true');
    layers.appendChild(el);
  });
  var pattern = document.createElement('div');
  pattern.className = 'tgk-hero-backdrop__layer tgk-hero-backdrop__pattern';
  pattern.setAttribute('aria-hidden', 'true');
  pattern.innerHTML = '<svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice"><g>' + circuit(1200, 520, 18, 212) + '</g></svg>';
  layers.appendChild(pattern);

  hero.insertBefore(layers, hero.firstChild);
  hero.classList.add('tgk-hero-backdrop');
})();
