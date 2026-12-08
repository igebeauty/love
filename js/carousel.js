window.SUNSIGNS = window.SUNSIGNS || {};

window.SUNSIGNS.createCarousel = function (container, options) {
  var S = window.SUNSIGNS;
  var SIGN_ORDER = S.SIGN_ORDER;
  var SIGNS = S.SIGNS;
  var STEP_DEG = 360 / SIGN_ORDER.length; // 30deg

  var lang = options.lang || 'en';
  var selectedSign = options.selectedSign || 'aries';
  var onSelectSign = options.onSelectSign || function () {};
  var onOpenSign = options.onOpenSign || function () {};

  function normalizeIndex(angle) {
    var raw = Math.round(-angle / STEP_DEG);
    return ((raw % SIGN_ORDER.length) + SIGN_ORDER.length) % SIGN_ORDER.length;
  }

  var initialIndex = Math.max(0, SIGN_ORDER.indexOf(selectedSign));
  var renderAngle = -initialIndex * STEP_DEG;
  var targetAngle = renderAngle;
  var activeIndex = initialIndex;

  var isDragging = false;
  var dragMoved = false;
  var pointerStartY = 0;
  var lastY = 0;
  var lastTime = 0;
  var velocity = 0;
  var wheelAccum = 0;
  var lastWheelStep = 0;
  var rafId = 0;
  var destroyed = false;

  // Build static DOM once
  container.innerHTML = '';

  var wrapper = document.createElement('div');
  wrapper.className = 'carousel-wrapper';

  var stageContainer = document.createElement('div');
  stageContainer.className = 'carousel-stage-container';

  var upBtn = document.createElement('button');
  upBtn.type = 'button';
  upBtn.className = 'carousel-arrow-btn';
  upBtn.setAttribute('data-arrow', 'up');
  upBtn.setAttribute('aria-label', 'Previous zodiac sign');
  upBtn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>';

  var stage = document.createElement('div');
  stage.className = 'carousel-stage';

  var wheel = document.createElement('div');
  wheel.className = 'carousel-wheel';

  var faceItems = [];

  for (var i = 0; i < SIGN_ORDER.length; i++) {
    (function (idx) {
      var signId = SIGN_ORDER[idx];
      var def = SIGNS[signId];

      var face = document.createElement('div');
      face.className = 'carousel-face';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'carousel-face-btn';

      var img = document.createElement('img');
      img.src = def.icon;
      img.alt = signId;
      img.draggable = false;

      btn.appendChild(img);
      face.appendChild(btn);
      wheel.appendChild(face);

      btn.addEventListener('click', function () {
        if (dragMoved) return;
        if (idx === activeIndex) {
          onOpenSign(SIGN_ORDER[idx]);
          return;
        }
        var diff = idx - activeIndex;
        if (diff > SIGN_ORDER.length / 2) diff -= SIGN_ORDER.length;
        if (diff < -SIGN_ORDER.length / 2) diff += SIGN_ORDER.length;
        stepBy(-diff);
      });

      faceItems.push({ idx: idx, signId: signId, face: face, btn: btn, img: img });
    })(i);
  }

  stage.appendChild(wheel);

  var downBtn = document.createElement('button');
  downBtn.type = 'button';
  downBtn.className = 'carousel-arrow-btn';
  downBtn.setAttribute('data-arrow', 'down');
  downBtn.setAttribute('aria-label', 'Next zodiac sign');
  downBtn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';

  stageContainer.appendChild(upBtn);
  stageContainer.appendChild(stage);
  stageContainer.appendChild(downBtn);

  // Readout & CTA
  var readout = document.createElement('div');
  readout.className = 'carousel-readout';

  var nameEl = document.createElement('h2');
  nameEl.className = 'carousel-sign-name';

  var metaEl = document.createElement('div');
  metaEl.className = 'carousel-meta tabular-nums';

  var ctaBtn = document.createElement('button');
  ctaBtn.type = 'button';
  ctaBtn.className = 'explore-cta-btn';
  var ctaLabel = document.createElement('span');
  ctaBtn.appendChild(ctaLabel);
  ctaBtn.insertAdjacentHTML(
    'beforeend',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
  );

  ctaBtn.addEventListener('click', function () {
    onOpenSign(SIGN_ORDER[activeIndex]);
  });

  readout.appendChild(nameEl);
  readout.appendChild(metaEl);
  readout.appendChild(ctaBtn);

  wrapper.appendChild(stageContainer);
  wrapper.appendChild(readout);
  container.appendChild(wrapper);

  function updateReadout() {
    var ui = S.getUI(lang);
    var activeSign = SIGN_ORDER[activeIndex];
    var def = SIGNS[activeSign];
    var copy = S.getSignCopy(lang, activeSign);
    var birthRange = S.formatDateRange(lang, def.birthStart, def.birthEnd, true);

    nameEl.textContent = copy.name;
    metaEl.innerHTML =
      '<span>' +
      escapeHtml(birthRange) +
      '</span><span aria-hidden="true">\u00b7</span><span>' +
      escapeHtml(ui.elements[def.element]) +
      '</span><span aria-hidden="true">\u00b7</span><span>' +
      escapeHtml(copy.planet) +
      '</span>';
    ctaLabel.textContent = ui.exploreSign.replace('{sign}', copy.name);

    for (var j = 0; j < faceItems.length; j++) {
      var item = faceItems[j];
      var itemCopy = S.getSignCopy(lang, item.signId);
      var itemDef = SIGNS[item.signId];
      var itemRange = S.formatDateRange(lang, itemDef.birthStart, itemDef.birthEnd, true);
      item.img.alt = itemCopy.name;
      item.btn.setAttribute('aria-label', itemCopy.name + ' (' + itemRange + ')');
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function applyTransforms() {
    wheel.style.transform = 'rotateX(' + renderAngle + 'deg)';
    for (var j = 0; j < faceItems.length; j++) {
      var item = faceItems[j];
      var faceAngle = item.idx * STEP_DEG;
      var rel = ((((faceAngle + renderAngle) % 360) + 540) % 360) - 180;
      var absRel = Math.abs(rel);
      var isCentered = absRel < STEP_DEG * 0.5;
      var opacity = Math.max(0.08, 1 - absRel / 115);
      var scale = isCentered ? 1.12 : Math.max(0.58, 0.92 - absRel / 220);

      item.face.style.transform = 'rotateX(' + faceAngle + 'deg) translateZ(124px)';
      item.face.style.zIndex = isCentered
        ? '30'
        : String(Math.max(1, Math.round(20 - absRel / 10)));
      item.btn.tabIndex = isCentered ? 0 : -1;
      item.btn.style.pointerEvents = absRel < 85 ? 'auto' : 'none';
      item.btn.style.opacity = String(opacity);
      item.btn.style.transform = 'scale(' + scale + ')';
      item.btn.style.filter = isCentered
        ? 'grayscale(0) drop-shadow(0 6px 18px rgba(255,255,255,0.22))'
        : 'grayscale(0.55)';
    }
  }

  function stepBy(deltaSteps) {
    var snapped = Math.round(targetAngle / STEP_DEG) * STEP_DEG;
    targetAngle = snapped + deltaSteps * STEP_DEG;
    var nextIdx = normalizeIndex(targetAngle);
    if (nextIdx !== activeIndex) {
      activeIndex = nextIdx;
      onSelectSign(SIGN_ORDER[nextIdx]);
      updateReadout();
    }
  }

  upBtn.addEventListener('click', function () {
    stepBy(1);
  });
  downBtn.addEventListener('click', function () {
    stepBy(-1);
  });

  stageContainer.addEventListener(
    'wheel',
    function (e) {
      e.preventDefault();
      var now = performance.now();
      wheelAccum += e.deltaY;
      if (Math.abs(wheelAccum) >= 28 && now - lastWheelStep > 75) {
        var dir = wheelAccum > 0 ? -1 : 1;
        wheelAccum = 0;
        lastWheelStep = now;
        stepBy(dir);
      }
    },
    { passive: false }
  );

  stage.addEventListener('pointerdown', function (e) {
    if (e.target && e.target.closest && e.target.closest('button[data-arrow]')) return;
    isDragging = true;
    dragMoved = false;
    pointerStartY = e.clientY;
    lastY = e.clientY;
    lastTime = performance.now();
    velocity = 0;
  });

  stage.addEventListener('pointermove', function (e) {
    if (!isDragging) return;
    var now = performance.now();
    var totalMoved = Math.abs(e.clientY - pointerStartY);
    if (!dragMoved) {
      if (totalMoved <= 6) return;
      dragMoved = true;
      lastY = e.clientY;
      lastTime = now;
      try {
        stage.setPointerCapture(e.pointerId);
      } catch (err) {
        // ignore
      }
      return;
    }

    var dy = e.clientY - lastY;
    var dt = Math.max(8, now - lastTime);
    var dAngle = dy * 0.42;
    renderAngle += dAngle;
    targetAngle = renderAngle;
    velocity = dAngle / dt;
    lastY = e.clientY;
    lastTime = now;
    applyTransforms();

    var idx = normalizeIndex(renderAngle);
    if (idx !== activeIndex) {
      activeIndex = idx;
      onSelectSign(SIGN_ORDER[idx]);
      updateReadout();
    }
  });

  function finishDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    try {
      stage.releasePointerCapture(e.pointerId);
    } catch (err) {
      // ignore
    }
    if (dragMoved) {
      var momentum = Math.max(-90, Math.min(90, velocity * 140));
      var projected = renderAngle + momentum;
      var snapped = Math.round(projected / STEP_DEG) * STEP_DEG;
      targetAngle = snapped;
      var idx = normalizeIndex(snapped);
      if (idx !== activeIndex) {
        activeIndex = idx;
        onSelectSign(SIGN_ORDER[idx]);
        updateReadout();
      }
      setTimeout(function () {
        dragMoved = false;
      }, 0);
    }
  }

  stage.addEventListener('pointerup', finishDrag);
  stage.addEventListener('pointercancel', finishDrag);

  function onKeyDown(e) {
    if (destroyed) return;
    var modalOpen = document.querySelector('.modal-backdrop:not(.hidden)');
    if (modalOpen) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === 'Enter') {
      var tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag !== 'BUTTON' && tag !== 'A') {
        onOpenSign(SIGN_ORDER[activeIndex]);
      }
    }
  }

  window.addEventListener('keydown', onKeyDown);

  function tick() {
    if (destroyed) return;
    if (!isDragging) {
      var diff = targetAngle - renderAngle;
      if (Math.abs(diff) > 0.04) {
        renderAngle += diff * 0.16;
        applyTransforms();
      } else if (diff !== 0) {
        renderAngle = targetAngle;
        applyTransforms();
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  updateReadout();
  applyTransforms();
  rafId = requestAnimationFrame(tick);

  return {
    setLang: function (nextLang) {
      lang = nextLang;
      updateReadout();
    },
    setSelectedSign: function (sign) {
      var idx = SIGN_ORDER.indexOf(sign);
      if (idx !== -1 && idx !== activeIndex && !isDragging) {
        var baseTarget = -idx * STEP_DEG;
        var k = Math.round((renderAngle - baseTarget) / 360);
        targetAngle = baseTarget + k * 360;
        activeIndex = idx;
        updateReadout();
      }
    },
    destroy: function () {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    },
  };
};
