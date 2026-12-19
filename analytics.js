/* ── ANALYTICS (Umami) ──
   Umami's own script counts page views, referrers, countries and devices. This file adds what a
   visitor actually does on each page, as Umami events (Umami > Events, and each visit's timeline
   under Sessions). It loads before Umami's script on every page.

   What is sent (names are "<what> · <page>"; page = Home, PyxMagic, Arctic Zoo, Apple Watch, Dam,
   Crossword, 404):
   - Read · <page> · <section>   how long a section was on screen, for each stretch someone stays on it
                                 (3s or more): seconds + a time band. A section counts while it covers
                                 the reading line (40% down the screen), the tab is visible and the
                                 visitor has moved, scrolled, tapped or typed in the last 2 minutes.
   - Time on page · <page>       active seconds on the page, sent when the tab is hidden or closed
   - Scroll <n>% · <page>        25 / 50 / 75 / 100% of the page reached (scrolling pages only)
   - Open project · <project>    a project card on the home page
   - Open resume                 any resume link (from: nav, footer, page)
   - Link · <site>               any link to another site (LinkedIn, crosswordleague.com, the article)
   - Click · <page> · <label>    any other link or button (nav, View Work, arrows, the video player)
   - Zoom · <image>              an image opened in the lightbox (and each one stepped to with the arrows)
   - Video · play / 25-100%      the gameplay demo on the CrosswordLeague page
   - Slider · <page> · <month>   the lobby slider on the CrosswordLeague page: each month someone
                                 settles on (once per month per visit)
   - Contact · started / sent / error   the contact form (the error's message, never what was typed)
   - 404 · <address>             a missing address someone landed on, and where they came from
   Session property: lite = yes/no (hardware acceleration off).

   Your own visits: open any page with ?notrack=1 once per browser (?notrack=0 undoes it).
   Only lexrubin.com is counted (data-domains on Umami's script), so local testing sends nothing. */
