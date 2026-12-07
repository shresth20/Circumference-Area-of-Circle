/* ==========================================================================
 * s8-summary.js -- the recap, and the last screen
 * --------------------------------------------------------------------------
 * The recap: one clean circle on the left, its radius orange and its rim
 * traced teal, with the two formulas on their plates under the title --
 * C = 2πr and A = πr². The bird on its perch on the right says what to
 * remember, then hands over to Continue.
 *
 * The end: the board goes; the bird stands centre stage with its bubble,
 * says goodbye and celebrates under confetti. One button: Replay, which
 * plays the lesson again from the warm-up. The parent system is told the
 * lesson is complete as this screen opens.
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s8-summary.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var SHORT = K.SHORT;

  var C0 = { x: 265, y: 168 }, R = 118;

  var dom = null, group = null, layerNodes = [];
  function build(kit) { dom = kit.dom(); group = document.getElementById('figEnd'); }

  /* ---- the recap -------------------------------------------------------------- */
  function sceneSummary() {
    var s, rad, rLbl, arc;
    return K.wipeBoard()
      .then(function () { return Flow.anim(K.collapseHeader(true)); })
      .then(function () {
        dom.board.classList.add('is-ending');
        group.removeAttribute('hidden');
        s = G.circle(group, C0, R, {});
        rad = G.line(group, C0, G.polar(C0, R, -0.15), { cls: 'is-orange' });
        rLbl = G.label(group, T('lblR'), { cls: 'is-orange is-italic', at: { x: C0.x + R / 2, y: C0.y - 28 } });
        arc = G.el('path', { 'class': 'cg__arc is-teal', d: G.circlePath(C0, R) }, group);
        var centre = G.dot(group, C0, { cls: 'is-blue', r: 5 });
        M.set(centre.g, { opacity: 1 });
        return Flow.anim(Beats.drawCircle(s, { time: 1.0 }));
      })
      .then(function () { return Flow.anim(Beats.growLine(arc, 0.9, 'power1.inOut')); })
      .then(function () {
        return Promise.all([Flow.anim(Beats.growLine(rad, 0.4)), Flow.anim(Beats.labelIn(rLbl))]);
      })
      .then(function () {
        var card = W.card(dom.layer, { cls: 'card--formula card--recap', left: 26, bottom: 2, centre: true });
        layerNodes.push(card.el);
        var r1 = card.row(T('eC'), 'is-result is-big');
        var r2 = card.row(T('eCWords'), 'is-soft');
        var r3 = card.row(T('eA'), 'is-result is-big');
        var r4 = card.row(T('eAWords'), 'is-soft');
        M.set(card.el, { opacity: 1 });
        return Flow.anim(Beats.ruleIn(card.el))
          .then(function () { return r1.show(); })
          .then(function () { return r2.show(); })
          .then(function () { return r3.show(); })
          .then(function () { return r4.show(); });
      })
      .then(function () { return K.perchSay('e2'); })
      .then(function () { K.mascot().settle(); return Flow.wait(SHORT); })
      .then(function () { return K.handOver(); });
  }

  /* ---- the end ------------------------------------------------------------------ */
  function tellParent() {
    try {
      if (global.parent && global.parent !== global) {
        global.parent.postMessage({ type: 'lesson-complete', lesson: 'circumference-area-of-circle' }, '*');
      }
    } catch (e) { /* no parent to tell */ }
  }
  function replayButton() {
    var btn = dom.replayBtn;
    function onPick(ev) { K.ripple(ev, btn); dom.gate.dispatchEvent(new MouseEvent('click')); }
    btn.removeAttribute('hidden');
    btn.addEventListener('click', onPick);
    M.button3d(btn, { edge: 5 });
    dom.endActions.removeAttribute('hidden');
    K.quiet(Flow.anim(Beats.controlIn(btn)));
    function off() { btn.removeEventListener('click', onPick); }
    return Flow.once(dom.gate).then(function () {
      off();
      Beats.sfx('click');
      return Flow.anim(Beats.controlOut(btn)).then(function () { dom.endActions.setAttribute('hidden', ''); });
    }, function (err) { off(); throw err; });
  }
  function sceneEnd() {
    tellParent();
    dom.bubble.classList.add('bubble--wrap');
    return K.centreStage(['e1'])
      .then(function () {
        K.celebrate(dom.frame);
        K.mascot().state('celebrating');
        return Flow.wait(1800);
      })
      .then(function () { K.mascot().settle(); return Flow.wait(SHORT); })
      .then(replayButton)
      .then(function () {
        var warm = K.sceneIndex('Parts of the circle');
        K.runFrom(warm < 0 ? 1 : warm, 0);
      });
  }

  function parts() { return [group]; }
  function wipe() { var nodes = layerNodes.slice(); return nodes.length ? [Flow.anim(Beats.cardOut(nodes))] : []; }
  function reset() {
    if (dom) dom.board.classList.remove('is-ending');
    group.setAttribute('hidden', '');
    group.textContent = '';
    layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    layerNodes = [];
  }
  function stage() {}

  Pages.addSection({
    name: 'Summary',
    scenes: [
      { name: 'Summary', play: sceneSummary },
      { name: 'The end', play: sceneEnd }
    ],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
