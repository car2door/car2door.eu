/* car2door.eu in the browser: one page that never reloads.
 *
 * Router: links to the site's own pages in another language (and New transport from a page that
 * isn't home) fetch the next page and swap only <main id="page">: the old page slides out to
 * the left and the new one in from the right (the other way on Back). The header and the
 * night map behind everything (.backdrop) are never redrawn, so the map keeps moving. Any
 * problem falls back to a normal page load. Links to /join and the legal pages open them as
 * panels instead (below); opened directly, they are pages as before.
 *
 * Panels, like the client app: the app's menu (New transport, My transports, Profile) floats at
 * the bottom, and Join Transporters, the legal pages and Help slide in as
 * a panel over the page (on computers a frame on the right, on phones the whole screen under the
 * header); their steps slide sideways inside it. The panel is the account card: Join
 * Transporters (#join), the legal pages (#terms, ...) and Help. The one sign-in is the client
 * app's at /book: signed out, Log in / Create account (the header button, Profile in the menu, a
 * #login link) is its Log in inside the home page's booking card (D114, frameLogin), and My
 * transports (#trips, #trips/<id>), Profile and its steps (#login once signed in, #login/details,
 * ...) open there (bookPath). The header button (Log in, or the first name) opens that Log in or
 * the app's Profile.
 *
 * Phones (the one-column layout) open like the sister site: Book your transport first and its
 * Log in only at Book (D114); the menu shows signed out too, and steps aside while the booking
 * card is under it.
 *
 * Booking (home): Book your transport is the client app's own booking, /book, in a frame inside
 * the card (BookFrame; D104, D114): its slides change inside the card and the page never leaves;
 * a page that is no slide (the trip once booked) opens as the whole tab. Nothing is priced, booked
 * or paid by this page's own code, and it never loads Stripe or makes an order.
 *
 * Page modules: the booking card (home) and the Join Transporters form, started once for
 * each page as it is shown.
 *
 * Invite links (Share & Earn, D193): a transport company's link car2door.eu/r/CODE opens the home
 * page with its card (€25 off from €300, who carries, its lanes and reviews) while the server says
 * the code works (referral_code_info: valid only while the programme is open). The code is kept in
 * this browser for 30 days, where /book adds it after sign-in (see "invite links" below). Clients
 * only: Join Transporters and the Car2Door Pro app take no code (D25). REFERRALS below (written by
 * build.py) turns the whole of it off.
 *
 * Preview: with no backend in site/src/config.json (no project exists for the site yet), every
 * call to it is answered by preview.js with made-up data: nothing is sent, booked or charged
 * (sbFetch).
 *
 * Background: hero-net.js draws the live network over the night map and keeps its lights off
 * the copy and the cards. It is told (dvNet.relayout) whenever a page or card slides in or out.
 *
 * Hand-written, no build step. Strings come from each page (#dv-t, built by site/src/build.py
 * from site/src/texts/<lang>.json); site/src/build.py writes the backend's address and public
 * keys below from site/src/config.json.
 */