(function () {
  var MIN_STINT = 3, IDLE_MS = 120000, LINE = 0.4;
  var path = location.pathname;
  var PAGES = { '/work/': 'Home', '/1/': 'PyxMagic', '/2/': 'Arctic Zoo', '/3/': 'Apple Watch', '/4/': 'Dam', '/5/': 'Crossword' };
  var is404 = !!document.querySelector('.nf-card');
  var page = is404 ? '404' : (PAGES[path] || PAGES[path + '/'] || path);

  // ── your own visits: ?notrack=1 turns tracking off in this browser, ?notrack=0 back on ──
  var nt = /[?&]notrack=([01])/.exec(location.search);
  if (nt) {
    try { nt[1] === '1' ? localStorage.setItem('umami.disabled', '1') : localStorage.removeItem('umami.disabled'); } catch (e) {}
    var note = document.createElement('div');
    note.textContent = nt[1] === '1' ? 'Analytics off in this browser' : 'Analytics on in this browser';
    note.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:10000;background:#111;color:#ccc;border:1px solid rgba(255,255,255,.2);padding:.7rem 1.1rem;font:500 12px/1 Inter,sans-serif;letter-spacing:.12em;text-transform:uppercase;pointer-events:none;transition:opacity .4s';
    var show = function () { document.body.appendChild(note); setTimeout(function () { note.style.opacity = '0'; }, 2600); setTimeout(function () { note.remove(); }, 3100); };
    document.body ? show() : addEventListener('DOMContentLoaded', show);
  }

  // ── the old addresses (/, /about/, /contact/) redirect here and leave the real referrer behind ──
  window.lrBeforeSend = function (type, payload) {
    if (type === 'event' && payload && !payload.name) {   // the page view
      try {
        var ref = sessionStorage.getItem('lr-ref');
        if (ref !== null) { payload.referrer = ref; sessionStorage.removeItem('lr-ref'); }
      } catch (e) {}
    }
    return payload;
  };

  // ── sending: events wait until Umami's script has sent its page view (when the page has loaded),
  //    so each visit's timeline starts with the page ──
  var queue = [], live = false;
  function send(name, data) {
    name = String(name).replace(/\s+/g, ' ').trim();
    if (name.length > 50) name = name.slice(0, 49) + '…';   // Umami's limit
    data = data || {};
    if (live) umami.track(name, data);
    else if (queue.length < 50) queue.push([name, data]);
  }
  function goLive(n) {
    if (window.umami && umami.track) {
      live = true;
      identify();
      queue.splice(0).forEach(function (q) { umami.track(q[0], q[1]); });
    } else if (n < 40) setTimeout(function () { goLive(n + 1); }, 250);
  }
  function afterLoad() { setTimeout(function () { goLive(0); }, 300); }
  document.readyState === 'complete' ? afterLoad() : addEventListener('load', afterLoad);
  function band(s) {
    return s < 5 ? 'under 5s' : s < 15 ? '5-15s' : s < 30 ? '15-30s' : s < 60 ? '30s-1m' : s < 120 ? '1-2m' : s < 300 ? '2-5m' : '5m+';
  }
  function clean(t, max) {
    return String(t || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().slice(0, max || 40);
  }

  // session property: hardware acceleration off (lite mode), once per visit
  function identify() {
    try {
      if (sessionStorage.getItem('lr-id') || !umami.identify) return;
      sessionStorage.setItem('lr-id', '1');
      umami.identify({ lite: window.lrLite ? 'yes' : 'no' });
    } catch (e) {}
  }

  function ready(fn) { document.readyState === 'loading' ? addEventListener('DOMContentLoaded', fn) : fn(); }
  ready(function () {
    // ── sections: what is on screen, and for how long ──
    var units = [];
    function unit(name, first, last) { if (first) units.push({ name: name, first: first, last: last || first }); }
    if (page === 'Home') {
      unit('Intro', document.querySelector('.hero'));
      document.querySelectorAll('.portfolio-item.full-width').forEach(function (c) { unit(project(c) + ' card', c); });
      unit('Websites', document.getElementById('sites'));
      unit('Artwork', document.getElementById('artwork'));
      unit('Testimonials', document.querySelector('.testimonials-section'));
      unit('Skills', document.querySelector('.skill-tickers'));
      unit('Contact', document.querySelector('.contact-section'));
    } else if (!is404) {
      unit('Intro', document.querySelector('.artwork-hero'));
      document.querySelectorAll('.cs-body').forEach(function (b) {
        var num = b.querySelector('.cs-process-num'), label = b.querySelector('.cs-section-label');
        if (num && label) unit(clean(num.textContent, 4) + ' ' + clean(label.textContent, 30), b);
      });
      document.querySelectorAll('.cs-chapter').forEach(function (c) {
        var t = clean(c.textContent, 30);
        if (/gallery/i.test(t)) unit(t, c, c.nextElementSibling || c);
      });
    }

    var lastInput = Date.now(), current = null, stint = 0, pageSecs = 0;
    ['mousemove', 'scroll', 'keydown', 'pointerdown', 'touchstart', 'wheel'].forEach(function (ev) {
      addEventListener(ev, function () { lastInput = Date.now(); }, { passive: true, capture: true });
    });
    function onScreen() {
      var y = innerHeight * LINE, hit = null;
      for (var i = 0; i < units.length; i++) {
        var top = units[i].first.getBoundingClientRect().top, bottom = units[i].last.getBoundingClientRect().bottom;
        if (top <= y && bottom > y) { hit = units[i]; break; }
      }
      // at the very bottom, short last sections can't reach the reading line
      if (!hit && units.length && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
        for (var j = units.length - 1; j >= 0; j--) {
          var r = units[j].last.getBoundingClientRect();
          if (r.bottom > 0 && r.top < innerHeight) { hit = units[j]; break; }
        }
      }
      return hit;
    }
    function endStint(min) {
      if (current && stint >= min) send('Read · ' + page + ' · ' + current.name, { seconds: stint, time: band(stint), page: page });
      stint = 0;
    }
    function check() {
      var now = onScreen();
      if (now !== current) { endStint(MIN_STINT); current = now; }
    }
    var scrollRaf = 0;
    addEventListener('scroll', function () {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(function () { scrollRaf = 0; check(); depth(); });
    }, { passive: true });
    setInterval(function () {
      if (document.visibilityState !== 'visible' || Date.now() - lastInput > IDLE_MS) return;
      pageSecs++;
      check();
      if (current) stint++;
    }, 1000);
    function leave() {   // the tab is hidden or the page is closing: send what's been counted so far
      endStint(1);
      if (pageSecs >= 1) send('Time on page · ' + page, { seconds: pageSecs, time: band(pageSecs), page: page });
      pageSecs = 0;
    }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') leave(); });
    addEventListener('pagehide', leave);

    // ── scroll depth ──
    var depthDone = {};
    function depth() {
      var h = document.documentElement.scrollHeight;
      if (h <= innerHeight + 40) return;
      var pct = (scrollY + innerHeight) / h;
      [25, 50, 75, 100].forEach(function (p) {
        if (!depthDone[p] && pct >= (p === 100 ? 0.98 : p / 100)) { depthDone[p] = 1; send('Scroll ' + p + '% · ' + page, { page: page }); }
      });
    }
    check();
    addEventListener('load', depth);

    // ── clicks ──
    function project(card) {
      var m = /location\s*=\s*'([^']+)'|window\.open\('([^']+)'/.exec(card.getAttribute('onclick') || '');
      var to = m ? (m[1] || m[2]) : '';
      return PAGES[to] || to.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '') || 'card';
    }
    function label(el) {
      var t = el.getAttribute('aria-label') || el.innerText || el.title || '';
      if (!clean(t)) { var img = el.querySelector('img[alt]'); t = img ? img.alt : ''; }
      return clean(t, 40) || clean(String(el.className).split(' ')[0], 30) || el.tagName.toLowerCase();
    }
    function where(el) { return el.closest('nav') ? 'nav' : el.closest('footer') ? 'footer' : 'page'; }
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var card = t.closest('.portfolio-item');
      if (card) {
        var to = project(card);
        if (/\./.test(to)) send('Link · ' + to, { page: page, from: 'card' });
        else send('Open project · ' + to, { page: page });
        return;
      }
      var a = t.closest('a[href]');
      if (a) {
        var href = a.getAttribute('href');
        if (/^mailto:/i.test(href)) return send('Click · ' + page + ' · Email link', { page: page, from: where(a) });
        if (/Resume\.pdf/i.test(href)) return send('Open resume', { page: page, from: where(a) });
        var u; try { u = new URL(a.href); } catch (err) { return; }
        if (u.host && u.host !== location.host) return send('Link · ' + u.host.replace(/^www\./, ''), { page: page, text: label(a), from: where(a) });
        return send('Click · ' + page + ' · ' + label(a), { page: page, to: u.pathname + u.hash, from: where(a) });
      }
      var b = t.closest('button, [role="button"]');
      if (b && b.id !== 'submit-btn' && !b.closest('[data-scrub]')) send('Click · ' + page + ' · ' + label(b), { page: page, from: where(b) });
    }, true);

    // ── lightbox: which images get opened (and stepped through) ──
    var lastZoom = '';
    function zoomed(box) {
      var m = box.querySelector('img, video');
      if (!m) return;
      var src = m.currentSrc || m.src || m.getAttribute('src') || '';
      if (!src || src === lastZoom) return;
      lastZoom = src;
      var alt = clean(m.getAttribute('alt') || m.getAttribute('aria-label'), 38);
      if (!alt || /^(artwork|image)$/i.test(alt)) alt = decodeURIComponent(src.split('?')[0].split('/').pop());
      send('Zoom · ' + alt, { page: page, file: decodeURIComponent(src.split('?')[0].split('/').pop()) });
    }
    document.querySelectorAll('.lightbox').forEach(function (box) {
      new MutationObserver(function () {
        if (box.classList.contains('open')) zoomed(box); else lastZoom = '';
      }).observe(box, { attributes: true, attributeFilter: ['class', 'src'], childList: true, subtree: true });
    });

    // ── the lobby slider (CrosswordLeague): each month settled on, once per visit ──
    document.querySelectorAll('[data-scrub]').forEach(function (box) {
      var seen = {};
      box.addEventListener('scrub', function (e) {
        if (seen[e.detail]) return;
        seen[e.detail] = 1;
        send('Slider · ' + page + ' · ' + e.detail, { page: page });
      });
    });

    // ── the gameplay video (CrosswordLeague) ──
    document.querySelectorAll('.cs-player-video').forEach(function (v) {
      var played = false, marks = {};
      v.addEventListener('play', function () { if (!played) { played = true; send('Video · play', { page: page }); } });
      v.addEventListener('timeupdate', function () {
        if (!v.duration) return;
        var p = v.currentTime / v.duration;
        [25, 50, 75, 100].forEach(function (m) {
          if (!marks[m] && p >= (m === 100 ? 0.97 : m / 100)) { marks[m] = 1; send('Video · ' + m + '%', { page: page }); }
        });
      });
    });

    // ── contact form: started, sent, or which error showed (never what was typed) ──
    var form = document.getElementById('contact-form'), status = document.getElementById('form-status');
    if (form && status) {
      var started = false;
      form.addEventListener('input', function () { if (!started) { started = true; send('Contact · started', { page: page }); } });
      new MutationObserver(function () {
        var msg = clean(status.textContent, 120);
        if (!msg || status.style.display === 'none') return;
        if (/^Message sent/i.test(msg)) send('Contact · sent', { page: page });
        else send('Contact · error', { page: page, message: msg });
      }).observe(status, { childList: true, characterData: true, subtree: true });
    }

    // ── 404: the missing address and where the visitor came from ──
    if (is404) send('404 · ' + clean(path + location.search, 42), { from: document.referrer || 'direct' });
  });
})();
