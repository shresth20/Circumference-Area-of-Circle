/* ==========================================================================
 * welcome.js -- the desert night, brought to life
 * --------------------------------------------------------------------------
 * The welcome screen IS the page art (assets/images/welcome.webp), untouched:
 * nothing here redraws it. Every effect is laid over something the picture
 * already has -- a halo breathing round its moon, a few of its stars
 * twinkling brighter, and now and then a shooting star across the open sky.
 * At rest every layer is invisible, so the screen reads as the picture alone.
 *
 *   WelcomeFX.start()   build once, start the loops
 *   WelcomeFX.stop()    kill every loop and put the picture back at rest
 *
 * All positions are in the picture's own pixels (1672 x 941) and turned into
 * percentages of the art box, so they hold at every screen size. Motion is
 * transform / opacity only (GSAP, time-based). Under reduced motion the
 * picture is simply shown, still. Load order: after gsap, before pages.js.
 * ========================================================================== */
(function (global) {
  'use strict';

  var gsap = global.gsap;
  var IW = 1672, IH = 941;                       /* welcome.webp, in px */

  /* the stars the picture already has: x, y, size (% of the art's width) */
  var SPARKS = [
    [205, 42, 3], [80, 152, 2.6], [528, 69, 1.6], [1183, 69, 1.6],
    [1385, 162, 2], [1578, 268, 2.6], [1483, 341, 1.8], [190, 228, 1.6],
    [262, 103, 1.2], [168, 162, 1.2], [1110, 40, 1.4], [1640, 190, 1.4]
  ];
  /* shooting stars: from, to -- open sky only, clear of the moon and title */
  var METEORS = [
    [[620, 30], [440, 125]], [[1200, 30], [1030, 110]],
    [[210, 90], [60, 205]]
  ];

  var dom = null, live = [], running = false;

  function reduced() { return !!(global.Motion && global.Motion.reducedMotion && global.Motion.reducedMotion()); }
  function px(x) { return (x / IW * 100) + '%'; }
  function py(y) { return (y / IH * 100) + '%'; }
  function h(cls, parent) {
    var e = document.createElement('div');
    e.className = cls;
    e.setAttribute('aria-hidden', 'true');
    parent.appendChild(e);
    return e;
  }
  /* A mover: a box 1% x 1% of the art at its top-left corner, so xPercent /
     yPercent of 100 move it by 1% of the art -- no measuring, any size. */
  function at(x, y) { return { xPercent: x / IW * 10000, yPercent: y / IH * 10000 }; }
  var STAR_PATH = 'M50 0 C54 38 62 46 100 50 C62 54 54 62 50 100 C46 62 38 54 0 50 C38 46 46 38 50 0Z';

  function build() {
    if (dom) return dom;
    var scene = document.getElementById('welcomeScene');
    if (!scene) return null;
    dom = { scene: scene };

    /* the moon's halo */
    dom.halo = h('wfx-halo', scene);

    /* the stars twinkling */
    dom.sparks = SPARKS.map(function (s) {
      var e = h('wfx-spark', scene);
      e.style.left = px(s[0]); e.style.top = py(s[1]); e.style.width = s[2] + '%';
      e.innerHTML = '<svg viewBox="0 0 100 100" focusable="false"><path d="' + STAR_PATH + '"/></svg>';
      return e;
    });

    /* a shooting star, reused */
    dom.meteor = h('wfx-mover wfx-meteor', scene);
    dom.meteorTail = h('wfx-meteor__tail', dom.meteor);
    return dom;
  }

  function keep(a) { live.push(a); return a; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function loops() {
    /* the moon's halo, breathing slowly */
    keep(gsap.fromTo(dom.halo, { opacity: 0.25 },
      { opacity: 0.75, duration: 3.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }));

    /* stars twinkling, each on its own clock */
    dom.sparks.forEach(function (e) {
      gsap.set(e, { xPercent: -50, yPercent: -50, scale: 0.2, opacity: 0, rotation: -30 });
      var tl = gsap.timeline({ repeat: -1, repeatDelay: rnd(0.4, 2.4), delay: rnd(0, 2.5) });
      tl.to(e, { scale: 1.15, opacity: 1, rotation: 0, duration: 0.5, ease: 'power2.out' })
        .to(e, { scale: 0.2, opacity: 0, rotation: 30, duration: 0.6, ease: 'power2.in' });
      keep(tl);
    });

    /* now and then, a shooting star */
    function meteor() {
      var m = METEORS[Math.floor(Math.random() * METEORS.length)];
      var a = m[0], b = m[1];
      var ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      gsap.set(dom.meteorTail, { rotation: ang });
      var tl = gsap.timeline({ onComplete: function () { keep(gsap.delayedCall(rnd(4, 8), meteor)); } });
      tl.set(dom.meteor, Object.assign(at(a[0], a[1]), { opacity: 0 }))
        .to(dom.meteor, Object.assign(at(b[0], b[1]), { duration: 0.9, ease: 'power1.in' }))
        .to(dom.meteor, { opacity: 1, duration: 0.2, ease: 'power1.out' }, 0)
        .to(dom.meteor, { opacity: 0, duration: 0.3, ease: 'power1.in' }, 0.6);
      keep(tl);
    }
    keep(gsap.delayedCall(rnd(2, 4), meteor));
  }

  function start() {
    if (!gsap || !build()) return;
    stop();
    running = true;
    if (reduced()) return;
    loops();
  }

  function stop() {
    running = false;
    live.forEach(function (a) { a.kill(); });
    live = [];
    if (!dom) return;
    gsap.set([dom.halo, dom.meteor].concat(dom.sparks), { opacity: 0 });
  }

  global.WelcomeFX = { start: start, stop: stop };
})(window);
