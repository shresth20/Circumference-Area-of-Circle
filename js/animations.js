/* ==========================================================================
 * animations.js -- the beats this lesson is built out of, and its sound
 * --------------------------------------------------------------------------
 * Everything here returns a GSAP animation made through motion.js, so every
 * one is tracked: Skip lands them all on their last frame, and a Replay kills
 * them and hands back whatever they had written inline. Nothing in this file
 * decides WHEN it happens -- that is pages.js and the sections.
 *
 * Load order: js/motion.js -> js/flow.js -> js/geo.js -> js/animations.js
 * ========================================================================== */
(function (global) {
  'use strict';

  var M = global.Motion;
  var G = global.Geo;
  var NS = 'http://www.w3.org/2000/svg';

  /* ======================================================================
   * Sound
   * ====================================================================== */
  var CLIPS = {
    click:   'assets/audio/button-click.webm',
    correct: 'assets/audio/correct-answer.webm',
    wrong:   'assets/audio/incorrect-answer.webm',
    cheer:   'assets/audio/confetti-sound.webm'
  };
  var A = global.GameAudio;
  var live = Object.create(null);
  var RING_MS = { correct: 600, wrong: 600 };
  var rang = Object.create(null);

  function sfx(key) {
    var src = CLIPS[key];
    if (!src || !A || !M || !M.mayPlay(key)) return;
    if (live[key]) live[key].stop();
    var h = live[key] = A.play(src, { keep: true });
    h.done.then(function () { if (live[key] === h) live[key] = null; });
    rang[key] = performance.now();
  }
  function ringing() {
    var now = performance.now(), left = 0;
    Object.keys(RING_MS).forEach(function (k) {
      if (rang[k]) left = Math.max(left, rang[k] + RING_MS[k] - now);
    });
    return left;
  }
  var POP_GATE = 46;
  var popAt = 0;
  function pop() {
    var now = performance.now();
    if (!A || (M.isMuted && M.isMuted())) return;
    if (now - popAt < POP_GATE) return;
    popAt = now;
    A.play(CLIPS.click, { keep: true, volume: 0.3, rate: 0.94 + Math.random() * 0.2 });
  }

  /* ======================================================================
   * Strokes -- the dash trick
   * ====================================================================== */
  function pathLength(p) {
    try { return p.getTotalLength ? p.getTotalLength() : 0; } catch (e) { return 0; }
  }
  function stroke(tl, path, at, seconds, ease) {
    var len = pathLength(path) || 1;
    path.style.strokeDasharray = len + ' ' + len;
    path.style.strokeDashoffset = len;
    tl.to(path, { strokeDashoffset: 0, duration: M.dur(seconds), ease: ease || 'power2.out' }, M.gap(at));
  }
  function undash(paths) {
    paths.forEach(function (p) {
      if (!p || !p.style) return;
      p.style.strokeDasharray = '';
      p.style.strokeDashoffset = '';
    });
  }
  /* A line drawn from its start to its end. */
  function growLine(line, seconds, ease) {
    M.set(line, { opacity: 1 });
    var tl = M.timeline({ revert: function () { undash([line]); } });
    stroke(tl, line, 0, seconds || 0.5, ease || 'power2.out');
    return tl;
  }

  /* ---- the callout arrow, drawn in -----------------------------------------
     Two strokes of one pen, in the order a hand makes them: the shaft is
     drawn from the label's end in toward the part, and the head is put on
     its tip while the shaft still has a few frames to run -- that overlap is
     what makes them read as one gesture. The shaft is dashed, and a dashed
     line cannot be drawn with the dash trick (the trick IS a dash pattern),
     so it is drawn through a mask: a solid, wider path over the same curve
     is stroked out from the label, and the dashes show wherever it has
     reached. The shaft is turned round so its dash pattern starts AT the
     tip -- a dash always meets the head, whatever the length. */
  var shaftMasks = 0;

  function reverseQuad(d) {
    var n = String(d).replace(/[MQ,]/g, ' ').trim().split(/\s+/).map(Number);
    if (n.length !== 6 || n.some(isNaN)) return d;
    return 'M' + n[4] + ' ' + n[5] + ' Q' + n[2] + ' ' + n[3] + ' ' + n[0] + ' ' + n[1];
  }
  function dashedShaft(arrow) {
    if (!arrow.__mask) {
      var svg = arrow.ownerSVGElement;
      /* a defs of their own, straight under the picture: the first one in
         it may be inside a section's group, hidden while that section is */
      var defs = svg.querySelector('#shaftDefs');
      if (!defs) {
        defs = svg.insertBefore(document.createElementNS(NS, 'defs'), svg.firstChild);
        defs.setAttribute('id', 'shaftDefs');
      }
      var id = 'shaftMask' + (++shaftMasks);
      var mask = document.createElementNS(NS, 'mask');
      mask.setAttribute('id', id);
      mask.setAttribute('maskUnits', 'userSpaceOnUse');
      mask.setAttribute('x', -1000); mask.setAttribute('y', -1000);
      mask.setAttribute('width', 3000); mask.setAttribute('height', 3000);
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('class', 'cg__pointer-mask');
      mask.appendChild(path);
      defs.appendChild(mask);
      arrow.setAttribute('mask', 'url(#' + id + ')');
      arrow.__mask = path;
    }
    var d = arrow.getAttribute('d');
    if (arrow.__rev && d === arrow.__rev) d = arrow.__fwd;
    arrow.__fwd = d;
    arrow.__rev = reverseQuad(d);
    arrow.setAttribute('d', arrow.__rev);
    arrow.__mask.setAttribute('d', d);
    return arrow.__mask;
  }
  function pointerIn(p, pace) {
    var k = pace || 1;
    M.set([p.line, p.head], { opacity: 1 });
    var reveal = dashedShaft(p.line);
    var tl = M.timeline({ revert: function () { undash([p.line, p.head, reveal]); } });
    stroke(tl, reveal, 0, 0.46 * k, 'power2.inOut');
    stroke(tl, p.head, 0.38 * k, 0.16 * k, 'power2.out');
    tl.call(pop, null, 0);
    return tl;
  }

  /* ---- the dock box and its leader ------------------------------------------ */
  /* The leader is dotted, and so cannot be drawn with the dash trick; its
     mask (a solid, wider path over the same line) is stroked out from the
     box instead, and the dots show wherever it has reached. */
  function leaderIn(l) {
    M.set(l.line, { opacity: 1 });
    var tl = M.timeline({ revert: function () { undash([l.mask]); } });
    stroke(tl, l.mask, 0.14, 0.52, 'power1.inOut');
    return tl;
  }

  /* A name dropped in the right box: it flies the rest of the way into the
     box and shrinks out as the word is set inside -- the chip becoming the
     label. dx/dy are how far the box's centre is from the chip's, measured
     by the caller on screen. */
  function chipDock(chip, dx, dy) {
    var x = global.gsap.getProperty(chip, 'x') || 0;
    var y = global.gsap.getProperty(chip, 'y') || 0;
    return M.to(chip, {
      x: x + dx, y: y + dy, scale: 0.55, opacity: 0,
      duration: M.dur(0.4), ease: 'power2.inOut', overwrite: 'auto',
      onComplete: function () {
        chip.classList.add('is-docked');
        M.set(chip, { clearProps: 'transform,opacity' });
      }
    });
  }

  /* The box, answered: the border turns green (a class -- a state it stays
     in), the word pops in, the tick lands beside it, and the box gives one
     short pulse. */
  function boxRight(box) {
    box.rect.classList.remove('is-wrong', 'is-near');
    box.rect.classList.add('is-right');
    sfx('correct');
    M.set(box.text, { opacity: 0, scale: 0.7, transformOrigin: 'center center' });
    M.set(box.badge, { opacity: 1, scale: 0, transformOrigin: 'center center' });
    var tl = M.timeline({ willChange: [box.text, box.badge], willChangeValue: 'transform, opacity' });
    tl.to(box.rect, { scale: 1.05, transformOrigin: 'center center', duration: M.dur(0.14), ease: 'power2.out' }, 0)
      .to(box.rect, { scale: 1, duration: M.dur(0.3), ease: M.POP }, M.gap(0.14))
      .to(box.text, { opacity: 1, scale: 1, duration: M.dur(0.36), ease: 'back.out(1.7)' }, M.gap(0.06))
      .to(box.badge, { scale: 1, duration: M.dur(0.34), ease: M.POP }, M.gap(0.16));
    return tl;
  }
  /* The same state with no movement and no chime: for a box a skip answered. */
  function boxPut(box) {
    box.rect.classList.remove('is-wrong', 'is-near');
    box.rect.classList.add('is-right');
    M.set(box.rect, { opacity: 1 });
    M.set(box.text, { opacity: 1 });
    M.set(box.badge, { opacity: 1 });
  }

  /* ---- the circle made by a pen ---------------------------------------------
     A dot lands on the top of the ring and runs once round it, the stroke
     drawn behind it; then the colour is poured in. */
  function drawCircle(s, opts) {
    var o = opts || {};
    var seconds = o.time || 1.3;
    var tip = G.el('circle', { 'class': 'cg__dot-core', r: 7 }, s.g);
    var start = s.at(-Math.PI / 2);
    tip.setAttribute('cx', start.x);
    tip.setAttribute('cy', start.y);
    M.set(tip, { opacity: 1, scale: 0, transformOrigin: 'center center' });
    M.set(s.ring, { opacity: 1 });
    var run = { t: 0 };
    var tl = M.timeline({
      revert: function () {
        undash([s.ring]);
        if (tip.parentNode) tip.parentNode.removeChild(tip);
      }
    });
    tl.to(tip, { scale: 1, duration: M.dur(0.22), ease: M.POP }, 0);
    tl.call(pop, null, 0);
    stroke(tl, s.ring, 0.24, seconds, 'sine.inOut');
    tl.to(run, { t: 1, duration: M.dur(seconds), ease: 'sine.inOut', onUpdate: function () {
      var p = s.at(-Math.PI / 2 + G.TAU * run.t);
      tip.setAttribute('cx', G.round2(p.x));
      tip.setAttribute('cy', G.round2(p.y));
    } }, M.gap(0.24));
    tl.to(tip, { scale: 0, opacity: 0, duration: M.dur(0.2), ease: 'power2.in' }, M.gap(0.24 + seconds));
    if (o.fill !== false) {
      tl.fromTo(s.fill, { opacity: 0, scale: 0.86, svgOrigin: s.c.x + ' ' + s.c.y },
        { opacity: 1, scale: 1, duration: M.dur(0.5), ease: 'power2.out' }, M.gap(0.24 + seconds));
    }
    return tl;
  }
  /* The whole circle at once, for one that is not being watched. */
  function showCircle(s, o) {
    o = o || {};
    var els = o.fill === false ? [s.ring] : [s.ring, s.fill];
    var tl = M.timeline({ willChange: els, willChangeValue: 'opacity' });
    tl.to(els, { opacity: 1, duration: M.dur(o.time || 0.4), ease: 'power2.out' });
    return tl;
  }
  function putCircle(s, o) {
    o = o || {};
    M.set(o.fill === false ? [s.ring] : [s.ring, s.fill], { opacity: 1 });
  }

  /* ---- marks arriving and leaving ----------------------------------------- */
  /* Words (or any marks) landing one after another, each with the pop. */
  function labelsIn(els, each) {
    var list = [].concat(els).filter(Boolean);
    var tl = M.timeline({ willChange: list, willChangeValue: 'transform, opacity' });
    list.forEach(function (t, i) {
      var at = i * (each == null ? 0.16 : each);
      M.set(t, { opacity: 0, scale: 0.6, transformOrigin: 'center center' });
      tl.to(t, { opacity: 1, scale: 1, duration: M.dur(0.34), ease: 'back.out(1.7)' }, M.gap(at));
      tl.call(pop, null, M.gap(at));
    });
    return tl;
  }
  function labelIn(t) { return labelsIn([t]); }
  function labelsOut(els) {
    var list = [].concat(els).filter(Boolean);
    var tl = M.timeline({ willChange: list, willChangeValue: 'opacity' });
    tl.to(list, { opacity: 0, duration: M.dur(0.26), ease: 'power2.in' });
    return tl;
  }
  /* Marks faded in together (a group, a path), or to a level. */
  function fadeIn(els, seconds, stagger) {
    var list = [].concat(els).filter(Boolean);
    var tl = M.timeline({ willChange: list, willChangeValue: 'opacity' });
    tl.to(list, { opacity: 1, duration: M.dur(seconds || 0.4), ease: 'power2.out', stagger: M.gap(stagger || 0) });
    return tl;
  }
  function fadeTo(els, alpha, seconds) {
    var list = [].concat(els).filter(Boolean);
    var tl = M.timeline({ willChange: list, willChangeValue: 'opacity' });
    tl.to(list, { opacity: alpha, duration: M.dur(seconds || 0.4), ease: 'power2.inOut' });
    return tl;
  }
  /* Marks left standing, taken off together and handed back to rest. */
  function marksOut(els) {
    var list = [].concat(els).filter(Boolean);
    var tl = M.timeline({
      willChange: list, willChangeValue: 'opacity',
      revert: function () { M.set(list, { clearProps: 'opacity' }); }
    });
    tl.to(list, { opacity: 0, duration: M.dur(0.3), ease: 'power2.in' });
    return tl;
  }

  /* ---- a line, lit ----------------------------------------------------------- */
  var LINE_W = 5, LINE_LIT_W = 8;
  function lightLine(line, opts) {
    var o = opts || {};
    var tl = M.timeline({ willChange: line, willChangeValue: 'stroke-width' });
    line.classList.add('is-lit');
    tl.to(line, { strokeWidth: o.to || LINE_LIT_W, autoRound: false, duration: M.dur(0.28), ease: 'power2.out' }, 0);
    if (o.label) {
      tl.fromTo(o.label, { scale: 1, transformOrigin: 'center center' },
        { scale: 1.22, duration: M.dur(0.22), ease: 'power2.out' }, 0)
        .to(o.label, { scale: 1, duration: M.dur(0.36), ease: M.POP }, M.gap(0.22));
    }
    return tl;
  }
  function unlightLine(line, w) {
    var tl = M.timeline({
      revert: function () { line.classList.remove('is-lit'); M.set(line, { clearProps: 'strokeWidth' }); }
    });
    tl.to(line, { strokeWidth: w || LINE_W, autoRound: false, duration: M.dur(0.3), ease: 'power2.out' }, 0);
    return tl;
  }
  function pulseHold(marks) {
    [].concat(marks).filter(Boolean).forEach(function (m) {
      m.classList.remove('is-pulsing');
      void m.getBoundingClientRect().width;
      m.style.setProperty('--pulse-times', 'infinite');
      m.classList.add('is-pulsing');
    });
  }
  function pulseRelease(marks) {
    var list = [].concat(marks).filter(Boolean);
    var tl = M.timeline({ revert: function () { M.set(list, { clearProps: 'strokeWidth' }); } });
    list.forEach(function (m) {
      var now = parseFloat(getComputedStyle(m).strokeWidth);
      m.classList.remove('is-pulsing');
      m.style.removeProperty('--pulse-times');
      var rest = parseFloat(getComputedStyle(m).strokeWidth);
      tl.fromTo(m, { strokeWidth: now }, { strokeWidth: rest, autoRound: false, duration: M.dur(0.4), ease: 'power2.out' }, 0);
    });
    return tl;
  }
  var PULSE_SECS = 1.05;
  function partPulse(marks, times, secs) {
    var list = [].concat(marks).filter(Boolean);
    var n = times || 2;
    function off() {
      list.forEach(function (m) { m.classList.remove('is-pulsing'); m.style.removeProperty('--pulse-times'); });
    }
    var tl = M.timeline({ revert: off });
    tl.call(function () {
      list.forEach(function (m) {
        m.classList.remove('is-pulsing');
        void m.getBoundingClientRect().width;
        m.style.setProperty('--pulse-times', String(n));
        m.classList.add('is-pulsing');
      });
    }, null, 0);
    tl.call(function () {}, null, M.gap((secs || PULSE_SECS) * n));
    return tl;
  }
  /* A word lit: the glow class for a couple of breaths. */
  function glowText(els, times) {
    var list = [].concat(els).filter(Boolean);
    var n = times || 2;
    function off() { list.forEach(function (m) { m.classList.remove('is-glowing'); m.style.removeProperty('--pulse-times'); }); }
    var tl = M.timeline({ revert: off });
    tl.call(function () {
      list.forEach(function (m) {
        m.classList.remove('is-glowing');
        void m.getBoundingClientRect().width;
        m.style.setProperty('--pulse-times', String(n));
        m.classList.add('is-glowing');
      });
    }, null, 0);
    tl.call(function () {}, null, M.gap(1.1 * n));
    return tl;
  }
  /* A class held on marks for a while, then taken off (a glow, a tint). */
  function holdClass(els, cls, seconds) {
    var list = [].concat(els).filter(Boolean);
    var tl = M.timeline({ revert: function () { list.forEach(function (m) { m.classList.remove(cls); }); } });
    tl.call(function () { list.forEach(function (m) { m.classList.add(cls); }); }, null, 0);
    tl.call(function () {}, null, M.gap(seconds || 1.5));
    return tl;
  }

  /* ---- points ----------------------------------------------------------------- */
  function dotIn(d) {
    M.set(d.g, { opacity: 1 });
    var tl = M.timeline({ revert: function () { M.set(d.core, { clearProps: 'transform' }); } });
    tl.fromTo(d.core, { scale: 0, transformOrigin: 'center center' },
      { scale: 1, duration: M.dur(0.34), ease: M.POP });
    tl.call(pop, null, 0);
    return tl;
  }
  function dotCall(d) { d.g.classList.add('is-calling'); }
  function dotStill(d) { d.g.classList.remove('is-calling'); }
  function dotOut(d) {
    d.g.classList.remove('is-calling');
    var tl = M.timeline({ willChange: d.g, willChangeValue: 'opacity' });
    tl.to(d.g, { opacity: 0, duration: M.dur(0.3), ease: 'power2.in' });
    return tl;
  }
  /* A point caught where it belongs: one pop. */
  function snapDot(core) {
    pop();
    var tl = M.timeline({ revert: function () { M.set(core, { clearProps: 'transform' }); } });
    tl.fromTo(core, { scale: 1, transformOrigin: 'center center' },
      { scale: 1.45, duration: M.dur(0.14), ease: 'power2.out' })
      .to(core, { scale: 1, duration: M.dur(0.36), ease: M.POP });
    return tl;
  }

  /* ---- the figure moved -------------------------------------------------- */
  function moveGroup(g, vars, seconds, ease, origin) {
    var tl = M.timeline({ willChange: g, willChangeValue: 'transform' });
    var v = Object.assign({ duration: M.dur(seconds || 0.7), ease: ease || 'power2.inOut' }, vars);
    if (origin) v.svgOrigin = origin;
    tl.to(g, v);
    return tl;
  }
  function slideGroup(g, x, y, seconds) {
    return moveGroup(g, { x: x, y: y || 0 }, seconds || 0.75);
  }
  /* A piece caught by the place it belongs: snapped there, with the chime. */
  function snapTo(el, x, y, seconds) {
    pop();
    var tl = M.timeline({ willChange: el, willChangeValue: 'transform' });
    tl.to(el, { x: x, y: y, duration: M.dur(seconds || 0.2), ease: M.SNAP, overwrite: 'auto' });
    return tl;
  }
  /* ...or let go elsewhere: back to where it was, of its own accord. */
  function slideHome(el, x, y) {
    return M.to(el, { x: x, y: y, duration: M.dur(0.4), ease: 'power3.out', overwrite: 'auto' });
  }
  /* An outline lit once: a stroke over the shape that brightens and fades. */
  function glowOnce(path) {
    M.set(path, { opacity: 0 });
    var tl = M.timeline({ willChange: path, willChangeValue: 'opacity' });
    tl.to(path, { opacity: 1, duration: M.dur(0.3), ease: 'power2.out' })
      .to(path, { opacity: 0, duration: M.dur(0.6), ease: 'power2.in' }, M.gap(0.6));
    return tl;
  }

  /* ---- right and wrong on the figure ------------------------------------------ */
  var SHAKE = [-5, 5, -5, 5, -4, 4, 0];
  function shake(tl, el, seconds) {
    var each = M.dur(seconds || 0.3) / SHAKE.length;
    SHAKE.forEach(function (x, i) {
      tl.to(el, { x: x, duration: each, ease: i === SHAKE.length - 1 ? 'power2.out' : 'none' });
    });
  }
  function markWrong(el, hold) {
    el.classList.remove('is-over');
    el.classList.add('is-wrong');
    sfx('wrong');
    var tl = M.timeline({
      willChange: el, willChangeValue: 'transform',
      revert: function () { M.set(el, { clearProps: 'transform' }); }
    });
    shake(tl, el);
    tl.to({}, { duration: M.dur(hold == null ? 0.6 : hold) });
    return tl;
  }
  function markRight(el, origin) {
    el.classList.remove('is-wrong', 'is-over');
    el.classList.add('is-right');
    sfx('correct');
    var tl = M.timeline({ revert: function () { M.set(el, { clearProps: 'transform' }); } });
    var v = { scale: 1.06, duration: M.dur(0.14), ease: 'power2.out' };
    if (origin) v.svgOrigin = origin; else v.transformOrigin = 'center center';
    tl.to(el, v).to(el, { scale: 1, duration: M.dur(0.36), ease: M.POP });
    return tl;
  }

  /* ---- the names in the tray, and the answers ----------------------------- */
  function trayIn(tray, chips) {
    tray.removeAttribute('hidden');
    var tl = M.timeline({ willChange: chips, willChangeValue: 'transform, opacity' });
    tl.fromTo(chips, { opacity: 0, y: 14, scale: 0.9 },
      { opacity: 1, y: 0, scale: 1, duration: M.dur(0.36), ease: M.POP, stagger: M.gap(0.08) });
    return tl;
  }
  function trayOut(tray, chips) {
    var tl = M.timeline({
      willChange: chips, willChangeValue: 'transform, opacity',
      revert: function () { tray.setAttribute('hidden', ''); }
    });
    if (chips.length) tl.to(chips, { opacity: 0, y: 10, duration: M.dur(0.26), ease: 'power2.in', stagger: M.gap(0.03) });
    return tl;
  }
  function choiceRight(btn) {
    btn.classList.remove('is-wrong');
    btn.classList.add('is-right');
    sfx('correct');
    return M.correct(btn);
  }
  function choiceWrong(btn) {
    btn.classList.add('is-wrong');
    sfx('wrong');
    return M.incorrect(btn);
  }
  /* The answers under the bird, one by one. */
  function optsIn(list) {
    M.set(list, { opacity: 0 });
    var tl = M.timeline({ willChange: list, willChangeValue: 'transform, opacity' });
    tl.fromTo(list, { opacity: 0, y: 14, scale: 0.9 },
      { opacity: 1, y: 0, scale: 1, duration: M.dur(0.4), ease: M.POP, stagger: M.gap(0.3) });
    return tl;
  }
  function optsOut(list) {
    var tl = M.timeline({ willChange: list, willChangeValue: 'transform, opacity' });
    if (list.length) tl.to(list, { opacity: 0, y: 10, scale: 0.94, duration: M.dur(0.3), ease: 'power2.in', stagger: M.gap(0.08) });
    return tl;
  }
  function chipHome(chip) {
    return M.to(chip, { x: 0, y: 0, scale: 1, duration: M.dur(0.36), ease: 'power3.out', overwrite: 'auto' });
  }

  /* ---- cards and rows in the DOM layer ----------------------------------- */
  function cardIn(el, vars) {
    var tl = M.timeline({ willChange: el, willChangeValue: 'transform, opacity' });
    tl.fromTo(el, { opacity: 0, y: 14, scale: 0.96 },
      Object.assign({ opacity: 1, y: 0, scale: 1, duration: M.dur(0.42), ease: 'power3.out' }, vars || {}));
    return tl;
  }
  function cardsIn(els, each) {
    var list = [].concat(els).filter(Boolean);
    var tl = M.timeline({ willChange: list, willChangeValue: 'transform, opacity' });
    tl.fromTo(list, { opacity: 0, y: 14, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: M.dur(0.42), ease: 'power3.out', stagger: M.gap(each == null ? 0.12 : each) });
    return tl;
  }
  function cardOut(els) {
    var list = [].concat(els).filter(Boolean);
    var tl = M.timeline({ willChange: list, willChangeValue: 'transform, opacity' });
    if (list.length) tl.to(list, { opacity: 0, y: -8, duration: M.dur(0.26), ease: 'power2.in', stagger: M.gap(0.03) });
    return tl;
  }
  function rowIn(el) {
    var tl = M.timeline({ willChange: el, willChangeValue: 'transform, opacity' });
    tl.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: M.dur(0.34), ease: 'power3.out' });
    return tl;
  }
  /* The rule, set down as a plate: rises and settles. */
  function ruleIn(el) {
    var tl = M.timeline({ willChange: el, willChangeValue: 'transform, opacity' });
    tl.fromTo(el, { opacity: 0, y: 14, scale: 0.8 }, { opacity: 1, y: 0, scale: 1, duration: M.dur(0.48), ease: 'back.out(1.6)' });
    tl.call(pop, null, 0);
    return tl;
  }
  /* A card lit for a beat (a hint pointing at it). */
  function cardLit(el, seconds) {
    var tl = M.timeline({ revert: function () { el.classList.remove('is-lit'); } });
    tl.call(function () { el.classList.add('is-lit'); }, null, 0);
    tl.call(function () {}, null, M.gap(seconds || 1.6));
    return tl;
  }
  /* A word in a line swapped for another in place: the old one shrinks
     away, the new one pops up where it stood. */
  function swapWord(el, text) {
    var tl = M.timeline({ willChange: el, willChangeValue: 'transform, opacity' });
    tl.to(el, { opacity: 0, scale: 0.6, duration: M.dur(0.2), ease: 'power2.in' })
      .call(function () { el.textContent = text; })
      .to(el, { opacity: 1, scale: 1, duration: M.dur(0.34), ease: 'back.out(1.7)' });
    tl.call(pop, null, M.gap(0.2));
    return tl;
  }
  function emphasise(el) { return M.correct(el); }

  /* ======================================================================
   * Clearing up
   * ====================================================================== */
  function clearFigure(parts) {
    var list = [].concat(parts).filter(Boolean);
    var tl = M.timeline({ willChange: list, willChangeValue: 'opacity' });
    if (list.length) tl.to(list, { opacity: 0, duration: M.dur(0.36), ease: 'power2.in', stagger: M.gap(0.03) });
    return tl;
  }

  /* ======================================================================
   * The board
   * ====================================================================== */
  function boardIn(board) {
    board.classList.add('is-animating', 'show');
    board.setAttribute('aria-hidden', 'false');
    var tl = M.timeline({
      willChange: board, willChangeValue: 'transform, opacity',
      revert: function () {
        M.set(board, { clearProps: 'opacity,transform' });
        board.classList.remove('is-animating');
      }
    });
    tl.fromTo(board, { opacity: 0, scale: 0.965, y: 14 },
                     { opacity: 1, scale: 1, y: 0, duration: M.dur(0.62), ease: 'power3.out' });
    return tl;
  }
  function boardOut(board) {
    board.classList.add('is-animating');
    var tl = M.timeline({
      willChange: board, willChangeValue: 'transform, opacity',
      revert: function () {
        board.classList.remove('show', 'is-animating');
        board.setAttribute('aria-hidden', 'true');
        M.set(board, { clearProps: 'opacity,transform' });
      }
    });
    tl.to(board, { opacity: 0, scale: 0.965, y: 14, duration: M.dur(0.5), ease: 'power2.in' });
    return tl;
  }

  /* ======================================================================
   * Text boxes and controls
   * ====================================================================== */
  var TAIL_X = 0.78 + 0.76 / 2;
  var TAIL_BORDER = 4;
  function tailOrigin(bubble) {
    var style = getComputedStyle(bubble);
    if (bubble.classList.contains('bubble--perch')) {
      var tail = bubble.querySelector('.bubble-tail');
      if (tail) {
        var ts = getComputedStyle(tail);
        return (parseFloat(style.borderLeftWidth) + parseFloat(ts.left) + parseFloat(ts.width) / 2) + 'px 100%';
      }
    }
    var em = parseFloat(style.fontSize) || 16;
    return (TAIL_BORDER + em * TAIL_X) + 'px 100%';
  }
  function bubbleArm(bubble) {
    bubble.removeAttribute('hidden');
    M.set(bubble, { opacity: 0, scale: 0.15, transformOrigin: tailOrigin(bubble) });
  }
  function bubbleIn(bubble) {
    var tl = M.timeline({ willChange: bubble, willChangeValue: 'transform, opacity' });
    tl.to(bubble, { opacity: 1, scale: 1, transformOrigin: tailOrigin(bubble), duration: M.dur(0.44), ease: 'back.out(1.6)' });
    return tl;
  }
  function bubbleOut(bubble) {
    var tl = M.timeline({
      willChange: bubble, willChangeValue: 'transform, opacity',
      revert: function () { bubble.setAttribute('hidden', ''); M.set(bubble, { clearProps: 'opacity,transform' }); }
    });
    tl.to(bubble, { opacity: 0, scale: 0.9, transformOrigin: tailOrigin(bubble), duration: M.dur(0.24), ease: 'power2.in' });
    return tl;
  }

  /* The mascot's jump: down from the apex onto its spot, squashed on
     landing and recovering; and a crouch and a spring back up to the apex. */
  function landOn(el, from) {
    var fall = Math.min(0.76, 0.32 + Math.abs(from) * 0.0005);
    var tl = M.timeline({ willChange: el, willChangeValue: 'transform' });
    tl.to(el, { y: 0, scaleX: 1.06, scaleY: 0.92, duration: M.dur(fall * 0.8), ease: 'power2.in' })
      .to(el, { scaleX: 1, scaleY: 1, duration: M.dur(fall * 0.2), ease: 'power2.out' });
    return tl;
  }
  function springOff(el, y) {
    var dip = el.getBoundingClientRect().height * 0.06;
    var tl = M.timeline({ willChange: el, willChangeValue: 'transform' });
    tl.to(el, { y: dip, scaleX: 1.06, scaleY: 0.92, duration: M.dur(0.14), ease: 'power2.in' })
      .to(el, { y: y, scaleX: 1, scaleY: 1, duration: M.dur(0.42), ease: 'power2.out' });
    return tl;
  }
  /* The bird leaving centre stage before the board opens: a crouch, then a
     hop up and away as it fades. */
  function heroOut(el) {
    var lift = el.getBoundingClientRect().height * 0.16;
    var tl = M.timeline({
      willChange: el, willChangeValue: 'transform, opacity',
      revert: function () {
        el.classList.add('is-away');
        M.set(el, { clearProps: 'opacity,transform,transformOrigin' });
      }
    });
    M.set(el, { transformOrigin: '50% 100%' });
    tl.to(el, { scaleX: 1.06, scaleY: 0.92, duration: M.dur(0.12), ease: 'power2.in' })
      .to(el, { y: -lift, scaleX: 0.9, scaleY: 0.9, opacity: 0, duration: M.dur(0.32), ease: 'power2.in' });
    return tl;
  }

  function lineOut(line) {
    var tl = M.timeline({ willChange: line, willChangeValue: 'transform, opacity' });
    tl.to(line, { opacity: 0, y: -8, filter: 'blur(3px)', duration: M.dur(0.28), ease: 'power2.in' });
    return tl;
  }
  function controlIn(btn) {
    btn.removeAttribute('hidden');
    var tl = M.timeline({ willChange: btn, willChangeValue: 'transform, opacity' });
    tl.fromTo(btn, { opacity: 0, scale: 0.7, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: M.dur(0.38), ease: 'back.out(1.6)' });
    return tl;
  }
  function controlOut(btn) {
    var tl = M.timeline({
      willChange: btn, willChangeValue: 'transform, opacity',
      revert: function () { btn.setAttribute('hidden', ''); M.set(btn, { clearProps: 'transform,opacity' }); }
    });
    tl.to(btn, { opacity: 0, scale: 0.8, duration: M.dur(0.2), ease: 'power2.in', overwrite: 'auto' });
    return tl;
  }
  function welcomeOut(welcome, title, start, extra) {
    var tl = M.timeline({
      willChange: [title, start], willChangeValue: 'transform, opacity',
      revert: function () { welcome.setAttribute('hidden', ''); }
    });
    start.classList.remove('in');
    tl.to([title, start].concat(extra || []), { opacity: 0, y: -14, scale: 0.94, duration: M.dur(0.3), ease: 'power2.in', stagger: M.gap(0.05) }, 0);
    tl.to(welcome, { opacity: 0, duration: M.dur(0.34), ease: 'power2.in' }, 0.08);
    return tl;
  }

  /* ======================================================================
   * Confetti
   * ====================================================================== */
  var BURST_N = 14;
  var HUES = ['cyan', 'lime', 'orange', 'purple', 'teal'];
  function confetti(host, x, y) {
    var bits = [];
    for (var i = 0; i < BURST_N; i++) {
      var round = i % 3 === 0;
      var size = 5 + Math.random() * 4;
      var e = document.createElementNS(NS, round ? 'circle' : 'rect');
      e.setAttribute('class', 'qz-bit qz-bit--' + HUES[i % HUES.length]);
      if (round) { e.setAttribute('cx', x); e.setAttribute('cy', y); e.setAttribute('r', size / 2); }
      else { e.setAttribute('x', x - size / 2); e.setAttribute('y', y - size * 0.3); e.setAttribute('width', size); e.setAttribute('height', size * 0.6); e.setAttribute('rx', 1); }
      host.appendChild(e);
      bits.push(e);
    }
    var tl = M.timeline({ revert: function () { bits.forEach(function (b) { if (b.parentNode) b.parentNode.removeChild(b); }); } });
    if (M.reducedMotion()) return tl;
    bits.forEach(function (b, i) {
      var ang = (i / BURST_N) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      var d = 58 + Math.random() * 52;
      var dx = Math.cos(ang) * d, dy = -Math.abs(Math.sin(ang)) * d * 0.9 - 14;
      M.set(b, { transformOrigin: 'center center' });
      tl.to(b, { x: dx, y: dy, rotation: (Math.random() - 0.5) * 540, duration: M.dur(0.55), ease: 'power2.out' }, 0)
        .to(b, { y: dy + 36 + Math.random() * 20, duration: M.dur(0.5), ease: 'power1.in' }, M.gap(0.5))
        .to(b, { opacity: 0, scale: 0.5, duration: M.dur(0.4), ease: 'power2.in' }, M.gap(0.62));
    });
    return tl;
  }
  var RAIN_N = 34;
  var RAIN_HUES = ['cyan', 'lime', 'orange', 'purple', 'teal', 'white'];
  function confettiRain(host) {
    var layer = document.createElement('div');
    layer.className = 'confetti';
    layer.setAttribute('aria-hidden', 'true');
    host.appendChild(layer);
    var remove = function () { if (layer.parentNode) layer.parentNode.removeChild(layer); };
    var w = layer.clientWidth, h = layer.clientHeight;
    if (M.reducedMotion() || !w || !h) { remove(); return M.timeline(); }
    var bits = [], plan = [];
    for (var i = 0; i < RAIN_N; i++) {
      var e = document.createElement('span');
      e.className = 'confetti__bit confetti__bit--' + RAIN_HUES[i % RAIN_HUES.length] + (i % 3 === 0 ? ' confetti__bit--round' : '');
      layer.appendChild(e);
      bits.push(e);
      plan.push({ x: (i + Math.random()) / RAIN_N * w, sway: (Math.random() - 0.5) * 70,
                  drop: h * (0.5 + Math.random() * 0.35), turn: (Math.random() - 0.5) * 720,
                  delay: Math.random() * 0.4, fall: 1.5 + Math.random() * 0.7 });
    }
    var tl = M.timeline({ willChange: bits, revert: remove });
    bits.forEach(function (b, n) {
      var p = plan[n];
      M.set(b, { x: p.x, y: -16, rotation: p.turn / 4, opacity: 1 });
      tl.to(b, { y: p.drop, duration: M.dur(p.fall), ease: 'power1.in' }, M.gap(p.delay))
        .to(b, { x: p.x + p.sway, rotation: p.turn, duration: M.dur(p.fall), ease: 'sine.inOut' }, M.gap(p.delay))
        .to(b, { opacity: 0, duration: M.dur(p.fall * 0.4), ease: 'power2.in' }, M.gap(p.delay + p.fall * 0.6));
    });
    return tl;
  }

  global.Beats = {
    sfx: sfx, pop: pop, ringing: ringing,
    sounds: function () { return Object.keys(CLIPS).map(function (k) { return CLIPS[k]; }); },
    stroke: stroke, undash: undash, pathLength: pathLength, growLine: growLine,
    pointerIn: pointerIn, leaderIn: leaderIn, chipDock: chipDock, boxRight: boxRight, boxPut: boxPut,
    drawCircle: drawCircle, showCircle: showCircle, putCircle: putCircle,
    boardIn: boardIn, boardOut: boardOut,
    labelsIn: labelsIn, labelIn: labelIn, labelsOut: labelsOut, fadeIn: fadeIn, fadeTo: fadeTo, marksOut: marksOut,
    lightLine: lightLine, unlightLine: unlightLine, pulseHold: pulseHold, pulseRelease: pulseRelease, partPulse: partPulse,
    glowText: glowText, holdClass: holdClass,
    dotIn: dotIn, dotCall: dotCall, dotStill: dotStill, dotOut: dotOut, snapDot: snapDot,
    moveGroup: moveGroup, slideGroup: slideGroup, snapTo: snapTo, slideHome: slideHome, glowOnce: glowOnce,
    shake: shake, markWrong: markWrong, markRight: markRight,
    trayIn: trayIn, trayOut: trayOut, choiceRight: choiceRight, choiceWrong: choiceWrong,
    optsIn: optsIn, optsOut: optsOut, chipHome: chipHome,
    cardIn: cardIn, cardsIn: cardsIn, cardOut: cardOut, rowIn: rowIn, ruleIn: ruleIn, cardLit: cardLit, swapWord: swapWord, emphasise: emphasise,
    clearFigure: clearFigure,
    bubbleArm: bubbleArm, bubbleIn: bubbleIn, bubbleOut: bubbleOut,
    landOn: landOn, springOff: springOff, heroOut: heroOut,
    lineOut: lineOut, controlIn: controlIn, controlOut: controlOut, welcomeOut: welcomeOut,
    confetti: confetti, confettiRain: confettiRain
  };
})(window);
