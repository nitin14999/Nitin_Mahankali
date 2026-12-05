/* diagram-tour.js – makes the process diagram on each case-study page "live".
   1. Molecules travel along every pipe (path.flow) in the first diagram.
   2. A guided tour highlights one part of the diagram at a time and explains it below.
   Steps are defined on each page in window.TOUR = { steps:[{x,y,w,h,t,d}], ui:{...} }.
   Respects prefers-reduced-motion (no particles, no autoplay). */
(function () {
  var cfg = window.TOUR;
  var svg = document.querySelector('.diagram svg');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent =
    '.tour-hl{fill:var(--nh3);fill-opacity:.08;stroke:var(--nh3);stroke-width:3;rx:14;' +
    'transition:x .6s ease,y .6s ease,width .6s ease,height .6s ease;pointer-events:none}' +
    '.tour-hl.pulse{animation:tourPulse 2.2s ease-in-out infinite}' +
    '@keyframes tourPulse{50%{stroke-opacity:.35;fill-opacity:.16}}' +
    '.tour{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 18px;align-items:start;' +
    'margin-top:14px;padding:16px 18px;background:var(--soft);border:1px solid var(--rule);border-left:4px solid var(--nh3)}' +
    '.tour .n{font:700 28px/1 "IBM Plex Sans Condensed","IBM Plex Sans",sans-serif;color:var(--nh3);min-width:2.2ch}' +
    '.tour h3{font-size:19px;margin:0 0 4px}.tour p{margin:0;color:var(--ink);font-size:15.5px}' +
    '.tour .ctl{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px}' +
    '.tour button{font:600 14px "IBM Plex Sans",sans-serif;color:var(--ink);background:var(--paper);border:1px solid var(--rule);' +
    'border-radius:99px;padding:4px 12px;cursor:pointer}.tour button:hover{border-color:var(--nh3)}' +
    '.tour .dots{display:flex;gap:6px;margin-left:6px}.tour .dots button{width:12px;height:12px;padding:0;border-radius:50%}' +
    '.tour .dots button[aria-current=true]{background:var(--nh3);border-color:var(--nh3)}' +
    '.tour .txt{min-height:4.8em}' +
    '@media(prefers-reduced-motion:reduce){.tour-hl{transition:none}.tour-hl.pulse{animation:none}}';
  document.head.appendChild(css);

  /* 1. particles along pipes */
  if (!reduce) {
    var paths = svg.querySelectorAll('path.flow');
    var layer = document.createElementNS(NS, 'g');
    layer.setAttribute('aria-hidden', 'true');
    svg.appendChild(layer);
    paths.forEach(function (p) {
      var len = 0;
      try { len = p.getTotalLength(); } catch (e) { return; }
      if (!len) return;
      var colour = getComputedStyle(p).stroke || '#a993ff';
      var dur = Math.max(1.6, len / 70);
      var count = len > 220 ? 3 : 2;
      for (var i = 0; i < count; i++) {
        var c = document.createElementNS(NS, 'circle');
        c.setAttribute('r', '5');
        c.setAttribute('fill', colour);
        c.setAttribute('stroke', 'var(--paper)');
        c.setAttribute('stroke-width', '1.5');
        var m = document.createElementNS(NS, 'animateMotion');
        m.setAttribute('dur', dur.toFixed(2) + 's');
        m.setAttribute('repeatCount', 'indefinite');
        m.setAttribute('begin', (-(dur / count) * i).toFixed(2) + 's');
        m.setAttribute('path', p.getAttribute('d'));
        c.appendChild(m);
        layer.appendChild(c);
      }
    });
  }

  /* 2. guided tour */
  if (!cfg || !cfg.steps || !cfg.steps.length) return;
  var ui = cfg.ui || {};
  var steps = cfg.steps;
  var hl = document.createElementNS(NS, 'rect');
  hl.setAttribute('class', 'tour-hl pulse');
  svg.appendChild(hl);

  var host = svg.closest('.scroll') || svg.parentNode;
  var box = document.createElement('div');
  box.className = 'tour';
  box.setAttribute('aria-live', 'polite');
  box.innerHTML = '<div class="n"></div><div class="txt"><h3></h3><p></p></div>' +
    '<div class="ctl"><button type="button" data-a="prev" aria-label="' + (ui.prev || 'Previous') + '">←</button>' +
    '<button type="button" data-a="play"></button>' +
    '<button type="button" data-a="next" aria-label="' + (ui.next || 'Next') + '">→</button><div class="dots"></div></div>';
  host.parentNode.insertBefore(box, host.nextSibling);
  var dots = box.querySelector('.dots');
  steps.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', (ui.step || 'Step') + ' ' + (i + 1));
    b.addEventListener('click', function () { go(i); stop(); });
    dots.appendChild(b);
  });

  var idx = 0, timer = null, playing = !reduce;
  var playBtn = box.querySelector('[data-a=play]');
  function label() { playBtn.textContent = playing ? (ui.pause || '❚❚ Pause') : (ui.play || '▶ Play'); }
  function go(i) {
    idx = (i + steps.length) % steps.length;
    var s = steps[idx];
    hl.setAttribute('x', s.x); hl.setAttribute('y', s.y);
    hl.setAttribute('width', s.w); hl.setAttribute('height', s.h);
    box.querySelector('.n').textContent = (idx + 1) + '/' + steps.length;
    box.querySelector('h3').textContent = s.t;
    box.querySelector('p').textContent = s.d;
    dots.querySelectorAll('button').forEach(function (b, j) { b.setAttribute('aria-current', j === idx ? 'true' : 'false'); });
  }
  function start() { playing = true; label(); clearInterval(timer); timer = setInterval(function () { go(idx + 1); }, cfg.interval || 6000); }
  function stop() { playing = false; label(); clearInterval(timer); }
  box.querySelector('[data-a=prev]').addEventListener('click', function () { go(idx - 1); stop(); });
  box.querySelector('[data-a=next]').addEventListener('click', function () { go(idx + 1); stop(); });
  playBtn.addEventListener('click', function () { playing ? stop() : start(); });
  go(0);
  if (playing) start(); else label();
})();
