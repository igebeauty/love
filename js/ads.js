window.SUNSIGNS = window.SUNSIGNS || {};

(function () {
  var AD_URL = 'https://ads.ige.beauty/pp/ads.html';
  var AD_ORIGIN = 'https://ads.ige.beauty';

  function resolveUrl(raw, allowDataImage) {
    if (!raw || typeof raw !== 'string') return null;
    var trimmed = raw.trim();
    if (!trimmed) return null;
    if (allowDataImage && /^data:image\/(?:png|jpe?g|gif|webp|avif);base64,/i.test(trimmed)) {
      return trimmed;
    }
    try {
      var parsed = new URL(trimmed, AD_URL);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (e) {
      return null;
    }
    return null;
  }

  function resolveSrcset(raw) {
    if (!raw || typeof raw !== 'string') return '';
    return raw
      .split(',')
      .map(function (part) {
        var tokens = part.trim().split(/\s+/);
        if (!tokens[0]) return '';
        var safe = resolveUrl(tokens[0], true);
        if (!safe) return '';
        return tokens.length > 1 ? safe + ' ' + tokens.slice(1).join(' ') : safe;
      })
      .filter(Boolean)
      .join(', ');
  }

  function scopeCss(cssText) {
    if (!cssText) return '';
    return cssText
      .replace(/(^|[},;\s])(?:html|body|:root)(?=[\s{,:>+~])/gi, '$1.ad-banner-frame');
  }

  function isLikelyErrorDoc(doc) {
    var title = ((doc && doc.title) || '').toLowerCase();
    if (/\b404\b|\bnot found\b|\bbad gateway\b|\b502\b/.test(title)) {
      var textLen = ((doc.body && doc.body.textContent) || '').trim().length;
      if (textLen < 400 && !doc.querySelector('img, ins, iframe, script[src], video, canvas')) {
        return true;
      }
    }
    return false;
  }

  function hasRenderableContent(doc) {
    if (!doc || !doc.body) return false;
    if (isLikelyErrorDoc(doc)) return false;
    if (doc.body.querySelector('img, ins, iframe, script, video, canvas, svg, picture, object, embed')) {
      return true;
    }
    return doc.body.textContent.trim().length > 0;
  }

  function isFluidAd(doc) {
    if (!doc || !doc.body) return false;
    if (doc.querySelector('.adsbygoogle, [data-ad-format], [data-full-width-responsive], [id*="google_ads"], [id*="div-gpt-ad"], [data-ad-slot]')) {
      return true;
    }
    var styledEls = doc.body.querySelectorAll('[style]');
    for (var i = 0; i < styledEls.length; i++) {
      var st = styledEls[i].getAttribute('style') || '';
      if (/width\s*:\s*100%/i.test(st)) return true;
    }
    return false;
  }

  function sanitizeAndResolveTree(rootNode) {
    var scripts = [];
    var styles = [];
    var links = [];

    function walk(node) {
      if (!node || node.nodeType !== 1) return;
      var tag = node.tagName.toLowerCase();

      if (tag === 'script') {
        scripts.push(node);
        return;
      }
      if (tag === 'style') {
        styles.push(node);
        return;
      }
      if (tag === 'link') {
        var rel = (node.getAttribute('rel') || '').toLowerCase();
        if (rel === 'stylesheet') {
          links.push(node);
        }
        return;
      }

      if (tag === 'a' || tag === 'area') {
        var safeHref = resolveUrl(node.getAttribute('href'), false);
        if (safeHref) {
          node.setAttribute('href', safeHref);
          if (!node.getAttribute('target')) node.setAttribute('target', '_blank');
          node.setAttribute('rel', 'noopener noreferrer sponsored');
        } else {
          node.removeAttribute('href');
        }
      }

      if (tag === 'img' || tag === 'source') {
        var safeImg = resolveUrl(node.getAttribute('src'), true);
        if (safeImg) node.setAttribute('src', safeImg);
        var safeDataSrc = resolveUrl(node.getAttribute('data-src'), true);
        if (safeDataSrc) node.setAttribute('data-src', safeDataSrc);
        var safeSrcset = resolveSrcset(node.getAttribute('srcset'));
        if (safeSrcset) node.setAttribute('srcset', safeSrcset);
        if (tag === 'img' && !node.getAttribute('referrerpolicy')) {
          node.setAttribute('referrerpolicy', 'no-referrer');
        }
      }

      if (tag === 'iframe' || tag === 'video' || tag === 'audio') {
        var safeMediaSrc = resolveUrl(node.getAttribute('src'), false);
        if (safeMediaSrc) {
          node.setAttribute('src', safeMediaSrc);
        } else if (node.getAttribute('src')) {
          node.removeAttribute('src');
        }
        if (tag === 'video') {
          var safePoster = resolveUrl(node.getAttribute('poster'), true);
          if (safePoster) node.setAttribute('poster', safePoster);
        }
      }

      var attrs = node.attributes;
      for (var i = attrs.length - 1; i >= 0; i--) {
        var attrName = attrs[i].name.toLowerCase();
        if (attrName.indexOf('on') === 0) {
          node.removeAttribute(attrs[i].name);
        }
      }

      var children = Array.prototype.slice.call(node.children);
      for (var c = 0; c < children.length; c++) {
        walk(children[c]);
      }
    }

    walk(rootNode);
    return { scripts: scripts, styles: styles, links: links };
  }

  function cloneExecutableScript(orig) {
    var s = document.createElement('script');
    var attrs = orig.attributes;
    for (var i = 0; i < attrs.length; i++) {
      var name = attrs[i].name;
      var val = attrs[i].value;
      if (name.toLowerCase() === 'src') {
        var safe = resolveUrl(val, false);
        if (!safe) return null;
        s.setAttribute('src', safe);
      } else {
        s.setAttribute(name, val);
      }
    }
    if (!orig.getAttribute('src') && orig.textContent) {
      s.textContent = orig.textContent;
    }
    if (orig.hasAttribute('async')) s.async = true;
    return s;
  }

  function watchAdVisibility(regionEl, frameEl) {
    var imgs = frameEl.querySelectorAll('img');
    var totalImgs = imgs.length;
    var failedImgs = 0;

    if (totalImgs > 0 && !frameEl.querySelector('ins, iframe, script[src], video, canvas')) {
      for (var i = 0; i < totalImgs; i++) {
        imgs[i].addEventListener('error', function () {
          failedImgs += 1;
          if (failedImgs >= totalImgs && !frameEl.textContent.trim()) {
            regionEl.classList.add('hidden');
          }
        });
      }
    }

    if (typeof window.MutationObserver === 'function') {
      var observer = new MutationObserver(function () {
        var unfilled = frameEl.querySelector('ins[data-ad-status="unfilled"]');
        if (unfilled && frameEl.querySelectorAll('ins').length === 1 && !frameEl.querySelector('img')) {
          regionEl.classList.add('hidden');
        }
      });
      observer.observe(frameEl, { attributes: true, subtree: true, attributeFilter: ['data-ad-status'] });
    }
  }

  function mountHtmlAd(regionEl, frameEl, htmlText) {
    var parser = new DOMParser();
    var doc = parser.parseFromString(htmlText, 'text/html');
    if (!hasRenderableContent(doc)) {
      return;
    }

    var fluid = isFluidAd(doc);
    frameEl.innerHTML = '';
    frameEl.classList.toggle('ad-fluid', fluid);

    var headMeta = doc.head ? sanitizeAndResolveTree(doc.head) : { scripts: [], styles: [], links: [] };
    var bodyMeta = sanitizeAndResolveTree(doc.body);

    var allLinks = headMeta.links.concat(bodyMeta.links);
    for (var l = 0; l < allLinks.length; l++) {
      var safeCss = resolveUrl(allLinks[l].getAttribute('href'), false);
      if (safeCss) {
        var linkEl = document.createElement('link');
        linkEl.rel = 'stylesheet';
        linkEl.href = safeCss;
        frameEl.appendChild(linkEl);
      }
    }

    var allStyles = headMeta.styles.concat(bodyMeta.styles);
    for (var s = 0; s < allStyles.length; s++) {
      var styleEl = document.createElement('style');
      styleEl.textContent = scopeCss(allStyles[s].textContent);
      frameEl.appendChild(styleEl);
    }

    var bodyNodes = Array.prototype.slice.call(doc.body.childNodes);
    for (var n = 0; n < bodyNodes.length; n++) {
      var node = bodyNodes[n];
      if (node.nodeType === 1) {
        var tag = node.tagName.toLowerCase();
        if (tag === 'script' || tag === 'style' || tag === 'link') continue;
        frameEl.appendChild(document.importNode(node, true));
      } else if (node.nodeType === 3 && node.textContent.trim()) {
        frameEl.appendChild(document.createTextNode(node.textContent));
      }
    }

    regionEl.classList.remove('hidden');

    var allScripts = headMeta.scripts.concat(bodyMeta.scripts);
    for (var k = 0; k < allScripts.length; k++) {
      var execScript = cloneExecutableScript(allScripts[k]);
      if (execScript) {
        frameEl.appendChild(execScript);
      }
    }

    watchAdVisibility(regionEl, frameEl);
  }

  function tryProbeIframe(regionEl, frameEl) {
    if (typeof window.fetch !== 'function') return;
    window
      .fetch(AD_URL, { method: 'HEAD', mode: 'no-cors', cache: 'no-store' })
      .then(function () {
        var iframe = document.createElement('iframe');
        iframe.src = AD_URL;
        iframe.className = 'ad-probe-iframe';
        iframe.title = 'Advertisement';
        iframe.setAttribute('loading', 'lazy');
        iframe.setAttribute(
          'sandbox',
          'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation'
        );

        var onMessage = function (event) {
          if (event.origin !== AD_ORIGIN || !event.data || typeof event.data !== 'object') return;
          var w = Number(event.data.width);
          var h = Number(event.data.height);
          if (!(h > 0 && h <= 1200)) return;
          iframe.classList.remove('ad-probe-iframe');
          iframe.classList.add('ad-live-iframe');
          iframe.style.height = Math.round(h) + 'px';
          if (w > 0 && w <= 1600) {
            iframe.style.width = Math.round(w) + 'px';
            frameEl.classList.remove('ad-fluid');
          } else {
            iframe.style.width = '100%';
            frameEl.classList.add('ad-fluid');
          }
          regionEl.classList.remove('hidden');
        };

        window.addEventListener('message', onMessage);
        frameEl.innerHTML = '';
        frameEl.appendChild(iframe);
      })
      .catch(function () {
        regionEl.classList.add('hidden');
      });
  }

  window.SUNSIGNS.mountAdBanner = function (regionEl) {
    if (!regionEl) return;
    var frameEl = regionEl.querySelector('#ad-banner-frame') || regionEl.firstElementChild;
    if (!frameEl || typeof window.fetch !== 'function') return;

    regionEl.classList.add('hidden');

    window
      .fetch(AD_URL, { method: 'GET', mode: 'cors', cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) return '';
        return res.text();
      })
      .then(function (html) {
        if (!html || !html.trim()) {
          regionEl.classList.add('hidden');
          return;
        }
        mountHtmlAd(regionEl, frameEl, html);
      })
      .catch(function () {
        tryProbeIframe(regionEl, frameEl);
      });
  };
})();
