/* ==========================================================================
 * s5-semi.js -- the semicircle's perimeter (deck pages 52-57)
 * --------------------------------------------------------------------------
 * Interlude: "We have learnt the circumference of the full circle." / "What
 * if the circle is half? Let's find out."
 *
 * ONE semicircle carries the whole section, so the eye never has to find a
 * new shape: it is cut from a circle, then each of its edges is measured in
 * turn, then the two are added.
 *
 * Page 1. A full circle is drawn; the diameter cuts it and the lower half
 *         drops away: "This is a semicircle. It is exactly half of a
 *         circle!" -- the missing half flickers back as a dashed ghost.
 * Page 2. The semicircle steps aside and names its two edges: the curved
 *         edge (blue) and the straight edge (orange).
 * Page 3. The curved edge: the ghost half returns, the whole ring is 2πr,
 *         the ghost goes and the curved edge is left with half of it -- πr.
 * Page 4. The straight edge: it is the diameter, two radii end to end --
 *         r + r = 2r.
 * Page 5. The perimeter: a pen runs the whole boundary, then the sum
 *         πr + 2r is set on its plate.
 * Page 6. The bird on its perch beside the (larger) semicircle:
 *         - what is the length of the curved edge?  (πr)
 *         - what is the perimeter, both edges together?  (πr + 2r)
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s5-semi.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT;

  /* ---- the layout (figure units, viewBox 1000 x 420) ------------------------
     The semicircle is built once, at its teaching spot (left of centre, the
     cards on the right). The rig that holds it is shifted for the other two
     spots: centre stage for the opening cut, and the left half of the board
     for the questions (the perch takes the right half). */
  var C = { x: 330, y: 292 }, R = 175;
  var OPEN = { x: 170, y: -62 };        /* the whole circle, centre stage    */
  var ASK = { x: -82, y: -4 };          /* beside the perch, for the questions */
  var RAD_A = -Math.PI / 4;             /* the dotted radius, up and right    */

  var dom = null, group = null, layerNodes = [];
  var fig = null;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figSemi');
  }

  /* Every mark the section uses, made at once and left unseen (circle.css
     rests them at opacity 0); the beats bring each in as it is named. */
  function makeFigure() {
    var rig = G.el('g', {}, group);
    var f = { rig: rig };
    f.circle = G.circle(rig, C, R, {});
    f.ghost = G.el('path', { 'class': 'cg__line is-dashed semi-ghost', d: G.arcPath(C, R, 0, Math.PI) }, rig);
    f.lower = G.el('path', { 'class': 'cg__ring', d: G.arcPath(C, R, 0, Math.PI) }, rig);
    f.fill = G.el('path', { 'class': 'cg__fill', d: G.semiPath(C, R) }, rig);
    f.arc = G.el('path', { 'class': 'cg__ring', d: G.arcPath(C, R, Math.PI, G.TAU) }, rig);
    f.flat = G.line(rig, { x: C.x - R, y: C.y }, { x: C.x + R, y: C.y }, {});
    f.radL = G.line(rig, C, { x: C.x - R, y: C.y }, { cls: 'is-teal' });
    f.radR = G.line(rig, C, { x: C.x + R, y: C.y }, { cls: 'is-purple' });
    f.trace = G.el('path', { 'class': 'cg__arc is-gold', d: G.semiPath(C, R) }, rig);
    f.rad = G.line(rig, C, G.polar(C, R, RAD_A), { cls: 'is-orange is-dotted' });
    f.dot = G.dot(rig, C, { cls: 'is-blue', r: 5 });

    f.curvedLbl = G.label(rig, T('lblCurvedEdge'), { cls: 'is-blue', at: { x: C.x, y: C.y - R - 30 } });
    f.straightLbl = G.label(rig, T('lblStraightEdge'), { cls: 'is-orange', at: { x: C.x, y: C.y + 36 } });
    f.circLbl = G.label(rig, T('lbl2pr'), { cls: 'is-blue is-big', anchor: 'end', at: { x: C.x - R - 22, y: C.y + 70 } });
    f.rL = G.label(rig, T('lblR'), { cls: 'is-teal is-italic', at: { x: C.x - R / 2, y: C.y - 24 } });
    f.rR = G.label(rig, T('lblR'), { cls: 'is-purple is-italic', at: { x: C.x + R / 2, y: C.y - 24 } });
    f.radLbl = G.label(rig, T('lblR'), { cls: 'is-orange is-italic', at: G.add(G.polar(C, R * 0.55, RAD_A), { x: -18, y: -16 }) });
    return f;
  }

  /* A label's text changed in place, popping about its own middle. */
  function swapLabel(t, text) {
    M.set(t, { transformOrigin: 'center center' });
    return Flow.anim(Beats.swapWord(t, text));
  }
  function card(left, top, title, rule, cls) {
    var c = W.card(dom.layer, { cls: 'card--calc semi-card' + (cls ? ' ' + cls : ''), left: left, top: top, centre: true });
    c.row(title, 'is-soft');
    c.row(rule, 'is-result');
    M.set(c.rows, { opacity: 1 });
    layerNodes.push(c.el);
    return c;
  }
  function centre() {
    var x = Number(global.gsap.getProperty(fig.rig, 'x')) || 0;
    var y = Number(global.gsap.getProperty(fig.rig, 'y')) || 0;
    return { x: C.x + x, y: C.y + y };
  }

  /* ---- page 1: a circle, cut in half ---------------------------------------- */
  function pageThis() {
    return K.interlude(['s0Learnt', 's0Half'])
      .then(function () {
        group.removeAttribute('hidden');
        fig = makeFigure();
        M.set(fig.rig, OPEN);
        return Flow.anim(Beats.drawCircle(fig.circle, { fill: false, time: 1.1 }));
      })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () {
        /* "semicircle": the diameter cuts across, the lower half drops away
           and the top half fills */
        var cut = K.onPhrase('s1This', 'semicircle', function () {
          return Flow.anim(Beats.growLine(fig.flat, 0.45, 'power2.inOut'))
            .then(function () {
              M.set([fig.arc, fig.lower], { opacity: 1 });
              M.set(fig.circle.ring, { opacity: 0 });
              return Promise.all([
                Flow.anim(M.to(fig.lower, { y: 46, opacity: 0, duration: M.dur(0.6), ease: 'power2.in' })),
                Flow.anim(Beats.fadeIn(fig.fill, 0.6))
              ]);
            });
        });
        /* "half": the missing half shows as a dashed ghost, and goes */
        var half = K.onPhrase('s1This', 'half', function () {
          return cut.then(function () { return Flow.anim(Beats.fadeTo(fig.ghost, 0.6, 0.4)); })
            .then(function () { return Flow.anim(Beats.partPulse([fig.arc, fig.ghost], 1)); })
            .then(function () { return Flow.anim(Beats.fadeTo(fig.ghost, 0, 0.4)); });
        });
        return Promise.all([K.say('s1This'), cut, half]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.autoTurn(500); });
  }

  /* ---- page 2: its two edges --------------------------------------------- */
  function pageEdges() {
    return Flow.anim(Beats.moveGroup(fig.rig, { x: 0, y: 0 }, 0.8))
      .then(function () {
        var curved = K.onPhrase('s2Edges', 'curved', function () {
          return Promise.all([
            Flow.anim(Beats.partPulse(fig.arc, 2)),
            Flow.anim(Beats.labelIn(fig.curvedLbl))
          ]);
        });
        var straight = K.onPhrase('s2Edges', 'straight', function () {
          fig.flat.classList.add('is-orange');
          return Promise.all([
            Flow.anim(Beats.partPulse(fig.flat, 2)),
            Flow.anim(Beats.labelIn(fig.straightLbl))
          ]);
        });
        return Promise.all([K.say('s2Edges'), curved, straight]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); });
  }

  /* ---- page 3: the curved edge is half the circumference ------------------ */
  function pageCurved() {
    var c = card(75, 14, T('lblCurvedTitle'), T('lblCurvedRule'));
    /* "circumference": the ghost half back, the whole ring lit, 2πr */
    var whole = K.onPhrase('s2Curved', 'circumference', function () {
      return Flow.anim(Beats.fadeTo(fig.ghost, 0.7, 0.4)).then(function () {
        return Promise.all([
          Flow.anim(Beats.partPulse([fig.arc, fig.ghost], 2)),
          Flow.anim(Beats.labelIn(fig.circLbl))
        ]);
      });
    });
    /* "is πr": the ghost and its 2πr go, the curved edge keeps half */
    var half = K.onPhrase('s2Curved', 'is pi r', function () {
      /* after the 2πr beat, never across it (a skip fires both at once) */
      return whole.then(function () {
        return Promise.all([
          Flow.anim(Beats.fadeTo([fig.ghost, fig.circLbl], 0, 0.4)),
          swapLabel(fig.curvedLbl, T('lblPr')),
          Flow.anim(Beats.partPulse(fig.arc, 2)),
          Flow.anim(Beats.cardIn(c.el))
        ]);
      });
    });
    return Promise.all([K.say('s2Curved'), whole, half])
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.autoTurn(600); });
  }

  /* ---- page 4: the straight edge is two radii ------------------------------ */
  function pageStraight() {
    var c = card(75, 40, T('lblStraightTitle'), T('lblStraightRule'));
    var dia = K.onPhrase('s2Straight', 'diameter', function () {
      return Promise.all([
        Flow.anim(Beats.partPulse(fig.flat, 2)),
        Flow.anim(Beats.dotIn(fig.dot))
      ]);
    });
    var radii = K.onPhrase('s2Straight', 'which equals', function () {
      return Flow.anim(Beats.growLine(fig.radL, 0.45))
        .then(function () { return Flow.anim(Beats.labelIn(fig.rL)); })
        .then(function () { return Flow.anim(Beats.growLine(fig.radR, 0.45)); })
        .then(function () { return Flow.anim(Beats.labelIn(fig.rR)); });
    });
    var sum = K.onPhrase('s2Straight', 'two r', function () {
      return radii.then(function () { return Promise.all([
        swapLabel(fig.straightLbl, T('lbl2r')),
        Flow.anim(Beats.cardIn(c.el))
      ]); });
    });
    return Promise.all([K.say('s2Straight'), dia, radii, sum])
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); });
  }

  /* ---- page 5: the perimeter -- both edges, all the way round ---------------- */
  function pagePerimeter() {
    var c = card(75, 66, T('lblPeriTitle'), T('lblPeriRule'), 'card--rule');
    return Promise.all([
      Flow.anim(Beats.fadeTo([fig.radL, fig.radR, fig.rL, fig.rR, fig.ghost, fig.circLbl], 0, 0.35)),
      Flow.anim(Beats.dotOut(fig.dot))
    ]).then(function () {
      var round = K.onPhrase('s2Peri', 'perimeter', function () {
        return Flow.anim(Beats.growLine(fig.trace, 1.6, 'sine.inOut'))
          .then(function () { return Flow.anim(Beats.fadeTo(fig.trace, 0, 0.4)); });
      });
      var both = K.onPhrase('s2Peri', 'both edges', function () {
        return Promise.all([
          Flow.anim(Beats.partPulse([fig.arc, fig.flat], 2)),
          Flow.anim(Beats.glowText([fig.curvedLbl, fig.straightLbl], 2))
        ]);
      });
      var rule = K.onPhrase('s2Peri', 'pi r plus', function () {
        return Flow.anim(Beats.ruleIn(c.el));
      });
      return Promise.all([K.say('s2Peri'), round, both, rule]);
    })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); });
  }

  /* ---- page 6: the questions, from the perch ----------------------------------
     The working is cleared (the answers must not be on the board), the
     straight edge goes back to plain, and the semicircle steps into the
     left half with its radius marked. */
  function toQuestions() {
    var cards = layerNodes.slice();
    var marks = [fig.curvedLbl, fig.straightLbl, fig.trace, fig.ghost, fig.circLbl,
                 fig.radL, fig.radR, fig.rL, fig.rR];
    return Promise.all([
      Flow.anim(Beats.cardOut(cards)),
      Flow.anim(Beats.fadeTo(marks, 0, 0.35))
    ]).then(function () {
      cards.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      layerNodes = layerNodes.filter(function (n) { return cards.indexOf(n) < 0; });
      fig.flat.classList.remove('is-orange');
      return Flow.anim(Beats.moveGroup(fig.rig, ASK, 0.8));
    }).then(function () {
      return Flow.anim(Beats.dotIn(fig.dot))
        .then(function () { return Flow.anim(Beats.growLine(fig.rad, 0.4)); })
        .then(function () { return Flow.anim(Beats.labelIn(fig.radLbl)); });
    });
  }

  function askOnPerch(q) {
    var order = K.shuffle(q.opts);
    var right = order.indexOf(q.right);
    return K.perchSay(q.ask)
      .then(function () {
        K.perchRoot().classList.add('perch--near');
        return K.perchChoices(order.map(function (k) { return T(k); }));
      })
      .then(function (btns) {
        return K.perchAsk(btns, right, {
          onWrong: function (i) {
            var key = order[i];
            return Promise.all([K.perchSay(q.wrong[key], 'confused', 'no'), q.hint ? q.hint(key) : null]);
          }
        });
      })
      .then(function (res) {
        return Promise.all([K.perchRight(q.say, res), q.cheer ? q.cheer() : null]);
      });
  }
  function burst() {
    var c = centre();
    K.burstAt(c.x, c.y - R / 2);
  }
  /* The ghost half, shown for a beat: "2πr is the WHOLE circle". */
  function ghostFlash() {
    return Flow.anim(Beats.fadeTo(fig.ghost, 0.7, 0.35))
      .then(function () { return Flow.anim(Beats.partPulse([fig.arc, fig.ghost], 1)); })
      .then(function () { return Flow.anim(Beats.fadeTo(fig.ghost, 0, 0.35)); });
  }

  var Q1 = {
    ask: 's3Q1',
    opts: ['optPr', 'opt2Pr', 'optPrPlus2r'],
    right: 'optPr',
    say: 's3Right',
    wrong: { opt2Pr: 's3Wrong2pr', optPrPlus2r: 's3WrongPeri' },
    hint: function (key) {
      if (key === 'opt2Pr') return ghostFlash();
      return Flow.anim(Beats.partPulse(fig.arc, 2));
    },
    cheer: function () {
      burst();
      fig.curvedLbl.textContent = T('lblPr');
      return Promise.all([
        Flow.anim(Beats.labelIn(fig.curvedLbl)),
        Flow.anim(Beats.partPulse(fig.arc, 2))
      ]);
    }
  };
  var Q2 = {
    ask: 's4Q2',
    opts: ['optPr', 'optPrPlus2r', 'opt2PrPlus2r'],
    right: 'optPrPlus2r',
    say: 's4Right',
    wrong: { optPr: 's4WrongCurve', opt2PrPlus2r: 's4WrongBig' },
    hint: function (key) {
      if (key === 'opt2PrPlus2r') return ghostFlash();
      fig.flat.classList.add('is-orange');
      return Flow.anim(Beats.partPulse(fig.flat, 2));
    },
    cheer: function () {
      burst();
      fig.flat.classList.add('is-orange');
      fig.straightLbl.textContent = T('lbl2r');
      return Promise.all([
        Flow.anim(Beats.labelIn(fig.straightLbl)),
        Flow.anim(Beats.growLine(fig.trace, 1.2, 'sine.inOut'))
          .then(function () { return Flow.anim(Beats.fadeTo(fig.trace, 0, 0.4)); })
      ]);
    }
  };

  function pageAsk() {
    return toQuestions()
      .then(function () { return askOnPerch(Q1); })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.perchClear(); })
      .then(function () { return askOnPerch(Q2); })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.handOver(); });
  }

  function sceneSemi() {
    return pageThis()
      .then(pageEdges)
      .then(pageCurved)
      .then(pageStraight)
      .then(pagePerimeter)
      .then(pageAsk);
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
    fig = null;
  }
  function stage() {
    var prev = document.getElementById('figFormula');
    if (prev) { prev.setAttribute('hidden', ''); prev.textContent = ''; }
  }

  Pages.addSection({
    name: 'Semicircle',
    scenes: [{ name: 'Half a circle', play: sceneSemi }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