// Never inside another site's frame (clickjacking; a meta tag can't say frame-ancestors, and GitHub
// Pages sends no headers): the page hides itself and asks the browser to open it as the whole tab. In a
// sandboxed frame that throws, so the rest of the script must still run (S32): hidden, it does.
try {
  if (top !== self) {
    document.documentElement.style.display = 'none';
    top.location = location;
  }
} catch (e) {
  document.documentElement.style.display = 'none';
}
(function () {
  'use strict';

  var SB = 'https://krscknuzrqhjfiryvqkc.supabase.co';
  var KEY = 'sb_publishable_fU_PwLGeh9IZxvl0g_ILEg_0hJo_ri-'; // the project's publishable key, public by design, the same as the apps'
  // The site's backend (site/src/config.json supabase_url): production's since b8d. Without one,
  // preview.js answers every call (made-up data, nothing leaves the browser); build.py then puts it
  // in every page.
  var PREVIEW = !SB && !!window.C2dPreview;
  if (!SB) SB = 'https://preview.invalid';
  // The site keeps no session of its own: the one sign-in is /book's (BOOK_STORE below, read only).
  // This is only the preview's made-up one (car2door.eu gave it to any email until 30 Oct 2026),
  // which each load deletes. Never the project's key, whatever supabase_url says: that one is
  // /book's, and deleting it would sign every visitor out of /book (check.mjs §10).
  var STORE = 'sb-preview-auth-token';
  var NAME = 'car2door-name', DRAFT = 'car2door-join-draft', DRAFT_AT = 'car2door-join-draft-at', DRAFT_DAYS = 7;
  var REF = 'car2door-referral'; // a Share & Earn invite code, same key as the apps
  // Share & Earn on the site (E14.1: off). build.py writes it from its own REFERRALS on every build.
  var REFERRALS = false;
  // Every call to the backend goes through here, so the preview can answer it.
  function sbFetch(url, o) { return PREVIEW ? window.C2dPreview.fetch(url, o) : fetch(url, o); }
  // Join Transporters alone can have its own backend (config.json join_supabase_url): then its
  // applications reach that project while every other page stays the preview (docs/website.md).
  var JOIN_SB = 'https://krscknuzrqhjfiryvqkc.supabase.co';
  var JOIN_KEY = 'sb_publishable_fU_PwLGeh9IZxvl0g_ILEg_0hJo_ri-';
  function joinFetch(url, o) { return JOIN_SB ? fetch(url, o) : sbFetch(url, o); }
  // The one sign-in is the client app's at /book (config.json book_supabase_url): Log in, My
  // transports and Profile open there. supabase-js keeps its session in this browser under the
  // project's key; the site only reads it, to know who is signed in (the header's name, the phone's
  // home page). The app renews and ends it.
  var BOOK_SB = 'https://krscknuzrqhjfiryvqkc.supabase.co';
  var BOOK_STORE = 'sb-' + ((/^https:\/\/([a-z0-9]+)\./.exec(BOOK_SB) || [])[1] || 'book') + '-auth-token';
  // name@domain.tld, with no empty parts (no '..', no dot at either end).
  var EMAIL_RE = /^[^@\s.]+(?:\.[^@\s.]+)*@[^@\s.]+(?:\.[^@\s.]+)+$/;
  // The longest text the database takes in each column the forms write, so nobody types past it:
  // profiles (Create account's name) and transporter_applications (Join Transporters), as the apps.
  var TEXT_MAX = {
    full_name: 120, phone: 30,
    company_name: 200, reg_number: 40, vat_number: 40, email: 200
  };
  var EASE = 'cubic-bezier(.22, .8, .24, 1)';
  // The other eleven languages, each at /<code>/ (D6, D1a; site/src/build.py LANGS, site/src/check.mjs compares).
  var LANGS = 'ro|pl|bg|hu|lt|lv';
  // Phones: the one-column layout (landing.css). The home page opens on Log in / Create account
  // there. The Transporters buttons keep /join (Join Transporters) everywhere; with DRIVER_APP.phones
  // on, phones and touch screens too short for the one-column layout (a big phone turned sideways)
  // go to the Car2Door Pro app's store page instead.
  var PHONE = window.matchMedia('(max-width: 860px)');
  var HANDHELD = window.matchMedia('(max-width: 860px), (pointer: coarse) and (max-height: 500px)');
  var DRIVER_APP = {
    phones: false, // sending phones past Join, straight to the store, is Martin's decision (B3-01)
    ios: 'https://apps.apple.com/app/id6826483508',                          // both pages: STORES in site/src/build.py
    android: 'https://play.google.com/store/apps/details?id=eu.car2door.driver'
  };
  var d = document, root = d.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------------------------------------------------------------- helpers

  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function noop() {}
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fill(s, v) { return String(s || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }); }
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} },
    json: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  };
  function moves() { return !!Element.prototype.animate; }
  function calm() { return reduced.matches; }
  // Scroll without the smooth scrolling the stylesheet asks for. 'instant' overrides the
  // stylesheet; the style flush covers browsers that don't know it (Chromium skips the
  // style update for scrollTo(0, 0), so the inline style alone isn't enough).
  function jump(y) {
    var b = root.style.scrollBehavior, top = Math.max(0, y || 0);
    root.style.scrollBehavior = 'auto';
    void getComputedStyle(root).scrollBehavior;
    try { window.scrollTo({ top: top, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, top); }
    root.style.scrollBehavior = b;
  }
  function headerH() { var h = $('.top'); return h ? h.offsetHeight : 64; }
  function readT(doc) { try { return JSON.parse(doc.getElementById('dv-t').textContent); } catch (e) { return {}; } }
  var T = readT(d);

  // ---------------------------------------------------------------- slides

  // The network over the night map (hero-net.js) measures the copy and cards again on its next
  // frame. Called as a slide starts (it measures pages where they will come to rest) and ends.
  function relayoutMap() { if (window.dvNet) window.dvNet.relayout(); }

  function setOn(el, on) {
    el.classList.toggle('off', !on);
    if (on) { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); }
    else { el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); }
  }

  // The box eases from height h0 to its new one (the home page's spot on phones, where the
  // account card stands alone before signing in and is shorter than Book your trip).
  function fit(box, h0, o) {
    var h1 = box.offsetHeight;
    if (h0 == null || Math.abs(h1 - h0) < 2 || !moves() || calm()) return null;
    return box.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], o || { duration: 460, easing: EASE });
  }

  // Two children of one grid cell (the Book and Account cards, the account card's steps):
  // the old one slides out to the left while the new one comes in from the right (dir 1),
  // or the other way (dir -1). Both keep the cell's size, so nothing around them jumps.
  // With h0 (a cell that takes the height of what it shows: the account card standing alone on
  // a phone), the old one is lifted out of the flow and the cell eases from h0 to the new height.
  function swap(box, from, to, dir, instant, done, h0) {
    if (box._end) box._end();
    setOn(to, true);
    box._front = to;
    relayoutMap();
    if (!from || from === to) return;
    if (instant || !moves()) { setOn(from, false); if (done) done(); return; }
    var c = calm(), o = { duration: c ? 200 : 460, easing: EASE }, x = dir * 100, lift = h0 != null && !c, fs = from.style;
    if (lift) { fs.position = 'absolute'; fs.top = fs.left = fs.right = '0'; box.classList.add('fitting'); }
    var h = lift ? fit(box, h0, o) : null;
    var a = from.animate(c ? [{ opacity: 1 }, { opacity: 0 }]
      : [{ transform: 'none', opacity: 1 }, { transform: 'translateX(' + -x + '%)', opacity: 0 }], o);
    var b = to.animate(c ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: 'translateX(' + x + '%)', opacity: 0 }, { transform: 'none', opacity: 1 }], o);
    box.classList.add('sliding');
    var end = function () {
      if (box._end !== end) return;
      box._end = null; a.cancel(); b.cancel();
      if (h) h.cancel();
      if (lift) { fs.position = fs.top = fs.left = fs.right = ''; box.classList.remove('fitting'); }
      box.classList.remove('sliding');
      setOn(from, false);
      if (done) done();
      relayoutMap();
    };
    box._end = end;
    b.onfinish = end;
  }

  // Whole screens in #stage: the page that is leaving is pinned where it is and slides
  // away while the next one slides in. y is where to scroll to (a number, or a function
  // run once the next screen is in place).
  var stage, screen, page, slideEnd = null;
  function slideScreen(from, to, dir, y, after) {
    if (slideEnd) slideEnd();
    if (from === to) return;
    var top = from.getBoundingClientRect().top, a = null, b = null;
    stage.appendChild(to);
    screen = to;
    var end = function () {
      if (slideEnd !== end) return;
      slideEnd = null;
      if (a) a.cancel();
      if (b) b.cancel();
      from.classList.remove('leaving');
      from.style.top = '';
      if (from !== screen && from.parentNode) from.parentNode.removeChild(from);
      if (after) after();
      relayoutMap();
    };
    slideEnd = end;
    var instant = !dir || !moves();
    if (!instant) { from.classList.add('leaving'); from.style.top = top + 'px'; }
    jump(typeof y === 'function' ? y() : y);
    relayoutMap();
    if (instant) return end();
    var c = calm(), w = window.innerWidth, o = { duration: c ? 220 : 520, easing: EASE };
    a = from.animate(c ? [{ opacity: 1 }, { opacity: 0 }]
      : [{ transform: 'none', opacity: 1 }, { transform: 'translateX(' + -dir * w + 'px)', opacity: 0.15 }], o);
    b = to.animate(c ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: 'translateX(' + dir * w + 'px)', opacity: 0.6 }, { transform: 'none', opacity: 1 }], o);
    b.onfinish = end;
  }

  // ---------------------------------------------------------------- numbers and countries

  // Numbers and countries the way the page's language writes them.
  function locale(lang) { return lang === 'en' ? 'en-GB' : lang === 'pt' ? 'pt-PT' : lang; }
  function numText(n, lang) {
    try { return new Intl.NumberFormat(locale(lang || T.lang), { maximumFractionDigits: 1 }).format(n); } catch (e) { return String(n); }
  }
  function countryName(cc, lang) {
    try { return new Intl.DisplayNames([locale(lang)], { type: 'region' }).of(cc) || cc; } catch (e) { return cc; }
  }

  // ---------------------------------------------------------------- booking card (home)

  // Icons the account card and the invite panel share.
  var IC = {
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  // Book your transport is the app's own booking, /book, in a frame inside the card (D104, D114):
  // its slides change inside the card and the page never leaves, as on the sister site. The frame
  // tells the page each slide's height (src/lib/site-frame.ts) and the card eases to it; a new slide
  // brings the card's top back into view. Signed out, the header's Log in / Create account opens the
  // frame's own Log in (frameLogin), asked once the app in it is up.
  function BookFrame(card) {
    var frame = $('.bk-frame', card), shown = null, up = false, ask = '';
    function tell(go) { frame.contentWindow.postMessage({ type: 'car2door:site', go: go }, location.origin); }
    function told(e) {
      if (e.origin !== location.origin || !frame.contentWindow || e.source !== frame.contentWindow) return;
      var m = e.data;
      if (!m || m.type !== 'car2door:frame') return;
      // Anything from the app says it is up: it listens before its first page reports a height.
      if (!up) {
        up = true;
        if (ask) { tell(ask); ask = ''; }
      }
      if (m.height > 0) {
        frame.style.height = Math.min(Math.ceil(m.height), 4000) + 'px';
        card.classList.add('framed-ready');
        card._sized = Date.now(); // the app's menu waits for the card to keep a height (placeBar)
        clearCard();
      }
      if (m.slide && m.slide !== shown) {
        var first = shown === null, top = card.getBoundingClientRect().top, under = headerH();
        shown = m.slide;
        if (!first && top < under) window.scrollTo({ top: window.scrollY + top - under - 12, behavior: calm() ? 'auto' : 'smooth' });
      }
    }
    window.addEventListener('message', told);
    return {
      signIn: function () { if (up) tell('sign-in'); else ask = 'sign-in'; },
      // The rest of the page asks these of the card; the app in the frame keeps its own steps.
      auth: noop, loginClosed: noop, forget: noop,
      pop: function () { return false; },
      query: function () { return ''; }
    };
  }

  function curBook() { var b = page && $('.deck > .book', page); return b && b._bk; }

  // ---------------------------------------------------------------- Join Transporters

  // Phone numbers with their country code (batch 17): the country first, then the number, saved as
  // "+40 712345678" so the other side can call it as it is. A copy of src/lib/phone.ts, from
  // DIAL_CODES to phoneValue(); scripts/app-tests/phone.test.mjs compares the two.
  var DIAL_CODES = [
    { cc: 'AD', dial: '376', min: 6, max: 9 },
    { cc: 'AL', dial: '355', min: 8, max: 9 },
    { cc: 'AT', dial: '43', min: 7, max: 13 },
    { cc: 'BA', dial: '387', min: 8, max: 9 },
    { cc: 'BE', dial: '32', min: 8, max: 9 },
    { cc: 'BG', dial: '359', min: 7, max: 9 },
    { cc: 'CH', dial: '41', min: 9, max: 9 },
    { cc: 'CY', dial: '357', min: 8, max: 8 },
    { cc: 'CZ', dial: '420', min: 9, max: 9 },
    { cc: 'DE', dial: '49', min: 6, max: 13 },
    { cc: 'DK', dial: '45', min: 8, max: 8 },
    { cc: 'EE', dial: '372', min: 7, max: 8 },
    { cc: 'ES', dial: '34', min: 9, max: 9 },
    { cc: 'FI', dial: '358', min: 6, max: 12 },
    { cc: 'FR', dial: '33', min: 9, max: 9 },
    { cc: 'GB', dial: '44', min: 9, max: 10 },
    { cc: 'GI', dial: '350', min: 8, max: 8 },
    { cc: 'GR', dial: '30', min: 10, max: 10 },
    { cc: 'HR', dial: '385', min: 8, max: 9 },
    { cc: 'HU', dial: '36', min: 8, max: 9, trunk: '06' },
    { cc: 'IE', dial: '353', min: 7, max: 9 },
    { cc: 'IS', dial: '354', min: 7, max: 9 },
    { cc: 'IT', dial: '39', min: 6, max: 11, trunk: '' },
    { cc: 'LI', dial: '423', min: 7, max: 9 },
    { cc: 'LT', dial: '370', min: 8, max: 8 },
    { cc: 'LU', dial: '352', min: 6, max: 11 },
    { cc: 'LV', dial: '371', min: 8, max: 8 },
    { cc: 'MC', dial: '377', min: 8, max: 9 },
    { cc: 'MD', dial: '373', min: 8, max: 8 },
    { cc: 'ME', dial: '382', min: 8, max: 8 },
    { cc: 'MK', dial: '389', min: 8, max: 8 },
    { cc: 'MT', dial: '356', min: 8, max: 8 },
    { cc: 'NL', dial: '31', min: 9, max: 9 },
    { cc: 'NO', dial: '47', min: 8, max: 8 },
    { cc: 'PL', dial: '48', min: 9, max: 9 },
    { cc: 'PT', dial: '351', min: 9, max: 9 },
    { cc: 'RO', dial: '40', min: 9, max: 9 },
    { cc: 'RS', dial: '381', min: 7, max: 10 },
    { cc: 'SE', dial: '46', min: 7, max: 10 },
    { cc: 'SI', dial: '386', min: 8, max: 8 },
    { cc: 'SK', dial: '421', min: 9, max: 9 },
    { cc: 'SM', dial: '378', min: 6, max: 10, trunk: '' },
    { cc: 'TR', dial: '90', min: 10, max: 10 },
    { cc: 'UA', dial: '380', min: 9, max: 9 },
    { cc: 'XK', dial: '383', min: 8, max: 9 }
  ];
  var LANGUAGE_COUNTRY = { ro: 'RO', pl: 'PL', bg: 'BG', hu: 'HU', fr: 'FR', de: 'DE', nl: 'NL' };
  function dialCode(cc) {
    for (var i = 0; i < DIAL_CODES.length; i++) if (DIAL_CODES[i].cc === cc) return DIAL_CODES[i];
    return undefined;
  }
  function guessCountry(region, lang) { var c = dialCode(region); return c ? c.cc : LANGUAGE_COUNTRY[lang] || null; }
  // A number that starts with its country code (+40 …, 0040 …): that country and the rest.
  function withCode(text) {
    var m = /^\s*(?:\+|00)\s*([\d\s().-]+)$/.exec(text), digits, i;
    if (!m) return null;
    digits = m[1].replace(/\D/g, '');
    for (i = 0; i < DIAL_CODES.length; i++) {
      if (digits.indexOf(DIAL_CODES[i].dial) === 0) return { cc: DIAL_CODES[i].cc, rest: digits.slice(DIAL_CODES[i].dial.length) };
    }
    return null;
  }
  function phoneParts(saved, guess) {
    var coded = saved ? withCode(saved) : null;
    return coded ? { cc: coded.cc, number: coded.rest } : { cc: guess, number: saved || '' };
  }
  function typedParts(parts, text) {
    var coded = withCode(text);
    return coded ? { cc: coded.cc, number: coded.rest } : { cc: parts.cc, number: text };
  }
  function nationalDigits(c, typed) {
    var n = typed.replace(/\D/g, ''), trunk = c.trunk === undefined ? '0' : c.trunk;
    if (n.length > c.max && n.indexOf(c.dial) === 0) n = n.slice(c.dial.length);
    if (trunk && n.indexOf(trunk) === 0) n = n.slice(trunk.length);
    return n;
  }
  function phoneValue(parts) {
    var c = dialCode(parts.cc), n;
    if (!c) return null;
    n = nationalDigits(c, parts.number);
    return n.length >= c.min && n.length <= c.max ? '+' + c.dial + ' ' + n : null;
  }
  // The visitor's country from the browser's languages ("ro-RO"), else from the page's language.
  function phoneGuess(lang) {
    var langs = navigator.languages || [navigator.language || ''], i, m;
    for (i = 0; i < langs.length; i++) {
      m = /-([a-z]{2})\b/i.exec(langs[i] || '');
      if (m && dialCode(m[1].toUpperCase())) return m[1].toUpperCase();
    }
    return guessCountry(null, lang);
  }
  // The country code button and the number (the Join form, Profile › Personal details): "RO +40 ▾"
  // with the browser's own list over it, the countries by name in the page's language.
  function phoneNow(c) { return c ? '<b>' + c.cc + '</b> +' + c.dial : esc(T.ph_pick); }
  function phoneHtml(id, parts, lang) {
    var c = dialCode(parts.cc), opts = DIAL_CODES.map(function (x) { return { cc: x.cc, dial: x.dial, name: countryName(x.cc, lang) }; })
      .sort(function (x, y) { return x.name.localeCompare(y.name, locale(lang)); });
    return '<div class="ph"><div class="ph-code"><span class="ph-now">' + phoneNow(c) + '</span><i aria-hidden="true">▾</i>'
      + '<select name="phone_cc" aria-label="' + esc(T.ph_code) + '"><option value=""' + (c ? '' : ' selected') + '>' + esc(T.ph_pick) + '</option>'
      + opts.map(function (o) {
        return '<option value="' + o.cc + '"' + (c && o.cc === c.cc ? ' selected' : '') + '>' + esc(o.name + ' +' + o.dial) + '</option>';
      }).join('')
      + '</select></div><input id="' + id + '" name="phone" type="tel" autocomplete="tel-national" maxlength="' + TEXT_MAX.phone + '" value="'
      + esc(parts.number) + '"></div>';
  }
  function setPhone(form, parts) {
    form.elements.phone_cc.value = dialCode(parts.cc) ? parts.cc : '';
    form.elements.phone.value = parts.number;
    $('.ph-now', form).innerHTML = phoneNow(dialCode(parts.cc));
  }
  // The two fields of a form as typed: a number typed with its code moves the code to the button.
  function readPhone(form) {
    var parts = typedParts({ cc: form.elements.phone_cc.value || null, number: '' }, form.elements.phone.value.trim());
    if (parts.cc !== (form.elements.phone_cc.value || null)) setPhone(form, parts);
    return parts;
  }
  // Why a typed number can't be saved yet, or '' when it can.
  function phoneProblem(parts, lang) {
    if (!dialCode(parts.cc)) return T.ph_first;
    return phoneValue(parts) ? '' : fill(T.ph_invalid, { country: countryName(parts.cc, lang) });
  }
  d.addEventListener('change', function (e) {
    var sel = e.target;
    if (sel.name === 'phone_cc' && sel.parentNode.classList.contains('ph-code')) $('.ph-now', sel.parentNode).innerHTML = phoneNow(dialCode(sel.value));
  });

  // One question per frame, saved to Supabase (table transporter_applications, insert only).
  function initJoin(form, D) {
    var J = D.t, FLAGS = D.flags, API = (JOIN_SB || SB) + '/rest/v1/transporter_applications', JKEY = JOIN_SB ? JOIN_KEY : KEY;
    var box = $('.q', form), bar = $('.progress span', form), count = $('.count', form), back = $('.back', form);
    // The draft keeps its time and goes after 7 days, unsent, so the next person at a shared computer
    // finds no company's or person's details (s13 L4). One without a time is an older one: it goes too.
    var at = store.json(DRAFT_AT);
    if (!(typeof at === 'number' && Date.now() - at < DRAFT_DAYS * 864e5)) { store.del(DRAFT); store.del(DRAFT_AT); }
    var a = store.json(DRAFT) || {};
    var save = function () { store.set(DRAFT, JSON.stringify(a)); store.set(DRAFT_AT, String(Date.now())); };
    var digits = function (v) { return String(v || '').replace(/\D/g, ''); };
    // Light format checks for each country's company number; staff verify the real thing.
    var REG = {
      PL: function (n) { return n.length === 10; },                  // NIP or KRS
      RO: function (n) { return n.length >= 2 && n.length <= 10; },  // CUI
      BG: function (n) { return n.length === 9 || n.length === 13; }, // EIK / UIC
      HU: function (n) { return n.length === 8 || n.length === 10 || n.length === 11; }, // adószám or cégjegyzékszám
      LT: function (n) { return n.length === 9; },                   // įmonės kodas
      LV: function (n) { return n.length === 11; }                   // reģistrācijas numurs
    };
    var num = function (v) { return /^\d{1,3}$/.test(String(v || '').trim()) ? +v : 0; };
    // Eleven questions (D42a a: the sign-up keeps its one question per step): the company, its
    // licence, its vehicles and car slots, where it drives, its CMR insurance and the papers of §8
    // it has ready (they are uploaded later in the Driver app only, never here: plans/trust/never-do.md).
    var STEPS = [
      { id: 'country', q: J.q_country, type: 'one', opts: D.homes.map(function (c) { return { v: c, t: J.countries[c], flag: c }; }) },
      { id: 'company', q: J.q_company, type: 'fields', fields: function () {
          return [
            { k: 'company_name', label: J.f_company, ac: 'organization', max: TEXT_MAX.company_name },
            { k: 'reg_number', label: J.f_reg, hint: J.reg_hint[a.country] || '', mode: 'numeric', max: TEXT_MAX.reg_number },
            { k: 'vat_number', label: J.f_vat, max: TEXT_MAX.vat_number }
          ];
        }, check: function () {
          if (!REG[a.country] || REG[a.country](digits(a.reg_number))) return '';
          return { k: 'reg_number', e: J.err_reg.replace('{country}', J.countries[a.country]) };
        } },
      { id: 'licence', q: J.q_licence, sub: J.licence_sub, type: 'one', opts: [{ v: 'yes', t: J.yes }, { v: 'applying', t: J.licence_applying }, { v: 'no', t: J.no }] },
      { id: 'vehicle_kinds', q: J.q_kinds, sub: J.pick_all, type: 'many', opts: [
          { v: 'van_trailer', t: J.kind_trailer, s: J.kind_trailer_s }, { v: 'tow_truck', t: J.kind_tow, s: J.kind_tow_s },
          { v: 'car_carrier', t: J.kind_carrier, s: J.kind_carrier_s }] },
      { id: 'fleet', q: J.q_fleet, type: 'fields', fields: function () {
          return [{ k: 'units', label: J.f_units, mode: 'numeric', max: 3, short: true }, { k: 'car_slots', label: J.f_slots, mode: 'numeric', max: 3, short: true }];
        }, check: function () {
          if (!num(a.units)) return { k: 'units', e: J.err_number };
          if (!num(a.car_slots)) return { k: 'car_slots', e: J.err_number };
          if (num(a.car_slots) < num(a.units)) return { k: 'car_slots', e: J.err_slots };
          return '';
        } },
      // The countries come with the page (JOIN_DESTINATIONS in site/src/build.py).
      { id: 'destinations', q: J.q_routes, sub: J.pick_all, type: 'many', grid: true, opts: D.dest.map(function (c) { return { v: c, t: J.countries[c], flag: c }; }) },
      { id: 'cmr_insurance', q: J.q_insurance, sub: J.insurance_sub, type: 'one', opts: [{ v: 'yes', t: J.yes }, { v: 'arranging', t: J.insurance_arranging }, { v: 'no', t: J.no }] },
      { id: 'papers', q: J.q_papers, sub: J.papers_sub, type: 'many', opts: [
          { v: 'licence', t: J.paper_licence }, { v: 'cmr', t: J.paper_cmr }, { v: 'registration', t: J.paper_reg },
          { v: 'tachograph', t: J.paper_tacho }, { v: 'motor', t: J.paper_motor }, { v: 'drivers', t: J.paper_drivers }] },
      { id: 'name', q: J.q_name, type: 'fields', fields: function () { return [{ k: 'full_name', label: J.f_name, ac: 'name', max: TEXT_MAX.full_name }]; } },
      { id: 'contact', q: J.q_contact, type: 'fields', fields: function () {
          return [{ k: 'phone', label: J.f_phone, type: 'phone' }, { k: 'email', label: J.f_email, type: 'email', ac: 'email', max: TEXT_MAX.email }];
        }, check: function () {
          var problem = phoneProblem({ cc: a.phone_cc || null, number: a.phone }, J.lang);
          if (problem) return { k: 'phone', e: problem };
          // Only a plain address: none of the characters a mailto link reads as a Bcc, a body or
          // another address, no control characters, at most 200 characters.
          if (!EMAIL_RE.test(a.email || '') || /[\x00-\x1f\x7f-\x9f?&=%,\/#:;<>()[\]\\"`]/.test(a.email) || a.email.length > 200) {
            return { k: 'email', e: J.err_email };
          }
          return '';
        } },
      { id: 'confirm', q: J.q_confirm, sub: J.confirm_sub, type: 'confirm' }
    ];
    var i = 0, busy = false;

    function optHtml(s, o) {
      var on = s.type === 'many' ? (a[s.id] || []).indexOf(o.v) >= 0 : a[s.id] === o.v;
      return '<button type="button" class="opt' + (on ? ' on' : '') + '" data-v="' + esc(o.v) + '" aria-pressed="' + on + '">'
        + (o.flag ? FLAGS[o.flag] : '') + '<span><b>' + esc(o.t) + '</b>' + (o.s ? '<small>' + esc(o.s) + '</small>' : '') + '</span>'
        + (s.type === 'many' ? '<i class="tick" aria-hidden="true"></i>' : '') + '</button>';
    }

    function render(dir) {
      var s = STEPS[i], h = '<h1>' + esc(s.q) + '</h1>' + (s.sub ? '<p class="qsub">' + esc(s.sub) + '</p>' : '');
      if (s.type === 'one' || s.type === 'many') {
        h += '<div class="opts' + (s.grid ? ' grid' : '') + '">' + s.opts.map(function (o) { return optHtml(s, o); }).join('') + '</div>';
      } else if (s.type === 'fields') {
        h += '<div class="fields">' + s.fields().map(function (f) {
          // The code starts on the company's country (the first step); a draft from before batch 17
          // has the number without its code.
          if (f.type === 'phone') {
            return '<div><label for="j-phone"><span>' + esc(f.label) + '</span></label>'
              + phoneHtml('j-phone', a.phone_cc ? { cc: a.phone_cc, number: a.phone || '' }
                : phoneParts(a.phone, dialCode(a.country) ? a.country : phoneGuess(J.lang)), J.lang)
              + '<em class="err" data-for="phone"></em></div>';
          }
          return '<label><span>' + esc(f.label) + '</span><input name="' + f.k + '" type="' + (f.type || 'text') + '"'
            + (f.ac ? ' autocomplete="' + f.ac + '"' : '') + (f.mode ? ' inputmode="' + f.mode + '"' : '')
            + (f.max ? ' maxlength="' + f.max + '"' : '') + ' value="' + esc(a[f.k] || '') + '">' + (f.hint ? '<small>' + esc(f.hint) + '</small>' : '') + '<em class="err" data-for="' + f.k + '"></em></label>';
        }).join('') + '</div>';
      } else if (s.type === 'confirm') {
        h += '<dl class="sum">' + [
          [J.f_company, a.company_name], [J.f_reg, a.reg_number + ' · ' + (J.countries[a.country] || '')],
          [J.f_name, a.full_name], [J.f_email, a.email]
        ].map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1] || '') + '</dd></div>'; }).join('') + '</dl>'
          + '<label class="consent"><input type="checkbox" name="consent"' + (a.consent ? ' checked' : '') + '><span>' + J.consent + '</span></label>';
      }
      if (s.type !== 'one') h += '<em class="err" data-for="_"></em><button type="submit" class="btn big next">' + esc(s.type === 'confirm' ? J.submit : J.next) + '</button>'
        + (s.type === 'confirm' ? '<p class="priv">' + J.privacy_line + '</p>' : '');
      else h += '<em class="err" data-for="_"></em>';
      var show = function () {
        box.innerHTML = h;
        box.className = 'q from-' + (dir < 0 ? 'left' : 'right');
        void box.offsetWidth; box.className = 'q';
        bar.style.width = Math.round((i + 1) / (STEPS.length + 1) * 100) + '%';
        count.textContent = J.step.replace('{n}', i + 1).replace('{total}', STEPS.length);
        back.hidden = i === 0;
        var first = box.querySelector('input:not([type=checkbox])');
        if (first && window.matchMedia('(min-width: 700px)').matches) first.focus({ preventScroll: true });
      };
      if (dir === 0) return show();
      box.className = 'q to-' + (dir < 0 ? 'right' : 'left');
      setTimeout(show, 180);
    }

    function err(k, msg) {
      box.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; });
      var e = box.querySelector('.err[data-for="' + k + '"]') || box.querySelector('.err[data-for="_"]');
      e.textContent = msg;
      var input = box.querySelector('[name="' + k + '"]'); if (input) input.focus();
    }

    function next() {
      var s = STEPS[i];
      if (s.type === 'fields') {
        var fs = s.fields();
        for (var n = 0; n < fs.length; n++) {
          a[fs[n].k] = box.querySelector('[name="' + fs[n].k + '"]').value.trim();
          if (fs[n].type === 'phone') {
            var parts = readPhone(form);
            a.phone_cc = parts.cc || ''; a.phone = parts.number;
          }
          if (!fs[n].optional && a[fs[n].k].length < (fs[n].short ? 1 : 2)) return err(fs[n].k, J.err_required);
        }
        var c = s.check && s.check(); save();
        if (c) return err(c.k, c.e);
      } else if (s.type === 'many' && !(a[s.id] || []).length) return err('_', J.err_pick);
      else if (s.type === 'one' && !a[s.id]) return;
      else if (s.type === 'confirm') return submit();
      save(); i++; render(1);
    }

    function submit() {
      a.consent = box.querySelector('[name=consent]').checked;
      if (!a.consent) return err('_', J.err_consent);
      if (busy) return;
      if (form.elements.website.value) return done(); // bots fill the hidden field
      busy = true;
      var btn = box.querySelector('.next'); btn.disabled = true; btn.classList.add('busy'); btn.textContent = J.sending;
      // One row in transporter_applications (insert only; docs/website.md lists its columns).
      var row = {
        lang: J.lang, country: a.country,
        company_name: a.company_name, reg_number: a.reg_number, vat_number: a.vat_number,
        licence: a.licence, vehicle_kinds: a.vehicle_kinds, units: num(a.units), car_slots: num(a.car_slots),
        destinations: a.destinations, cmr_insurance: a.cmr_insurance, papers: a.papers,
        full_name: a.full_name, phone: phoneValue({ cc: a.phone_cc || null, number: a.phone }), email: a.email,
        // The consent box was ticked (checked above): the database keeps its own time of it.
        consented_at: new Date().toISOString()
      };
      // No invite code goes with it: transporters bringing transporters waits until after launch (D25).
      joinFetch(API, { method: 'POST', headers: { apikey: JKEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) })
        .then(function (r) { return r.ok ? 0 : r.status; })
        .then(function (status) { if (status) throw new Error(status); done(); })
        .catch(function () { busy = false; btn.disabled = false; btn.classList.remove('busy'); btn.textContent = J.submit; err('_', J.err_send); });
    }

    function done() {
      store.del(DRAFT); store.del(DRAFT_AT);
      bar.style.width = '100%'; back.hidden = true; count.textContent = '';
      box.className = 'q to-left';
      setTimeout(function () {
        box.innerHTML = '<div class="done-mark" aria-hidden="true">✓</div><h1>' + esc(J.done_h.replace('{name}', (a.full_name || '').split(' ')[0])) + '</h1>'
          + '<p class="qsub">' + esc(J.done_p) + '</p>'
          + driverBadges(J.ios_small, J.play_small)
          + '<a class="btn big next" href="' + esc(J.home) + '">' + esc(J.done_cta) + '</a>';
        box.className = 'q';
      }, 180);
    }

    box.addEventListener('click', function (e) {
      var b = e.target.closest('.opt'); if (!b) return;
      var s = STEPS[i];
      if (s.type === 'many') {
        var list = a[s.id] || [], at = list.indexOf(b.dataset.v);
        if (at >= 0) list.splice(at, 1); else list.push(b.dataset.v);
        a[s.id] = list; b.classList.toggle('on'); b.setAttribute('aria-pressed', at < 0); save();
      } else {
        a[s.id] = b.dataset.v; save();
        box.querySelectorAll('.opt').forEach(function (o) { o.classList.toggle('on', o === b); });
        setTimeout(next, 220);
      }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); next(); });
    back.addEventListener('click', function () { if (i > 0) { i--; render(-1); } });
    render(0);
  }

  // Starts a page's module once, the first time it is shown. Scripts inside pages that
  // arrive through the router are run once too (pages here keep theirs in this file).
  function initPage(main, arrived) {
    if (!main || main._dv) return;
    main._dv = true;
    try {
      var kind = main.getAttribute('data-page');
      if (kind === 'home' && $('#book .bk-frame', main)) $('#book', main)._bk = BookFrame($('#book', main));
      if (kind === 'join' && $('#join', main) && $('#join-data', main)) initJoin($('#join', main), JSON.parse($('#join-data', main).textContent));
    } catch (err) { setTimeout(function () { throw err; }); }
    if (arrived) $$('script', main).forEach(function (old) {
      if (old.type && !/javascript|module/i.test(old.type)) return;
      var s = d.createElement('script');
      Array.prototype.forEach.call(old.attributes, function (at) { s.setAttribute(at.name, at.value); });
      s.textContent = old.textContent;
      old.parentNode.replaceChild(s, old);
    });
  }

  // ---------------------------------------------------------------- invite links (Share & Earn)

  // A transport company's Share & Earn link or QR code (D22, D193) opens car2door.eu/r/CODE. There is
  // no such page, so 404.html sends it to the home page in the visitor's language as ?r=CODE. The code
  // then waits in this browser for 30 days (REF, the key /book reads too: src/lib/referral.ts adds it to
  // the account after sign-in, and apply_referral_code checks every rule). The home page shows the
  // company's card, drawn in src/app/design/invited.tsx ("web"): €25 off the first transport from €300,
  // Get a price, who carries, its lanes and reviews, and what the company sees. Clients only (D25).
  var REF_DAYS = 30, REF_CODE = /^[A-Z0-9]{4,12}$/;
  var GIFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 11.5h15V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19v-7.5ZM3.5 7.5h17v4h-17zM12 7.5v13M12 7.5c-1-2.6-2.3-4-3.8-4-1.3 0-2 .8-2 1.8 0 1.4 1.8 2.2 5.8 2.2Zm0 0c1-2.6 2.3-4 3.8-4 1.3 0 2 .8 2 1.8 0 1.4-1.8 2.2-5.8 2.2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var inv = null, applying = false, invN = 0; // inv: what the invite panel shows ({ step, info, ... })

  function keptRef() {
    if (!REFERRALS) return null; // off: no code is shown, checked, applied or sent with Join
    var r = store.json(REF);
    return r && REF_CODE.test(r.code) && Date.now() - r.t < REF_DAYS * 864e5 ? r : null;
  }
  function keepRef(code, by) { store.set(REF, JSON.stringify({ code: code, by: by || null, t: Date.now() })); }
  function refBy(r) { return (r && r.by) || T.inv_partner; }

  // Back from an invite link (?r=CODE): keep the code and clean the address. Run before the
  // page starts, so the address it remembers has no ?r= either. Off, a code kept earlier goes too.
  function takeRef() {
    if (!REFERRALS) store.del(REF);
    if (!window.URLSearchParams) return;
    var q = new URLSearchParams(location.search);
    if (!q.has('r')) return;
    var code = String(q.get('r')).toUpperCase(), had = keptRef();
    q.delete('r');
    var rest = q.toString();
    history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    if (!REFERRALS || !REF_CODE.test(code)) return;
    // The first code wins, as in the apps (src/lib/referral.ts, s13 A4): a later link never replaces
    // another company's code still waiting here.
    if (had && had.code !== code) return;
    keepRef(code, had ? had.by : null);
    inv = { step: 'check' };
  }

  // Once the session is renewed: whose code it is (a new link), then the panel, or straight
  // onto the account when signed in. A code kept from an earlier visit shows who invited them.
  function startRef() {
    var r = keptRef();
    if (!r) return;
    if (!inv) { inv = { step: 'saved' }; return refNext(); }
    api('/rest/v1/rpc/referral_code_info', { p_code: r.code }).then(function (rows) {
      var row = rows && rows[0];
      if (!row || !row.valid) { store.del(REF); inv = { step: 'note', msg: T.inv_bad }; return renderInvite(); }
      keepRef(r.code, row.invited_by);
      inv = { step: 'card', info: row };
      refNext();
    }, function () { inv = { step: 'saved' }; refNext(); }); // offline, 429, 5xx: only the small "saved" panel, never the €25 card; the server checks the code when it is added
  }
  function refNext() { if (getSession()) applyRef(); else renderInvite(); }

  // Signed in: the code goes on the account. Any answer from the server settles it; without
  // one (offline, an expired login) it is tried again on the next visit.
  function applyRef() {
    var r = keptRef(), s = getSession();
    if (!r || !s || applying || (inv && inv.step === 'check')) return;
    applying = true;
    api('/rest/v1/rpc/apply_referral_code', { p_code: r.code }, s.access_token).then(function (res) {
      store.del(REF);
      inv = res === 'ok' ? { step: 'ok', by: refBy(r) } : { step: 'note', msg: refWhy(res) };
      renderInvite();
    }, noop).then(function () { applying = false; });
  }

  // Why apply_referral_code didn't add a code, in the visitor's words.
  function refWhy(res) {
    return { invalid_code: T.inv_bad, already_referred: T.inv_already, too_late: T.inv_too_late,
      already_booked: T.inv_booked, own_code: T.inv_own, house_account: T.inv_house, programme_off: T.inv_off }[res] || T.err_generic;
  }

  // The company's lanes as the apps write them (src/lib/share-earn-rules.ts lanesText): the served west
  // (ROUTE_WEST, D208), then its home countries; nothing when either side is missing. A trip area may hold
  // any EU country; the invite names only routes clients can book (the try-outs' fix list, item 2).
  var HOME = ['PL', 'RO', 'BG', 'HU', 'LT', 'LV'];
  var WEST = ['NL', 'DE', 'BE', 'AT'];
  function lanesText(codes) {
    var known = (codes || []).filter(function (c) { return T.countries[c]; });
    var name = function (c) { return T.countries[c]; };
    var west = known.filter(function (c) { return WEST.indexOf(c) >= 0; }).map(name);
    var east = known.filter(function (c) { return HOME.indexOf(c) >= 0; }).map(name);
    return west.length && east.length ? west.join(', ') + ' ⇄ ' + east.join(', ') : '';
  }

  // The invite panel on the home page: under the lead on wide screens, between the pill and the
  // card spot on phones. Drawn again whenever the home page is shown.
  function renderInvite() {
    var host = page && $('.hero-copy', page), old = host && $('.invite', host);
    if (!host) return;
    var html = inv && !inv.hidden ? inviteHtml(inv, keptRef()) : '';
    if (!html) {
      if (old) { host.removeChild(old); relayoutMap(); }
      return;
    }
    var el = old || d.createElement('section');
    el.className = 'invite' + (inv.step === 'card' ? '' : ' small') + (inv.step === 'ok' ? ' ok' : '');
    el.innerHTML = html;
    el.setAttribute('aria-labelledby', $('h2', el).id);
    if (!old) {
      var lead = $('.lead', host);
      host.insertBefore(el, lead ? lead.nextSibling : host.firstChild);
      el.addEventListener('click', onInvite);
    }
    relayoutMap();
  }
  function inviteHtml(v, r) {
    var id = 'inv-h' + ++invN;
    var head = function (icon, h, p, close, back) {
      return '<div class="inv-head">'
        + (back ? '<button type="button" class="back-btn" data-inv="back" aria-label="' + esc(T.back) + '" title="' + esc(T.back) + '">' + CHEV + '</button>' : '')
        + '<span class="inv-ic">' + icon + '</span><div class="inv-txt"><h2 id="' + id + '">' + esc(h) + '</h2>'
        + (p ? '<p>' + esc(p) + '</p>' : '') + '</div>'
        + (close ? '<button type="button" class="inv-x" data-inv="close" aria-label="' + esc(T.inv_close) + '" title="' + esc(T.inv_close) + '">×</button>' : '')
        + '</div>';
    };
    if (v.step === 'note') return head(GIFT, T.inv_h, v.msg, true);
    if (v.step === 'ok') return head(IC.ok, fill(T.inv_saved, { name: v.by }), T.inv_ok, true);
    if (!r || v.step === 'check') return '';
    if (v.step === 'card') {
      // The card as drawn (src/app/design/invited.tsx, "web"): the €25, then who carries. Rows only for what
      // the server gave (referral_code_info: rating, reviews, lanes; none offline).
      var by = refBy(r), info = v.info || {}, lanes = lanesText(info.lanes), rows = '';
      if (lanes) rows += '<div class="inv-row"><span>' + esc(T.inv_lanes) + '</span><b>' + esc(lanes) + '</b></div>';
      if (info.reviews > 0 && info.rating != null) {
        rows += '<div class="inv-row"><span>' + esc(T.inv_reviews) + '</span><b>'
          + esc(fill(T.inv_reviews_v, { rating: numText(info.rating), n: info.reviews })) + '</b></div>';
      }
      return '<p class="inv-badge">' + GIFT + '<span>' + esc(fill(T.inv_saved, { name: by })) + '</span></p>'
        + '<h2 id="' + id + '" class="inv-big">' + esc(T.inv_card_h) + '</h2>'
        + '<p class="inv-p">' + esc(T.inv_card_p) + '</p>'
        + '<button type="button" class="btn big inv-go" data-inv="travel">' + esc(T.inv_price) + '</button>'
        + '<div class="inv-co"><h3>' + esc(fill(T.inv_carried, { name: by })) + '</h3>' + rows
        + '<p class="inv-small">' + esc(fill(T.inv_first, { name: by })) + '</p></div>'
        + '<p class="inv-small">' + esc(T.inv_pay) + '</p>'
        + '<p class="inv-small inv-seen">' + esc(fill(T.inv_seen, { name: by })) + '</p>';
    }
    return head(GIFT, fill(T.inv_saved, { name: refBy(r) }), T.inv_saved_p, true);
  }
  function onInvite(e) {
    var b = e.target.closest && e.target.closest('[data-inv]');
    if (!b) return;
    var what = b.getAttribute('data-inv');
    if (what === 'close') { inv.hidden = true; return renderInvite(); }
    // Get a price: Book your trip is right here. On phones the card is Log in / Create account
    // until they sign in; someone new needs Create account.
    inv = { step: 'saved' };
    renderInvite();
    var deck = deckOf(page), tab = deck && acct && acct.el.parentNode === deck && $('.tabs input[value=create]', acct.el);
    if (tab && !tab.checked && !acct.used()) tab.click();
    if (deck) reveal(deck);
  }

  // ---------------------------------------------------------------- Supabase Auth (REST)

  function api(path, body, token) {
    var h = { apikey: KEY, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return sbFetch(SB + path, { method: 'POST', headers: h, body: JSON.stringify(body || {}) }).then(function (r) {
      return r.text().then(function (txt) {
        var j = {};
        try { j = txt ? JSON.parse(txt) : {}; } catch (e) {}
        if (r.ok) return j;
        var e = new Error(j.msg || j.message || j.error_description || 'HTTP ' + r.status);
        e.status = r.status;
        e.code = String(j.error_code || j.error || '');
        throw e;
      });
    });
  }
  function getSession() { var s = store.json(STORE); return s && s.access_token ? s : null; }
  // Signed in at /book: its session, read only (BOOK_STORE). Its name is the profile the app keeps
  // (car2door.profile), else the one given at sign-up.
  function bookSession() { var s = store.json(BOOK_STORE); return s && s.access_token ? s : null; }
  function bookName(s) {
    var u = (s && s.user) || {}, p = store.json('car2door.profile'), m = u.user_metadata || {};
    return (p && p.id === u.id && p.full_name) || m.full_name || m.name || '';
  }
  // Same shape as supabase-js v2, so the booking app at /book picks it up.
  function setSession(s) {
    if (!s || !s.access_token || !s.refresh_token) throw new Error('No session in the response');
    var expiresIn = s.expires_in || 3600;
    var keep = {
      access_token: s.access_token, token_type: s.token_type || 'bearer', expires_in: expiresIn,
      expires_at: s.expires_at || Math.round(Date.now() / 1000) + expiresIn, refresh_token: s.refresh_token, user: s.user || null
    };
    // Google's and Apple's own tokens (provider_token) are not kept: the site never uses them.
    store.set(STORE, JSON.stringify(keep));
    authChanged();
    return keep;
  }
  function clearSession(instant) { store.del(STORE); store.del(NAME); authChanged(false, instant); }
  // One renewal per refresh token at a time: callers asking while one is on its way share it
  // (Supabase would refuse the token used twice).
  var renewing = null;
  function renew(s) {
    var rt = s.refresh_token;
    if (renewing && renewing.rt === rt) return renewing.p;
    var p = api('/auth/v1/token?grant_type=refresh_token', { refresh_token: rt });
    renewing = { rt: rt, p: p };
    var done = function () { if (renewing && renewing.p === p) renewing = null; };
    p.then(done, done);
    return p;
  }
  // Renews an expired (or nearly expired) session when a page opens. Its answer counts only for
  // the session it started from: after Log out, or another sign-in, while it was on its way (a
  // slow network), it neither brings the old account back nor signs the new one out.
  function refresh() {
    var s = getSession();
    if (!s || !s.refresh_token || (s.expires_at && s.expires_at - Date.now() / 1000 > 60)) return Promise.resolve(s);
    var rt = s.refresh_token;
    var same = function () { var c = getSession(); return !!c && c.refresh_token === rt; };
    return renew(s).then(function (n) { return same() ? setSession(n) : getSession(); }, function (e) {
      // Signed out elsewhere. The page opened on Book your trip; a phone swaps to Log in at once.
      if (same() && (e.status === 400 || e.status === 401 || e.status === 403)) clearSession(true);
      return getSession();
    });
  }
  function nameOf(s) {
    var u = (s && s.user) || {}, m = u.user_metadata || {}, c = store.json(NAME);
    return (c && c.id === u.id && c.n) || m.full_name || m.name || '';
  }
  function firstName(n) { return String(n || '').trim().split(/\s+/)[0]; }
  // People who signed up in the app keep their name in their profile, not in the login.
  function fetchName(s) {
    var u = s && s.user, c = store.json(NAME);
    if (!u || !u.id || nameOf(s) || (c && c.id === u.id)) return;
    sbFetch(SB + '/rest/v1/profiles?select=full_name&id=eq.' + encodeURIComponent(u.id), {
      headers: { apikey: KEY, Authorization: 'Bearer ' + s.access_token }
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (rows) {
      if (!rows) return;
      store.set(NAME, JSON.stringify({ id: u.id, n: (rows[0] && rows[0].full_name) || '' }));
      authChanged();
    }).catch(noop);
  }

  // Header button: "Log In / Create Account", or the first name once signed in. Then the
  // account card, and which card the home page's spot shows (phones: Log in first).
  function authChanged(chromeOnly, instant) {
    var s = bookSession(), b = $('.top .login');
    if (b) {
      if (b._orig == null) b._orig = b.innerHTML;
      b.classList.toggle('signed', !!s);
      if (s) {
        var n = firstName(bookName(s)), u = s.user || {};
        b.innerHTML = '<span class="ava" aria-hidden="true">' + esc((n || u.email || '?').charAt(0).toUpperCase()) + '</span>'
          + '<span class="nm">' + esc(n || T.my_account) + '</span>';
        b.title = T.my_account;
      } else {
        b.innerHTML = b._orig;
        b.removeAttribute('title');
      }
    }
    if (chromeOnly) return;
    if (s) applyRef();
    if (acct) acct.sync();
    syncDeck(instant);
    var bk = curBook();
    if (bk) bk.auth();
  }

  // ---------------------------------------------------------------- account card

  var CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var cards = 0;

  function field(name, label, type, ac, ph, max) {
    return '<label><small>' + esc(label) + '</small><input name="' + name + '" type="' + type + '" autocomplete="' + ac + '"'
      + (max ? ' maxlength="' + max + '"' : '')
      + (type === 'email' ? ' inputmode="email" autocapitalize="off" spellcheck="false"' : ' autocapitalize="words"')
      + ' placeholder="' + esc(ph) + '"></label>';
  }
  // Google's multicolour G and the Apple logo, as their sign-in guidelines ask.
  var GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true">'
    + '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>'
    + '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>'
    + '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>'
    + '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>'
    + '</svg>';
  var APPLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1ZM13.9 5c.7-.8 1.2-2 1-3.2-1 0-2.3.7-3 1.5-.7.8-1.2 1.9-1.1 3.1 1.2.1 2.3-.6 3.1-1.4Z"/></svg>';
  // Google and Apple first, then the email (D94): each goes on in the app's Log in at /book, the
  // one sign-in (sendCode, oauth below). Inside the Facebook, Instagram and TikTok apps' own
  // browsers Google refuses every sign-in, so its button stays out there (the app's
  // src/lib/web-oauth.ts IN_APP_BROWSER, the same pattern).
  var IN_APP_BROWSER = /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview/;
  var googleHere = !IN_APP_BROWSER.test(navigator.userAgent || '');
  function authPane(tab) {
    return '<div class="pane" data-pane="' + tab + '">'
      + '<div class="sso">'
      + (googleHere ? '<button type="button" class="sso-btn google" data-provider="google">' + GOOGLE + '<span>' + esc(T.google) + '</span></button>' : '')
      + '<button type="button" class="sso-btn apple" data-provider="apple">' + APPLE + '<span>' + esc(T.apple) + '</span></button>'
      + '</div>'
      + '<div class="or" role="separator"><span>' + esc(T.or) + '</span></div>'
      + '<form class="em" novalidate>'
      + (tab === 'create' ? field('full_name', T.f_name, 'text', 'name', T.ph_name, TEXT_MAX.full_name) : '')
      + field('email', T.f_email, 'email', 'email', T.ph_email)
      + '<div class="msg" role="alert"></div>'
      + '<button class="btn big go" type="submit">' + esc(T.send) + '</button>'
      + '<p class="hint">' + esc(T.hint) + '</p>'
      + '</form></div>';
  }
  // The panel's views by address, each a pane of the account card. #login is Log in / Create
  // account; Profile's steps are #login/<step>. A legal page or Help stands on its own (#terms) or
  // under Profile or Join Transporters (#login/terms, #join/terms), so the back arrow returns there.
  // auth: signed out, Log in shows first. My transports, a transport, Profile and its steps and
  // Feedback are the app's at /book (bookPath): the card has no pane of its own for them.
  var DOCS = ['terms', 'transporter-terms', 'privacy', 'cookies', 'delete-account'];
  var PSTEPS = { details: 1, invoices: 1, invite: 1, delete: 1, language: 0, help: 0 }; // 1: needs an account
  var AUTH = { login: 1, create: 1 };
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i; // a transport's id: #trips/<id> is /book/order/<id>
  function viewOf(h) {
    h = String(h || '');
    var p = h.slice(1).split('/'), a = p[0], b = p[1], x = b == null ? a : b;
    if (h.charAt(0) !== '#' || p.length > 2) return null;
    if (a === 'trips') return b == null ? { pane: 'trips', auth: 1 } : UUID.test(b) ? { pane: 'trip', id: b, auth: 1 } : null;
    if (b != null && a !== 'login' && a !== 'join') return null;
    if (b == null && a === 'login') return { pane: 'me', auth: 1 };
    if (b == null && a === 'join') return { pane: 'join', auth: 0 };
    if (DOCS.indexOf(x) >= 0) return { pane: 'doc', doc: x, auth: 0 };
    if (x === 'help') return { pane: 'help', auth: 0 };
    if (x === 'report') return { pane: 'help', auth: 0 }; // a link to it is a mail (reportMail); an old address opens Help, which has it
    if (x === 'feedback') return { pane: 'feedback', auth: 0 };
    // No invite-code form any more (D193: a code comes by link or QR only); its old link opens Profile.
    if (a === 'login' && x === 'invite') return { pane: 'me', auth: 1 };
    if (a === 'login' && PSTEPS[x] != null) return { pane: x, auth: PSTEPS[x] };
    return null;
  }
  function depth(h) { return h ? h.split('/').length : 0; }
  function parentOf(h) { var i = h.lastIndexOf('/'); return i > 0 ? h.slice(0, i) : ''; }
  function under(h, top) { return h === top || h.indexOf(top + '/') === 0; }
  var DOC_T = { terms: 'pn_doc_terms', 'transporter-terms': 'pn_doc_tterms', privacy: 'pn_doc_privacy', cookies: 'pn_doc_cookies', 'delete-account': 'pn_doc_delete' };

  // A site page for a panel (Join Transporters, a legal page, the home page's questions), in this
  // language. The router's cache shares them.
  function sitePart(name) { return load(T.home + name).then(parse).then(function (x) { return x.page; }); }

  function Account() {
    var n = ++cards, el = d.createElement('section');
    el.className = 'card acct';
    el.tabIndex = -1;
    el.dataset.tab = 'login';
    el.setAttribute('aria-labelledby', 'acct-h' + n);
    el.innerHTML = '<div class="card-head">'
      + '<button type="button" class="back-btn" aria-label="' + esc(T.back) + '" title="' + esc(T.back) + '">' + CHEV + '</button>'
      + '<span class="logo"><svg><use href="#mark"/></svg></span><h2 id="acct-h' + n + '">' + esc(T.acct_h) + '</h2>'
      + '<button type="button" class="x-btn" aria-label="' + esc(T.pn_close) + '" title="' + esc(T.pn_close) + '">' + CROSS + '</button></div>'
      + '<div class="acct-body">'
      + '<div class="kinds tabs" role="radiogroup" aria-label="' + esc(T.acct_h) + '">'
      + '<label><input type="radio" name="acct-tab' + n + '" value="login" checked><span>' + esc(T.tab_login) + '</span></label>'
      + '<label><input type="radio" name="acct-tab' + n + '" value="create"><span>' + esc(T.tab_create) + '</span></label>'
      + '</div>'
      + '<div class="panes">' + authPane('login') + authPane('create')
      + ['me', 'language', 'help', 'doc', 'join'].map(function (p) {
        return '<div class="pane tv" data-pane="' + p + '"></div>';
      }).join('')
      + '</div></div>'
      + '<p class="acct-legal">' + T.legal + '</p>';

    var P = {}, panes = $('.panes', el), cur = null, tab = 'login', h2 = $('h2', el);
    $$('.pane', el).forEach(function (p) { P[p.dataset.pane] = p; setOn(p, false); });
    h2.tabIndex = -1;
    // The view shown: Log in (#login), Language or Help, Join Transporters or a legal page.
    // Deeper views come in from the right, shallower ones from the left.
    var view = '#login', shown = '';

    function show(name, dir, instant) {
      var to = P[name];
      if (to === cur) return;
      el.classList.toggle('is-me', !AUTH[name]);
      var solo = el.parentNode && el.parentNode.classList.contains('solo'); // the card is as tall as its step
      swap(panes, cur, to, dir, instant || !el.isConnected || el.classList.contains('off'), null, solo ? panes.offsetHeight : null);
      cur = to;
    }
    function msg(pane, text, name, action) {
      var m = $('.msg', pane);
      m.className = 'msg' + (action === 'ok' ? ' ok' : '');
      m.textContent = text || '';
      if (action && action.label) {
        var b = d.createElement('button');
        b.type = 'button'; b.className = 'link'; b.textContent = action.label; b.onclick = action.fn;
        m.appendChild(d.createTextNode(' '));
        m.appendChild(b);
      }
      $$('[aria-invalid]', pane).forEach(function (i) { i.removeAttribute('aria-invalid'); });
      var input = name && $('[name="' + name + '"]', pane);
      if (input) { input.setAttribute('aria-invalid', 'true'); input.focus({ preventScroll: true }); }
    }
    function busy(btn, on, label) {
      var target = $('span', btn) || btn;
      if (on) {
        if (btn._label == null) btn._label = target.textContent;
        btn.disabled = true; btn.classList.add('busy');
        if (label) target.textContent = label;
      } else if (btn._label != null) {
        btn.disabled = false; btn.classList.remove('busy');
        target.textContent = btn._label; btn._label = null;
      }
    }

    function setTab(t, instant) {
      var dir = t === 'create' ? 1 : -1;
      tab = t; el.dataset.tab = t;
      $$('.tabs input', el).forEach(function (r) { r.checked = r.value === t; });
      msg(P[t], '');
      show(t, dir, instant);
    }
    $('.tabs', el).addEventListener('change', function (e) { if (e.target.name) setTab(e.target.value); });
    // One email for both tabs.
    el.addEventListener('input', function (e) {
      if (e.target.name === 'email') $$('.em [name=email]', el).forEach(function (i) { if (i !== e.target) i.value = e.target.value; });
    });

    // Log in and Create account go on in the app at /book, the one sign-in: the card hands it the
    // email, and the name for a new account, and the app sends the code and asks for it.
    function sendCode(f) {
      var pane = f.closest('.pane'), t = pane.dataset.pane, btn = $('.go', f);
      var em = $('[name=email]', f).value.trim();
      var nm = t === 'create' ? $('[name=full_name]', f).value.trim().replace(/\s+/g, ' ') : '';
      if (t === 'create' && nm.length < 2) return msg(pane, T.err_name, 'full_name');
      if (!EMAIL_RE.test(em)) return msg(pane, T.err_email, 'email');
      if (btn.disabled) return;
      msg(pane, '');
      busy(btn, true, T.sending);
      openBook('/book/sign-in', { signIn: { mode: t, email: em, name: nm } });
    }
    $$('form.em', el).forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); sendCode(f); }); });
    // Google and Apple the same way (D94): the app's Log in goes on to their page at once, and they
    // send the visitor back to it.
    function oauth(b) {
      var p = b.dataset.provider, pane = b.closest('.pane');
      if (b.disabled) return;
      msg(pane, '');
      busy(b, true, fill(T.redirecting, { provider: p === 'apple' ? 'Apple' : 'Google' }));
      openBook('/book/sign-in', { signIn: { mode: pane.dataset.pane, provider: p } });
    }
    $$('.sso-btn', el).forEach(function (b) { b.addEventListener('click', function () { oauth(b); }); });

    // Tapping anything in the card stops the automatic slide back, so the card
    // stays: its back arrow shows again (it is hidden during the welcome on a phone).
    el.addEventListener('click', function (e) {
      if (!(e.target.closest && e.target.closest('a, button'))) return;
      cancelAutoClose();
      if (loginOpen && !gated()) el.classList.remove('gate');
    }, true);
    $('.back-btn', el).addEventListener('click', accountBack);
    $('.x-btn', el).addEventListener('click', function () { closeLogin({ ui: true }); });

    function spinner() { return '<div class="tload"><span class="spin" aria-hidden="true"></span></div>'; }
    function oops(pane, again) {
      pane.innerHTML = '<div class="tempty"><p>' + esc(T.err_generic) + '</p><button type="button" class="btn ghost pn-retry">' + esc(T.retry) + '</button></div>';
      $('.pn-retry', pane).onclick = again;
    }

    // Language: the header's language links, each opening this page in that language on Profile.
    function language() {
      P.language.innerHTML = '<div class="mlist pn-langs">' + $$('.top .lang .menu a').map(function (a) {
        var on = a.hasAttribute('aria-current');
        return '<a class="mi' + (on ? ' on' : '') + '" href="' + esc(a.getAttribute('href')) + '#login" hreflang="' + esc(a.getAttribute('hreflang') || '') + '"'
          + (on ? ' aria-current="true"' : '') + '><span class="mi-ic flagbox">' + ($('.flag', a) ? $('.flag', a).outerHTML : '') + '</span>'
          + '<span class="mi-t">' + esc($('span', a).textContent) + '</span><span class="mi-v">' + (on ? IC.ok : '') + '</span></a>';
      }).join('') + '</div>';
    }

    // Help: the home page's questions and answers, then where to write.
    function help() {
      if (P.help._lang === T.lang) return;
      P.help._lang = T.lang;
      P.help.innerHTML = spinner();
      var fromPage = function (pg) { return $$('#faq details', pg); };
      var have = page && $('#faq', page) ? Promise.resolve(fromPage(page).map(function (x) { return x.cloneNode(true); }))
        : sitePart('').then(fromPage);
      have.then(function (qs) {
        if (!qs.length) throw new Error('No questions');
        P.help.innerHTML = '<div class="pn-faq"></div><p class="pn-note">' + esc(T.pn_help_more).replace('{email}',
          '<a href="mailto:support@car2door.eu">support@car2door.eu</a>').replace('{report}', '<a href="#report">' + esc(T.pn_report) + '</a>')
          .replace('{legal}', '<a href="mailto:support@car2door.eu">support@car2door.eu</a>') + '</p>';
        qs.forEach(function (q) { q.open = false; $('.pn-faq', P.help).appendChild(q); });
      }).catch(function () { P.help._lang = null; oops(P.help, help); });
    }

    // A legal page, or Join Transporters: its own page's content, fetched once per language.
    function doc(name) {
      var key = T.home + name;
      if (P.doc._key === key) return docTitle();
      P.doc._key = key;
      P.doc.innerHTML = spinner();
      P.doc.scrollTop = 0;
      sitePart(name).then(function (pg) {
        var a = $('article.legal', pg);
        if (!a) throw new Error('Not a legal page');
        if (P.doc._key !== key) return;
        P.doc.innerHTML = '';
        P.doc.appendChild(a);
        docTitle();
      }).catch(function () { P.doc._key = null; oops(P.doc, function () { doc(name); }); });
    }
    function docTitle() {
      var h = $('article.legal h1', P.doc), v = viewOf(view);
      if (h && v && v.pane === 'doc') h2.textContent = h.textContent;
    }
    function join() {
      var key = T.home + 'join';
      if (P.join._key === key) return;
      P.join._key = key;
      P.join.innerHTML = spinner();
      sitePart('join').then(function (pg) {
        var box = $('.join-inner', pg), data = $('#join-data', pg), form = box && $('form.frame', box);
        if (!form || !data || P.join._key !== key) throw new Error('Not the Join page');
        form.removeAttribute('id'); // the page /join has its own
        P.join.innerHTML = '';
        P.join.appendChild(box);
        initJoin(form, JSON.parse(data.textContent));
      }).catch(function () { P.join._key = null; oops(P.join, join); });
    }

    function showView(instant) {
      var v = viewOf(view), signed = !!getSession(), was = shown, name = v.pane;
      if (v.auth && !signed) return;
      if (name === 'language') language();
      else if (name === 'help') help();
      else if (name === 'doc') doc(v.doc);
      else if (name === 'join') join();
      h2.textContent = name === 'me' ? T.pn_profile : name === 'join' ? T.pn_join
        : name === 'doc' ? T[DOC_T[v.doc]] : T['pn_' + name];
      if (name === 'doc') docTitle();
      var dir = !was ? 1 : depth(view) !== depth(was) ? (depth(view) > depth(was) ? 1 : -1) : TAB_ORDER(view) < TAB_ORDER(was) ? -1 : 1;
      shown = view;
      show(name, dir, instant);
    }
    function upArrow() {
      var v = viewOf(view);
      el.classList.toggle('has-up', !!parentOf(view) && !(v.auth && !getSession()));
    }

    function sync(instant) {
      var s = getSession(), v = viewOf(view);
      if (!s) el.classList.remove('fresh');
      if (s || !v.auth) showView(instant);
      else { shown = ''; h2.textContent = T.acct_h; if (!cur || !AUTH[cur.dataset.pane]) show(tab, -1, instant); }
      upArrow();
    }

    // Started on: another tab or step than Log in, or a field in use (the keyboard is up).
    function used() {
      var f = d.activeElement;
      return cur !== P.login || (!!f && f !== el && el.contains(f) && /^(INPUT|TEXTAREA)$/.test(f.tagName) && f.type !== 'radio');
    }

    return {
      el: el, lang: T.lang, sync: sync, used: used,
      // Back from /book (the page kept by the browser): Log in's button is no longer on its way.
      reset: function () { $$('form.em .go, .sso-btn', el).forEach(function (b) { busy(b, false); }); },
      // Shows the view for a panel address (see viewOf). Signed out, Log in shows first where the
      // view needs an account, and the view comes once signed in. The heading takes the focus when
      // the card slides to another view.
      route: function (h, instant) {
        var was = cur;
        view = h;
        sync(instant);
        if (cur !== was && was && !AUTH[was.dataset.pane] && !instant && el.isConnected && !el.classList.contains('off')) h2.focus({ preventScroll: true });
      }
    };
  }

  var acct = null;
  function account() {
    if (!acct || acct.lang !== T.lang) acct = Account();
    return acct;
  }
  // Which of the app's tabs a view belongs to: My trips, then Profile, then the rest.
  function TAB_ORDER(h) { return h.indexOf('#trips') === 0 ? 1 : h.indexOf('#login') === 0 ? 2 : 3; }

  // The Car2Door Pro app's store buttons (Join Transporters once sent; the home page's own are in
  // site/src/site-template.html).
  function driverBadges(ios, play) {
    var mark = '<span class="dmark" aria-hidden="true"><svg><use href="#mark"/></svg></span>';
    var one = function (small, store, url) {
      var inner = mark + '<span><small>' + esc(small) + '</small>' + store + '</span>';
      return '<a class="dstore" href="' + esc(url) + '" rel="noopener">' + inner + '</a>';
    };
    return '<div class="dstores">' + one(ios, 'App Store', DRIVER_APP.ios) + one(play, 'Google Play', DRIVER_APP.android) + '</div>';
  }

  // ---------------------------------------------------------------- the panel
  //
  // Its addresses are the views above. They form a stack, and so do their history entries: a
  // deeper view pushes the views between, its parent is the entry before it (au), and another
  // view of the same level (a tab, a sibling step) takes the entry's place, so Back and the back
  // arrow always go up one view. Entries pushed for the panel also carry ac: how many entries
  // back it was closed, when that is known, so closing it takes them all away.
  //
  // The panel is the account card in a frame over the page (.sheet): on computers on the right,
  // on phones the whole screen under the header. On a phone before signing in, Log in stands in
  // the home page's spot instead (like the app's first screen) until another view is opened.

  var loginOpen = false, sheet = null, scrim = null, tabbar = null;
  function acctHash(h) {
    h = h == null ? location.hash : h;
    return viewOf(h) ? h : '';
  }
  function here(h) { return location.pathname + location.search + (h || ''); }
  function deckOf(p) { return p && $('.deck', p); }
  function loginButton(on) { var b = $('.top .login'); if (b) b.classList.toggle('on', on); syncTabs(); }
  function closeLangMenus() { $$('details.lang[open]').forEach(function (x) { x.open = false; }); }
  function focusCard() { if (acct) acct.el.focus({ preventScroll: true }); }
  function inSheet() { return !!(acct && sheet && acct.el.parentNode === sheet); }
  // Where the card is: the home page's spot, or the card itself in the panel.
  function spot() { var p = acct.el.parentNode; return p && p.classList.contains('deck') ? p : acct.el; }

  function sheetBox() {
    if (!sheet) {
      scrim = d.createElement('div');
      scrim.className = 'scrim';
      scrim.hidden = true;
      scrim.addEventListener('click', function () { closeLogin({ ui: true }); });
      sheet = d.createElement('div');
      sheet.className = 'sheet';
      sheet.hidden = true;
      d.body.appendChild(scrim);
      d.body.appendChild(sheet);
    }
    return sheet;
  }
  // Once the panel is in, a phone shows the night map behind it instead of the page (like the
  // app's screens); the page comes back as the panel starts to leave (panel-over, landing.css).
  function openSheet(instant) {
    var sh = sheetBox();
    if (sh._end) sh._end();
    if (!sh.hidden) return root.classList.add('panel-over');
    sh.hidden = scrim.hidden = false;
    if (instant || !moves()) return root.classList.add('panel-over');
    var c = calm(), o = { duration: c ? 200 : 440, easing: EASE };
    sh.animate(c ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateX(105%)' }, { transform: 'none' }], o)
      .onfinish = function () { if (!sh.hidden && !sh._end) root.classList.add('panel-over'); };
    scrim.animate([{ opacity: 0 }, { opacity: 1 }], o);
  }
  function closeSheet(instant) {
    var sh = sheet;
    if (!sh || (sh.hidden && !sh._end)) return;
    root.classList.remove('panel-over');
    var a = null, b = null;
    var end = function () {
      if (sh._end !== end) return;
      sh._end = null;
      if (a) a.cancel();
      if (b) b.cancel();
      sh.hidden = scrim.hidden = true;
      $$('.acct-copy', sh).forEach(function (x) { sh.removeChild(x); });
    };
    sh._end = end;
    if (instant || !moves()) return end();
    var c = calm(), o = { duration: c ? 200 : 380, easing: EASE, fill: 'forwards' };
    a = sh.animate(c ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none' }, { transform: 'translateX(105%)' }], o);
    b = scrim.animate([{ opacity: 1 }, { opacity: 0 }], o);
    a.onfinish = end;
  }
  // The card goes into the panel. Coming from the home page's spot (a phone before signing in),
  // it leaves a still copy there, so nothing under the panel moves.
  function mountInSheet(instant) {
    var a = account(), sh = sheetBox(), from = a.el.parentNode;
    if (from !== sh) {
      // A copy left by the last panel (still sliding away), or the card of the language before.
      $$('.acct', sh).forEach(function (x) { sh.removeChild(x); });
      if (from && from.classList.contains('deck')) leaveCopy(a.el);
      else if (from) from.removeChild(a.el);
      setOn(a.el, true);
      a.el.classList.remove('gate');
      sh.appendChild(a.el);
    }
    a.route(acctHash() || '#login', true);
    openSheet(instant);
    syncTabs();
  }

  function mountInDeck(deck, instant) {
    var a = account(), copy = $('.acct-copy', deck);
    if (deck._end) deck._end();
    var from = a.el.parentNode;
    if (from && from !== deck) { if (from === sheet) leaveCopy(a.el); else from.removeChild(a.el); } // the panel slides away with a copy
    if (copy) { // back from the panel: in place of its still copy
      setOn(a.el, true);
      deck.replaceChild(a.el, copy);
    } else if (from !== deck) {
      setOn(a.el, false);
      deck.appendChild(a.el);
    }
    a.route(acctHash() || '#login', true);
    a.el.classList.toggle('gate', gated());
    if (deck._front === a.el) return;
    swap(deck, $('.book', deck), a.el, 1, instant, function () {
      if (deck._front === a.el && gated()) setSolo(deck, true, instant);
    });
  }
  // A still copy of the card where it was (the home page's spot while the card is in the panel,
  // or the panel while it slides away after the card went back to the spot).
  function leaveCopy(el) {
    if (!el.isConnected) return;
    var c = el.cloneNode(true);
    $$('[id], [name]', c).forEach(function (x) { x.removeAttribute('id'); x.removeAttribute('name'); });
    c.classList.add('acct-copy');
    c.setAttribute('inert', '');
    c.setAttribute('aria-hidden', 'true');
    el.parentNode.replaceChild(c, el);
  }
  // Signed in while the card was in the panel: the home page's spot gets Book your trip back.
  function restoreBook(deck) {
    var copy = $('.acct-copy', deck), book = $('.book', deck);
    if (deck._end) deck._end();
    if (copy) deck.removeChild(copy);
    deck.classList.remove('solo');
    setOn(book, true);
    deck._front = book;
    relayoutMap();
  }
  // Book your trip comes back into the home page's spot. Once the account card has slid away it
  // leaves the spot, so the booking card keeps its own height. On phones, after signing in on
  // the card that stood alone there, Book your trip comes next (from the right) and the spot
  // grows to it.
  function toBook(deck, instant) {
    var a = acct;
    if (deck._end) deck._end();
    var solo = deck.classList.contains('solo');
    a.el.classList.remove('gate');
    swap(deck, a.el, $('.book', deck), solo ? 1 : -1, instant, function () {
      deck.classList.remove('solo');
      if (!loginOpen && a.el.parentNode === deck) deck.removeChild(a.el);
    }, solo ? deck.offsetHeight : null);
  }
  // Phones before signing in: the account card alone in the spot, at its own height.
  function setSolo(deck, on, instant) {
    if (deck.classList.contains('solo') === on) return;
    var h0 = deck.offsetHeight;
    deck.classList.toggle('solo', on);
    if (!instant) fit(deck, h0);
    relayoutMap();
  }
  // Signed out on a phone, the home page showed Log in / Create account first, like the app. No
  // more (D114): Book your transport is /book's frame in every language, the questions come first and
  // its own Log in at Book, inside the card; the menu shows on every page.
  function gated() { return false; }
  // Puts the right card in the home page's spot: the account card while a phone visitor hasn't
  // signed in (or is being welcomed there), else Book your trip. Run when the page is shown,
  // when the session changes and when the window crosses the phone width. While the card is in
  // the panel the spot waits (closeLogin puts it right).
  function syncDeck(instant) {
    var deck = deckOf(page);
    syncTabs();
    if (!deck || inSheet()) return;
    var g = gated();
    if (g && !(acct && deck._front === acct.el)) mountInDeck(deck, instant);
    var a = acct;
    if (!a || deck._front !== a.el) return;
    var fresh = a.el.classList.contains('fresh') && !!getSession(), solo = deck.classList.contains('solo'), h = acctHash();
    if (!g && !loginOpen) {
      if (fresh) loginOpen = true; // just signed in on it: the welcome shows, then signedIn() moves on to Book your trip
      else if (bookSession() || !a.used()) { loginButton(false); return toBook(deck, instant); }
      else { // the layout widened (a phone turned sideways) mid sign-in: it moves into the panel
        loginOpen = true;
        history.replaceState(history.state, '', here('#login'));
        mountInSheet(true);
        return restoreBook(deck);
      }
    }
    // No back arrow during the welcome either: it moves on by itself. Signed in on the way to My
    // trips, the card takes the spot's full height at once (the list scrolls inside it).
    var alone = g || (fresh && solo && (!h || h === '#login'));
    a.el.classList.toggle('gate', alone);
    if (!deck._end) setSolo(deck, alone, instant);
    loginButton(true);
  }
  // The home page's booking card comes back when the page is shown again.
  function resetDeck(p) {
    var deck = deckOf(p);
    if (!deck) return;
    if (deck._end) deck._end();
    $$('.acct', deck).forEach(function (x) { x.classList.remove('gate'); deck.removeChild(x); });
    deck.classList.remove('solo');
    setOn($('.book', deck), true);
    deck._front = null;
  }
  // Scrolls the home page's card spot into view (phones show it below the headline).
  // instant: when the page opens on the card (a #login link).
  function reveal(el, instant) {
    var r = el.getBoundingClientRect(), top = headerH(), y = window.scrollY + r.top - top - 12;
    if (r.top < top || r.top > window.innerHeight * 0.45) {
      if (instant) jump(y);
      else window.scrollTo({ top: y, behavior: calm() ? 'auto' : 'smooth' });
    }
  }

  // Signed out, Log in / Create account (#login: the header button, Profile in the menu, a link)
  // is the booking frame's own Log in, inside the home page's card (D114): true when it took the
  // view. The address loses its #login, an open panel closes and the card comes into view; from
  // another page it goes home first, where #login comes here again.
  function frameLogin(h) {
    if (h !== '#login' || bookSession() || getSession()) return false;
    var deck = deckOf(page), book = deck && $('.book', deck), bk = book && book._bk;
    if (!bk || !bk.signIn) {
      if (routing) navigate(T.home + '#login', { push: true, dir: -1 }); else location.assign(T.home + '#login');
      return true;
    }
    if (acctHash() === '#login') history.replaceState(Object.assign({}, history.state, { au: null, ac: null }), '', here());
    if (loginOpen) closeLogin({ ui: true, focus: false });
    reveal(book);
    bk.signIn();
    return true;
  }

  // The panel on a view (Profile, or Log in, unless o.view says otherwise). On a phone before
  // signing in, a view that needs an account shows Log in in the home page's spot.
  function openLogin(o) {
    o = o || {};
    var deck = deckOf(page), h = o.view || '#login', v = viewOf(h);
    if (frameLogin(h)) return;
    if (bookPath(h)) return openBook(bookPath(h), { replace: o.fromUrl });
    if (loginOpen) return o.fromUrl ? routeView(h) : goAccount(h);
    var inDeck = !!deck && gated() && v.auth && !inSheet();
    if (inDeck && !o.fromUrl && h === '#login') { // phones: the card is already there, Log in first
      syncDeck(true);
      reveal(deck, o.instant);
      return focusCard();
    }
    if (!o.fromUrl && acctHash() !== h) {
      if (o.replace) history.replaceState(Object.assign({}, history.state, { au: null, ac: null }), '', here(h));
      else pushViews('', h);
    }
    loginOpen = true;
    loginButton(true);
    closeLangMenus();
    if (inDeck) {
      mountInDeck(deck, o.instant);
      reveal(deck, o.instant);
    } else mountInSheet(o.instant);
    focusCard();
  }
  // Pushes the history entries for the views from `from` (a view above h, or none) down to h.
  // The booking card stays on its step in all of them.
  function pushViews(from, h) {
    var st = history.state || {}, ac = from ? st.ac : 0, segs = h.split('/');
    history.replaceState(Object.assign({}, st, { y: window.scrollY }), '');
    for (var i = depth(from); i < segs.length; i++) {
      if (ac != null) ac++;
      history.pushState({ dv: stamp(), y: 0, bk: st.bk, au: i > 0, ac: ac }, '', here(segs.slice(0, i + 1).join('/')));
    }
  }
  // The views that need an account are the app's at /book, its one sign-in: My trips, a trip,
  // Profile and its steps open there (signed out, the app shows its Log in first), and so does
  // Feedback (Profile's Feedback). #login is the account card's Log in until then.
  var BOOK_VIEWS = { trips: 'trips', me: 'profile', details: 'edit-profile', invoices: 'invoices', invite: 'profile', delete: 'profile', feedback: 'profile' };
  function bookPath(h) {
    var v = viewOf(h);
    if (!v || !(BOOK_VIEWS[v.pane] || v.pane === 'trip') || (v.pane === 'me' && !bookSession())) return '';
    return '/book/' + (v.pane === 'trip' ? 'order/' + v.id : BOOK_VIEWS[v.pane]);
  }
  // Leaves for the app at /book, with a trip typed on the booking card (the app keeps it through
  // its Log in: src/lib/booking-link.ts). signIn: the account card's email (and name), for the
  // app's Log in to send the code to (takeSignIn there). replace: the address held a view of the
  // site's own (typed, an old link, Back onto it), so Back from the app skips it instead of coming
  // here to be sent on again.
  function openBook(path, o) {
    o = o || {};
    if (o.signIn) {
      try { sessionStorage.setItem('car2door.sign-in', JSON.stringify(Object.assign({ at: Date.now() }, o.signIn))); } catch (e) {}
    }
    cancelAutoClose();
    var bk = curBook(), url = path + ((bk && bk.query()) || '');
    if (o.replace) location.replace(url); else location.assign(url);
  }
  // Report content (the DSA notice, Art. 16): /book has no page for it, so it is a mail to support@
  // with the notice's points to fill in, in the visitor's language. Anyone can send it, account or not.
  function reportMail() {
    var asks = [T.pn_rep_where, T.pn_rep_reason + ' (' + T.pn_rep_illegal + ' / ' + T.pn_rep_terms + ')', T.pn_rep_details,
      T.pn_rep_law, T.pn_rep_name];
    var body = asks.join('\r\n\r\n\r\n') + '\r\n\r\n\r\n' + T.pn_rep_faith + '\r\n';
    return 'mailto:support@car2door.eu?subject=' + encodeURIComponent(T.pn_report) + '&body=' + encodeURIComponent(body);
  }
  // Shows a view in the panel; a view opened from the card in the home page's spot moves it
  // into the panel (a phone before signing in keeps Log in there).
  function routeView(h) {
    var deck = deckOf(page);
    if (!inSheet() && !(deck && acct && acct.el.parentNode === deck && gated() && viewOf(h).auth)) return mountInSheet();
    acct.route(h);
    syncTabs();
  }
  // Another view (a link to #login, #trips, a trip, a Profile step, a legal page...). Opens the
  // panel if it is closed.
  function goAccount(h) {
    if (bookPath(h)) return openBook(bookPath(h));
    if (frameLogin(h)) return;
    if (!loginOpen) return openLogin({ view: h });
    var now = acctHash(), st = history.state || {};
    if (h !== now && routing) {
      if (!now || under(h, now)) pushViews(now, h);
      else if (parentOf(now) === h && st.au) return history.back(); // popstate shows it
      else history.replaceState(Object.assign({}, st, { au: parentOf(h) && parentOf(h) === parentOf(now) ? st.au : null }), '', here(h));
    }
    routeView(h);
    if (!inSheet()) reveal(spot());
  }
  // The back arrow: up one view (a trip to My trips, a Profile step to Profile); from a view at
  // the top, or from Log in, the panel closes.
  function accountBack() {
    var now = acctHash(), up = parentOf(now), st = history.state || {};
    if (!up || (viewOf(now).auth && !getSession())) return closeLogin({ ui: true });
    if (routing && st.au) return history.back(); // popstate shows the view above
    goAccount(up);
  }
  // The header button: Log In / Create Account opens the card's Log in; the first name, once
  // signed in at /book, the app's Profile (bookPath). From any other view it goes to Log in, and
  // when the panel already shows that, it closes it. A double click opens it once; a card scrolled out of sight is brought back instead.
  var tapAt = 0;
  function accountButton() {
    var quick = Date.now() - tapAt < 600;
    tapAt = Date.now();
    if (!loginOpen) return openLogin();
    if (quick) return;
    if (acctHash() && acctHash() !== '#login') return goAccount('#login');
    if (!inSheet()) {
      var r = acct.el.getBoundingClientRect();
      if (r.bottom < headerH() + 80 || r.top > window.innerHeight - 80) { reveal(spot()); return focusCard(); }
    }
    closeLogin({ ui: true });
  }

  function closeLogin(o) {
    o = o || {};
    if (!loginOpen) return;
    cancelAutoClose();
    // Escape, the back arrow or the header button: keyboard focus goes back to the header button.
    if (o.ui && o.focus !== false) { var b = $('.top .login'); if (b) b.focus({ preventScroll: true }); }
    if (o.ui && acctHash()) {
      var st = history.state || {};
      if (routing && st.ac > 0) { history.go(-st.ac); return; } // popstate closes it, so Back doesn't reopen it
      history.replaceState(Object.assign({}, st, { au: null, ac: null }), '', here());
    }
    loginOpen = false;
    loginButton(false);
    var a = acct, deck = deckOf(page);
    if (a && inSheet()) {
      closeSheet(o.instant);
      if (deck && gated()) mountInDeck(deck, true); // a phone before signing in: Log in in the spot again
      else if (deck && $('.acct-copy', deck)) restoreBook(deck);
    } else if (a && deck && a.el.parentNode === deck) {
      if (gated()) syncDeck(o.instant); else toBook(deck, o.instant); // phones stay on the card until signed in
    }
    if (a) setTimeout(function () { if (!loginOpen) a.el.classList.remove('fresh'); }, 600);
    var bk = curBook();
    if (bk) bk.loginClosed();
  }

  // The URL changed (Back, Forward, a typed #hash): the panel follows it.
  function syncLogin() {
    var h = acctHash();
    if (frameLogin(h)) return;
    if (h && bookPath(h)) openBook(bookPath(h), { replace: true });
    else if (h && !loginOpen) openLogin({ fromUrl: true, view: h });
    else if (!h && loginOpen) closeLogin();
    else if (h) routeView(h);
  }

  // The panel's slide back after a sign-in on the card, which no longer starts (the sign-in is
  // /book's); tapping anything in the card, or leaving the page, cancels it.
  var autoClose = 0;
  function cancelAutoClose() { clearTimeout(autoClose); autoClose = 0; }

  // ---------------------------------------------------------------- the app's menu
  //
  // New trip, My trips and Profile, as in the client app (a floating bar, the open one in gold).
  // New trip is Book your trip on the home page; the others open the app at /book (Profile is the
  // card's Log in until then). Phones show it once
  // signed in, like the app (before, Log in is the first screen).
  var TABS = [
    ['new', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 7.5v9M7.5 12h9" stroke="#0A1122" stroke-width="2.2" stroke-linecap="round"/></svg>'],
    ['trips', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 9.5h17M8 3v3.5M16 3v3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5h11a3 3 0 0 1 3 3v1.5h-17V8a3 3 0 0 1 3-3zM3.5 11h17v6.5a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z" fill="currentColor"/><path d="M8 3v3.5M16 3v3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.3h.01M12 17.3h.01" stroke="#0A1122" stroke-width="2.4" stroke-linecap="round"/></svg>'],
    ['me', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6.3 18.6c1.3-2.2 3.3-3.3 5.7-3.3s4.4 1.1 5.7 3.3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><circle cx="12" cy="10" r="3.4" fill="#0A1122"/><path d="M6 18.8c1.4-2.4 3.5-3.6 6-3.6s4.6 1.2 6 3.6" fill="#0A1122"/></svg>']
  ];
  function syncTabs() {
    if (!tabbar) return;
    if (tabbar._lang !== T.lang) {
      tabbar._lang = T.lang;
      tabbar.setAttribute('aria-label', T.pn_profile);
      var href = { new: T.home, trips: '#trips', me: '#login' }, label = { new: T.pn_new, trips: T.pn_trips, me: T.pn_profile };
      tabbar.innerHTML = TABS.map(function (t) {
        return '<a href="' + esc(href[t[0]]) + '" data-tab="' + t[0] + '"><span class="chip"><i class="o">' + t[1] + '</i><i class="f">' + t[2] + '</i></span>'
          + '<span>' + esc(label[t[0]]) + '</span></a>';
      }).join('');
    }
    var h = loginOpen && inSheet() ? acctHash() || '#login' : '', on = !h ? 'new' : h.indexOf('#trips') === 0 ? 'trips' : h.indexOf('#login') === 0 ? 'me' : '';
    $$('a', tabbar).forEach(function (a) {
      var x = a.dataset.tab === on;
      a.classList.toggle('on', x);
      if (x) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    tabbar.hidden = gated() || root.classList.contains('app-view');
    root.classList.toggle('has-tabs', !tabbar.hidden);
    clearCard();
  }
  // On a computer the bar slides away while it would lie over the booking card (or the account
  // card in its place), as when the home page opens on a screen up to about 900 px tall, and comes
  // back once the card has scrolled clear of it. An open panel keeps it: the panel ends above it.
  // Phones keep it where it is (the pages leave room under their last line: .has-tabs #stage),
  // except over the booking frame (D114), whose Continue is at the card's foot.
  // The frame eases to each slide's height (BookFrame), so the card is judged by the height it is
  // easing to, and an aside bar comes back only once the card has kept its height for QUIET ms:
  // the app's first slide grows as it loads, and the bar had come out under the card for about two
  // seconds of each load and gone again, or stayed aside although the card ended above it.
  var clearing = 0, resting = 0, QUIET = 700;
  function clearCard() {
    if (clearing) return;
    clearing = requestAnimationFrame(function () { clearing = 0; placeBar(); });
  }
  function placeBar() {
    if (!tabbar) return;
    var deck = !(loginOpen && inSheet()) && page && deckOf(page), over = false, wait = 0;
    var card = deck && $$('.card', deck).filter(function (c) { return !c.classList.contains('off') && c.getClientRects().length; })[0];
    if (card && (!PHONE.matches || card.classList.contains('framed'))) {
      var r = card.getBoundingClientRect(), bottom = r.bottom, frame = card.classList.contains('framed') && $('.bk-frame', card);
      if (frame && frame.style.height) bottom += parseFloat(frame.style.height) - frame.getBoundingClientRect().height;
      if (frame && card._sized) wait = card._sized + QUIET - Date.now();
      var w = Math.min(400, window.innerWidth - 32), left = (window.innerWidth - w) / 2;
      var top = window.innerHeight - 16 - 68; // where the bar rests (landing.css .tabbar)
      over = bottom > top && r.top < window.innerHeight - 16 && r.left < left + w && r.right > left;
    }
    if (!over && wait > 0 && tabbar.classList.contains('aside')) {
      over = true;
      clearTimeout(resting);
      resting = setTimeout(clearCard, wait);
    }
    tabbar.classList.toggle('aside', over);
  }
  window.addEventListener('scroll', clearCard, { passive: true });
  window.addEventListener('resize', clearCard);
  // New trip: Book your trip on the home page (the panel closes); from another page, home.
  function newTrip() {
    var deck = deckOf(page);
    if (!deck) {
      if (routing) navigate(T.home, { push: true, dir: -1 }); else location.assign(T.home);
      return;
    }
    if (loginOpen && inSheet()) closeLogin({ ui: true, focus: false });
    reveal(deck);
  }
  // A link to Join Transporters or a legal page opens its panel; under Profile or Join
  // Transporters a legal page is one of their steps, so the back arrow returns there.
  function panelOf(u) {
    var m = new RegExp('^/(?:(' + LANGS + ')/)?(join|terms|privacy|cookies|transporter-terms|delete-account)(?:\\.html)?$').exec(u.pathname);
    if (!m || (m[1] ? '/' + m[1] + '/' : '/') !== T.home) return '';
    if (m[2] === 'join') return '#join';
    var top = loginOpen && inSheet() ? (acctHash() || '').split('/')[0] : '';
    return (top === '#login' || top === '#join' ? top + '/' : '#') + m[2];
  }

  // ---------------------------------------------------------------- router

  // Home, /join, the legal pages, the lane pages and a transport company's page (d/<name>), in
  // every language (/ro/, /ro/join, /ro/terms, /ro/transport-auto-germania-romania, /ro/d/<name>, ...).
  var SITE = new RegExp('^/(?:(?:' + LANGS + ')/)?(?:index\\.html|(?:join|terms|privacy|cookies|transporter-terms|delete-account|[a-z]+(?:-[a-z]+){2,}|d/[a-z0-9-]+)(?:\\.html)?)?$');
  var routing = !!(window.fetch && window.DOMParser && history.pushState && window.URLSearchParams);
  var htmlCache = {}, screens = {}, ys = {}, meta = null, curKey = '', hIdx = 0, navSeq = 0;

  function anchor(p, hash) { try { return p.querySelector(hash); } catch (e) { return null; } }
  function yOf(el) {
    while (el.parentElement && !el.getClientRects().length) el = el.parentElement; // #book while the account card stands in for it
    return Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerH() - 8);
  }

  // A link to one of the site's own pages, or null.
  function sitePage(a) {
    if (!a || !a.href || a.hasAttribute('download') || (a.target && a.target !== '_self')) return null;
    var u;
    try { u = new URL(a.href, location.href); } catch (e) { return null; }
    return u.origin === location.origin && SITE.test(u.pathname) ? u : null;
  }
  function stamp() { hIdx = Math.max(hIdx + 1, Date.now()); return hIdx; }
  // A link to the page we are on. Visitors from ads and social links arrive with ?fbclid=,
  // ?gclid= or ?utm_..., while the header links have no query: same page all the same.
  function samePage(u) { return u.pathname === location.pathname && (!u.search || u.search === location.search); }

  function load(key) {
    if (!htmlCache[key]) {
      htmlCache[key] = fetch(key, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok || !/text\/html/.test(r.headers.get('content-type') || '')) throw new Error('HTTP ' + r.status);
        return r.text().then(function (text) { return { text: text, url: r.url }; });
      });
      htmlCache[key].catch(function () { delete htmlCache[key]; });
    }
    return htmlCache[key];
  }
  function metaOf(doc) {
    var bar = doc.querySelector('.top .bar'), desc = doc.querySelector('meta[name=description]');
    var can = doc.querySelector('link[rel=canonical]');
    return {
      lang: doc.documentElement.lang, title: doc.title, desc: desc ? desc.content : '',
      canon: can ? can.getAttribute('href') : '', bar: bar.innerHTML, menu: $('.lang .menu', bar).innerHTML,
      cur: $$('nav > a', bar).map(function (a) { return a.hasAttribute('aria-current'); }), t: readT(doc)
    };
  }
  function parse(res) {
    var doc = new DOMParser().parseFromString(res.text, 'text/html'), main = doc.getElementById('page');
    if (!main || !doc.querySelector('.top .bar .lang .menu')) throw new Error('Not a site page');
    var u = new URL(res.url, location.href);
    return { key: u.pathname + u.search, meta: metaOf(doc), page: d.adoptNode(main) };
  }

  // Title, language, description and the header's language links for the next page.
  function applyChrome(m) {
    d.title = m.title;
    root.lang = m.lang;
    var desc = $('meta[name=description]'), can = $('link[rel=canonical]'), bar = $('.top .bar');
    if (desc) desc.content = m.desc;
    if (can && m.canon) can.setAttribute('href', m.canon);
    if (m.lang !== meta.lang) {
      bar.innerHTML = m.bar; // another language: new labels, same place
      T = m.t;
      authChanged(true);
    } else {
      $('.lang .menu', bar).innerHTML = m.menu;
      $$('nav > a', bar).forEach(function (a, i) {
        if (m.cur[i]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
    }
    closeLangMenus();
    meta = m;
  }

  // Keeps the page we are leaving (and where it was scrolled to) for Back and Forward.
  function leave() {
    ys[hIdx] = window.scrollY;
    screens[hIdx] = { key: curKey, meta: meta, page: page };
    var keys = Object.keys(screens).map(Number).sort(function (x, y) { return y - x; });
    keys.slice(12).forEach(function (k) { delete screens[k]; });
  }

  function navigate(href, o) {
    var u = new URL(href, location.href), key = u.pathname + u.search, seq = ++navSeq;
    if (o.push) { leave(); history.replaceState(Object.assign({}, history.state, { y: ys[hIdx] }), ''); }
    var kept = o.pop && screens[hIdx];
    var ready = kept && kept.key === key ? Promise.resolve(kept) : load(key).then(parse);
    ready.then(function (next) {
      if (seq !== navSeq) return;
      if (o.push) history.pushState({ dv: stamp(), y: 0 }, '', next.key + u.hash);
      if (o.replace) history.replaceState(Object.assign({}, history.state, { y: 0 }), '', next.key + u.hash);
      arrive(next, o.dir, u.hash, o.y || 0);
    }).catch(function () {
      if (seq !== navSeq) return;
      if (o.push) location.assign(href); else if (o.replace) location.replace(href); else location.reload();
    });
  }

  // Screen readers hear the new page's title. Keyboard focus moves to the new page's heading
  // when it was on the page that left (a footer or legal link) or nowhere.
  var live = null;
  function announce(text) {
    if (!live) {
      live = d.createElement('div');
      live.className = 'sr-only';
      live.setAttribute('aria-live', 'polite');
      d.body.appendChild(live);
    }
    live.textContent = '';
    setTimeout(function () { live.textContent = text; }, 80);
  }
  function focusPage(p, old) {
    var a = d.activeElement;
    if (a && a !== d.body && a.isConnected && !(old && old.contains(a))) return;
    var h = $('h1', p) || p;
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }

  function arrive(next, dir, hash, y) {
    var from = screen, prev = page, open = acctHash(hash);
    loginOpen = false;
    closeSheet(true); // a panel over the page that leaves goes with it
    loginButton(false);
    applyChrome(next.meta);
    page = next.page;
    curKey = next.key;
    syncAppView();
    syncTabs();
    if (!open && hash && !y) y = function () { var el = anchor(page, hash); return el ? yOf(el) : 0; };
    syncDeck(true);
    slideScreen(from, page, dir, y, function () { if (prev !== page) resetDeck(prev); });
    initPage(page, true);
    renderInvite();
    if (open) openLogin({ fromUrl: true, instant: true, view: open }); // Back or Forward onto an open panel, or a language picked in Profile
    else focusPage(page, from);
    announce(d.title);
  }

  function onClick(e) {
    $$('details.lang[open]').forEach(function (x) { if (!x.contains(e.target)) x.open = false; });
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var app = a.hasAttribute('data-driver-app') && driverStore();
    if (app) { // phones: the browser follows the link to the store (and it is /join again right after)
      cancelAutoClose();
      var href = a.getAttribute('href');
      a.setAttribute('href', app);
      setTimeout(function () { a.setAttribute('href', href); });
      return;
    }
    if (a.getAttribute('href') === '#report') { // Report content: the browser follows it as a mail to support@
      a.setAttribute('href', reportMail());
      setTimeout(function () { a.setAttribute('href', '#report'); });
      return;
    }
    if (a.hasAttribute('data-login')) { e.preventDefault(); accountButton(); return; }
    if (a.dataset.tab === 'new') { e.preventDefault(); newTrip(); return; }
    var u = sitePage(a);
    if (!u) { cancelAutoClose(); return; } // leaving for /book or another site: nothing may pull us back
    var pv = !samePage(u) && routing && panelOf(u);
    if (pv) { e.preventDefault(); goAccount(pv); return; } // Join Transporters or a legal page: its panel
    if (samePage(u)) { // this page
      if (acctHash(u.hash)) { e.preventDefault(); goAccount(acctHash(u.hash)); return; } // a view of the account card
      if (!u.hash) {
        e.preventDefault();
        if (loginOpen) closeLogin({ ui: true, focus: false });
        else window.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
        return;
      }
      // An #anchor on this page: scroll to it (no page change), keeping our state in history.
      var target = anchor(page, u.hash);
      if (!target || screen !== page || !routing) return;
      e.preventDefault();
      if (loginOpen) closeLogin();
      var y = yOf(target);
      history.replaceState(Object.assign({}, history.state, { y: window.scrollY }), '');
      history.pushState({ dv: stamp(), y: y, bk: (history.state || {}).bk }, '', u.hash);
      window.scrollTo({ top: y, behavior: calm() ? 'auto' : 'smooth' });
      return;
    }
    if (!routing) { cancelAutoClose(); return; }
    e.preventDefault();
    navigate(u.href, { push: true, dir: 1 });
  }

  function onPop(e) {
    var st = e.state || {}, to = st.dv;
    if (location.pathname + location.search === curKey) { // only the #hash changed, or a booking step
      var was = loginOpen, bk = curBook();
      if (to != null) hIdx = to;
      syncLogin();
      if (bk && bk.pop((history.state || {}).bk || 'trip')) return;
      if (!was && !loginOpen && st.y != null) window.scrollTo({ top: st.y, behavior: calm() ? 'auto' : 'smooth' });
      return;
    }
    var dir = to != null && to < hIdx ? -1 : 1;
    leave();
    if (to != null) hIdx = to;
    navigate(location.href, { pop: true, dir: dir, y: ys[hIdx] != null ? ys[hIdx] : st.y || 0 });
  }

  // The Car2Door Pro app's page in the store this phone uses, or '' (computers, tablets in the
  // two-column layout and other phones keep the Join Transporters form). iPads asking for the
  // desktop site say Macintosh, but have a touch screen.
  function driverStore() {
    if (!DRIVER_APP.phones || !HANDHELD.matches) return '';
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return DRIVER_APP.ios;
    if (/Android/.test(ua)) return DRIVER_APP.android;
    return '';
  }

  // Fetches a page as soon as a pointer or finger lands on its link.
  function warm(e) {
    var a = e.target.closest && e.target.closest('a'), u = a && sitePage(a);
    if (u && !samePage(u)) load(u.pathname + u.search);
  }

  // ---------------------------------------------------------------- language card

  // Every visit: before anything else a visitor who is not signed in picks a language, like the
  // apps at each start (src/components/language-sheet.tsx). A card in the middle of the page,
  // under it a white veil that softens the page; the twelve languages in their own words (the
  // header's language menu: same order, flags and links), the kept choice first and highlighted
  // (else the browser's own), and the question in that language (T.gate_q). Nothing behind it
  // can be clicked, scrolled or reached with the keyboard, and Escape doesn't close it. The pick
  // is kept where the apps keep theirs on the web (car2door.language, which the web app reads too:
  // one choice for the whole site) and marked for this visit (car2door.language-asked in
  // sessionStorage), then the site goes to this page in that language,
  // with its #panel. A visit is a tab that came from outside the site (typed in, a link from
  // elsewhere, an invite link); its reloads, and tabs opened from the site's own pages, are the
  // same visit. The language menu and Profile › Language keep the choice up to date. The page
  // stays plain HTML under the card, for search engines and visitors without JavaScript. Not
  // asked, this page's language kept: a page the apps opened (?app=1, already in the app's
  // language), a visitor signed in or back from a Google or Apple sign-in (they have been here
  // before), and a browser that keeps nothing (the card would
  // come back on every page). A visitor with a choice who isn't asked (signed in, or later in the
  // visit) and comes to an English page from outside the site (typed car2door.eu, an unprefixed
  // link) gets that page in their language; a /xx/ address stays as it is. The German, Dutch and
  // French pages (D62: privacy, cookies, "Is this booking real?") are neither covered nor left: the
  // card has none of those languages to offer, so the visitor is asked at another page's next load.
  var LANG_KEY = 'car2door.language';
  var LANG_ASKED = 'car2door.language-asked';
  var LANG_CODES = ['en'].concat(LANGS.split('|'));
  var LANG_PATH = new RegExp('^/(' + LANG_CODES.slice(1).join('|') + ')/');
  var gate = null;
  function keptLang() { var v = store.get(LANG_KEY); return LANG_CODES.indexOf(v) >= 0 ? v : null; }
  function keepLang(code) { if (LANG_CODES.indexOf(code) >= 0) store.set(LANG_KEY, code); }
  function askedThisVisit() { try { return sessionStorage.getItem(LANG_ASKED) === '1'; } catch (e) { return false; } }
  function markAsked() { try { sessionStorage.setItem(LANG_ASKED, '1'); } catch (e) {} }
  // Whether this browser keeps what the site stores, for good and for the visit (some private
  // modes refuse it).
  function storageKeeps() {
    try {
      localStorage.setItem('car2door-check', '1');
      sessionStorage.setItem('car2door-check', '1');
      var ok = localStorage.getItem('car2door-check') === '1' && sessionStorage.getItem('car2door-check') === '1';
      localStorage.removeItem('car2door-check');
      sessionStorage.removeItem('car2door-check');
      return ok;
    } catch (e) { return false; }
  }
  // A page the apps opened (openLegal, src/lib/legal-url.ts fromApp) says so with ?app=1. Read and
  // taken off the address before the page starts, like ?r=. A legal page (article.legal) opened so
  // shows no header buttons (Transporters, the language pill, Log in) and no bottom tabs, and so does
  // every legal page later in the visit (html.app-view; fix list 22): the reader is in the app, which
  // has its own. Any other page keeps them, so ?app=1 on the home page or a link from the site's own
  // booking card strips nothing (the reader on #362).
  var APP_VIEW = 'car2door.app-view';
  function appView() { try { return sessionStorage.getItem(APP_VIEW) === '1'; } catch (e) { return false; } }
  function isLegal(pg) { return !!(pg && $('article.legal', pg)); }
  function syncAppView() { root.classList.toggle('app-view', appView() && isLegal(page)); }
  function takeApp() {
    if (!window.URLSearchParams) return false;
    var q = new URLSearchParams(location.search);
    if (!q.has('app')) return false;
    if (isLegal(page)) try { sessionStorage.setItem(APP_VIEW, '1'); } catch (e) {}
    q.delete('app');
    var rest = q.toString();
    history.replaceState(history.state, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    return true;
  }
  function fromSite() {
    try { return !!d.referrer && new URL(d.referrer).origin === location.origin; } catch (e) { return false; }
  }
  // The first of the browser's languages (de, de-AT) the site has, or null.
  function browserLang() {
    var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < langs.length; i++) {
      var c = String(langs[i] || '').split(/[-_]/)[0].toLowerCase();
      if (LANG_CODES.indexOf(c) >= 0) return c;
    }
    return null;
  }

  // o: { app, signedIn, invite (an invite link, which
  // comes through 404.html: a new visit, though the address it came from is the site's) }.
  function langGate(o) {
    if (LANG_CODES.indexOf(root.lang) < 0) return;
    var here = root.lang, kept = keptLang(), hrefs = {}, outside = o.invite || !fromSite();
    var links = $$('.top .lang .menu a[hreflang]').filter(function (a) { return LANG_CODES.indexOf(a.getAttribute('hreflang')) >= 0; });
    links.forEach(function (a) { hrefs[a.getAttribute('hreflang')] = a.href; });
    if (o.app || (o.signedIn && !kept)) { if (!kept) keepLang(here); return; }
    if (kept && (o.signedIn || askedThisVisit() || !outside)) {
      if (kept !== here && hrefs[kept] && !LANG_PATH.test(location.pathname) && outside) goLang(kept, hrefs);
      return;
    }
    if (links.length < 2 || !storageKeeps()) return;
    var first = kept || browserLang(), q = T.gate_q || {}, ask = q[first] ? first : q[here] ? here : 'en';
    links.sort(function (a, b) { return (b.getAttribute('hreflang') === first) - (a.getAttribute('hreflang') === first); });

    var el = d.createElement('div');
    el.className = 'lgate';
    el.innerHTML = '<div class="lgate-card" role="dialog" aria-modal="true" aria-labelledby="lgate-h">'
      + '<span class="logo"><svg aria-hidden="true"><use href="#mark"/></svg></span>'
      + '<h2 id="lgate-h" lang="' + esc(ask) + '">' + esc(q[ask] || '') + '</h2>'
      + '<div class="lgate-list">' + links.map(function (a) {
        var c = a.getAttribute('hreflang'), flag = $('.flag', a);
        return '<button type="button" data-lang="' + esc(c) + '" lang="' + esc(c) + '"' + (c === first ? ' class="on"' : '') + '>'
          + (flag ? flag.outerHTML : '') + '<span>' + esc($('span', a).textContent) + '</span></button>';
      }).join('') + '</div></div>';

    // Everything else on the page is out of reach while the card is up, also what opens later
    // (the browser's Back can still change the #panel under it).
    var shut = [];
    var shutOut = function (x) {
      if (x === el || x.nodeType !== 1 || x.tagName === 'SCRIPT' || x.hasAttribute('inert')) return;
      x.setAttribute('inert', '');
      shut.push(x);
    };
    $$('body > *').forEach(shutOut);
    root.classList.add('lgated');
    d.body.appendChild(el);
    var watch = window.MutationObserver && new MutationObserver(function (list) {
      list.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, shutOut); });
      if (gate && !el.contains(d.activeElement)) $('button', el).focus({ preventScroll: true });
    });
    if (watch) watch.observe(d.body, { childList: true });
    gate = { el: el, shut: shut, watch: watch };
    var buttons = $$('button', el);
    buttons[0].focus({ preventScroll: true });

    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button[data-lang]');
      if (b) pickLang(b.getAttribute('data-lang'), hrefs);
    });
    // Arrows move between the languages (up and down by a row), Tab goes round inside the card.
    el.addEventListener('keydown', function (e) {
      var i = buttons.indexOf(d.activeElement), cols = 1;
      if (buttons[1] && buttons[1].offsetTop === buttons[0].offsetTop) cols = 2;
      var to = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
      if (to && i >= 0) {
        e.preventDefault();
        buttons[Math.min(buttons.length - 1, Math.max(0, i + to))].focus();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
      }
    });
  }
  // While the card is up: Escape does nothing (not even close a panel under it), and focus that
  // lands outside it goes back in.
  function gateKeys(e) {
    if (!gate || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  function gateFocus(e) {
    if (gate && !gate.el.contains(e.target)) $('button', gate.el).focus({ preventScroll: true });
  }

  function pickLang(code, hrefs) {
    if (!gate) return;
    keepLang(code);
    markAsked();
    var el = gate.el;
    if (gate.watch) gate.watch.disconnect();
    gate.shut.forEach(function (x) { x.removeAttribute('inert'); });
    root.classList.remove('lgated');
    gate = null;
    var gone = function () { if (el.parentNode) el.parentNode.removeChild(el); };
    var a = d.activeElement;
    if (a && el.contains(a)) a.blur(); // the page (or its panel) takes the focus next
    el.classList.add('out');
    if (moves() && !calm()) {
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }).onfinish = gone;
      setTimeout(gone, 400); // a tab in the background runs no animations
    } else gone();
    if (code === root.lang || !hrefs[code]) {
      if (loginOpen) focusCard(); else focusPage(page);
      return;
    }
    goLang(code, hrefs);
  }
  // This page in another language, with its #panel, in place of this one (no Back to it).
  function goLang(code, hrefs) {
    var href = hrefs[code].split(/[?#]/)[0] + location.search + location.hash;
    if (routing) navigate(href, { replace: true, dir: 1 });
    else location.replace(href);
  }

  // The header's language menu and Profile › Language: the visitor's new choice, for the site and /book.
  function langLinkClick(e) {
    var a = e.target.closest && e.target.closest('.lang .menu a[hreflang], .pn-langs a[hreflang]');
    if (a) keepLang(a.getAttribute('hreflang'));
  }

  // ---------------------------------------------------------------- start

  function start() {
    stage = $('#stage');
    page = $('#page');
    screen = page;
    if (!stage || !page) return;
    meta = metaOf(d);
    var invited = REFERRALS && /[?&]r=/.test(location.search); // for the language card (below), before takeRef takes it off
    takeRef();
    var fromApp = takeApp();
    syncAppView(); // a legal page opened from the apps: no language card either
    curKey = location.pathname + location.search;
    var st = history.state || {};
    hIdx = st.dv != null ? st.dv : stamp();
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    history.replaceState(Object.assign({}, st, { dv: hIdx }), '');

    // The site signs no one in (the app at /book does): the preview's made-up session it kept before
    // goes (STORE, never /book's key).
    store.del(STORE);
    store.del(NAME);
    initPage(page, false);
    tabbar = d.createElement('nav');
    tabbar.className = 'tabbar';
    placeBar(); // aside from the start where the card lies under it, not sliding away as the page opens
    d.body.appendChild(tabbar);
    authChanged(true);
    syncDeck(true);
    refresh().then(function (s) { if (s) fetchName(s); startRef(); });

    if (acctHash()) openLogin({ fromUrl: true, instant: true, view: acctHash() });
    else if (st.y && !location.hash) jump(st.y);
    // The visit's language card, over whatever the address opened.
    langGate({ app: fromApp || root.classList.contains('app-view'), signedIn: !!bookSession(), invite: invited });
    window.addEventListener('keydown', gateKeys, true);
    d.addEventListener('focusin', gateFocus);
    d.addEventListener('click', langLinkClick, true);

    d.addEventListener('click', onClick);
    d.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var open = $('details.lang[open]');
      if (open) { open.open = false; return; }
      if (loginOpen) closeLogin({ ui: true });
    });
    if (routing) {
      window.addEventListener('popstate', onPop);
      var lite = navigator.connection && navigator.connection.saveData;
      if (!lite) {
        d.addEventListener('pointerover', warm, { passive: true });
        d.addEventListener('touchstart', warm, { passive: true });
        d.addEventListener('focusin', warm);
      }
    }
    window.addEventListener('hashchange', syncLogin);
    d.addEventListener('submit', function (e) { if (!e.defaultPrevented) cancelAutoClose(); });
    window.addEventListener('pagehide', function () {
      cancelAutoClose();
      try { history.replaceState(Object.assign({}, history.state, { y: window.scrollY }), ''); } catch (e) {}
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted && acct) acct.reset();
      if (e.persisted) authChanged(); // back from /book, signed in or out there
    });
    window.addEventListener('storage', function (e) { if (e.key === BOOK_STORE || e.key === 'car2door.profile' || e.key === null) authChanged(); });
    // Turning a tablet or resizing the window across the phone width: the right card again.
    var crossed = function () { syncDeck(true); };
    if (PHONE.addEventListener) PHONE.addEventListener('change', crossed); else if (PHONE.addListener) PHONE.addListener(crossed);

    // The map dims a little as the page scrolls, so text over it stays easy to read.
    var bd = $('.backdrop'), raf = 0;
    var dim = function () {
      raf = 0;
      if (bd) bd.style.setProperty('--scrim', Math.min(1, window.scrollY / (window.innerHeight * 0.9)).toFixed(3));
    };
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(dim); }, { passive: true });
    dim();
  }

  start();
})();
