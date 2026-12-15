/* ==========================================================================
 * s1-warmup.js -- the warm-up: recall the parts of the circle
 * --------------------------------------------------------------------------
 * The circle game's opening, replayed as a recall (deck pages 9-14):
 *
 * The board opens and the circle is drawn slowly by a pen in the middle of
 * the board. Only the centre dot lands, and five names come into the tray:
 * centre, radius, diameter, circumference and chord.
 *
 * Then one part at a time, each with a dashed box tied to it by a dotted
 * leader: the centre (already there), then the orange radius grown on it,
 * then the green diameter grown across. "Drag the correct name into its
 * box." A wrong name shakes the box amber and slides home while the bird
 * says why; the right one docks, the box turns green, and the bird says the
 * definition on the header. Each part is drawn only once the one before it
 * is named. Then Continue.
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s1-warmup.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT;

  /* ---- the layout ------------------------------------------------------------
     The circle in the middle of the board (the figure is 1000 x 420); the
     three dock boxes stand beside it -- the centre's low on the left, the
     radius's high and the diameter's low on the right -- each
     tied to its part by the circle game's dotted leader: level out of the
     box, one sharp turn, and on to the part. */
  var C0 = { x: 500, y: 214 }, R = 158;
  var A_RAD = -12 * Math.PI / 180;        /* the radius, to the right        */
  var A_DIA = -118 * Math.PI / 180;       /* the diameter, upper-left end    */
  var BOX_W = 210, BOX_H = 42;
  var BOX_CEN = { x: 70, y: 310 };                 /* top-left corners        */
  var BOX_RAD = { x: 720, y: 70 };
  var BOX_DIA = { x: 720, y: 310 };
  var NAMES = ['lblDiameter', 'lblCentre', 'lblRadius', 'lblCircumference', 'lblChord'];
  /* the slow first stroke of the pen, and the parts' own growth (seconds) */
  var DRAW_SECS = 3.2, RADIUS_SECS = 1.2, DIAMETER_SECS = 1.5;

  var dom = null, group = null, layerNodes = [];
  var s = null, centreDot = null, radius = null, diameter = null;
  var boxCen = null, boxRad = null, boxDia = null;
  var leadCen = null, leadRad = null, leadDia = null;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figWarm');
  }

  function buildFigure() {
    if (s) return;
    group.removeAttribute('hidden');
    s = G.circle(group, C0, R, {});
    diameter = G.line(group, G.polar(C0, R, A_DIA), G.polar(C0, R, A_DIA + Math.PI), { cls: 'is-green' });
    radius = G.line(group, C0, G.polar(C0, R, A_RAD), { cls: 'is-orange' });
    centreDot = G.dot(group, C0, { cls: 'is-blue', r: 6 });
    /* the leaders first, so a box paints over the end of its own; each
       is shown through a mask that lives in the group's defs */
    var defs = G.el('defs', {}, group);
    /* the centre's leader runs level to the circle's edge, then up to the
       dot, stopping just short of it */
    var cy = BOX_CEN.y + BOX_H / 2;
    var cenTurn = { x: C0.x - Math.sqrt(R * R - (cy - C0.y) * (cy - C0.y)), y: cy };
    var cenTarget = G.lerp(cenTurn, C0, 1 - 11 / G.dist(cenTurn, C0));
    var radTarget = G.polar(C0, R * 0.28, A_RAD);
    var diaTarget = G.lerp(G.polar(C0, R, A_DIA), G.polar(C0, R, A_DIA + Math.PI), 0.68);
    leadCen = G.leader(group, defs, BOX_CEN, cenTarget, { out: 1, stub: cenTurn.x - (BOX_CEN.x + BOX_W) });
    leadRad = G.leader(group, defs, BOX_RAD, radTarget, { out: -1 });
    leadDia = G.leader(group, defs, BOX_DIA, diaTarget, { out: -1 });
    boxCen = G.box(group, BOX_CEN, { w: BOX_W, h: BOX_H });
    boxRad = G.box(group, BOX_RAD, { w: BOX_W, h: BOX_H });
    boxDia = G.box(group, BOX_DIA, { w: BOX_W, h: BOX_H });
    /* boxes and leaders start unseen (circle.css) and come in one at a time */
  }

  /* ======================================================================
   * A name dragged into a box
   * ----------------------------------------------------------------------
   * The chips are the tray's buttons (DOM); the box is on the figure (SVG).
   * A chip follows the pointer by transform, so the tray never reflows. A
   * release inside the box answers it: the right name docks (the chip is
   * spent, the box fills with the word and turns green), a wrong one slides
   * home while the box shakes amber and the bird says why. A chip can also
   * be picked with a tap and dropped with a tap on the box. Resolves
   * { tries, auto } as every ask in the game does.
   * ====================================================================== */
  function boxCentreClient(box) {
    var r = box.rect.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }
  function dragInto(box, rightName, o) {
    o = o || {};
    var chips = K.chips().filter(function (c) { return !c.classList.contains('is-docked'); });
    var live = true, busy = false, press = null, picked = null, tries = 0, auto = false, done = false;
    var stopHand = null, touched = false;

    function fill(asRight) {
      box.text.textContent = T(rightName);
      if (!asRight) { Beats.boxPut(box); return; }
      var q = box.centre;
      K.burstAt(q.x, q.y);
      K.quiet(Flow.anim(Beats.boxRight(box)));
    }
    /* spent at once (a skip answered it) */
    function dockChip(chip) {
      chip.classList.add('is-docked', 'is-done');
      chip.classList.remove('is-picked', 'is-lifted');
    }
    /* the chip flies the rest of the way into the box and shrinks out as
       the word is set inside: the chip becoming the label */
    function flyChip(chip) {
      chip.classList.add('is-done');
      chip.classList.remove('is-picked', 'is-lifted');
      var c = chip.getBoundingClientRect(), b = boxCentreClient(box);
      K.quiet(Flow.anim(Beats.chipDock(chip, b.x - (c.left + c.width / 2), b.y - (c.top + c.height / 2))));
    }
    function announce() { dom.gate.dispatchEvent(new MouseEvent('click')); }

    function accept(chip) {
      if (done) return;
      done = true; live = false;
      flyChip(chip);
      fill(true);
      announce();
    }
    function refuse(chip) {
      busy = true;
      chip.classList.remove('is-picked', 'is-lifted');
      K.quiet(Flow.anim(Beats.chipHome(chip)));
      var said = o.onWrong ? o.onWrong(chip.dataset.name, tries) : null;
      K.quiet(Promise.all([Flow.anim(Beats.markWrong(box.rect)), said]).then(function () {
        box.rect.classList.remove('is-wrong');
        busy = false;
      }, function () { box.rect.classList.remove('is-wrong'); busy = false; }));
    }
    function over(x, y) {
      var b = boxCentreClient(box);
      return Math.abs(x - b.x) < b.w * 0.75 && Math.abs(y - b.y) < b.h * 1.2;
    }
    function moved() {
      touched = true;
      if (stopHand) { stopHand(); stopHand = null; }
    }

    function onDown(ev) {
      if (!live || busy || press) return;
      var chip = ev.currentTarget;
      if (chip.classList.contains('is-docked')) return;
      if (ev.cancelable) ev.preventDefault();
      press = { chip: chip, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, moved: false };
      try { chip.setPointerCapture(ev.pointerId); } catch (e) {}
      chip.classList.add('is-lifted');
      moved();
    }
    function onMove(ev) {
      if (!press || ev.pointerId !== press.id) return;
      var dx = ev.clientX - press.x0, dy = ev.clientY - press.y0;
      if (Math.abs(dx) + Math.abs(dy) > 4) press.moved = true;
      M.set(press.chip, { x: dx, y: dy });
      box.rect.classList.toggle('is-near', over(ev.clientX, ev.clientY));
    }
    function onUp(ev) {
      if (!press || ev.pointerId !== press.id) return;
      var p = press; press = null;
      var chip = p.chip;
      box.rect.classList.remove('is-near');
      chip.classList.remove('is-lifted');
      if (!p.moved) {
        /* a tap: picked up (or put down) */
        picked = picked === chip ? null : chip;
        chips.forEach(function (c) { c.classList.toggle('is-picked', c === picked); });
        return;
      }
      if (!live || busy) { K.quiet(Flow.anim(Beats.chipHome(chip))); return; }
      if (over(ev.clientX, ev.clientY)) {
        tries++;
        if (chip.dataset.name === rightName) accept(chip);
        else refuse(chip);
      } else {
        K.quiet(Flow.anim(Beats.chipHome(chip)));
      }
    }
    function onCancel(ev) {
      if (press && ev.pointerId === press.id) {
        var chip = press.chip; press = null;
        chip.classList.remove('is-lifted');
        K.quiet(Flow.anim(Beats.chipHome(chip)));
      }
    }
    function onBoxTap() {
      if (!live || busy || !picked) return;
      moved();
      var chip = picked; picked = null;
      chip.classList.remove('is-picked');
      tries++;
      if (chip.dataset.name === rightName) accept(chip);
      else refuse(chip);
    }

    chips.forEach(function (c) {
      c.addEventListener('pointerdown', onDown);
      c.classList.remove('is-done');
    });
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
    box.rect.addEventListener('click', onBoxTap);
    group.classList.add('is-live');

    /* the hand shows the move once; and again if nothing happens */
    K.quiet(Flow.wait(K.NUDGE_AFTER).then(function () {
      if (live && !touched) stopHand = K.dragGuide(box.rect);
    }));

    function off() {
      live = false;
      if (stopHand) { stopHand(); stopHand = null; }
      chips.forEach(function (c) {
        c.removeEventListener('pointerdown', onDown);
        c.classList.remove('is-picked', 'is-lifted');
      });
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onCancel);
      box.rect.removeEventListener('click', onBoxTap);
      group.classList.remove('is-live');
    }
    return Flow.once(dom.gate, { auto: true }).then(function () {
      if (!done) {         /* a skip: the right name put in for the learner */
        auto = true;
        var chip = chips.filter(function (c) { return c.dataset.name === rightName; })[0];
        if (chip) dockChip(chip);
        fill(false);
      }
      off();
      return { tries: tries, auto: auto };
    }, function (err) { off(); throw err; });
  }

  /* ---- the circle, drawn slowly in the middle; then only its centre --------- */
  function drawCircleAndCentre() {
    return K.openBoard()
      .then(function () {
        buildFigure();
        return Flow.anim(Beats.drawCircle(s, { time: DRAW_SECS }));
      })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return Flow.anim(Beats.dotIn(centreDot)); })
      .then(function () { return Flow.wait(SHORT); });
  }
  /* a part grown on the circle only when its turn comes */
  function drawPart(line, seconds) {
    return Flow.wait(SHORT)
      .then(function () { return Flow.anim(Beats.growLine(line, seconds, 'power1.inOut')); })
      .then(function () { return Flow.wait(SHORT); });
  }

  /* ---- the five names come into the tray ------------------------------------ */
  function namesIn() {
    K.chips(K.buildChips(dom.tray, K.shuffle(NAMES)));
    return Flow.anim(Beats.trayIn(dom.tray, K.chips()));
  }

  /* ---- one box: shown, answered, and its definition said on the header ------ */
  function boxShow(box, lead) {
    return Promise.all([
      Flow.anim(Beats.fadeIn(box.rect, 0.4)),
      Flow.anim(Beats.leaderIn(lead))
    ]);
  }
  function askBox(o) {
    return Promise.resolve()
      .then(function () {
        var acted = K.onPhrase('w1Drag', 'box', function () {
          return Promise.all([boxShow(o.box, o.lead), o.point ? o.point() : null]);
        });
        return Promise.all([K.say('w1Drag'), acted]);
      })
      .then(function () { return dragInto(o.box, o.name, { onWrong: o.onWrong }); })
      .then(function () { return K.say(o.right, 'happy'); })
      .then(function () { return K.say(o.def); })
      .then(function () { return Flow.wait(SHORT); });
  }

  function askCentre() {
    return askBox({
      box: boxCen, lead: leadCen, name: 'lblCentre', right: 'wcRight', def: 'wcDef',
      point: function () { return Flow.anim(Beats.snapDot(centreDot.core)); },
      onWrong: function (name) {
        if (name === 'lblRadius') return K.say('wcWrongRadius', 'confused');
        if (name === 'lblDiameter') return K.say('wcWrongDiameter', 'confused');
        if (name === 'lblCircumference') return K.say('wcWrongCirc', 'confused');
        if (name === 'lblChord') return K.say('wcWrongChord', 'confused');
        return K.say('wcHint', 'confused');
      }
    });
  }
  function askDiameter() {
    return askBox({
      box: boxDia, lead: leadDia, name: 'lblDiameter', right: 'w2Right', def: 'w2Def',
      point: function () { return Flow.anim(Beats.partPulse(diameter, 2)); },
      onWrong: function (name) {
        if (name === 'lblRadius') return K.say('w2WrongRadius', 'confused');
        if (name === 'lblCentre') return K.say('w2WrongCentre', 'confused');
        if (name === 'lblCircumference') return K.say('w2WrongCirc', 'confused');
        if (name === 'lblChord') return K.say('w2WrongChord', 'confused');
        return K.say('w2Hint', 'confused');
      }
    });
  }
  function askRadius() {
    return askBox({
      box: boxRad, lead: leadRad, name: 'lblRadius', right: 'w1Right', def: 'w1Def',
      point: function () { return Flow.anim(Beats.partPulse(radius, 2)); },
      onWrong: function (name) {
        if (name === 'lblCentre') return K.say('w1WrongCentre', 'confused');
        if (name === 'lblDiameter') return K.say('w1WrongDiameter', 'confused');
        if (name === 'lblCircumference') return K.say('w1WrongCirc', 'confused');
        if (name === 'lblChord') return K.say('w1WrongChord', 'confused');
        return K.say('w1Hint', 'confused');
      }
    });
  }

  function sceneWarm() {
    return drawCircleAndCentre()
      .then(namesIn)
      .then(askCentre)
      .then(function () { return drawPart(radius, RADIUS_SECS); })
      .then(askRadius)
      .then(function () { return drawPart(diameter, DIAMETER_SECS); })
      .then(askDiameter)
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); })
      .then(function () { return Flow.anim(Beats.trayOut(dom.tray, K.chips())); });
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
    s = null; centreDot = null; radius = null; diameter = null;
    boxCen = null; boxRad = null; boxDia = null;
    leadCen = null; leadRad = null; leadDia = null;
  }
  function stage() { /* the scene opens the board itself */ }

  Pages.addSection({
    name: 'Warm-up',
    scenes: [{ name: 'Parts of the circle', play: sceneWarm }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
