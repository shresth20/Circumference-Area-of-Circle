/* ==========================================================================
 * s6-area.js -- the area of the circle (deck pages 58-69)
 * --------------------------------------------------------------------------
 * Interlude: "Now! Let's learn about the area of the circle."
 *
 * Page 1. The circle with its radius: "How much space does this circle
 * cover? Let's find its area!" -- "Area = the space inside the circle."
 * Page 2. "First, let's shade one half of the circle." -- half fills strong.
 * Page 3. "Now fold the circle into eighths and cut along the folds." --
 * the fold lines draw; "8 equal pieces (called sectors)".
 * Page 4. "Drag the pieces into a row, one pointing up and the next
 * pointing down." The learner carries the first sector into the dotted
 * space; the rest follow, shaded pieces up, plain pieces down. "Blue arcs:
 * half the circumference" / "White arcs: the other half".
 * Page 5. "Drag the slider to cut more sectors." 8 - 16 - 32 - 64: the
 * zigzag settles toward a rectangle.
 * Page 6. "Each sector's straight side is a radius, so the breadth of the
 * rectangle is r." / "Half the arcs make the bottom edge... the length is
 * πr."
 * Page 7. "Area of the circle = Area of this rectangle! Complete the
 * calculation." Area = length x breadth = πr x r -> πr². The formula on its
 * plate: A = πr².
 * Page 8. "A semicircle is half a circle. What is its area?" -> ½ x πr²,
 * and the semicircle's plate: A = ½πr².
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s6-area.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT, LOOK = K.LOOK;

  /* ---- the layout ------------------------------------------------------------ */
  var CA = { x: 280, y: 200 }, R = 148;        /* the circle                 */
  var ROW_Y = 338;                             /* the row's foot             */
  var A0 = -Math.PI / 2;                       /* the first fold, at the top */

  var dom = null, group = null, layerNodes = [];
  var s = null, rad = null, rLbl = null, halfFill = null, folds = null, cDot = null;
  var pieces = [], rowG = null, slot = null, slider = null;
  var curN = 8;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figArea');
  }
  function alpha(N) { return G.TAU / N; }
  function chord(N) { return 2 * R * Math.sin(Math.PI / N); }
  function rowX0(N) { return 500 - (N - 1) * chord(N) / 4; }
  function rowSpan(N) { return (N + 1) * chord(N) / 2; }

  /* One sector, drawn IN the circle at its own angles. `up` says which slot
     kind it will take in the row (up = blue, apex at the row's foot). */
  function makeSector(host, N, i, blue) {
    var a0 = A0 + i * alpha(N), a1 = a0 + alpha(N);
    var g = G.el('g', { 'class': 'cg__piece' }, host);
    var body = G.el('path', { 'class': 'cg__sector' + (blue ? '' : ' is-plain'), d: G.sectorPath(CA, R, a0, a1) }, g);
    var arc = G.el('path', { 'class': 'cg__sector-arc ' + (blue ? 'is-blue' : 'is-white'), d: G.arcPath(CA, R, a0, a1) }, g);
    return { g: g, body: body, arc: arc, i: i, mid: (a0 + a1) / 2, blue: blue };
  }
  /* Where piece `slotI` of N stands in the row: the pose that carries its
     apex (the circle's centre) onto the slot's apex, pointing up or down. */
  function rowPose(slotI, N, midAngle) {
    var up = slotI % 2 === 0;
    var ax = rowX0(N) + slotI * chord(N) / 2;
    var ay = up ? ROW_Y : ROW_Y - R;
    var targetMid = up ? -Math.PI / 2 : Math.PI / 2;
    var rot = (targetMid - midAngle) * 180 / Math.PI;
    return { rotation: rot, x: ax - CA.x, y: ay - CA.y, svgOrigin: CA.x + ' ' + CA.y };
  }
  /* The dotted wedge where the first piece lands: its own slot, at the
     row's far end, clear of the circle. */
  function slotPath(N) {
    var half = alpha(N) / 2;
    var apex = { x: rowX0(N) + slotOf({ i: 0 }, N) * chord(N) / 2, y: ROW_Y };
    return G.sectorPath(apex, R, -Math.PI / 2 - half, -Math.PI / 2 + half);
  }
  /* The circle order mapped onto the row: the blue pieces (the shaded half,
     circle 0..N/2-1) take the even slots FROM THE FAR END, the plain ones
     the odd -- so the first dragged piece lands clear of the circle, and
     the row fills back toward it as the circle empties. */
  function slotOf(piece, N) {
    return piece.i < N / 2 ? (N / 2 - 1 - piece.i) * 2 : (piece.i - N / 2) * 2 + 1;
  }

  /* ---- page 1: the space inside ------------------------------------------------ */
  function pageSpace() {
    return K.interlude(['a0Intro'])
      .then(function () {
        group.removeAttribute('hidden');
        s = G.circle(group, CA, R, {});
        rad = G.line(group, CA, G.polar(CA, R, -0.15), { cls: 'is-orange' });
        rLbl = G.label(group, T('lblR'), { cls: 'is-orange is-italic', at: { x: CA.x + R / 2, y: CA.y - 30 } });
        cDot = G.dot(group, CA, { cls: 'is-blue', r: 5 });
        M.set(cDot.g, { opacity: 1 });
        return Flow.anim(Beats.drawCircle(s, { time: 1.0 }));
      })
      .then(function () {
        return Promise.all([Flow.anim(Beats.growLine(rad, 0.4)), Flow.anim(Beats.labelIn(rLbl))]);
      })
      .then(function () {
        var note = W.card(dom.layer, { cls: 'card--msg card--line', left: 62, top: 42 });
        layerNodes.push(note.el);
        var row = note.row(T('lblAreaNote'));
        M.set(note.el, { opacity: 1 });
        var acted = K.onPhrase('a1Space', 'space', function () {
          return Promise.all([
            Flow.anim(M.fromTo(s.fill, { scale: 0.92, svgOrigin: CA.x + ' ' + CA.y },
              { scale: 1, duration: M.dur(0.5), ease: 'power2.out' })),
            Flow.anim(Beats.cardIn(note.el)).then(function () { return row.show(); })
          ]);
        });
        return Promise.all([K.say('a1Space'), acted]);
      })
      .then(function () { return K.autoTurn(800); });
  }

  /* ---- page 2: half shaded ------------------------------------------------------ */
  function pageHalf() {
    return K.say('a2Half')
      .then(function () {
        halfFill = G.el('path', { 'class': 'cg__fill is-strong',
          d: G.sectorPath(CA, R, -Math.PI / 2, Math.PI / 2) }, group);
        var cap = W.caption(dom.layer, T('lblHalfShaded'), { cls: 'is-blue', left: 62, top: 60 });
        layerNodes.push(cap);
        return Promise.all([
          Flow.anim(Beats.fadeIn(halfFill, 0.5)),
          Flow.anim(Beats.ruleIn(cap))
        ]);
      })
      .then(function () { return K.autoTurn(900); });
  }

  /* ---- page 3: eight sectors ----------------------------------------------------- */
  function pageFold() {
    return K.say('a3Fold')
      .then(function () {
        folds = [];
        for (var i = 0; i < 4; i++) {
          var a = A0 + i * Math.PI / 4;
          folds.push(G.el('path', { 'class': 'cg__fold',
            d: G.seg(G.polar(CA, R, a), G.polar(CA, R, a + Math.PI)) }, group));
        }
        return Flow.anim(Beats.fadeIn(folds, 0.35, 0.12));
      })
      .then(function () {
        var cap = W.caption(dom.layer, T('lblEightPieces') + ' ' + T('lblSectors'), { cls: 'is-orange', left: 62, top: 72 });
        layerNodes.push(cap);
        return Flow.anim(Beats.ruleIn(cap));
      })
      .then(function () { return Flow.wait(LOOK); })
      .then(function () { return K.autoTurn(700); });
  }

  /* ---- page 4: into the row ------------------------------------------------------ */
  function buildPieces(N) {
    rowG = rowG || G.el('g', {}, group);
    pieces = [];
    for (var i = 0; i < N; i++) pieces.push(makeSector(rowG, N, i, i < N / 2));
    return pieces;
  }
  function dragFirst() {
    var live = true, press = null, done = false, stopHand = null;
    var slotEl = slot;              /* ours even after a reset nulls `slotEl` */
    var p0 = pieces[0];
    var slot0 = slotOf(p0, 8);
    var pose = rowPose(slot0, 8, p0.mid);
    var apexTarget = { x: rowX0(8) + slot0 * chord(8) / 2, y: ROW_Y };
    var at = { x: 0, y: 0 };
    group.classList.add('is-live');
    p0.g.classList.add('is-live');
    var hit = G.el('path', { 'class': 'cg__piece-hit', d: p0.body.getAttribute('d'), role: 'button', tabindex: 0 }, p0.g);
    hit.setAttribute('aria-label', T('a11ySector'));

    /* picked up: it stands up into its row orientation */
    function toFig(ev) {
      var pt = dom.figure.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      var m = dom.figure.getScreenCTM();
      return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
    }
    function centreClient(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function put(x, y) {
      at = { x: x, y: y };
      M.set(p0.g, { rotation: pose.rotation, svgOrigin: pose.svgOrigin, x: x, y: y });
      slotEl.classList.toggle('is-near', near());
    }
    /* held by its middle, judged by its apex: a generous catch */
    function near() { return G.dist({ x: CA.x + at.x, y: CA.y + at.y }, apexTarget) < 95; }
    function snap() {
      if (done) return;
      done = true; live = false;
      slotEl.classList.remove('is-near');
      Beats.pop();
      K.quiet(Flow.anim(M.to(p0.g, { x: pose.x, y: pose.y, duration: M.dur(0.2), ease: M.SNAP, overwrite: 'auto' })));
      dom.gate.dispatchEvent(new MouseEvent('click'));
    }
    function home() {
      K.quiet(Flow.anim(M.to(p0.g, { x: 0, y: 0, rotation: 0, duration: M.dur(0.4), ease: 'power3.out', overwrite: 'auto' })));
      at = { x: 0, y: 0 };
      slotEl.classList.remove('is-near');
    }
    function onDown(ev) {
      if (!live || press) return;
      if (ev.cancelable) ev.preventDefault();
      var q = toFig(ev);
      press = { id: ev.pointerId, ox: q.x, oy: q.y, x0: at.x, y0: at.y, moved: false };
      try { hit.setPointerCapture(ev.pointerId); } catch (e) {}
      p0.g.classList.add('is-held');
      if (stopHand) { stopHand(); stopHand = null; }
      M.set(p0.g, { rotation: pose.rotation, svgOrigin: pose.svgOrigin });
    }
    function onMove(ev) {
      if (!press || ev.pointerId !== press.id) return;
      var q = toFig(ev);
      if (Math.abs(q.x - press.ox) + Math.abs(q.y - press.oy) > 3) press.moved = true;
      put(press.x0 + (q.x - press.ox), press.y0 + (q.y - press.oy));
    }
    function onUp(ev) {
      if (!press || ev.pointerId !== press.id) return;
      var p = press; press = null;
      p0.g.classList.remove('is-held');
      if (!p.moved) { if (near()) snap(); return; }
      if (near()) snap(); else home();
    }
    function onCancel(ev) { if (press && ev.pointerId === press.id) { press = null; p0.g.classList.remove('is-held'); home(); } }
    function onSlotTap() { if (live) { put(apexTarget.x - CA.x, apexTarget.y - CA.y); snap(); } }
    function onKey(ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      onSlotTap();
    }
    hit.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
    slotEl.addEventListener('click', onSlotTap);
    hit.addEventListener('keydown', onKey);
    stopHand = W.handDrag(function () { return centreClient(p0.body); },
                          function () { return centreClient(slotEl); }, 56, { seconds: 1.2 });
    function off() {
      live = false;
      if (stopHand) { stopHand(); stopHand = null; }
      hit.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onCancel);
      slotEl.removeEventListener('click', onSlotTap);
      hit.removeEventListener('keydown', onKey);
      if (hit.parentNode) hit.parentNode.removeChild(hit);
      p0.g.classList.remove('is-live', 'is-held');
      group.classList.remove('is-live');
      slotEl.classList.remove('is-near');
    }
    return Flow.once(dom.gate, { auto: true }).then(function () {
      if (!done) M.set(p0.g, { rotation: pose.rotation, svgOrigin: pose.svgOrigin, x: pose.x, y: pose.y });
      off();
    }, function (err) { off(); throw err; });
  }
  function flyRest() {
    var chain = Promise.resolve();
    pieces.slice(1).forEach(function (p) {
      var pose = rowPose(slotOf(p, 8), 8, p.mid);
      chain = chain.then(function () {
        Beats.pop();
        return Flow.anim(M.to(p.g, {
          rotation: pose.rotation, svgOrigin: pose.svgOrigin, x: pose.x, y: pose.y,
          duration: M.dur(0.26), ease: 'power2.inOut'
        }));
      });
    });
    return chain;
  }
  function pageRow() {
    return Promise.resolve()
      .then(function () {
        /* the sectors become pieces; the plain circle underneath goes */
        buildPieces(8);
        M.set([s.fill, s.ring, halfFill, rad, rLbl, cDot && cDot.g].concat(folds).filter(Boolean), { opacity: 0 });
        var caps = layerNodes.slice();
        layerNodes = [];
        caps.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        slot = G.el('path', { 'class': 'cg__slot', d: slotPath(8), role: 'button', tabindex: -1 }, group);
        slot.setAttribute('aria-label', T('a11ySlot'));
        return Flow.anim(Beats.fadeIn(slot, 0.4));
      })
      .then(function () { return K.say('a4Drag'); })
      .then(dragFirst)
      .then(function () { return Flow.anim(Beats.fadeTo(slot, 0, 0.25)); })
      .then(flyRest)
      .then(function () {
        var capB = W.caption(dom.layer, T('lblBlueArcs'), { cls: 'is-blue', left: 50, top: 34, centre: true });
        var capW = W.caption(dom.layer, T('lblWhiteArcs'), { cls: 'is-white', left: 50, top: 89, centre: true });
        layerNodes.push(capB, capW);
        return Promise.all([Flow.anim(Beats.ruleIn(capB)), Flow.anim(Beats.ruleIn(capW))]);
      })
      .then(function () { return Flow.wait(LOOK); })
      .then(function () { return K.autoTurn(800); });
  }

  /* ---- page 5: more sectors ------------------------------------------------------ */
  var STOPS = [8, 16, 32, 64];
  function buildRowAt(N) {
    if (rowG) rowG.textContent = '';
    pieces = [];
    for (var i = 0; i < N; i++) {
      var p = makeSector(rowG, N, i, i < N / 2);
      var pose = rowPose(slotOf(p, N), N, p.mid);
      M.set(p.g, { rotation: pose.rotation, svgOrigin: pose.svgOrigin, x: pose.x, y: pose.y });
      pieces.push(p);
    }
  }
  function buildSlider() {
    slider = document.createElement('div');
    slider.className = 'slider';
    slider.innerHTML =
      '<div class="slider__track"><div class="slider__fill"></div>' +
      '<button class="slider__knob" type="button" aria-label="' + W.html(T('a11ySlider')) + '"></button></div>' +
      '<div class="slider__stops">' + STOPS.map(function (n) { return '<span>' + n + '</span>'; }).join('') + '</div>';
    dom.layer.appendChild(slider);
    layerNodes.push(slider);
    return {
      el: slider,
      track: slider.querySelector('.slider__track'),
      fill: slider.querySelector('.slider__fill'),
      knob: slider.querySelector('.slider__knob'),
      stops: Array.prototype.slice.call(slider.querySelectorAll('.slider__stops span'))
    };
  }
  function pageSlider() {
    var cap = null, sl = null;
    function paintStop(idx) {
      var pct = idx / (STOPS.length - 1) * 100;
      sl.fill.style.width = pct + '%';
      sl.knob.style.left = pct + '%';
      sl.stops.forEach(function (sp, i) { sp.classList.toggle('is-at', i === idx); });
    }
    function setN(n) {
      if (n === curN) return;
      curN = n;
      Beats.pop();
      buildRowAt(n);
      cap.innerHTML = W.html(T('lblNSectors', { n: n }));
    }
    return K.say('a5Slider')
      .then(function () {
        sl = buildSlider();
        cap = W.caption(dom.layer, T('lblNSectors', { n: 8 }), { cls: 'is-orange', left: 50, top: 32, centre: true });
        layerNodes.push(cap);
        /* the arc captions make way for the count */
        var old = layerNodes.filter(function (n) { return n.classList && n.classList.contains('caption') && n !== cap; });
        old.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        layerNodes = layerNodes.filter(function (n) { return old.indexOf(n) < 0; });
        M.set(slider, { opacity: 1 });
        paintStop(0);
        return Promise.all([Flow.anim(Beats.cardIn(slider)), Flow.anim(Beats.ruleIn(cap))]);
      })
      .then(function () {
        var live = true, press = null, idx = 0, stopHand = null;
        slider.classList.add('is-live');
        function frac(ev) {
          var r = sl.track.getBoundingClientRect();
          return Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
        }
        function settle(f) {
          var i = Math.round(f * (STOPS.length - 1));
          paintStop(i);
          if (i !== idx) { idx = i; setN(STOPS[i]); }
          if (STOPS[i] === 64 && live) {
            live = false;
            K.quiet(Flow.wait(700).then(function () { dom.gate.dispatchEvent(new MouseEvent('click')); }));
          }
        }
        function onDown(ev) {
          if (!live || press) return;
          if (ev.cancelable) ev.preventDefault();
          press = { id: ev.pointerId };
          try { sl.knob.setPointerCapture(ev.pointerId); } catch (e) {}
          slider.classList.add('is-held');
          if (stopHand) { stopHand(); stopHand = null; }
        }
        function onMove(ev) {
          if (!press || ev.pointerId !== press.id) return;
          var f = frac(ev);
          sl.fill.style.width = (f * 100) + '%';
          sl.knob.style.left = (f * 100) + '%';
          var i = Math.round(f * (STOPS.length - 1));
          if (i !== idx) { idx = i; setN(STOPS[i]); sl.stops.forEach(function (sp, j) { sp.classList.toggle('is-at', j === i); }); }
        }
        function onUp(ev) {
          if (!press || ev.pointerId !== press.id) return;
          press = null;
          slider.classList.remove('is-held');
          settle(frac(ev));
        }
        function onTrack(ev) { if (live && !press) settle(frac(ev)); }
        function onKey(ev) {
          if (!live) return;
          if (ev.key === 'ArrowRight' && idx < STOPS.length - 1) settle((idx + 1) / (STOPS.length - 1));
          else if (ev.key === 'ArrowLeft' && idx > 0) settle((idx - 1) / (STOPS.length - 1));
          else return;
          ev.preventDefault();
        }
        sl.knob.addEventListener('pointerdown', onDown);
        document.addEventListener('pointermove', onMove);
        document.addEventListener('pointerup', onUp);
        sl.track.addEventListener('click', onTrack);
        sl.knob.addEventListener('keydown', onKey);
        stopHand = W.handSlide(sl.track, 0.05, 0.95);
        function off() {
          live = false;
          if (stopHand) { stopHand(); stopHand = null; }
          sl.knob.removeEventListener('pointerdown', onDown);
          document.removeEventListener('pointermove', onMove);
          document.removeEventListener('pointerup', onUp);
          sl.track.removeEventListener('click', onTrack);
          sl.knob.removeEventListener('keydown', onKey);
          slider.classList.remove('is-live', 'is-held');
        }
        return Flow.once(dom.gate, { auto: true }).then(function () {
          if (curN !== 64) { setN(64); paintStop(3); }
          off();
        }, function (err) { off(); throw err; });
      })
      .then(function () {
        return Flow.anim(Beats.cardOut([slider])).then(function () {
          if (slider.parentNode) slider.parentNode.removeChild(slider);
          layerNodes = layerNodes.filter(function (n) { return n !== slider; });
        });
      });
  }

  /* ---- page 6: breadth and length ------------------------------------------------- */
  var brMark = null, brText = null, lenMark = null, lenText = null;
  function pageRect() {
    var N = 64;
    var x0 = rowX0(N) - chord(N) / 2, x1 = rowX0(N) + (N - 1) * chord(N) / 2 + chord(N) / 2;
    return Promise.resolve()
      .then(function () {
        brMark = G.measure(group, { x: x1 + 26, y: ROW_Y - R }, { x: x1 + 26, y: ROW_Y }, { cls: 'is-orange' });
        brText = G.label(group, T('lblBreadthR'), { cls: 'is-orange', at: { x: x1 + 44, y: ROW_Y - R / 2 }, anchor: 'start' });
        var acted = K.onPhrase('a6Breadth', 'breadth', function () {
          return Promise.all([Flow.anim(Beats.fadeIn(brMark, 0.4)), Flow.anim(Beats.labelIn(brText))]);
        });
        return Promise.all([K.say('a6Breadth'), acted]);
      })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () {
        lenMark = G.measure(group, { x: x0, y: ROW_Y + 26 }, { x: x1, y: ROW_Y + 26 }, { cls: 'is-teal' });
        lenText = G.label(group, T('lblLengthPr'), { cls: 'is-teal', at: { x: 500, y: ROW_Y + 56 } });
        var acted = K.onPhrase('a7Length', 'length', function () {
          return Promise.all([Flow.anim(Beats.fadeIn(lenMark, 0.4)), Flow.anim(Beats.labelIn(lenText))]);
        });
        return Promise.all([K.say('a7Length'), acted]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.autoTurn(700); });
  }

  /* ---- page 7: complete the calculation -------------------------------------------- */
  /* The answers stand in a row that floats over the foot of the board, right
     where the length's mark and words are. So, first, the sector count steps
     away (it has been said) and the rectangle with its marks rises into the
     room it leaves -- the answers then have clear sky under the picture. */
  var CALC_RISE = 56;                          /* figure units               */
  function makeRoomForAnswers() {
    var marks = [rowG, brMark, brText, lenMark, lenText].filter(Boolean);
    var caps = layerNodes.filter(function (n) { return n.classList && n.classList.contains('caption'); });
    var tl = M.timeline({
      willChange: marks.concat(caps), willChangeValue: 'transform, opacity',
      revert: function () {
        caps.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      }
    });
    if (caps.length) tl.to(caps, { opacity: 0, y: -10, duration: M.dur(0.3), ease: 'power2.in' }, 0);
    tl.to(marks, { y: -CALC_RISE, duration: M.dur(0.7), ease: 'power2.inOut' }, M.gap(0.15));
    return Flow.anim(tl).then(function () {
      caps.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      layerNodes = layerNodes.filter(function (n) { return caps.indexOf(n) < 0; });
    });
  }
  function pageCalc() {
    var card = null;
    return makeRoomForAnswers()
      .then(function () {
        card = W.card(dom.layer, { cls: 'card--calc card--line', left: 50, top: 2, centre: true });
        layerNodes.push(card.el);
        var r1 = card.row(T('lblAreaLB'));
        var r2 = card.row(T('lblAreaPrR'));
        M.set(card.el, { opacity: 1 });
        var acted = K.onPhrase('a8Complete', 'Multiply', function () {
          return Flow.anim(Beats.cardIn(card.el))
            .then(function () { return r1.show(); })
            .then(function () { return r2.show(); });
        });
        return Promise.all([K.say('a8Complete'), acted]);
      })
      .then(function () { return K.offerChoices([T('optPr2'), T('opt2Pr'), T('optPrPlusR')], { lift: 26 }); })
      .then(function (btns) {
        return K.askUntilRight(btns, 0, {
          keep: true,
          onWrong: function (i) {
            return K.say(btns[i].dataset.name === T('opt2Pr') ? 'a8Wrong2pr' : 'a8WrongAdd', 'confused');
          }
        });
      })
      .then(function () { return K.say('a8Right', 'happy'); })
      .then(function () { return K.clearChoices(); })
      .then(function () {
        /* the pieces and the marks step back; the formula on its plate */
        return Promise.all([
          Flow.anim(Beats.fadeTo([rowG, brMark, brText, lenMark, lenText], 0.14, 0.5)),
          Flow.anim(Beats.cardOut([card.el]))
        ]).then(function () {
          if (card.el.parentNode) card.el.parentNode.removeChild(card.el);
          layerNodes = layerNodes.filter(function (n) { return n !== card.el; });
        });
      })
      .then(function () {
        var plate = W.card(dom.layer, { cls: 'card--rule card--recap', left: 50, top: 26, centre: true });
        layerNodes.push(plate.el);
        var r1 = plate.row(T('lblAreaTitle'), 'is-soft');
        var r2 = plate.row(T('lblApr2'), 'is-result is-big');
        M.set(plate.el, { opacity: 1 });
        var acted = K.onPhrase('a9Formula', 'formula', function () {
          return Flow.anim(Beats.ruleIn(plate.el))
            .then(function () { return r1.show(); })
            .then(function () { return r2.show(); });
        });
        return Promise.all([K.say('a9Formula', 'happy'), acted]);
      })
      .then(function () { return K.praise(); })
      .then(function () { return K.autoTurn(900); });
  }

  /* ---- page 8: the semicircle's area ------------------------------------------------ */
  function pageSemiArea() {
    var semiG = null, plate = null;
    return Promise.all([
        Flow.anim(Beats.clearFigure([rowG, brMark, brText, lenMark, lenText])),
        Flow.anim(Beats.cardOut(layerNodes))
      ])
      .then(function () {
        layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        layerNodes = [];
        if (rowG) { rowG.textContent = ''; M.set(rowG, { clearProps: 'opacity,transform' }); }
        [brMark, brText, lenMark, lenText].forEach(function (e) { if (e && e.parentNode) e.parentNode.removeChild(e); });
        semiG = G.el('g', {}, group);
        var c = { x: 255, y: 300 }, r = 150;
        G.el('path', { 'class': 'cg__fill is-strong', d: G.semiPath(c, r) }, semiG);
        var arc = G.el('path', { 'class': 'cg__ring', d: G.arcPath(c, r, Math.PI, G.TAU) }, semiG);
        var flat = G.line(semiG, { x: c.x - r, y: c.y }, { x: c.x + r, y: c.y }, {});
        var radL = G.line(semiG, c, G.polar(c, r, -Math.PI / 3.2), { cls: 'is-orange' });
        var lbl = G.label(semiG, T('lblR'), { cls: 'is-orange is-italic', at: G.add(G.polar(c, r * 0.6, -Math.PI / 3.2), { x: 18, y: 6 }) });
        M.set(semiG.querySelector('.cg__fill'), { opacity: 1 });
        M.set([arc, flat, radL], { opacity: 1 });
        M.set(lbl, { opacity: 1 });
        return Flow.anim(Beats.fadeIn([semiG], 0.5));
      })
      .then(function () {
        var order = K.shuffle(['optHalfPr2', 'optPr2', 'opt2xPr2']);
        var right = order.indexOf('optHalfPr2');
        return K.perchSay('a10SemiQ')
          .then(function () { return K.perchChoices(order.map(function (k) { return T(k); })); })
          .then(function (btns) {
            return K.perchAsk(btns, right, {
              onWrong: function (i) {
                var key = order[i];
                return K.perchSay(key === 'optPr2' ? 'a10WrongFull' : 'a10WrongDouble', 'confused', 'no');
              }
            });
          })
          .then(function (res) { return K.perchRight('a10Right', res); });
      })
      .then(function () { return K.perchClear(); })
      .then(function () {
        plate = W.card(dom.layer, { cls: 'card--rule card--calc', left: 26, top: 6, centre: true });
        layerNodes.push(plate.el);
        var r1 = plate.row(T('lblSemiTitle'), 'is-soft');
        var r2 = plate.row(T('lblSemiHalf'), 'is-note');
        var r3 = plate.row(T('lblSemiRule'), 'is-result is-big');
        M.set(plate.el, { opacity: 1 });
        return Flow.anim(Beats.ruleIn(plate.el))
          .then(function () { return r1.show(); })
          .then(function () { return r2.show(); })
          .then(function () { return r3.show(); });
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); });
  }

  function sceneArea() {
    return pageSpace().then(pageHalf).then(pageFold).then(pageRow)
      .then(pageSlider).then(pageRect).then(pageCalc).then(pageSemiArea);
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
    s = null; rad = null; rLbl = null; halfFill = null; folds = null; cDot = null;
    pieces = []; rowG = null; slot = null; slider = null; curN = 8;
    brMark = null; brText = null; lenMark = null; lenText = null;
  }
  function stage() {
    var prev = document.getElementById('figSemi');
    if (prev) { prev.setAttribute('hidden', ''); prev.textContent = ''; }
  }

  Pages.addSection({
    name: 'Area',
    scenes: [{ name: 'The space inside', play: sceneArea }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
