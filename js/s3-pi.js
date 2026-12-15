/* ==========================================================================
 * s3-pi.js -- how many diameters fit around? (deck pages 31-40)
 * --------------------------------------------------------------------------
 * Page 1. "A bigger circle has a longer way around. How many diameters fit
 * around the circle?" A circle is drawn big in the middle of the board, then
 * glides into the left half; the right half builds the readings one at a
 * time: the edge lights -> "Circumference = 22 cm"; the diameter is drawn ->
 * "Diameter = 7 cm"; "Circumference ÷ Diameter"; that line copied down,
 * its words turning into 22 and 7, then "≈ 3.14". Only then the orange
 * handle and a faint ghost ring show the learner how to resize the circle;
 * the readings follow the drag and the quotient never moves off 3.14. Each
 * size the learner settles on is collected; after enough sizes, on.
 *
 * Page 2. The table, explained before it is filled: what it is for, what
 * each column holds (each heading lit as it is named), then ONE row at a
 * time -- the first talked through (22 cm, 7 cm, 22 ÷ 7 ≈ 3.14), the rest
 * following on their own. "Look! The circumference and the diameter change
 * in every row." Then: "Tap the column that stayed the same." C and d
 * refuse with the reason; the quotient column greens, the others step back:
 * "No matter how big or how small the circle is, Circumference ÷ Diameter
 * never changes!" "It is always about 3.14, or 22⁄7."
 *
 * Page 3. "This fixed value ... has a special name: pi." The big π, how it
 * is said, and the rule on a plate.
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s3-pi.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT;

  /* ---- the layout ----------------------------------------------------------- */
  /* The board split 50 / 50: the circle stands in the middle of the left half
     (figure units, 1000 x 420), the readings fill the right half. */
  var KCM = 26;                               /* figure units per cm          */
  var C0 = { x: 250, y: 215 };
  var INTRO = { x: 500, scale: 1.45 };        /* drawn first, centre and big  */
  /* the sizes the deck uses, in the order its rows list them */
  var SIZES = [
    { d: 7,  c: '22 cm' },
    { d: 10, c: '31.43 cm' },
    { d: 14, c: '44 cm' },
    { d: 5,  c: '15.71 cm' },
    { d: 3,  c: '9.43 cm' }
  ];
  var NEEDED = 4;                             /* distinct sizes before on     */
  var GUIDE_SECS = 1.1;                       /* one stroke of the drag guide */

  var dom = null, group = null, layerNodes = [];
  var rig = null, s = null, dia = null, hnd = null, read = null, readRows = null;
  var valuesOn = false, stopGhost = null;
  var table = null, cols = null;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figPi');
  }
  function rOf(d) { return d * KCM / 2; }
  function sizeOfD(d) {
    for (var i = 0; i < SIZES.length; i++) if (SIZES[i].d === d) return SIZES[i];
    return SIZES[0];
  }

  /* The circle, its diameter and the handle, in one rig. They are built where
     they will stay (left half); the rig's transform alone carries them in from
     the centre, so every drag reads plain figure units. */
  function buildFigure() {
    if (s) return;
    group.removeAttribute('hidden');
    rig = G.el('g', { 'class': 'pi-rig' }, group);
    s = G.circle(rig, C0, rOf(7), {});
    dia = G.line(rig, function () { return { x: s.c.x - s.r, y: s.c.y }; },
                      function () { return { x: s.c.x + s.r, y: s.c.y }; }, { cls: 'is-green' });
    s.keep({ layout: function () { dia.layout(); hnd.layout(); } });
    hnd = G.handle(rig, function () { return { x: s.c.x + s.r, y: s.c.y }; }, {});
    M.set(rig, { x: INTRO.x - C0.x, scale: INTRO.scale, svgOrigin: C0.x + ' ' + C0.y });
  }
  /* centre stage -> the left half, settling to its own size */
  function rigHome() {
    var tl = M.timeline({ willChange: rig, willChangeValue: 'transform',
                          revert: function () { M.set(rig, { clearProps: 'transform' }); } });
    tl.to(rig, { x: 0, scale: 1, svgOrigin: C0.x + ' ' + C0.y, duration: M.dur(1.0), ease: 'power3.inOut' });
    return tl;
  }

  /* ---- the readings beside the circle ---------------------------------------
     Row 1  Circumference = 22 cm
     Row 2  Diameter = 7 cm
     Row 3  Circumference ÷ Diameter
     Row 4  = 22 ÷ 7 ≈ 3.14   (born a copy of row 3; its words become values)
     Rows 3 and 4 are cut from ONE line, lblRatioIs, so they line up exactly
     and the order of the words follows the language. */
  var MARK_C = '\u0001', MARK_D = '\u0002';
  function span(cls, text) {
    var e = document.createElement('span');
    e.className = cls;
    e.textContent = text;
    return e;
  }
  function eqRow(row, withEnds) {
    var line = T('lblRatioIs', { c: MARK_C, d: MARK_D });
    var bits = line.split(new RegExp('(' + MARK_C + '|' + MARK_D + ')'));
    var firstMark = -1, lastMark = -1;
    bits.forEach(function (b, i) { if (b === MARK_C || b === MARK_D) { if (firstMark < 0) firstMark = i; lastMark = i; } });
    var parts = {};
    bits.forEach(function (b, i) {
      if (b === MARK_C) { parts.c = row.appendChild(span('pi-w', T('lblCircWord'))); parts.c.setAttribute('data-k', 'c'); return; }
      if (b === MARK_D) { parts.d = row.appendChild(span('pi-w', T('lblDiaWord'))); parts.d.setAttribute('data-k', 'd'); return; }
      var t = b.trim();
      if (!t) return;
      var end = i < firstMark || i > lastMark;
      if (end && !withEnds) return;
      var e = row.appendChild(span('pi-op' + (end ? ' is-end' : ''), t));
      if (i < firstMark) parts.pre = e;
      else if (i > lastMark) parts.post = e;
    });
    if (withEnds) parts.val = row.appendChild(span('pi-v pi-pill is-answer is-end k-orange', T('lblPi314')));
    return parts;
  }
  /* The readings sit on a panel of their own -- a moonlit plate with a
     title -- so the right half reads as one measuring card, not loose words
     on the sky. Each measure carries a small key in its part's colour (a
     ring for the edge, a bar for the diameter) and its value on a tinted
     pill; a dashed rule parts the two readings from the working. */
  var plate = null, plateTitle = null;
  function buildReadings() {
    read = document.createElement('div');
    read.className = 'pi-read';
    dom.layer.appendChild(read);
    layerNodes.push(read);
    var box = document.createElement('div');
    box.className = 'pi-read__box';
    read.appendChild(box);
    plate = document.createElement('div');
    plate.className = 'pi-read__plate';
    plate.setAttribute('aria-hidden', 'true');
    box.appendChild(plate);
    plateTitle = document.createElement('p');
    plateTitle.className = 'pi-read__title';
    plateTitle.textContent = T('lblPiReadTitle');
    box.appendChild(plateTitle);
    function row(cls) {
      var r = document.createElement('p');
      r.className = 'pi-read__row' + (cls ? ' ' + cls : '');
      r.style.margin = '0';
      box.appendChild(r);
      return r;
    }
    function named(r, key, cls, keyCls) {
      var k = r.appendChild(span('pi-key ' + keyCls, ''));
      k.setAttribute('aria-hidden', 'true');
      r.appendChild(span('pi-name', T(key)));
      return r.appendChild(span('k-val pi-pill ' + cls, ''));
    }
    readRows = { c: row(''), d: row(''), rule: row('is-rule'), calc: row('is-calc') };
    readRows.cVal = named(readRows.c, 'lblCirc', 'k-blue', 'is-ring');
    readRows.dVal = named(readRows.d, 'lblDia', 'k-green', 'is-bar');
    eqRow(readRows.rule, false);
    readRows.eq = eqRow(readRows.calc, true);
    valuesOn = false;
    paintAt(7, false);
    return read;
  }
  /* The readings for ANY diameter, not just the deck's five: d to 0.1 cm and
     C = 22/7 x d to 0.01 cm, as the deck reckons it (7 -> 22, 10 -> 31.43).
     While the circle is moving the places are fixed (7.0, 22.00) so the
     numbers roll in place instead of the line jumping as a ".0" comes and
     goes; at rest a whole number reads whole again. */
  function dOf(r) { return r * 2 / KCM; }
  function fmt(n, places, fixed) { return fixed ? n.toFixed(places) : String(parseFloat(n.toFixed(places))); }
  function paintAt(d, moving) {
    d = Math.round(d * 10) / 10;
    var c = Math.round(d * 22 / 7 * 100) / 100;
    var dTxt = fmt(d, 1, moving), cTxt = fmt(c, 2, moving);
    readRows.cVal.textContent = T('lblCm', { n: cTxt });
    readRows.dVal.textContent = T('lblCm', { n: dTxt });
    if (valuesOn) {
      readRows.eq.c.textContent = cTxt;
      readRows.eq.d.textContent = dTxt;
    }
  }
  /* the colour names, spelled for the spans */
  var READ_CSS = document.createElement('style');
  READ_CSS.textContent = '.pi-read .k-green{color:var(--pg-green)}.pi-read .k-blue{color:var(--pg-edge)}.pi-read .k-orange{color:var(--pg-orange)}';
  document.head.appendChild(READ_CSS);

  /* the plate and its title, in once the circle has settled on the left */
  function plateIn() {
    var tl = M.timeline({ willChange: [plate, plateTitle], willChangeValue: 'transform, opacity' });
    tl.fromTo(plate, { opacity: 0, scale: 0.96, transformOrigin: '50% 50%' },
      { opacity: 1, scale: 1, duration: M.dur(0.5), ease: 'power2.out' }, 0);
    tl.fromTo(plateTitle, { opacity: 0, y: -8 },
      { opacity: 1, y: 0, duration: M.dur(0.4), ease: 'power2.out' }, M.gap(0.2));
    return tl;
  }

  /* a row of the readings arriving: slid in from the circle's side */
  function rowIn(row) {
    var tl = M.timeline({ willChange: row, willChangeValue: 'transform, opacity' });
    tl.fromTo(row, { opacity: 0, x: -28 }, { opacity: 1, x: 0, duration: M.dur(0.55), ease: 'power2.out' });
    return tl;
  }

  /* ---- the build-up, a step at a time -------------------------------------- */
  /* 1. the edge lit, and the circumference beside it */
  function stepCircumference() {
    return Promise.all([
      Flow.anim(Beats.partPulse(s.ring, 2)),
      Flow.wait(350).then(function () { return Flow.anim(rowIn(readRows.c)); })
        .then(function () { return Flow.anim(Beats.glowText(readRows.cVal, 1)); })
    ]);
  }
  /* 2. the diameter drawn across, and its length beside it */
  function stepDiameter() {
    return Flow.anim(Beats.growLine(dia, 0.6)).then(function () {
      return Promise.all([
        Flow.anim(Beats.partPulse(dia, 2)),
        Flow.wait(250).then(function () { return Flow.anim(rowIn(readRows.d)); })
          .then(function () { return Flow.anim(Beats.glowText(readRows.dVal, 1)); })
      ]);
    });
  }
  /* 3. the rule: Circumference ÷ Diameter */
  function stepRule() {
    return Flow.anim(rowIn(readRows.rule));
  }
  /* 4. row 3 copied down into row 4, which then takes its "=" */
  function stepCopy() {
    var row = readRows.calc, eq = readRows.eq;
    var a = readRows.rule.querySelector('[data-k="c"]').getBoundingClientRect();
    var b = eq.c.getBoundingClientRect();
    var dx = a.left - b.left, dy = a.top - b.top;
    var ends = [eq.pre, eq.post, eq.val].filter(Boolean);
    M.set(ends, { opacity: 0 });
    M.set(row, { opacity: 1, x: dx, y: dy });
    var tl = M.timeline({ willChange: [row].concat(ends), willChangeValue: 'transform, opacity' });
    tl.to(row, { y: 0, duration: M.dur(0.75), ease: 'power2.inOut' }, M.gap(0.1));
    tl.to(row, { x: 0, duration: M.dur(0.45), ease: 'power2.inOut' }, '>' + M.gap(0.15));
    if (eq.pre) tl.fromTo(eq.pre, { opacity: 0, scale: 0.6, transformOrigin: '50% 60%' },
      { opacity: 1, scale: 1, duration: M.dur(0.35), ease: 'back.out(1.7)' }, '<' + M.gap(0.15));
    return Flow.anim(Beats.glowText(readRows.rule, 1)).then(function () { return Flow.anim(tl); });
  }
  /* 5. each word of row 4 becomes its value -- the circle's part pulsing with
     it -- and last, the answer */
  function swapToValue(word, text, cls, mark, source) {
    var row = readRows.calc;
    var kids = Array.prototype.slice.call(row.children);
    var after = kids.slice(kids.indexOf(word) + 1);
    return Promise.all([
      Flow.anim(Beats.glowText(source, 1)),
      Flow.anim(Beats.partPulse(mark, 1)),
      Flow.anim(M.to(word, { opacity: 0, scale: 0.6, transformOrigin: '50% 60%', duration: M.dur(0.24), ease: 'power2.in' }))
        .then(function () {
          return Flow.anim(M.relayout(after, function () {
            word.textContent = text;
            word.classList.add(cls);
          }, { scale: false, vars: { duration: M.dur(0.45), ease: 'power2.inOut' } }));
        })
        .then(function () { return Flow.anim(Beats.labelIn(word)); })
    ]);
  }
  function stepValues() {
    var eq = readRows.eq, size = sizeOfD(7);
    return swapToValue(eq.c, size.c.replace(' cm', ''), 'k-blue', s.ring, readRows.cVal)
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return swapToValue(eq.d, String(size.d), 'k-green', dia, readRows.dVal); })
      .then(function () { valuesOn = true; return Flow.wait(SHORT); })
      .then(function () { return Flow.anim(Beats.labelsIn([eq.post, eq.val].filter(Boolean), 0.22)); })
      .then(function () { return Flow.anim(Beats.glowText(eq.val, 2)); });
  }

  /* ---- the drag guide: a faint ring breathing out, with the hand ------------
     Timed to W.handDrag's own loop (in 0.3, wait 0.5, drag, out 0.3, rest
     0.7), so the ghost grows exactly as the hand pulls. */
  function ghostGuide() {
    if (Flow.isFast() || M.reducedMotion()) return function () {};
    var ghost = G.el('path', { 'class': 'cg__ghost', d: G.circlePath(s.c, s.r) });
    rig.insertBefore(ghost, s.g);
    var k = rOf(14) / s.r;
    var tl = M.timeline({ revert: function () { if (ghost.parentNode) ghost.parentNode.removeChild(ghost); } });
    tl.__motionEndless = true;
    tl.set(ghost, { opacity: 0, scale: 1, svgOrigin: s.c.x + ' ' + s.c.y }, 0);
    tl.to(ghost, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 0);
    tl.to(ghost, { scale: k, duration: GUIDE_SECS, ease: 'power1.inOut' }, 0.5);
    tl.to(ghost, { opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.6 + GUIDE_SECS);
    tl.to({}, { duration: 0.7 }, 0.9 + GUIDE_SECS);
    tl.repeat(-1);
    var stopped = false;
    return function () {
      if (stopped) return;
      stopped = true;
      tl.pause();
      M.to(ghost, { opacity: 0, duration: M.dur(0.2), ease: 'power2.in', overwrite: 'auto',
        onComplete: function () { tl.kill(); if (ghost.parentNode) ghost.parentNode.removeChild(ghost); } });
    };
  }

  /* ---- page 1: drag the edge ------------------------------------------------- */
  function dragEdge() {
    var live = true, press = null, seen = [7], nudged = false, stopHand = null;
    var curD = 7;
    group.classList.add('is-live');
    hnd.g.setAttribute('tabindex', '0');
    Beats.dotCall({ g: hnd.g });

    function toFig(ev) {
      var pt = dom.figure.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      var m = dom.figure.getScreenCTM();
      return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
    }
    /* The circle eases after the finger rather than jumping to it, and the
       readings are painted from the radius on every frame of that ease --
       so the numbers roll smoothly with the size, never in steps. */
    var size = { r: s.r };
    function paintFrame(moving) {
      s.set(null, size.r);
      paintAt(dOf(size.r), moving);
    }
    function easeTo(r, seconds, moving, done) {
      return M.to(size, {
        r: r, duration: M.dur(seconds), ease: 'power2.out', overwrite: true,
        onUpdate: function () { paintFrame(moving); },
        onComplete: function () { paintFrame(false); if (done) done(); }
      });
    }
    /* a size let go of: a new one if it is at least 1 cm from every size
       already tried */
    function settle(d) {
      d = Math.max(3, Math.min(14, Math.round(d * 10) / 10));
      easeTo(rOf(d), 0.3, true);
      curD = d;
      var fresh = seen.every(function (x) { return Math.abs(x - d) >= 1; });
      if (!fresh) return;
      seen.push(d);
      Beats.pop();
      if (seen.length >= NEEDED) {
        live = false;
        K.quiet(Flow.wait(700).then(function () { dom.gate.dispatchEvent(new MouseEvent('click')); }));
      } else if (seen.length === 2 && !nudged) {
        nudged = true;
        K.quiet(K.say('p2More'));
      }
    }
    function guidesOff() {
      if (stopHand) { stopHand(); stopHand = null; }
      if (stopGhost) { stopGhost(); stopGhost = null; }
    }
    function onDown(ev) {
      if (!live || press) return;
      if (ev.cancelable) ev.preventDefault();
      guidesOff();
      press = { id: ev.pointerId };
      try { hnd.hit.setPointerCapture(ev.pointerId); } catch (e) {}
      hnd.g.classList.add('is-held');
      Beats.dotStill({ g: hnd.g });
    }
    function onMove(ev) {
      if (!press || ev.pointerId !== press.id) return;
      var q = toFig(ev);
      var r = Math.max(rOf(3), Math.min(rOf(14), Math.abs(q.x - s.c.x)));
      easeTo(r, 0.18, true);
    }
    function onUp(ev) {
      if (!press || ev.pointerId !== press.id) return;
      press = null;
      hnd.g.classList.remove('is-held');
      settle(dOf(size.r));
    }
    function onKeyNudge(ev) {
      if (!live) return;
      if (ev.key === 'ArrowRight' && curD < 14) settle(Math.floor(curD) + 1);
      else if (ev.key === 'ArrowLeft' && curD > 3) settle(Math.ceil(curD) - 1);
      else return;
      guidesOff();
      ev.preventDefault();
    }
    hnd.hit.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    hnd.g.addEventListener('keydown', onKeyNudge);
    function screenAt(r) {
      var pt = dom.figure.createSVGPoint();
      pt.x = s.c.x + r; pt.y = s.c.y;
      var m = dom.figure.getScreenCTM();
      var q = m ? pt.matrixTransform(m) : pt;
      return { x: q.x, y: q.y };
    }
    stopHand = W.handDrag(function () { return screenAt(s.r); },
                          function () { return screenAt(rOf(14)); }, 54, { seconds: GUIDE_SECS });
    stopGhost = ghostGuide();

    function off() {
      live = false;
      guidesOff();
      hnd.hit.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      hnd.g.removeEventListener('keydown', onKeyNudge);
      hnd.g.setAttribute('tabindex', '-1');
      Beats.dotStill({ g: hnd.g });
      group.classList.remove('is-live');
    }
    return Flow.once(dom.gate, { auto: true }).then(function () {
      off();
      /* back to the 7 cm circle, the numbers rolling back with it */
      return Flow.anim(easeTo(rOf(7), 0.6, true));
    }, function (err) { off(); throw err; });
  }

  function pagePlay() {
    /* the circumference section's picture and card make way first */
    return K.wipeBoard()
      .then(function () {
        /* the circle drawn in the middle of the board, a little big... */
        buildFigure();
        buildReadings();
        return Promise.all([K.say('p1Ask'), Flow.anim(Beats.drawCircle(s, { time: 1.2 }))]);
      })
      /* ...then it glides to the left half, the right half kept for the words */
      .then(function () { return Promise.all([Flow.anim(rigHome()), Flow.wait(450).then(function () { return Flow.anim(plateIn()); })]); })
      .then(function () { M.set(rig, { clearProps: 'transform' }); return Flow.wait(SHORT); })
      .then(stepCircumference)
      .then(function () { return Flow.wait(SHORT); })
      .then(stepDiameter)
      .then(function () { return Flow.wait(SHORT); })
      .then(stepRule)
      .then(function () { return Flow.wait(BEAT); })
      .then(stepCopy)
      .then(function () { return Flow.wait(SHORT); })
      .then(stepValues)
      .then(function () { return Flow.wait(BEAT); })
      /* now the learner's turn: the handle on the edge, and the guide */
      .then(function () {
        M.set(hnd.g, { opacity: 0 });
        return Flow.anim(Beats.fadeIn(hnd.g, 0.35));
      })
      .then(function () { return Promise.all([K.say('p2Drag'), dragEdge()]); })
      .then(function () { return K.autoTurn(500); });
  }

  /* ---- page 2: the table ------------------------------------------------------
     Built empty: the frame and its three headings first, each heading lit as
     the bird names it. Then ONE row at a time, a band sliding down to it:
     the circumference, the diameter, then "22 ÷ 7" worked out to "≈ 3.14".
     The first row is talked through; the rest follow on their own. Only
     when every row is in does the bird ask what stayed the same. */
  var tds = null, band = null;
  function buildTable() {
    table = document.createElement('div');
    table.className = 'ptable';
    dom.layer.appendChild(table);
    layerNodes.push(table);
    band = document.createElement('span');
    band.className = 'ptable__band';
    band.setAttribute('aria-hidden', 'true');
    table.appendChild(band);
    var heads = ['thC', 'thD', 'thR'];
    tds = SIZES.map(function () { return []; });
    cols = heads.map(function (hk, ci) {
      var col = document.createElement('button');
      col.type = 'button';
      col.className = 'ptable__col';
      col.setAttribute('aria-label', T('a11yColumn'));
      var th = document.createElement('span');
      th.className = 'ptable__th';
      th.textContent = T(hk);
      col.appendChild(th);
      SIZES.forEach(function (z, ri) {
        var td = document.createElement('span');
        td.className = 'ptable__td' + (ci === 2 ? ' is-ratio' : '');
        td.textContent = ci === 0 ? z.c : ci === 1 ? T('lblCm', { n: z.d }) : T('lblRatioCell', { c: z.c.replace(' cm', ''), d: z.d });
        col.appendChild(td);
        tds[ri].push(td);
      });
      table.appendChild(col);
      return col;
    });
  }
  function heading(i) { return cols[i].querySelector('.ptable__th'); }
  /* the band behind row ri, slid there (or set there, the first time) */
  function bandTo(ri) {
    var td = tds[ri][0];
    var y = td.offsetTop, h = td.offsetHeight;
    var first = !band.style.height;
    band.style.height = h + 'px';
    if (first) {
      M.set(band, { y: y, opacity: 0 });
      return Flow.anim(M.to(band, { opacity: 1, duration: M.dur(0.3), ease: 'power2.out' }));
    }
    return Flow.anim(M.to(band, { y: y, duration: M.dur(0.45), ease: 'power2.inOut' }));
  }
  function cellIn(td) { return Flow.anim(Beats.labelIn(td)); }
  /* "22 ÷ 7" shown, then worked out: it turns into "≈ 3.14" */
  function ratioIn(td, hold) {
    return cellIn(td)
      .then(function () { return Flow.wait(hold); })
      .then(function () {
        td.classList.add('is-done-calc');
        return Flow.anim(Beats.swapWord(td, T('lblApprox314')));
      });
  }
  /* one of the other rows, unnarrated */
  function rowAlone(ri) {
    var row = tds[ri];
    return bandTo(ri)
      .then(function () { return cellIn(row[0]); })
      .then(function () { return Flow.wait(180); })
      .then(function () { return cellIn(row[1]); })
      .then(function () { return Flow.wait(220); })
      .then(function () { return ratioIn(row[2], 520); })
      .then(function () { return Flow.wait(380); });
  }
  function pageTable() {
    return Promise.all([
        Flow.anim(Beats.clearFigure([group])),
        Flow.anim(Beats.fadeTo(read, 0, 0.35)),
        Flow.anim(K.collapseHeader(false))
      ])
      .then(function () {
        group.setAttribute('hidden', '');
        group.textContent = '';
        rig = null; s = null; dia = null; hnd = null;
        if (read && read.parentNode) read.parentNode.removeChild(read);
        layerNodes = layerNodes.filter(function (n) { return n !== read; });
        read = null;
        M.set(group, { clearProps: 'opacity' });
        buildTable();
        var heads = [0, 1, 2].map(heading);
        M.set(heads, { opacity: 0 });
        /* 1. what this is: an empty table for all our circles */
        return Promise.all([
          K.say('p3Table'),
          Flow.anim(Beats.cardIn(table))
        ]);
      })
      /* 2. what each column holds, each heading lit as it is named */
      .then(function () {
        function lit(i) {
          return Flow.anim(Beats.labelIn(heading(i)))
            .then(function () { return Flow.anim(Beats.glowText(heading(i), 1)); });
        }
        return Promise.all([
          K.say('p3Cols'),
          K.onPhrase('p3Cols', T('p3ColsC'), function () { return lit(0); }),
          K.onPhrase('p3Cols', T('p3ColsD'), function () { return lit(1); }),
          K.onPhrase('p3Cols', T('p3ColsDiv'), function () { return lit(2); })
        ]);
      })
      .then(function () { return Flow.wait(SHORT); })
      /* 3. the first circle, talked through */
      .then(function () { return bandTo(0); })
      .then(function () {
        var row = tds[0];
        return Promise.all([
          K.say('p3Row1'),
          K.onPhrase('p3Row1', T('p3Row1CueC'), function () { return cellIn(row[0]); }),
          K.onPhrase('p3Row1', T('p3Row1CueD'), function () { return cellIn(row[1]); })
        ]);
      })
      .then(function () {
        var row = tds[0];
        return Promise.all([
          K.say('p3Row1Div'),
          cellIn(row[2]),
          K.onPhrase('p3Row1Div', T('p3Row1About'), function () {
            row[2].classList.add('is-done-calc');
            return Flow.anim(Beats.swapWord(row[2], T('lblApprox314')));
          })
        ]);
      })
      .then(function () { return Flow.wait(BEAT); })
      /* 4. the other circles, a row at a time */
      .then(function () { return K.say('p3Rest'); })
      .then(function () {
        var chain = Promise.resolve();
        for (var ri = 1; ri < SIZES.length; ri++) {
          (function (i) { chain = chain.then(function () { return rowAlone(i); }); })(ri);
        }
        return chain;
      })
      .then(function () { return Flow.anim(Beats.fadeTo(band, 0, 0.3)); })
      /* 5. look: these two columns keep changing... */
      .then(function () {
        cols[0].classList.add('is-hint');
        cols[1].classList.add('is-hint');
        return K.say('p3Observe');
      })
      .then(function () {
        cols[0].classList.remove('is-hint');
        cols[1].classList.remove('is-hint');
        return K.say('p3Notice');
      })
      /* ...so which one did not? */
      .then(function () {
        table.classList.add('is-live');
        return K.tapOn(cols, {
          answer: 2,
          onWrong: function (i) {
            return K.say(i === 0 ? 'p3WrongC' : 'p3WrongD', 'confused');
          }
        });
      })
      .then(function () {
        table.classList.remove('is-live');
        cols[0].classList.add('is-faded');
        cols[1].classList.add('is-faded');
        var answers = tds.map(function (row) { return row[2]; });
        return Promise.all([
          K.say('p3Same', 'happy'),
          Flow.anim(Beats.glowText(answers, 1)),
          Flow.anim(M.fromTo(answers, { scale: 1 }, { scale: 1.12, duration: M.dur(0.22), ease: 'power2.out',
            yoyo: true, repeat: 1, stagger: M.gap(0.15), transformOrigin: 'center center' }))
        ]);
      })
      .then(function () { return K.say('p4Fixed'); })
      .then(function () { return K.autoTurn(900); });
  }

  /* ---- page 3: pi -------------------------------------------------------------- */
  /* Either side of the big π, the idea in pictures (figure units):
       left   a small circle whose edge, laid out straight, holds three of
              its diameters and a little bit more;
       right  "Every circle": three circles, small to big, each ≈ 3.14. */
  var BIT = { c: { x: 190, y: 128 }, r: 40, y: 214 };
  var EVERY = [{ x: 712, r: 22 }, { x: 792, r: 32 }, { x: 894, r: 44 }];
  var EVERY_FOOT = 172;
  function threeAndABit() {
    var g = G.el('g', { 'class': 'pi-bit' }, group);
    var d = BIT.r * 2, L = Math.PI * d, x0 = BIT.c.x - L / 2, y = BIT.y;
    var c = G.circle(g, BIT.c, BIT.r, {});
    var cd = G.line(g, { x: BIT.c.x - BIT.r, y: BIT.c.y }, { x: BIT.c.x + BIT.r, y: BIT.c.y }, { cls: 'is-green' });
    var tape = G.line(g, { x: x0, y: y }, { x: x0 + L, y: y }, {});
    var segs = [0, 1, 2].map(function (i) {
      return G.line(g, { x: x0 + i * d + 3, y: y }, { x: x0 + (i + 1) * d - 3, y: y }, { cls: 'is-green' });
    });
    var bit = G.line(g, { x: x0 + 3 * d + 3, y: y }, { x: x0 + L, y: y }, { cls: 'is-orange' });
    var nums = [0, 1, 2].map(function (i) {
      return G.label(g, String(i + 1), { cls: 'is-green is-small', at: { x: x0 + (i + 0.5) * d, y: y + 26 } });
    });
    var note = G.label(g, T('lblPi3Bit'), { cls: 'is-small', at: { x: BIT.c.x, y: y + 66 } });
    var chain = Flow.anim(Beats.drawCircle(c, { time: 0.8 }))
      .then(function () { return Flow.anim(Beats.growLine(cd, 0.35)); })
      .then(function () { return Flow.anim(Beats.growLine(tape, 0.7, 'power2.inOut')); });
    segs.forEach(function (sg, i) {
      chain = chain.then(function () {
        Beats.pop();
        return Promise.all([Flow.anim(Beats.growLine(sg, 0.32)), Flow.anim(Beats.labelIn(nums[i]))]);
      });
    });
    return chain
      .then(function () { return Flow.anim(Beats.growLine(bit, 0.25)); })
      .then(function () { return Promise.all([Flow.anim(Beats.partPulse(bit, 2)), Flow.anim(Beats.labelIn(note))]); });
  }
  function everyCircle() {
    var g = G.el('g', { 'class': 'pi-every' }, group);
    var title = G.label(g, T('lblPiEvery'), { cls: 'is-small is-blue', at: { x: 803, y: 52 } });
    var items = EVERY.map(function (e) {
      var c = { x: e.x, y: EVERY_FOOT - e.r };
      var s1 = G.circle(g, c, e.r, {});
      var dd = G.line(g, { x: c.x - e.r, y: c.y }, { x: c.x + e.r, y: c.y }, { cls: 'is-green' });
      var v = G.label(g, T('lblApprox314'), { cls: 'is-orange is-small', at: { x: c.x, y: EVERY_FOOT + 26 } });
      return { s: s1, d: dd, v: v };
    });
    var chain = Flow.anim(Beats.labelIn(title));
    items.forEach(function (it) {
      chain = chain.then(function () {
        return Promise.all([
          Flow.anim(Beats.showCircle(it.s, { time: 0.35 })),
          Flow.wait(150).then(function () { return Flow.anim(Beats.growLine(it.d, 0.3)); })
            .then(function () { return Flow.anim(Beats.labelIn(it.v)); })
        ]);
      });
    });
    return chain;
  }
  function pagePi() {
    var pi = null, said = null, rule = null, halo = null;
    return Flow.anim(Beats.cardOut([table]))
      .then(function () {
        if (table && table.parentNode) table.parentNode.removeChild(table);
        layerNodes = layerNodes.filter(function (n) { return n !== table; });
        table = null;
        group.removeAttribute('hidden');
        /* a soft medallion behind the π */
        halo = G.el('circle', { 'class': 'cg__pi-halo', cx: 500, cy: 182, r: 88 }, group);
        pi = G.el('text', { 'class': 'cg__pi', x: 500, y: 225 }, group);
        pi.textContent = T('lblPi');
        said = W.caption(dom.layer, T('lblPiSaid'), { cls: '', left: 50, top: 62, centre: true });
        rule = buildRule();
        layerNodes.push(said, rule.el);
        var acted = K.onPhrase('p5Pi', 'pi', function () {
          return Promise.all([
            Flow.anim(M.fromTo(halo, { opacity: 0, scale: 0.6, svgOrigin: '500 182' },
              { opacity: 1, scale: 1, duration: M.dur(0.7), ease: 'power2.out' })),
            Flow.anim(M.fromTo(pi, { opacity: 0, scale: 0.4, svgOrigin: '500 190' },
              { opacity: 1, scale: 1, duration: M.dur(0.6), ease: 'back.out(1.5)' }))
          ])
            .then(function () { return Flow.anim(Beats.ruleIn(said)); });
        });
        return Promise.all([K.say('p5Pi'), acted]);
      })
      .then(function () { return Flow.wait(SHORT); })
      /* the empty sides fill with the idea: 3 diameters and a bit; and the
         same for every circle */
      .then(function () { return Promise.all([threeAndABit(), Flow.wait(400).then(everyCircle)]); })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return writeRule(rule, pi); })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); });
  }

  /* The rule under the π, built a piece at a time:
       Circumference  ÷  Diameter  =  [π flies down]  ≈ 3.14  or 22⁄7
     Every piece is laid out from the start (invisible), so the line never
     shifts as it fills; the pieces come from lblPiRuleSteps, and the one
     that is the π is the one the big π is carried into. */
  function buildRule() {
    var rule = W.card(dom.layer, { cls: 'card--line card--bare', left: 50, top: 76, centre: true });
    var row = rule.row('');
    row.el.classList.add('pi-rule');
    var steps = T('lblPiRuleSteps');
    if (!Array.isArray(steps)) steps = [String(steps)];
    row.el.setAttribute('aria-label', steps.join(' '));
    rule.pieces = steps.map(function (text, i) {
      if (i) row.el.appendChild(document.createTextNode(' '));
      var sp = document.createElement('span');
      sp.className = 'pi-rule__bit' + (text === T('lblPi') ? ' k-orange is-pi' : '');
      sp.innerHTML = W.html(text);
      row.el.appendChild(sp);
      return sp;
    });
    M.set(rule.pieces, { opacity: 0 });
    M.set([rule.el, row.el], { opacity: 1 });
    return rule;
  }
  /* a copy of the big π carried from the middle of the board into its
     place in the line, shrinking as it goes, and set down there */
  function flyPi(bigPi, slot) {
    var from = bigPi.getBoundingClientRect();
    var to = slot.getBoundingClientRect();
    var host = dom.layer.getBoundingClientRect();
    var fly = document.createElement('span');
    fly.className = 'pi-fly';
    fly.textContent = slot.textContent;
    fly.setAttribute('aria-hidden', 'true');
    fly.style.left = (to.left - host.left) + 'px';
    fly.style.top = (to.top - host.top) + 'px';
    fly.style.width = to.width + 'px';
    fly.style.height = to.height + 'px';
    fly.style.fontSize = getComputedStyle(slot).fontSize;
    dom.layer.appendChild(fly);
    var dx = (from.left + from.width / 2) - (to.left + to.width / 2);
    var dy = (from.top + from.height / 2) - (to.top + to.height / 2);
    var k = Math.max(1, from.height / Math.max(1, to.height));
    var secs = 1.0;
    var tl = M.timeline({
      willChange: fly, willChangeValue: 'transform, opacity',
      revert: function () { if (fly.parentNode) fly.parentNode.removeChild(fly); }
    });
    /* the big one breathes once, as if picked up */
    tl.to(bigPi, { scale: 1.12, svgOrigin: '500 175', duration: M.dur(0.25), ease: 'power2.out' }, 0)
      .to(bigPi, { scale: 1, svgOrigin: '500 175', duration: M.dur(0.35), ease: 'power2.inOut' }, M.gap(0.25));
    tl.set(fly, { x: dx, y: dy, scale: k, opacity: 0, transformOrigin: '50% 50%' }, M.gap(0.2));
    tl.to(fly, { opacity: 1, duration: M.dur(0.15), ease: 'power1.out' }, M.gap(0.2));
    /* x and y on different eases: the copy travels on a gentle curve */
    tl.to(fly, { x: 0, duration: M.dur(secs), ease: 'power1.inOut' }, M.gap(0.3));
    tl.to(fly, { y: 0, scale: 1, duration: M.dur(secs), ease: 'power2.in' }, M.gap(0.3));
    tl.set(slot, { opacity: 1 }, M.gap(0.3 + secs));
    tl.set(fly, { opacity: 0 }, M.gap(0.3 + secs));
    tl.call(Beats.pop, null, M.gap(0.3 + secs));
    tl.fromTo(slot, { scale: 1.35, transformOrigin: '50% 55%' },
      { scale: 1, duration: M.dur(0.4), ease: 'back.out(2)' }, M.gap(0.3 + secs));
    return Flow.anim(tl);
  }
  function writeRule(rule, bigPi) {
    var chain = Promise.resolve();
    rule.pieces.forEach(function (sp, i) {
      chain = chain.then(function () {
        if (i) return Flow.wait(sp.classList.contains('is-pi') ? 200 : 260);
      }).then(function () {
        if (sp.classList.contains('is-pi')) return flyPi(bigPi, sp);
        return Flow.anim(Beats.labelIn(sp));
      });
    });
    return chain;
  }

  function scenePi() {
    return pagePlay().then(pageTable).then(pagePi);
  }

  function parts() { return [group]; }
  function wipe() {
    var nodes = layerNodes.slice();
    return nodes.length ? [Flow.anim(Beats.cardOut(nodes))] : [];
  }
  function reset() {
    group.setAttribute('hidden', '');
    group.classList.remove('is-live');
    if (stopGhost) { stopGhost(); stopGhost = null; }
    group.textContent = '';
    layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    layerNodes = [];
    rig = null; s = null; dia = null; hnd = null; read = null; readRows = null; table = null; cols = null;
    plate = null; plateTitle = null;
    tds = null; band = null;
    valuesOn = false;
  }
  function stage() {
    var prev = document.getElementById('figRound');
    if (prev) { prev.setAttribute('hidden', ''); prev.textContent = ''; }
  }

  Pages.addSection({
    name: 'Pi',
    scenes: [{ name: 'The fixed value', play: scenePi }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
