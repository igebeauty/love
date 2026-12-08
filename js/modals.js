window.SUNSIGNS = window.SUNSIGNS || {};

(function () {
  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function closest(target, selector) {
    if (!target) return null;
    if (typeof target.closest === 'function') return target.closest(selector);
    if (target.parentElement && typeof target.parentElement.closest === 'function') {
      return target.parentElement.closest(selector);
    }
    return null;
  }

  var ICON_X =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  var ICON_GLOBE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>';
  var ICON_CHECK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

  window.SUNSIGNS.renderSettingsModal = function (root, state, actions) {
    var S = window.SUNSIGNS;
    var ui = S.getUI(state.lang);

    var backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'settings-title');

    var langButtonsHtml = S.LANGUAGES.map(function (opt) {
      var active = opt.code === state.lang;
      return (
        '<button type="button" class="lang-btn' +
        (active ? ' active' : '') +
        '" data-lang="' +
        esc(opt.code) +
        '">' +
        '<span>' +
        esc(opt.nativeName) +
        '</span>' +
        (active ? ICON_CHECK : '') +
        '</button>'
      );
    }).join('');

    backdrop.innerHTML =
      '<div class="modal-panel">' +
      '<div class="modal-header">' +
      '<h2 id="settings-title" class="modal-title">' +
      esc(ui.settingsTitle) +
      '</h2>' +
      '<button type="button" class="modal-close-btn" data-close aria-label="' +
      esc(ui.closeButton) +
      '">' +
      ICON_X +
      '</button>' +
      '</div>' +
      '<div class="modal-body">' +
      '<div>' +
      '<div class="modal-section-label">' +
      ICON_GLOBE +
      '<span>' +
      esc(ui.languageLabel) +
      '</span></div>' +
      '<div class="lang-grid">' +
      langButtonsHtml +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="modal-close-pill" data-close>' +
      esc(ui.closeButton) +
      '</button>' +
      '</div>' +
      '</div>';

    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop || closest(e.target, '[data-close]')) {
        actions.closeModal();
        return;
      }
      var langBtn = closest(e.target, '[data-lang]');
      if (langBtn) {
        actions.changeLang(langBtn.getAttribute('data-lang'));
      }
    });

    root.appendChild(backdrop);
  };

  window.SUNSIGNS.renderHelpModal = function (root, state, actions) {
    var S = window.SUNSIGNS;
    var ui = S.getUI(state.lang);

    var backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop help-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'help-grid-title');

    var monthOptionsHtml = ui.monthsLong
      .map(function (m, idx) {
        return '<option value="' + (idx + 1) + '">' + esc(m) + '</option>';
      })
      .join('');

    var dayOptionsHtml = '';
    for (var d = 1; d <= 31; d++) {
      dayOptionsHtml += '<option value="' + d + '">' + d + '</option>';
    }

    var cardsHtml = S.SIGN_ORDER.map(function (signId) {
      var def = S.SIGNS[signId];
      var copy = S.getSignCopy(state.lang, signId);
      var range = S.formatDateRange(state.lang, def.birthStart, def.birthEnd, true);
      return (
        '<button type="button" class="help-sign-btn" data-sign="' +
        esc(signId) +
        '">' +
        '<img src="' +
        esc(def.icon) +
        '" alt="' +
        esc(copy.name) +
        '" />' +
        '<span class="help-sign-name">' +
        esc(copy.name) +
        '</span>' +
        '<span class="help-sign-dates tabular-nums">' +
        esc(range) +
        '</span>' +
        '</button>'
      );
    }).join('');

    backdrop.innerHTML =
      '<button type="button" class="help-close-fixed" data-close aria-label="' +
      esc(ui.closeButton) +
      '">' +
      ICON_X +
      '</button>' +
      '<div class="help-content">' +
      '<h2 id="help-grid-title" class="help-title">' +
      esc(ui.helpTitle) +
      '</h2>' +
      '<p class="help-subtitle">' +
      esc(ui.helpSubtitle) +
      '</p>' +
      '<form class="birthday-finder" data-birthday-form>' +
      '<label class="birthday-prompt" for="birth-month">' +
      esc(ui.birthdayPrompt) +
      '</label>' +
      '<div class="birthday-controls">' +
      '<select id="birth-month" class="birthday-select" aria-label="Birth month">' +
      monthOptionsHtml +
      '</select>' +
      '<select id="birth-day" class="birthday-select" aria-label="Birth day">' +
      dayOptionsHtml +
      '</select>' +
      '<button type="submit" class="birthday-submit-btn">' +
      esc(ui.findMySignBtn) +
      '</button>' +
      '</div>' +
      '<div class="birthday-result hidden" data-birthday-result></div>' +
      '</form>' +
      '<div class="help-grid">' +
      cardsHtml +
      '</div>' +
      '</div>';

    var form = backdrop.querySelector('[data-birthday-form]');
    var resultEl = backdrop.querySelector('[data-birthday-result]');

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var monthVal = parseInt(backdrop.querySelector('#birth-month').value, 10) || 1;
        var dayVal = parseInt(backdrop.querySelector('#birth-day').value, 10) || 1;
        var foundId = S.getSignByBirthday(monthVal, dayVal);
        var foundDef = S.SIGNS[foundId];
        var foundCopy = S.getSignCopy(state.lang, foundId);

        var cards = backdrop.querySelectorAll('.help-sign-btn');
        for (var i = 0; i < cards.length; i++) {
          cards[i].classList.toggle('highlighted', cards[i].getAttribute('data-sign') === foundId);
        }

        if (resultEl) {
          resultEl.classList.remove('hidden');
          resultEl.innerHTML =
            '<button type="button" class="birthday-found-btn" data-sign="' +
            esc(foundId) +
            '">' +
            '<img src="' +
            esc(foundDef.icon) +
            '" alt="" />' +
            '<span>' +
            esc(ui.birthdayFound.replace('{sign}', foundCopy.name)) +
            ' \u2192</span>' +
            '</button>';
        }
      });
    }

    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop || closest(e.target, '[data-close]')) {
        actions.closeModal();
        return;
      }
      var signBtn = closest(e.target, '[data-sign]');
      if (signBtn) {
        actions.selectFromHelp(signBtn.getAttribute('data-sign'));
      }
    });

    root.appendChild(backdrop);
  };
})();
