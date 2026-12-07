/* ==========================================================================
 * s2-round.js -- the distance all around (deck pages 15-30)
 * --------------------------------------------------------------------------
 * Interlude: "We have recalled the parts of the circle." / "Now! Let's
 * measure the distance all around the circle."
 *
 * Page 1. A fresh circle (outline only). "How do we measure the distance
 * all around?" -- "A ruler can't bend. Let's cut along the circle's
 * boundary and straighten it!" -- "Tap anywhere on the circle's edge to cut
 * it." The tap puts two bright ends on the rim; the cut turns to the top,
 * the boundary unrolls -- its curvature easing to nothing while its length
 * never changes -- into a straight line, and the line glides up to the
 * middle of the board.
 *
 * Page 2. "Let's measure it." A ruler comes in under the line and is
 * swept out smoothly along it -- "Keep the ruler along the line…" -- to its
 * end: "The line is 22 cm long!"
 *
 * Page 3. The ruler goes; the measure arrows span the line ("This line is
 * 22 cm long."), then the line rolls back up into the circle, in the middle
 * of the board -- line and circle are never on the board together -- and
 * "22 cm all around" points at its rim: "So the distance all around the
 * circle is also 22 cm!"
 *
 * Page 4. The circle stays. Its rim is lit orange and named with a label
 * and a dashed arrow, as the bird says it on the header: "The distance
 * around a circular region is known as its circumference."
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s2-round.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT, LOOK = K.LOOK;

  /* ---- the layout -------------------------------------------------------------
     The circle in the middle of the board; its boundary unrolls to a line
     along the circle's foot (B), and the line then glides up to LINE_Y, the
     board's vertical middle. 22 cm at KCM units/cm = 2πR, so
     R = 22 * KCM / 2π. */
  var KCM = 40;                                /* figure units per cm        */
  var LINE_LEN = 22 * KCM;                     /* 880 units                  */
  var R = LINE_LEN / G.TAU;                    /* ~140 units                 */
  var C0 = { x: 500, y: 178 };
  var B = { x: 500, y: C0.y + R };             /* where the line unrolls     */
  var LINE_Y = C0.y;                           /* where it then settles      */
  var RULER_Y = LINE_Y + 16;
  var RULER_X = B.x - LINE_LEN / 2;
  /* the ruler is revealed through a clip that sweeps left to right */
  var CLIP_X = RULER_X - 10, CLIP_W = LINE_LEN + 30;

  var dom = null, group = null, layerNodes = [];
  var s = null, tape = null, ends = null, arc = null;
  var rulerObj = null, rulerClip = null, measureMark = null, measureLbl = null;
  var aroundLbl = null, aroundAim = null, nameLbl = null, nameAim = null;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figRound');
  }
  function clientOf(p) {
    var pt = dom.figure.createSVGPoint();
    pt.x = p.x; pt.y = p.y;
    var m = dom.figure.getScreenCTM();
    var q = m ? pt.matrixTransform(m) : pt;
    return { x: q.x, y: q.y };
  }

  function buildFigure() {
    if (s) return;
    group.removeAttribute('hidden');
    s = G.circle(group, C0, R, { hit: true });
    tape = G.el('path', { 'class': 'cg__tape' }, group);
    ends = [G.el('circle', { 'class': 'cg__end', r: 7 }, group),
            G.el('circle', { 'class': 'cg__end', r: 7 }, group)];
    arc = G.el('path', { 'class': 'cg__arc' }, group);
  }

  /* ---- page 1: cut and unroll ------------------------------------------------- */
  function tapToCut() {
    var live = true, cutAt = null, stopHand = null, touched = false;
    group.classList.add('is-live');
    s.hit.setAttribute('tabindex', '0');
    function onTap(ev) {
      if (!live) return;
      live = false;
      touched = true;
      if (ev.clientX != null) {
        K.ripple(ev, s.hit);
        var pt = dom.figure.createSVGPoint();
        pt.x = ev.clientX; pt.y = ev.clientY;
        var m = dom.figure.getScreenCTM();
        var q = m ? pt.matrixTransform(m.inverse()) : { x: C0.x, y: C0.y - R };
        cutAt = G.angleOf(C0, q);
      } else {
        cutAt = -Math.PI / 2;
      }
      Beats.pop();
      dom.gate.dispatchEvent(new MouseEvent('click'));
    }
    function onKey(ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      onTap({});
    }
    s.hit.addEventListener('click', onTap);
    s.hit.addEventListener('keydown', onKey);
    K.quiet(Flow.wait(K.NUDGE_AFTER).then(function () {
      if (live && !touched) stopHand = W.handNudge(null, function () {
        var q = clientOf(G.polar(C0, R, -Math.PI / 2));
        return { x: q.x, y: q.y, h: 56 };
      });
    }));
    function off() {
      live = false;
      if (stopHand) { stopHand(); stopHand = null; }
      s.hit.removeEventListener('click', onTap);
      s.hit.removeEventListener('keydown', onKey);
      s.hit.setAttribute('tabindex', '-1');
      s.hit.classList.add('is-done');
      group.classList.remove('is-live');
    }
    return Flow.once(dom.gate, { auto: true }).then(function () {
      off();
      return cutAt == null ? -Math.PI / 2 : cutAt;
    }, function (err) { off(); throw err; });
  }

  /* The cut slides to the top: the ring's starting angle (where its two cut
     ends sit) eased from the tapped angle to -90 degrees. */
  function cutToTop(a0) {
    var gap = 0.045;                           /* the cut, slightly open     */
    function paint(a) {
      s.ring.setAttribute('d', G.arcPath(C0, R, a + gap, a + G.TAU - gap));
      var p0 = G.polar(C0, R, a + gap), p1 = G.polar(C0, R, a - gap);
      ends[0].setAttribute('cx', G.round2(p0.x)); ends[0].setAttribute('cy', G.round2(p0.y));
      ends[1].setAttribute('cx', G.round2(p1.x)); ends[1].setAttribute('cy', G.round2(p1.y));
    }
    paint(a0);
    M.set(ends, { opacity: 1 });
    var top = -Math.PI / 2;
    /* the short way round */
    var d = top - a0;
    while (d > Math.PI) d -= G.TAU;
    while (d < -Math.PI) d += G.TAU;
    if (Math.abs(d) < 0.02) return Promise.resolve();
    var run = { a: a0 };
    return Flow.anim(M.to(run, {
      a: a0 + d, duration: M.dur(0.6), ease: 'power2.inOut',
      onUpdate: function () { paint(run.a); }
    }));
  }

  /* The tape drawn at a stage of its unrolling: t 0 is the circle, t 1 the
     straight line; `y` is the height of its anchor (the circle's foot, the
     line's level). */
  function paintTape(t, y) {
    var pts = G.unrollPts({ x: B.x, y: y }, R, t, 96);
    tape.setAttribute('d', G.pathOf(pts, true));
    var a = pts[0], b = pts[pts.length - 1];
    ends[0].setAttribute('cx', G.round2(b.x)); ends[0].setAttribute('cy', G.round2(b.y));
    ends[1].setAttribute('cx', G.round2(a.x)); ends[1].setAttribute('cy', G.round2(a.y));
  }

  /* The boundary unrolls: one tween, the polyline redrawn each frame. */
  function unroll() {
    var run = { t: 0 };
    /* the drawn ring gives way to the tape in the same frame */
    M.set(s.ring, { opacity: 0 });
    M.set(tape, { opacity: 1 });
    paintTape(0, B.y);
    return Flow.anim(M.to(run, {
      t: 1, duration: M.dur(1.8), ease: 'power2.inOut',
      onUpdate: function () { paintTape(run.t, B.y); }
    })).then(function () { paintTape(1, B.y); });
  }

  /* The straight line glides up to the middle of the board. */
  function lineToMiddle() {
    var run = { y: B.y };
    return Flow.anim(M.to(run, {
      y: LINE_Y, duration: M.dur(0.9), ease: 'power2.inOut',
      onUpdate: function () { paintTape(1, run.y); }
    })).then(function () { paintTape(1, LINE_Y); });
  }

  /* ...and, later, rolls back up into the circle: as it curls, its anchor
     sinks from the line's level to the circle's foot, so the circle closes
     round C0, in the middle of the board. */
  function rollUp() {
    var run = { t: 1 };
    function y() { return LINE_Y + (B.y - LINE_Y) * (1 - run.t); }
    return Flow.anim(M.to(run, {
      t: 0, duration: M.dur(1.8), ease: 'power2.inOut',
      onUpdate: function () { paintTape(run.t, y()); }
    })).then(function () {
      paintTape(0, B.y);
      /* the ring takes over from the tape, whole */
      s.ring.setAttribute('d', G.circlePath(C0, R));
      M.set(s.ring, { opacity: 1 });
      M.set(tape, { opacity: 0 });
      return Flow.anim(Beats.fadeTo(ends, 0, 0.25));
    });
  }

  function pageCut() {
    return K.interlude(['w3Done', 'r0Intro'])
      .then(function () {
        buildFigure();
        return Flow.anim(Beats.drawCircle(s, { time: 1.1, fill: false }));
      })
      .then(function () { return K.say('r1Ask'); })
      .then(function () { return K.say('r2Ruler'); })
      .then(function () { return K.say('r2Tap'); })
      .then(tapToCut)
      .then(cutToTop)
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.lineAway(); })
      .then(unroll)
      .then(function () { return Flow.wait(SHORT); })
      .then(lineToMiddle)
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.autoTurn(600); });
  }

  /* ---- page 2: the ruler ------------------------------------------------------
     The whole 22 cm ruler is built at once and shown through a clip whose
     width is swept by a transform, so it slides out along the line in one
     smooth stroke; a soft tick sounds as each centimetre comes into view. */
  function revealFor(n) {
    return Math.min(1, (10 + n * KCM + 14) / CLIP_W);
  }
  function buildRuler() {
    var defs = G.el('defs', {}, group);
    var clip = G.el('clipPath', { id: 'roundRulerClip', clipPathUnits: 'userSpaceOnUse' }, defs);
    rulerClip = G.el('rect', { x: CLIP_X, y: RULER_Y - 8, width: CLIP_W, height: 64 }, clip);
    rulerObj = G.ruler(group, { x: RULER_X, y: RULER_Y }, KCM, 22, {});
    rulerObj.g.setAttribute('clip-path', 'url(#roundRulerClip)');
    M.set(rulerClip, { scaleX: revealFor(0), svgOrigin: CLIP_X + ' ' + RULER_Y });
  }
  function growRuler(from, to, seconds, ease) {
    var run = { n: from };
    var shown = Math.floor(from);
    M.set(rulerClip, { scaleX: revealFor(from) });
    return Flow.anim(M.to(run, {
      n: to, duration: M.dur(seconds), ease: ease || 'sine.inOut',
      onUpdate: function () {
        M.set(rulerClip, { scaleX: revealFor(run.n) });
        var n = Math.floor(run.n + 0.001);
        if (n !== shown) { shown = n; Beats.pop(); }
      }
    })).then(function () { M.set(rulerClip, { scaleX: revealFor(to) }); });
  }
  function pageMeasure() {
    return K.say('r3Measure')
      .then(function () {
        buildRuler();
        return Flow.anim(M.fromTo(rulerObj.g, { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: M.dur(0.5), ease: 'power2.out' }));
      })
      .then(function () {
        var grown = K.onPhrase('r3Keep', 'along', function () {
          return growRuler(0, 22, 3.2, 'sine.inOut');
        });
        return Promise.all([K.say('r3Keep'), grown]);
      })
      .then(function () {
        var cap = W.caption(dom.layer, T('lbl22'), { cls: 'is-orange', left: 86, top: 70 });
        layerNodes.push(cap);
        return Promise.all([K.say('r3Is22', 'happy'), Flow.anim(Beats.ruleIn(cap))]);
      })
      .then(function () { return Flow.wait(LOOK); })
      .then(function () { return K.autoTurn(600); });
  }

  /* ---- page 3: the line rolls back into the circle: 22 cm all around ------- */
  function pageSame() {
    return Flow.anim(Beats.fadeTo([rulerObj.g].concat(layerNodes), 0, 0.4))
      .then(function () {
        layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        layerNodes = [];
        rulerObj.g.setAttribute('hidden', '');
        measureMark = G.measure(group, { x: RULER_X, y: LINE_Y + 34 }, { x: RULER_X + LINE_LEN, y: LINE_Y + 34 }, {});
        measureLbl = G.label(group, T('lbl22'), { at: { x: B.x, y: LINE_Y + 66 } });
        aroundLbl = G.label(group, T('lblAround'), { cls: 'is-orange', at: { x: 712, y: 150 }, anchor: 'start' });
        aroundAim = G.pointerTo(group, { x: 698, y: 150 }, G.polar(C0, R + 8, -0.2), {});
        var marks = K.onPhrase('r4Same', '22 cm long', function () {
          return Promise.all([
            Flow.anim(Beats.fadeIn(measureMark, 0.4)),
            Flow.anim(Beats.labelIn(measureLbl))
          ]);
        });
        var rolled = K.onPhrase('r4Same', 'So the distance', function () {
          return marks
            .then(function () { return Flow.anim(Beats.fadeTo([measureMark, measureLbl], 0, 0.3)); })
            .then(rollUp)
            .then(function () { return Flow.anim(Beats.pointerIn(aroundAim)); })
            .then(function () { return Flow.anim(Beats.labelIn(aroundLbl)); });
        });
        return Promise.all([K.say('r4Same'), marks, rolled]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.autoTurn(900); });
  }

  /* ---- page 4: the rim lit and named ------------------------------------------ */
  function pageName() {
    var leftovers = [measureMark, measureLbl, aroundLbl].concat(aroundAim.parts());
    return Flow.anim(Beats.fadeTo(leftovers, 0, 0.35))
      .then(function () {
        /* gone for good: a cleared inline opacity must not bring them back */
        leftovers.concat([tape, ends[0], ends[1]]).forEach(function (e) { if (e && e.setAttribute) e.setAttribute('hidden', ''); });
        /* the circle stays in the middle, whole */
        s.ring.setAttribute('d', G.circlePath(C0, R));
        M.set(s.ring, { opacity: 1 });
        arc.setAttribute('d', G.circlePath(C0, R, -Math.PI / 2));
        nameLbl = G.label(group, T('lblCircumference'), { cls: 'is-orange', at: { x: 700, y: 50 }, anchor: 'start' });
        nameAim = G.pointerTo(group, { x: 686, y: 52 }, G.polar(C0, R + 8, -0.8), {});
        /* the border lit as "distance around" is said ... */
        var lit = K.onPhrase('r6Name', 'distance around', function () {
          return Flow.anim(Beats.growLine(arc, 1.4, 'power1.inOut'))
            .then(function () { arc.classList.add('is-lit'); });
        });
        /* ... and named as "circumference" is */
        var named = K.onPhrase('r6Name', 'circumference', function () {
          return lit
            .then(function () { return Flow.anim(Beats.pointerIn(nameAim)); })
            .then(function () {
              return Promise.all([Flow.anim(Beats.labelIn(nameLbl)), Flow.anim(Beats.partPulse(arc, 2))]);
            });
        });
        return Promise.all([K.say('r6Name'), lit, named]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); });
  }

  function sceneRound() {
    return pageCut().then(pageMeasure).then(pageSame).then(pageName);
  }

  function parts() { return [group]; }
  function wipe() {
    var nodes = layerNodes.slice();
    return nodes.length ? [Flow.anim(Beats.cardOut(nodes))] : [];
  }
  function reset() {
    group.setAttribute('hidden', '');
    group.classList.remove('is-live');
    group.textContent = '';
    layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    layerNodes = [];
    s = null; tape = null; ends = null; arc = null; rulerObj = null; rulerClip = null;
    measureMark = null; measureLbl = null;
    aroundLbl = null; aroundAim = null; nameLbl = null; nameAim = null;
  }
  /* A jump here: the warm-up's figure away; the page draws its own. */
  function stage() {
    var warm = document.getElementById('figWarm');
    if (warm) { warm.setAttribute('hidden', ''); warm.textContent = ''; }
  }

  Pages.addSection({
    name: 'Circumference',
    scenes: [{ name: 'All the way around', play: sceneRound }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
