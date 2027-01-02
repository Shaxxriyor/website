/* READING_CDI progress tracker for the Reading and Listening Practice and Prediction pages.
   Signed-in students only: counts time while the page is visible and the
   student is active (or audio is playing), and saves the score as soon as the
   page shows one. Loaded by a <script> tag at the end of each test page. */
(function () {
  'use strict';
  // Marathon day pages and Reading Practice passages.
  var m = location.pathname.match(/marathon\/(reading|listening)\/day-(\d+)\.html$/);
  var pm = location.pathname.match(/practice\/reading\/(p([1-3])-[a-z0-9-]+)\.html$/);
  var lm = location.pathname.match(/practice\/listening\/(test-(\d{1,3}))\.html$/) ||
    // December–January Prediction, Listening: full tests, the same exam engine.
    location.pathname.match(/prediction\/listening\/(pred-l-(\d{1,2})-[a-z0-9-]+)\.html$/) ||
    // Listening Practice, WAVE folders: one part, 10 questions, the same exam engine.
    location.pathname.match(/practice\/listening\/(wave-(\d{1,2})-p[1-4]-[a-z0-9-]+)\.html$/);
  var predicted = /\/prediction\//.test(location.pathname);
  // December–January Prediction, Reading: full tests (3 passages), the Reading Practice engine with its timer.
  var rp = location.pathname.match(/prediction\/reading\/(pred-r-dj-(\d{1,2}))\.html$/);
  if ((!m && !pm && !lm && !rp) || !window.fetch) return;
  var kind = m ? 'marathon' : 'exercise';
  var skill = m ? m[1] : lm ? 'listening' : 'reading';
  var day = m ? parseInt(m[2], 10) : null;
  var item = pm ? pm[1] : lm ? lm[1] : rp ? rp[1] : null;
  var passageNo = pm ? pm[2] : null;
  var base = new URL('../../', location.href).href;

  // ---- "back to the site" button, for everyone ----
  var backTab = predicted ? 'prediction/' + skill : lm ? 'listening-practice' : 'reading-practice';
  function addBackButton() {
    if (document.getElementById('rcdi-back')) return;
    var a = document.createElement('a');
    a.id = 'rcdi-back';
    a.href = base + '#/' + backTab;
    a.setAttribute('aria-label', 'Back to READING_CDI');
    a.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>' +
      '<span>READING_CDI</span>';
    a.style.cssText =
      'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483000;display:inline-flex;' +
      'align-items:center;gap:7px;height:36px;padding:0 15px 0 12px;border-radius:999px;text-decoration:none;' +
      'font:600 12.5px/1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.06em;color:#fff;' +
      'background:rgba(29,27,26,.86);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 10px 24px -10px rgba(0,0,0,.5);' +
      'transition:transform .35s cubic-bezier(.34,1.56,.64,1),background-color .2s';
    // Listening tests have the candidate's name in the middle of their header:
    // the button goes to the top-left corner there instead.
    var shift = lm ? '' : 'translateX(-50%) ';
    if (lm) {
      a.style.left = '10px';
      a.style.top = '10px';
      a.style.transform = 'none';
    }
    a.onmouseenter = function () { a.style.transform = shift + 'translateY(-1px)'; a.style.background = 'rgba(29,27,26,.96)'; };
    a.onmouseleave = function () { a.style.transform = shift || 'none'; a.style.background = 'rgba(29,27,26,.86)'; };
    a.onmousedown = function () { a.style.transform = shift + 'scale(.95)'; };
    // Phones (and listening tests): a small round arrow so it doesn't cover the page header.
    if (lm || window.matchMedia('(max-width: 600px)').matches) {
      a.querySelector('span').style.display = 'none';
      a.style.width = a.style.height = '34px';
      a.style.padding = '0';
      a.style.justifyContent = 'center';
      a.style.top = lm ? '11px' : '8px';
    }
    document.body.appendChild(a);
  }
  if (document.body) addBackButton();
  else document.addEventListener('DOMContentLoaded', addBackButton);

  // ---- copy protection (deterrents: anything on screen can still be photographed) ----
  // Same for every test, Reading and Listening. Students may still select text with a mouse
  // (the tests use it for highlighting and notes) and copy what they typed themselves; copying
  // the material, right-click, dragging, select-all, saving, printing, view-source and the
  // developer-tools shortcuts are blocked.
  function inField(t) {
    return t && t.closest && t.closest('input, textarea, [contenteditable="true"]');
  }
  function block(e) {
    e.preventDefault();
    e.stopPropagation();
  }
  ['copy', 'cut'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (inField(e.target)) return;
      block(e);
      toast('Copying is turned off');
    }, true);
  });
  ['contextmenu', 'dragstart'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      if (!inField(e.target)) block(e);
    }, true);
  });
  document.addEventListener('keydown', function (e) {
    // e.code too: on a Russian or Uzbek keyboard layout Ctrl+C arrives as "с", not "c".
    var k = /^Key[A-Z]$/.test(e.code || '') ? e.code.slice(3).toLowerCase() : (e.key || '').toLowerCase();
    var mod = e.ctrlKey || e.metaKey;
    var devTools = e.key === 'F12' || (mod && (e.shiftKey || e.altKey) && (k === 'i' || k === 'j' || k === 'c'));
    var page = mod && !e.altKey && (k === 's' || k === 'p' || k === 'u');
    var text = mod && !e.altKey && !inField(e.target) && (k === 'c' || k === 'x' || k === 'a');
    if (!devTools && !page && !text) return;
    block(e);
    if (text && k !== 'a') toast('Copying is turned off');
  }, true);
  var guard = document.createElement('style');
  guard.textContent =
    '@media print{html,body{display:none!important}}' +
    // Printing is blocked, so hide the pages' own print buttons.
    'button[onclick*="print("]{display:none!important}' +
    'img{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none}' +
    // No logo watermark behind the text (some pages draw one on the page background).
    'body,#stage-article{background-image:none!important}' +
    // Reading Practice and the full listening tests (the recording, then 2 minutes to check) keep
    // their timer; clocks of any other page are hidden.
    (pm || rp || lm ? '' : '#hdr-clock,#h-time{display:none!important}') +
    (pm || rp ? '' : '#timer-reading{display:none!important}');
  if (skill === 'reading') {
    // Phones and tablets: the highlighter needs a mouse, so a long press there only opened the
    // system menu (Copy, Share, Translate). The text can't be selected; answer boxes still can.
    guard.textContent +=
      '@media (hover:none) and (pointer:coarse){body,body *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}' +
      'input,textarea,[contenteditable="true"]{-webkit-user-select:text!important;user-select:text!important}}';
  }
  if (lm) {
    // Listening tests: header clear of the back button, plus the phone layout and helpers.
    guard.textContent += '#hdr-left{padding-left:46px}';
    var phone = document.createElement('script');
    phone.src = base + 'listening-phone.js?v=9';
    (document.head || document.documentElement).appendChild(phone);
  }
  (document.head || document.documentElement).appendChild(guard);

  var IDLE_MS = 2 * 60 * 1000; // no input for 2 minutes = not studying (unless audio plays)
  var FIRST_SAVE = 60; // a day counts once the student has spent a minute on it
  var active = 0; // seconds counted on this page
  var pending = 0; // seconds not yet sent
  var started = false; // a record exists for today
  var lastInput = Date.now();
  var lastTick = Date.now();
  var lastScore = null;
  // This visit to the page = one attempt.
  var sitting = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  var who = null;

  function today() {
    var d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function topic() {
    if (predicted && lm) {
      // "IELTS Prediction Test 8 · Children’s Activity Centre · @READING_CDI" → "Prediction · Test 8 · Children’s Activity Centre"
      var tt = (document.title || '').replace(/&middot;|·/g, '|').split('|');
      var name = (tt[1] || '').trim();
      return 'Prediction · Test ' + lm[2] + (name ? ' · ' + name : '');
    }
    if (lm && /^wave-/.test(item)) {
      // "IELTS Listening Part 1 · Art Fairs · @READING_CDI" → "Listening WAVE 1 · Part 1 · Art Fairs"
      var wt = (document.title || '').split('·');
      return 'Listening WAVE ' + lm[2] + ' · Part ' + item.match(/-p([1-4])-/)[1] + ' · ' + (wt[1] || '').trim();
    }
    if (lm) return 'Listening Test ' + lm[2];
    if (rp) return 'Reading · December–January Prediction ' + rp[2];
    if (item) {
      // "Passage 2: Coral Reefs" → "Passage 2 · Coral Reefs"
      var pt = (document.title || '').replace(/^\s*Passage\s*\d+\s*[:\-–—]\s*/i, '').trim();
      return 'Passage ' + passageNo + ' · ' + pt;
    }
    // Reading Marathon: "Passage 1: Coral Reefs" → "Coral Reefs"; Listening Marathon: no title.
    if (skill === 'reading') return (document.title || '').replace(/^\s*Passage\s*\d+\s*[:\-–—]\s*/i, '').split('|')[0].trim();
    return 'Day ' + day;
  }

  function send(extra, keepalive) {
    var seconds = Math.round(pending);
    pending -= seconds;
    var body = { kind: kind, skill: skill, seconds: seconds, date: today(), topic: topic() };
    if (day) body.day = day;
    if (item) body.item = item;
    for (var k in extra) body[k] = extra[k];
    return fetch(base + 'api/track', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: !!keepalive,
      headers: { 'content-type': 'application/json', 'x-requested-with': 'fetch' },
      body: JSON.stringify(body),
    })
      .then(function (r) {
        if (r.ok) started = true;
        else if (r.status === 401) who = null; // signed out elsewhere: stop tracking
        else pending += seconds;
        return r.ok;
      })
      .catch(function () {
        pending += seconds;
        return false;
      });
  }

  function audioPlaying() {
    var media = document.querySelectorAll('audio, video');
    for (var i = 0; i < media.length; i++) if (!media[i].paused && !media[i].ended) return true;
    return false;
  }

  function tick() {
    var now = Date.now();
    var dt = Math.min((now - lastTick) / 1000, 5);
    lastTick = now;
    if (!who || document.visibilityState !== 'visible') return;
    if (now - lastInput < IDLE_MS || audioPlaying()) {
      active += dt;
      pending += dt;
    }
  }

  function flush(keepalive) {
    if (!who) return;
    if (started ? pending >= 1 : active >= FIRST_SAVE) send({}, keepalive);
  }

  // ---- scores ----
  // Returns { correct, total } once the page shows a result, else null.
  function readScore() {
    if (skill === 'reading') {
      // The results card: first box is "Correct", second is "Questions".
      var nums = document.querySelectorAll('#stage-results .rcx-scorerow .rcx-sbox .num');
      if (nums.length >= 2) return { correct: parseInt(nums[0].textContent, 10), total: parseInt(nums[1].textContent, 10) };
    } else if (lm) {
      // Full listening test: "Your result" card, "26 / 40".
      var rs = document.querySelector('#results-content .rs-score .n');
      var lmm = rs && rs.textContent.match(/(\d+)\s*\/\s*(\d+)/);
      if (lmm) return { correct: parseInt(lmm[1], 10), total: parseInt(lmm[2], 10) };
    } else {
      // Listening Marathon results: "21 / 26".
      var sc = document.querySelector('#r-score') || document.querySelector('#result .sc');
      var mm = sc && sc.textContent.match(/(\d+)\s*\/\s*(\d+)/);
      if (mm) return { correct: parseInt(mm[1], 10), total: parseInt(mm[2], 10) };
    }
    return null;
  }

  var scoreTimer = null;
  // Throttled, not debounced: some pages (the listening tests' clock and audio bar)
  // change every few hundred ms, which would postpone a debounced check forever.
  function checkScore() {
    if (scoreTimer) return;
    scoreTimer = setTimeout(function () {
      scoreTimer = null;
      var r = readScore();
      if (!who || !r || isNaN(r.correct) || isNaN(r.total)) return;
      var key = r.correct + '/' + r.total;
      if (key === lastScore) return;
      lastScore = key;
      var extra = { correct: r.correct, sitting: sitting };
      extra.total = r.total;
      send(extra).then(function (ok) {
        if (!ok) return;
        toast('Score saved · ' + key);
      });
    }, 400);
  }

  // ---- a small, unobtrusive status pill ----
  var pill;
  function toast(text) {
    if (!pill) {
      pill = document.createElement('div');
      pill.setAttribute('role', 'status');
      pill.style.cssText =
        'position:fixed;left:14px;bottom:14px;z-index:2147483000;padding:8px 14px;border-radius:999px;' +
        'font:500 12px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;background:rgba(29,27,26,.86);' +
        'box-shadow:0 10px 24px -10px rgba(0,0,0,.45);pointer-events:none;opacity:0;transform:translateY(6px);' +
        'transition:opacity .3s ease,transform .3s ease';
      // Phones: show it at the top (below the back button) so it never covers the page's buttons.
      if (window.matchMedia('(max-width: 600px)').matches) {
        pill.style.left = '50%';
        pill.style.bottom = 'auto';
        pill.style.top = '50px';
        pill.style.maxWidth = 'calc(100vw - 32px)';
        pill.style.textAlign = 'center';
        pill.style.transform = 'translateX(-50%) translateY(-6px)';
        pill.dataset.top = '1';
      }
      document.body.appendChild(pill);
    }
    pill.textContent = text;
    pill.style.opacity = '1';
    pill.style.transform = pill.dataset.top ? 'translateX(-50%)' : 'none';
    clearTimeout(pill._t);
    pill._t = setTimeout(function () {
      pill.style.opacity = '0';
      pill.style.transform = pill.dataset.top ? 'translateX(-50%) translateY(-6px)' : 'translateY(6px)';
    }, 4000);
  }

  // ---- start (only for a signed-in student) ----
  fetch(base + 'api/me', { credentials: 'same-origin' })
    .then(function (r) {
      return r.ok ? r.json() : null;
    })
    .then(function (data) {
      if (!data || !data.student) return;
      who = data.student;
      toast('Progress saving for ' + who.full_name.split(' ')[0]);
      // The tests ask for the candidate's name first: fill it in.
      var nameField = document.getElementById('entry-name') || document.getElementById('e-name') || document.getElementById('start-name');
      if (nameField && !nameField.value) {
        nameField.value = who.full_name;
        nameField.dispatchEvent(new Event('input', { bubbles: true }));
      }
      ['mousemove', 'keydown', 'scroll', 'touchstart', 'click', 'input', 'wheel'].forEach(function (ev) {
        addEventListener(ev, function () { lastInput = Date.now(); }, { passive: true, capture: true });
      });
      setInterval(tick, 1000);
      setInterval(function () { flush(false); }, 30000);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') flush(true);
        lastTick = Date.now();
      });
      addEventListener('pagehide', function () { flush(true); });
      new MutationObserver(checkScore).observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['class', 'style'],
      });
    })
    .catch(function () {});
})();
