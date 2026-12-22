/* Cookie consent for Training25.
   Basic implementation of Google Consent Mode v2: Google Analytics and Hotjar
   are not requested at all until the visitor allows analytics. */
(function () {
  'use strict';

  var GA_ID = 'G-SHZ7NK33X3';
  var HOTJAR_ID = 6428920;
  var KEY = 'training25_consent';
  var VERSION = 1;                 // raise this number to ask everyone again
  var MAX_AGE = 180 * 24 * 60 * 60 * 1000; // ask again after 180 days
  var loaded = false;
  var lastFocus = null;

  var TEXT = {
    en: {
      title: 'Your choice about cookies',
      about: 'With your permission, we use cookies from <strong>Google Analytics</strong> and <strong>Hotjar</strong> to see how this page is used and to improve it. We do not use them for ads personalization. If you reject them, the page works in the same way. You can change your choice at any time under “Cookie settings” at the bottom of the page.',
      privacy: '<a href="privacy.html">Privacy and cookies</a>', google: 'How Google uses data',
      necessary: '<strong>Necessary</strong> Remembers your cookie choice. Always on.',
      analytics: '<strong>Analytics</strong> Google Analytics and Hotjar: pages viewed, clicks and scrolling.',
      reject: 'Reject all', accept: 'Accept all', customize: 'Customize', save: 'Save my choice'
    },
    pl: {
      title: 'Twój wybór dotyczący plików cookie',
      about: 'Za Twoją zgodą używamy plików cookie <strong>Google Analytics</strong> i <strong>Hotjar</strong>, aby sprawdzić, jak używana jest ta strona, i ją ulepszać. Nie służą do personalizacji reklam. Jeśli je odrzucisz, strona będzie działać tak samo. Wybór możesz zmienić w każdej chwili w „Ustawieniach cookie” na dole strony.',
      privacy: '<a href="privacy-pl.html">Prywatność i pliki cookie</a>', google: 'Jak Google używa danych',
      necessary: '<strong>Niezbędne</strong> Zapamiętują Twój wybór. Zawsze włączone.',
      analytics: '<strong>Analityczne</strong> Google Analytics i Hotjar: odwiedzone strony, kliknięcia i przewijanie.',
      reject: 'Odrzuć wszystkie', accept: 'Akceptuj wszystkie', customize: 'Dostosuj', save: 'Zapisz mój wybór'
    }
  };
  var t = TEXT[document.documentElement.lang] || TEXT.en;

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY));
      if (c && c.version === VERSION && Date.now() - Date.parse(c.date) < MAX_AGE) return c;
    } catch (e) { /* storage is blocked or damaged: treat as no choice */ }
    return null;
  }

  function loadAnalytics() {
    if (loaded) return;
    loaded = true;

    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);

    window.hj = window.hj || function () { (window.hj.q = window.hj.q || []).push(arguments); };
    window._hjSettings = { hjid: HOTJAR_ID, hjsv: 6 };
    var h = document.createElement('script');
    h.async = true;
    h.src = 'https://static.hotjar.com/c/hotjar-' + HOTJAR_ID + '.js?sv=6';
    document.head.appendChild(h);
  }

  function clearAnalyticsCookies() {
    var host = location.hostname;
    var domains = ['', host, '.' + host];
    document.cookie.split(';').forEach(function (part) {
      var name = part.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_hj)/.test(name)) return;
      ['/', location.pathname].forEach(function (path) {
        domains.forEach(function (d) {
          document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=' + path + (d ? '; domain=' + d : '');
        });
      });
    });
  }

  function apply(analytics) {
    window.gtag('consent', 'update', { analytics_storage: analytics ? 'granted' : 'denied' });
    if (analytics) loadAnalytics();
  }

  function save(analytics) {
    var before = read();
    try {
      localStorage.setItem(KEY, JSON.stringify({
        version: VERSION, date: new Date().toISOString(), analytics: analytics
      }));
    } catch (e) { /* the choice then lasts for this visit only */ }
    current = { analytics: analytics };
    apply(analytics);
    if (!analytics) clearAnalyticsCookies();
    close();
    document.dispatchEvent(new CustomEvent('cookie-choice', { detail: { analytics: analytics } }));
    // Scripts that already run can only be stopped by a fresh page.
    if (!analytics && before && before.analytics && loaded) location.reload();
  }

  var current = read();
  var banner;

  function build() {
    banner = document.createElement('section');
    banner.id = 'cookie-banner';
    banner.hidden = true;
    banner.tabIndex = -1;
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-labelledby', 'cookie-title');
    banner.innerHTML =
      '<div class="cookie-text">' +
        '<h2 id="cookie-title">' + t.title + '</h2>' +
        '<p>' + t.about + '</p>' +
        '<p>' + t.privacy + ' · <a href="https://business.safety.google/privacy/" target="_blank" rel="noopener">' + t.google + '</a></p>' +
        '<div id="cookie-options" hidden>' +
          '<label><input type="checkbox" checked disabled> <span>' + t.necessary + '</span></label>' +
          '<label><input type="checkbox" id="cookie-analytics"> <span>' + t.analytics + '</span></label>' +
        '</div>' +
      '</div>' +
      '<div class="cookie-actions">' +
        '<button type="button" id="reject-cookies">' + t.reject + '</button>' +
        '<button type="button" id="accept-cookies">' + t.accept + '</button>' +
        '<button type="button" id="customize-cookies" class="cookie-link" aria-expanded="false" aria-controls="cookie-options">' + t.customize + '</button>' +
        '<button type="button" id="save-cookies" class="cookie-link" hidden>' + t.save + '</button>' +
      '</div>';
    document.body.appendChild(banner);

    byId('reject-cookies').addEventListener('click', function () { save(false); });
    byId('accept-cookies').addEventListener('click', function () { save(true); });
    byId('customize-cookies').addEventListener('click', showOptions);
    byId('save-cookies').addEventListener('click', function () { save(byId('cookie-analytics').checked); });
  }

  function byId(id) { return document.getElementById(id); }

  function showOptions() {
    byId('cookie-options').hidden = false;
    byId('customize-cookies').hidden = true;
    byId('save-cookies').hidden = false;
    byId('cookie-analytics').checked = !!(current && current.analytics);
  }

  function open(withOptions) {
    lastFocus = document.activeElement;
    banner.hidden = false;
    if (withOptions) { showOptions(); banner.focus(); }
  }

  function close() {
    banner.hidden = true;
    byId('cookie-options').hidden = true;
    byId('customize-cookies').hidden = false;
    byId('save-cookies').hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  window.cookieConsent = {
    hasChoice: function () { return !!current; },
    open: function () { open(true); }
  };

  build();
  if (current) apply(current.analytics); else open(false);
  var settings = byId('open-cookie-settings');
  if (settings) settings.addEventListener('click', function () { open(true); });
})();
