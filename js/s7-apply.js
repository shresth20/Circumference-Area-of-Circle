/* ==========================================================================
 * s7-apply.js -- using the formulas (deck pages 70-79)
 * --------------------------------------------------------------------------
 * Page 1. "Let's find the area of this circle!" The circle with its 14 cm
 * diameter on the right; the working builds on the left, each blank a
 * dropdown: the formula (A = πr²), the radius (half of 14 is 7), the values
 * put in (π = 22/7), the area (154 cm²).
 *
 * Page 2. Interlude: "Now let's use what we've learnt to solve some
 * problems!" Five problems, each a themed figure on the left and the bird
 * asking from its perch on the right (deck pages 75-79):
 *   1. the semicircle's area (r = 7)            -> 77 cm²
 *   2. Riya's cycle wheel, one full turn (35)   -> 220 cm
 *   3. fencing the circular garden (r = 14)     -> 88 m
 *   4. the pizza's top (r = 21)                 -> 1386 cm²
 *   5. the semicircular flower bed (r = 14)     -> 308 m²
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s7-apply.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT;

  var dom = null, group = null, layerNodes = [], figG = null;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figApply');
  }

  /* ---- page 1: the guided area calculation ------------------------------------ */
  function guidedLine(eq, text, dd) {
    var body = document.createElement('span');
    var words = document.createElement('span');
    if (global.MathText) global.MathText.write(words, text);
    else words.textContent = text;
    body.appendChild(words);
    body.appendChild(document.createTextNode(' '));
    var line = eq.line(null, body);
    if (dd) body.appendChild(dd.el);
    return line;
  }
  function pageGuided() {
    var C1 = { x: 725, y: 205 }, R1 = 112;
    var s, dia, diaLbl, rLine, rLbl, eq;
    /* the area section's pieces, plates and perch make way first */
    return K.wipeBoard()
      .then(function () {
        group.removeAttribute('hidden');
        figG = G.el('g', {}, group);
        s = G.circle(figG, C1, R1, {});
        dia = G.line(figG, { x: C1.x - R1, y: C1.y }, { x: C1.x + R1, y: C1.y }, { cls: 'is-green' });
        diaLbl = G.label(figG, T('lblCm', { n: 14 }), { cls: 'is-green', at: { x: C1.x, y: C1.y - 24 } });
        rLine = G.line(figG, C1, G.polar(C1, R1, Math.PI / 3), { cls: 'is-orange' });
        rLbl = G.label(figG, T('lblR7'), { cls: 'is-orange', at: G.add(G.polar(C1, R1 * 0.55, Math.PI / 3), { x: 30, y: 0 }) });
        var centre = G.dot(figG, C1, { cls: 'is-blue', r: 5 });
        M.set(centre.g, { opacity: 1 });
        return Flow.anim(Beats.drawCircle(s, { time: 0.9 }));
      })
      .then(function () {
        return Promise.all([Flow.anim(Beats.growLine(dia, 0.45)), Flow.anim(Beats.labelIn(diaLbl))]);
      })
      .then(function () { return K.say('c1Find'); })
      .then(function () {
        eq = W.eq(dom.layer, { left: 4, bottom: 10 });
        layerNodes.push(eq.el);
        M.set(eq.el, { opacity: 1 });
        return Flow.anim(Beats.cardIn(eq.el));
      })
      /* 1. the formula for area */
      .then(function () {
        var dd = W.dropdown(null, {
          options: [
            { key: 'a', text: T('optA2pr') },
            { key: 'b', text: T('optApr2') },
            { key: 'c', text: T('optApd2') }
          ],
          right: 'b',
          placeholder: T('f3Select'),
          onWrong: function (key) {
            return K.say(key === 'a' ? 'cWrongCirc' : 'cWrongD', 'confused');
          }
        });
        var line = guidedLine(eq, T('c1Row1'), dd);
        return line.show().then(function () { return dd.ask(); });
      })
      /* 2. the radius: half the marked diameter */
      .then(function () {
        var dd = W.dropdown(null, {
          options: [
            { key: 'a', text: T('lblCm', { n: 14 }) },
            { key: 'b', text: T('lblCm', { n: 7 }) },
            { key: 'c', text: T('lblCm', { n: 28 }) }
          ],
          right: 'b',
          placeholder: T('f3Select'),
          onWrong: function (key) {
            return Promise.all([
              K.say(key === 'a' ? 'cWrong14' : 'cWrong28', 'confused'),
              Flow.anim(Beats.partPulse(dia, 2))
            ]);
          }
        });
        var line = guidedLine(eq, T('c1Row2'), dd);
        return line.show().then(function () { return dd.ask(); })
          .then(function () {
            return Promise.all([Flow.anim(Beats.growLine(rLine, 0.4)), Flow.anim(Beats.labelIn(rLbl))]);
          });
      })
      /* 3. the values put in */
      .then(function () {
        var l1 = guidedLine(eq, T('c1Put'));
        var l2 = guidedLine(eq, T('lblPutA'));
        return l1.show().then(function () { return l2.show(); });
      })
      /* 4. the area */
      .then(function () {
        var dd = W.dropdown(null, {
          options: [
            { key: 'a', text: T('lblCm2', { n: 44 }) },
            { key: 'b', text: T('lblCm2', { n: 154 }) },
            { key: 'c', text: T('lblCm2', { n: 616 }) }
          ],
          right: 'b',
          placeholder: T('f3Select'),
          onWrong: function (key) {
            return K.say(key === 'a' ? 'cWrong44' : 'cWrong616', 'confused');
          }
        });
        var line = guidedLine(eq, T('c1Row3'), dd);
        return line.show().then(function () { return dd.ask(); });
      })
      .then(function () {
        var done = guidedLine(eq, T('lblWork154'));
        done.el.classList.add('is-lit');
        return Promise.all([done.show(), K.say('c1Done', 'happy')]);
      })
      .then(function () { return K.praise(); })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.handOver(); })
      .then(function () {
        return Flow.anim(Beats.cardOut([eq.el])).then(function () {
          if (eq.el.parentNode) eq.el.parentNode.removeChild(eq.el);
          layerNodes = layerNodes.filter(function (n) { return n !== eq.el; });
        });
      });
  }

  /* ======================================================================
   * The problem figures -- each drawn fresh in its own group
   * ====================================================================== */
  function freshFig() {
    if (figG) {
      var old = figG;
      figG = null;
      var gone = Flow.anim(Beats.clearFigure([old])).then(function () {
        if (old.parentNode) old.parentNode.removeChild(old);
      });
      figG = G.el('g', {}, group);
      return gone;
    }
    figG = G.el('g', {}, group);
    return Promise.resolve();
  }
  function slantRadius(host, c, r, text, a) {
    var line = G.line(host, c, G.polar(c, r, a), { cls: 'is-orange' });
    var lbl = G.label(host, text, { cls: 'is-orange', at: G.add(G.polar(c, r * 0.6, a), { x: 6, y: -16 }) });
    M.set([line, lbl], { opacity: 1 });
    return [line, lbl];
  }
  function figSemi7() {
    var c = { x: 255, y: 300 }, r = 150;
    var f = G.el('path', { 'class': 'cg__fill is-strong', d: G.semiPath(c, r) }, figG);
    var arc = G.el('path', { 'class': 'cg__ring', d: G.arcPath(c, r, Math.PI, G.TAU) }, figG);
    var flat = G.line(figG, { x: c.x - r, y: c.y }, { x: c.x + r, y: c.y }, {});
    M.set([f, arc, flat], { opacity: 1 });
    slantRadius(figG, c, r, T('lblCm', { n: 7 }), -Math.PI / 4);
  }
  function figWheel() {
    var c = { x: 250, y: 215 }, r = 118;
    G.el('path', { 'class': 'cg__tyre', d: G.circlePath(c, r) }, figG);
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 6;
      G.el('path', { 'class': 'cg__spoke', d: G.seg(G.polar(c, r - 9, a), G.polar(c, r - 9, a + Math.PI)) }, figG);
    }
    G.el('circle', { 'class': 'cg__hub', cx: c.x, cy: c.y, r: 11 }, figG);
    G.el('path', { 'class': 'cg__ground', d: G.seg({ x: c.x - r - 60, y: c.y + r + 9 }, { x: c.x + r + 60, y: c.y + r + 9 }) }, figG);
    slantRadius(figG, c, r - 9, T('lbl35cm'), -Math.PI / 5);
  }
  function figGarden() {
    var c = { x: 250, y: 215 }, r = 125;
    var f = G.el('circle', { 'class': 'cg__fill is-green', cx: c.x, cy: c.y, r: r }, figG);
    M.set(f, { opacity: 1 });
    G.el('path', { 'class': 'cg__ring', d: G.circlePath(c, r) }, figG).style.opacity = 1;
    for (var i = 0; i < 12; i++) {
      var p = G.polar(c, r, i * G.TAU / 12);
      G.el('rect', { 'class': 'cg__post', x: p.x - 5, y: p.y - 10, width: 10, height: 20, rx: 2 }, figG);
    }
    [[0.45, -0.7], [0.55, 0.9], [0.3, 2.3], [0.62, 3.6], [0.4, 4.6]].forEach(function (b) {
      var p = G.polar(c, r * b[0], b[1]);
      G.el('circle', { 'class': 'cg__leaf', cx: p.x, cy: p.y, r: 13 }, figG);
    });
    slantRadius(figG, c, r, T('lbl14m'), -0.2);
  }
  function figPizza() {
    var c = { x: 250, y: 215 }, r = 125;
    G.el('circle', { 'class': 'cg__crust', cx: c.x, cy: c.y, r: r }, figG);
    G.el('circle', { 'class': 'cg__cheese', cx: c.x, cy: c.y, r: r - 14 }, figG);
    [[0.6, -1], [0.7, 0.3], [0.45, 1.4], [0.7, 2.4], [0.5, 3.4], [0.72, 4.2], [0.35, 5.1], [0.15, 2.2]].forEach(function (b) {
      var p = G.polar(c, r * b[0], b[1]);
      G.el('circle', { 'class': 'cg__topping', cx: p.x, cy: p.y, r: 11 }, figG);
    });
    slantRadius(figG, c, r, T('lbl21cm'), 0.5);
  }
  function figBed() {
    var c = { x: 255, y: 285 }, r = 145;
    var wall = G.el('rect', { 'class': 'cg__wall', x: c.x - r - 50, y: c.y + 4, width: 2 * r + 100, height: 36, rx: 4 }, figG);
    var wt = G.el('text', { 'class': 'figure-label cg__wall-text', x: c.x, y: c.y + 27 }, figG);
    wt.textContent = T('lblWall');
    var f = G.el('path', { 'class': 'cg__fill is-green', d: G.semiPath(c, r) }, figG);
    M.set(f, { opacity: 1 });
    G.el('path', { 'class': 'cg__ring', d: G.arcPath(c, r, Math.PI, G.TAU) }, figG).style.opacity = 1;
    [[0.5, -0.6], [0.65, -1.3], [0.4, -2.2], [0.7, -2.6], [0.25, -1.1], [0.55, -2.9]].forEach(function (b, i) {
      var p = G.polar(c, r * b[0], b[1]);
      var fl = G.el('circle', { 'class': 'cg__flower', cx: p.x, cy: p.y, r: 9 }, figG);
      fl.style.fill = ['#E8A2E0', '#F2C14E', '#B48CF2'][i % 3];
    });
    slantRadius(figG, c, r, T('lbl14m'), -2.3);
  }

  /* ---- one problem on the perch ------------------------------------------------- */
  function problem(q) {
    return freshFig()
      .then(function () {
        q.fig();
        M.set(figG, { opacity: 0 });
        var cap = W.caption(dom.layer, T('lblUsePi'), { cls: '', left: 25, top: 4, centre: true });
        layerNodes.push(cap);
        q._cap = cap;
        return Promise.all([
          Flow.anim(Beats.fadeIn(figG, 0.5)),
          Flow.anim(Beats.ruleIn(cap))
        ]);
      })
      .then(function () { return K.perchSay(q.story); })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.perchSay(q.ask); })
      .then(function () {
        var order = K.shuffle(q.opts.map(function (o, i) { return i; }));
        var right = order.indexOf(q.right);
        return K.perchChoices(order.map(function (i) { return q.opts[i]; })).then(function (btns) {
          return K.perchAsk(btns, right, {
            onWrong: function (bi, tries) {
              var oi = order[bi];
              var line = K.perchSay(q.wrong[oi], 'confused', 'no');
              if (tries >= 2 && q.hint) line = line.then(function () { return K.perchSay(q.hint, 'confused', 'no'); });
              return line;
            }
          });
        });
      })
      .then(function (res) {
        K.burstAt(250, 200);
        return K.perchRight(q.say, res);
      })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () {
        var cap = q._cap;
        return Promise.all([
          K.perchClear(),
          Flow.anim(Beats.cardOut([cap])).then(function () {
            if (cap.parentNode) cap.parentNode.removeChild(cap);
            layerNodes = layerNodes.filter(function (n) { return n !== cap; });
          })
        ]);
      });
  }

  var PROBLEMS = [
    { fig: figSemi7, story: 'q1Title', ask: 'q1Row',
      opts: [T('lblCm2', { n: 154 }), T('lblCm2', { n: 77 }), T('lblCm2', { n: 22 })], right: 1,
      wrong: { 0: 'q1Wrong154', 2: 'q1Wrong22' }, say: 'q1Right' },
    { fig: figWheel, story: 'q2Story', ask: 'q2Ask',
      opts: [T('lblCm', { n: 110 }), T('lblCm', { n: 220 }), T('lblCm', { n: 3850 })], right: 1,
      wrong: { 0: 'q2Wrong110', 2: 'q2Wrong3850' }, hint: 'q2Hint', say: 'q2Right' },
    { fig: figGarden, story: 'q3Story', ask: 'q3Ask',
      opts: [T('lblM', { n: 44 }), T('lblM', { n: 616 }), T('lblM', { n: 88 })], right: 2,
      wrong: { 0: 'q3Wrong44', 1: 'q3Wrong616' }, hint: 'q3Hint', say: 'q3Right' },
    { fig: figPizza, story: 'q4Story', ask: 'q4Ask',
      opts: [T('lblCm2', { n: 1386 }), T('lblCm2', { n: 132 }), T('lblCm2', { n: 693 })], right: 0,
      wrong: { 1: 'q4Wrong132', 2: 'q4Wrong693' }, hint: 'q4Hint', say: 'q4Right' },
    { fig: figBed, story: 'q5Story', ask: 'q5Ask',
      opts: [T('lblM2', { n: 44 }), T('lblM2', { n: 308 }), T('lblM2', { n: 616 })], right: 1,
      wrong: { 0: 'q5Wrong44', 2: 'q5Wrong616' }, hint: 'q5Hint', say: 'q5Right' }
  ];

  function pageProblems() {
    return K.interlude(['w0Intro'])
      .then(function () {
        group.removeAttribute('hidden');
        return PROBLEMS.reduce(function (chain, q) {
          return chain.then(function () { return problem(q); });
        }, Promise.resolve());
      })
      .then(function () { return K.praise(); })
      .then(function () { return K.handOver(); });
  }

  function sceneApply() {
    return pageGuided().then(pageProblems);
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
    figG = null;
  }
  function stage() {
    var prev = document.getElementById('figArea');
    if (prev) { prev.setAttribute('hidden', ''); prev.textContent = ''; }
  }

  Pages.addSection({
    name: 'Practice',
    scenes: [{ name: 'Solve some problems', play: sceneApply }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
