/* ==========================================================================
 * s4-formula.js -- deriving C = 2πr, and the first guided calculation
 * (deck pages 41-51; the lesson's 5th screen, ?scene=4)
 * --------------------------------------------------------------------------
 * Page 1. Interlude: "Let's derive the formula for the circumference of the
 * circle." Then the derivation, one idea per line the bird says:
 *
 *   1. A circle is drawn in the MIDDLE of the board.
 *   2. A pen runs round its rim (orange) and the word "Circumference" lands
 *      over it; a line grows across through the centre (teal) and the word
 *      "Diameter" lands under it.
 *   3. Short names: each word folds into its first letter -- the rest of
 *      "Circumference" is drawn back into its C, the rest of "Diameter" into
 *      its D -- and the C / D grow big, in the colour of the part they name,
 *      while that part pulses. The learner SEES the C come out of the word.
 *   4. The circle glides into the centre of the LEFT half; the right half
 *      opens as the working panel (50 / 50). A key stays under the circle:
 *      C = circumference, D = diameter.
 *   5. The learner drags C off the circle into the top box of a fraction,
 *      then D into the bottom box (a hand shows how; a tap or Enter also
 *      places it). "= π" pops in: C over D is always π.
 *   6. D swoops across the equals sign to multiply π:  C = π × D.
 *   7. The diameter splits into two radii (pink, r and r), and a second
 *      row builds from the circle:  D = r + r = 2r.
 *   8. 2r flies up and takes D's place:  C = π × 2r.
 *   9. The 2 hops over π, the × goes:  C = 2πr -- which grows into the
 *      formula, with "Circumference = 2 × π × radius" / "= π × Diameter" under
 *      it, the two "=" signs one above the other.
 *
 * Every piece is SVG in the figure's 1000 x 420 units, so a letter dragged
 * off the circle and the box it lands in share one coordinate space.
 * Positions are written with GSAP's x / y and sizes with scale only
 * (transform + opacity), every duration goes through Motion.dur (Skip and
 * reduced motion collapse it), every wait through Flow.
 *
 * Page 2. "Let's find the circumference of this circle!" The circle and
 * its 3.5 cm radius are drawn in the middle, then glide into the left half;
 * the right half is the working, plain type with no card, ONE short
 * question at a time, each blank a dropdown:
 *    Circumference = [▾] (2πr)    Radius = [▾] (3.5 cm, the radius pulses)
 *    π = [▾] (22⁄7)
 * then  Circumference = 2 × π × r  appears and the two answers fly down
 * into it -- 2 × 22⁄7 × 3.5 -- and the last blank asks the answer: 22 cm.
 * Wrong choices are answered in the deck's words.
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s4-formula.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT;

  /* ---- the derivation's layout (figure units) ------------------------------ */
  var MID = { x: 500, y: 210 };     /* the circle, centre stage                */
  var R0 = 130;
  var SHIFT = -250;                 /* ...then into the middle of the left half */
  var WORK_X = 750;                 /* the middle of the right half            */
  var ROW_A = 135;                  /* the equation that becomes C = 2πr       */
  var ROW_B = 290;                  /* D = r + r = 2r                          */
  var FRAC_X = 700;                 /* the fraction C over D                   */
  var SLOT_C = { x: FRAC_X, y: ROW_A - 40 }, SLOT_D = { x: FRAC_X, y: ROW_A + 40 };
  var LABEL_PX = 26, MATH_PX = 40;  /* a word on the figure; a letter in a row */
  var BIG = MATH_PX / LABEL_PX;     /* C / D on the circle, at the rows' size  */
  var GAP = 14, TIGHT = 3;          /* between tokens; inside "2r" / "2πr"     */
  /* Operators are mathematics, not words: the same in every language. The
     letters (C, D, r, π) come from the locale. */
  var OP_EQ = '=', OP_TIMES = '×', OP_PLUS = '+', NUM_TWO = '2';


  var dom = null, group = null, layerNodes = [];
  var s = null;
  var D = null;                     /* everything the derivation draws         */

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figFormula');
  }

  /* ======================================================================
   * Tokens: one piece of a formula, placed by its centre
   * ----------------------------------------------------------------------
   * { g, t, x, y }: the outer <g> is moved (x / y), the <text> inside it is
   * scaled about its own middle -- so a letter can travel and grow at once
   * without one transform fighting the other.
   * ====================================================================== */
  function tok(host, text, cls, px) {
    var g = G.el('g', { 'class': 'fd__tok' + (cls ? ' ' + cls : '') }, host);
    var t = G.el('text', { 'class': 'fd__txt', 'text-anchor': 'middle', 'dominant-baseline': 'central', x: 0, y: 0 }, g);
    if (px) t.style.fontSize = px + 'px';
    t.textContent = text;
    M.set(g, { opacity: 0, x: 0, y: 0 });
    M.set(t, { scale: 1, transformOrigin: '50% 50%' });
    return { g: g, t: t, x: 0, y: 0, text: text };
  }
  function put(k, p) {
    k.x = p.x; k.y = p.y;
    M.set(k.g, { x: p.x, y: p.y });
    return k;
  }
  function widthOf(k) {
    var w = 0;
    try { w = k.t.getComputedTextLength(); } catch (e) { w = 0; }
    return w || String(k.text).length * MATH_PX * 0.55;
  }
  /* Centres for a row of tokens, read left to right about cx. gaps[i] is the
     space after token i (GAP if not given). */
  function rowAt(list, cx, y, gaps) {
    var ws = list.map(widthOf);
    var gapAfter = function (i) { return gaps && gaps[i] != null ? gaps[i] : GAP; };
    var total = 0;
    ws.forEach(function (w, i) { total += w + (i < ws.length - 1 ? gapAfter(i) : 0); });
    var x = cx - total / 2;
    return ws.map(function (w, i) {
      var p = { x: x + w / 2, y: y };
      x += w + gapAfter(i);
      return p;
    });
  }
  function rowWidth(list, gaps) {
    var ps = rowAt(list, 0, 0, gaps);
    return ps.length ? (ps[ps.length - 1].x + widthOf(list[list.length - 1]) / 2) - (ps[0].x - widthOf(list[0]) / 2) : 0;
  }
  /* A token sent to p inside the timeline tl, at `at` seconds. */
  function go(tl, k, p, secs, at, ease) {
    k.x = p.x; k.y = p.y;
    tl.to(k.g, { x: p.x, y: p.y, duration: M.dur(secs || 0.7), ease: ease || 'power2.inOut' }, M.gap(at || 0));
  }
  /* Tokens popping in one after another: a fade with a springy grow. */
  function popIn(list, each, from) {
    var ks = [].concat(list).filter(Boolean);
    var tl = M.timeline({ willChange: ks.map(function (k) { return k.g; }), willChangeValue: 'transform, opacity' });
    ks.forEach(function (k, i) {
      var at = i * (each == null ? 0.14 : each);
      M.set(k.t, { scale: from == null ? 0.4 : from });
      tl.to(k.g, { opacity: 1, duration: M.dur(0.22), ease: 'power2.out' }, M.gap(at));
      tl.to(k.t, { scale: k.s || 1, duration: M.dur(0.46), ease: 'back.out(1.8)' }, M.gap(at));
      tl.call(Beats.pop, null, M.gap(at));
    });
    return tl;
  }
  function fadeOut(els, secs) {
    var list = [].concat(els).filter(Boolean).map(function (e) { return e.g || e; });
    var tl = M.timeline({ willChange: list, willChangeValue: 'opacity' });
    if (list.length) tl.to(list, { opacity: 0, duration: M.dur(secs || 0.35), ease: 'power2.in' });
    return tl;
  }
  /* A token lit for a breath: a soft glow in its own colour. */
  function glow(list, secs) {
    var ks = [].concat(list).filter(Boolean);
    return Beats.holdClass(ks.map(function (k) { return k.g; }), 'is-lit', secs || 1.2);
  }
  /* The point a token is at on the screen (for the hand guide). */
  function clientOf(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function toFig(ev) {
    var pt = dom.figure.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    var m = dom.figure.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  }
  /* A token on the circle, in board units (the circle's group is moved). */
  function onBoard(k) { return { x: k.x + D.dx, y: k.y }; }

  /* ======================================================================
   * A name on the figure, and its short form
   * ----------------------------------------------------------------------
   * The word is set as two tokens side by side -- its first letter and the
   * rest -- so the rest can be drawn back into the letter. A language whose
   * word does not start with the symbol gets a cross-fade instead.
   * ====================================================================== */
  function nameWord(host, word, sym, cls, at) {
    var split = word.indexOf(sym) === 0 && word.length > sym.length;
    var head = tok(host, split ? sym : word, cls, LABEL_PX);
    var tail = split ? tok(host, word.slice(sym.length), cls, LABEL_PX) : null;
    var wh = widthOf(head), wt = tail ? widthOf(tail) : 0, total = wh + wt;
    put(head, { x: at.x - total / 2 + wh / 2, y: at.y });
    if (tail) put(tail, { x: at.x - total / 2 + wh + wt / 2, y: at.y });
    return { head: head, tail: tail, sym: sym, at: at };
  }
  function wordIn(n) {
    var parts = [n.head, n.tail].filter(Boolean);
    var tl = M.timeline({ willChange: parts.map(function (k) { return k.g; }), willChangeValue: 'transform, opacity' });
    parts.forEach(function (k) {
      M.set(k.g, { y: k.y + 12 });
      tl.to(k.g, { opacity: 1, y: k.y, duration: M.dur(0.45), ease: 'power3.out' }, 0);
    });
    tl.call(Beats.pop, null, 0);
    return tl;
  }
  /* "Circumference" -> "C": the tail folds into the first letter, then the
     letter slides to the middle of where the word stood and grows. */
  function shorten(n) {
    var tl = M.timeline({ willChange: [n.head.g, n.head.t], willChangeValue: 'transform, opacity' });
    if (n.tail) {
      M.set(n.tail.t, { transformOrigin: '0% 50%' });
      tl.to(n.tail.t, { scaleX: 0, duration: M.dur(0.55), ease: 'power2.in' }, 0);
      tl.to(n.tail.g, { opacity: 0, duration: M.dur(0.45), ease: 'power2.in' }, M.gap(0.1));
    } else {
      tl.to(n.head.t, { scale: 0.5, duration: M.dur(0.3), ease: 'power2.in' }, 0);
      tl.to(n.head.g, { opacity: 0, duration: M.dur(0.3), ease: 'power2.in' }, 0);
      tl.call(function () { n.head.t.textContent = n.sym; n.head.text = n.sym; }, null, M.gap(0.3));
      tl.to(n.head.g, { opacity: 1, duration: M.dur(0.2), ease: 'power2.out' }, M.gap(0.32));
    }
    n.head.x = n.at.x; n.head.y = n.at.y; n.head.s = BIG;
    tl.to(n.head.g, { x: n.at.x, y: n.at.y, duration: M.dur(0.6), ease: 'power2.inOut' }, M.gap(0.42));
    tl.to(n.head.t, { scale: BIG, duration: M.dur(0.6), ease: 'back.out(1.7)' }, M.gap(0.42));
    tl.call(Beats.pop, null, M.gap(0.6));
    return tl;
  }

  /* The pen run once round the rim: an orange arc drawn behind a dot. */
  function traceRim(host, c, r, secs) {
    var arc = G.el('path', { 'class': 'cg__arc fd__rim', d: G.circlePath(c, r) }, host);
    var tip = G.el('circle', { 'class': 'fd__tip', r: 8 }, host);
    var p0 = G.polar(c, r, -Math.PI / 2);
    tip.setAttribute('cx', p0.x); tip.setAttribute('cy', p0.y);
    M.set(arc, { opacity: 1 });
    M.set(tip, { opacity: 0, scale: 0, transformOrigin: '50% 50%' });
    var run = { t: 0 };
    var tl = M.timeline({ revert: function () { if (tip.parentNode) tip.parentNode.removeChild(tip); } });
    tl.to(tip, { opacity: 1, scale: 1, duration: M.dur(0.2), ease: M.POP }, 0);
    Beats.stroke(tl, arc, 0.2, secs, 'sine.inOut');
    tl.to(run, { t: 1, duration: M.dur(secs), ease: 'sine.inOut', onUpdate: function () {
      var p = G.polar(c, r, -Math.PI / 2 + G.TAU * run.t);
      tip.setAttribute('cx', G.round2(p.x));
      tip.setAttribute('cy', G.round2(p.y));
    } }, M.gap(0.2));
    tl.to(tip, { opacity: 0, scale: 0, duration: M.dur(0.2), ease: 'power2.in' }, M.gap(0.2 + secs));
    return { arc: arc, tl: tl };
  }

  /* ======================================================================
   * The drag: a letter carried off the circle into its box
   * ----------------------------------------------------------------------
   * The letter on the circle stays where it is -- a copy is lifted, so the
   * circle keeps its names. Let go near the box and it snaps in; anywhere
   * else and it slides back to the circle and fades. A tap on the letter or
   * the box (or Enter) carries it over for the learner. Under Skip it is
   * put straight in. Resolves with the token now sitting in the box.
   * ====================================================================== */
  function dragInto(src, slot, cls, ariaKey) {
    var live = true, done = false, press = null, carried = null, stopHand = null;
    var gate = dom.gate;
    var home0 = onBoard(src);
    var hit = G.el('circle', { 'class': 'fd__hit', r: 38, cx: src.x, cy: src.y, role: 'button', tabindex: 0 }, D.fig);
    hit.setAttribute('aria-label', T(ariaKey));
    D.fig.classList.add('is-live');
    D.work.classList.add('is-live');
    slot.el.classList.add('is-asking');
    src.g.classList.add('is-grabbable');

    function lift() {
      if (carried) return carried;
      carried = put(tok(D.rowA, src.text, cls), home0);
      M.set(carried.g, { opacity: 1 });
      carried.g.classList.add('is-held');
      return carried;
    }
    function near(k) { return G.dist(k, slot.c) < 72; }
    function hand() {
      if (stopHand) stopHand();
      stopHand = W.handDrag(function () { return clientOf(src.t); }, function () { return clientOf(slot.el); }, 56, { seconds: 1.2 });
    }
    function settle() {
      if (done) return;
      done = true; live = false;
      var k = lift();
      k.g.classList.remove('is-held');
      slot.el.classList.remove('is-near', 'is-asking');
      Beats.sfx('correct');
      k.x = slot.c.x; k.y = slot.c.y;
      K.quiet(Flow.anim(M.to(k.g, { x: slot.c.x, y: slot.c.y, duration: M.dur(0.24), ease: M.SNAP, overwrite: 'auto' })));
      K.quiet(Flow.anim(M.to(slot.el, { opacity: 0, duration: M.dur(0.3), ease: 'power2.in' })));
      gate.dispatchEvent(new MouseEvent('click'));
    }
    /* carried over for the learner: lifted and flown in an arc */
    function flyIn() {
      if (!live || done) return;
      if (stopHand) { stopHand(); stopHand = null; }
      var k = lift();
      var a = { x: k.x, y: k.y }, b = slot.c, ctl = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 90 };
      var run = { t: 0 };
      live = false;
      K.quiet(Flow.anim(M.to(run, { t: 1, duration: M.dur(0.75), ease: 'power2.inOut', onUpdate: function () {
        var t = run.t, u = 1 - t;
        put(k, { x: u * u * a.x + 2 * u * t * ctl.x + t * t * b.x, y: u * u * a.y + 2 * u * t * ctl.y + t * t * b.y });
      } })).then(function () { live = true; settle(); }));
    }
    function home() {
      var k = carried;
      carried = null;
      if (!k) return;
      slot.el.classList.remove('is-near');
      var tl = M.timeline({ revert: function () { if (k.g.parentNode) k.g.parentNode.removeChild(k.g); } });
      tl.to(k.g, { x: home0.x, y: home0.y, duration: M.dur(0.4), ease: 'power3.out' }, 0);
      tl.to(k.g, { opacity: 0, duration: M.dur(0.2), ease: 'power2.in' }, M.gap(0.3));
      K.quiet(Flow.anim(tl));
      hand();
    }
    function onDown(ev) {
      if (!live || press) return;
      if (ev.cancelable) ev.preventDefault();
      var q = toFig(ev);
      press = { id: ev.pointerId, ox: q.x, oy: q.y, moved: false };
      try { hit.setPointerCapture(ev.pointerId); } catch (e) {}
      if (stopHand) { stopHand(); stopHand = null; }
      lift();
      Beats.pop();
      M.to(carried.t, { scale: 1.12, duration: M.dur(0.15), ease: 'power2.out' });
    }
    function onMove(ev) {
      if (!press || ev.pointerId !== press.id || !carried) return;
      var q = toFig(ev);
      if (Math.abs(q.x - press.ox) + Math.abs(q.y - press.oy) > 4) press.moved = true;
      put(carried, { x: home0.x + (q.x - press.ox), y: home0.y + (q.y - press.oy) });
      slot.el.classList.toggle('is-near', near(carried));
    }
    function onUp(ev) {
      if (!press || ev.pointerId !== press.id) return;
      var p = press; press = null;
      if (carried) M.to(carried.t, { scale: 1, duration: M.dur(0.15), ease: 'power2.out' });
      if (!p.moved) { flyIn(); return; }
      if (carried && near(carried)) settle(); else home();
    }
    function onCancel(ev) { if (press && ev.pointerId === press.id) { press = null; home(); } }
    function onKey(ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      flyIn();
    }
    hit.addEventListener('pointerdown', onDown);
    hit.addEventListener('keydown', onKey);
    slot.el.addEventListener('click', flyIn);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
    hand();

    function off() {
      live = false;
      if (stopHand) { stopHand(); stopHand = null; }
      hit.removeEventListener('pointerdown', onDown);
      hit.removeEventListener('keydown', onKey);
      slot.el.removeEventListener('click', flyIn);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onCancel);
      if (hit.parentNode) hit.parentNode.removeChild(hit);
      D.fig.classList.remove('is-live');
      D.work.classList.remove('is-live');
      slot.el.classList.remove('is-asking', 'is-near');
      src.g.classList.remove('is-grabbable');
    }
    return Flow.once(gate, { auto: true }).then(function () {
      if (!done) {
        /* answered for the learner (a skip): the letter is simply in its box */
        var k = lift();
        k.g.classList.remove('is-held');
        put(k, slot.c);
        M.set(slot.el, { opacity: 0 });
        done = true;
      }
      off();
      return carried;
    }, function (err) { off(); throw err; });
  }

  /* ======================================================================
   * Page 1 -- the derivation
   * ====================================================================== */

  /* 1. the circle, centre stage */
  function stepCircle() {
    group.removeAttribute('hidden');
    D = { dx: 0 };
    D.fig = G.el('g', { 'class': 'fd__fig' }, group);
    s = G.circle(D.fig, MID, R0, {});
    var acted = K.onPhrase('fdCircle', 'circle', function () {
      return Flow.anim(Beats.drawCircle(s, { time: 1.1 }));
    });
    return Promise.all([K.say('fdCircle'), acted]);
  }

  /* 2a. the rim, traced and named */
  function stepCircumference() {
    D.cName = nameWord(D.fig, T('lblCircumference'), T('symC'), 'is-c', { x: MID.x, y: MID.y - R0 - 32 });
    var traced = K.onPhrase('fdCirc', 'distance around', function () {
      var tr = traceRim(D.fig, MID, R0, 1.7);
      D.rim = tr.arc;
      return Flow.anim(tr.tl);
    });
    var named = K.onPhrase('fdCirc', 'circumference', function () {
      return traced.then(function () {
        return Promise.all([Flow.anim(wordIn(D.cName)), Flow.anim(Beats.partPulse(D.rim, 1))]);
      });
    });
    return Promise.all([K.say('fdCirc'), traced, named]);
  }

  /* 2b. the line across, through the centre, named */
  function stepDiameter() {
    D.dia = G.line(D.fig, { x: MID.x - R0, y: MID.y }, { x: MID.x + R0, y: MID.y }, { cls: 'is-teal' });
    D.centre = G.dot(D.fig, MID, { cls: 'is-blue', r: 5 });
    D.dName = nameWord(D.fig, T('lblDiameter'), T('symD'), 'is-d', { x: MID.x, y: MID.y + 32 });
    var drawn = K.onPhrase('fdDia', 'line segment', function () {
      return Flow.anim(Beats.dotIn(D.centre)).then(function () {
        return Flow.anim(Beats.growLine(D.dia, 0.8, 'power2.inOut'));
      });
    });
    var named = K.onPhrase('fdDia', 'diameter', function () {
      return drawn.then(function () {
        return Promise.all([Flow.anim(wordIn(D.dName)), Flow.anim(Beats.partPulse(D.dia, 1))]);
      });
    });
    return Promise.all([K.say('fdDia'), drawn, named]);
  }

  /* 3. the short names: each word folds into its letter, the part it names
        pulsing as it does */
  function stepShortNames() {
    var cShort = K.onPhrase('fdShort', 'C for', function () {
      return Promise.all([Flow.anim(shorten(D.cName)), Flow.anim(Beats.partPulse(D.rim, 2))])
        .then(function () { return Flow.anim(glow(D.cName.head)); });
    });
    var dShort = K.onPhrase('fdShort', 'D for', function () {
      return cShort.then(function () {
        return Promise.all([Flow.anim(shorten(D.dName)), Flow.anim(Beats.partPulse(D.dia, 2))]);
      }).then(function () { return Flow.anim(glow(D.dName.head)); });
    });
    return Promise.all([K.say('fdShort'), cShort, dShort]);
  }

  /* 4. 50 / 50: the circle to the left half, the working panel on the right */
  function stepSplit() {
    D.work = G.el('g', { 'class': 'fd__work' }, group);
    D.panel = G.el('rect', { 'class': 'fd__panel', x: 522, y: 16, width: 458, height: 388, rx: 24 }, D.work);
    D.rowA = G.el('g', { 'class': 'fd__row' }, D.work);
    D.rowB = G.el('g', { 'class': 'fd__row' }, D.work);
    D.keyC = put(tok(group, T('lblCLegend'), 'is-c is-key', 20), { x: MID.x + SHIFT - 92, y: 388 });
    D.keyD = put(tok(group, T('lblDLegend'), 'is-d is-key', 20), { x: MID.x + SHIFT + 112, y: 388 });

    var moved = K.onPhrase('fdSplit', 'space beside', function () {
      D.dx = SHIFT;
      var tl = M.timeline({ willChange: D.fig, willChangeValue: 'transform' });
      tl.to(D.fig, { x: SHIFT, duration: M.dur(1.1), ease: 'power2.inOut' });
      return Flow.anim(tl);
    });
    var opened = K.onPhrase('fdSplit', 'derive', function () {
      return moved.then(function () {
        var tl = M.timeline({ willChange: D.panel, willChangeValue: 'transform, opacity' });
        tl.fromTo(D.panel, { opacity: 0, scale: 0.94, transformOrigin: '50% 50%' },
          { opacity: 1, scale: 1, duration: M.dur(0.5), ease: 'power3.out' });
        return Promise.all([Flow.anim(tl), Flow.anim(popIn([D.keyC, D.keyD], 0.18, 0.7))]);
      });
    });
    return Promise.all([K.say('fdSplit'), moved, opened]);
  }

  /* 5. the fraction's two boxes, and the learner fills them */
  function slotAt(c, cls) {
    var el = G.el('rect', { 'class': 'cg__slot fd__slot' + (cls ? ' ' + cls : ''),
      x: c.x - 32, y: c.y - 27, width: 64, height: 54, rx: 11 }, D.work);
    return { el: el, c: c };
  }
  function stepDragC() {
    D.slotC = slotAt(SLOT_C, 'is-c');
    D.slotD = slotAt(SLOT_D, 'is-d');
    D.bar = G.line(D.rowA, { x: FRAC_X - 48, y: ROW_A }, { x: FRAC_X + 48, y: ROW_A }, { cls: 'fd__bar' });
    var shown = K.onPhrase('fdDragC', 'top box', function () {
      var tl = M.timeline({ willChange: [D.slotC.el, D.slotD.el], willChangeValue: 'transform, opacity' });
      tl.fromTo([D.slotC.el, D.slotD.el], { opacity: 0, scale: 0.7, transformOrigin: '50% 50%' },
        { opacity: 1, scale: 1, duration: M.dur(0.4), ease: 'back.out(1.6)', stagger: M.gap(0.12) }, 0);
      return Promise.all([Flow.anim(tl), Flow.anim(Beats.growLine(D.bar, 0.4))])
        .then(function () { M.set([D.slotC.el, D.slotD.el], { clearProps: 'transform' }); });
    });
    return Promise.all([K.say('fdDragC'), shown])
      .then(function () { return dragInto(D.cName.head, D.slotC, 'is-c', 'a11yDragC'); })
      .then(function (k) {
        D.c = k;
        return Promise.all([Flow.anim(glow(k)), Flow.anim(Beats.partPulse(D.rim, 1))]);
      });
  }
  function stepDragD() {
    return K.say('fdDragD')
      .then(function () { return dragInto(D.dName.head, D.slotD, 'is-d', 'a11yDragD'); })
      .then(function (k) {
        D.d = k;
        return Promise.all([Flow.anim(glow(k)), Flow.anim(Beats.partPulse(D.dia, 1))]);
      });
  }

  /* 5b. ... = π */
  function stepPi() {
    D.eq = tok(D.rowA, OP_EQ, '');
    D.pi = tok(D.rowA, T('symPi'), 'is-pi');
    var xEq = FRAC_X + 48 + GAP + widthOf(D.eq) / 2;
    put(D.eq, { x: xEq, y: ROW_A });
    put(D.pi, { x: xEq + widthOf(D.eq) / 2 + GAP + widthOf(D.pi) / 2, y: ROW_A });
    var acted = K.onPhrase('fdPi', 'equals', function () {
      return Flow.anim(popIn([D.eq, D.pi], 0.22)).then(function () { return Flow.anim(glow(D.pi, 1.4)); });
    });
    return Promise.all([K.say('fdPi'), acted]);
  }

  /* 6. D swoops across the equals sign: C = π × D */
  function stepMoveD() {
    D.times = tok(D.rowA, OP_TIMES, '');
    var list = [D.c, D.eq, D.pi, D.times, D.d];
    var pos = rowAt(list, WORK_X, ROW_A);
    var acted = K.onPhrase('fdMove', 'We get', function () {
      var a = { x: D.d.x, y: D.d.y }, b = pos[4];
      var ctl = { x: b.x + 40, y: a.y + 70 };
      var run = { t: 0 };
      var tl = M.timeline({ willChange: list.map(function (k) { return k.g; }).concat(D.bar), willChangeValue: 'transform, opacity' });
      tl.to(D.bar, { opacity: 0, scaleX: 0, transformOrigin: '50% 50%', duration: M.dur(0.45), ease: 'power2.in' }, M.gap(0.5));
      tl.to(run, { t: 1, duration: M.dur(1.1), ease: 'power2.inOut', onUpdate: function () {
        var t = run.t, u = 1 - t;
        put(D.d, { x: u * u * a.x + 2 * u * t * ctl.x + t * t * b.x, y: u * u * a.y + 2 * u * t * ctl.y + t * t * b.y });
      } }, 0);
      go(tl, D.c, pos[0], 0.8, 0.45);
      go(tl, D.eq, pos[1], 0.8, 0.45);
      go(tl, D.pi, pos[2], 0.8, 0.45);
      put(D.times, pos[3]);
      M.set(D.times.t, { scale: 0.4 });
      tl.to(D.times.g, { opacity: 1, duration: M.dur(0.25), ease: 'power2.out' }, M.gap(0.75));
      tl.to(D.times.t, { scale: 1, duration: M.dur(0.45), ease: 'back.out(1.8)' }, M.gap(0.75));
      tl.call(Beats.pop, null, M.gap(1.1));
      return Flow.anim(tl).then(function () { return Flow.anim(glow([D.times, D.d], 1.2)); });
    });
    return Promise.all([K.say('fdMove'), acted]);
  }

  /* 7. the diameter is two radii: D = r + r = 2r */
  function stepTwoRadii() {
    var L = { x: MID.x - R0, y: MID.y }, Rt = { x: MID.x + R0, y: MID.y };
    D.rads = [
      G.line(D.fig, MID, L, { cls: 'is-pink' }),
      G.line(D.fig, MID, Rt, { cls: 'is-pink' })
    ];
    D.rLbls = [
      put(tok(D.fig, T('symR'), 'is-r', 30), { x: MID.x - R0 / 2, y: MID.y - 24 }),
      put(tok(D.fig, T('symR'), 'is-r', 30), { x: MID.x + R0 / 2, y: MID.y - 24 })
    ];
    /* the row: D = r + r = 2r */
    var b = {
      d: tok(D.rowB, T('symD'), 'is-d'), eq1: tok(D.rowB, OP_EQ, ''),
      r1: tok(D.rowB, T('symR'), 'is-r'), plus: tok(D.rowB, OP_PLUS, ''), r2: tok(D.rowB, T('symR'), 'is-r'),
      eq2: tok(D.rowB, OP_EQ, ''), two: tok(D.rowB, NUM_TWO, ''), r3: tok(D.rowB, T('symR'), 'is-r')
    };
    D.b = b;
    var order = [b.d, b.eq1, b.r1, b.plus, b.r2, b.eq2, b.two, b.r3];
    var pos = rowAt(order, WORK_X, ROW_B, { 6: TIGHT });

    /* a copy of a mark on the circle flown to its place in the row */
    function flyFrom(src, k, p, secs) {
      var from = onBoard(src);
      put(k, from);
      M.set(k.t, { scale: (src.s || 1) * (src.px || 1) });
      var tl = M.timeline({ willChange: [k.g, k.t], willChangeValue: 'transform, opacity' });
      tl.to(k.g, { opacity: 1, duration: M.dur(0.2), ease: 'power2.out' }, 0);
      go(tl, k, p, secs || 0.8, 0, 'power2.inOut');
      tl.to(k.t, { scale: 1, duration: M.dur(secs || 0.8), ease: 'power2.inOut' }, 0);
      tl.call(Beats.pop, null, M.gap(secs || 0.8));
      return tl;
    }
    D.rLbls.forEach(function (k) { k.px = 30 / MATH_PX; });
    D.dName.head.px = LABEL_PX / MATH_PX;

    var split = K.onPhrase('fdTwoR', 'twice', function () {
      return Promise.all([
        Flow.anim(Beats.fadeTo(D.dia, 0.25, 0.4)),
        Flow.anim(Beats.growLine(D.rads[0], 0.55)),
        Flow.anim(Beats.growLine(D.rads[1], 0.55))
      ]).then(function () {
        return Promise.all([Flow.anim(popIn(D.rLbls, 0.2)), Flow.anim(Beats.partPulse(D.rads, 2))]);
      });
    });
    var row = K.onPhrase('fdTwoR', 'D equals', function () {
      return split.then(function () {
        return Flow.anim(flyFrom(D.dName.head, b.d, pos[0]));
      }).then(function () {
        put(b.eq1, pos[1]);
        return Flow.anim(popIn(b.eq1));
      }).then(function () {
        put(b.plus, pos[3]);
        return Promise.all([
          Flow.anim(flyFrom(D.rLbls[0], b.r1, pos[2], 0.75)),
          Flow.anim(flyFrom(D.rLbls[1], b.r2, pos[4], 0.75)),
          Flow.anim(popIn(b.plus, 0, 0.4))
        ]);
      }).then(function () {
        put(b.eq2, pos[5]); put(b.two, pos[6]); put(b.r3, pos[7]);
        return Flow.anim(popIn([b.eq2, b.two, b.r3], 0.16));
      }).then(function () { return Flow.anim(glow([b.two, b.r3], 1.2)); });
    });
    return Promise.all([K.say('fdTwoR'), split, row]);
  }

  /* 8. 2r takes D's place: C = π × 2r */
  function stepSwap() {
    var two = tok(D.rowA, NUM_TWO, ''), r = tok(D.rowA, T('symR'), 'is-r');
    var list = [D.c, D.eq, D.pi, D.times, two, r];
    var pos = rowAt(list, WORK_X, ROW_A, { 4: TIGHT });
    var acted = K.onPhrase('fdSwap', 'We get', function () {
      put(two, D.b.two); put(r, D.b.r3);
      M.set([two.g, r.g], { opacity: 1 });
      var tl = M.timeline({ willChange: list.map(function (k) { return k.g; }).concat(D.d.g), willChangeValue: 'transform, opacity' });
      tl.to(D.d.t, { scale: 0.3, duration: M.dur(0.45), ease: 'power2.in' }, M.gap(0.55));
      tl.to(D.d.g, { opacity: 0, duration: M.dur(0.4), ease: 'power2.in' }, M.gap(0.6));
      /* the copies rise first and drift across (a curve), landing as D goes */
      [two, r].forEach(function (k, i) {
        var p = pos[4 + i];
        k.x = p.x; k.y = p.y;
        tl.to(k.g, { x: p.x, duration: M.dur(1.0), ease: 'power2.inOut' }, M.gap(0.1 + i * 0.06));
        tl.to(k.g, { y: p.y, duration: M.dur(1.0), ease: 'power2.out' }, M.gap(0.1 + i * 0.06));
      });
      go(tl, D.c, pos[0], 0.7, 0.6);
      go(tl, D.eq, pos[1], 0.7, 0.6);
      go(tl, D.pi, pos[2], 0.7, 0.6);
      go(tl, D.times, pos[3], 0.7, 0.6);
      tl.call(Beats.pop, null, M.gap(1.1));
      return Flow.anim(tl).then(function () {
        D.two = two; D.r = r;
        return Flow.anim(glow([two, r], 1.2));
      });
    });
    return Promise.all([K.say('fdSwap'), acted]);
  }

  /* 9. the number first: C = 2πr */
  function stepTidy() {
    var list = [D.c, D.eq, D.two, D.pi, D.r];
    var gaps = { 2: TIGHT + 1, 3: TIGHT + 1 };
    var pos = rowAt(list, WORK_X, ROW_A, gaps);
    D.final = list; D.finalGaps = gaps;
    var acted = K.onPhrase('fdTidy', 'We write', function () {
      var tl = M.timeline({ willChange: list.map(function (k) { return k.g; }), willChangeValue: 'transform, opacity' });
      tl.to(D.times.t, { scale: 0.3, duration: M.dur(0.35), ease: 'power2.in' }, 0);
      tl.to(D.times.g, { opacity: 0, duration: M.dur(0.3), ease: 'power2.in' }, 0);
      /* the 2 hops over π */
      var p2 = pos[2];
      D.two.x = p2.x; D.two.y = p2.y;
      tl.to(D.two.g, { x: p2.x, duration: M.dur(0.8), ease: 'power2.inOut' }, M.gap(0.25));
      tl.to(D.two.g, { y: ROW_A - 58, duration: M.dur(0.4), ease: 'power2.out' }, M.gap(0.25));
      tl.to(D.two.g, { y: p2.y, duration: M.dur(0.4), ease: 'power2.in' }, M.gap(0.65));
      go(tl, D.c, pos[0], 0.7, 0.3);
      go(tl, D.eq, pos[1], 0.7, 0.3);
      go(tl, D.pi, pos[3], 0.7, 0.3);
      go(tl, D.r, pos[4], 0.7, 0.3);
      tl.call(Beats.pop, null, M.gap(1.05));
      return Flow.anim(tl).then(function () { return Flow.anim(glow(list, 1.2)); });
    });
    return Promise.all([K.say('fdTidy'), acted]);
  }

  /* 10. the formula, stood up on its own (no plate, no confetti), and under
         it the same rule in words, its two "=" signs one above the other:
             Circumference = 2 × π × radius
                           = π × Diameter                                 */
  function stepFormula() {
    var FORM_Y = 165, SCALE = 1.45, LINE_PX = 26;
    var word = tok(D.work, T('lblCircumference'), 'is-plain', LINE_PX);
    var eq1 = tok(D.work, OP_EQ, 'is-plain', LINE_PX), eq2 = tok(D.work, OP_EQ, 'is-plain', LINE_PX);
    var r1 = tok(D.work, T('lblCWordR'), 'is-plain', LINE_PX), r2 = tok(D.work, T('lblCWordD'), 'is-plain', LINE_PX);
    var y1 = FORM_Y + 82, y2 = y1 + 44, gap = 12;
    var wW = widthOf(word), wE = widthOf(eq1), wR = Math.max(widthOf(r1), widthOf(r2));
    /* the word lines carry their × signs, so they run long: kept inside the
       panel (458 wide) with a margin, the type set smaller if it must be */
    var FIT_W = 416, total = wW + gap + wE + gap + wR;
    if (total > FIT_W) {
      var px = Math.floor(LINE_PX * FIT_W / total);
      [word, eq1, eq2, r1, r2].forEach(function (k) { k.t.style.fontSize = px + 'px'; });
      wW = widthOf(word); wE = widthOf(eq1); wR = Math.max(widthOf(r1), widthOf(r2));
    }
    var eqX = WORK_X - (wW + gap + wE + gap + wR) / 2 + wW + gap + wE / 2;
    var right0 = eqX + wE / 2 + gap;
    put(word, { x: eqX - wE / 2 - gap - wW / 2, y: y1 });
    put(eq1, { x: eqX, y: y1 });
    put(eq2, { x: eqX, y: y2 });
    put(r1, { x: right0 + widthOf(r1) / 2, y: y1 });
    put(r2, { x: right0 + widthOf(r2) / 2, y: y2 });
    var acted = K.onPhrase('fdFormula', 'formula', function () {
      var tl = M.timeline({ willChange: D.rowA, willChangeValue: 'transform, opacity' });
      tl.to([D.rowB, D.bar].concat(D.d ? [D.d.g] : []), { opacity: 0, duration: M.dur(0.35), ease: 'power2.in' }, 0);
      tl.to(D.rowA, { y: FORM_Y - ROW_A, scale: SCALE, svgOrigin: WORK_X + ' ' + ROW_A, duration: M.dur(0.8), ease: 'power2.inOut' }, M.gap(0.2));
      tl.call(Beats.pop, null, M.gap(0.9));
      return Flow.anim(tl)
        .then(function () {
          return Promise.all([
            Flow.anim(glow(D.final, 1.4)),
            Flow.anim(popIn([word, eq1, r1], 0.12, 0.7)).then(function () {
              return Flow.anim(popIn([eq2, r2], 0.12, 0.7));
            }),
            Flow.anim(Beats.partPulse([D.rim].concat(D.rads), 2))
          ]);
        });
    });
    return Promise.all([K.say('fdFormula', 'happy'), acted]);
  }

  function pageDerive() {
    var gap = function () { return Flow.wait(SHORT); };
    return K.interlude(['f0Intro'])
      .then(stepCircle).then(gap)
      .then(stepCircumference).then(gap)
      .then(stepDiameter).then(function () { return Flow.wait(BEAT); })
      .then(stepShortNames).then(function () { return Flow.wait(BEAT); })
      .then(stepSplit).then(gap)
      .then(stepDragC).then(gap)
      .then(stepDragD).then(gap)
      .then(stepPi).then(function () { return Flow.wait(BEAT); })
      .then(stepMoveD).then(function () { return Flow.wait(BEAT); })
      .then(stepTwoRadii).then(function () { return Flow.wait(BEAT); })
      .then(stepSwap).then(gap)
      .then(stepTidy).then(function () { return Flow.wait(BEAT); })
      .then(stepFormula)
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); });
  }

  /* ======================================================================
   * Page 2 -- the guided calculation
   * ====================================================================== */
  function clearDerivation() {
    var out = [group];
    return Promise.all([
      Flow.anim(Beats.clearFigure(out)),
      Flow.anim(Beats.cardOut(layerNodes))
    ]).then(function () {
      group.textContent = '';
      M.set(group, { clearProps: 'opacity' });
      layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      layerNodes = [];
      s = null; D = null;
    });
  }

  /* ---- the guided page's pieces --------------------------------------------
     The working is plain lines of type on the RIGHT half of the board (no
     card behind it), one short question at a time:
         Circumference = [▾]          the formula
         Radius = [▾]                 the radius, read off the figure
         π = [▾]                      the value of π
         Circumference = 2 × π × r    ...and the two values drop into it
         Circumference = [▾]          the answer
     A blank answered right first flashes green, then stops looking like a
     blank: its face, rim, glow and arrow fade, and the answer stands as
     plain type in its row's colour (askThenSettle; css/circle.css, .gw).
     Colours carry over from the derivation: C orange, r pink, π gold. */
  function gwRow(host, cls) {
    var row = W.h('div', 'gw__row' + (cls ? ' ' + cls : ''), host);
    M.set(row, { opacity: 0 });
    return row;
  }
  function gwBit(row, text, cls) {
    var b = W.h('span', 'gw__bit' + (cls ? ' ' + cls : ''), row);
    if (global.MathText) global.MathText.write(b, text); else b.textContent = text;
    return b;
  }
  /* "Circumference =" (or "Radius =", "π =") and a blank to choose from;
     the row's colour class also colours the answer once it is given */
  function gwAsk(host, sym, symCls, dd, down) {
    var row = gwRow(host, symCls);
    gwBit(row, sym, symCls);
    gwBit(row, OP_EQ, 'is-op');
    row.appendChild(dd.el);
    if (down) dd.el.classList.add('is-down');
    return row;
  }
  function rowShow(row) { return Flow.anim(Beats.rowIn(row)); }
  /* The answer a blank was given, as plain type ("3.5 cm" -> "3.5"). */
  function centreIn(el, host) {
    var r = el.getBoundingClientRect(), h = host.getBoundingClientRect();
    return { x: r.left - h.left + r.width / 2, y: r.top - h.top + r.height / 2 };
  }
  /* A value carried from its answer into its place in the formula: a copy
     lifts off the answer, travels in an arc and lands on the symbol, and the
     line opens up (Flip) as the symbol becomes the value. */
  function dropValue(from, slot, text, cls) {
    var host = dom.layer;
    var fly = W.h('span', 'gw__fly ' + cls, host);
    if (global.MathText) global.MathText.write(fly, text); else fly.textContent = text;
    var a = centreIn(from, host), b = centreIn(slot, host);
    var ctl = { x: (a.x + b.x) / 2 + 60, y: Math.min(a.y, b.y) - 40 };
    M.set(fly, { xPercent: -50, yPercent: -50, x: a.x, y: a.y, opacity: 0, scale: 0.8 });
    var run = { t: 0 };
    var tl = M.timeline({ willChange: fly, willChangeValue: 'transform, opacity',
      revert: function () { if (fly.parentNode) fly.parentNode.removeChild(fly); } });
    tl.to(fly, { opacity: 1, scale: 1.12, duration: M.dur(0.25), ease: 'power2.out' }, 0);
    tl.to(run, { t: 1, duration: M.dur(1.0), ease: 'power2.inOut', onUpdate: function () {
      var t = run.t, u = 1 - t;
      M.set(fly, { x: u * u * a.x + 2 * u * t * ctl.x + t * t * b.x, y: u * u * a.y + 2 * u * t * ctl.y + t * t * b.y });
    } }, M.gap(0.2));
    tl.to(slot, { opacity: 0, scale: 0.4, duration: M.dur(0.3), ease: 'power2.in' }, M.gap(0.9));
    return Flow.anim(tl).then(function () {
      var bits = Array.prototype.slice.call(slot.parentNode.children);
      return Flow.anim(M.relayout(bits, function () {
        if (global.MathText) global.MathText.write(slot, text); else slot.textContent = text;
        M.set(slot, { opacity: 1, scale: 1 });
        if (fly.parentNode) fly.parentNode.removeChild(fly);
      }, { scale: false, vars: { duration: M.dur(0.45), ease: 'power2.inOut' } }));
    }).then(function () {
      Beats.pop();
      var tl2 = M.timeline({ willChange: slot, willChangeValue: 'transform' });
      tl2.fromTo(slot, { scale: 1.3 }, { scale: 1, duration: M.dur(0.4), ease: 'back.out(2)' });
      return Flow.anim(tl2);
    });
  }
  /* Asked until right; then the right answer is SHOWN right for a beat --
     the blank goes green and pulses (the widget's own correct effect) -- and
     only after that does it settle: its face, rim and arrow fade away and the
     answer slides into place as plain type in its row's colour. */
  var RIGHT_HOLD = 900;
  function askThenSettle(dd) {
    return dd.ask()
      .then(function () { return Flow.wait(RIGHT_HOLD); })
      .then(function () {
        var word = dd.btn.querySelector('.dropdown__word');
        return Flow.anim(M.relayout(word ? [word] : [dd.btn], function () {
          dd.el.classList.add('is-settled');
        }, { vars: { duration: M.dur(0.45), ease: 'power2.inOut' } }));
      });
  }
  function ddOf(options, right, onWrong) {
    return W.dropdown(null, { options: options, right: right, placeholder: T('f3Select'), onWrong: onWrong });
  }

  function pageGuided() {
    var MIDG = { x: 500, y: 210 }, RG = 158, LEFT = -250;
    var fig, circ, rad, radLbl, work;
    var ddR, ddPi;
    return clearDerivation()
      /* the circle and its radius, drawn in the middle ... */
      .then(function () {
        group.removeAttribute('hidden');
        fig = G.el('g', { 'class': 'fd__fig' }, group);
        circ = G.circle(fig, MIDG, RG, {});
        rad = G.line(fig, MIDG, G.polar(MIDG, RG, -0.12), { cls: 'is-pink' });
        radLbl = G.label(fig, T('lblCm', { n: 3.5 }), { cls: 'is-pink', at: { x: MIDG.x + RG / 2 - 4, y: MIDG.y - 38 } });
        var centre = G.dot(fig, MIDG, { cls: 'is-blue', r: 5 });
        return Flow.anim(Beats.drawCircle(circ, { time: 1.0 }))
          .then(function () { return Flow.anim(Beats.dotIn(centre)); })
          .then(function () {
            return Promise.all([Flow.anim(Beats.growLine(rad, 0.6)), Flow.anim(Beats.labelIn(radLbl))]);
          });
      })
      .then(function () { return K.say('g1Find'); })
      /* ... then moved into the middle of the left half; the right half is
         the working */
      .then(function () {
        work = W.h('div', 'gw', dom.layer);
        layerNodes.push(work);
        var tl = M.timeline({ willChange: fig, willChangeValue: 'transform' });
        tl.to(fig, { x: LEFT, duration: M.dur(1.0), ease: 'power2.inOut' });
        return Flow.anim(tl);
      })
      /* 1. the formula */
      .then(function () {
        var dd = ddOf([
          { key: 'a', text: T('optF2pr') }, { key: 'b', text: T('optFpr2') }, { key: 'c', text: T('optFpr') }
        ], 'a', function (key) { return K.say(key === 'b' ? 'gWrongArea' : 'gWrongHalf', 'confused'); });
        var row = gwAsk(work, T('lblCircumference'), 'is-c', dd, true);
        return Promise.all([K.say('g2Formula'), rowShow(row)]).then(function () { return askThenSettle(dd); });
      })
      /* 2. the radius, read off the figure */
      .then(function () {
        ddR = ddOf([
          { key: 'a', text: T('lblCm', { n: 7 }) }, { key: 'b', text: T('lblCm', { n: 3.5 }) }, { key: 'c', text: T('lblCm', { n: 22 }) }
        ], 'b', function (key) {
          return Promise.all([K.say(key === 'a' ? 'gWrongR7' : 'gWrongR22', 'confused'), Flow.anim(Beats.partPulse(rad, 2))]);
        });
        var row = gwAsk(work, T('lblRadius'), 'is-r', ddR, true);
        var lit = K.onPhrase('g2Radius', 'radius', function () {
          return Promise.all([Flow.anim(Beats.partPulse(rad, 2)), Flow.anim(Beats.glowText(radLbl, 2))]);
        });
        return Promise.all([K.say('g2Radius'), rowShow(row), lit]).then(function () { return askThenSettle(ddR); });
      })
      /* 3. the value of π */
      .then(function () {
        ddPi = ddOf([
          { key: 'a', text: T('optPi227') }, { key: 'b', text: T('optPi722') }, { key: 'c', text: T('optPi22') }
        ], 'a', function (key) { return K.say(key === 'b' ? 'gWrongPi722' : 'gWrongPi22', 'confused'); });
        var row = gwAsk(work, T('symPi'), 'is-pi', ddPi, true);
        return Promise.all([K.say('g2Pi'), rowShow(row)]).then(function () { return askThenSettle(ddPi); });
      })
      .then(function () { return Flow.wait(SHORT); })
      /* 4. the formula again, and the values dropped into it */
      .then(function () {
        var row = gwRow(work, 'is-work');
        gwBit(row, T('lblCircumference'), 'is-c');
        gwBit(row, OP_EQ, 'is-op');
        gwBit(row, NUM_TWO);
        gwBit(row, OP_TIMES, 'is-op');
        var slotPi = gwBit(row, T('symPi'), 'is-pi gw__slot');
        gwBit(row, OP_TIMES, 'is-op');
        var slotR = gwBit(row, T('symR'), 'is-r gw__slot');
        var acted = K.onPhrase('g2PutIn', 'values', function () {
          return rowShow(row)
            .then(function () { return Flow.anim(Beats.glowText([slotPi, slotR], 1)); })
            .then(function () { return dropValue(ddPi.btn, slotPi, T('optPi227'), 'is-pi'); })
            .then(function () { return dropValue(ddR.btn, slotR, T('lblNum35'), 'is-r'); });
        });
        return Promise.all([K.say('g2PutIn'), acted]);
      })
      .then(function () { return Flow.wait(SHORT); })
      /* 5. the answer */
      .then(function () {
        var dd = ddOf([
          { key: 'a', text: T('lblCm', { n: 11 }) }, { key: 'b', text: T('lblCm', { n: 44 }) }, { key: 'c', text: T('lblCm', { n: 22 }) }
        ], 'c', function (key) { return K.say(key === 'a' ? 'gWrong11' : 'gWrong44', 'confused'); });
        var row = gwAsk(work, T('lblCircumference'), 'is-c', dd, false);
        row.classList.add('is-answer');
        return Promise.all([K.say('g2Total'), rowShow(row)]).then(function () { return askThenSettle(dd); });
      })
      .then(function () {
        return Promise.all([K.say('g1Done', 'happy'), Flow.anim(Beats.partPulse([circ.ring, rad], 2))]);
      })
      .then(function () { return K.praise(); })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.handOver(); });
  }

  function sceneFormula() {
    return pageDerive().then(pageGuided);
  }

  function parts() { return [group]; }
  function wipe() {
    var nodes = layerNodes.slice();
    return nodes.length ? [Flow.anim(Beats.cardOut(nodes))] : [];
  }
  function reset() {
    group.setAttribute('hidden', '');
    group.textContent = '';
    layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    layerNodes = [];
    s = null; D = null;
  }
  function stage() {
    var prev = document.getElementById('figPi');
    if (prev) { prev.setAttribute('hidden', ''); prev.textContent = ''; }
  }

  Pages.addSection({
    name: 'The formula',
    scenes: [{ name: 'C equals 2 pi r', play: sceneFormula }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
