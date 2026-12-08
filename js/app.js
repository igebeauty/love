(function () {
  var ICON_SETTINGS =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
  var ICON_HELP =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>';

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

  function start() {
    var S = window.SUNSIGNS;
    if (!S || !S.LANGUAGES || !S.SIGN_ORDER || !S.SIGNS || !S.getUI) {
      return;
    }

    var validLangs = {};
    for (var i = 0; i < S.LANGUAGES.length; i++) {
      validLangs[S.LANGUAGES[i].code] = true;
    }

    function detectInitialLang() {
      try {
        var saved = localStorage.getItem('sunsigns_lang');
        if (saved && validLangs[saved]) return saved;
      } catch (e) {
        // ignore
      }
      var nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
      return validLangs[nav] ? nav : 'en';
    }

    function parseRouteFromUrl() {
      var params = new URLSearchParams(window.location.search || '');
      var view = params.get('view');
      var signParam = (params.get('sign') || '').toLowerCase();
      var partnerParam = (params.get('partner') || '').toLowerCase();
      var validSign = S.SIGN_ORDER.indexOf(signParam) !== -1 ? signParam : 'aries';

      if (view === 'partner' && S.SIGN_ORDER.indexOf(partnerParam) !== -1) {
        return { page: 'partner', sign: validSign, partner: partnerParam };
      }
      if (view === 'matches') {
        return { page: 'matches', sign: validSign };
      }
      return { page: 'home', sign: validSign };
    }

    var initialRoute = parseRouteFromUrl();
    var state = {
      lang: detectInitialLang(),
      route: initialRoute,
      wheelSign: initialRoute.sign,
      stripScrollLeft: null,
      settingsOpen: false,
      helpOpen: false,
    };

    var carouselInstance = null;

    function syncUrlAndTitle() {
      var ui = S.getUI(state.lang);
      document.documentElement.lang = state.lang;
      document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
      var params = new URLSearchParams();
      if (state.route.page === 'matches') {
        params.set('view', 'matches');
        params.set('sign', state.route.sign);
        document.title =
          S.getSignCopy(state.lang, state.route.sign).name +
          ' \u00b7 ' +
          ui.bestMatchesTitle +
          ' \u2014 ' +
          ui.appTitle;
      } else if (state.route.page === 'partner') {
        params.set('view', 'partner');
        params.set('sign', state.route.sign);
        params.set('partner', state.route.partner);
        document.title =
          S.getSignCopy(state.lang, state.route.sign).name +
          ' & ' +
          S.getSignCopy(state.lang, state.route.partner).name +
          ' \u2014 ' +
          ui.appTitle;
      } else {
        document.title = ui.appTitle + ' \u2014 ' + ui.helpTitle;
      }
      try {
        var qs = params.toString();
        var targetUrl = qs ? window.location.pathname + '?' + qs : window.location.pathname;
        window.history.pushState(null, '', targetUrl);
      } catch (e) {
        // ignore if restricted on file://
      }
    }

    function replaceTitleOnly() {
      var ui = S.getUI(state.lang);
      document.documentElement.lang = state.lang;
      document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
      if (state.route.page === 'matches') {
        document.title =
          S.getSignCopy(state.lang, state.route.sign).name +
          ' \u00b7 ' +
          ui.bestMatchesTitle +
          ' \u2014 ' +
          ui.appTitle;
      } else if (state.route.page === 'partner') {
        document.title =
          S.getSignCopy(state.lang, state.route.sign).name +
          ' & ' +
          S.getSignCopy(state.lang, state.route.partner).name +
          ' \u2014 ' +
          ui.appTitle;
      } else {
        document.title = ui.appTitle + ' \u2014 ' + ui.helpTitle;
      }
    }

    var actions = {
      navigateTo: function (next, opts) {
        var preserveStrip = opts && opts.preserveStrip;
        if (preserveStrip) {
          var existingList = document.querySelector('.sign-strip-list');
          state.stripScrollLeft = existingList ? existingList.scrollLeft : null;
        } else {
          state.stripScrollLeft = null;
        }
        state.route = next;
        state.wheelSign = next.sign;
        syncUrlAndTitle();
        renderAll();
        if (!preserveStrip) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      },
      backToSelector: function () {
        state.stripScrollLeft = null;
        state.route = { page: 'home', sign: state.wheelSign };
        syncUrlAndTitle();
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      changeLang: function (nextLang) {
        if (!validLangs[nextLang]) return;
        state.lang = nextLang;
        try {
          localStorage.setItem('sunsigns_lang', nextLang);
        } catch (e) {
          // ignore
        }
        replaceTitleOnly();
        renderAll();
      },
      selectFromHelp: function (signId) {
        state.helpOpen = false;
        actions.navigateTo({ page: 'matches', sign: signId });
      },
      closeModal: function () {
        state.settingsOpen = false;
        state.helpOpen = false;
        renderModals();
      },
    };

    function renderModals() {
      var modalRoot = document.getElementById('modal-root');
      if (!modalRoot) return;
      modalRoot.innerHTML = '';
      if (state.helpOpen) {
        S.renderHelpModal(modalRoot, state, actions);
      }
      if (state.settingsOpen) {
        S.renderSettingsModal(modalRoot, state, actions);
      }
    }

    function renderHome(mainEl) {
      var ui = S.getUI(state.lang);
      var section = document.createElement('section');
      section.className = 'home-section';
      section.innerHTML =
        '<div class="title-row">' +
        '<h1 class="app-title">' +
        esc(ui.appTitle) +
        '</h1>' +
        '<button type="button" class="title-help-btn" data-open-help aria-label="' +
        esc(ui.helpTitle) +
        '" title="' +
        esc(ui.helpTitle) +
        '">' +
        ICON_HELP +
        '</button>' +
        '</div>' +
        '<p class="app-subtitle">' +
        esc(ui.appSubtitle) +
        '</p>' +
        '<div id="carousel-root"></div>' +
        '<button type="button" class="no-idea-btn" data-open-help>' +
        esc(ui.noIdeaHelp) +
        '</button>';

      mainEl.appendChild(section);

      var carouselHost = section.querySelector('#carousel-root');
      carouselInstance = S.createCarousel(carouselHost, {
        lang: state.lang,
        selectedSign: state.wheelSign,
        onSelectSign: function (s) {
          state.wheelSign = s;
        },
        onOpenSign: function (s) {
          actions.navigateTo({ page: 'matches', sign: s });
        },
      });

      section.addEventListener('click', function (e) {
        if (closest(e.target, '[data-open-help]')) {
          state.helpOpen = true;
          renderModals();
        }
      });
    }

    function ensureShell(root, ui) {
      if (root.querySelector('#app-shell')) return;
      var year = new Date().getFullYear();

      root.innerHTML =
        '<div class="app-shell" id="app-shell">' +
        '<div class="top-bar">' +
        '<div id="top-bar-left"></div>' +
        '<button type="button" class="settings-btn" data-open-settings aria-label="' +
        esc(ui.settingsTitle) +
        '" title="' +
        esc(ui.settingsTitle) +
        '">' +
        ICON_SETTINGS +
        '</button>' +
        '</div>' +
        '<main class="main-content" id="main-content"></main>' +
        '<div class="ad-banner-region hidden" id="ad-banner-region" aria-label="Advertisement">' +
        '<div class="ad-banner-frame" id="ad-banner-frame"></div>' +
        '</div>' +
        '<footer class="site-footer">' +
        '<div>&copy; Sunsigns ' +
        year +
        '</div>' +
        '<span aria-hidden="true">|</span>' +
        '<div class="footer-links">' +
        '<a class="footer-link" href="https://x.com/beauty_ige" target="_blank" rel="noopener noreferrer" aria-label="X (@beauty_ige)" title="X (@beauty_ige)">' +
        '<img src="./img/x.png" alt="X" />' +
        '</a>' +
        '<a class="footer-link" href="https://bsky.app/profile/ige.bsky.social" target="_blank" rel="noopener noreferrer" aria-label="Bluesky (@ige.bsky.social)" title="Bluesky (@ige.bsky.social)">' +
        '<img src="./img/bsky.png" alt="Bluesky" />' +
        '</a>' +
        '<a class="footer-link" href="https://ige.beauty" target="_blank" rel="noopener noreferrer" aria-label="ige.beauty" title="ige.beauty">' +
        '<img src="./img/link.png" alt="ige.beauty" />' +
        '</a>' +
        '</div>' +
        '</footer>' +
        '<div id="modal-root"></div>' +
        '</div>';

      var settingsBtn = root.querySelector('[data-open-settings]');
      if (settingsBtn) {
        settingsBtn.addEventListener('click', function () {
          state.settingsOpen = true;
          renderModals();
        });
      }

      var adRegion = root.querySelector('#ad-banner-region');
      if (adRegion && typeof S.mountAdBanner === 'function') {
        S.mountAdBanner(adRegion);
      }
    }

    function renderAll() {
      replaceTitleOnly();

      if (carouselInstance) {
        carouselInstance.destroy();
        carouselInstance = null;
      }

      var ui = S.getUI(state.lang);
      var root = document.getElementById('root');
      if (!root) return;

      ensureShell(root, ui);

      var topLeft = root.querySelector('#top-bar-left');
      if (topLeft) {
        if (state.route.page !== 'home') {
          topLeft.innerHTML =
            '<button type="button" class="brand-home-btn" data-brand-home>' +
            '<img src="' +
            esc(S.SIGNS[state.route.sign].icon) +
            '" alt="" />' +
            '<span>' +
            esc(ui.appTitle) +
            '</span>' +
            '</button>';
          var brandBtn = topLeft.querySelector('[data-brand-home]');
          if (brandBtn) {
            brandBtn.addEventListener('click', actions.backToSelector);
          }
        } else {
          topLeft.innerHTML = '';
        }
      }

      var settingsBtn = root.querySelector('[data-open-settings]');
      if (settingsBtn) {
        settingsBtn.setAttribute('aria-label', ui.settingsTitle);
        settingsBtn.setAttribute('title', ui.settingsTitle);
      }

      var mainEl = root.querySelector('#main-content');
      if (mainEl) {
        mainEl.innerHTML = '';
        if (state.route.page === 'matches') {
          S.renderMatchesView(mainEl, state, actions);
        } else if (state.route.page === 'partner') {
          S.renderPartnerView(mainEl, state, actions);
        } else {
          renderHome(mainEl);
        }
      }

      renderModals();
    }

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && (state.settingsOpen || state.helpOpen)) {
        actions.closeModal();
      }
    });

    window.addEventListener('popstate', function () {
      var parsed = parseRouteFromUrl();
      state.route = parsed;
      state.wheelSign = parsed.sign;
      state.stripScrollLeft = null;
      renderAll();
    });

    try {
      S.initNightSky();
    } catch (e) {
      // ignore canvas errors on restricted browsers
    }
    renderAll();
    S.__ready = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
