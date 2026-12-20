// ── FOOTER TOOLTIPS: hovering a footer link shows a small square card above the cursor that follows it.
// It appears instantly, and moving from one footer link to the next keeps the card up and animates its
// width to the new text. Only on devices with a real mouse; decorative, so screen readers skip it ──
(function () {
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var TIPS = [
    ['a[href*="linkedin.com"]', "let's connect!"],
    ['a[href^="/Resume.pdf"]', 'hiring?'],
    ['a[href="/work/"]', "let's go back"],
    ['a.footer-top', "let's go again!"]
  ];
  var rows = document.querySelectorAll('.footer-links');
  if (!rows.length) return;

  var css = document.createElement('style');
  css.textContent =
    '.footer-tip { position: fixed; left: 0; top: 0; z-index: 9990; pointer-events: none; display: flex; justify-content: center; align-items: center;' +
    ' height: 30px; overflow: hidden; white-space: nowrap; background: #fff; color: #000; border-radius: 0; font-size: 0.78rem; font-weight: 500;' +
    ' letter-spacing: 0.04em; opacity: 0; transition: opacity 0.12s ease, width 0.32s cubic-bezier(0.2, 0.9, 0.25, 1); will-change: transform, width; }' +
    '.footer-tip.is-on { opacity: 1; transition: opacity 0s, width 0.32s cubic-bezier(0.2, 0.9, 0.25, 1); }' +
    '.footer-tip.is-jump { transition: opacity 0s, width 0s; }' +
    '.footer-tip-measure { position: fixed; left: -9999px; top: 0; visibility: hidden; white-space: nowrap; font-size: 0.78rem; font-weight: 500; letter-spacing: 0.04em; }' +
    '@media (prefers-reduced-motion: reduce) { .footer-tip, .footer-tip.is-on { transition: none; } }';
  document.head.appendChild(css);

  var tip = document.createElement('div'), text = document.createElement('span'), measure = document.createElement('span');
  tip.className = 'footer-tip'; tip.setAttribute('aria-hidden', 'true'); tip.appendChild(text);
  measure.className = 'footer-tip-measure'; measure.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tip); document.body.appendChild(measure);

  var PAD = 12, GAP = 22, EDGE = 8;       // side padding (each side), space above the cursor, room kept from the window's edges
  var on = false, width = 0, hideTimer = 0, x = 0, y = 0, raf = 0;

  function place() {
    raf = 0;
    var left = Math.max(EDGE, Math.min(innerWidth - EDGE - width, x - width / 2));
    var top = y - GAP - 30;
    if (top < EDGE) top = y + GAP;        // no room above: show it below the cursor
    tip.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)';
  }
  function follow(e) { x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(place); }

  function show(label, e) {
    clearTimeout(hideTimer);
    measure.textContent = label;
    width = Math.ceil(measure.getBoundingClientRect().width) + PAD * 2;
    text.textContent = label;
    if (!on) {                            // from hidden: appear at once at the right size, no width animation
      tip.classList.add('is-jump');
      tip.style.width = width + 'px';
      follow(e); place();
      void tip.offsetWidth;
      tip.classList.add('is-on');
      tip.classList.remove('is-jump');
      on = true;
    } else {
      tip.style.width = width + 'px';     // already up (came from another footer link): the width animates
    }
  }
  function hide() { clearTimeout(hideTimer); on = false; tip.classList.remove('is-on'); }

  rows.forEach(function (row) {
    TIPS.forEach(function (t) {
      row.querySelectorAll(t[0]).forEach(function (a) {
        a.addEventListener('mouseenter', function (e) { show(t[1], e); });
        a.addEventListener('mousemove', follow);
        // a short grace period, so crossing the gap to the next footer link keeps the card up
        a.addEventListener('mouseleave', function () { clearTimeout(hideTimer); hideTimer = setTimeout(hide, 260); });
      });
    });
    // a footer link without a tooltip hides the card right away
    row.querySelectorAll('a').forEach(function (a) {
      if (!TIPS.some(function (t) { return a.matches(t[0]); })) a.addEventListener('mouseenter', hide);
    });
    row.addEventListener('mousemove', function (e) { if (on) follow(e); });
    row.addEventListener('mouseleave', hide);
  });
  addEventListener('scroll', function () { if (on) hide(); }, { passive: true });
})();
