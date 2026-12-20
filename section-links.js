// Section links in a case study's "In this case study" list (and a link straight to one, like /5/#results).
// The browser would scroll to where a section is drawn, but sections still coming up the page are
// drawn tipped back and lowered by the card deck, so it overshot (and on phones, where the tilt's
// perspective is tighter, landed nowhere near). This scrolls to where the section sits at rest instead.
(function () {
  function restingTop(el) { var y = 0, n = el; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; }
  function target(hash) {
    if (!hash || hash.length < 2) return null;
    var el = document.getElementById(decodeURIComponent(hash.slice(1)));
    return el && (el.classList.contains('cs-body') || el.classList.contains('artworks-section')) ? el : null;
  }
  function jump(el, smooth) {
    var margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, restingTop(el) - margin), behavior: smooth && !reduce ? 'smooth' : 'instant' });
    // keyboard users carry on from the section they jumped to
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.cs-toc a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var el = target(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    if (history.pushState) history.pushState(null, '', a.getAttribute('href'));
    jump(el, true);
  });
  // arriving with a section in the address: once the page has laid out, settle on its resting spot.
  // The browser makes its own jump to it around the load event (to the tipped-back spot), so for a
  // moment any scroll that isn't the visitor's own is put back, until they scroll or touch anything.
  function arrive() {
    var el = target(location.hash);
    if (!el) return;
    var on = true, raf = 0;
    function stop() { on = false; }
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) { addEventListener(t, stop, { once: true, passive: true }); });
    setTimeout(stop, 1500);
    addEventListener('scroll', function () {
      if (on && !raf) raf = requestAnimationFrame(function () { raf = 0; if (on) jump(el, false); });
    }, { passive: true });
    jump(el, false);
  }
  if (document.readyState === 'complete') arrive(); else addEventListener('load', function () { setTimeout(arrive, 0); });
  addEventListener('popstate', function () { var el = target(location.hash); if (el) jump(el, true); });
})();
